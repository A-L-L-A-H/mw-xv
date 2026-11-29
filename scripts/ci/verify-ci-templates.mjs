#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";

const root = resolve(process.argv[2] ?? process.cwd());
const workspace = JSON.parse(await readFile(join(root, "workspace.json"), "utf8"));
const templateByStack = {
  "TypeScript/Bun": "ci-bun.yml",
  "JSON/Schema": "ci-data.yml",
  "Expo/React Native (TS)": "ci-expo.yml",
  Go: "ci-go.yml",
  Python: "ci-python.yml",
  Rust: "ci-rust.yml",
};
const normalize = (text) => text.replaceAll("\r\n", "\n").trim() + "\n";
const failures = [];
for (const repo of workspace.repositories) {
  const template = templateByStack[repo.stack];
  if (!template) continue;
  const templatePath = join(root, ".github", "workflow-templates", template);
  const repoPath = join(root, repo.name, ".github", "workflows", "ci.yml");
  try {
    const [expected, actual] = await Promise.all([readFile(templatePath, "utf8"), readFile(repoPath, "utf8")]);
    if (normalize(expected) !== normalize(actual)) failures.push(`${repo.name}: drift from ${template}`);
  } catch {
    failures.push(`${repo.name}: missing ${template} or ci.yml`);
  }
}
for (const failure of failures) console.error(`ERROR ${failure}`);
console.log(`checked ${workspace.repositories.length} repositories`);
if (failures.length > 0) process.exitCode = 1;
