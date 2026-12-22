import {guardUpgrade} from './upgrade-guard.ts';
import type {BmadProfile, SetupOptions, SetupSettings, SetupStep, SetupReport, Installers, Issue} from './types.ts';

interface ConfigMap {[key: string]: unknown}
interface Probe {facts?: Record<string,string[]>; action: string; actual: string | null; profile?: BmadProfile}
import {asError} from './errors.ts';
import {readFile, readdir, lstat, realpath, mkdir, cp, rename, rm, mkdtemp} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
import path from 'node:path';
import os from 'node:os';
import {parseDocument} from 'yaml';
import {assertWritablePath, readProjectConfig} from './project.ts';
import {atomicWrite, withProjectLock} from './state.ts';
import {CliError, problem} from './errors.ts';
import {cliVersion, openSpecVersion, checkVersion, installedSkills, readSetupState, setupStatePath} from './version.ts';
import {resolvePlanning7, skills7, verifyBmad7} from './bmad7-setup.ts';
import {version7} from './bmad7-install.ts';
import {makeInstallers} from './installers.ts';
import {defaultBmadLanguage, planPlanningRule} from './planning-rule.ts';
import {openSkills, openSkillContent, codexTargetUpdate, targetMarker} from './openspec-skills.ts';

export {openSkills};
export const madSkills=['mad-openspec-guide','mad-openspec-prepare','mad-openspec-apply','mad-openspec-close'];
export const sources=fileURLToPath(new URL('../skills/',import.meta.url));
export async function exists(file: string){try{await lstat(file);return true;}catch (caught) {const e = asError(caught);if(e.code==='ENOENT')return false;throw e;}}
async function yaml(file: string): Promise<ConfigMap>{const doc=parseDocument(await readFile(file,'utf8'));if(doc.errors.length)throw new CliError('SETUP_CONFLICT',`Invalid YAML: ${file}`);return doc.toJS();}
const conflict: (message: string) => never = message=>{throw new CliError('SETUP_CONFLICT',message);};
async function tree(root: string,directory: string): Promise<Record<string, string>>{
  const target=await assertWritablePath(root,directory),s=await lstat(target);
  if(s.isSymbolicLink()||!s.isDirectory())conflict(`Expected a regular directory: ${directory}`);
  const result: Record<string, string>={};
  for(const name of (await readdir(target)).sort()){
    const f=path.join(target,name),st=await lstat(f);await assertWritablePath(root,f);
    if(st.isSymbolicLink())conflict(`Symbolic link in skill to install: ${f}`);
    if(st.isDirectory()){for(const [p,v]of Object.entries(await tree(root,f)))result[`${name}/${p}`]=v;}
    else if(st.isFile())result[name]=(await readFile(f)).toString('base64');
    else conflict(`Unsupported skill file: ${f}`);
  }
  return result;
}
export async function copySkill(root: string,name: string,sourceRoot=sources){
  const target=await assertWritablePath(root,`.agents/skills/${name}`),source=path.join(sourceRoot,name);
  if(await exists(target)){
    if(JSON.stringify(await tree(root,target))!==JSON.stringify(await tree(sourceRoot,source)))conflict(`Skill differs from the packaged version: ${name}`);
    return;
  }
  await mkdir(path.dirname(target),{recursive:true});
  const temp=path.join(path.dirname(target),`.${name}.tmp-${randomUUID()}`);
  try{await cp(source,temp,{recursive:true,errorOnExist:true,force:false});await assertWritablePath(root,target);if(await exists(target))conflict(`Skill appeared during installation: ${name}`);await rename(temp,target);}finally{await rm(temp,{recursive:true,force:true});}
}
async function probeBmad(root: string, profile?: BmadProfile): Promise<Probe> {
  if (await exists(path.join(root,'_bmad'))) return verifyBmad7(root,profile);
  const skills = path.join(root,'.agents/skills');
  if (await exists(skills) && (await readdir(skills)).some(name => skills7('full').includes(name) || name === 'bmad-help'))
    conflict('BMAD skills exist without a complete _bmad installation. Inspect the installation manually.');
  return {action:'install',actual:null,profile:profile ?? 'planning'};
}
async function probeOpen(root: string,openRoot: string): Promise<Probe>{
  const dir=await assertWritablePath(root,path.join(openRoot,'openspec'));
  let action='install';
  if(await exists(dir)){
    const config=await yaml(await assertWritablePath(root,path.join(dir,'config.yaml')));
    if(config?.skillsScope==='global')conflict('MadOpenSpec requires project-level skills.');
    if(config?.store!==undefined||(config?.schema??'spec-driven')!=='spec-driven')conflict('A local spec-driven schema without a store is required');
    action='skip';
  }
  for(const base of [path.join(openRoot,'openspec/schemas/spec-driven'),path.join(process.env.XDG_DATA_HOME??path.join(os.homedir(),'.local/share'),'openspec/schemas/spec-driven')])if(await exists(base))conflict('Overrides of the spec-driven schema are unsupported');
  for(const name of openSkills){
    const dir=await assertWritablePath(root,path.join(openRoot,'.agents/skills',name));
    if(await exists(dir)){
      if(action==='install')conflict('OpenSpec skills exist without an OpenSpec root. Inspect the installation manually');
      if(!await exists(path.join(dir,'SKILL.md')))conflict(`Incomplete OpenSpec skill: ${name}`);
      await tree(root,dir);
      if(await readFile(path.join(dir,'SKILL.md'),'utf8') !== await openSkillContent(name)) {
        conflict(`The version or contents of ${dir}/SKILL.md differ from OpenSpec ${openSpecVersion}. For a managed project, run mad-openspec update.`);
      }
    }else if(action==='skip')action='configure';
  }
  if (await exists(openRoot)) {
    const marker = await codexTargetUpdate(openRoot);
    if (action === 'skip' && marker !== null) action = 'configure';
  }
  return {action,actual:action==='install'?null:openSpecVersion};
}
async function probeMad(root: string, settings: SetupSettings, facts?: Probe['facts']): Promise<Probe>{
  for(const name of madSkills){const dir=await assertWritablePath(root,`.agents/skills/${name}`);if(await exists(dir)&&JSON.stringify(await tree(root,dir))!==JSON.stringify(await tree(sources,path.join(sources,name))))conflict(`Skill differs from the packaged version: ${name}`);}
  const ruleWrites = await planPlanningRule(root, 'SETUP_CONFLICT', settings, facts);
  const allInstalled = (await Promise.all(madSkills.map(n=>exists(path.join(root,'.agents/skills',n))))).every(Boolean);
  return {action: allInstalled ? (ruleWrites.size ? 'configure' : 'skip') : 'install', actual: null};
}
async function plan(root: string,options: SetupOptions){
  // Check legacy evidence both before acquiring the lock and during the locked recheck.
  await guardUpgrade(root);
  if (options.bmadVersion !== undefined && options.bmadVersion !== version7)
    conflict('MadOpenSpec supports BMAD 7.2.1. Use MadOpenSpec 0.5.1 to migrate from BMAD 6.');
  for(const file of ['_bmad','_bmad-output','.gitignore','.agents/skills','.mad-openspec/setup-state.json',options.openspecRoot??'.'])await assertWritablePath(root,file);
  let connection;
  try {connection = await readProjectConfig(root);}
  catch (error) {
    if (asError(error).code !== 'PROJECT_NOT_INITIALIZED') throw error;
  }
  if (connection) checkVersion(connection.madOpenSpecVersion ?? null);
  const state = await readSetupState(root);
  const previous = installedSkills(state);
  if (previous) checkVersion(previous.actual ?? previous.expected);
  const settings: SetupSettings = {
    userName: 'Developer',
    communicationLanguage: defaultBmadLanguage,
    documentOutputLanguage: defaultBmadLanguage,
    openspecRoot: '.',
    ...state?.settings,
    bmadVersion: version7
  };
  const saved = state?.steps.find(step => step.id === 'bmad');
  if (saved && ['completed','skipped'].includes(saved.result) && !await exists(path.join(root,'_bmad')))
    conflict('Missing BMAD 7 modules');
  if (saved?.profile && settings.bmadProfile && saved.profile !== settings.bmadProfile)
    conflict('Conflicting profiles in setup-state.json');
  settings.bmadProfile ??= saved?.profile;
  if (settings.bmadProfile && !['planning','full'].includes(settings.bmadProfile))
    conflict('Unknown BMAD profile in setup-state.json');
  for (const key of ['userName','communicationLanguage','documentOutputLanguage'] as const) {
    if (state?.settings[key] && options[key] !== undefined && options[key] !== state.settings[key])
      conflict(`Setting ${key} differs from the value in setup-state.json`);
  }
  if(state&&options.openspecRoot!==undefined){
    const previous=await assertWritablePath(root,settings.openspecRoot),requested=await assertWritablePath(root,options.openspecRoot);
    const canonical=async (p: string)=>await exists(p)?realpath(p):p;
    if(await canonical(previous)!==await canonical(requested))conflict('The OpenSpec root differs from the saved setup. Cannot change the target automatically');
  }
  if (settings.bmadProfile && options.bmadProfile && settings.bmadProfile !== options.bmadProfile) {
    conflict(`The saved BMAD profile is ${settings.bmadProfile}, but you requested ${options.bmadProfile}`);
  }
  for(const key of ['openspecRoot','userName','communicationLanguage','documentOutputLanguage'] as const)if(options[key]!==undefined){if(typeof options[key]!=='string'||!options[key].trim())throw new CliError('INVALID_ARGUMENTS',`Empty setting: ${key}`);settings[key]=options[key];}
  const openRoot=await assertWritablePath(root,settings.openspecRoot);
  for(const directory of [path.join(root,'_bmad'),path.join(root,'.agents/skills'),path.join(openRoot,'openspec'),path.join(openRoot,'.agents/skills')])await checkTreePaths(root,directory);
  let facts: Probe['facts'];
  const checks: (()=>Promise<Probe>)[] = [
    () => probeBmad(root,options.bmadProfile ?? settings.bmadProfile),
    () => probeOpen(root,openRoot),
    () => probeMad(root,settings,facts)
  ];
  const steps: SetupStep[]=[],issues: Issue[]=[];
  for(let i=0;i<checks.length;i++){
    const id=['bmad','openspec','mad-openspec-skills'][i],expected=[version7,openSpecVersion,cliVersion][i];
    try {
      const probe = await checks[i]();
      if (probe.facts) facts = probe.facts;
      if (probe.profile) settings.bmadProfile = probe.profile;
      const pins = id === 'bmad'
        ? {installer:'bmad-method@'+version7, modules:{'core-tools':version7,method:version7}} : {};
      const languages = id === 'bmad' ? {
        communicationLanguage: settings.communicationLanguage,
        documentOutputLanguage: settings.documentOutputLanguage
      } : {};
      steps.push({id, expected, ...pins, ...languages, profile: probe.profile, actual: probe.action === 'skip' ? expected : probe.actual,
        action: probe.action, result: 'planned'});
    }
    catch (caught) {const error = asError(caught);steps.push({id,expected,actual:null,action:'blocked',result:'not-run'});issues.push(problem(error.code==='ENOENT'?new CliError('SETUP_RECOVERY_REQUIRED',`Incomplete installation of ${id}. Check for missing files manually`):error));}
  }
  return {settings,openRoot,steps,issues,state};
}
async function checkTreePaths(root: string,directory: string): Promise<void>{
  await assertWritablePath(root,directory);
  if(!await exists(directory))return;
  const st=await lstat(directory);
  if(st.isSymbolicLink())conflict(`Symbolic link in installation target: ${directory}`);
  if(st.isDirectory())for(const name of await readdir(directory))await checkTreePaths(root,path.join(directory,name));
}
type SetupPlan = Awaited<ReturnType<typeof plan>>;

