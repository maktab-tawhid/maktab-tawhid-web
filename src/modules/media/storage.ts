import { z } from "zod"

export const allowedMediaTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
] as const

export const storageObjectKeySchema = z
  .string()
  .min(1)
  .max(512)
  .regex(/^media\/[a-zA-Z0-9][a-zA-Z0-9/_\-.]*$/, "Invalid media object key")
  .refine((value) => !value.includes(".."), "Object keys cannot traverse directories")

export type StorageObjectKey = z.infer<typeof storageObjectKeySchema>

export const uploadFileSchema = z.object({
  key: storageObjectKeySchema,
  fileName: z
    .string()
    .trim()
    .min(1)
    .max(180)
    .refine((value) => !/[\\/\0]/.test(value), "Filename contains unsafe characters"),
  contentType: z.enum(allowedMediaTypes),
  sizeBytes: z
    .number()
    .int()
    .positive()
    .max(100 * 1024 * 1024),
})

export type CreateUploadUrlInput = z.infer<typeof uploadFileSchema>

export interface CreateUploadUrlResult {
  url: string
  expiresAt: string
  headers: Readonly<Record<string, string>>
}

export const downloadFileSchema = z.object({
  key: storageObjectKeySchema,
  downloadName: z.string().trim().min(1).max(180).optional(),
})

export type CreateDownloadUrlInput = z.infer<typeof downloadFileSchema>

export interface CreateDownloadUrlResult {
  url: string
  expiresAt: string
}

export const deleteObjectSchema = z.object({ key: storageObjectKeySchema })
export type DeleteObjectInput = z.infer<typeof deleteObjectSchema>

export interface ObjectMetadata {
  contentType?: string
  etag?: string
  lastModified?: string
  sizeBytes?: number
}

export interface ObjectStorage {
  createUploadUrl(input: CreateUploadUrlInput): Promise<CreateUploadUrlResult>
  createDownloadUrl(input: CreateDownloadUrlInput): Promise<CreateDownloadUrlResult>
  deleteObject(input: DeleteObjectInput): Promise<void>
  getObjectMetadata(key: StorageObjectKey): Promise<ObjectMetadata>
}
