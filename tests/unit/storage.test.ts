import { describe, expect, it } from "vitest"

import { storageObjectKeySchema, uploadFileSchema } from "@/modules/media"
import { parseStorageEnv } from "@/server/env"
import { buildS3ClientConfig } from "@/server/storage/s3-config"

describe("media storage validation", () => {
  it("accepts safe media object keys", () => {
    expect(storageObjectKeySchema.parse("media/2026/11/example-cover.webp")).toBe(
      "media/2026/11/example-cover.webp",
    )
  })

  it.each(["../secret", "media/../secret", "/media/file.pdf", "uploads/file.pdf"])(
    "rejects unsafe object key %s",
    (key) => {
      expect(() => storageObjectKeySchema.parse(key)).toThrow()
    },
  )

  it("accepts approved covers and documents", () => {
    expect(
      uploadFileSchema.parse({
        key: "media/books/book.pdf",
        fileName: "کتاب.pdf",
        contentType: "application/pdf",
        sizeBytes: 1024,
      }),
    ).toBeTruthy()
  })

  it("rejects executable content and oversized uploads", () => {
    expect(() =>
      uploadFileSchema.parse({
        key: "media/file.exe",
        fileName: "file.exe",
        contentType: "application/x-msdownload",
        sizeBytes: 101 * 1024 * 1024,
      }),
    ).toThrow()
  })

  it("builds an S3-compatible client configuration without network access", () => {
    const env = parseStorageEnv({
      S3_ENDPOINT: "http://localhost:9000",
      S3_REGION: "us-east-1",
      S3_BUCKET: "maktab-tawhid-media",
      S3_ACCESS_KEY_ID: "local-key",
      S3_SECRET_ACCESS_KEY: "local-secret",
      S3_FORCE_PATH_STYLE: "true",
    })

    expect(buildS3ClientConfig(env)).toEqual({
      region: "us-east-1",
      endpoint: "http://localhost:9000",
      forcePathStyle: true,
      credentials: {
        accessKeyId: "local-key",
        secretAccessKey: "local-secret",
      },
    })
  })
})
