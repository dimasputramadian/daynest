#!/usr/bin/env node
/**
 * Build-driven service worker cache versioning.
 *
 * Recomputes `const VERSION = "..."` in `public/sw.js` from a content hash of:
 *   - service worker template (with VERSION normalized)
 *   - every precached public asset (+ /offline shell source) listed in PRECACHE
 *   - package.json version
 * VERSION changes whenever builds, templates, or cached assets change. Cache
 * activation then evicts `daynest-*` caches whose key no longer matches.
 */
import { readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const swPath = path.join(root, "public", "sw.js");
const pkgPath = path.join(root, "package.json");

const VERSION_LINE = /const VERSION = "[^"]*";/;
const PRECACHE_BLOCK = /const PRECACHE = \[([\s\S]*?)\];/;

function extractPrecache(template) {
  const match = template.match(PRECACHE_BLOCK);
  if (!match) return [];
  const urls = [...match[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
  if (!urls.includes("/offline")) urls.unshift("/offline");
  return urls.filter((u) => u.startsWith("/"));
}

function urlToPublicFile(url) {
  // Precache URLs map to files under public/. /offline is generated; hash its
  // source components so shell changes bump the version.
  if (url === "/offline") return null;
  const clean = url.split("?")[0];
  return path.join(root, "public", clean.replace(/^\//, ""));
}

async function main() {
  const swRaw = await readFile(swPath, "utf8");
  if (!VERSION_LINE.test(swRaw)) throw new Error("public/sw.js has no `const VERSION = \"...\";` line");

  const template = swRaw.replace(VERSION_LINE, 'const VERSION = "__DAYNEST_VERSION__";');
  const pkg = JSON.parse(await readFile(pkgPath, "utf8"));

  const hash = createHash("sha256");
  hash.update(`daynest-sw\npackage-version:${pkg.version ?? "0.0.0"}\n`);
  hash.update(template);

  const precacheUrls = extractPrecache(template);
  for (const url of precacheUrls.sort()) {
    hash.update(`\n--- asset ${url} ---\n`);
    if (url === "/offline") {
      const offlineSource = path.join(root, "src", "app", "offline", "page.tsx");
      if (existsSync(offlineSource)) hash.update(await readFile(offlineSource));
      continue;
    }
    if (url === "/manifest.webmanifest") {
      const manifestSource = path.join(root, "src", "app", "manifest.ts");
      if (existsSync(manifestSource)) hash.update(await readFile(manifestSource));
      const file = urlToPublicFile(url);
      if (file && existsSync(file)) hash.update(await readFile(file));
      continue;
    }
    const file = urlToPublicFile(url);
    if (file && existsSync(file)) {
      hash.update(await readFile(file));
    } else if (file) {
      hash.update("__missing__");
      console.warn(`[generate-sw] precache asset missing (will be skipped at runtime): ${url}`);
    }
  }

  const version = hash.digest("hex").slice(0, 16);
  // Rebuild from current sw, replacing only the version value.
  const output = swRaw.replace(VERSION_LINE, `const VERSION = "${version}";`);

  if (output === swRaw) {
    console.log(`[generate-sw] VERSION unchanged (${version})`);
  } else {
    await writeFile(swPath, output, "utf8");
    console.log(`[generate-sw] VERSION -> ${version}`);
  }

  // Sanity: output must still contain version + precache markers.
  if (!VERSION_LINE.test(output)) throw new Error("internal: version line lost");
}

main().catch((error) => {
  console.error("[generate-sw] failed", error);
  process.exit(1);
});
