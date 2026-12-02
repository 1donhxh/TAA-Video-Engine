
import { createServer } from "vite";
import { resolve } from "node:path";

const root = process.cwd();

const server = await createServer({
    configFile: false,

    root,

    optimizeDeps: {
        noDiscovery: true,
        include: [],
    },

    resolve: {
        alias: {
            "@engine": resolve(root, "src"),
            "@studio": resolve(root, "studio/src"),
        },
    },

    server: {
        middlewareMode: true,
        watch: null,
        ws: false,
    },

    appType: "custom",
});

try {
    await server.ssrLoadModule(
        "/tests/media_assets.test.ts"
    );

    await server.ssrLoadModule(
        "/tests/project_media_validation.test.ts"
    );

    await server.ssrLoadModule(
        "/tests/svg_project_media.test.ts"
    );
} finally {
    await server.close();
}
