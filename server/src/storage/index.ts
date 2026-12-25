import { config } from "../config";
import { LocalStorage } from "./local";
import { S3Storage } from "./s3";

export interface Storage {
  /** Persist bytes under `key`, return a URL the client can GET. */
  put(key: string, body: Buffer, contentType: string): Promise<{ url: string }>;
  /** A (possibly time-limited) URL to read `key`. */
  getUrl(key: string): Promise<string>;
  /** A URL the client can PUT directly to (S3 presigned; local = our own endpoint). */
  getUploadUrl(key: string, contentType: string): Promise<{ uploadUrl: string; url: string }>;
}

export const storage: Storage =
  config.storage.driver === "s3" ? new S3Storage() : new LocalStorage();
