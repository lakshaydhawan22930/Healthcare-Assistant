import { GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { config } from "../config";
import type { Storage } from "./index";

/** Prod storage: client uploads/downloads S3 directly via presigned URLs. */
export class S3Storage implements Storage {
  private client = new S3Client({ region: config.storage.s3Region });
  private bucket = config.storage.s3Bucket;

  async put(key: string, body: Buffer, contentType: string) {
    await this.client.send(
      new PutObjectCommand({ Bucket: this.bucket, Key: key, Body: body, ContentType: contentType })
    );
    return { url: await this.getUrl(key) };
  }

  async getUrl(key: string) {
    return getSignedUrl(
      this.client,
      new GetObjectCommand({ Bucket: this.bucket, Key: key }),
      { expiresIn: 3600 }
    );
  }

  async getUploadUrl(key: string, contentType: string) {
    const uploadUrl = await getSignedUrl(
      this.client,
      new PutObjectCommand({ Bucket: this.bucket, Key: key, ContentType: contentType }),
      { expiresIn: 900 }
    );
    return { uploadUrl, url: await this.getUrl(key) };
  }
}
