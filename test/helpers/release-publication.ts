import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import type {ServerResponse} from 'node:http';
import {join} from 'node:path';
import type {TestContext} from 'node:test';
import type {Run} from '../../.agents/skills/mad-openspec-release/scripts/release-actions.ts';
import {
  approvalRecord, assemble, candidateKey, readCandidate, record,
} from '../../.agents/skills/mad-openspec-release/scripts/release-approval-records.ts';
import {fileHash, writeEvidence} from '../../.agents/skills/mad-openspec-release/scripts/release-qualification-source.ts';
import {reviewEvidence} from '../../.agents/skills/mad-openspec-release/scripts/release-qualification-evidence.ts';
import {archiveIntegrity, publicRegistry, releaseNotes, releaseStep, releaseWorkflow} from '../../scripts/release-evidence.ts';
import {packument, releaseCheckout} from './release-checkout.ts';
import {qualificationFixture, syntheticArchive} from './release-qualification.ts';
import {releaseService, requestBytes, respond} from './release-service.ts';

const scripts = './.agents/skills/mad-openspec-release/scripts/';
const repository = {full_name: 'test/rehearsal'};
const workflow = 84;
const api = '/repos/' + repository.full_name;
const pushStage = 'Run actions/download-artifact@v4';
export const workflowScripts = ['scripts/release-candidate.ts', 'scripts/release-draft.ts',
  'scripts/release-evidence.ts', 'scripts/release-github.ts', 'scripts/release-jobs.ts'];

export const useSimulatedServices = `
import assert from 'node:assert/strict';
const endpoint = new URL(process.env.npm_config_registry);
const fetchLocally = globalThis.fetch;
globalThis.fetch = (input, options) => {
  const url = new URL(input);
  const rewrite = ['https://api.github.com', 'https://uploads.github.com', 'https://registry.npmjs.org'].includes(url.origin);
  assert.ok(rewrite || url.origin === endpoint.origin, 'Unexpected network request: ' + url.origin);
  const headers = new Headers(options?.headers);
  if (process.env.MAD_PUBLICATION_CLIENT) headers.set('x-test-client', process.env.MAD_PUBLICATION_CLIENT);
  if (url.origin === 'https://registry.npmjs.org') headers.set('x-test-registry', url.origin);
  return fetchLocally(rewrite ? new URL(url.pathname + url.search, endpoint) : url, {...options, headers});
};
`;

// Frozen output of the original installation procedure, independent of the current validator.
export const installedChecks = [
  'npm archive integrity and SHA-256',
  'installed CLI, BMAD profiles and signed reader',
  ...['native-without-receipt', 'native-with-receipt', 'migrated-without-receipt', 'migrated-with-receipt']
    .map(name => name + ': edited skills refused, preview, update, repeat and inspection parity'),
];

const runPublication = `
import {appendFileSync} from 'node:fs';
import {githubApi, publishedArchive} from './scripts/release-evidence.ts';
import {pushReleaseTag} from '${scripts}release-approval.ts';
import {publication} from '${scripts}release-publication.ts';
${useSimulatedServices}

let lastVerified = 'none';
try {
  const state = await publication(process.argv.slice(2), step => {lastVerified = step;}, {
    github: origin => {
      assert.equal(origin, process.env.MAD_PUBLICATION_ORIGIN);
      return githubApi('${repository.full_name}', 'synthetic');
    },
    push: (origin, ref, object) => {
      appendFileSync(process.env.MAD_PUBLICATION_CALLS, JSON.stringify({origin, ref, object}) + '\\n');
      if (process.env.MAD_PUBLICATION_PUSH === 'timeout') throw Error('Simulated Git timeout');
      const refusal = pushReleaseTag(origin, ref, object);
      if (!refusal && process.env.MAD_PUBLICATION_PUSH === 'lose-response') throw Error('Simulated lost Git response');
      return refusal;
    },
    registry: publishedArchive,
    install: async (handoff, bytes) => {
      const mode = process.env.MAD_INSTALL_MODE || 'success';
      assert.deepEqual(bytes, Buffer.from('${syntheticArchive.toString('base64')}', 'base64'));
      appendFileSync(process.env.MAD_INSTALL_CALLS, mode + '\\n');
      if (mode === 'fail') throw Error('Simulated installation failure');
      const checks = ${JSON.stringify(installedChecks)};
      if (mode === 'partial') checks.pop();
      if (mode === 'interrupt') process.exit(77);
      return {version: handoff.summary.version, readerSha256: handoff.candidate.approval.readerSha256, checks};
    },
  });
  console.log(JSON.stringify({lastVerified, ...state}));
} catch (error) {
  console.error('Last verified step: ' + lastVerified + '. ' + error.message);
  process.exitCode = 1;
}
`;

