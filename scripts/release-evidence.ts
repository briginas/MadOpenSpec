import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

export const sha256Bytes = (bytes: Buffer | string) => createHash('sha256').update(bytes).digest('hex');
export const archiveIntegrity = (bytes: Buffer) => 'sha512-' + createHash('sha512').update(bytes).digest('base64');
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

export const repo = 'briginas/MadOpenSpec';
export const api = 'https://api.github.com/repos/' + repo;

export function positiveId(value: number) {
  return Number.isSafeInteger(value) && value > 0;
}

export async function publicJson(url: string) {
  const response = await fetch(url, {redirect: 'error', signal: AbortSignal.timeout(15_000),
    headers: {'cache-control': 'no-cache'}});
  if (response.status === 404) return;
  if (!response.ok) throw Error(url + ' returned HTTP ' + response.status);
  return response.json();
}

export function npmVersion(version: string) {
  return publicJson('https://registry.npmjs.org/mad-openspec/' + version);
}

export function githubToken() {
  const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || execFileSync(
    'gh', ['auth', 'token', '--hostname', 'github.com'],
    {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 15_000}).trim();
  assert.ok(token, 'GitHub authentication is unavailable.');
  return token;
}

export function githubApi(token: string) {
  assert.ok(token, 'GitHub authentication is unavailable.');
  async function send(path: string, method = 'GET', body?: object, binary = false) {
    const upload = Buffer.isBuffer(body);
    const prefix = upload ? 'https://uploads.github.com/repos/' + repo : api;
    const response = await fetch(prefix + path, {
      method, redirect: 'manual', signal: AbortSignal.timeout(30_000),
      body: upload ? new Uint8Array(body) : JSON.stringify(body),
      headers: {Accept: binary ? 'application/octet-stream' : 'application/vnd.github+json',
        Authorization: 'Bearer ' + token, 'X-GitHub-Api-Version': '2026-03-10',
        'Content-Type': upload ? 'application/octet-stream' : 'application/json', 'Cache-Control': 'no-cache'},
    });
    if (!response.ok && !(binary && response.status === 302))
      throw Error('GitHub ' + method + ' ' + path + ' returned HTTP ' + response.status);
    return response;
  }
  async function json(path: string, method?: string, body?: object) {
    const response = await send(path, method, body);
    if (response.status !== 204) return response.json();
  }
  async function asset(id: number) {
    assert.ok(positiveId(id), 'Missing asset ID.');
    let response = await send('/releases/assets/' + id, 'GET', undefined, true);
    if (response.status === 302) {
      const url = new URL(response.headers.get('location') ?? '');
      assert.ok(url.protocol === 'https:' && url.hostname.endsWith('.githubusercontent.com'), 'Unsafe asset redirect.');
      response = await fetch(url, {redirect: 'error', signal: AbortSignal.timeout(30_000)});
    }
    assert.equal(response.status, 200, 'Cannot download the draft archive.');
    return Buffer.from(await response.arrayBuffer());
  }
  return {json, asset};
}

export type Github = ReturnType<typeof githubApi>;
