import {guardUpgrade} from './upgrade-guard.ts';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {readFile, realpath} from 'node:fs/promises';
import {parseDocument} from 'yaml';
import {asError, CliError} from './errors.ts';
import {assertWritablePath, readProjectConfig} from './project.ts';
import {madSkills, sources} from './setup.ts';
import {makeOpenSpec} from './openspec.ts';
import {atomicWrite, withProjectLock} from './state.ts';
import {verifyBmad7} from './bmad7-setup.ts';
import {version7} from './bmad7-install.ts';
import {planPlanningRule} from './planning-rule.ts';
import {canUpdate, checkVersion, cliVersion, installedSkills, openSpecVersion, legacyOpenSpecVersion, readSetupState, setupStatePath} from './version.ts';
import {codexTargetUpdate, isLegacyOpenSkill, openSkillContent, openSkills, readManagedSkillFile, targetMarker} from './openspec-skills.ts';

// Recognized contents of earlier managed MadOpenSpec releases.
const legacySkills: Record<string, readonly string[]> = {
  'mad-openspec-guide': [
    'ccb9601058a0ba67464e6d8149bef91bf7f63c6e1c5b9282fd489e5ce2c930df',
    'eda1f32394420286611c43c715df25c46b7eaec84ea75d62908ece1064090d0f',
    'bd272c43981ac7e9be06c3aae6dfd32686eafa42b422d37a7ad204b4d8c128b7',
    '91b9e2b46e10e97feeaf972bf09bf773de50af6f48fb31803b206230568e7806',
    '29f9f88e54cf1c3542367431c21d1740089714bc01f678ac012a93e27a1451b5',
    '9ea185491e139a528ba73af76ba7b892861507f0558e48ff057450d54a67baa6',
    '05fe235a2da51404ede953acd09bcd68cd6640e6e2a5797b3b65b90333403e93',
    '4341e71d9492585e177b62aa05e5f2116837562b781aa4dee0f5f559ce1ab5bd'
  ],
  'mad-openspec-prepare': [
    'a926427c80452852f4ae1f9e4136316361356a6a5967e2f29ed7738fde7730d8',
    '31a70d8e8f437a7258087f7d8d8995aac32b3e3a1b917416be8cf155600842a0',
    'da31e3e37c1a212940ba1b59e3d7628e5fb51404d626568b66fd3ec9c948462a',
    '07f0fefcfa2cb377662e6ec6449aa937317246f7cb59ea13861981dbbdb13428',
    '0f47fd32c752a6d74d06d19ce825cfb59364c81b17dfa9a212e326c49a3310d6',
    'c6b18c58e4446e5c8c2b216213fd713f374bcb1a1acd2a367112c0ec32e0c556',
    'c1bebc2ec559ebcc8f81ae53bc3ad00d4a4bf9becb181654ecd7f336037231b0',
    '991a3902a842802b550b01cfc8dfcde9bd9ac4a2a34aae1e62e05b65a9dc02ea'
  ],
  'mad-openspec-apply': [
    '2fdc164fdbcfbbad9c3112c8182e149a8ce3849ff350d3370953915753d7d922',
    '404dcdb6ba3b7f469b730b1e0b4d4690dab3389cbca2da2296cf16ed2abc70d0',
    '98aec3e085f0a67be91e7e9a634863a91e1a152a081d5259a16e9f1e43e9dd9e',
    '20c56ad2872f20dc0b707ab120c01d504ea5d8d53784398231fd3a1087c34ec3',
    'f3033a8c3d3f1a8e9de92f734745a7cc8c8de10d8b263bd3baf84167dc25b268',
    '6826fc29e7da084c117a4f2efde8c38af01e314f93d8a0a63336d5ceef483eaa',
    '4a013237b6400746b90f79dba07033b568a3044a1a8b5ba8a82998819caec256',
    '62d0e0177b80f4ff3d63dfd72e82583031d13a7fbc274c2e1da4dc3c0a3172f2',
    '91bdb7aec2151e286a6a52339f5ff6b173d337f9784760533e3944152b0c80c3',
    '01edc5b4488ca9b5ce1930624e7caa28e35970b661554c2536c6e554e09406cc',
    'a4d60c9ecbd5d530801271196b45a2abc0f61ad4ee9c1ebc47a5e9c06f7bad28'
  ],
  'mad-openspec-close': [
    'ba2681ceef8db1d2ca8fc8eb8887f8c927fd532545cfda7ebc072964150fc475',
    '95e3d96bad57dd266ded28f5d2f2960de1bc8981e90eda4b16b3043821a50654',
    '31d055265efa5060606f1396322305fb365a7293ff1e992310b01dcf425bc6b8',
    '4e3cc0690bd2cc4329681a0d7ee8700d39327179987baac0da5db4d4d7a17fa8',
    'e58f9b85c02c2d453c777fcc8fc10bbdef57358fe4e8898c9aad699f8d5dc945',
    '5c20bec1deef7f8db141d7b51b04166f4cb31d2d5839f385eb79322b26f45df3',
    '75bf0a3f421a6b335b18eeb349e2b5724b1b2a3661a28cbd9aa68322aa214eee',
    'c1e831a6541afb1c59cb9db115b42b3074c8e44feb0f9dbc97902e8cedc1c709'
  ]
};

