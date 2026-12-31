import assert from 'node:assert/strict';
import type {IncomingMessage, ServerResponse} from 'node:http';

type Asset = {id: number; name: string; state: string};
type Release = {id: number; tag_name: string; name: string; body: string; draft: boolean; prerelease: boolean;
  author: {login: string; type: string}; assets: Asset[]};
type ReleaseWrite = {action: 'create' | 'upload' | 'publish'; release: number; asset?: number};
export type Interruption = ReleaseWrite['action'];

export function respond(response: ServerResponse, status: number, body: unknown) {
  response.writeHead(status, {'content-type': 'application/json'}).end(JSON.stringify(body));
}

export async function requestBytes(request: IncomingMessage) {
  const buffers: Buffer[] = [];
  for await (const chunk of request) buffers.push(chunk);
  return Buffer.concat(buffers);
}

export function releaseService(repository: string) {
  const api = '/repos/' + repository;
  const releases = new Map<number, Release>();
  const downloads = new Map<number, Buffer>();
  const writes: ReleaseWrite[] = [];
  const author = {login: 'github-actions[bot]', type: 'Bot'};
  let draftAccess = true;
  let brokenPagination = false;
  let padding = 0;
  let drop: Interruption | undefined;
  let reportUnavailable = false;
  let onWrite: (write: ReleaseWrite) => void = () => {};

  function written(response: ServerResponse, status: number, body: unknown, effect: ReleaseWrite) {
    writes.push(effect);
    onWrite(effect);
    if (drop === effect.action) {
      drop = undefined;
      response.destroy();
    } else {
      respond(response, status, body);
    }
  }

  async function write(request: IncomingMessage, response: ServerResponse, url: URL) {
    const route = url.pathname.slice(api.length);
    const bytes = await requestBytes(request);
    if (route === '/releases' && request.method === 'POST') {
      const body = JSON.parse(bytes.toString('utf8'));
      assert.equal(body.draft, true);
      assert.equal(body.prerelease, false);
      const release: Release = {...body, id: 30 + releases.size, author, assets: []};
      assert.ok(!releases.has(release.id));
      releases.set(release.id, release);
      written(response, 201, release, {action: 'create', release: release.id});
      return;
    }
    const match = /^\/releases\/(\d+)(\/assets)?$/.exec(route);
    const release = releases.get(Number(match?.[1]));
    if (!release || !release.draft) {
      respond(response, 404, {});
    } else if (match?.[2] && request.method === 'POST') {
      assert.equal(url.searchParams.get('name'), 'qualification.md');
      assert.equal(request.headers['content-type'], 'application/octet-stream');
      assert.equal(release.assets.length, 0);
      const asset = {id: 31, name: 'qualification.md', state: 'uploaded'};
      release.assets.push(asset);
      downloads.set(asset.id, bytes);
      written(response, 201, asset, {action: 'upload', release: release.id, asset: asset.id});
    } else if (!match?.[2] && request.method === 'PATCH') {
      const body = JSON.parse(bytes.toString('utf8'));
      assert.deepStrictEqual(Object.keys(body).sort(), ['body', 'draft']);
      assert.equal(body.draft, false);
      assert.equal(release.assets.length, 1);
      Object.assign(release, body);
      written(response, 200, release, {action: 'publish', release: release.id});
    } else {
      respond(response, 405, {});
    }
  }

  function serve(request: IncomingMessage, response: ServerResponse, url: URL) {
    const route = url.pathname.slice(api.length);
    if (route === '') {
      respond(response, 200, {full_name: repository, permissions: {push: draftAccess}});
    } else if (route.startsWith('/releases') && request.method !== 'GET') {
      void write(request, response, url).catch(error => {
        respond(response, 500, {message: String(error)});
      });
    } else if (route === '/releases') {
      const page = Number(url.searchParams.get('page'));
      const filler = Array.from({length: padding}, (_, i) => ({
        id: i + 1000, tag_name: 'v0.0.' + i, name: 'v0.0.' + i, draft: false, prerelease: false,
      }));
      const rows = [...filler, ...[...releases.values()].filter(item => draftAccess || !item.draft)];
      const last = Math.ceil(rows.length / 100);
      if (page < last) {
        const path = 'https://api.github.com' + api + '/releases?per_page=100&page=';
        response.setHeader('link', '<' + path + (page + 1) + '>; rel="next", <' + path + last + '>; rel="last"');
      }
      respond(response, 200, brokenPagination && page > 1 ? [] : rows.slice((page - 1) * 100, page * 100));
    } else if (route.startsWith('/releases/tags/')) {
      const release = [...releases.values()].find(item => !item.draft && item.tag_name === route.slice('/releases/tags/'.length));
      respond(response, release ? 200 : 404, release ?? {});
    } else if (route.startsWith('/releases/assets/')) {
      const bytes = downloads.get(Number(route.slice('/releases/assets/'.length)));
      if (bytes && !reportUnavailable) response.end(bytes);
      else respond(response, 404, {});
    } else {
      const [, id, assets] = /^\/releases\/(\d+)(\/assets)?$/.exec(route) ?? [];
      const release = releases.get(Number(id));
      if (!release || (release.draft && !draftAccess)) respond(response, 404, {});
      else respond(response, 200, assets ? release.assets : release);
    }
    return true;
  }

  return {serve, releases, downloads, writes, author,
    access: (value: boolean) => {draftAccess = value;},
    pagination: (count: number, broken = false) => {padding = count; brokenPagination = broken;},
    interrupt: (action: Interruption) => {drop = action;},
    unavailableReport: (value: boolean) => {reportUnavailable = value;},
    afterWrite: (handler: typeof onWrite) => {onWrite = handler;},
  };
}
