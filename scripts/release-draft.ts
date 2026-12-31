import assert from 'node:assert/strict';
import {sha256Bytes} from './release-evidence.ts';
import type {Github} from './release-evidence.ts';

export type ReleaseHandoff = {
  tag: string;
  object: string;
  source: string;
  candidate: string;
  integrity: string;
  notes: string;
  reportSha256: string;
};

export type DraftOrigin = {run: number; attempt: number};
export type Draft = {id: number; origin: DraftOrigin; asset: number | null};
type Published = {id: number; asset: number; reportSha256: string};
type Release = {id: number; tag_name: string; name: string; draft: boolean; prerelease: boolean;
  body: string; author?: {login?: string; type?: string}; assets: unknown[]};
type Attachment = {id: number; name: string; state: string};

export type ReleaseState = {kind: 'absent'} | {kind: 'draft'; draft: Draft} |
  {kind: 'published'; release: Published};

export const positiveId = (id: unknown): id is number => typeof id === 'number' && Number.isSafeInteger(id) && id > 0;
const reportName = 'qualification.md';
const marker = 'mad-openspec-release-v1';
const markerPattern = /\n\n<!-- mad-openspec-release-v1 (\d+) (\d+) ([a-f0-9]{64}) -->$/;
const normalizeNotes = (body: string) => body.replace(/\r\n/g, '\n').trim();

function handoffHash(github: Github, handoff: ReleaseHandoff) {
  const {tag, object, source, candidate, integrity, notes, reportSha256} = handoff;
  return sha256Bytes(JSON.stringify([github.repository.toLowerCase(), tag, object, source, candidate, integrity,
    sha256Bytes(notes), reportSha256]));
}

export function draftBody(github: Github, handoff: ReleaseHandoff, origin: DraftOrigin) {
  return handoff.notes + '\n\n<!-- ' + marker + ' ' + origin.run + ' ' + origin.attempt + ' ' +
    handoffHash(github, handoff) + ' -->';
}

function identity(release: Release) {
  assert.ok(positiveId(release?.id) && typeof release.tag_name === 'string' && typeof release.draft === 'boolean',
    'Incomplete GitHub Release listing.');
  return {id: release.id, tag: release.tag_name, name: release.name, draft: release.draft,
    prerelease: release.prerelease, body: typeof release.body === 'string' ? normalizeNotes(release.body) : release.body,
    author: release.author?.login, authorType: release.author?.type};
}

function attachments(value: unknown): Attachment[] {
  assert.ok(Array.isArray(value), 'Missing GitHub Release attachments.');
  return value.map(asset => {
    assert.ok(positiveId(asset?.id) && typeof asset.name === 'string' && typeof asset.state === 'string',
      'Incomplete GitHub attachment evidence.');
    return {id: asset.id, name: asset.name, state: asset.state};
  }).sort((a, b) => a.id - b.id);
}

async function verifiedAttachment(github: Github, release: Release, reportSha256: string) {
  const listed = attachments(await github.arrayPages('/releases/' + release.id + '/assets'));
  assert.deepStrictEqual(listed, attachments(release.assets), 'GitHub Release attachment evidence conflicts.');
  if (release.draft && listed.length === 0) return null;
  assert.ok(listed.length === 1 && listed[0].name === reportName && listed[0].state === 'uploaded',
    'Expected exactly one completed qualification.md attachment.');
  const report = listed[0];
  assert.equal(sha256Bytes(await github.asset(report.id)), reportSha256,
    'Attached qualification report differs from the approved report.');
  return report.id;
}

// A published lookup alone does not establish absence. The same credential
// must establish draft visibility and inspect the paginated collection.
export async function observeRelease(github: Github, handoff: ReleaseHandoff): Promise<ReleaseState> {
  const repository = await github.json('');
  assert.ok(repository?.full_name?.toLowerCase() === github.repository.toLowerCase() &&
    repository.permissions?.push === true, 'Cannot verify access to GitHub Release drafts.');
  const listed = await github.arrayPages('/releases') as Release[];
  assert.equal(new Set(listed.map(item => identity(item).id)).size, listed.length,
    'GitHub Release pages contain repeated IDs.');
  const hash = handoffHash(github, handoff);
  const candidates = listed.filter(item => item.tag_name === handoff.tag || item.name === handoff.tag ||
    (typeof item.body === 'string' && markerPattern.exec(normalizeNotes(item.body))?.[3] === hash));
  assert.ok(candidates.length <= 1, 'Multiple GitHub releases match the approved handoff.');

  const byTag: Release | undefined = await github.json('/releases/tags/' + encodeURIComponent(handoff.tag), undefined, true);
  const found = candidates[0];
  if (!found) {
    assert.equal(byTag, undefined, 'GitHub Release lookup and listing disagree.');
    return {kind: 'absent'};
  }
  const exact: Release = await github.json('/releases/' + found.id);
  const details = identity(exact);
  assert.deepStrictEqual(details, identity(found), 'GitHub Release changed during discovery.');
  assert.ok(details.tag === handoff.tag && details.name === handoff.tag && details.prerelease === false,
    'GitHub Release identity differs from the approved stable tag and title.');

  if (exact.draft) {
    assert.equal(byTag, undefined, 'GitHub Release lookup and draft listing disagree.');
    const match = markerPattern.exec(exact.body);
    const origin = {run: Number(match?.[1]), attempt: Number(match?.[2])};
    assert.ok(details.author === 'github-actions[bot]' && details.authorType === 'Bot' &&
      positiveId(origin.run) && positiveId(origin.attempt) && exact.body === draftBody(github, handoff, origin),
    'GitHub draft provenance or notes differ from the approved handoff.');
    const asset = await verifiedAttachment(github, exact, handoff.reportSha256);
    return {kind: 'draft', draft: {id: exact.id, origin, asset}};
  }

  assert.ok(byTag, 'The published GitHub Release was not found by tag.');
  assert.deepStrictEqual(details, identity(byTag), 'GitHub Release lookup and listing disagree.');
  assert.equal(details.body, handoff.notes, 'GitHub Release notes differ from the tagged changelog.');
  const asset = await verifiedAttachment(github, exact, handoff.reportSha256);
  assert.ok(asset);
  return {kind: 'published', release: {id: exact.id, asset, reportSha256: handoff.reportSha256}};
}
