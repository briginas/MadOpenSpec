import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {closeSync, lstatSync, mkdirSync, openSync, readFileSync, realpathSync, writeFileSync} from 'node:fs';
import {arch, hostname, release, version} from 'node:os';
import {basename, dirname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import {blob, git, gitPath, root} from './release-preparation-git.ts';
import {sha256} from './release-preparation-edits.ts';
import {verifyReviewedSource} from './release-preparation.ts';
import type {HandoffRefs} from './release-preparation-versions.ts';

export const hashPattern = /^[a-f0-9]{64}$/;
export const integrityPattern = /^sha512-[A-Za-z0-9+/]{86}==$/;
const publicRegistry = 'https://registry.npmjs.org/';
const pythonVersion = '3.12.13';
const yamlVersion = '6.0.5';
export const json = (value: unknown) => JSON.stringify(value, null, 2) + '\n';
export const sha512 = (bytes: Buffer) => 'sha512-' + createHash('sha512').update(bytes).digest('base64');

export function outside(file: string) {
  const full = resolve(file);
  const target = join(realpathSync(dirname(full)), basename(full));
  const checkoutPaths = [root, realpathSync(gitPath('.')),
    realpathSync(resolve(root, git(['rev-parse', '--git-common-dir']).stdout.trim()))];
  for (const checkout of checkoutPaths) {
    const rel = relative(checkout, target);
    if (!isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep))
      throw Error('Use an attempt directory outside the checkout and its Git metadata.');
  }
  return target;
}

export function evidenceFile(file: string) {
  const stat = lstatSync(file, {throwIfNoEntry: false});
  if (!stat?.isFile() || stat.nlink !== 1 || realpathSync(file) !== file || !stat.size)
    throw Error('Missing or unsafe evidence file: ' + file);
  return readFileSync(file);
}

export const fileHash = (file: string) => sha256(evidenceFile(file));

export function verifyHash(file: string, expected: string) {
  const bytes = evidenceFile(file);
  if (!hashPattern.test(expected) || sha256(bytes) !== expected)
    throw Error('Evidence digest mismatch: ' + file);
  return bytes;
}

export function writeEvidence(file: string, value: unknown) {
  writeFileSync(file, json(value), {flag: 'wx', mode: 0o600});
}

export async function sourceEvidence(review: string, reviewId: string, source: string) {
  return (await releaseSource(review, reviewId, source)).evidence;
}

