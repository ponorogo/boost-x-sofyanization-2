// Boost X edisi 2 entry: deliver POSTS.json to the output directory.
// Node 22 standard library only; no network access.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const sourceDir = process.env.MAKEFUN_BOT_DIR
  ? resolve(process.env.MAKEFUN_BOT_DIR)
  : dirname(fileURLToPath(import.meta.url));

const outputDir = process.env.MAKEFUN_OUTPUT_DIR
  ? resolve(process.env.MAKEFUN_OUTPUT_DIR)
  : "/output";

const postsBytes = readFileSync(join(sourceDir, "POSTS.json"));

// Validate POSTS.json before copying it to the output directory.
function fail(message: string): never {
  console.error(`Error: invalid POSTS.json: ${message}`);
  process.exit(1);
}

let parsed: unknown;
try {
  parsed = JSON.parse(postsBytes.toString("utf8"));
} catch (error) {
  fail(`failed to parse JSON (${error instanceof Error ? error.message : String(error)})`);
}

if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
  fail('expected an object of the form {"posts": [...]}');
}

const keys = Object.keys(parsed);
if (keys.length !== 1 || keys[0] !== "posts") {
  fail('expected exactly one key, "posts"');
}

const posts = (parsed as { posts: unknown }).posts;
if (!Array.isArray(posts)) {
  fail('"posts" must be an array');
}
if (posts.length < 1 || posts.length > 4) {
  fail(`"posts" must contain 1-4 items, got ${posts.length}`);
}

const postUrlPattern =
  /^https:\/\/(?:(?:www|mobile)\.)?(?:x\.com|twitter\.com)\/[A-Za-z0-9_]{1,15}\/status\/([0-9]+)$/;
const seenIds = new Set<string>();
for (const [index, post] of posts.entries()) {
  if (typeof post !== "string") {
    fail(`posts[${index}] must be a string`);
  }
  const match = postUrlPattern.exec(post);
  if (!match) {
    fail(
      `posts[${index}] is not a valid X post URL ` +
        `(expected https://x.com/<handle>/status/<numeric id>): ${post}`,
    );
  }
  const id = match[1];
  if (seenIds.has(id)) {
    fail(`duplicate post id ${id} at posts[${index}]`);
  }
  seenIds.add(id);
}

mkdirSync(outputDir, { recursive: true });
const destination = join(outputDir, "POSTS.json");
writeFileSync(destination, postsBytes);

console.log(destination);
