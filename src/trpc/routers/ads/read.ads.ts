import { STATUS_OK } from "@/lib/status_code";
import { getCachedInterstitial, getCachedTicker } from "@/lib/cached-reference-data";
import { publicProcedure } from "@/trpc/init";
import { readFailedNotFound } from "@/trpc/utils/errors";
import { objectHasOnlyID } from "@/trpc/utils/validation";

export const readAdv = {
  interstitial: publicProcedure.input(objectHasOnlyID()).query(async (opts) => {
    const theInterstitialAd = await getCachedInterstitial(opts.input.id);
    if (!theInterstitialAd) {
      throw readFailedNotFound("interstitial ad");
    }
    return {
      code: STATUS_OK,
      message: "Success",
      interstitial: theInterstitialAd,
    };
  }),

  ticker: publicProcedure.input(objectHasOnlyID()).query(async (opts) => {
    const theTicker = await getCachedTicker(opts.input.id);
    if (!theTicker) {
      throw readFailedNotFound("ticker");
    }
    return {
      code: STATUS_OK,
      message: "Success",
      ticker: theTicker,
    };
  }),
};
