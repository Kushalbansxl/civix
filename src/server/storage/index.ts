import "server-only";
import { env } from "@/server/env";
import { cloudinaryStorageProvider } from "./cloudinary";
import { localStorageProvider } from "./local";
import type { StorageProvider } from "./types";

/** The active storage driver, chosen by STORAGE_DRIVER. */
export const storage: StorageProvider =
  env.STORAGE_DRIVER === "cloudinary" ? cloudinaryStorageProvider : localStorageProvider;

export type { StorageProvider, StoredImage } from "./types";
