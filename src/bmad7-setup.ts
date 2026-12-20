import {assertWritablePath} from './paths.ts';
import {execute} from './process.ts';
import {createHash} from 'node:crypto';
import {lstat, readFile, readdir} from 'node:fs/promises';
import path from 'node:path';
import {parse} from 'smol-toml';
import {installation, object, version7} from './bmad7-install.ts';
import {CliError} from './errors.ts';
import type {BmadProfile} from './types.ts';

// One digest per skill from the tagged core-tools and method directories.
// Hash sorted relative paths and contents so a truncated manifest cannot hide missing assets.
const inventory: Record<string, string> = JSON.parse(await readFile(new URL('../assets/bmad-7.2.1.json', import.meta.url), 'utf8'));
const records = ['bmod-core-tools', 'bmod-method'];
const planning = [...records, 'bmad', 'bmad-customize', 'bmad-facilitate', 'bmad-brainstorming',
  'bmad-review', 'bmad-advanced-elicitation', 'bmad-party-mode',
  'bmad-agent-analyst', 'bmad-agent-pm', 'bmad-agent-po', 'bmad-agent-architect', 'bmad-agent-ux-designer'];
const full = Object.keys(inventory);
export const skills7 = (profile: BmadProfile) => profile === 'planning' ? planning : full;

function conflict(file: string): never {
  throw new CliError('SETUP_CONFLICT', `Check the BMAD ${version7} installation and version: ${file}`, {path:file});
}

export async function skillDigest(dir: string) {
  const hash = createHash('sha256');
  const files: string[] = [];
  async function visit(relative: string) {
    for (const entry of await readdir(path.join(dir, relative), {withFileTypes:true})) {
      const file = path.posix.join(relative, entry.name);
      if (entry.isSymbolicLink()) conflict(file);
      if (entry.name === '__pycache__' || entry.name === '.DS_Store') continue;
      if (entry.isDirectory()) await visit(file);
      else if (entry.isFile()) files.push(file);
      else conflict(file);
    }
  }
  if (!(await lstat(dir)).isDirectory()) conflict(dir);
  await visit('');
  for (const file of files.sort()) {
    hash.update(file).update('\0').update(await readFile(path.join(dir,file))).update('\0');
  }
  return hash.digest('hex');
}

export async function checkSkills7(root: string, requested?: BmadProfile) {
  const dir = await assertWritablePath(root,'.agents/skills');
  const found = new Set(await readdir(dir));
  const profile = requested ?? (full.every(name => found.has(name)) ? 'full' : 'planning');
  const selected = skills7(profile);
  for (const name of full) {
    const folder = path.join(dir,name);
    if (found.has(name) !== selected.includes(name)) conflict(folder);
    if (!found.has(name)) continue;
    if (records.includes(name)) {
      const file = await assertWritablePath(root,path.join(folder,'bmod.toml'));
      const {bmod} = parse(await readFile(file,'utf8'));
      if (!object(bmod) || bmod.version !== version7 || bmod.code !== name.slice(5)) conflict(file);
    }
    if (await skillDigest(folder) !== inventory[name]) conflict(folder);
  }
  return profile;
}

export async function verifyBmad7(root: string, requested?: BmadProfile) {
  const profile = await checkSkills7(root,requested);
  await installation(root);
  for (const [dir, skill, scripts] of [
    ['scripts','bmad',['bmod_utils','config_utils','detect_env','frontmatter','knowledge','list_templates',
      'render_skill','resolve_config','resolve_customization','roster','setup_check']],
    ['method/scripts','bmod-method',['frontmatter','spec_lint','tickets']]
  ] as const) {
    for (const script of scripts) {
      const file = await assertWritablePath(root,path.join('_bmad',dir,script+'.py'));
      const source = path.join(root,'.agents/skills',skill,'scripts',script+'.py');
      if (!(await readFile(file)).equals(await readFile(source))) conflict(file);
    }
  }
  const config = await execute('python3',['-B','-E','-s','-S','_bmad/scripts/resolve_config.py',
    '--project-root',root,'--no-workspace','--key','core.output_folder','--key','core.project_name',
    '--key','modules.method.repo_topology','--key','modules.core-tools.design_system'],{cwd:root});
  if (config.code !== 0) throw new CliError('BMAD_CONFIG_ERROR',config.stderr.trim());
  const values = JSON.parse(config.stdout);
  for (const key of ['core.output_folder','core.project_name','modules.method.repo_topology']) {
    if (typeof values[key] !== 'string' || !values[key].trim()) conflict('_bmad/config.toml '+key);
  }
  if (typeof values['modules.core-tools.design_system'] !== 'string') conflict('_bmad/config.toml modules.core-tools.design_system');
  const ticket = await execute('python3',['-I','-B','_bmad/method/scripts/tickets.py','--help'],{cwd:root});
  if (ticket.code !== 0 || !ticket.stdout.includes('status'))
    throw new CliError('MISSING_PREREQUISITE',`Check Python 3.11+, PyYAML and tickets.py: ${ticket.stderr.trim()}`);
  const facts = await resolvePlanning7(root);
  return {action:'skip', actual:version7, profile, facts};
}

// Call only after checking the project scripts against the pinned module payloads.
export async function resolvePlanning7(root: string) {
  const resolved: Record<string,string[]> = {};
  for (const name of ['rules','bmad-agent-pm','bmad-agent-po']) {
    for (const suffix of ['.toml','.user.toml']) await assertWritablePath(root,'_bmad/custom/'+name+suffix);
  }
  for (const name of ['bmad-agent-pm','bmad-agent-po']) {
    const key = 'agent.persistent_facts';
    const result = await execute('python3',['-B','-E','-s','-S','_bmad/scripts/resolve_customization.py',
      '--project-root',root,'--no-workspace','--skill',path.join(root,'.agents/skills',name),'--key',key],{cwd:root});
    if (result.code !== 0) throw new CliError('SETUP_CONFLICT',`BMAD ${name}: ${result.stderr.trim()}`);
    const facts = JSON.parse(result.stdout)[key];
    if (!Array.isArray(facts) || !facts.every(item => typeof item === 'string')) conflict(name);
    resolved[name] = facts;
  }
  return resolved;
}
