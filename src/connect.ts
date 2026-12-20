import {realpath} from 'node:fs/promises';
import {guardUpgrade} from './upgrade-guard.ts';
import {asError} from './errors.ts';
import {loadConfig} from './project.ts';
import {connectTickets} from './bmad7-connect.ts';
import {checkSetupVersion} from './version.ts';
import type {OpenSpec, ProjectPaths} from './types.ts';

export async function connectProject(root: string, options: ProjectPaths = {}, {openspec}: {openspec?: OpenSpec} = {}) {
  root = await realpath(root);
  await guardUpgrade(root);
  await checkSetupVersion(root);
  let saved;
  try {saved = await loadConfig(root);}
  catch (error) {if (asError(error).code !== 'PROJECT_NOT_INITIALIZED') throw error;}
  return connectTickets(root, options, saved, openspec);
}
