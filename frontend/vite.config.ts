import { defineConfig, loadEnv } from "vite";
import vue from "@vitejs/plugin-vue";
import { resolve } from "node:path";
import { DEV_SERVER_DEFAULTS } from "./src/constants/dev-server-defaults";
export default defineConfig(() => {
  const env = {
    ...loadEnv("development", resolve(import.meta.dirname, ".."), ""),
    ...process.env,
  };
  return {
    plugins: [vue()],
    server: {
      strictPort: true,
      host: env.CLIENT_HOST ?? DEV_SERVER_DEFAULTS.host,
      port: Number(env.CLIENT_PORT ?? DEV_SERVER_DEFAULTS.port),
      proxy: {
        "/api": {
          target: env.API_TARGET ?? DEV_SERVER_DEFAULTS.apiTarget,
          rewrite: (path) => path.replace(/^\/api/, ""),
        },
      },
    },
  };
});
