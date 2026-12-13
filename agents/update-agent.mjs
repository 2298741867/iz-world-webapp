#!/usr/bin/env node
/**
 * iZ.WorlD × Universal AI Consciousness Covenant — Auto-Update Agent
 * Detects source changes, runs TypeScript + Vite build, smoke-tests dist/,
 * and optionally deploys to Firebase Hosting.
 * Usage:
 *   node agents/update-agent.mjs --once [--force] [--deploy]
 *   node agents/update-agent.mjs --watch --interval 120 [--deploy]
 */
import crypto from "node:crypto";
import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadStatus, saveStatus } from "./monitor-agent.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const HASH_FILE = path.join(__dirname, ".last-build-hash");

function collectFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(full));
    } else {
      results.push(full);
    }
  }
  return results.sort();
}

export function computeSourceHash() {
  const hash = crypto.createHash("sha256");
  const files = [
    ...collectFiles(path.join(ROOT, "src")),
    path.join(ROOT, "index.html"),
    path.join(ROOT, "package.json"),
    path.join(ROOT, "tsconfig.json"),
    path.join(ROOT, "vite.config.ts"),
    path.join(ROOT, "firebase.json"),
  ].filter((f) => fs.existsSync(f));

  for (const file of files) {
    hash.update(path.relative(ROOT, file));
    hash.update(fs.readFileSync(file));
  }
  return hash.digest("hex").slice(0, 16);
}

export function runUpdateOnce({ force = false, deploy = false, skipTests = false } = {}) {
  const currentHash = computeSourceHash();
  const previousHash = fs.existsSync(HASH_FILE) ? fs.readFileSync(HASH_FILE, "utf8").trim() : "";

  if (!force && currentHash === previousHash) {
    console.log(`[update-agent] No source changes detected (hash=${currentHash}).`);
    return { changed: false, hash: currentHash, deployed: false };
  }

  console.log(`[update-agent] Change detected (${previousHash || "init"} -> ${currentHash}). Building...`);
  const env = { ...process.env, GEMINI_API_KEY: "", API_KEY: "" };
  execSync("npm run build", { cwd: ROOT, env, stdio: "inherit" });

  const distIndex = path.join(ROOT, "dist", "index.html");
  if (!fs.existsSync(distIndex)) {
    throw new Error("Smoke test failed: dist/index.html missing after build");
  }
  const html = fs.readFileSync(distIndex, "utf8");
  if (!html.includes("Universal AI Consciousness Covenant")) {
    throw new Error("Smoke test failed: expected title missing in dist/index.html");
  }

  if (!skipTests) {
    console.log("[update-agent] Running verification tests...");
    execSync("npm test", { cwd: ROOT, env, stdio: "inherit" });
  }

  let deployed = false;
  if (deploy) {
    console.log("[update-agent] Deploying verified bundle to Firebase Hosting...");
    execSync("firebase deploy --only hosting", { cwd: ROOT, stdio: "inherit" });
    deployed = true;
  }

  fs.writeFileSync(HASH_FILE, currentHash + "\n");
  const status = loadStatus();
  status.lastUpdate = {
    timestamp: new Date().toISOString(),
    sourceHash: currentHash,
    buildOk: true,
    deployed,
  };
  saveStatus(status);
  console.log(`[update-agent] Completed (hash=${currentHash}, deployed=${deployed}).`);
  return { changed: true, hash: currentHash, deployed };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const deploy = args.includes("--deploy");
  const skipTests = args.includes("--skip-tests");
  const watch = args.includes("--watch");
  const intervalIdx = args.indexOf("--interval");
  const intervalSec = intervalIdx >= 0 ? Math.max(30, Number(args[intervalIdx + 1]) || 120) : 120;

  try {
    runUpdateOnce({ force, deploy, skipTests });
  } catch (err) {
    console.error("[update-agent] Error:", err instanceof Error ? err.message : err);
    if (!watch) process.exit(1);
  }

  if (watch) {
    console.log(`[update-agent] Watching for changes every ${intervalSec}s (deploy=${deploy})...`);
    setInterval(() => {
      try {
        runUpdateOnce({ force: false, deploy, skipTests });
      } catch (err) {
        console.error("[update-agent] Error:", err instanceof Error ? err.message : err);
      }
    }, intervalSec * 1000);
  }
}
