import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

function seoOriginPlugin() {
  return {
    name: "seo-origin",
    closeBundle() {
      const origin = (process.env.SITE_ORIGIN || "https://gen-lang-client-0106820800.web.app").replace(/\/+$/, "");
      const robotsPath = path.resolve("dist/robots.txt");
      const robots = [
        "User-agent: *",
        "Allow: /",
        "Disallow: /agent-status.json",
        "",
        `Sitemap: ${origin}/sitemap.xml`,
        "",
      ].join("\n");
      fs.mkdirSync(path.dirname(robotsPath), { recursive: true });
      fs.writeFileSync(robotsPath, robots);
    },
  };
}

export default defineConfig(() => {
  // Security: Never statically inline GEMINI_API_KEY / API_KEY into client
  // bundles. Users supply keys at runtime in browser memory via GeminiPanel.
  const base = process.env.VITE_BASE_PATH || "/";
  return {
    base,
    plugins: [react(), seoOriginPlugin()],
    define: {
      "process.env.API_KEY": JSON.stringify(""),
      "process.env.GEMINI_API_KEY": JSON.stringify(""),
    },
    build: {
      // LightningCSS (Vite 8 default) does not yet parse CSS Anchor Positioning
      // `@container anchored(fallback: flip-block)` queries in src/styles.css.
      cssMinify: false,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes("node_modules")) return;
            if (id.includes("firebase") || id.includes("@firebase")) return "vendor-firebase";
            if (id.includes("@google/genai")) return "vendor-genai";
            if (id.includes("react-dom") || id.includes("/react/") || id.includes("scheduler")) return "vendor-react";
          },
        },
      },
    },
  };
});
