import path from 'node:path';
import {realpath, rm} from 'node:fs/promises';
import {atomicWrite, canonicalHash, parseRegistry} from './state.ts';
import {assertWritablePath, loadConfig} from './project.ts';
import {collectStatus} from './status.ts';
import {planPlanningRule} from './planning-rule.ts';
import {verifyBmad7} from './bmad7-setup.ts';
import {version7} from './bmad7-install.ts';
import {setupStatePath, type readSetupState} from './version.ts';
import {CliError} from './errors.ts';
import {adapterFor, configFile, conflict, contents, decision, managed, registryFile, ruleFile,
  serialize, sourceHash, verifyChanges, type Baseline} from './migration-source.ts';
import type {Candidate} from './migration-target.ts';
import type {OpenSpec, Project} from './types.ts';

const custom = ['_bmad/custom/bmad-agent-pm.toml','_bmad/custom/bmad-agent-po.toml'];
const destinations = [...custom, ...managed];
type Files = Record<string,string|null>;
export interface Publication {
  initiative: string;
  evidence: string;
  before: Files;
  after: Files;
}

export async function planPublication(candidate:Candidate, baseline:Baseline, saved?:Publication) {
  const {project,registry,snapshot,retained} = candidate;
  const {root,config} = project;
  const initiative = config.bmad.initiative!;
  const evidence = canonicalHash({retained,tickets:snapshot.hashes,runtime:snapshot.runtime});
  if (saved && (saved.initiative !== initiative || saved.evidence !== evidence)) conflict(initiative);
  const before = {...baseline.original};
  const after = {...before};
  after[configFile] = serialize(config);
  if (before[registryFile] !== null) after[registryFile] = serialize(registry);
  if (before[setupStatePath] !== null || before[ruleFile] !== null) {
    const setup: Awaited<ReturnType<typeof readSetupState>> = before[setupStatePath] ? JSON.parse(before[setupStatePath]) : undefined;
    const step = setup?.steps.find(s=>s.id==='bmad');
    const verified = await verifyBmad7(root,setup?.settings.bmadProfile ?? step?.profile);
    if (setup && step) {
      Object.assign(setup.settings,{bmadVersion:version7,bmadProfile:verified.profile});
      Object.assign(step,{actual:version7,expected:version7,profile:verified.profile,installer:'bmad-method@'+version7,
        modules:{'core-tools':version7,method:version7},action:'skip',result:'skipped'});
      delete step.removeSkills;
      after[setupStatePath] = serialize(setup);
    }
    for (const file of custom) {
      before[file] = saved ? saved.before[file] : await contents(root,file);
      after[file] = saved ? saved.after[file] : before[file];
    }
    const writes = await planPlanningRule(root,'SETUP_CONFLICT',{...setup?.settings,bmadVersion:version7},verified.facts,true);
    for (const [file,text] of writes) after[file] = text;
    if (!writes.has(ruleFile)) after[ruleFile] = await contents(root,ruleFile);
  }
  const plan = {initiative,evidence,before,after};
  if (saved && canonicalHash(plan) !== canonicalHash(saved)) conflict(initiative);
  return plan;
}

export async function validateFiles(root:string, original:Files, alternate?:Files) {
  for (const [file,expected] of Object.entries(original)) {
    if (!destinations.includes(file)) conflict(file);
    const current = await contents(root,file);
    if (current !== expected && current !== alternate?.[file]) conflict(file);
  }
}

// A crash can leave any prefix of this sequence installed. Only replace exact known versions.
export async function publish(root:string, from:Files, to:Files, verify:()=>Promise<void>) {
  for (const file of destinations) {
    if (!Object.hasOwn(to,file) || from[file] === to[file]) continue;
    await verify();
    await validateFiles(root,to,from);
    const absolute = await assertWritablePath(root,file);
    if (await realpath(path.dirname(absolute)) !== path.dirname(absolute)) conflict(file);
    const current = await contents(root,file);
    if (current === to[file]) continue;
    if (current !== from[file]) conflict(file);
    if (to[file] === null) await rm(absolute);
    else await atomicWrite(root,file,to[file]);
  }
  await verify();
  await validateFiles(root,to);
}

export async function verifyTarget(candidate:Candidate, baseline:Baseline) {
  const [changed] = await candidate.snapshot.verify();
  if (changed) conflict(String(changed.path));
  for (const [file,hash] of Object.entries(candidate.retained))
    if (await sourceHash(candidate.project.root,file) !== hash) conflict(file);
  await verifyChanges(candidate.project,baseline);
}

export async function verifyPublished(project:Project,baseline:Baseline,adapter?:OpenSpec) {
  const config = await loadConfig(project.root);
  if (canonicalHash(project.config) !== canonicalHash(config)) conflict(configFile);
  const registry = parseRegistry(await contents(project.root,registryFile));
  const result = await collectStatus(project,adapterFor(project,adapter),false,registry);
  const issue = result.issues[0] ?? result.stories.flatMap(row=>row.issues)[0];
  if (issue) throw new CliError(issue.code,issue.message,issue);
  for (const {id,decision:expected} of baseline.stories) {
    const row = result.stories.find(row=>row.storyId === id);
    if (!row || canonicalHash(expected) !== canonicalHash(decision(row))) conflict(id);
  }
}
