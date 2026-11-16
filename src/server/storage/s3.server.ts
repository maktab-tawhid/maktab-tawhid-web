import "@tanstack/react-start/server-only"

import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3"
import { getSignedUrl } from "@aws-sdk/s3-request-presigner"

import {
  deleteObjectSchema,
  downloadFileSchema,
  type ObjectStorage,
  storageObjectKeySchema,
  uploadFileSchema,
} from "@/modules/media"
import { getStorageEnv } from "@/server/env.server"

import { buildS3ClientConfig } from "./s3-config"

const signedUrlLifetimeSeconds = 15 * 60

let storage: ObjectStorage | undefined

export function getObjectStorage(): ObjectStorage {
  storage ??= createS3ObjectStorage()
  return storage
}

export function createS3ObjectStorage(): ObjectStorage {
  const env = getStorageEnv()
  const client = new S3Client(buildS3ClientConfig(env))
  const bucket = env.S3_BUCKET

  return {
    async createUploadUrl(rawInput) {
      const input = uploadFileSchema.parse(rawInput)
      const expiresAt = new Date(Date.now() + signedUrlLifetimeSeconds * 1000).toISOString()
      const url = await getSignedUrl(
        client,
        new PutObjectCommand({
          Bucket: bucket,
          Key: input.key,
          ContentType: input.contentType,
          ContentLength: input.sizeBytes,
          Metadata: { "original-filename": encodeURIComponent(input.fileName) },
        }),
        { expiresIn: signedUrlLifetimeSeconds },
      )

      return {
        url,
        expiresAt,
        headers: { "content-type": input.contentType },
      }
    },

    async createDownloadUrl(rawInput) {
      const input = downloadFileSchema.parse(rawInput)
      const expiresAt = new Date(Date.now() + signedUrlLifetimeSeconds * 1000).toISOString()
      const url = await getSignedUrl(
        client,
        new GetObjectCommand({
          Bucket: bucket,
          Key: input.key,
          ResponseContentDisposition: input.downloadName
            ? `attachment; filename*=UTF-8''${encodeURIComponent(input.downloadName)}`
            : undefined,
        }),
        { expiresIn: signedUrlLifetimeSeconds },
      )

      return { url, expiresAt }
    },

    async deleteObject(rawInput) {
      const input = deleteObjectSchema.parse(rawInput)
      await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: input.key }))
    },

    async getObjectMetadata(rawKey) {
      const key = storageObjectKeySchema.parse(rawKey)
      const result = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }))
      return {
        contentType: result.ContentType,
        etag: result.ETag,
        lastModified: result.LastModified?.toISOString(),
        sizeBytes: result.ContentLength,
      }
    },
  }
}
