import { defineConfig, exports } from "cf/config";

export default defineConfig({
  worker: {
    name: "brett-blog",
    entrypoint: "./worker/index.ts",
    exports: { Room: exports.durableObject({ storage: "sqlite" }) },
    compatibilityDate: "2026-12-01",
    observability: {
      enabled: true,
    },
  },
});