async function installStagedOpenSpec(root: string, openRoot: string, step: SetupStep, installers: Installers) {
  const stage = await mkdtemp(path.join(os.tmpdir(), 'mad-open-stage-'));
  try {
    await installers.openspec(stage);
    if ((await probeOpen(stage, stage)).action !== 'skip')
      throw new CliError('SETUP_POSTCONDITION_FAILED', 'The installer did not prepare OpenSpec in the staging directory');
    if (step.action === 'install') await publishDirectory(root, path.join(openRoot, 'openspec'), path.join(stage, 'openspec'));
    for (const name of openSkills) {
      const dest = path.join(openRoot, '.agents/skills', name);
      if (!await exists(dest)) await publishDirectory(root, dest, path.join(stage, '.agents/skills', name));
    }
    const marker = await codexTargetUpdate(openRoot);
    if (marker !== null) await atomicWrite(root, path.join(openRoot, targetMarker), marker);
  } finally {await rm(stage, {recursive: true, force: true});}
}

async function installComponent(root: string, {settings, openRoot}: SetupPlan, step: SetupStep, installers: Installers) {
  let verification: Probe;
  if (step.id === 'bmad') {
    await installStagedBmad(root, settings, installers);
    verification = await probeBmad(root, settings.bmadProfile);
  } else if (step.id === 'openspec') {
    await installStagedOpenSpec(root, openRoot, step, installers);
    verification = await probeOpen(root, openRoot);
  } else {
    const ruleWrites = await planPlanningRule(root, 'SETUP_CONFLICT', settings, await resolvePlanning7(root));
    for (const name of madSkills) await copySkill(root, name);
    for (const [file, text] of ruleWrites) await atomicWrite(root, file, text);
    verification = await probeMad(root, settings, await resolvePlanning7(root));
  }
  if (verification.action !== 'skip')
    throw new CliError('SETUP_POSTCONDITION_FAILED', 'The installer did not prepare component ' + step.id);
}

