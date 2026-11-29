import "@tanstack/react-start/server-only"

import { parseAuthEnv, parseDatabaseEnv, parseMediaEnv, parseServerEnv } from "./env"

export function getServerEnv() {
  return parseServerEnv(process.env)
}

export function getDatabaseEnv() {
  return parseDatabaseEnv(process.env)
}

export function getAuthEnv() {
  return parseAuthEnv(process.env)
}

export function getMediaEnv() {
  return parseMediaEnv(process.env)
}
