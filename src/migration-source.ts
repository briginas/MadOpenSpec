import path from 'node:path';
import {createHash} from 'node:crypto';
import {lstat, readFile, realpath} from 'node:fs/promises';
import {bmad} from './bmad-adapter.ts';
import {methodManifest} from './bmad7-install.ts';
import {checkOpenSpec, loadConfig, assertWritablePath} from './project.ts';
import {canonicalHash, parseRegistry} from './state.ts';
import {changeDirectory} from './create.ts';
import {treeHashes} from './close.ts';
import {collectStatus} from './status.ts';
import {makeOpenSpec} from './openspec.ts';
import {CliError, asError} from './errors.ts';
import {readSetupState, setupStatePath} from './version.ts';
import type {OpenSpec, Project, Registry, StatusRow} from './types.ts';
import type {MigrationReport} from './migration-report.ts';

export const configFile = '.mad-openspec/config.json';
export const registryFile = '.mad-openspec/registry.json';
export const ruleFile = '.mad-openspec/bmad-planning.md';
export const managed = [registryFile, setupStatePath, ruleFile, configFile];
export const serialize = (value: unknown) => JSON.stringify(value, null, 2) + '\n';
export const digest = (data: Buffer) => createHash('sha256').update(data).digest('hex');
export const adapterFor = (project: Project, adapter?: OpenSpec) =>
  adapter ?? makeOpenSpec({cwd:path.resolve(project.root, project.config.openspec.root)});

export function conflict(file: string): never {
  throw new CliError('SOURCE_CHANGED', 'Изменился файл или источник миграции: ' + file, {path:file});
}

// Migration replaces whole files. Disallow aliases even inside the repository.
export async function localFile(root: string, file: string) {
  const full = await assertWritablePath(root, file);
  try {
    const info = await lstat(full);
    if (!info.isFile() || info.nlink !== 1 || await realpath(full) !== full) conflict(file);
    return await readFile(full);
  } catch (error) {
    if (asError(error).code !== 'ENOENT') throw error;
    return null;
  }
}

export async function contents(root: string, file: string) {
  const data = await localFile(root,file);
  if (!data) return null;
  const text = data.toString();
  if (!data.equals(Buffer.from(text))) conflict(file);
  return text;
}

export async function sourceHash(root: string, file: string) {
  const data = await localFile(root, file);
  if (!data) throw new CliError('SOURCE_MISSING','Не найден исходный файл: '+file,{path:file});
  return digest(data);
}

export async function changeHashes(project: Project, registry: Registry) {
  const hashes: Record<string,string> = {};
  for (const link of Object.values(registry.stories)) {
    const dir = link.archivePath ? path.resolve(project.root, link.archivePath) : changeDirectory(project,link.changeId);
    await assertWritablePath(project.root,dir);
    if (await realpath(dir) !== dir) conflict(dir);
    hashes[link.changeId] = canonicalHash(await treeHashes(project,dir));
  }
  return hashes;
}

export function decision(row: StatusRow) {
  return {
    dependsOn: row.dependsOn?.slice().sort() ?? null, gates: row.epicGates?.slice().sort() ?? [],
    readiness:row.dependencyState, blockers:row.blockedBy.map(item=>item.chain.join(' -> ')).sort(),
    tasks:row.tasks, phase:row.phase, changeId:row.changeId
  };
}

export interface Baseline {
  original: Record<string,string|null>;
  sources: Record<string,string>;
  runtime: Record<string,string|null>;
  changes: Record<string,string>;
  stories: {id:string; key:string; status:string; decision:ReturnType<typeof decision>}[];
}

export async function verifyChanges(project: Project, baseline: Baseline) {
  const current = await changeHashes(project,parseRegistry(baseline.original[registryFile]));
  for (const [id,hash] of Object.entries(baseline.changes)) if (hash !== current[id]) conflict(id);
}

