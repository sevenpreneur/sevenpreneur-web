import { cdnUrl } from "@/lib/cdn";
import { createPresignedUploadURL } from "@/lib/r2";
import { STATUS_CREATED } from "@/lib/status_code";
import { STORAGE_FOLDERS } from "@/lib/storage-folders";
import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import z from "zod";

const UploadURLSchema = z.object({
  folder: z.literal("articles"),
  content_type: z.string().min(1).max(100),
  extension: z.string().min(1).max(10),
  size: z.number().int().positive(),
  name_hint: z.string().max(200).optional(),
});

function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase()
    .slice(0, 60);
}

export async function POST(req: NextRequest) {
  const authHeader = req.headers.get("authorization");
  const expectedKey = process.env.SECRET_KEY_PUBLIC_API;
  if (!expectedKey || authHeader !== `Bearer ${expectedKey}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = UploadURLSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request body", issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const rule = STORAGE_FOLDERS[parsed.data.folder];
  const contentType = parsed.data.content_type.trim().toLowerCase();
  const extension = parsed.data.extension.trim().replace(/^\.+/, "").toLowerCase();
  const allowedExtensions: readonly string[] | undefined =
    rule.contentTypes[contentType];
  if (!allowedExtensions || !allowedExtensions.includes(extension)) {
    return NextResponse.json(
      { error: "This file type is not allowed." },
      { status: 400 }
    );
  }
  if (parsed.data.size > rule.maxBytes) {
    return NextResponse.json(
      {
        error: `File must be smaller than ${Math.floor(rule.maxBytes / (1024 * 1024))}MB.`,
      },
      { status: 400 }
    );
  }

  const slug = parsed.data.name_hint ? slugify(parsed.data.name_hint) : "";
  const unique = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
  const key = `${parsed.data.folder}/${unique}${slug ? `-${slug}` : ""}.${extension}`;

  return NextResponse.json(
    {
      code: STATUS_CREATED,
      message: "Success",
      upload_url: await createPresignedUploadURL(key, contentType),
      public_url: cdnUrl(key),
      content_type: contentType,
    },
    { status: 201 }
  );
}
