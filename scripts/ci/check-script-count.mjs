#!/usr/bin/env node
import { readdir, readFile } from "node:fs/promises";
import { basename, extname, join, relative, resolve } from "node:path";

const root = resolve(process.argv[2] ?? process.cwd());
const policyPath = resolve(process.argv[3] ?? join(root, "quality-policy.json"));
const policy = JSON.parse(await readFile(policyPath, "utf8"));
const config = policy.scriptsPolicy;
const ignored = new Set(policy.excludeDirs ?? []);
const allowed = new Set(config.allowedExtensions ?? []);
const forbidden = new Set(config.forbiddenExtensions ?? []);
const forbiddenPrefixes = config.forbiddenPrefixes ?? [];
const buckets = new Set(config.canonicalBuckets ?? []);
const repoName = basename(root);
const max = config.repoOverrides?.[repoName] ?? (repoName === "mw-xv" ? config.maxScripts.monorepo : config.maxScripts.default);

async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  const result = [];
  for (const entry of entries) {
    if (ignored.has(entry.name) || entry.name.startsWith(".")) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) result.push(...await walk(path));
    else result.push(path);
  }
  return result;
}

const files = (await walk(root)).filter((path) => {
  const rel = relative(root, path).replaceAll("\\", "/");
  return rel.startsWith("scripts/") && allowed.has(extname(path));
});
const violations = [];
for (const path of files) {
  const rel = relative(root, path).replaceAll("\\", "/");
  const parts = rel.split("/");
  const name = basename(path);
  if (forbidden.has(extname(path))) violations.push(`${rel}: forbidden extension`);
  if (forbiddenPrefixes.some((prefix) => name.startsWith(prefix))) violations.push(`${rel}: forbidden prefix`);
  if (parts.length > 2 && !buckets.has(parts[1])) violations.push(`${rel}: non-canonical scripts bucket`);
}
if (files.length > max) violations.push(`script count ${files.length} exceeds ${max} for ${repoName}`);
for (const violation of violations) console.error(`ERROR ${violation}`);
console.log(`${repoName}: ${files.length} scripts (limit ${max})`);
if (violations.length > 0) process.exitCode = 1;
