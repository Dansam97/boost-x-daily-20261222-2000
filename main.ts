// Boost-X Daily 20261222-2000 — penyalin POSTS.json untuk grader make.fun.
// Node 22, pustaka standar saja, tanpa jaringan dan tanpa jam dinding:
// dua kali jalan selalu menulis byte yang sama persis.
import { copyFileSync, existsSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoDir = dirname(fileURLToPath(import.meta.url));
const botDir = resolve(process.env.MAKEFUN_BOT_DIR ?? "/bot");
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? "/output");

// POSTS.json dicari dulu di direktori bot, lalu di samping berkas ini.
const candidates = [join(botDir, "POSTS.json"), join(repoDir, "POSTS.json")];
const sourcePath = candidates.find((candidate) => existsSync(candidate));
if (!sourcePath) {
  console.error(`POSTS.json tidak ditemukan di ${botDir} maupun ${repoDir}`);
  process.exit(1);
}

let parsed: unknown;
try {
  parsed = JSON.parse(readFileSync(sourcePath, "utf8"));
} catch {
  console.error("POSTS.json bukan JSON yang valid");
  process.exit(1);
}

const posts =
  parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)
    ? (parsed as { posts?: unknown }).posts
    : undefined;
if (!Array.isArray(posts) || posts.length > 4) {
  console.error('POSTS.json harus berbentuk {"posts": [...]} dengan maksimal 4 URL');
  process.exit(1);
}

const statusIds = new Set<string>();
for (const [index, post] of posts.entries()) {
  if (typeof post !== "string") {
    console.error(`posts[${index}] harus berupa string URL`);
    process.exit(1);
  }
  let url: URL;
  try {
    url = new URL(post.trim());
  } catch {
    console.error(`posts[${index}] bukan URL valid: ${post}`);
    process.exit(1);
  }
  const hostOk = /(^|\.)(x\.com|twitter\.com)$/.test(url.hostname);
  // Bentuk /<handle>/status/<id> dan /i/web/status/<id> sama-sama dibaca house.
  const match = url.pathname.match(/\/(?:i\/web\/)?status\/(\d+)\/?$/);
  if (url.protocol !== "https:" || !hostOk || !match) {
    console.error(`posts[${index}] harus URL status https://x.com/... : ${post}`);
    process.exit(1);
  }
  if (statusIds.has(match[1])) {
    console.error(`posts[${index}] mengulang post yang sama: ${post}`);
    process.exit(1);
  }
  statusIds.add(match[1]);
}

mkdirSync(outputDir, { recursive: true });
copyFileSync(sourcePath, join(outputDir, "POSTS.json"));
