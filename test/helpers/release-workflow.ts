import assert from 'node:assert/strict';
import {copyFileSync, mkdirSync, mkdtempSync, readFileSync, renameSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parse} from 'yaml';
import type {Run} from '../../.agents/skills/mad-openspec-release/scripts/release-actions.ts';
import {releaseStep, releaseWorkflow} from '../../scripts/release-evidence.ts';
import {useSimulatedServices, workflowScripts} from './release-publication.ts';
import type {Dispatch, publicationFixture} from './release-publication.ts';

type Fixture = Awaited<ReturnType<typeof publicationFixture>>;
type Step = {id?: string; name?: string; run: string; env?: Record<string, string>};

export async function releaseRunner(f: Fixture) {
  const parent = mkdtempSync(join(dirname(f.root), 'runner-'));
  const checkout = join(parent, 'checkout');
  f.git('clone', '--quiet', f.remote, checkout);
  const localTools = join(checkout, '.release-workflow');
  mkdirSync(join(localTools, 'scripts'), {recursive: true});
  for (const file of workflowScripts) copyFileSync(join(checkout, file), join(localTools, file));
  const temp = join(parent, 'temp');
  const artifacts = join(temp, 'release');
  const bin = join(parent, 'bin');
  mkdirSync(artifacts, {recursive: true});
  mkdirSync(bin);

  const shim = join(parent, 'local-services.mjs');
  writeFileSync(shim, useSimulatedServices);
  writeFileSync(join(bin, 'npm'), `#!/usr/bin/env node
const [command, archive, ...args] = process.argv.slice(2);
if (command !== 'publish' || args.join(' ') !== '--ignore-scripts --access public --registry=https://registry.npmjs.org') {
  throw Error('Unexpected npm operation');
}
const {readFileSync} = await import('node:fs');
const response = await fetch(new URL('/simulated-npm-publish', process.env.npm_config_registry),
  {method: 'POST', body: readFileSync(archive)});
if (response.status !== 201) throw Error('Simulated npm rejected publication');
`, {mode: 0o700});
  const base = {RUNNER_TEMP: temp, RELEASE_TAG: f.tag, EXPECTED_TAG_OBJECT: f.object,
    GITHUB_REPOSITORY: f.repository, GH_TOKEN: 'synthetic', GITHUB_OUTPUT: join(parent, 'outputs'),
    NODE_OPTIONS: '--import=' + pathToFileURL(shim).href, PATH: bin + ':' + process.env.PATH};
  const shell = (step: Step, env: NodeJS.ProcessEnv = {}) =>
    f.run('bash', ['--noprofile', '--norc', '-eo', 'pipefail', '-c', step.run], {...base, ...env}, checkout);
  const config = parse(readFileSync(join(checkout, releaseWorkflow), 'utf8'));
  const find = (job: string, value: string): Step => {
    const step = config.jobs[job].steps.find((step: Step) => step.name === value || step.id === value);
    assert.ok(typeof step?.run === 'string', 'Missing workflow step ' + value);
    return step;
  };
  await shell(find('package', 'candidate'));
  await shell(find('package', 'notes'));
  const outputs = Object.fromEntries(readFileSync(base.GITHUB_OUTPUT, 'utf8').trimEnd().split('\n').map(line => line.split(/=(.*)/s, 2)));
  for (const file of ['mad-openspec-' + f.version + '.tgz', 'qualification.md', 'release-notes.md']) {
    renameSync(join(temp, file), join(artifacts, file));
  }
  assert.equal(outputs.version, f.version);
  assert.equal(outputs['tag-object'], f.object);
  const publish = find('publish', 'Publish the checked tarball');
  const verify = find('release', 'Verify the public npm version');
  const release = find('release', releaseStep);
  for (const step of [publish, release]) {
    assert.equal(step.env?.PUBLISH_IF_MISSING,
      '${{ !inputs.draft-recovery && (github.event_name == \'push\' || inputs.publish-if-missing) }}');
  }
  assert.equal(release.env?.DRAFT_RECOVERY, '${{ inputs.draft-recovery }}');
  const env = (run: Run, dispatch?: Dispatch) => ({
    VERSION: outputs.version, INTEGRITY: outputs.integrity, SOURCE: f.source, TAG_OBJECT: outputs['tag-object'],
    CANDIDATE_COMMIT: outputs['candidate-commit'], REPORT_SHA256: outputs['report-sha256'], NOTES_SHA256: outputs.sha256,
    GITHUB_EVENT_NAME: run.event, GITHUB_RUN_ID: String(run.id), GITHUB_RUN_ATTEMPT: String(run.run_attempt),
    GITHUB_SHA: run.head_sha, GITHUB_REF: run.event === 'push' ? f.ref : 'refs/heads/main',
    EXPECTED_MAIN: dispatch?.inputs['main-source'] ?? '',
    DRAFT_RECOVERY: dispatch?.inputs['draft-recovery'] ?? '',
    PUBLISH_IF_MISSING: String(!dispatch?.inputs['draft-recovery'] &&
      (run.event === 'push' || dispatch?.inputs['publish-if-missing'] === true)),
  });
  return {outputs,
    publish: (run: Run, dispatch?: Dispatch) => shell(publish, env(run, dispatch)),
    verify: (run: Run, dispatch?: Dispatch) => shell(verify, env(run, dispatch)),
    release: (run: Run, dispatch?: Dispatch) => shell(release, env(run, dispatch)),
  };
}
