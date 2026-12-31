import assert from 'node:assert/strict';
import {positiveId} from './release-draft.ts';
import type {DraftOrigin, ReleaseHandoff} from './release-draft.ts';
import {releaseStep, releaseWorkflow} from './release-evidence.ts';
import type {Github} from './release-evidence.ts';

export const activeRunStatuses = ['queued', 'requested', 'waiting', 'pending', 'in_progress'];
const stages = ['check', 'package', 'publish', 'release'] as const;
type Attempt = {id: number; run_attempt: number; head_sha: string; status: string};
type Step = {name: string; status: string; conclusion: string | null};
type Job = {id: number; run_id: number; run_attempt?: number; head_sha: string; name: string;
  status: string; conclusion: string | null; steps: Step[]};

function checkPackage(jobs: Map<string, Job>) {
  for (const stage of ['check', 'package']) {
    const job = jobs.get(stage);
    if (!job) return 'Missing ' + stage + ' job.';
    if (job.status !== 'completed' || job.conclusion !== 'success')
      return 'Unsuccessful ' + stage + ' job (' + job.status + ', ' + job.conclusion + ').';
  }
  const steps = jobs.get('package')!.steps;
  for (const name of ['Verify installed profiles, legacy refusal, closure and inspection refusal',
    'Recheck the approved archive before handoff']) {
    const matches = steps.filter(step => step.name === name);
    if (matches.length !== 1) return 'Expected one package step "' + name + '", found ' + matches.length + '.';
    const [step] = matches;
    if (step.status !== 'completed' || step.conclusion !== 'success')
      return 'Unsuccessful package step "' + name + '" (' + step.status + ', ' + step.conclusion + ').';
  }
}

export async function releaseJobs(github: Github, run: Attempt) {
  try {
    return await readJobs(github, run);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw Error('Release run ' + run.id + ' attempt ' + run.run_attempt + ' jobs: ' + detail, {cause: error});
  }
}

async function readJobs(github: Github, run: Attempt) {
  // The attempt-specific endpoint also scopes responses that omit the optional job.run_attempt.
  const endpoint = '/actions/runs/' + run.id + '/attempts/' + run.run_attempt + '/jobs';
  const jobs = await github.paged(endpoint, 'jobs') as Job[];
  const ids = new Set<number>();
  const byStage = new Map<string, Job>();
  for (const job of jobs) {
    assert.ok(job && typeof job.name === 'string', 'Missing Release job name.');
    const stage = job.name === 'check / check' ? 'check' : job.name;
    assert.ok(job.run_id === run.id && (job.run_attempt === undefined || job.run_attempt === run.run_attempt) &&
      job.head_sha === run.head_sha, 'Conflicting run, attempt or head revision for ' + stage + ' job.');
    assert.ok(positiveId(job.id) && !ids.has(job.id) && (stages as readonly string[]).includes(stage) &&
      !byStage.has(stage) && Array.isArray(job.steps) && job.steps.every(step => typeof step?.name === 'string') &&
      (activeRunStatuses.includes(job.status) || job.status === 'completed'), 'Conflicting Release job evidence for ' + stage + '.');
    assert.ok(run.status !== 'completed' || job.status === 'completed',
      'The completed Release run still reports an active ' + stage + ' job.');
    ids.add(job.id);
    byStage.set(stage, job);
  }
  const summaries = stages.map(stage => {
    const job = byStage.get(stage);
    return {stage, id: job?.id, status: job?.status ?? 'not-reported', conclusion: job?.conclusion ?? null,
      affectedSteps: job?.steps.filter(step => step.status !== 'completed' ||
        ['failure', 'timed_out', 'cancelled'].includes(step.conclusion ?? '')).map(step => step.name) ?? []};
  });
  const successful = (stage: string) => byStage.get(stage)?.status === 'completed' && byStage.get(stage)?.conclusion === 'success';
  const packageIssue = checkPackage(byStage);
  const packageVerified = !packageIssue;
  const published = packageVerified && successful('publish');
  const releaseVerified = published && (successful('release') || byStage.get('release')?.steps.some(step =>
    (step.name === releaseStep || step.name === 'Create the GitHub Release') && step.status === 'completed' &&
    ['success', 'failure', 'cancelled', 'timed_out'].includes(step.conclusion ?? '')));
  return {jobs: summaries, packageVerified, published, releaseVerified: Boolean(releaseVerified), packageIssue};
}

export function requireDraftJobs(evidence: Awaited<ReturnType<typeof releaseJobs>>, label: string) {
  assert.ok(evidence.releaseVerified, label + ': ' + (evidence.packageIssue ??
    (evidence.published ? 'Missing Release step evidence.' : 'Missing successful publish job.')));
}

export async function verifyDraftOrigin(github: Github, handoff: ReleaseHandoff, origin: DraftOrigin) {
  const label = 'Release run ' + origin.run + ' attempt ' + origin.attempt;
  const [workflow, run] = await Promise.all([
    github.json('/actions/workflows/release.yml'), github.json('/actions/runs/' + origin.run),
  ]).catch(error => {
    throw Error(label + ' metadata unavailable: ' + error.message, {cause: error});
  });
  assert.ok(positiveId(workflow?.id) && workflow.path === releaseWorkflow && run?.id === origin.run &&
    run.run_attempt === origin.attempt && run.workflow_id === workflow.id &&
    (run.path === releaseWorkflow || run.path?.startsWith(releaseWorkflow + '@')) &&
    run.repository?.full_name?.toLowerCase() === github.repository.toLowerCase() &&
    run.head_repository?.full_name?.toLowerCase() === github.repository.toLowerCase() &&
    run.status === 'completed' && typeof run.conclusion === 'string', label + ' cannot be verified.');
  const title = 'Release ' + handoff.tag;
  assert.ok((run.event === 'push' && run.head_branch === handoff.tag &&
    [handoff.object, handoff.source].includes(run.head_sha) && run.display_title === title) ||
    (run.event === 'workflow_dispatch' && run.head_branch === 'main' && /^[a-f0-9]{40}$/.test(run.head_sha) &&
      run.display_title?.startsWith(title + ' / ')), label + ' does not match the approved tag workflow.');
  requireDraftJobs(await releaseJobs(github, run), label);
}