export async function releaseSource(review: string, reviewId: string, source: string, handoff?: HandoffRefs) {
  const verified = await verifyReviewedSource(review, reviewId, source, handoff);
  const {version, baseline, branch, base} = verified;
  const manifest = JSON.parse(blob(source, 'package.json'));
  const lock = blob(source, 'package-lock.json');
  const lockfile = JSON.parse(lock);
  const reader = blob(source, 'scripts/inspection/reader.c');
  const pin = /^export const inspectionProjectPin = '(\d+\.\d+\.\d+)';$/m.exec(
    blob(source, 'scripts/inspection/selection.ts'),
  )?.[1];
  const baselinePin = /^const baselineVersion = '(\d+\.\d+\.\d+)';$/m.exec(
    blob(source, 'scripts/inspection/qualify.ts'),
  )?.[1];
  if (manifest.name !== 'mad-openspec' || manifest.version !== version || lockfile.version !== version ||
      lockfile.packages?.['']?.version !== version || pin !== version || baselinePin !== baseline.version)
    throw Error('Reviewed package version, lockfile, inspection pin or previous baseline does not match.');

  const origin = git(['remote', 'get-url', 'origin']).stdout.trim();
  const baselineRef = 'refs/tags/' + baseline.tag;
  const candidateBranch = 'refs/heads/release-candidates/v' + version;
  const refs = git(['ls-remote', 'origin', branch, baselineRef, baselineRef + '^{}',
    'refs/tags/v' + version, 'refs/tags/' + version, candidateBranch]).stdout
    .trim().split('\n').filter(Boolean).map(line => line.split('\t'));
  const byRef = new Map(refs.map(([oid, ref]) => [ref, oid]));
  const targetTag = 'refs/tags/v' + version;
  const remoteTag = byRef.get(targetTag) ?? null;
  if (byRef.get(baselineRef) !== baseline.object ||
      (byRef.get(baselineRef + '^{}') ?? byRef.get(baselineRef)) !== baseline.commit ||
      [...byRef.keys()].some(ref => ![branch, baselineRef, baselineRef + '^{}', candidateBranch,
        ...(handoff?.publicationIntegrity ? [targetTag] : [])].includes(ref)) ||
      (remoteTag !== null && (!handoff?.publicationIntegrity || remoteTag !== handoff.tagObject)) ||
      (byRef.has(candidateBranch) && byRef.get(candidateBranch) !== handoff?.candidate))
    throw Error('Origin has inconsistent baseline evidence or a conflicting candidate ref.');

  const registry = new URL(process.env.npm_config_registry || publicRegistry);
  const packument = await fetch(new URL('mad-openspec', registry.href.replace(/\/?$/, '/')), {
    headers: {Accept: 'application/vnd.npm.install-v1+json'}, signal: AbortSignal.timeout(15_000),
  });
  if (!packument.ok) throw Error('Cannot read release inventory (HTTP ' + packument.status + ').');
  const published = await packument.json();
  const previous = published.versions?.[baseline.version];
  const target = published.versions?.[version];
  if (published.name !== 'mad-openspec' ||
      (target && (!handoff?.publicationIntegrity || target.dist?.integrity !== handoff.publicationIntegrity)) ||
      previous?.name !== 'mad-openspec' || previous.version !== baseline.version ||
      !integrityPattern.test(previous.dist?.integrity))
    throw Error('Cannot verify the previous public npm archive or the target is occupied.');

  return {
    origin, registry: registry.href, remoteTag, targetInInventory: Boolean(target),
    candidateRef: byRef.get(candidateBranch) ?? null,
    evidence: {
      source, base, branch, version, inspectionPin: pin, baseline, lockfile: sha256(lock), readerSource: sha256(reader),
      remote: {
        origin: sha256(origin), registry: sha256(registry.href), sourceRef: byRef.get(branch) ?? null,
        baselineIntegrity: previous.dist.integrity as string,
      },
    },
  };
}

export type SourceEvidence = Awaited<ReturnType<typeof sourceEvidence>>;

export function isolatedEnvironment(work: string): NodeJS.ProcessEnv {
  const home = join(work, 'home');
  const tmp = join(work, 'tmp');
  mkdirSync(home, {mode: 0o700});
  mkdirSync(tmp, {mode: 0o700});
  return {
    HOME: home,
    TMPDIR: tmp,
    PATH: [dirname(realpathSync(process.execPath)), process.env.PATH || '/usr/bin:/bin'].join(':'),
    LANG: 'C',
    LC_ALL: 'C',
    CI: 'true',
    npm_config_registry: publicRegistry,
    npm_config_cache: join(work, 'npm-cache'),
    npm_config_userconfig: join(home, 'user.npmrc'),
    npm_config_globalconfig: join(home, 'global.npmrc'),
    UV_CACHE_DIR: join(work, 'uv-cache'),
    UV_PYTHON_INSTALL_DIR: join(work, 'uv-python'),
    GIT_CONFIG_GLOBAL: '/dev/null',
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_TERMINAL_PROMPT: '0',
    OPENSPEC_TELEMETRY: '0',
  };
}

export type Runner = ReturnType<typeof runner>;
export function runner(cwd: string, logDir: string, env: NodeJS.ProcessEnv) {
  const results: Record<string, {log: string; sha256: string}> = {};
  const read = (file: string, args: string[]) => execFileSync(file, args, {
    cwd, env, encoding: 'utf8', timeout: 30_000, maxBuffer: 1024 * 1024,
  }).trim();
  const check = (name: string, file: string, args: string[]) => {
    const log = name + '.log';
    const target = join(logDir, log);
    const fd = openSync(target, 'wx', 0o600);
    try {
      writeFileSync(fd, json({cwd, command: [file, ...args]}));
      const result = spawnSync(file, args, {cwd, env, stdio: ['ignore', fd, fd], timeout: 900_000});
      if (result.error || result.status !== 0)
        throw Error(name + ' failed (' + (result.error?.message ?? result.signal ?? result.status) + '). See ' + target);
    } finally {
      closeSync(fd);
    }
    results[name] = {log, sha256: fileHash(target)};
    return readFileSync(target, 'utf8');
  };
  return {read, check, results};
}

