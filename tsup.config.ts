import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['cjs', 'esm', 'iife'],
  dts: true,
  clean: true,
  minify: true,
  globalName: 'CercaliaSDK',
  outExtension({ format }) {
    if (format === 'iife') return { js: '.min.js' };
    if (format === 'cjs') return { js: '.cjs' };
    return { js: '.js' };
  },
  target: 'es2022',
  sourcemap: true,
});
