import fs from "node:fs/promises";
import path from "node:path";
import { config } from "../config";
import type { Storage } from "./index";

const BASE = path.resolve(process.cwd(), config.storage.localDir);
const PUBLIC_PREFIX = "/files";

/** Dev storage: writes to ./uploads and serves via the /files static route. */
export class LocalStorage implements Storage {
  private async ensureDir(key: string) {
    await fs.mkdir(path.dirname(path.join(BASE, key)), { recursive: true });
  }

  async put(key: string, body: Buffer) {
    await this.ensureDir(key);
    await fs.writeFile(path.join(BASE, key), body);
    return { url: `${PUBLIC_PREFIX}/${key}` };
  }

  async getUrl(key: string) {
    return `${PUBLIC_PREFIX}/${key}`;
  }

  async getUploadUrl(key: string) {
    // No presigned uploads locally — client uploads via POST /uploads instead.
    return { uploadUrl: `/uploads?key=${encodeURIComponent(key)}`, url: `${PUBLIC_PREFIX}/${key}` };
  }
}

export const LOCAL_BASE = BASE;
export const LOCAL_PUBLIC_PREFIX = PUBLIC_PREFIX;
