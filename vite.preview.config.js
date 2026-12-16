import { defineConfig, mergeConfig } from "vite"
import { fileURLToPath } from "node:url"
import config from "./vite.config.js"

export default mergeConfig(config, defineConfig({
  define: {
    "import.meta.env.VITE_API_URL": '""',
    "import.meta.env.VITE_PICKARYA_PREVIEW": "true",
  },
  resolve: {
    alias: [{
      find: /^(?:.*\/)?cartApi$/,
      replacement: fileURLToPath(
        new URL("./src/features/cart/cartPreview.js", import.meta.url)
      ),
    }],
  },
  server: {
    port: 5174,
    strictPort: true,
  },
}))