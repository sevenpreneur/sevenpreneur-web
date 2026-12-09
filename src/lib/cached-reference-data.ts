import "server-only";

import { createHash } from "crypto";
import { Prisma, StatusEnum } from "@prisma/client";
import { revalidateTag, unstable_cache } from "next/cache";
import GetPrismaClient from "./prisma";

// Keep caches separate when preview/local deployments use different databases.
const databaseScope = createHash("sha256")
  .update(process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "")
  .digest("hex")
  .slice(0, 16);
const cacheKey = (name: string) => `reference-v1:${databaseScope}:${name}`;

export const getCachedRoles = unstable_cache(
  () => GetPrismaClient().role.findMany({
    select: { id: true, name: true },
    orderBy: { id: "asc" },
  }),
  [cacheKey("roles")],
  { revalidate: 3600 }
);

export const getCachedIndustries = unstable_cache(
  () => GetPrismaClient().industry.findMany({
    select: { id: true, industry_name: true },
    orderBy: [{ industry_name: "asc" }, { id: "asc" }],
  }),
  [cacheKey("industries")],
  { revalidate: 3600 }
);

export const getCachedPhoneCountryCodes = unstable_cache(
  () => GetPrismaClient().phoneCountryCode.findMany(),
  [cacheKey("phone-country-codes")],
  { revalidate: 3600 }
);

const cachedPaymentChannels = unstable_cache(
  async (method?: string) => {
    const channels = await GetPrismaClient().paymentChannel.findMany({
      where: { method, status: StatusEnum.ACTIVE },
    });
    // Data Cache stores JSON. Restore Decimal explicitly at the boundary.
    return channels.map((channel) => ({
      ...channel,
      calc_percent: channel.calc_percent.toString(),
      calc_flat: channel.calc_flat.toString(),
    }));
  },
  [cacheKey("payment-channels")],
  { revalidate: 900 }
);

export async function getCachedPaymentChannels(method?: string) {
  const channels = await cachedPaymentChannels(method);
  return channels.map((channel) => ({
    ...channel,
    calc_percent: new Prisma.Decimal(channel.calc_percent),
    calc_flat: new Prisma.Decimal(channel.calc_flat),
  }));
}

const cachedTicker = unstable_cache(
  async (id: number) => {
    const ad = await GetPrismaClient().ticker.findUnique({ where: { id } });
    return ad && {
      ...ad,
      start_date: ad.start_date.toISOString(),
      end_date: ad.end_date.toISOString(),
      updated_at: ad.updated_at.toISOString(),
    };
  },
  [cacheKey("ticker")],
  { revalidate: 900, tags: [cacheKey("ticker")] }
);

const cachedInterstitial = unstable_cache(
  async (id: number) => {
    const ad = await GetPrismaClient().interstitialAd.findUnique({ where: { id } });
    return ad && {
      ...ad,
      start_date: ad.start_date.toISOString(),
      end_date: ad.end_date.toISOString(),
      updated_at: ad.updated_at.toISOString(),
    };
  },
  [cacheKey("interstitial")],
  { revalidate: 900, tags: [cacheKey("interstitial")] }
);

export async function getCachedTicker(id: number) {
  const ad = await cachedTicker(id);
  return ad && {
    ...ad,
    start_date: new Date(ad.start_date),
    end_date: new Date(ad.end_date),
    updated_at: new Date(ad.updated_at),
  };
}

export async function getCachedInterstitial(id: number) {
  const ad = await cachedInterstitial(id);
  return ad && {
    ...ad,
    start_date: new Date(ad.start_date),
    end_date: new Date(ad.end_date),
    updated_at: new Date(ad.updated_at),
  };
}

export function invalidateAdCache(kind: "ticker" | "interstitial") {
  revalidateTag(cacheKey(kind), { expire: 0 });
}
