import type {TestContext} from 'node:test';
import {cp, readFile, rm} from 'node:fs/promises';
import path from 'node:path';
import {makeProjectFixture} from './project.ts';
import {put} from './bmad7.ts';
import {fakeOpenSpec} from './openspec.ts';

// Captured from a completed 0.5.1 migration with a closed prerequisite and edited active work.
export const frozen: Record<string,string> = JSON.parse(await readFile(new URL('../fixtures/migrated-0.5.1.json',import.meta.url),'utf8'));
export const index = '_bmad-output/initiative-demo/tickets/epic-team/tickets/tickets.toml';
export const config = '.mad-openspec/config.json';
export const receipt = '.mad-openspec/setup-state.json';
export const registry = '.mad-openspec/registry.json';

export async function localMethod(t: TestContext, openspec = true) {
  const f = await makeProjectFixture(t,{openspec,prefix:'Mad проект ; $(literal)-'});
  await rm(path.join(f.root,'_bmad'),{recursive:true});
  await copyPlanningInstallation(f.root);
  return {...f,openspec:fakeOpenSpec(f.root)};
}

export async function copyPlanningInstallation(root: string) {
  for (const dir of ['_bmad','.agents/skills']) {
    await cp(new URL('../../'+dir,import.meta.url),path.join(root,dir),{
      recursive:true,filter:file=>!file.endsWith('.user.toml') && !file.includes('__pycache__') && !/^(openspec-|mad-openspec-)/.test(path.basename(file))
    });
  }
}

export async function migrated(t: TestContext, version:string, setup:boolean) {
  const f = await localMethod(t);
  for (const [file,content] of Object.entries(frozen)) {
    if (file === receipt && !setup) continue;
    await put(f.root,file,file === config || file === receipt ? content.replaceAll('0.5.1',version) : content);
  }
  return f;
}

export async function nativeTickets(root:string, dependency=false) {
  for (const [file,content] of Object.entries(frozen)) {
    if (!file.startsWith('_bmad-output/') || file.endsWith('-plan.md')) continue;
    const entries = content.replace(/^v6_key=.*\n/gm,'');
    await put(root,file,dependency ? entries : entries.replace('after=[1]','after=[]'));
  }
}
