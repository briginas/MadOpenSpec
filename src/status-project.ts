import {guardMigration} from './state.ts';
import type {BmadConfig, Epic, OpenSpec, StatusRow, Story} from './types.ts';
import path from 'node:path';
import {realpath} from 'node:fs/promises';
import {hasMethod, methodManifest, selectInitiative, version7} from './bmad7-install.ts';
import {openSpecVersion, checkSetupVersion} from './version.ts';
import {loadConfig} from './project.ts';
import {asError, CliError, problem} from './errors.ts';
import {bmad, type BmadStatuses} from './bmad-adapter.ts';
import {extractDependencyGraph, snapshotReader} from './dependencies.ts';
import {makeOpenSpec} from './openspec.ts';
import {collectStatus} from './status.ts';
import {emptyStatus, summarizeStatus, workflowState} from './status-summary.ts';

export async function collectProjectStatus(root: string, {openspec, resolveConfig = bmad.resolveConfig}: {openspec?: OpenSpec; resolveConfig?: (root: string) => Promise<BmadConfig>} = {}) {
  root = await realpath(root);
  const report = emptyStatus();
  try {
    await guardMigration(root);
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
  const reader = snapshotReader({root});
  let epics: Epic[] = [], stories: Story[] = [], statuses: BmadStatuses | null = null;
  let extracted: ReturnType<typeof extractDependencyGraph> | null = null;
  try {
    await checkSetupVersion(root);
    if (await hasMethod(root)) {
      try {
        const {initiative} = await selectInitiative(root);
        return await collectStatus({root, config: {
          schemaVersion: 3, bmad: {version: version7, manifest: methodManifest, initiative},
          openspec: {root:'.', version:openSpecVersion, schema:'spec-driven'}
        }}, openspec ?? makeOpenSpec({cwd:root}), true);
      } catch (error) {
        const issue = problem(error);
        const candidates = asError(error).details?.candidates as string[] | undefined;
        report.inputs.initiative = {state:candidates ? 'ambiguous' : 'invalid', path:null, candidates};
        report.issues.push(issue);
        return summarizeStatus(report, [], null);
      }
    }
    await reader.read('.mad-openspec/config.json', true);
    const registry = await reader.read('.mad-openspec/registry.json', true);
    if (registry !== null) report.issues.push({code: 'PROJECT_NOT_INITIALIZED', message: 'Реестр связей есть, но конфигурация подключения отсутствует; восстановите её перед продолжением.'});
    let hasConfig = false;
    for (const file of bmad.configFiles) {
      if (await reader.read(file, true) !== null) hasConfig = true;
    }
    if (hasConfig) {
      const config = await resolveConfig(root);
      for (const [role, input, flag] of [['epics', 'backlog', '--epics'], ['sprintStatus', 'sprintStatus', '--sprint-status']] as const) {
        try {
          const source = await bmad.findDocument(root, config, role);
          report.inputs[input] = source;
          if (source.state === 'ambiguous') throw new CliError('BACKLOG_AMBIGUOUS', `Несколько документов ${role}; подключите нужный через connect ${flag}: ${source.candidates!.join(', ')}`, {role, candidates: source.candidates});
          if (source.state !== 'present') continue;
          const raw = (await reader.read(source.path!))!.toString('utf8');
          if (input === 'backlog') {
            extracted = extractDependencyGraph(raw, source.path!, {allowEmpty: true});
            epics = extracted.epics; stories = extracted.backlog;
          } else statuses = bmad.parseStatuses(raw, source.path!);
        } catch (caught) {
          if (report.inputs[input].state !== 'ambiguous') report.inputs[input].state = asError(caught).code === 'ENOENT' ? 'missing' : 'invalid';
          report.issues.push(problem(caught));
        }
      }
    }
  } catch (caught) {report.issues.push(problem(caught));}
  for (const story of stories) {
    const dependency = extracted?.report.stories.find(s => s.storyId === story.id);
    const row: StatusRow = {
      storyId: story.id, epicId: bmad.epicId(story.id), title: story.title, workflowState: 'unknown', bmadStatus: null,
      changeId: null, archivePath: null, phase: null, tasks: null,
      dependencyState: dependency?.extractionState === 'invalid' ? 'invalid' : 'unknown', dependsOn: dependency?.dependsOn ?? null, blockedBy: [], issues: []
    };
    if (statuses) {
      try {
        row.bmadStatus = statuses.story(story.id).status;
        if (bmad.statusKind(row.bmadStatus) === 'unknown') throw new CliError('UNKNOWN_BMAD_STATUS', `Неизвестный BMAD-статус: ${row.bmadStatus}`);
      } catch (caught) {row.issues.push(problem(caught));}
    }
    row.workflowState = workflowState(row, !report.issues.some(i => i.code === 'PROJECT_NOT_INITIALIZED'));
    row.issues.push(...dependency?.issues ?? []);
    report.stories.push(row);
  }
  const changed = await reader.verify();
  report.issues.push(...changed);
  if (changed.length) {
    for (const row of report.stories) {row.workflowState = 'unknown'; row.dependencyState = 'unknown';}
    for (const source of Object.values(report.inputs)) if (changed.some(i => i.path === source.path)) source.state = 'unknown';
  }
  return summarizeStatus(report, epics, statuses);
}
