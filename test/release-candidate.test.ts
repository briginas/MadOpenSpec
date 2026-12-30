import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {archiveIntegrity, candidate, verifyArchive, verifyRegistryIntegrity} from '../scripts/release-candidate.ts';
import {cliVersion} from '../src/version.ts';

test('a source tag admits only the archive and qualification approved for that revision', t => {
  const cwd = mkdtempSync(join(tmpdir(), 'mad-release-gate-'));
  t.after(() => rmSync(cwd, {force: true, recursive: true}));
  const git = (...args: string[]) => execFileSync(
    'git', ['-c', 'user.name=Release Test', '-c', 'user.email=release@example.test', '-c', 'commit.gpgSign=false', ...args],
    {cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']},
  ).trim();
  const put = (name: string, value: string | Buffer) => writeFileSync(join(cwd, name), value);
  const json = (name: string, value: object) => put(name, JSON.stringify(value));
  const commit = (name: string) => {
    git('add', '.');
    git('commit', '-qm', name);
    return git('rev-parse', 'HEAD');
  };
  const hash = (content: string | Buffer) => createHash('sha256').update(content).digest('hex');
  const bytes = Buffer.from('archive fixture');
  const integrity = archiveIntegrity(bytes);
  const version = cliVersion;
  const tag = 'v' + version;
  const branch = 'refs/remotes/origin/release-candidates/' + tag;
  const filename = 'mad-openspec-' + version + '.tgz';
  const qualification = 'Fixture results from Mac and Ubuntu.';
  git('init', '-q');
  put('package-lock.json', '{}');
  mkdirSync(join(cwd, 'scripts', 'inspection'), {recursive: true});
  put('scripts/inspection/reader.c', 'reader fixture');
  const source = commit('source');
  const readerSha256 = 'a'.repeat(64);
  const provenance = {
    version, source, integrity,
    builtAt: '2020-01-01T00:00:00Z',
    sha256: hash(bytes),
    lockfile: hash('{}'),
    reader: {sha256: readerSha256, source: hash('reader fixture'), mode: '0755', signing: 'ad hoc'},
  };
  const approval = {
    version, source, integrity, readerSha256,
    projectPin: version,
    maintainer: 'Release Test',
    approvedAt: '2020-01-02T00:00:00Z',
    qualificationSha256: hash(qualification),
    consumerReviewed: true,
    macQualified: true,
    ubuntuRefusalVerified: true,
  };
  json('provenance.json', provenance);
  put('qualification.md', qualification);
  put(filename, bytes);
  const noApproval = commit('missing approval');
  json('approval.json', approval);
  const approved = commit('approval');
  put(filename, 'different archive');
  const substituted = commit('substituted archive');
  put(filename, bytes);
  json('approval.json', {...approval, source: noApproval});
  const wrongSource = commit('wrong source');
  json('approval.json', {...approval, macQualified: false});
  const failedChecks = commit('failed checks');
  json('approval.json', {...approval, projectPin: '0.8.0'});
  const wrongPin = commit('wrong project pin');
  const tagWith = (artifact: string) => git(
    'tag', '--force', '--annotate', '--no-sign', '-m',
    `Candidate-Commit: ${artifact}\nArchive-Integrity: ${integrity}`, tag, source,
  );
  git('checkout', '--quiet', '--detach', source);
  git('tag', tag, source);
  assert.throws(() => candidate(cwd, version, tag));
  tagWith(approved);
  git('update-ref', branch, approved);
  assert.deepEqual(candidate(cwd, version, tag).bytes, bytes);
  assert.throws(() => candidate(cwd, version, 'v0.7.1'), /Tag differs/);
  git('update-ref', branch, substituted);
  assert.throws(() => candidate(cwd, version, tag), /Candidate branch differs/);
  for (const [artifact, error] of [
    [noApproval, /approval\.json/],
    [substituted, /Archive differs/],
    [wrongSource, /Approval source mismatch/],
    [failedChecks, /Missing Mac qualification/],
    [wrongPin, /Expected values to be strictly equal/],
  ] as const) {
    tagWith(artifact);
    git('update-ref', branch, artifact);
    assert.throws(() => candidate(cwd, version, tag), error);
  }
  git('checkout', '--quiet', '--detach', approved);
  assert.throws(() => candidate(cwd, version, tag), /Tag does not identify this source commit/);
  assert.doesNotThrow(() => verifyArchive(bytes, integrity));
  assert.throws(() => verifyArchive(Buffer.from('different archive'), integrity), /Archive differs/);
  assert.doesNotThrow(() => verifyRegistryIntegrity(integrity, integrity));
  assert.throws(() => verifyRegistryIntegrity(archiveIntegrity(Buffer.from('registry fixture')), integrity), /Registry integrity differs/);
});
