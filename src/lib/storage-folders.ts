const MB = 1024 * 1024;

const IMAGE_TYPES: Record<string, string[]> = {
  "image/jpeg": ["jpg", "jpeg"],
  "image/png": ["png"],
  "image/webp": ["webp"],
  "image/avif": ["avif"],
};

const PDF_TYPES: Record<string, string[]> = {
  "application/pdf": ["pdf"],
};

interface StorageFolderRule {
  contentTypes: Record<string, string[]>;
  maxBytes: number;
  staffOnly: boolean;
}

export const STORAGE_FOLDERS = {
  ads: { contentTypes: IMAGE_TYPES, maxBytes: 10 * MB, staffOnly: true },
  articles: { contentTypes: IMAGE_TYPES, maxBytes: 10 * MB, staffOnly: true },
  avatars: { contentTypes: IMAGE_TYPES, maxBytes: 5 * MB, staffOnly: true },
  certificates: { contentTypes: PDF_TYPES, maxBytes: 50 * MB, staffOnly: true },
  cohorts: { contentTypes: IMAGE_TYPES, maxBytes: 10 * MB, staffOnly: true },
  events: { contentTypes: IMAGE_TYPES, maxBytes: 10 * MB, staffOnly: true },
  modules: { contentTypes: PDF_TYPES, maxBytes: 50 * MB, staffOnly: true },
  submissions: { contentTypes: PDF_TYPES, maxBytes: 50 * MB, staffOnly: false },
  users: { contentTypes: IMAGE_TYPES, maxBytes: 5 * MB, staffOnly: false },
  "whatsapp/images": {
    contentTypes: IMAGE_TYPES,
    maxBytes: 5 * MB,
    staffOnly: true,
  },
} as const satisfies Record<string, StorageFolderRule>;

export type StorageFolder = keyof typeof STORAGE_FOLDERS;

export const STORAGE_FOLDER_NAMES = Object.keys(STORAGE_FOLDERS) as [
  StorageFolder,
  ...StorageFolder[],
];
