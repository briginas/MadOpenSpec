import {test} from 'node:test';
import assert from 'node:assert/strict';
import {globSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import ts from 'typescript';

const root = fileURLToPath(new URL('../', import.meta.url));
const cyrillic = /\p{Script=Cyrillic}/u;

// Inspect author-supplied literals only. Project data and child process output can use any language.
function checkSource(file: string, text: string) {
  const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest);
  function visit(node: ts.Node) {
    if (ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node)) {
      assert.doesNotMatch(node.text, cyrillic, file + ':' + (source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1));
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}

test('the language check detects Cyrillic in plain and interpolated messages', () => {
  for (const sample of ["throw Error('Ошибка')", 'return `Story ${id} закрыта`']) {
    assert.throws(() => checkSource('sample.ts', sample), /sample.ts:1/);
  }
  checkSource('sample.ts', 'const title = input.title; // Заголовок');
});

test('MadOpenSpec messages and packaged documentation contain no Cyrillic', () => {
  const paths = ['src/**/*.ts', 'bin/**/*.ts', 'skills/**/*.md', 'assets/bmad7-planning.md',
    'README.md', 'CHANGELOG.md', 'docs/usage.md', 'docs/examples/story-dependencies/**/*.{md,json,toml}'];
  for (const file of globSync(paths, {cwd: root})) {
    const text = readFileSync(new URL('../'+file, import.meta.url), 'utf8');
    if (file.endsWith('.ts')) checkSource(file, text);
    else assert.doesNotMatch(text, cyrillic, file);
  }
});
