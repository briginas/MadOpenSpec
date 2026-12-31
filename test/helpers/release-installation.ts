import assert from 'node:assert/strict';
import {readFileSync, unlinkSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {sha256Bytes} from '../../scripts/release-evidence.ts';
import {installedChecks, type publicationFixture} from './release-publication.ts';

export async function checkInstallationRecovery(f: Awaited<ReturnType<typeof publicationFixture>>) {
  const file = join(f.attempt.directory, 'release-installed/record.json');
  const published = join(f.attempt.directory, 'release-published/record.json');
  const original = readFileSync(published);
  const release = {id: 30, asset: 31, reportSha256: sha256Bytes(f.report)};
  const writes = () => [f.pushCalls().length, f.dispatchCalls.length, f.npmWrites.length, f.releases.writes.length];
  const before = writes();
  const pending = async (reason: RegExp) => {
    const result = await f.call();
    assert.equal(result.next, 'verify-install');
    assert.match(result.nextAction, reason);
    assert.deepEqual(result.release, release);
    assert.deepEqual(readFileSync(published), original);
    assert.deepEqual(writes(), before);
  };
  const verify = (mode = 'success') => f.call('verify-install', [], {MAD_INSTALL_MODE: mode});
  await assert.rejects(verify('fail'), /Simulated installation failure/);
  await pending(/Missing installation record/);
  await assert.rejects(verify('partial'), /Missing installation checks: migrated-with-receipt/);
  await pending(/Missing installation record/);
  assert.equal((await verify()).next, 'complete');
  const saved = readFileSync(file, 'utf8');
  const record = JSON.parse(saved);
  assert.deepEqual(record.checks.checks, installedChecks);

  for (const [checks, reason] of [
    [undefined, /Missing or malformed/], [null, /Missing or malformed/], ['passed', /malformed/],
    [[null], /Malformed/], [[], /Missing installation checks/], [[installedChecks[0]], /installed CLI/],
    [[installedChecks[1], ...installedChecks.slice(1)], /Duplicate/],
    [['unknown', ...installedChecks.slice(1)], /Unknown/],
    [[...installedChecks, 'extra'], /Unknown/], [[...installedChecks, installedChecks[0]], /Duplicate/],
  ] as const) {
    writeFileSync(file, JSON.stringify({...record, checks: {...record.checks, checks}}));
    await pending(reason);
  }
  for (const missing of installedChecks) {
    const checks = installedChecks.filter(label => label !== missing);
    writeFileSync(file, JSON.stringify({...record, checks: {...record.checks, checks}}));
    await pending(new RegExp(missing));
  }
  for (const [conflict, reason] of [
    [{...record, publication: 'b'.repeat(64)}, /publication digest/],
    [{...record, checks: {...record.checks, version: '0.6.0'}}, /CLI version/],
    [{...record, checks: {...record.checks, readerSha256: 'b'.repeat(64)}}, /reader SHA-256/],
    [{...record, checks: null}, /installation results/],
  ] as const) {
    const data = JSON.stringify(conflict);
    writeFileSync(file, data);
    await pending(reason);
    await pending(reason);
    assert.equal(readFileSync(file, 'utf8'), data);
  }

  writeFileSync(file, saved);
  f.releases.downloads.set(31, Buffer.from('different report'));
  await assert.rejects(f.call(), /Attached qualification report differs/);
  await assert.rejects(verify(), /Attached qualification report differs/);
  f.releases.downloads.set(31, f.report);
  f.setRegistry(true, Buffer.from('different bytes'));
  await assert.rejects(f.call(), /Downloaded registry archive differs/);
  await assert.rejects(verify(), /Downloaded registry archive differs/);
  f.setRegistry(true);
  assert.equal(readFileSync(file, 'utf8'), saved);
  assert.deepEqual(f.installCalls(), ['fail', 'partial', 'success']);

  // A complete record in the original format needs no migration or installation.
  for (let i = 0; i < 2; i++) assert.equal((await f.call()).next, 'complete');
  unlinkSync(file);
  await pending(/Missing installation record/);
  for (const data of ['null', '[]', '', '{"checks":']) {
    writeFileSync(file, data);
    await pending(/Malformed installation record/);
  }
  await assert.rejects(verify('interrupt'), {code: 77});
  await pending(/Malformed installation record JSON/);
  assert.equal(readFileSync(file, 'utf8'), '{"checks":');
  const recovered = await verify();
  assert.equal(recovered.next, 'complete');
  assert.equal(readFileSync(join(recovered.preserved, 'record.json'), 'utf8'), '{"checks":');
  for (const result of [await f.call(), await f.call(), await verify()]) {
    assert.equal(result.next, 'complete');
    assert.deepEqual(result.installed, record.checks);
    assert.deepEqual(result.release, release);
  }
  assert.deepEqual(f.installCalls(), ['fail', 'partial', 'success', 'interrupt', 'success']);
  assert.deepEqual(readFileSync(published), original);
  assert.deepEqual(writes(), before);
}
