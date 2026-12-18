import path from 'node:path';
import {readdir, realpath} from 'node:fs/promises';
import {methodManifest, selectInitiative, version7} from './bmad7-install.ts';
import {ticketSnapshot} from './bmad7-snapshot.ts';
import {bmad, bmad7} from './bmad-adapter.ts';
import {CliError} from './errors.ts';
import {canonicalHash, ownershipHash, parseRegistry, validRegistry} from './state.ts';
import {adapterFor, decision, verifyChanges, configFile, conflict, digest, localFile, registryFile, sourceHash, type Baseline} from './migration-source.ts';
import type {MigrationReport} from './migration-report.ts';
import {checkOpenSpec} from './project.ts';
import {collectStatus} from './status.ts';
import type {OpenSpec, Project} from './types.ts';

async function retainedSources(root:string, initiative:string, baseline:Baseline, project:Project) {
  const sources = bmad.sources(project);
  const retained: Record<string,string> = {};
  for (const file of [sources.backlog, sources.status]) {
    const archived = path.join(initiative,'archive-v6',path.basename(file));
    if (await sourceHash(root,archived) !== baseline.sources[file]) conflict(archived);
    retained[archived] = baseline.sources[file];
  }
  const registered = Object.keys(baseline.sources).filter(file=>!Object.values(sources).includes(file));
  if (registered.length) {
    const backups = (await readdir(root)).filter(name=>name.startsWith('.v6-v7-migration-backup-'));
    for (const file of registered) {
      let found = false;
      for (const backup of backups) {
        const original = path.join(backup,file);
        const bytes = await localFile(root,original);
        if (bytes && digest(bytes) === baseline.sources[file]) {
          retained[original] = baseline.sources[file];
          found = true;
          break;
        }
      }
      if (!found) throw new CliError('MISSING_BACKUP','Нет проверенной копии файла истории: '+file,{path:file});
    }
  }
  return retained;
}

function statusMatches(before:string, after:string) {
  if (before === 'backlog') return ['planned','backlog','draft'].includes(after);
  return (before === 'review' ? 'in-review' : before) === after;
}

export async function matchTickets(root:string, baseline:Baseline, report:MigrationReport) {
  const {initiative} = await selectInitiative(root,report.initiative!);
  const oldManifest = '_bmad/_config/manifest.yaml';
  if (await localFile(root,oldManifest))
    throw new CliError('SETUP_CONFLICT','Обнаружены обе версии BMAD. Проверьте перенос установки BMAD 6.',{path:oldManifest});
  if (initiative !== path.normalize(report.initiative!).replace(/[/\\]$/,'') ||
      await realpath(path.resolve(root,initiative)) !== path.resolve(root,initiative)) conflict(report.initiative!);
  const source:Project = {root,config:JSON.parse(baseline.original[configFile]!)};
  const retained = await retainedSources(root,initiative,baseline,source);
  const snapshot = await ticketSnapshot(root,initiative,{trackRegistry:false,trackConnection:false});
  const tree = await bmad7.read(root,initiative,snapshot);
  report.files.push(...Object.keys(retained),...Object.keys(snapshot.hashes));
  report.issues.push(...tree.issues);
  const registry = parseRegistry(baseline.original[registryFile]);
  const project:Project = {root,config:{...source.config,schemaVersion:3,
    bmad:{version:version7,manifest:methodManifest,initiative}}};
  const owners = new Map<string,string>();
  for (const [id,key] of tree.legacyKeys) {
    if (owners.has(key)) report.issues.push({code:'DUPLICATE_V6_KEY',storyId:id,path:tree.stories.get(id)?.ticket?.index,
      message:`Ключ ${key} повторяется у ${owners.get(key)} и ${id}`});
    owners.set(key,id);
  }
  for (const {id,key,status,decision} of baseline.stories) {
    const ticket = tree.stories.get(id)?.ticket;
    const targetStatus = ticket ? tree.statuses.story(id).status : undefined;
    report.mappings.push({storyId:id,statusKey:key,ticketId:owners.get(key) ?? id,index:ticket?.index ?? null,
      changeId:decision.changeId,sourceStatus:status,targetStatus});
    if (!ticket || !tree.legacyStoryIds.has(id) || tree.legacyKeys.get(id) !== key || owners.get(key) !== id) {
      report.issues.push({code:'V6_KEY_MISMATCH',storyId:id,path:ticket?.index ?? tree.index,
        message:`Ожидался v6_key ${key}, получен ${tree.legacyKeys.get(id) ?? 'неизвестный ключ'}`});
    } else if (!targetStatus || !statusMatches(status,targetStatus)) {
      report.issues.push({code:'STATUS_MISMATCH',storyId:id,path:ticket.plan ?? ticket.index,
        message:`Статус BMAD 6 ${status} не соответствует ${targetStatus}`});
    }
  }
  if (report.issues.length) return;
  return {project,registry,tree,snapshot,retained};
}

export type Candidate = NonNullable<Awaited<ReturnType<typeof matchTickets>>>;

export async function verifyCandidate(candidate:Candidate, baseline:Baseline, report:MigrationReport, adapter?:OpenSpec) {
  const {project,registry,tree,snapshot} = candidate;
  const links: Record<string,string> = {};
  project.config.migration = {initiative:project.config.bmad.initiative!,links};
  for (const [id,link] of Object.entries(registry.stories)) {
    const {source,statusKey,storyFile} = link;
    const ticket = tree.stories.get(id)!.ticket!;
    const hashes = {[source]:baseline.sources[source]};
    if (storyFile) hashes[storyFile] = baseline.sources[storyFile];
    link.original = {source,statusKey,storyFile,hashes};
    link.source = ticket.index;
    link.statusKey = tree.statuses.story(id).key;
    link.storyFile = ticket.leaf;
    links[id] = ownershipHash(link);
  }
  if (!validRegistry(registry)) throw new CliError('INVALID_REGISTRY','Неверные данные исходной связи');
  const openspec = adapterFor(project,adapter);
  await checkOpenSpec(project,openspec);
  const result = await collectStatus(project,openspec,false,registry);
  report.issues.push(...result.issues);
  for (const row of result.stories) report.issues.push(...row.issues.map(issue=>({storyId:row.storyId,...issue})));
  for (const before of baseline.stories) {
    const row = result.stories.find(row=>row.storyId===before.id);
    const mapping = report.mappings.find(m=>m.storyId===before.id)!;
    if (row) mapping.dependencyState = row.dependencyState;
    if (!row || canonicalHash(decision(row)) !== canonicalHash(before.decision)) {
      report.issues.push({code:'MIGRATION_MISMATCH',storyId:before.id,path:row?.ticket?.index,
        message:'Изменились зависимости, блокировки или прогресс истории',
        before:before.decision,after:row && decision(row)});
    }
  }
  report.issues.push(...await snapshot.verify());
  await verifyChanges(project,baseline);
}