async function runtimeHashes(root:string) {
  const hashes: Baseline['runtime'] = {};
  for (const file of [methodManifest,...bmad.configFiles]) {
    const bytes = await localFile(root,file);
    hashes[file] = bytes && digest(bytes);
  }
  return hashes;
}

export async function verifySources(root: string, baseline: Baseline) {
  for (const [file,hash] of Object.entries(baseline.sources))
    if (await sourceHash(root,file) !== hash) conflict(file);
  const current = await runtimeHashes(root);
  for (const file of Object.keys(current)) if (baseline.runtime[file] !== current[file]) conflict(file);
}

export async function inventory(root: string, report: MigrationReport, adapter?: OpenSpec) {
  const original: Baseline['original'] = {};
  for (const file of managed) original[file] = await contents(root,file);
  const project = {root,config:await loadConfig(root)};
  const files = bmad.sources(project);
  const registry = parseRegistry(original[registryFile]);
  const setup = await readSetupState(root);
  const step = setup?.steps.find(s=>s.id==='bmad');
  if (setup && (!step || setup.steps.some(s=>!['completed','skipped'].includes(s.result)) ||
      [step.expected,step.actual,setup.settings.bmadVersion].some(v=>v != null && v !== bmad.version) ||
      (step.profile && setup.settings.bmadProfile && step.profile !== setup.settings.bmadProfile)))
    throw new CliError('SETUP_CONFLICT','Проверьте установку BMAD 6 и setup-state.json');
  const sources: Baseline['sources'] = {};
  const runtime = await runtimeHashes(root);
  const storyFiles = Object.values(registry.stories).flatMap(link=>link.storyFile ? [link.storyFile] : []);
  report.files = [...Object.values(files), ...storyFiles, ...managed.filter(f=>original[f] !== null)];
  for (const file of [...Object.values(files), ...storyFiles]) sources[file] = await sourceHash(root,file);
  bmad.validateManifest((await contents(root,files.manifest))!);
  const statuses = await bmad.readStatuses(path.join(root,files.status));
  const openspec = adapterFor(project,adapter);
  await checkOpenSpec(project,openspec);
  const stories: Baseline['stories'] = [];
  // Keep the normal recovery diagnostics for links whose directories may be in transit.
  const stable = Object.values(registry.stories).every(link=>['active','closed'].includes(link.phase));
  const changes = stable ? await changeHashes(project,registry) : {};
  const status = await collectStatus(project,openspec,false,registry);
  report.issues.push(...status.issues);
  for (const row of status.stories) {
    const id = row.storyId;
    report.issues.push(...row.issues.map(issue=>({storyId:id,...issue})));
    if (!row.bmadStatus) continue;
    const {key,status} = statuses.story(id);
    report.mappings.push({storyId:id,statusKey:key,ticketId:id,index:null,changeId:row.changeId,
      sourceStatus:status,dependencyState:row.dependencyState});
    const link = registry.stories[id];
    if (link?.storyFile) {
      const matches = [...(await contents(root,link.storyFile))!.matchAll(/^Status:[ \t]*([^\r\n]*)/gm)];
      if (matches.length !== 1 || matches[0][1].trim() !== status)
        report.issues.push({code:'INVALID_STORY_FILE',message:'Статус истории не совпадает со спринтом',storyId:id,path:link.storyFile});
    }
    if (link && (link.phase === 'active' && (link.archivePath || link.receipt) || link.pending))
      report.issues.push({code:'CHANGE_CONFLICT',message:'Проверьте состояние связи '+link.changeId,storyId:id});
    stories.push({id,key,status,decision:decision(row)});
  }
  if (!stories.length && !report.issues.length) throw new CliError('INVALID_BACKLOG','Нет историй для миграции');
  if (report.issues.length) return;
  const baseline = {original,sources,runtime,stories,changes};
  await verifyChanges(project,baseline);
  await verifySources(root,baseline);
  for (const file of managed) if (await contents(root,file) !== original[file]) conflict(file);
  return baseline;
}
