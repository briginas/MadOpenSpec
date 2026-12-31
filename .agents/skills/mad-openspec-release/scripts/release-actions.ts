import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {activeRunStatuses, releaseJobs} from '../../../../scripts/release-jobs.ts';
import {releaseWorkflow} from '../../../../scripts/release-evidence.ts';
import type {Github} from '../../../../scripts/release-evidence.ts';
import {objectId} from './release-approval-records.ts';
import {git} from './release-preparation-git.ts';

export const workflowEndpoint = '/actions/workflows/release.yml';
export type Run = {
  id: number;
  run_attempt: number;
  workflow_id: number;
  path: string;
  event: string;
  head_branch: string;
  head_sha: string;
  display_title: string;
  created_at: string;
  status: string;
  conclusion: string | null;
  repository: {full_name: string};
  head_repository: {full_name: string};
};

export function positiveId(value: number) {
  return Number.isSafeInteger(value) && value > 0;
}

export async function activeWorkflow(github: Github) {
  const workflow = await github.json(workflowEndpoint);
  assert.ok(positiveId(workflow?.id) && workflow.path === releaseWorkflow && workflow.state === 'active',
    'The exact Release workflow is unavailable.');
  return workflow.id as number;
}

export async function recoveryMain(github: Github) {
  const main = git(['ls-remote', '--refs', 'origin', 'refs/heads/main']).stdout.trim().split('\t');
  assert.ok(objectId.test(main[0]) && main[1] === 'refs/heads/main', 'Cannot pin the remote main branch.');
  const source = main[0];
  const paths = [releaseWorkflow, 'scripts/release-candidate.ts', 'scripts/release-draft.ts',
    'scripts/release-evidence.ts', 'scripts/release-github.ts', 'scripts/release-jobs.ts'];
  await Promise.all(paths.map(async path => {
    const file = await github.json('/contents/' + path + '?ref=' + source);
    assert.ok(file?.encoding === 'base64' && typeof file.content === 'string' &&
      Buffer.from(file.content, 'base64').equals(readFileSync(new URL('../../../../' + path, import.meta.url))),
    'The release workflow on main differs from the workflow used to offer recovery: ' + path);
  }));
  return source;
}

export async function listRuns(github: Github, workflow: number, tag: string, source: string, object: string, since?: string) {
  const endpoint = '/actions/workflows/' + workflow + '/runs';
  const push = await Promise.all([...new Set([source, object])].map(head =>
    github.paged(endpoint + '?event=push&head_sha=' + head, 'workflow_runs')));
  const retry = await github.paged(endpoint + '?event=workflow_dispatch&branch=main' +
    (since ? '&created=' + encodeURIComponent('>=' + since.replace(/\.\d+Z$/, 'Z')) : ''), 'workflow_runs');
  const pushes = (push.flat() as Run[]).filter(run => run.head_branch === tag);
  const title = 'Release ' + tag;
  const retries = (retry as Run[]).filter(run => run.display_title === title || run.display_title?.startsWith(title + ' / '));
  return {pushes: [...new Map(pushes.map(run => [run.id, run])).values()], retries};
}

export async function observeRun(github: Github, listed: Run, workflow: number, event: 'push' | 'workflow_dispatch',
  branch: string, heads: string[], title?: string, since?: string) {
  assert.ok(positiveId(listed.id), 'Missing Release run ID.');
  const endpoint = '/actions/runs/' + listed.id;
  const label = 'Release run ' + listed.id + ' attempt 1';
  const run: Run = await github.json(endpoint).catch(error => {
    throw Error(label + ' metadata unavailable: ' + error.message, {cause: error});
  });
  assert.ok(run?.id === listed.id && run.workflow_id === workflow &&
    (run.path === releaseWorkflow || run.path.startsWith(releaseWorkflow + '@')) &&
    run.repository?.full_name?.toLowerCase() === github.repository.toLowerCase() &&
    run.head_repository?.full_name?.toLowerCase() === github.repository.toLowerCase() &&
    run.event === event && run.head_branch === branch && heads.includes(run.head_sha) &&
    (!title || run.display_title === title) && Number.isFinite(Date.parse(run.created_at)) &&
    (!since || Date.parse(run.created_at) >= Math.floor(Date.parse(since) / 1000) * 1000),
  label + ' does not match the recorded trigger.');
  assert.equal(run.run_attempt, 1, label + ': Unexpected Actions rerun attempt. Recovery requires its own authorized dispatch.');
  assert.ok(activeRunStatuses.includes(run.status) || (run.status === 'completed' && typeof run.conclusion === 'string'),
    label + ' has unknown status.');
  const evidence = await releaseJobs(github, run);
  return {id: run.id, attempt: run.run_attempt, workflow, event, source: run.head_sha,
    url: 'https://github.com/' + github.repository + '/actions/runs/' + run.id + '/attempts/' + run.run_attempt,
    status: run.status, conclusion: run.conclusion, active: activeRunStatuses.includes(run.status), ...evidence};
}
