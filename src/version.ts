import {readFile} from 'node:fs/promises';
import {asError, CliError} from './errors.ts';
import {assertWritablePath} from './paths.ts';
import type {SetupSettings, SetupStep} from './types.ts';

export const cliVersion: string = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8')).version;
export const setupStatePath = '.mad-openspec/setup-state.json';

export const openSpecVersion = '2.1.1';
export const legacyOpenSpecVersion = '1.16.0';

interface SetupState {
  schemaVersion: number;
  settings: SetupSettings;
  steps: SetupStep[];
}

export async function readSetupState(root: string): Promise<SetupState | undefined> {
  const file = await assertWritablePath(root, setupStatePath);
  let text;
  try {text = await readFile(file, 'utf8');}
  catch (error) {if (asError(error).code === 'ENOENT') return; throw error;}
  try {
    const state = JSON.parse(text);
    if (state?.schemaVersion !== 1 || !state.settings || typeof state.settings !== 'object' ||
      Array.isArray(state.settings) || !Array.isArray(state.steps) ||
      state.steps.some((step: SetupStep) => !step || typeof step.id !== 'string') ||
      new Set(state.steps.map((step: SetupStep) => step.id)).size !== state.steps.length) throw new Error();
    return state;
  } catch {throw new CliError('SETUP_CONFLICT', 'Corrupt setup-state.json', {path: file});}
}

export function installedSkills(state?: SetupState) {
  return state?.steps.find(step => step.id === 'mad-openspec-skills');
}

export function checkVersion(projectVersion: string | null) {
  if (projectVersion === cliVersion) return;
  const nextStep = !projectVersion ? 'Restore the project version from a backup.' : !canUpdate(projectVersion)
    ? `Run CLI version ${projectVersion}.` : 'Run mad-openspec update.';
  throw new CliError('VERSION_MISMATCH',
    `MadOpenSpec: project version ${projectVersion ?? 'unrecorded'}, CLI version ${cliVersion}. ${nextStep}`,
    {projectVersion, cliVersion, nextStep});
}

// Add a source release here when its project files have an upgrade path.
export const workflowUpgradeSources: readonly string[] = ['0.5.0', '0.5.1', '0.6.0', '0.7.0', '0.7.1', '0.8.0', '0.8.1', '0.9.0', '1.0.0'];

export function canUpdate(version: string) {
  return version === cliVersion || workflowUpgradeSources.includes(version);
}

export async function checkSetupVersion(root: string) {
  const step = installedSkills(await readSetupState(root));
  if (step) checkVersion(step.actual ?? step.expected);
}
