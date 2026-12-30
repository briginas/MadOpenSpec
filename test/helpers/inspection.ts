import assert from 'node:assert/strict';
import {Budget, response, configPath, fail, type Report} from '../../scripts/inspection/report.ts';
import {selection} from '../../scripts/inspection/selection.ts';
import {cliVersion} from '../../src/version.ts';
const initiative = 'out/initiative-demo';
const index = initiative + '/tickets/tickets.toml';
const folder = (id: number) => initiative + '/tickets/epic-' + id;
const metadata = (id: number) => folder(id) + '/epic-' + id + '.md';
const files = (id: number) => folder(id) + '/tickets';
const entries = (id: number) => files(id) + '/tickets.toml';
const plan = files(1) + '/story-a-plan.md';
const leaf = files(1) + '/story-a.md';
const doc = (body: string) => '---\n' + body + '\n---\n';
const ticket = (id: number, after: unknown[] = []) =>
  '[[entry]]\nid=' + id + '\ntype="story"\ntitle="Title ' + id + '"\nafter=' + JSON.stringify(after) + '\n';
const epic = (id: number) => '[[epic]]\nid=' + id + '\nslug="epic-' + id + '"\ntitle="Epic ' + id + '"\n';
type Files = Record<string, string>;
function project(): Files {
  const manifest = '.agents/skills/bmod-method/bmod.toml';
  return {
    [configPath]: JSON.stringify({
      schemaVersion: 3,
      madOpenSpecVersion: cliVersion,
      bmad: {manifest, initiative, version: '7.2.1'},
      openspec: {root: '.', version: '2.1.1', schema: 'spec-driven'},
    }),
    [manifest]: '[bmod]\ncode="method"\nversion="7.2.1"',
    '_bmad/config.toml': '[core]\noutput_folder="out"\nactive_initiative="initiative-other"',
    'openspec/config.yaml': 'schema: spec-driven',
    [initiative + '/initiative-demo.md']: doc('type: initiative'),
    [index]: epic(10) + epic(2) + epic(1) + epic(3),
    [metadata(1)]: doc('type: epic'),
    [metadata(2)]: doc('type: epic\nafter: [epic-3]'),
    [metadata(3)]: doc('type: epic'),
    [entries(1)]: ticket(10) + ticket(2, [1]) + ticket(1) + ticket(3),
    [entries(2)]: ticket(1, ['1.3', 'epic-1']),
    [entries(3)]: ticket(1),
    [leaf]: doc('type: story\nid: 1\ntitle: First'),
    [plan]: doc('ticket: story-a\nstatus: in-review'),
    [files(1) + '/story-b.md']: doc('type: story\nid: 2\nafter: [story-a.md]'),
    [files(1) + '/story-b-plan.md']: doc('ticket: 2\nstatus: built'),
    [files(1) + '/story-c.md']: doc('type: story\nid: 3') + 'Depends on story 1.1',
  };
}

async function inspect(data: Files, edit?: (path: string) => string | void, budget = new Budget()) {
  const seen = new Set<string>();
  const result = await response(() =>
    selection(async (op, path) => {
      assert.ok(!path.includes('initiative-other'));
      const identity = (seen.has(path) && edit?.(path)) || '1';
      seen.add(path);
      if (data[path] === 'DENIED') fail('SOURCE_UNREADABLE');
      if (data[path] === 'UNSAFE') fail('UNSAFE_PATH');
      if (op === 'L') {
        const names = new Set(
          Object.keys(data)
            .filter((name) => name.startsWith(path + '/'))
            .map((name) => name.slice(path.length + 1).split('/')[0]),
        );
        return names.size ? {identity, data: Buffer.from([...names].join('\0') + '\0')} : null;
      }
      return path in data ? {identity, data: Buffer.from(data[path])} : null;
    }, budget),
  );
  const report: Report = JSON.parse(result.json);
  assert.equal(result.exit, report.availability === 'complete' ? 0 : 1);
  return report;
}

export {
  initiative,
  index,
  folder,
  metadata,
  files,
  entries,
  plan,
  leaf,
  doc,
  ticket,
  epic,
  project,
  inspect,
  type Files,
};