const sourceEvidence = `
import {sourceEvidence} from '${scripts}release-qualification-source.ts';
console.log(JSON.stringify(await sourceEvidence(...process.argv.slice(1))));
`;

export type Dispatch = {ref: string; inputs: {tag: string; request: string; 'tag-object': string;
  'main-source': string; 'publish-if-missing': boolean; 'draft-recovery'?: string}};
type DispatchResponse = 'refused' | 'generic-422' | 'unavailable' | 'accepted' | 'lost';

function jobs(run: Run, failedInRelease: boolean, missingPackageCheck: boolean) {
  if (run.status === 'queued') return [];
  const step = (name: string, conclusion: string | null = 'success') =>
    ({name, status: conclusion ? 'completed' : 'in_progress', conclusion});
  const successful = run.conclusion === 'success';
  return ['check / check', 'package', 'publish', 'release'].map((name, i) => ({
    id: run.id * 10 + i, run_id: run.id, run_attempt: 1, name, head_sha: run.head_sha,
    status: run.status, conclusion: run.status !== 'completed' ? null :
      successful || i < (failedInRelease ? 3 : 2) ? 'success' : i === (failedInRelease ? 3 : 2) ? 'failure' : 'skipped',
    steps: i === 1 ? [
      ...(missingPackageCheck ? [] : [step('Verify installed profiles, legacy refusal, closure and inspection refusal')]),
      step('Recheck the approved archive before handoff'),
    ] : i === 2 ? [step(pushStage, successful || failedInRelease ? 'success' : run.conclusion)] :
      failedInRelease ? [step(releaseStep, successful ? 'success' : run.conclusion)] : [],
  }));
}

export type JobEdit = (rows: ReturnType<typeof jobs>) => void;

