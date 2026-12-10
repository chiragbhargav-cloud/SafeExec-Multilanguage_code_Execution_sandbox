import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const backend = env.API_PROXY_TARGET || "https://safeexec-multilanguage-code-execution-ck4t.onrender.com";

  return {
    plugins: [react(), tailwindcss()],
    server: {
      proxy: {
        "/user": { target: backend, changeOrigin: true },
        "/problem": { target: backend, changeOrigin: true },
        "/submission": { target: backend, changeOrigin: true },
        "/assistant": { target: backend, changeOrigin: true },
      },
    },
  };
});
