import type {ProcessRunner, Installers} from './types.ts';
import {createRequire} from 'node:module';
import {mkdtemp, rm, mkdir, readFile, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {openSpecBin} from './openspec.ts';
import {CliError} from './errors.ts';
import {version7} from './bmad7-install.ts';
import {checkSkills7, skills7} from './bmad7-setup.ts';
import {execute} from './process.ts';
export {execute} from './process.ts';

export const bmadBin = () => createRequire(import.meta.url).resolve('bmad-method');
export const bmad7Bin = () => createRequire(import.meta.url).resolve('bmad-method-7/bin/bmad-method.js');

export function makeInstallers({run=execute,log=()=>{}}: {run?: ProcessRunner; log?: (text: string) => void}={}): Installers {
  async function invoke(file: string,args: string[],cwd: string) {
    const temporary=await mkdtemp(path.join(os.tmpdir(),'mad-installer-'));
    try {
      const env: NodeJS.ProcessEnv={...process.env,HOME:temporary,USERPROFILE:temporary,XDG_CONFIG_HOME:path.join(temporary,'config'),XDG_DATA_HOME:path.join(temporary,'data'),XDG_CACHE_HOME:path.join(temporary,'cache'),CODEX_HOME:path.join(temporary,'codex'),APPDATA:path.join(temporary,'config'),LOCALAPPDATA:path.join(temporary,'data'),npm_config_cache:path.join(temporary,'npm-cache'),OPENSPEC_TELEMETRY:'0',CI:'1',NO_COLOR:'1'};
      delete env.BMAD_INSTALLER_SOURCE_OVERRIDE;
      env.UV_CACHE_DIR = path.join(temporary,'uv-cache');
      env.UV_NO_PYTHON_DOWNLOADS = '1';
      env.GIT_TERMINAL_PROMPT = '0';
      const result=await run(file,args,{cwd,env});
      if(result.stdout) log(result.stdout);if(result.stderr) log(result.stderr);
      if(result.code!==0) throw new CliError('INSTALLER_FAILED',`Installer завершился с кодом ${result.code}`,{exitCode:result.code});
    } finally {await rm(temporary,{recursive:true,force:true});}
  }
  return {
    async prerequisite(version='6.12.4'){
      if(Number(process.versions.node.split('.')[0])<22 || Number(process.versions.node.split('.')[0])===22 && Number(process.versions.node.split('.')[1])<20) throw new CliError('MISSING_PREREQUISITE','Требуется Node.js >=22.20');
      if (version === version7) {
        const pkg = JSON.parse(await readFile(path.resolve(path.dirname(bmad7Bin()),'../package.json'),'utf8'));
        if (pkg.name !== 'bmad-method' || pkg.version !== version7)
          throw new CliError('UNSUPPORTED_VERSION',`Требуется поставляемый bmad-method ${version7}`);
        for (const [command,args,label] of [
          ['git',['--version'],'Git'], ['uv',['--version'],'uv'],
          ['python3',['-I','-B','-c','import tomllib, yaml'],'Python 3.11+ с PyYAML']
        ] as const) {
          const result = await run(command,[...args],{timeout:10000}).catch(() => null);
          if (result?.code !== 0) throw new CliError('MISSING_PREREQUISITE',`Для BMAD 7 требуется ${label}`);
        }
        return;
      }
      const pkg=JSON.parse(await readFile(path.join(path.dirname(bmadBin()),'../../package.json'),'utf8'));
      if(pkg.version!=='6.12.4') throw new CliError('UNSUPPORTED_VERSION','Требуется поставляемый bmad-method 6.12.4');
      const npm=await run(process.platform==='win32'?'npm.cmd':'npm',['--version'],{cwd:process.cwd(),env:process.env});
      if(npm.code!==0) throw new CliError('MISSING_PREREQUISITE','Требуется npm');
    },
    async bmad(root,s) {
      if (s.bmadVersion === version7) {
        await invoke(process.execPath,[bmad7Bin(),'install','--directory',root,'--modules',
          `core-tools#v${version7},method#v${version7}`,'--tools','codex','--yes','--copy','--no-telemetry'],root);
        await checkSkills7(root,'full');
        const base = path.join(root,'.agents/skills');
        const skill = path.join(base,'bmad');
        const answers = path.join(root,'module-answers.toml');
        await writeFile(answers,'[modules.core-tools]\ndesign_system = ""\n[modules.method]\nrepo_topology = "monorepo"\n',{flag:'wx'});
        await invoke('python3',['-B','-E','-s','-S',path.join(skill,'scripts/setup.py'),'--project-root',root,
          '--skill',skill,'--root',base,'--module-answers',answers],root);
        if (s.bmadProfile === 'planning') {
          for (const id of skills7('full')) {
            if (!skills7('planning').includes(id)) await rm(path.join(base,id),{recursive:true});
          }
        }
        return;
      }
      await invoke(process.execPath,[bmadBin(),'install','--directory',root,'--modules','bmm','--tools','codex','--user-name',s.userName,'--communication-language',s.communicationLanguage,'--document-output-language',s.documentOutputLanguage,'--output-folder','_bmad-output','--no-shims','--yes'],root);
    },
    openspec:async root=>{await mkdir(root,{recursive:true});await invoke(process.execPath,[openSpecBin(),'init',root,'--tools','codex','--scope','project','--profile','core','--language','en','--no-animation'],root);}
  };
}