export async function publicationFixture(t: TestContext) {
  const runs: Run[] = [];
  const hidden = new Set<number>();
  const dispatchCalls: Dispatch[] = [];
  const acceptedDispatches: number[] = [];
  const callsByClient = new Map<string, number>();
  const waiting: ServerResponse[] = [];
  const releases = releaseService(repository.full_name);
  const failedInRelease = new Set<number>();
  const missingPackageCheck = new Set<number>();
  const jobEdits = new Map<number, JobEdit | null>();
  const npmWrites: Buffer[] = [];
  const workflowFiles = new Map<string, string>();
  let version = '';
  let source = '';
  let tag = '';
  let notes = '';
  let workflowBytes = '';
  let report = Buffer.alloc(0);
  let registryStatus: number | undefined;
  let integrity = archiveIntegrity(syntheticArchive);
  let archive: Buffer = syntheticArchive;
  let afterNpmDownload: (() => void) | undefined;
  let dispatchResponse: DispatchResponse = 'refused';
  let synchronize = false;

  function addRun(event: 'push' | 'workflow_dispatch', request?: Dispatch) {
    const run: Run = {id: 100 + runs.length, run_attempt: 1, workflow_id: workflow, path: releaseWorkflow,
      event, head_branch: event === 'push' ? tag : 'main', head_sha: request?.inputs['main-source'] ?? source,
      display_title: 'Release ' + tag + (request ? ' / ' + request.inputs.request : ''),
      created_at: new Date().toISOString(), status: 'queued', conclusion: null,
      repository, head_repository: repository};
    runs.push(run);
    return run;
  }

  const checkout = await releaseCheckout(t, [releaseWorkflow, ...workflowScripts, 'scripts/inspection/reader.c'],
    (request, response) => {
      const url = new URL(request.url!, 'http://localhost');
      const path = url.pathname;
      const client = request.headers['x-test-client'];
      if (path === '/simulated-npm-publish' && request.method === 'POST') {
        void requestBytes(request).then(bytes => {
          npmWrites.push(bytes);
          if (checkout.published.has(version)) {
            respond(response, 409, {});
          } else {
            checkout.published.add(version);
            archive = bytes;
            integrity = archiveIntegrity(bytes);
            respond(response, 201, {});
          }
        });
        return true;
      }
      if (synchronize && path === '/mad-openspec' && typeof client === 'string') {
        const reads = (callsByClient.get(client) ?? 0) + 1;
        callsByClient.set(client, reads);
        // Both invocations have reconciled their offers twice when they start
        // the final handoff check. Release them together to race the claim.
        if (reads === 5) {
          waiting.push(response);
          if (waiting.length === 2) {
            for (const pending of waiting.splice(0)) respond(pending, 200, packument(checkout.published));
            synchronize = false;
          }
          return true;
        }
      }
      if (version && path === '/mad-openspec/' + version) {
        const base = request.headers['x-test-registry'] ? publicRegistry : checkout.endpoint + '/';
        const tarball = base + 'mad-openspec/-/mad-openspec-' + version + '.tgz';
        respond(response, registryStatus ?? (checkout.published.has(version) ? 200 : 404),
          {name: 'mad-openspec', version, dist: {integrity, tarball}});
        return true;
      }
      if (version && path === '/mad-openspec/-/mad-openspec-' + version + '.tgz') {
        response.end(archive);
        const hook = afterNpmDownload;
        afterNpmDownload = undefined;
        hook?.();
        return true;
      }
      if (path === api || path.startsWith(api + '/releases')) return releases.serve(request, response, url);
      if (!path.startsWith(api + '/')) return false;
      const route = path.slice(api.length);
      if (route === '/actions/workflows/release.yml') {
        respond(response, 200, {id: workflow, path: releaseWorkflow, state: 'active'});
      } else if (route === '/actions/workflows/' + workflow + '/runs') {
        const matching = runs.filter(run => !hidden.has(run.id) && run.event === url.searchParams.get('event') &&
          (!url.searchParams.has('head_sha') || run.head_sha === url.searchParams.get('head_sha')));
        respond(response, 200, {total_count: matching.length, workflow_runs: matching});
      } else if (route === '/actions/workflows/' + workflow + '/dispatches' && request.method === 'POST') {
        const mode = dispatchResponse;
        let body = '';
        request.setEncoding('utf8').on('data', chunk => {body += chunk;}).on('end', () => {
          const dispatch: Dispatch = JSON.parse(body);
          dispatchCalls.push(dispatch);
          if (mode === 'refused') {
            respond(response, 422, {message: 'Validation Failed', errors: [{field: 'ref', code: 'invalid'}]});
          } else if (mode === 'generic-422') {
            respond(response, 422, {message: 'Request could not be processed'});
          } else if (mode === 'unavailable') {
            respond(response, 503, {message: 'Unavailable'});
          } else {
            const run = addRun('workflow_dispatch', dispatch);
            hidden.add(run.id);
            acceptedDispatches.push(run.id);
            if (mode === 'lost') response.destroy();
            else respond(response, 200, {workflow_run_id: run.id});
          }
        });
      } else if (route.startsWith('/actions/runs/')) {
        const run = runs.find(row => row.id === Number(route.split('/')[3]));
        if (!run) respond(response, 404, {});
        else if (route.endsWith('/attempts/1/jobs')) {
          const result = jobs(run, failedInRelease.has(run.id), missingPackageCheck.has(run.id));
          const edit = jobEdits.get(run.id);
          if (edit === null) respond(response, 503, {});
          else {
            edit?.(result);
            respond(response, 200, {total_count: result.length, jobs: result});
          }
        } else respond(response, 200, run);
      } else if (route.startsWith('/contents/')) {
        const path = route.slice('/contents/'.length);
        const content = path === releaseWorkflow ? workflowBytes : workflowFiles.get(path);
        respond(response, content ? 200 : 404, {encoding: 'base64', content});
      } else respond(response, 404, {});
      return true;
    });

  const preparation = await checkout.plan();
  await checkout.call('apply', preparation.file, preparation.reviewId);
  const verified = await checkout.call('commit', preparation.file, preparation.reviewId);
  source = verified.source;
  version = verified.version;
  tag = 'v' + version;
  notes = releaseNotes(await checkout.read('CHANGELOG.md'), version);
  const originalWorkflow = Buffer.from(await checkout.read(releaseWorkflow)).toString('base64');
  workflowBytes = originalWorkflow;
  for (const file of workflowScripts) workflowFiles.set(file, Buffer.from(await checkout.read(file)).toString('base64'));
  const reviewed = await checkout.node(['--input-type=module', '--eval', sourceEvidence,
    preparation.file, preparation.reviewId, source]);
  const {attempt, audit} = qualificationFixture(t, source, reviewed,
    {file: preparation.file, id: preparation.reviewId});
  writeEvidence(join(attempt.directory, 'audit.json'), audit);
  const evidence = reviewEvidence(attempt);
  assert.equal(evidence.state, 'audit-ready');
  const qualified = await checkout.callSkill('release-qualification.ts', 'confirm',
    attempt.directory, attempt.id, evidence.audit.sha256, 'Synthetic maintainer');
  const reportPath = join(attempt.directory, 'qualification.md');
  report = readFileSync(reportPath);
  const handoff = [attempt.directory, attempt.id, qualified.reportSha256];
  const consumer = {candidate: candidateKey(attempt, qualified.reportSha256), reviewer: 'Synthetic consumer',
    reviewedAt: new Date().toISOString()};
  record(attempt.directory, 'consumer-review', consumer);
  assemble(attempt, approvalRecord(attempt, consumer, 'Synthetic maintainer', new Date().toISOString()));
  const candidate = readCandidate(attempt, consumer)!;
  record(attempt.directory, 'privacy-review', {commit: candidate.commit, reviewer: 'Synthetic maintainer'});
  const ref = 'refs/tags/' + tag;
  const candidateRef = 'refs/heads/release-candidates/' + tag;
  const remoteGit = (...args: string[]) => checkout.git('--git-dir=' + checkout.remote, ...args);
  const remote = {remote: 'origin', url: checkout.remote};
  record(attempt.directory, 'push-source', {action: 'push-source', ...remote, ref: attempt.source.branch,
    commit: source, previous: attempt.source.remote.sourceRef, approval: candidate.approvalSha256});
  record(attempt.directory, 'push-candidate', {action: 'push-candidate', ...remote, ref: candidateRef,
    commit: candidate.commit, previous: null, approval: candidate.approvalSha256});
  checkout.git('push', '--quiet', 'origin', source + ':' + attempt.source.branch);
  remoteGit('fetch', '--quiet', candidate.repo, 'refs/heads/candidate:' + candidateRef);
  const plan = {action: 'create-tag', ref, source, candidate: candidate.commit, integrity: attempt.provenance.integrity,
    approval: candidate.approvalSha256};
  checkout.git('tag', '-a', tag, source, '-m',
    'Candidate-Commit: ' + candidate.commit + '\nArchive-Integrity: ' + plan.integrity);
  const object = checkout.git('rev-parse', ref);
  record(attempt.directory, 'tag-intent', {plan, object});
  const pushCallsPath = join(attempt.directory, 'push-calls.jsonl');
  const installCallsPath = join(attempt.directory, 'install-calls');
  writeFileSync(installCallsPath, '');
  const preReceive = join(attempt.directory, 'received-tags');
  const postReceive = join(attempt.directory, 'written-tags');
  for (const file of [pushCallsPath, preReceive, postReceive]) writeFileSync(file, '');
  const refused = join(attempt.directory, 'refuse-tag');
  // The paths are supplied as literal arguments to the hooks.
  const quote = (path: string) => "'" + path.replaceAll("'", "'\\''") + "'";
  writeFileSync(join(checkout.remote, 'hooks/pre-receive'),
    '#!/bin/sh\ncat >> ' + quote(preReceive) + '\ntest ! -f ' + quote(refused) + '\n', {mode: 0o700});
  writeFileSync(join(checkout.remote, 'hooks/post-receive'),
    '#!/bin/sh\ncat >> ' + quote(postReceive) + '\n', {mode: 0o700});

  const driver = join(checkout.root, 'publication-fixture.mjs');
  writeFileSync(driver, runPublication);
  const call = (action = 'resume', decisions: string[] = [], env: NodeJS.ProcessEnv = {}) =>
    checkout.node([driver, action, ...handoff, ...decisions], {
      MAD_PUBLICATION_ORIGIN: checkout.remote, MAD_PUBLICATION_CALLS: pushCallsPath, MAD_INSTALL_CALLS: installCallsPath, ...env,
    });
  const log = (path: string) => readFileSync(path, 'utf8').trim().split('\n').filter(Boolean);
  return {...checkout, attempt, reportPath, ref, tag, object, source, version, remoteGit, call, addRun, runs, hidden,
    releases, npmWrites, notes, report, repository: repository.full_name,
    installCalls: () => log(installCallsPath),
    pushCalls: () => log(pushCallsPath).map(line => JSON.parse(line)),
    pushRequests: () => log(preReceive),
    pushWrites: () => log(postReceive),
    refusalPath: refused,
    dispatchCalls, acceptedDispatches,
    dispatchAs: (mode: DispatchResponse) => {dispatchResponse = mode;},
    changeWorkflow: (bytes?: string) => {workflowBytes = bytes ?? originalWorkflow;},
    changeWorkflowScript: (path: string, bytes: string) => {workflowFiles.set(path, bytes);},
    setRegistry: (present: boolean, bytes = syntheticArchive, sri = archiveIntegrity(syntheticArchive)) => {
      if (present) checkout.published.add(version);
      else checkout.published.delete(version);
      archive = bytes;
      integrity = sri;
      registryStatus = undefined;
    },
    setRegistryStatus: (status?: number) => {registryStatus = status;},
    afterNpmDownload: (hook: () => void) => {afterNpmDownload = hook;},
    replaceArchiveAfterDownload: (bytes: Buffer) => {afterNpmDownload = () => {archive = bytes;};},
    failRelease: (run: Run) => {failedInRelease.add(run.id); run.status = 'completed'; run.conclusion = 'failure';},
    changeJobs: (run: Run, edit?: JobEdit | null) => {
      if (edit === undefined) jobEdits.delete(run.id);
      else jobEdits.set(run.id, edit);
    },
    omitPackageCheck: (run: Run, omit: boolean) => {
      if (omit) missingPackageCheck.add(run.id);
      else missingPackageCheck.delete(run.id);
    },
    publishRelease: () => {
      releases.releases.set(30, {id: 30, tag_name: tag, name: tag, body: notes, author: releases.author,
        draft: false, prerelease: false, assets: [{id: 31, name: 'qualification.md', state: 'uploaded'}]});
      releases.downloads.set(31, report);
    },
    releaseDigests: () => [fileHash(attempt.archivePath), fileHash(reportPath), fileHash(candidate.approvalPath)],
    synchronizeClaims: () => {synchronize = true;},
  };
}
