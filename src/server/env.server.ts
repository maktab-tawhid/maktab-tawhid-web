import "@tanstack/react-start/server-only"

import { parseDatabaseEnv, parseServerEnv, parseStorageEnv } from "./env"

export function getServerEnv() {
  return parseServerEnv(process.env)
}

export function getDatabaseEnv() {
  return parseDatabaseEnv(process.env)
}

export function getStorageEnv() {
  return parseStorageEnv(process.env)
}
