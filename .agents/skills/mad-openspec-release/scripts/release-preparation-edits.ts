import {createHash} from 'node:crypto';
import {blob} from './release-preparation-git.ts';

export const sha256 = (bytes: string | Buffer) => createHash('sha256').update(bytes).digest('hex');
const roles = ['guide', 'prepare', 'apply', 'close'];

export type Selection = {
  base: string;
  baseline: {version: string; commit: string};
  version: string;
};

function replaceOnce(text: string, before: string, after: string) {
  const offset = text.indexOf(before);
  if (offset < 0 || text.indexOf(before, offset + before.length) !== -1)
    throw Error('Expected one release reference: ' + before);
  return text.slice(0, offset) + after + text.slice(offset + before.length);
}

function list(versions: string[]) {
  return versions.slice(0, -1).join(', ') + ' or ' + versions.at(-1);
}

export function versionEdits(selection: Selection, notes: string, date: string) {
  const {base, baseline, version} = selection;
  const previous = baseline.version;
  const method = JSON.parse(blob(base, 'package.json')).dependencies?.['bmad-method'];
  if (typeof method !== 'string' || !/^\d+\.\d+\.\d+$/.test(method))
    throw Error('Cannot verify the pinned BMAD Method version.');
  const edits = new Map<string, {before: string; after: string}>();
  function edit(file: string, change: (text: string) => string) {
    const before = blob(base, file);
    try {
      const after = change(before);
      if (after !== before) edits.set(file, {before, after});
    } catch (error) {
      throw Error(file + ': ' + (error as Error).message);
    }
  }

  const rootVersion = (text: string) => replaceOnce(text, '\n  "version": "' + previous + '",', '\n  "version": "' + version + '",');
  edit('package.json', rootVersion);
  edit('package-lock.json', text => {
    const lock = JSON.parse(text);
    if (lock.version !== previous || lock.packages?.['']?.version !== previous)
      throw Error('Both root lockfile versions must match the outgoing release.');
    const rootPackage = /("packages": \{\n    "": \{[^}]*?\n      "version": ")([^"]+)(")/;
    const match = rootPackage.exec(text);
    if (match?.[2] !== previous) throw Error('Cannot locate the root package lock entry.');
    return rootVersion(text).replace(rootPackage, () => match[1] + version + match[3]);
  });

  const sourcePattern = /^export const workflowUpgradeSources: readonly string\[\] = \[([^\n]+)\];$/m;
  const sourceDeclaration = sourcePattern.exec(blob(base, 'src/version.ts'));
  if (!sourceDeclaration) throw Error('Cannot read the explicit workflow upgrade sources.');
  const sources: string[] = JSON.parse('[' + sourceDeclaration[1].replaceAll("'", '"') + ']');
  if (sources.length < 2 || new Set(sources).size !== sources.length ||
      sources.some(value => typeof value !== 'string' || !/^\d+\.\d+\.\d+$/.test(value)))
    throw Error('Invalid workflow upgrade sources.');
  const nextSources = [...new Set([...sources, previous])];
  edit('src/version.ts', text => replaceOnce(text, sourceDeclaration[0],
    'export const workflowUpgradeSources: readonly string[] = [' +
    nextSources.map(value => "'" + value + "'").join(', ') + '];'));

  edit('src/update.ts', text => {
    for (const role of roles) {
      const name = 'mad-openspec-' + role;
      const hash = sha256(blob(baseline.commit, 'skills/' + name + '/SKILL.md'));
      const entry = new RegExp("  '" + name + "': \\[\\n([^\\]]+)\\n  \\]");
      const found = entry.exec(text);
      if (!found || !found[1].split('\n').every(line => /^    '[a-f0-9]{64}',?$/.test(line)))
        throw Error('Cannot verify released managed hashes for ' + name + '.');
      if (!found[1].includes("'" + hash + "'"))
        text = replaceOnce(text, found[0], found[0].slice(0, -4) + ",\n    '" + hash + "'\n  ]");
    }
    return text;
  });

  edit('scripts/inspection/selection.ts', text => replaceOnce(text, "export const inspectionProjectPin = '" + previous + "';",
    "export const inspectionProjectPin = '" + version + "';"));
  const qualification = blob(base, 'scripts/inspection/qualify.ts');
  const baselinePin = /^const baselineVersion = '(\d+\.\d+\.\d+)';$/m.exec(qualification);
  if (!baselinePin || !sources.includes(baselinePin[1]))
    throw Error('Cannot verify the previous inspection qualification baseline.');
  const older = baselinePin[1];
  edit('scripts/inspection/qualify.ts', text => replaceOnce(text, baselinePin[0], "const baselineVersion = '" + previous + "';"));

  const upgradeFrom = list(sources);
  const upgradeTo = list(nextSources);
  const tarball = 'mad-openspec-' + previous + '.tgz';
  const nextTarball = 'mad-openspec-' + version + '.tgz';
  edit('README.md', text => {
    text = replaceOnce(text, 'BMAD 7 projects on ' + upgradeFrom, 'BMAD 7 projects on ' + upgradeTo);
    return replaceOnce(text, tarball + ' /absolute/path/to/' + older + '/',
      nextTarball + ' /absolute/path/to/' + previous + '/');
  });
  edit('docs/usage.md', text => {
    const currentReferences = [
      'MadOpenSpec VERSION ships', 'MadOpenSpec VERSION inspection archive',
      'MadOpenSpec VERSION inspection requires a project pin of VERSION',
      'on MadOpenSpec ' + upgradeTo + ' can upgrade directly to VERSION.',
      'install the VERSION tarball', 'For a published VERSION release',
      'npm install -g mad-openspec@VERSION', 'MadOpenSpec VERSION refuses',
      'install VERSION, preview and run update',
    ];
    text = replaceOnce(text, 'on MadOpenSpec ' + upgradeFrom + ' can upgrade directly to ',
      'on MadOpenSpec ' + upgradeTo + ' can upgrade directly to ');
    for (const reference of currentReferences)
      text = replaceOnce(text, reference.replaceAll('VERSION', previous), reference.replaceAll('VERSION', version));
    return replaceOnce(text, 'a trusted ' + older + ' project or another supported starting version',
      'a trusted ' + previous + ' project or another supported starting version');
  });
  edit('scripts/inspection/README.md', text => {
    text = replaceOnce(text, 'separate npm ' + older + ' installation', 'separate npm ' + previous + ' installation');
    text = replaceOnce(text, 'updated from ' + older + ' to ' + previous, 'updated from ' + previous + ' to ' + version);
    text = replaceOnce(text, tarball, nextTarball);
    text = replaceOnce(text, 'refs/heads/release-candidates/v' + previous, 'refs/heads/release-candidates/v' + version);
    return replaceOnce(text, 'annotated tag ' + code('v' + previous), 'annotated tag ' + code('v' + version));
  });

  edit('CHANGELOG.md', text => {
    const heading = '## [' + previous + '] · ';
    if (!text.startsWith('# Changelog\n') || !text.split('\n').some(line => line.startsWith(heading)) ||
        text.includes('[' + version + ']')) throw Error('Missing outgoing entry or target already in changelog.');
    if (!/^[\d]{4}-[\d]{2}-[\d]{2}$/.test(date) || notes !== notes.trim() ||
        !/^(?:- )?[A-Za-z][^\n]*[A-Za-z]/m.test(notes) || /^#{1,2}\s|^<!--/m.test(notes))
      throw Error('Provide nonempty English changes without a release heading.');
    const entry = '## [' + version + '] · ' + date + '\n\n' + notes + '\n\n' +
      '### Upgrade instructions\n\n' +
      'Native and migrated BMAD ' + method + ' projects on ' + upgradeTo + ' can update directly to ' + version +
      '. Preview with ' + code('mad-openspec update --dry-run') + ', apply with ' + code('mad-openspec update') +
      ', and confirm a repeat lists no pending writes. Use the [0.5.1 procedure]' +
      '(https://github.com/briginas/MadOpenSpec/blob/v0.5.1/docs/usage.md#migrate-a-connected-bmad-6-project) ' +
      'for new BMAD 6 migrations. Recover interrupted migrations with the CLI that started them.\n\n' +
      'The ' + code('mad-openspec inspect') + ' command requires project pin ' + version + '. See the [inspection guide]' +
      '(https://github.com/briginas/MadOpenSpec/blob/v' + version + '/docs/usage.md#external-inspection) ' +
      'for configuration and limits.\n\n';
    const offset = text.indexOf('\n' + heading) + 1;
    const links = '\n[' + previous + ']: https://github.com/briginas/MadOpenSpec/releases/tag/v' + previous;
    return replaceOnce(text.slice(0, offset) + entry + text.slice(offset), links,
      '\n[' + version + ']: https://github.com/briginas/MadOpenSpec/releases/tag/v' + version + links);
  });
  return edits;
}

const code = (text: string) => '`' + text + '`';
