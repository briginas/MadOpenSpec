import path from 'node:path';
import {realpath} from 'node:fs/promises';
import {guardUpgrade} from './upgrade-guard.ts';
import type {OpenSpec} from './types.ts';
import {hasMethod, methodManifest, selectInitiative, version7} from './bmad7-install.ts';
import {openSpecVersion, checkSetupVersion} from './version.ts';
import {loadConfig} from './project.ts';
import {asError, problem} from './errors.ts';
import {snapshotReader} from './snapshot.ts';
import {makeOpenSpec} from './openspec.ts';
import {collectStatus} from './status.ts';
import {emptyStatus, summarizeStatus} from './status-summary.ts';

export async function collectProjectStatus(root: string, {openspec}: {openspec?: OpenSpec} = {}) {
  root = await realpath(root);
  const report = emptyStatus();
  try {
    await guardUpgrade(root);
    const config = await loadConfig(root);
    return await collectStatus({root, config}, openspec ?? makeOpenSpec({cwd: path.resolve(root, config.openspec.root)}));
  } catch (caught) {
    if (asError(caught).code !== 'PROJECT_NOT_INITIALIZED') {
      report.inputs.connection.state = 'invalid';
      report.issues.push(problem(caught));
      return summarizeStatus(report, [], null);
    }
  }

  report.inputs.connection.state = 'missing';
  try {
    await checkSetupVersion(root);
    if (await hasMethod(root)) {
      const {initiative} = await selectInitiative(root);
      return await collectStatus({root, config: {
        schemaVersion: 3, bmad: {version: version7, manifest: methodManifest, initiative},
        openspec: {root: '.', version: openSpecVersion, schema: 'spec-driven'}
      }}, openspec ?? makeOpenSpec({cwd: root}), true);
    }
  } catch (caught) {
    const error = asError(caught);
    if (error.code === 'BACKLOG_NOT_FOUND') {
      report.inputs.initiative = {state: 'missing', path: null};
    } else {
      const candidates = error.details?.candidates as string[] | undefined;
      report.inputs.initiative = {state: candidates ? 'ambiguous' : 'invalid', path: null, candidates};
      report.issues.push(problem(error));
    }
  }
  // With no ticket snapshot, still detect a registry left behind by a lost connection.
  const reader = snapshotReader({root});
  try {
    if (await reader.read('.mad-openspec/registry.json', true)) {
      report.issues.push({code: 'PROJECT_NOT_INITIALIZED', message: 'Восстановите подключение для существующего реестра связей.'});
    }
    report.issues.push(...await reader.verify());
  } catch (caught) {report.issues.push(problem(caught));}
  return summarizeStatus(report, [], null);
}
