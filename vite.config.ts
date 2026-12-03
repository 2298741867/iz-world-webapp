import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(() => {
  // Security: Never statically inline GEMINI_API_KEY / API_KEY into client
  // bundles. Users supply keys at runtime in browser memory via GeminiPanel.
  return {
    plugins: [react()],
    define: {
      "process.env.API_KEY": JSON.stringify(""),
      "process.env.GEMINI_API_KEY": JSON.stringify(""),
    },
  };
});
