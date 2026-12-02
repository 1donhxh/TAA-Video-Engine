
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";
import studioExport from "./server/studioExport";

export default defineConfig({
    root: fileURLToPath(new URL(".", import.meta.url)),

    plugins: [react(), studioExport()],

    publicDir: fileURLToPath(
        new URL("../public", import.meta.url)
    ),

    resolve: {
        alias: {
            "@studio": fileURLToPath(
                new URL("./src", import.meta.url)
            ),

            "@engine": fileURLToPath(
                new URL("../src", import.meta.url)
            ),
        },

        dedupe: ["react", "react-dom", "remotion"],
    },

    optimizeDeps: {
        include: ["saxes"],
    },

    server: {
        host: "127.0.0.1",
        port: 5173,
        strictPort: true,
        open: false,
    },

    build: {
        outDir: "dist",
        emptyOutDir: true,
        sourcemap: false,
    },
});
