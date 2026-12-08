import { cdnUrl } from "@/lib/cdn";
import { createPresignedUploadURL } from "@/lib/r2";
import { STATUS_CREATED } from "@/lib/status_code";
import { STORAGE_FOLDER_NAMES, STORAGE_FOLDERS } from "@/lib/storage-folders";
import { loggedInProcedure } from "@/trpc/init";
import { TRPCError } from "@trpc/server";
import crypto from "crypto";
import z from "zod";

function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase()
    .slice(0, 60);
}

export const createStorage = {
  uploadURL: loggedInProcedure
    .input(
      z.object({
        folder: z.enum(STORAGE_FOLDER_NAMES),
        content_type: z.string().min(1),
        extension: z.string().min(1).max(10),
        size: z.number().int().positive(),
        name_hint: z.string().max(200).optional(),
      })
    )
    .mutation(async (opts) => {
      const rule = STORAGE_FOLDERS[opts.input.folder];

      if (rule.staffOnly && opts.ctx.user.role.name === "General User") {
        throw new TRPCError({
          code: "FORBIDDEN",
          message: "You are not allowed to upload to this folder.",
        });
      }

      const allowedExtensions: readonly string[] | undefined =
        rule.contentTypes[opts.input.content_type];
      const extension = opts.input.extension.toLowerCase();
      if (!allowedExtensions || !allowedExtensions.includes(extension)) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "This file type is not allowed.",
        });
      }
      if (opts.input.size > rule.maxBytes) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `File must be smaller than ${Math.floor(rule.maxBytes / (1024 * 1024))}MB.`,
        });
      }

      const slug = opts.input.name_hint ? slugify(opts.input.name_hint) : "";
      const unique = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
      const key = `${opts.input.folder}/${unique}${slug ? `-${slug}` : ""}.${extension}`;

      return {
        code: STATUS_CREATED,
        message: "Success",
        upload_url: await createPresignedUploadURL(
          key,
          opts.input.content_type
        ),
        public_url: cdnUrl(key),
        content_type: opts.input.content_type,
      };
    }),
};
