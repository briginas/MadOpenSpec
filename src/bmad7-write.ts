import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {isScalar, parseDocument} from 'yaml';
import {realpath, lstat, writeFile, readFile, rename, rm, link} from 'node:fs/promises';
import {ticketSnapshot} from './bmad7-snapshot.ts';
import {asError, CliError} from './errors.ts';
import {assertWritablePath} from './paths.ts';
import {canonicalHash, readRegistry} from './state.ts';
import type {Project, Registry, StoryLink} from './types.ts';
import {readTicketTree, type TicketTree} from './bmad7.ts';

export function checkTicketIdentity(tree: TicketTree, id: string, link: StoryLink) {
  const ticket = tree.stories.get(id)?.ticket;
  if (link.original && (!tree.legacyStoryIds.has(id) || tree.legacyKeys.get(id) !== link.original.statusKey ||
      [...tree.legacyKeys.values()].filter(key=>key === link.original!.statusKey).length !== 1))
    throw new CliError('CHANGE_CONFLICT','Ключ v6_key изменён или неоднозначен: '+id,{storyId:id});
  if (!ticket || link.source !== ticket.index || link.statusKey !== tree.statuses.story(id).key || link.storyFile !== ticket.leaf)
    throw new CliError('CHANGE_CONFLICT', 'Связь не принадлежит выбранному тикету ' + id, {storyId: id});
  if (Boolean(link.archivePath) !== ['closed','archived'].includes(link.phase))
    throw new CliError('CHANGE_CONFLICT', 'Путь архива не соответствует фазе связи ' + id);
}

// Called under the project lock. Registry writes advance independently of the ticket snapshot.
export async function ticketForWrite(project: Project, id: string, registry: Registry) {
  const {root, config} = project;
  const initiative = config.bmad.initiative;
  if (!initiative) throw new CliError('INVALID_CONFIG', 'Не выбрана инициатива');
  const snapshot = await ticketSnapshot(root, initiative, {trackRegistry: false});
  // A graph error can block implementation without changing the owner or plan destination.
  const tree = await readTicketTree(root, initiative, snapshot, {inspectGraph: true});
  const ticket = tree.stories.get(id)?.ticket;
  const target = tree.planTargets.get(id);
  const issue = tree.issues[0];
  if (issue) throw new CliError(issue.code, issue.message, issue);
  if (!ticket || !target) {
    const reason = tree.declarations.find(d=>d.storyId === id)?.issues[0];
    throw new CliError('INVALID_TICKET_SOURCE', reason?.message ?? 'Не найден тикет ' + id, {storyId:id});
  }
  if (registry.stories[id]) checkTicketIdentity(tree, id, registry.stories[id]);
  const verifyRegistry = async () => {
    if (canonicalHash(await readRegistry(root)) !== canonicalHash(registry))
      throw new CliError('SOURCE_CHANGED', 'Во время операции изменился реестр');
  };
  const verify = async () => {
    const [changed] = await snapshot.verify();
    if (changed) throw new CliError(changed.code, changed.message, changed);
    await verifyRegistry();
  };
  await verify();
  const file = await assertWritablePath(root, target);
  if (await realpath(path.dirname(file)) !== path.dirname(file) || (!ticket.plan && !file.endsWith('-plan.md')) || file === path.resolve(root, ticket.leaf ?? ''))
    throw new CliError('UNSAFE_PATH', 'Недопустимый путь плана', {path:target});
  const info = await lstat(file).catch(error => {
    if (asError(error).code !== 'ENOENT') throw error;
    return null;
  });
  if (ticket.plan ? !info?.isFile() || info.nlink !== 1 : info !== null)
    throw new CliError('CHANGE_CONFLICT', 'Нельзя подтвердить файл плана', {path:target});
  return {ticket, file, before:snapshot.files.get(target), record:tree.statuses.story(id), info, verify, verifyRegistry};
}

type SelectedTicket = Awaited<ReturnType<typeof ticketForWrite>>;

function completedPlan({before, ticket, record, file}: SelectedTicket) {
  if (record.status === 'dropped') throw new CliError('CHANGE_CONFLICT', 'Тикет снят с работы');
  if (record.status === 'done') return null;
  if (!before) return Buffer.from(`---\nticket: ${ticket.entryId}\nstatus: done\n---\n`);

  // Replace the YAML value range only. Serializing the document would rewrite user formatting.
  const text = before.toString('utf8');
  const match = /^(\uFEFF?---[ \t]*\r?\n)([\s\S]*?)^---[ \t]*\r?$/m.exec(text);
  const invalid = () => new CliError('INVALID_TICKET_SOURCE', 'Нельзя безопасно изменить статус плана', {path:file});
  if (!match || match.index !== 0 || !Buffer.from(text).equals(before)) throw invalid();
  const doc = parseDocument(match[2]);
  const status = doc.get('status', true);
  if (doc.errors.length || !isScalar(status) || !status.range || status.anchor || status.tag || status.value !== record.status)
    throw invalid();
  const offset = match[1].length;
  const [start,end] = status.range;
  const raw = match[2].slice(start,end);
  const quote = raw.startsWith('"') || raw.startsWith("'") ? raw[0] : '';
  if (raw !== quote + record.status + quote) throw invalid();
  return Buffer.from(text.slice(0,offset+start) + quote + 'done' + quote + text.slice(offset+end));
}

export function prepareTicketCompletion(project: Project, id: string, registry: Registry, selected: SelectedTicket) {
  const {before, file, info} = selected;
  const contents = completedPlan(selected);
  return async () => {
    await selected.verify();
    if (!contents) return;
    const temp = await assertWritablePath(project.root, path.join(path.dirname(file), '.mad-openspec-' + randomUUID()));
    try {
      await writeFile(temp, contents, {flag:'wx', mode:info?.mode});
      await assertWritablePath(project.root,file);
      if (await realpath(path.dirname(file)) !== path.dirname(file))
        throw new CliError('UNSAFE_PATH', 'Изменился каталог плана', {path:file});
      if (before && info) {
        const current = await lstat(file);
        if (!current.isFile() || current.nlink !== 1 || current.ino !== info.ino || !(await readFile(file)).equals(before))
          throw new CliError('SOURCE_CHANGED', 'План изменён перед записью', {path:file});
        await rename(temp,file);
      } else {
        // Publish the complete file exclusively, even if an editor just created the destination.
        await link(temp,file);
      }
    } finally {await rm(temp,{force:true});}
    const updated = await ticketForWrite(project,id,registry);
    if (updated.file !== file || updated.record.status !== 'done' || !updated.before?.equals(contents))
      throw new CliError('INCONSISTENT_COMPLETION', 'BMAD не подтвердил завершение тикета ' + id);
  };
}
