import "@tanstack/react-start/server-only"

import { parseAuthEnv, parseDatabaseEnv, parseMailEnv, parseMediaEnv, parseServerEnv } from "./env"

export function getMailEnv() {
  return parseMailEnv(process.env)
}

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
