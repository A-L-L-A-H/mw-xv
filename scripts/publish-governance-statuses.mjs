import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { runGh } from './lib/gh-cli.mjs';
import { isCiGatePassing, readJobResults, requiredJobs } from './ci-gate.mjs';

const fullShaPattern = /^[a-f0-9]{40}$/u;
const repositoryPattern = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/u;
const conventionalPattern =
  /^(feat|fix|docs|style|refactor|perf|test|chore|build|ci|revert)(\([a-z0-9-]+\))?: .{1,100}/u;
const nonConventionalCommitPattern = /^(Merge|Revert|fixup!|squash!)/u;

/** @param {{sha:string,runUrl:string,subject:string,results:Record<string,unknown>}} input */
export function buildGovernanceStatuses({ sha, runUrl, subject, results }) {
  if (!fullShaPattern.test(sha ?? '')) throw new Error('Status publication requires a full commit SHA.');
  let parsedUrl;
  try {
    parsedUrl = new URL(runUrl ?? '');
  } catch {
    throw new Error('Status publication requires a valid run URL.');
  }
  if (!['http:', 'https:'].includes(parsedUrl.protocol)) throw new Error('Run URL must use HTTP(S).');
  if (!isCiGatePassing(results, requiredJobs))
    throw new Error('Refusing to publish governance statuses until every CI lane is successful.');
  const commitSubject = String(subject ?? '').split(/\r?\n/u)[0] ?? '';
  if (
    !nonConventionalCommitPattern.test(commitSubject) &&
    !conventionalPattern.test(commitSubject)
  )
    throw new Error('Refusing to publish commitlint status for a non-conventional subject.');
  return [
    {
      context: 'verify',
      state: 'success',
      description: 'Local full verification mirrored by passing CI run',
      target_url: parsedUrl.toString(),
    },
    {
      context: 'commitlint',
      state: 'success',
      description: 'Conventional commit verified by CI gate',
      target_url: parsedUrl.toString(),
    },
    {
      context: 'security',
      state: 'success',
      description: 'Secret scan, CodeQL, and dependency gates passed',
      target_url: parsedUrl.toString(),
    },
  ];
}

/**
 * @param {{repository:string,sha:string,statuses:Array<{context:string,state:string,description:string,target_url:string}>}} input
 * @param {{env?:NodeJS.ProcessEnv,api?:Function}} [io]
 */
export async function publishGovernanceStatuses({ repository, sha, statuses }, io = {}) {
  if (!repositoryPattern.test(repository ?? '')) throw new Error('Repository must be owner/repo.');
  if (!fullShaPattern.test(sha ?? '')) throw new Error('Status publication requires a full commit SHA.');
  if (!Array.isArray(statuses) || statuses.length === 0)
    throw new Error('At least one commit status is required.');
  const api = io.api ?? runGh;
  const env = io.env ?? process.env;
  const published = [];
  for (const status of statuses) {
    await api(
      [
        'api',
        `repos/${repository}/statuses/${sha}`,
        '-f',
        `state=${status.state}`,
        '-f',
        `context=${status.context}`,
        '-f',
        `description=${status.description}`,
        '-f',
        `target_url=${status.target_url}`,
      ],
      { env }
    );
    published.push(status.context);
  }
  return published;
}

const isDirectExecution =
  process.argv[1] !== undefined && fileURLToPath(import.meta.url) === resolve(process.argv[1]);

if (isDirectExecution) {
  try {
    const sha = process.env.GH_SHA ?? '';
    const statuses = buildGovernanceStatuses({
      sha,
      runUrl: process.env.RUN_URL ?? '',
      subject: process.env.COMMIT_SUBJECT ?? '',
      results: readJobResults(process.env, requiredJobs),
    });
    const published = await publishGovernanceStatuses({
      repository: process.env.GH_REPO ?? '',
      sha,
      statuses,
    });
    process.stdout.write(`Published commit statuses: ${published.join(', ')}.\n`);
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  }
}
