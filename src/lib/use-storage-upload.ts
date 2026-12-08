"use client";

import { trpc } from "@/trpc/client";
import { useCallback } from "react";
import type { StorageFolder } from "./storage-folders";

interface StorageUploadOptions {
  folder: StorageFolder;
  extension: string;
  contentType?: string;
  nameHint?: string;
}

export function useStorageUpload() {
  const { mutateAsync } = trpc.create.uploadURL.useMutation();

  return useCallback(
    async (file: Blob, options: StorageUploadOptions): Promise<string> => {
      const contentType = options.contentType ?? file.type;
      const { upload_url, public_url } = await mutateAsync({
        folder: options.folder,
        content_type: contentType,
        extension: options.extension,
        size: file.size,
        name_hint: options.nameHint,
      });
      const response = await fetch(upload_url, {
        method: "PUT",
        body: file,
        headers: { "Content-Type": contentType },
      });
      if (!response.ok) {
        throw new Error(`Upload failed with status ${response.status}`);
      }
      return public_url;
    },
    [mutateAsync]
  );
}
