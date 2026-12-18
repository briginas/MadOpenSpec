import type {BmadConfig, OpenSpec, ProjectPaths} from './types.ts';
import {asError} from './errors.ts';
import {readFile, realpath} from 'node:fs/promises';
import {bmad} from './bmad-adapter.ts';
import {CliError} from './errors.ts';
import {assertWritablePath,loadConfig,initProject} from './project.ts';
import {makeOpenSpec} from './openspec.ts';
import {hasMethod} from './bmad7-install.ts';
import {connectTickets} from './bmad7-connect.ts';
import {checkSetupVersion} from './version.ts';
export {resolveBmadConfig} from './bmad6-discovery.ts';

async function checkManifest(root: string,manifest: string){
  const file=await assertWritablePath(root,manifest);
  let text;try{text=await readFile(file,'utf8');}catch (caught) {const error = asError(caught);if(error.code==='ENOENT')throw new CliError('MISSING_BMAD','BMAD не установлен или manifest отсутствует; сначала подготовьте инструменты',{path:manifest});throw error;}
  bmad.validateManifest(text);
}
export async function connectProject(root: string,options: Partial<ProjectPaths> & {initiative?: string}={},deps: {openspec?: OpenSpec; resolveConfig?: (root: string) => Promise<BmadConfig>}={}){
  root=await realpath(root);
  await checkSetupVersion(root);
  let saved;
  try{saved=await loadConfig(root);}catch (caught) {const error = asError(caught);if(error.code!=='PROJECT_NOT_INITIALIZED')throw error;}
  if (saved?.bmad.initiative || (!saved && (options.initiative !== undefined || (!options.manifest && await hasMethod(root))))) {
    return connectTickets(root, options, saved, deps.openspec);
  }
  if (options.initiative !== undefined) throw new CliError('CONFIG_ALREADY_EXISTS', 'Проект уже подключён к BMAD 6');
  const values={manifest:saved?.bmad.manifest??'_bmad/_config/manifest.yaml',openspecRoot:saved?.openspec.root??'.',epics:saved?.bmad.epics,sprintStatus:saved?.bmad.sprintStatus};
  const sources: Partial<Record<keyof ProjectPaths, {path: string; origin: string}>>={};
  for(const key of (Object.keys(values) as (keyof ProjectPaths)[])){
    if(options[key]!==undefined){if(typeof options[key]!=='string'||!options[key].trim())throw new CliError('INVALID_ARGUMENTS',`Пустой путь ${key}`);values[key]=options[key];}
    if(values[key]!==undefined)sources[key]={path:values[key],origin:options[key]!==undefined?'explicit':saved?'saved':'default'};
  }
  await checkManifest(root,values.manifest);
  const missing=[];
  if(!values.epics||!values.sprintStatus){
    const config=await(deps.resolveConfig??bmad.resolveConfig)(root);
    for(const [role,flag]of [['epics','--epics'],['sprintStatus','--sprint-status']] as const){
      if(values[role])continue;
      const source=await bmad.findDocument(root,config,role);
      if(source.state==='ambiguous')throw new CliError('BACKLOG_AMBIGUOUS',`Найдено несколько документов ${role}; укажите ${flag}: ${source.candidates!.join(', ')}`,{role,candidates:source.candidates,option:flag});
      if(source.state==='missing'){missing.push({role,directory:source.path,option:flag});continue;}
      values[role]=source.path!;sources[role]={path:source.path!,origin:'bmad-config'};
    }
  }
  if(missing.length)throw new CliError('BACKLOG_NOT_FOUND',`Не найдены документы: ${missing.map(x=>`${x.role} (${x.directory}); укажите ${x.option}`).join('; ')}`,{missing});
  const openspec=deps.openspec??makeOpenSpec({cwd:await assertWritablePath(root,values.openspecRoot)});
  const project=await initProject(root,values as ProjectPaths,openspec);
  for(const [key,value]of Object.entries(sources))value.path=key==='openspecRoot'?project.config.openspec.root:project.config.bmad[key as 'epics' | 'sprintStatus' | 'manifest'];
  return {...project,sources: sources as Record<keyof ProjectPaths, {path: string; origin: string}>};
}
