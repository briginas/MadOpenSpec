import type {TestContext} from 'node:test';
import {mkdir, writeFile, rm} from 'node:fs/promises';
import path from 'node:path';
import {makeProjectFixture} from './project.ts';
import {fakeOpenSpec} from './openspec.ts';
import {methodManifest, ticketScript} from '../../src/bmad7-install.ts';
import {runCli} from '../../src/cli.ts';

export const initiative = 'out/initiative-demo';
export async function put(root: string, file: string, content: string) {
  await mkdir(path.dirname(path.join(root, file)), {recursive: true});
  await writeFile(path.join(root, file), content);
}
export async function fixture(t: TestContext) {
  const {root, paths} = await makeProjectFixture(t);
  await rm(path.join(root, paths.manifest));
  await put(root, methodManifest, '[bmod]\ncode="method"\nversion="7.2.1"');
  await put(root, '_bmad/config.toml', '[core]\noutput_folder="out"');
  return {root, openspec: fakeOpenSpec(root)};
}

type Fixture = Awaited<ReturnType<typeof fixture>>;
export async function invoke(f: Fixture, ...argv: string[]) {
  let out = '', err = '';
  const code = await runCli(argv, {cwd:f.root, openspec:f.openspec, stdout:s=>{out+=s;}, stderr:s=>{err+=s;}});
  return {code, out, err, json: argv.includes('--json') ? JSON.parse(out) : undefined};
}

export const reader = `import sys,json,pathlib
args=sys.argv
assert args[1]=='--project-root' and args[3]=='--no-workspace'
action=args[4]
folder=pathlib.Path(args[5])
data=json.loads((folder/'response.json').read_text())
if action=='status':
    data['folder']=folder.name
    print(json.dumps(data))
else:
    assert action=='find'
    row=next(r for r in data['tickets'] if r['ref']==args[6])
    home=folder/'tickets'/row['epic']
    row.update(folder=home.name, epic_file=str(home/(home.name+'.md')), story_file=str(home/'tickets'/row['file']) if row['file'] else None, plan=str(home/'tickets'/('story-item-'+str(row['id'])+'-plan.md')))
    print(json.dumps(row))
`;

export function ticket(ref: string, status = '', after: (string|number)[] = [], gates: string[] = [], leaf = false) {
  const [epic,id] = ref.split('.').map(Number);
  const state = ({'ready-for-dev':'backlog',draft:'backlog',blocked:'in-progress',built:'review','in-review':'review'} as Record<string,string>)[status];
  return {epic:'epic-'+epic, id, ref, type:'story', file:leaf?'story-'+id+'.md':null, title:'Title '+ref, status,
    state:state || status || (leaf?'backlog':'planned'), after, gated_by:gates};
}
export async function tree(root: string, rows = [ticket('1.1'),ticket('1.2','',[1])], dir = initiative, epicStatus = 'done') {
  await put(root, ticketScript, reader);
  await put(root, dir+'/'+path.basename(dir)+'.md', '---\ntype: initiative\n---\n');
  const epics = [...new Set(rows.map(t=>t.epic))].map(slug=>({slug, folder:slug, id:Number(slug.slice(5)), status:epicStatus, gated_by:rows.find(t=>t.epic===slug)!.gated_by}));
  const data = {store:'repo', container_type:'initiative', tickets:rows, epics, unpinned_after:[], undeclared_after:[], order_conflict:[]};
  await put(root, dir+'/response.json', JSON.stringify(data));
  await put(root, dir+'/tickets/tickets.toml', epics.map(e=>'[[epic]]\nid='+e.id+'\nslug="'+e.slug+'"\ntitle="Title"\n').join(''));
  for (const e of epics) {
    const home = dir+'/tickets/'+e.slug;
    await put(root, home+'/'+e.slug+'.md', '---\ntype: epic\nstatus: '+e.status+'\n---\n');
    await put(root, home+'/tickets/tickets.toml', rows.filter(r=>r.epic===e.slug).map(r=>'[[entry]]\nid='+r.id+'\ntype="story"\n').join(''));
  }
  for (const row of rows) {
    const home = dir+'/tickets/'+row.epic+'/tickets/';
    if (row.file) await put(root, home+row.file, '---\ntype: story\nid: '+row.id+'\n---\n');
    if (row.status) await put(root, home+'story-item-'+row.id+'-plan.md', '---\nticket: '+row.id+'\nstatus: '+row.status+'\n---\n');
  }
  return data;
}

// Simulate the pinned reader's join on each new invocation, including the read after a write.
export const liveReader = reader.replace("if action=='status':", `for r in data['tickets']:
    p=folder/'tickets'/r['epic']/'tickets'/('story-item-'+str(r['id'])+'-plan.md')
    if p.exists() and 'status: done' in p.read_text().replace('"',''):
        r.update(status='done',state='done')
if action=='status':`);
