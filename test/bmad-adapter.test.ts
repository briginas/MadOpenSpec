import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {bmad} from '../src/bmad-adapter.ts';
import {configuredFixture, snapshot} from './helpers/project.ts';

test('adapter exposes source and status evidence without writing or deciding readiness', async t => {
  const {project, root, paths} = await configuredFixture(t);
  const before = await snapshot(root);
  const sources = bmad.sources(project);
  assert.deepEqual(sources, {backlog: paths.epics, status: paths.sprintStatus, manifest: paths.manifest});
  const raw = await readFile(path.join(root, sources.backlog), 'utf8');
  const {declarations} = bmad.parseBacklog(raw.replace('none', 'Story 9.1'), sources.backlog, false);
  assert.equal(declarations[0].storyId, '1.1');
  assert.deepEqual(declarations[0].dependsOn, ['9.1']);
  assert.deepEqual(declarations[0].fields, [{label: 'Dependencies', value: 'Story 9.1', line: 15}]);
  const statuses = await bmad.readStatuses(path.join(root, sources.status));
  assert.equal(statuses.epic('1'), 'in-progress');
  const {key, status} = statuses.story('1.2');
  assert.equal(key, '1-2-invite-member');
  assert.equal(status, 'ready-for-dev');
  assert.equal(await bmad.completionPending(project, {statusKey: key, storyFile: null}), true);
  assert.deepEqual(await snapshot(root), before);
});

test('adapter preserves malformed field evidence and rejects ambiguous or invalid statuses', () => {
  const raw = '## Epic 1: Team\r\n### Story 1.1: First\r\n**Dependencies:** Story 1.2 maybe';
  const [row] = bmad.parseBacklog(raw, 'plan.md', false).declarations;
  assert.equal(row.dependsOn, null);
  assert.equal(row.issues[0].code, 'DEPENDENCIES_FIELD_UNSUPPORTED');
  assert.equal(row.issues[0].path, 'plan.md');
  assert.equal(row.issues[0].line, 3);
  assert.throws(() => bmad.parseStatuses('development_status: []', 's.yaml'), {code: 'INVALID_SPRINT_STATUS'});
  const statuses = bmad.parseStatuses('development_status: {1-1-a: done, 1-1-b: review}', 's.yaml');
  assert.throws(() => statuses.story('1.1'), {code: 'AMBIGUOUS_STORY_STATUS'});
});
