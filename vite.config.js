import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { renameSync, rmSync } from "node:fs";

const TARGETS = {
  proposal: { page: "index.html", out: "proposal/lumi.html" },
};

export default defineConfig(({ mode }) => {
  const target = TARGETS[mode];
  if (!target) return { base: "./", server: { open: false }, build: { target: "es2022", rollupOptions: { input: ["index.html"] } } };
  return {
    plugins: [
      viteSingleFile(),
      {
        name: "proposal-name",
        closeBundle() {
          renameSync(`proposal/.build/${target.page}`, target.out);
          rmSync("proposal/.build", { recursive: true, force: true });
        },
      },
    ],
    build: { target: "es2022", outDir: "proposal/.build", emptyOutDir: true, assetsInlineLimit: 100000000, rollupOptions: { input: target.page } },
  };
});
