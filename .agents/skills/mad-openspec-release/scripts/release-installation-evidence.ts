import assert from 'node:assert/strict';
import {lstatSync, mkdtempSync, readFileSync, realpathSync, renameSync} from 'node:fs';
import {join} from 'node:path';

export const archiveCheck = 'npm archive integrity and SHA-256';
export const packageCheck = 'installed CLI, BMAD profiles and signed reader';
export const projectCheck = (name: string) => name + ': edited skills refused, preview, update, repeat and inspection parity';

const required = [
  archiveCheck, packageCheck,
  projectCheck('native-without-receipt'), projectCheck('native-with-receipt'),
  projectCheck('migrated-without-receipt'), projectCheck('migrated-with-receipt'),
];

export type Installed = {version: string; readerSha256: string; checks: string[]};
type Expected = {publication: string; version: string; readerSha256: string};
type Installation = {publication: string; checks: Installed};

export function validateInstallation(saved: Installation, expected: Expected) {
  assert.ok(saved && typeof saved === 'object' && !Array.isArray(saved), 'Malformed installation record.');
  assert.equal(saved.publication, expected.publication, 'Missing or mismatched installation publication digest.');
  const result = saved.checks;
  assert.ok(result && typeof result === 'object' && !Array.isArray(result), 'Missing or malformed installation results.');
  assert.equal(result.version, expected.version, 'Missing or mismatched installed CLI version.');
  assert.equal(result.readerSha256, expected.readerSha256, 'Missing or mismatched installed reader SHA-256.');
  assert.ok(Array.isArray(result.checks), 'Missing or malformed installation check list.');
  const missing = new Set(required);
  for (const [index, check] of result.checks.entries()) {
    assert.ok(typeof check === 'string', 'Malformed installation check at index ' + index + '.');
    assert.ok(required.includes(check), 'Unknown installation check at index ' + index + '.');
    assert.ok(missing.delete(check), 'Duplicate installation check: ' + check);
  }
  assert.equal(missing.size, 0, 'Missing installation checks: ' + [...missing].join(', '));
  assert.deepStrictEqual(saved, {publication: expected.publication,
    checks: {version: expected.version, readerSha256: expected.readerSha256, checks: result.checks}},
  'Unexpected installation evidence fields.');
  return result;
}

function snapshot(directory: string) {
  const path = join(directory, 'release-installed');
  const folder = lstatSync(path, {throwIfNoEntry: false});
  if (!folder) return;
  assert.ok(folder.isDirectory() && realpathSync(path) === path, 'Unsafe installation evidence directory: ' + path);
  const file = join(path, 'record.json');
  const stat = lstatSync(file, {throwIfNoEntry: false});
  if (!stat) return {path};
  assert.ok(stat.isFile() && stat.nlink === 1 && realpathSync(file) === file, 'Unsafe installation evidence: ' + file);
  return {path, bytes: readFileSync(file)};
}

export function inspectInstallation(directory: string, expected: Expected) {
  const prior = snapshot(directory);
  if (!prior?.bytes) return {prior, issue: 'Missing installation record.'};
  try {
    const saved = JSON.parse(prior.bytes.toString());
    return {installed: validateInstallation(saved, expected)};
  } catch (error) {
    if (error instanceof SyntaxError) return {prior, issue: 'Malformed installation record JSON.'};
    if (error instanceof assert.AssertionError) return {prior, issue: error.message};
    throw error;
  }
}

export function preserveInstallation(directory: string, prior: ReturnType<typeof snapshot>) {
  assert.deepStrictEqual(snapshot(directory), prior, 'Installation evidence changed during verification. Resume again.');
  if (!prior) return;
  const backup = join(mkdtempSync(join(directory, 'installation-backup-')), 'release-installed');
  renameSync(prior.path, backup);
  return backup;
}
