import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// "npm run build" gera o site em dist/.
// "npm run build:unico" gera um arquivo HTML só, em dist-unico/, usado na versão do Claude.
export default defineConfig(({ mode }) =>
  mode === "unico"
    ? { plugins: [react(), viteSingleFile(), { name: "sem-icone", transformIndexHtml: (h) => h.replace(/\s*<!-- so-site -->[\s\S]*<!-- \/so-site -->/, "") }], publicDir: false, build: { outDir: "dist-unico" } }
    : { plugins: [react()] },
);
