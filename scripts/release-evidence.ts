import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

export const sha256Bytes = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex');
export const archiveIntegrity = (bytes: Buffer) => 'sha512-' + createHash('sha512').update(bytes).digest('base64');
export function verifyRegistryIntegrity(actual: unknown, expected: string) {
  assert.equal(actual, expected, 'Registry integrity differs from the approved archive');
}
export const publicRegistry = 'https://registry.npmjs.org/';
export const releaseWorkflow = '.github/workflows/release.yml';
export const releaseStep = 'Complete the GitHub Release';

export function releaseNotes(changelog: string, version: string) {
  const sections: {line: string; reference: boolean}[][] = [];
  let collecting = false;
  let fence: string | undefined;
  for (const line of changelog.replace(/\r\n/g, '\n').split('\n')) {
    const delimiter = /^ {0,3}(`{3,}|~{3,})(.*)$/.exec(line);
    if (!fence && delimiter) fence = delimiter[1];
    else if (fence && delimiter && delimiter[1].startsWith(fence) && !delimiter[2].trim()) fence = undefined;
    else if (!fence && /^##[ \t]+/.test(line)) {
      collecting = line.replace(/^##[ \t]+/, '').split(/\s/, 1)[0] === '[' + version + ']';
      if (collecting) sections.push([]);
      continue;
    }
    if (collecting) {
      sections.at(-1)!.push({line, reference: !fence && /^\[\d+\.\d+\.\d+\]:/.test(line)});
    }
  }
  assert.equal(sections.length, 1, 'Expected one changelog section for ' + version);
  const lines = sections[0];
  while (lines.length && (lines.at(-1)!.reference || !lines.at(-1)!.line.trim())) lines.pop();
  const notes = lines.map(({line}) => line).join('\n').trim();
  assert.ok(notes, 'Missing release notes for ' + version);
  return notes;
}

export async function publishedArchive(registry: string, version: string, approved: Buffer, request = fetch) {
  assert.match(version, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
  const base = new URL(registry.replace(/\/?$/, '/'));
  const options = {headers: {'cache-control': 'no-cache'}, redirect: 'error' as const, signal: AbortSignal.timeout(30_000)};
  const metadata = await request(new URL('mad-openspec/' + version, base), options);
  if (metadata.status === 404) return;
  assert.ok(metadata.ok, 'npm registry returned HTTP ' + metadata.status);
  const info = await metadata.json();
  assert.equal(info.name, 'mad-openspec', 'Registry package name differs.');
  assert.equal(info.version, version, 'Registry package version differs.');
  const integrity = archiveIntegrity(approved);
  verifyRegistryIntegrity(info.dist?.integrity, integrity);
  const tarball = new URL('mad-openspec/-/mad-openspec-' + version + '.tgz', base);
  assert.equal(info.dist?.tarball, tarball.href, 'Registry tarball URL differs from the verified registry and version.');
  const response = await request(tarball, options);
  assert.ok(response.ok, 'Cannot retrieve the registry archive (HTTP ' + response.status + ').');
  const bytes = Buffer.from(await response.arrayBuffer());
  assert.ok(bytes.equals(approved), 'Downloaded registry archive differs from the approved bytes.');
  return {bytes, integrity, tarball: tarball.href};
}

export function githubToken() {
  const token = execFileSync('gh', ['auth', 'token', '--hostname', 'github.com'], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 15_000,
  }).trim();
  assert.ok(token, 'GitHub authentication is unavailable.');
  return token;
}

export function githubRepository(origin: string) {
  const match = /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([\w.-]+\/[\w.-]+?)(?:\.git)?$/.exec(origin);
  assert.ok(match, 'Expected a github.com origin with a single repository.');
  return match[1];
}

export function githubApi(repository: string, token: string, request = fetch) {
  assert.match(repository, /^[\w.-]+\/[\w.-]+$/);
  const prefix = 'https://api.github.com/repos/' + repository;
  assert.ok(token, 'GitHub authentication is unavailable.');
  const send = async (url: string, method: string, body?: string | Uint8Array<ArrayBuffer>,
    contentType = 'application/json', accept = 'application/vnd.github+json') =>
    request(url, {
      method, body, redirect: 'manual',
      headers: {Accept: accept, Authorization: 'Bearer ' + token, 'X-GitHub-Api-Version': '2026-03-10',
        'Content-Type': contentType, 'Cache-Control': 'no-cache'},
      signal: AbortSignal.timeout(30_000),
    });
  const response = (path: string, body?: object, accept?: string) =>
    send(prefix + path, body ? 'POST' : 'GET', body && JSON.stringify(body), undefined, accept);
  const json = async (path: string, body?: object, missingAllowed = false) => {
    const res = await response(path, body);
    if (missingAllowed && res.status === 404) return;
    if (body && res.status === 204) return;
    assert.ok(res.ok, 'GitHub API returned HTTP ' + res.status + ' for ' + path);
    return res.json();
  };
  const dispatchWorkflow = async (workflow: number, body: {ref: string; inputs: object}) => {
    assert.ok(Number.isSafeInteger(workflow) && workflow > 0, 'Missing dispatch workflow ID.');
    const path = '/actions/workflows/' + workflow + '/dispatches';
    const res = await response(path, body);
    if (res.status === 422) {
      const error = await res.json();
      const message = error?.message;
      const validation = typeof message === 'string' &&
        ((message === 'Validation Failed' && Array.isArray(error.errors) && error.errors.length > 0) ||
        /^(Unexpected inputs provided: |Required input .* not provided|No ref found for: |Workflow does not have ['"]workflow_dispatch['"] trigger)/.test(message));
      if (validation && !Object.hasOwn(error, 'workflow_run_id'))
        return {refusal: {kind: 'dispatch-validation' as const, status: 422 as const}};
    }
    if (res.status === 204) return {};
    assert.ok(res.ok, 'GitHub API returned HTTP ' + res.status + ' for ' + path);
    const accepted = await res.json();
    assert.ok(Number.isSafeInteger(accepted?.workflow_run_id) && accepted.workflow_run_id > 0,
      'Cannot identify the dispatch response.');
    return {runId: accepted.workflow_run_id as number};
  };
  const paged = async (path: string, field: string) => {
    const rows: unknown[] = [];
    for (let page = 1; page <= 10; page++) {
      const current = await json(path + (path.includes('?') ? '&' : '?') + 'per_page=100&page=' + page);
      assert.ok(Array.isArray(current?.[field]) && Number.isSafeInteger(current.total_count) &&
        current.total_count >= 0 && current.total_count <= 1000, 'Unknown GitHub page coverage for ' + path);
      rows.push(...current[field]);
      if (rows.length >= current.total_count || current[field].length < 100) {
        assert.equal(rows.length, current.total_count, 'Incomplete GitHub results for ' + path);
        return rows;
      }
    }
    throw Error('GitHub results exceed the supported lookup for ' + path);
  };
  const asset = async (id: number) => {
    assert.ok(Number.isSafeInteger(id) && id > 0, 'Missing GitHub asset ID.');
    const res = await response('/releases/assets/' + id, undefined, 'application/octet-stream');
    if (res.status === 302) {
      const url = new URL(res.headers.get('location') ?? '');
      assert.equal(url.protocol, 'https:', 'Unexpected GitHub asset download protocol.');
      assert.ok(url.hostname.endsWith('.githubusercontent.com'), 'Unexpected GitHub asset download host.');
      const download = await request(url, {redirect: 'error', signal: AbortSignal.timeout(30_000)});
      assert.ok(download.ok, 'Cannot download the GitHub report (HTTP ' + download.status + ').');
      return Buffer.from(await download.arrayBuffer());
    }
    assert.ok(res.ok, 'Cannot retrieve the GitHub report (HTTP ' + res.status + ').');
    return Buffer.from(await res.arrayBuffer());
  };
  const arrayPages = async (path: string) => {
    const rows: unknown[] = [];
    let advertisedLast: number | undefined;
    let requiresPage = false;
    for (let page = 1; page <= 10; page++) {
      const res = await response(path + '?per_page=100&page=' + page);
      assert.ok(res.ok, 'Cannot list GitHub ' + path + ' (HTTP ' + res.status + ').');
      const items = await res.json();
      assert.ok(Array.isArray(items) && items.length <= 100 && (!requiresPage || items.length > 0),
        'Incomplete GitHub results for ' + path);
      rows.push(...items);
      const links = new Map<string, number>();
      for (const link of res.headers.get('link')?.split(',') ?? []) {
        const match = /^\s*<([^>]+)>;\s*rel="(next|last|prev|first)"\s*$/.exec(link);
        assert.ok(match, 'Unrecognized GitHub pagination for ' + path);
        const url = new URL(match[1]);
        const number = Number(url.searchParams.get('page'));
        assert.ok(url.origin === 'https://api.github.com' && Number.isSafeInteger(number) && number > 0 &&
          !links.has(match[2]), 'Unrecognized GitHub pagination for ' + path);
        links.set(match[2], number);
      }
      const last = links.get('last');
      const next = links.get('next');
      if (last !== undefined) {
        assert.ok(last >= page && (advertisedLast === undefined || last === advertisedLast),
          'Conflicting GitHub pagination for ' + path);
        advertisedLast = last;
      }
      assert.ok(next === undefined || (next === page + 1 && (advertisedLast === undefined || next <= advertisedLast)),
        'Incomplete GitHub pagination for ' + path);
      if (next === undefined) {
        assert.ok(advertisedLast === undefined || page === advertisedLast, 'Incomplete GitHub pagination for ' + path);
        if (items.length < 100 || advertisedLast === page) return rows;
      }
      requiresPage = next !== undefined;
    }
    throw Error('GitHub results exceed the supported lookup for ' + path);
  };
  const releaseWrite = async (method: 'POST' | 'PATCH', id: number | null, body: object) => {
    assert.ok(method === 'POST' ? id === null : Number.isSafeInteger(id) && id! > 0, 'Invalid release write target.');
    const res = await send(prefix + '/releases' + (id === null ? '' : '/' + id), method, JSON.stringify(body));
    assert.equal(res.status, method === 'POST' ? 201 : 200, 'GitHub rejected the release write.');
    return res.json();
  };
  const uploadReport = async (id: number, bytes: Buffer) => {
    assert.ok(Number.isSafeInteger(id) && id > 0, 'Invalid report upload target.');
    const url = 'https://uploads.github.com/repos/' + repository + '/releases/' + id + '/assets?name=qualification.md';
    const res = await send(url, 'POST', new Uint8Array(bytes), 'application/octet-stream');
    assert.equal(res.status, 201, 'GitHub rejected the qualification report upload.');
    return res.json();
  };
  return {repository, json, dispatchWorkflow, paged, arrayPages, asset, releaseWrite, uploadReport};
}

export type Github = ReturnType<typeof githubApi>;
