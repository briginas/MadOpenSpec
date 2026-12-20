import {readFile, lstat} from 'node:fs/promises';
import {parse} from 'yaml';
import {asError, CliError} from './errors.ts';
import {assertWritablePath} from './paths.ts';
import {guardMigration} from './state.ts';
import {methodManifest, version7} from './bmad7-install.ts';
import {readSetupState, setupStatePath} from './version.ts';

const configFile = '.mad-openspec/config.json';
const manifestFile = '_bmad/_config/manifest.yaml';
const profileBackup = '.mad-openspec/bmad-profile-migration';

async function present(root: string, file: string) {
  try {await lstat(await assertWritablePath(root, file)); return true;}
  catch (error) {if (asError(error).code === 'ENOENT') return false; throw error;}
}

// Only inspect live metadata. An archive-v6 tree or a completed migration is historical.
export async function guardUpgrade(root: string) {
  await guardMigration(root);
  if (await present(root, profileBackup)) {
    throw new CliError('SETUP_RECOVERY_REQUIRED',
      `Прервано изменение профиля BMAD 6. Сохраните резервную копию ${profileBackup} и восстановите профиль прежней версией CLI.`,
      {path:profileBackup});
  }
  const sources = new Map<string,string>();
  function record(file: string, version: unknown) {
    if (typeof version !== 'string' || (!/^6\.\d+\.\d+$/.test(version) && version !== version7))
      throw new CliError('SETUP_CONFLICT', `Проверьте версию BMAD в ${file}`, {path:file});
    sources.set(file, version);
  }

  if (await present(root, configFile)) {
    let config;
    try {config = JSON.parse(await readFile(await assertWritablePath(root,configFile),'utf8'));}
    catch {throw new CliError('INVALID_CONFIG','Повреждён '+configFile,{path:configFile});}
    if (!config?.bmad?.version) throw new CliError('INVALID_CONFIG','Проверьте '+configFile,{path:configFile});
    record(configFile,config.bmad.version);
  }

  const state = await readSetupState(root);
  if (state) {
    const steps = state.steps.filter(step => step.id === 'bmad');
    const versions = [state.settings.bmadVersion, ...steps.flatMap(step => [step.actual, step.expected])].filter(v => v != null);
    if (new Set(versions).size !== 1)
      throw new CliError('SETUP_CONFLICT','Проверьте версию BMAD в '+setupStatePath,{path:setupStatePath});
    record(setupStatePath, versions[0]);
    const step = steps[0];
    if (versions[0] === version7 && ((step?.installer && step.installer !== 'bmad-method@'+version7) ||
        (step?.modules && (step.modules.method !== version7 || step.modules['core-tools'] !== version7))))
      throw new CliError('SETUP_CONFLICT','Конфликт версий модулей BMAD в '+setupStatePath,{path:setupStatePath});
  }
  if (await present(root,manifestFile)) {
    let version;
    try {version = parse(await readFile(await assertWritablePath(root,manifestFile),'utf8'))?.installation?.version;}
    catch {throw new CliError('SETUP_CONFLICT','Повреждён '+manifestFile,{path:manifestFile});}
    record(manifestFile,version);
  }
  for (const file of [methodManifest,'.agents/skills/bmod-core-tools/bmod.toml']) {
    if (await present(root,file)) sources.set(file,version7);
  }
  if (new Set(sources.values()).size > 1)
    throw new CliError('SETUP_CONFLICT','Конфликт версий BMAD. Проверьте '+[...sources.keys()].join(', '));
  for (const [file, version] of sources) {
    if (!version.startsWith('6.')) continue;
    throw new CliError('BMAD6_UNSUPPORTED',
      `Обнаружен BMAD ${version} в ${file}. Для нового переноса на BMAD 7 используйте MadOpenSpec 0.5.1. Перенос требует подключённого проекта (connect).`,
      {path:file});
  }
}