async function runSetupSteps(root: string, plan: SetupPlan, installers: Installers, report: SetupReport) {
  const {steps, settings, state} = plan;
  const persist = (records = steps) => atomicWrite(root, setupStatePath,
    JSON.stringify({schemaVersion: 1, settings, steps: records}, null, 2) + '\n');
  for (const step of steps) step.result = step.action === 'skip' ? 'skipped' : 'not-run';
  // A crash after publication may leave every component compatible and the last step running.
  if (steps.every(step => step.action === 'skip')) {
    const records = [...state?.steps ?? []];
    let changed = false;
    for (const step of steps) {
      const saved = records.find(record => record.id === step.id);
      if (saved && ['completed', 'skipped'].includes(saved.result)) continue;
      if (saved) {
        saved.actual = step.actual;
        saved.result = saved.action === 'skip' ? 'skipped' : 'completed';
      } else records.push(step);
      changed = true;
    }
    if (changed) await persist(records);
  }
  for (const step of steps) {
    if (step.action === 'skip') continue;
    try {
      step.result = 'running';
      await persist();
      await installComponent(root, plan, step, installers);
      step.actual = step.expected;
      step.result = 'completed';
      await persist();
    } catch (error) {
      step.result = 'failed';
      report.issues.push(problem(error));
      report.toolchain = 'failed';
      await persist();
      return report;
    }
  }
  report.toolchain = 'ready';
  report.nextSteps = ['Prepare a local BMAD 7 initiative, then run mad-openspec connect separately.'];
  return report;
}

