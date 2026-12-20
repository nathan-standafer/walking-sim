import { existsSync } from 'node:fs'
import { defineConfig } from 'vite'

// Decide before bundling so public and offline builds never request a missing model.
export default defineConfig({
  define: {
    __HAS_VISITOR_MESHES__: existsSync(new URL('./public/models/visitors.glb', import.meta.url)),
  },
})
