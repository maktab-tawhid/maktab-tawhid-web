import type { S3ClientConfig } from "@aws-sdk/client-s3"

import type { StorageEnv } from "@/server/env"

export function buildS3ClientConfig(env: StorageEnv): S3ClientConfig {
  return {
    region: env.S3_REGION,
    endpoint: env.S3_ENDPOINT,
    forcePathStyle: env.S3_FORCE_PATH_STYLE,
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY,
    },
  }
}
