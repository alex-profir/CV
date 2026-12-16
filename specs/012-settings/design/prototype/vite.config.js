// Throwaway spike config (012-settings T001, T009): outside the product and the workspace.
import { wgslVitePlugin } from '@vgpu/wgsl/loader-vite';

export default {
  root: import.meta.dirname,
  plugins: [wgslVitePlugin()],
  build: { outDir: 'dist', emptyOutDir: true, minify: true, target: 'es2022' },
};