export async function setupProject(root: string, options: SetupOptions = {}, deps: {installers?: Installers; log?: (text: string) => void} = {}) {
  root = await realpath(root);
  const report: SetupReport = {schemaVersion: 1, dryRun: options.dryRun === true, steps: [], toolchain: 'blocked', issues: [], nextSteps: []};
  const installers = deps.installers ?? makeInstallers({log: deps.log});
  const inspect = async () => {
    const current = await plan(root, options);
    report.steps = current.steps;
    report.issues = current.issues;
    if (!current.issues.length) await installers.prerequisite?.();
    return current;
  };
  try {
    const preview = await inspect();
    if (preview.issues.length) return report;
    if (options.dryRun) {
      report.toolchain = preview.steps.every(step => step.action === 'skip') ? 'ready' : 'planned';
      return report;
    }
    return await withProjectLock(root, async () => {
      const current = await inspect();
      if (current.issues.length) return report;
      return runSetupSteps(root, current, installers, report);
    });
  } catch (error) {
    report.issues.push(problem(error));
    return report;
  }
}

async function installStagedBmad(root: string, settings: SetupSettings, installers: Installers) {
  const temporary = await mkdtemp(path.join(os.tmpdir(), 'mad-bmad-stage-'));
  try {
    const stage = path.join(temporary, path.basename(root));
    await mkdir(stage);
    await installers.bmad(stage, settings);
    await checkTreePaths(stage,path.join(stage,'_bmad'));
    await checkTreePaths(stage,path.join(stage,'.agents/skills'));
    if ((await probeBmad(stage, settings.bmadProfile)).action !== 'skip') throw new CliError('SETUP_POSTCONDITION_FAILED','Could not verify the BMAD installation');
    const output = await assertWritablePath(root, '_bmad-output');
    await mkdir(output, {recursive: true});
    for (const id of skills7(settings.bmadProfile ?? 'planning')) {
      const skill = path.join('.agents', 'skills', id);
      await publishDirectory(root, path.join(root, skill), path.join(stage, skill));
    }
    await publishDirectory(root, path.join(root, '_bmad'), path.join(stage, '_bmad'));
  } finally {
    await rm(temporary, {recursive: true, force: true});
  }
}

async function publishDirectory(root: string,dest: string,source: string){
  await assertWritablePath(root,dest);await mkdir(path.dirname(dest),{recursive:true});
  const temp=`${dest}.tmp-${randomUUID()}`;
  try{await cp(source,temp,{recursive:true,errorOnExist:true,force:false});await assertWritablePath(root,dest);if(await exists(dest))conflict(`Target already exists: ${dest}`);await rename(temp,dest);}finally{await rm(temp,{recursive:true,force:true});}
}
export function formatSetup(report: SetupReport) {
  const steps = report.steps.map(step => {
    const versions = step.modules ? ' ' + [step.installer,...Object.entries(step.modules).map(([name,v])=>name+'@'+v)].join(' ') : '';
    const profile = step.profile ? ' ['+step.profile+']' : '';
    const languages = step.communicationLanguage && step.documentOutputLanguage
      ? `  Conversation language: ${step.communicationLanguage}, document language: ${step.documentOutputLanguage}\n` : '';
    return `${step.id}${versions}${profile}: ${step.action} (${step.result})\n${languages}`;
  });
  return steps.join('') + report.issues.map(i=>`${i.code}: ${i.message}\n`).join('') + report.nextSteps.map(s=>s+'\n').join('');
}
