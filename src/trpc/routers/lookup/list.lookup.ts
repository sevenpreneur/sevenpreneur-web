import { STATUS_OK } from "@/lib/status_code";
import { loggedInProcedure } from "@/trpc/init";
import { stringNotBlank } from "@/trpc/utils/validation";
import {
  getCachedIndustries,
  getCachedPaymentChannels,
  getCachedPhoneCountryCodes,
  getCachedRoles,
} from "@/lib/cached-reference-data";
import z from "zod";

export const listLookup = {
  roles: loggedInProcedure.query(async () => {
    const roleList = await getCachedRoles();
    const returnedList = roleList.map((entry) => {
      return {
        id: entry.id,
        name: entry.name,
      };
    });
    return {
      code: STATUS_OK,
      message: "Success",
      list: returnedList,
    };
  }),

  industries: loggedInProcedure.query(async () => {
    const industryList = await getCachedIndustries();
    const returnedList = industryList.map((entry) => {
      return {
        id: entry.id,
        name: entry.industry_name,
      };
    });
    return {
      code: STATUS_OK,
      message: "Success",
      list: returnedList,
    };
  }),

  phoneCountryCodes: loggedInProcedure.query(async () => {
    const codeList = await getCachedPhoneCountryCodes();
    const returnedList = codeList.map((entry) => {
      return {
        id: entry.id,
        country_name: entry.country_name,
        phone_code: entry.phone_code,
        emoji: entry.emoji,
        icon: entry.icon ?? null,
      };
    });
    return {
      code: STATUS_OK,
      message: "Success",
      list: returnedList,
    };
  }),

  paymentChannels: loggedInProcedure
    .input(z.object({ method: stringNotBlank().optional() }).optional())
    .query(async (opts) => {
      const channelList = await getCachedPaymentChannels(opts.input?.method);
      return {
        code: STATUS_OK,
        message: "Success",
        list: channelList,
      };
    }),
};
