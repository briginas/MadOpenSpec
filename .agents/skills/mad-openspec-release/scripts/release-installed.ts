import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, readlinkSync, realpathSync, rmSync, writeFileSync} from 'node:fs';
import {release, tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {verifyArchive} from '../../../../scripts/release-candidate.ts';
import {config, copyPlanningInstallation, frozen, index, nativeTickets, receipt} from '../../../../test/helpers/upgrade.ts';
import type {Report} from '../../../../scripts/inspection/report.ts';
import type {SavedAttempt} from './release-qualification-evidence.ts';
import {sha256} from './release-preparation-edits.ts';
import {isolatedEnvironment, runner} from './release-qualification-source.ts';

const sourceRoot = realpathSync(new URL('../../../../', import.meta.url));
const old = '0.6.0';
const planningRule = '.mad-openspec/bmad-planning.md';
const oldSkills: Record<string, string> = JSON.parse(readFileSync(join(sourceRoot, 'test/fixtures/skills-0.6.0.json'), 'utf8'));

function put(root: string, file: string, text: string) {
  const target = join(root, file);
  mkdirSync(dirname(target), {recursive: true});
  writeFileSync(target, text);
}

function snapshot(root: string) {
  const entries = ['', ...readdirSync(root, {recursive: true, encoding: 'utf8'})].sort();
  return new Map(entries.map(name => {
    const file = join(root, name);
    const stat = lstatSync(file, {bigint: true});
    return [name, {inode: stat.ino, mode: stat.mode, mtime: stat.mtimeNs, directory: stat.isDirectory(),
      data: stat.isFile() ? sha256(readFileSync(file)) : stat.isSymbolicLink() ? readlinkSync(file) : null}];
  }));
}

export async function verifyInstallation(attempt: Pick<SavedAttempt, 'provenance'>, bytes: Buffer) {
  const {provenance} = attempt;
  const {version, reader, integrity} = provenance;
  assert.ok(process.platform === 'darwin' && process.arch === reader.arch && release() === reader.kernel &&
    process.version === reader.node, 'Use the approved Mac reader configuration for installation verification.');
  verifyArchive(bytes, integrity);
  assert.equal(sha256(bytes), provenance.sha256, 'Downloaded archive SHA-256 differs.');
  const work = mkdtempSync(join(realpathSync(tmpdir()), 'mad-openspec-published-'));
  const env = isolatedEnvironment(work);
  const logs = join(work, 'logs');
  mkdirSync(logs);
  const check = runner(sourceRoot, logs, env);
  try {
    const consumer = join(work, 'consumer');
    mkdirSync(consumer);
    const archive = join(work, 'published.tgz');
    writeFileSync(archive, bytes, {flag: 'wx', mode: 0o400});
    verifyArchive(readFileSync(archive), integrity);
    check.check('install', 'npm', ['install', '--prefix', consumer, '--ignore-scripts', '--no-audit', '--no-fund', archive]);
    const pkg = join(consumer, 'node_modules/mad-openspec');
    const entry = join(pkg, 'dist/bin/mad-openspec.js');
    const node = realpathSync(process.execPath);
    assert.equal(execFileSync(node, [entry, '--version'], {cwd: consumer, env, encoding: 'utf8'}).trim(), version);
    check.check('installed-package', node, [join(sourceRoot, 'scripts/check-package.ts'), consumer, reader.sha256]);
    const inspection = join(pkg, 'dist/scripts/inspection');
    const readerPath = join(inspection, 'reader');
    const signature = spawnSync('/usr/bin/codesign', ['-dv', readerPath], {env, cwd: consumer, encoding: 'utf8'});
    assert.equal(signature.status, 0, signature.stderr);
    assert.match(signature.stderr, /^Signature=adhoc$/m);
    const {launch}: typeof import('../../../../scripts/inspection/launch.ts') =
      await import(pathToFileURL(join(inspection, 'launch.js')).href);

    const checks: string[] = ['npm archive integrity and SHA-256', 'installed CLI, BMAD profiles and signed reader'];
    for (const migrated of [false, true]) {
      for (const setup of [false, true]) {
        const name = (migrated ? 'migrated' : 'native') + (setup ? '-with-receipt' : '-without-receipt');
        const root = join(work, name);
        mkdirSync(root);
        await copyPlanningInstallation(root);
        for (const role of ['pm', 'po']) {
          put(root, '_bmad/custom/bmad-agent-' + role + '.toml',
            '[agent]\npersistent_facts = ["file:{project-root}/' + planningRule + '", "Keep this team setting."]\n');
        }
        const run = (args: string[], expected = 0, readOnly = true) => {
          const prior = snapshot(root);
          const result = spawnSync(node, [entry, ...args, '--json'], {cwd: root, env, encoding: 'utf8',
            timeout: 120_000, maxBuffer: 8 * 1024 * 1024});
          if (readOnly) assert.deepStrictEqual(snapshot(root), prior, args.join(' '));
          assert.equal(result.status, expected, result.error?.message ?? result.stdout + '\n' + result.stderr);
          return JSON.parse(result.stdout);
        };
        const target = ['change', 'check', '--story', '1.2'];
        if (migrated) {
          for (const [file, text] of Object.entries(frozen)) {
            if (file !== receipt) put(root, file, file === config ? text.replaceAll('0.5.1', old) : text);
          }
        } else {
          await nativeTickets(root, true);
          const settings = JSON.parse(frozen[config]);
          delete settings.migration;
          put(root, 'openspec/config.yaml', frozen['openspec/config.yaml']);
          put(root, config, JSON.stringify({...settings, madOpenSpecVersion: version}));
          const input = JSON.parse(readFileSync(join(sourceRoot, 'test/fixtures/change-input.json'), 'utf8'));
          input.story.source = index;
          input.references = [];
          put(root, 'input.json', JSON.stringify(input));
          execFileSync(node, [entry, 'change', 'create', '--story', '1.2', '--input', 'input.json'],
            {cwd: root, env, timeout: 120_000});
          put(root, config, JSON.stringify({...settings, madOpenSpecVersion: old}));
        }
        if (setup) put(root, receipt, frozen[receipt].replaceAll('0.5.1', old));
        for (const [file, text] of Object.entries(oldSkills)) put(root, '.agents/' + file, text);

        const inspect = async (exit: number) => {
          const before = snapshot(root);
          const child = launch({node, entry, cwd: consumer}, root);
          let out = '', err = '';
          child.stdout.on('data', chunk => {out += chunk;});
          child.stderr.on('data', chunk => {err += chunk;});
          assert.deepStrictEqual(await once(child, 'close'), [exit, null], err || out);
          assert.equal(err, '');
          assert.deepStrictEqual(snapshot(root), before, 'Inspection wrote to the project.');
          return JSON.parse(out) as Report;
        };
        const refused = await inspect(1);
        assert.equal(refused.availability, 'unavailable');
        assert.equal(refused.issues[0]?.code, 'VERSION_MISMATCH');
        assert.deepStrictEqual(refused.stories, []);

        const edited = '.agents/' + Object.keys(oldSkills)[0];
        put(root, edited, readFileSync(join(root, edited), 'utf8') + '\nLocal changes\n');
        for (const args of [['update', '--dry-run'], ['update']]) {
          const blocked = run(args, 1);
          assert.ok(blocked.issues.some((issue: {code: string; path?: string}) =>
            issue.code === 'UPDATE_CONFLICT' && issue.path?.endsWith(edited)), JSON.stringify(blocked));
        }
        put(root, edited, oldSkills[edited.slice('.agents/'.length)]);

        const prior = snapshot(root);
        const settingsBefore = JSON.parse(readFileSync(join(root, config), 'utf8'));
        const receiptBefore = setup ? JSON.parse(readFileSync(join(root, receipt), 'utf8')) : undefined;
        const preview = run(['update', '--dry-run']);
        assert.deepStrictEqual([...preview.files].sort(), [config, planningRule, ...(setup ? [receipt] : []),
          ...Object.keys(oldSkills).map(file => '.agents/' + file)].sort());
        const updated = run(['update'], 0, false);
        assert.deepStrictEqual(updated.files, preview.files);
        const untouched = (files: ReturnType<typeof snapshot>) =>
          [...files].filter(([name, value]) => !value.directory && !preview.files.includes(name));
        assert.deepStrictEqual(untouched(snapshot(root)), untouched(prior));
        assert.deepStrictEqual(JSON.parse(readFileSync(join(root, config), 'utf8')),
          {...settingsBefore, madOpenSpecVersion: version});
        if (setup) assert.deepStrictEqual(JSON.parse(readFileSync(join(root, receipt), 'utf8')),
          JSON.parse(JSON.stringify(receiptBefore).replaceAll(old, version)));
        const language = setup ? 'Address "Alex" in "Russian". Write BMAD documents and tickets in "English".' :
          'Address "Developer" in "English". Write BMAD documents and tickets in "English".';
        assert.ok(readFileSync(join(root, planningRule), 'utf8').trimEnd().endsWith(language));
        for (const file of Object.keys(oldSkills)) {
          assert.deepStrictEqual(readFileSync(join(root, '.agents', file)), readFileSync(join(pkg, file)));
        }
        assert.deepStrictEqual(run(['update']).files, []);
        assert.deepStrictEqual(run(['update', '--dry-run']).files, []);

        const status = run(['status']);
        const targeted = run(target, migrated ? 0 : 1);
        const report = await inspect(0);
        assert.equal(report.availability, 'complete');
        assert.equal(report.stories.length, status.stories.length);
        for (const [i, row] of report.stories.entries()) {
          const trusted = status.stories[i];
          for (const field of ['storyId', 'title', 'ticket', 'bmadStatus', 'workflowState', 'phase',
            'archivePath', 'changeId', 'tasks', 'dependencyState', 'dependsOn', 'epicGates', 'blockedBy'] as const) {
            assert.deepStrictEqual(row[field], trusted[field], name + ' ' + field);
          }
          assert.equal(row.closure, trusted.workflowState === 'done' ? 'closed' : 'open');
        }
        const dependent = report.stories.find(row => row.storyId === '1.2');
        assert.ok(dependent);
        for (const field of ['dependencyState', 'dependsOn', 'epicGates', 'blockedBy'] as const)
          assert.deepStrictEqual(dependent[field], targeted[field], name + ' ' + field);
        checks.push(name + ': edited skills refused, preview, update, repeat and inspection parity');
      }
    }
    rmSync(work, {recursive: true, force: true});
    return {version, readerSha256: reader.sha256, checks};
  } catch (error) {
    throw Error('Installed verification failed. Disposable evidence: ' + work + '. ' + (error as Error).message,
      {cause: error});
  }
}
