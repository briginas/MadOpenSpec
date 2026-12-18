import type {BmadConfig, ProcessRunner, StatusSource} from './types.ts';
import {realpath, readdir, stat} from 'node:fs/promises';
import path from 'node:path';
import {asError, CliError} from './errors.ts';
import {assertWritablePath} from './paths.ts';
import {execute} from './process.ts';

export const configFiles = ['_bmad/config.toml', '_bmad/config.user.toml', '_bmad/custom/config.toml', '_bmad/custom/config.user.toml'] as const;

export async function resolveBmadConfig(root: string,{run=execute,python='python3'}: {run?: ProcessRunner; python?: string}={}): Promise<BmadConfig>{
  let version;
  try{version=await run(python,['-I','-c','import sys; print(f"{sys.version_info.major}.{sys.version_info.minor}")'],{cwd:root,env:process.env,timeout:15000});}
  catch{throw new CliError('MISSING_PREREQUISITE','Для автопоиска требуется Python 3.11+; установите его или задайте пути epics и sprint status явно');}
  const match=/^(\d+)\.(\d+)\s*$/.exec(version.stdout??'');
  if(version.code!==0||!match||Number(match[1])!==3||Number(match[2])<11)throw new CliError('MISSING_PREREQUISITE','Для автопоиска требуется Python 3.11+; можно задать пути документов явно');
  for (const file of ['_bmad/scripts/resolve_config.py', '_bmad/scripts/config_utils.py', ...configFiles]) await assertWritablePath(root, file);
  const script=await assertWritablePath(root,'_bmad/scripts/resolve_config.py');
  let result;
  try{result=await run(python,['-B','-s',script,'--project-root',root],{cwd:root,env:{...process.env,PYTHONDONTWRITEBYTECODE:'1',PYTHONNOUSERSITE:'1',PYTHONPATH:''},timeout:15000});}
  catch (caught) {const error = asError(caught);throw new CliError('BMAD_CONFIG_ERROR',`Не удалось выполнить BMAD resolver: ${error.message}`);}
  if(result.code!==0)throw new CliError('BMAD_CONFIG_ERROR',`BMAD resolver: ${(result.stderr||result.stdout||'ошибка конфигурации').trim()}`);
  try{const config=JSON.parse(result.stdout);if(!config||typeof config!=='object'||Array.isArray(config))throw new Error('Ожидался JSON object');return config;}
  catch{throw new CliError('BMAD_CONFIG_ERROR','BMAD resolver вернул неверный JSON');}
}
function expandDirectory(root: string,value: unknown,config: BmadConfig){
  const expand=(text: unknown,seen: string[]=[]): string=>{
    if(typeof text!=='string'||!text.trim())throw new CliError('BMAD_CONFIG_ERROR','Нужный каталог не задан в BMAD config');
    return text.replace(/\{([^{}]+)\}/g,(_,key)=>{
      if(seen.includes(key))throw new CliError('BMAD_CONFIG_ERROR',`Циклический placeholder BMAD: ${key}`);
      if(key==='project-root')return root;
      if(key==='output_folder')return expand(config.core?.output_folder,[...seen,key]);
      throw new CliError('BMAD_CONFIG_ERROR',`Неизвестный placeholder BMAD: ${key}`);
    });
  };
  const result=expand(value);if(/[{}]/.test(result))throw new CliError('BMAD_CONFIG_ERROR','Неразрешённый placeholder BMAD');return path.resolve(root,result);
}
async function candidates(root: string,directory: string,pattern: RegExp){
  await assertWritablePath(root,directory);
  let names;try{names=(await readdir(directory)).filter(n=>pattern.test(n)).sort();}catch (caught) {const e = asError(caught);if(e.code==='ENOENT')return [];throw e;}
  const found=new Map();
  for(const name of names){
    const file=await assertWritablePath(root,path.join(directory,name));
    if(!(await stat(file)).isFile())continue;
    const physical=await realpath(file);
    // Prefer the physical filename for aliases, then sort for deterministic diagnostics.
    if(!found.has(physical))found.set(physical,path.relative(root,physical));
  }
  return [...found.values()].sort();
}
export async function findBmadDocument(root: string, config: BmadConfig, role: 'epics' | 'sprintStatus'): Promise<StatusSource> {
  const key = role === 'epics' ? 'planning_artifacts' : 'implementation_artifacts';
  const directory = expandDirectory(root, config.modules?.bmm?.[key], config);
  const matches = await candidates(root, directory, role === 'epics' ? /^epics.*\.md$/ : /^sprint-status.*\.yaml$/);
  if (matches.length > 1) return {state: 'ambiguous', path: null, candidates: matches};
  if (!matches.length) return {state: 'missing', path: path.relative(root, directory) || '.'};
  return {state: 'present', path: matches[0]};
}
