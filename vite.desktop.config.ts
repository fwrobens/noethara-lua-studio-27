import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
export default defineConfig({plugins:[tanstackRouter({target:"react",autoCodeSplitting:true}),react(),tailwindcss(),tsconfigPaths()],root:".",build:{outDir:"dist-desktop",emptyOutDir:true,rollupOptions:{input:"desktop.html"}},server:{port:1420,strictPort:true},base:"./"});