async function planOpenSpecUpgrade(root: string, location: string, writes: Map<string, string>) {
  const openRoot = await realpath(await assertWritablePath(root, location));
  const config = await assertWritablePath(openRoot, 'openspec/config.yaml');
  const doc = parseDocument(await readFile(config, 'utf8'));
  if (doc.errors.length || doc.has('store') || (doc.get('schema') ?? 'spec-driven') !== 'spec-driven' || doc.get('skillsScope') === 'global') {
    throw new CliError('UPDATE_CONFLICT', `A local OpenSpec configuration is required: ${config}`, {path: config});
  }

  const openspec = makeOpenSpec({cwd: openRoot});
  await openspec.context();
  await openspec.schema();

  for (const name of openSkills) {
    const relative = path.join('.agents', 'skills', name, 'SKILL.md');
    const bytes = await readManagedSkillFile(openRoot, relative);
    const target = await openSkillContent(name);
    if (bytes?.equals(Buffer.from(target))) continue;
    const file = path.relative(root, path.join(openRoot, relative));
    if (bytes && !isLegacyOpenSkill(name, bytes)) {
      throw new CliError('UPDATE_CONFLICT', `Local changes in ${file}. Save them and restore the packaged file before updating.`, {path: file});
    }
    writes.set(file, target);
  }
  const marker = await codexTargetUpdate(openRoot);
  if (marker !== null) writes.set(path.relative(root, path.join(openRoot, targetMarker)), marker);
}

async function planUpdate(root: string) {
  await guardUpgrade(root);
  const configPath = '.mad-openspec/config.json';
  let config;
  try {config = await readProjectConfig(root);}
  catch (error) {if (asError(error).code !== 'PROJECT_NOT_INITIALIZED') throw error;}
  const state = await readSetupState(root);
  if (!config && !state) throw new CliError('PROJECT_NOT_INITIALIZED', 'Run mad-openspec setup or mad-openspec connect first.');
  const step = installedSkills(state);
  if (state && (!step || !['completed', 'skipped'].includes(step.result))) {
    throw new CliError('SETUP_RECOVERY_REQUIRED', 'Finish the interrupted setup with the original CLI version first.');
  }
  const installed = step?.actual ?? step?.expected;
  if (config && !canUpdate(config.madOpenSpecVersion ?? '')) checkVersion(config.madOpenSpecVersion ?? null);
  if (step && !canUpdate(installed ?? '')) checkVersion(installed ?? null);

  const selected = config?.bmad.version ?? state?.settings.bmadVersion;
  if (selected !== version7) throw new CliError('UPDATE_CONFLICT','Could not verify BMAD version 7.2.1');
  const verified = await verifyBmad7(root,state?.settings.bmadProfile);
  const writes = await planPlanningRule(root, 'UPDATE_CONFLICT', state?.settings, verified.facts);
  for (const name of madSkills) {
    const relative = path.join('.agents', 'skills', name, 'SKILL.md');
    const bytes = await readManagedSkillFile(root, relative);
    const target = await readFile(path.join(sources, name, 'SKILL.md'), 'utf8');
    if (bytes) {
      if (bytes.equals(Buffer.from(target))) continue;
      if (!legacySkills[name].includes(createHash('sha256').update(bytes).digest('hex'))) {
        throw new CliError('UPDATE_CONFLICT', `Local changes in ${relative}. Save them and restore the packaged file before updating.`, {path: relative});
      }
    }
    writes.set(relative, target);
  }
  const openStep = state?.steps.find(item => item.id === 'openspec');
  const roots = new Set<string>();
  if (config?.openspec.version === legacyOpenSpecVersion) roots.add(config.openspec.root);
  if (state && openStep) {
    if (!['completed', 'skipped'].includes(openStep.result)) {
      throw new CliError('SETUP_RECOVERY_REQUIRED', 'Finish installing OpenSpec with the original CLI version first.');
    }
    if (![openSpecVersion, legacyOpenSpecVersion].includes(openStep.actual ?? openStep.expected)) {
      throw new CliError('UNSUPPORTED_VERSION', 'Unknown installed OpenSpec version.');
    }
    roots.add(state.settings.openspecRoot ?? '.');
  }
  for (const location of roots) await planOpenSpecUpgrade(root, location, writes);

  if (state && step && (step.actual !== cliVersion || step.expected !== cliVersion ||
      (openStep && (openStep.actual !== openSpecVersion || openStep.expected !== openSpecVersion)))) {
    step.actual = step.expected = cliVersion;
    if (openStep) openStep.actual = openStep.expected = openSpecVersion;
    writes.set(setupStatePath, JSON.stringify(state, null, 2) + '\n');
  }
  if (config && (config.madOpenSpecVersion !== cliVersion || config.openspec.version !== openSpecVersion)) {
    config.openspec.version = openSpecVersion;
    writes.set(configPath, JSON.stringify({...config, madOpenSpecVersion: cliVersion}, null, 2) + '\n');
  }
  return {previousVersion: config?.madOpenSpecVersion ?? installed ?? null, writes};
}

export async function updateProject(root: string, dryRun: boolean) {
  root = await realpath(root);
  const plan = await planUpdate(root);
  const report = (result: typeof plan) => ({
    schemaVersion: 1, dryRun, previousVersion: result.previousVersion, cliVersion,
    files: [...result.writes.keys()], issues: []
  });
  if (dryRun || plan.writes.size === 0) return report(plan);
  return withProjectLock(root, async () => {
    const checked = await planUpdate(root);
    for (const [file, text] of checked.writes) await atomicWrite(root, file, text);
    return report(checked);
  });
}
