import assert from 'node:assert/strict';
import test from 'node:test';
import { requiredJobs } from './ci-gate.mjs';
import {
  buildGovernanceStatuses,
  publishGovernanceStatuses,
} from './publish-governance-statuses.mjs';

const sha = 'f'.repeat(40);
const runUrl = 'https://github.com/A-L-L-A-H/mw-xv/actions/runs/46248584795';
const results = Object.fromEntries(requiredJobs.map((job) => [job, 'success']));
const statuses = [
  {
    context: 'verify',
    state: 'success',
    description: 'Local full verification mirrored by passing CI run',
    target_url: runUrl,
  },
  {
    context: 'commitlint',
    state: 'success',
    description: 'Conventional commit verified by CI gate',
    target_url: runUrl,
  },
  {
    context: 'security',
    state: 'success',
    description: 'Secret scan, CodeQL, and dependency gates passed',
    target_url: runUrl,
  },
];

test('builds three required governance statuses from green CI evidence', () => {
  assert.deepEqual(
    buildGovernanceStatuses({ sha, runUrl, subject: 'fix(ci): publish governance statuses', results }),
    statuses
  );
  assert.deepEqual(
    buildGovernanceStatuses({ sha, runUrl, subject: 'Merge pull request #522', results }).map(
      (status) => status.context
    ),
    ['verify', 'commitlint', 'security']
  );
});

test('refuses status publication without exact green evidence or a conventional subject', () => {
  assert.throws(
    () => buildGovernanceStatuses({ sha: 'short', runUrl, subject: 'fix: x', results }),
    /full commit SHA/u
  );
  assert.throws(
    () => buildGovernanceStatuses({ sha, runUrl: 'ftp://example.test/run', subject: 'fix: x', results }),
    /HTTP\(S\)/u
  );
  assert.throws(
    () =>
      buildGovernanceStatuses({
        sha,
        runUrl,
        subject: 'fix: x',
        results: { ...results, 'unit-tests': 'failure' },
      }),
    /every CI lane is successful/u
  );
  assert.throws(
    () => buildGovernanceStatuses({ sha, runUrl, subject: 'unconventional subject', results }),
    /non-conventional subject/u
  );
});

test('publishes each status through the GitHub CLI with immutable fields', async () => {
  const calls = [];
  const published = await publishGovernanceStatuses(
    { repository: 'A-L-L-A-H/mw-xv', sha, statuses },
    {
      api: async (args, options) => {
        calls.push({ args, options });
      },
      env: { GH_TOKEN: 'test-token' },
    }
  );
  assert.deepEqual(published, ['verify', 'commitlint', 'security']);
  assert.equal(calls.length, 3);
  assert.deepEqual(calls[0].args, [
    'api',
    `repos/A-L-L-A-H/mw-xv/statuses/${sha}`,
    '-f',
    'state=success',
    '-f',
    'context=verify',
    '-f',
    'description=Local full verification mirrored by passing CI run',
    '-f',
    `target_url=${runUrl}`,
  ]);
  assert.equal(calls[0].options.env.GH_TOKEN, 'test-token');
  assert.deepEqual(
    calls.map(({ args }) => args.find((arg) => arg.startsWith('context='))),
    ['context=verify', 'context=commitlint', 'context=security']
  );
});
