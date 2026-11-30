import tailwindcss from "@tailwindcss/vite"
import { tanstackStart } from "@tanstack/react-start/plugin/vite"
import viteReact from "@vitejs/plugin-react"
import { nitro } from "nitro/vite"
import { defineConfig } from "vite"

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  server: {
    host: "127.0.0.1",
    port: 3000,
  },
  plugins: [
    tailwindcss(),
    tanstackStart(),
    // Nitro runs in dev too, so the live-chat WebSocket works with `pnpm dev`.
    nitro({
      features: { websocket: true },
      handlers: [{ route: "/_ws/chat", handler: "./src/server/ws/chat-socket.ts" }],
    }),
    viteReact(),
  ],
})
