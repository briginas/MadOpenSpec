import {matchTickets,verifyCandidate} from './migration-target.ts';
import path from 'node:path';
import {mkdir, realpath, rm} from 'node:fs/promises';
import {CliError} from './errors.ts';
import {atomicWrite, canonicalHash, journalFile, withProjectLock} from './state.ts';
import {planPublication,publish,validateFiles,verifyPublished,verifyTarget,type Publication} from './migration-publication.ts';
import {configFile, contents, conflict, inventory, managed, serialize, verifyChanges, verifySources, type Baseline} from './migration-source.ts';
import {assertWritablePath,loadConfig} from './project.ts';
import {checkVersion, cliVersion} from './version.ts';
import type {OpenSpec} from './types.ts';
import type {MigrationReport} from './migration-report.ts';

interface Journal {
  version: 1;
  cli: string;
  baseline: Baseline;
  publication?: Publication;
}

async function readJournal(root: string) {
  const text = await contents(root,journalFile);
  if (text === null) return;
  let record: Journal;
  try {
    const {data,hash} = JSON.parse(text);
    if (data.version !== 1 || canonicalHash(data) !== hash || !Array.isArray(data.baseline.stories) ||
        !data.baseline.stories.length || !managed.every(file=>Object.hasOwn(data.baseline.original,file)))
      throw new Error();
    record = data;
  } catch {
    throw new CliError('INVALID_MIGRATION','Повреждён журнал миграции. Сохраните файлы и проверьте резервную копию.',{path:journalFile});
  }
  checkVersion(record.cli);
  return record;
}

async function saveJournal(root:string, data:Journal) {
  const dir = await assertWritablePath(root,path.dirname(journalFile));
  if (await realpath(path.dirname(dir)) !== path.dirname(dir)) conflict(dir);
  await mkdir(dir,{recursive:true});
  if (await realpath(dir) !== dir) conflict(dir);
  const ignore = path.join(path.dirname(journalFile),'.gitignore');
  if (await contents(root,ignore) === null) await atomicWrite(root,ignore,'*\n');
  if (await realpath(dir) !== dir || await contents(root,ignore) !== '*\n') conflict(dir);
  await atomicWrite(root,journalFile,serialize({data,hash:canonicalHash(data)}));
}

export async function migrate(root:string, report:MigrationReport, adapter?:OpenSpec) {
  async function completed() {
    if (report.action !== 'finish' || await contents(root,journalFile) !== null) return false;
    const config = await loadConfig(root);
    if (config.migration && config.migration.initiative === config.bmad.initiative &&
        config.bmad.initiative === path.normalize(report.initiative!).replace(/[/\\]$/,'')) {
      report.nextSteps.push('Миграция уже завершена. Проверьте mad-openspec status.');
      return true;
    }
    return false;
  }
  if (await completed()) return;
  const run = async () => {
    const journal = await readJournal(root);
    if (report.action === 'begin') {
      const baseline = await inventory(root,report,adapter);
      report.files.push(journalFile);
      if (!baseline) return;
      if (journal && canonicalHash(journal.baseline) !== canonicalHash(baseline)) conflict(journalFile);
      if (report.dryRun && !journal) {
        report.nextSteps.push('mad-openspec migrate --begin');
        return;
      }
      if (!journal) {
        if (await contents(root,journalFile) !== null) conflict(journalFile);
        await saveJournal(root,{version:1,cli:cliVersion,baseline});
      }
      report.nextSteps.push('Сохраните резервную копию BMAD 6. Согласуйте план и перенесите документы средствами BMAD 7.2.1 в локальную инициативу.',
        'mad-openspec migrate --finish --initiative <path> --dry-run');
      return;
    }
    if (!journal) throw new CliError('NO_MIGRATION','Нет незавершённой миграции. Проверьте mad-openspec migrate --begin --dry-run.');
    const {baseline,publication} = journal;
    const unchanged = async () => {
      const current = await readJournal(root);
      if (!current || canonicalHash(current) !== canonicalHash(journal)) conflict(journalFile);
    };
    await validateFiles(root,baseline.original,publication?.after);
    if (report.action === 'abort') {
      const project = {root,config:JSON.parse(baseline.original[configFile]!)};
      const verify = async () => {
        await unchanged();
        await verifySources(root,baseline);
        await verifyChanges(project,baseline);
      };
      // The owner restores the BMAD installation, including its customizations.
      report.files.push(...Object.keys(baseline.sources),...managed,journalFile);
      await publish(root,publication?.after ?? baseline.original,baseline.original,verify);
      await verifyPublished(project,baseline,adapter);
      await verify();
      await validateFiles(root,baseline.original);
      report.nextSteps.push('Восстановлено подключение BMAD 6. Проверьте mad-openspec status.');
    } else {
      if (publication) await validateFiles(root,publication.before,publication.after);
      const candidate = await matchTickets(root,baseline,report);
      if (!candidate) return;
      await verifyCandidate(candidate,baseline,report,adapter);
      if (report.issues.length) return;
      const plan = await planPublication(candidate,baseline,publication);
      report.files.push(...Object.keys(plan.after).filter(file=>plan.after[file] !== plan.before[file]),journalFile);
      const verify = async () => {
        await unchanged();
        await verifyTarget(candidate,baseline);
      };
      await verify();
      await validateFiles(root,plan.before,publication?.after);
      if (report.dryRun) {
        report.nextSteps.push('mad-openspec migrate --finish --initiative '+report.initiative);
        return;
      }
      if (!publication) {
        journal.publication = plan;
        await saveJournal(root,journal);
      }
      await publish(root,plan.before,plan.after,verify);
      await verifyPublished(candidate.project,baseline,adapter);
      await verify();
      await validateFiles(root,plan.after);
      report.nextSteps.push('Миграция завершена. Проверьте mad-openspec status и зависимости перед продолжением работы.');
    }
    await rm(await assertWritablePath(root,journalFile));
  };
  return report.dryRun ? run() : withProjectLock(root,run,{migration:true});
}