export const sourceChecks = [
  'python-venv', 'python-dependencies', 'npm-ci', 'typecheck', 'build', 'unit', 'openspec', 'smoke', 'whitespace',
] as const;

export function cleanCheckout(work: string, source: string, env: NodeJS.ProcessEnv) {
  const checkout = join(work, 'source');
  const run = (cwd: string, ...args: string[]) => execFileSync('git', ['--no-replace-objects', ...args], {
    cwd, env, encoding: 'utf8', timeout: 120_000,
  }).trim();
  run(work, 'clone', '--quiet', '--no-hardlinks', '--no-checkout', '--', root, checkout);
  run(checkout, '-c', 'advice.detachedHead=false', 'checkout', '--quiet', '--detach', source);
  const clean = () => {
    if (run(checkout, 'rev-parse', 'HEAD') !== source ||
        run(checkout, 'status', '--porcelain', '--untracked-files=all', '--ignore-submodules=none'))
      throw Error('Isolated checkout is not clean at the reviewed source.');
  };
  clean();
  return {checkout, clean};
}

export type Configuration = ReturnType<typeof configuration>;

function configuration(run: Runner, python: string, work: string) {
  const os = process.platform === 'darwin'
    ? run.read('/usr/bin/sw_vers', [])
    : readFileSync('/etc/os-release', 'utf8').trim();
  const filesystem = process.platform === 'darwin'
    ? (run.read('/bin/df', ['-P', '-T', 'apfs', work]).split('\n').length > 1 ? 'apfs' : 'unknown')
    : run.read('stat', ['-f', '-c', '%T', work]);
  return {
    platform: process.platform, os, filesystem, kernel: release(), arch: arch(), hostname: hostname(),
    systemVersion: version(), node: process.version, npm: run.read('npm', ['--version']),
    git: run.read('git', ['--version']), uv: run.read('uv', ['--version']),
    compiler: run.read(process.platform === 'darwin' ? '/usr/bin/clang' : 'cc', ['--version']),
    python: run.read(python, ['-c', 'import platform; print(platform.python_version())']),
    pyyaml: run.read(python, ['-c', 'import yaml; print(yaml.__version__)']),
  };
}

export function checkSource(run: Runner, work: string, env: NodeJS.ProcessEnv, baseline: string, source: string) {
  const venv = join(work, 'venv');
  run.check('python-venv', 'uv', ['--no-config', 'venv', '--python', pythonVersion, venv]);
  const python = join(venv, 'bin/python');
  run.check('python-dependencies', 'uv', ['--no-config', 'pip', 'install', '--python', python, 'PyYAML==' + yamlVersion]);
  env.PATH = dirname(python) + ':' + env.PATH;
  const config = configuration(run, python, work);
  if (config.python !== pythonVersion || config.pyyaml !== yamlVersion)
    throw Error('Python environment differs from the qualification pins.');
  checkHost(config);
  run.check('npm-ci', 'npm', ['ci', '--no-audit', '--no-fund']);
  run.check('typecheck', 'npm', ['run', 'typecheck']);
  run.check('build', 'npm', ['run', 'build']);
  run.check('unit', 'npm', ['test']);
  run.check('openspec', 'node_modules/.bin/openspec', ['validate', '--all', '--strict']);
  run.check('smoke', 'npm', ['run', 'test:smoke']);
  run.check('whitespace', 'git', ['diff', '--check', baseline, source]);
  return config;
}

export function checkHost(config: Configuration) {
  if (config.platform === 'darwin' && config.filesystem === 'apfs') return;
  if (config.platform === 'linux' && /^ID=ubuntu$/m.test(config.os)) return;
  throw Error('Qualification requires macOS on APFS or Ubuntu.');
}
