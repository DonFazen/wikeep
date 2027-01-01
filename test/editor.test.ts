import assert from 'node:assert/strict';
import { it } from 'node:test';
import { LanguageDescription } from '@codemirror/language';
import { highlightTree, classHighlighter } from '@lezer/highlight';
import { LANGS } from '../src/client/languages.ts';
import { spreadsheetTable } from '../src/client/spreadsheet.ts';

const find = (name: string) => LanguageDescription.matchLanguageName(LANGS, name, false);

// Only true or false goes to assert: printing a whole language on a failure takes gigabytes.
it('loads a language only when it is needed', async () => {
  const go = find('go');
  assert.ok(go && !go.support);
  await go.load();
  assert.ok(go.support);
  assert.ok(!find('rust')?.support && find('nothing') === null);
});

it('colors code in the editor by the name after the backticks', async () => {
  const code: [string[], string][] = [
    [['go', 'golang'], 'return "a"'], [['rust', 'rs'], 'fn main() { return; }'], [['java', 'jsp'], 'class A { int b = 1; }'],
    [['php'], '$a = "b"; return $a;'], [['php'], '<?php\n$a = "b"; return $a;'],
    [['cpp', 'cc', 'c++', 'h++', 'hpp', 'hh', 'hxx', 'cxx'], 'int main() { return 0; }'], [['bash', 'sh', 'shell', 'zsh'], 'if true; then echo "a"; fi'],
  ];
  for (const [names, text] of code) for (const name of names) {
    const language = find(name);
    assert.ok(language !== null, name);
    const { language: { parser } } = await language.load();
    let keywords = 0;
    highlightTree(parser.parse(text), classHighlighter, (_from, _to, classes) => { if (classes.includes('tok-keyword')) keywords++; });
    assert.ok(keywords, `${name}: ${text}`);
  }
});

it('turns cells pasted from a spreadsheet into a table', () => {
  assert.equal(spreadsheetTable('Name\tAge\nAda\t36\nGrace\t85\n'), '| Name | Age |\n| --- | --- |\n| Ada | 36 |\n| Grace | 85 |');
  assert.equal(spreadsheetTable('A\tB\r\n1\t2\r\n'), '| A | B |\n| --- | --- |\n| 1 | 2 |');
  // A short row is padded out to the widest row.
  assert.equal(spreadsheetTable('A\tB\tC\n1\t2'), '| A | B | C |\n| --- | --- | --- |\n| 1 | 2 |  |');
});

it('keeps a pipe inside a pasted cell from breaking the table', () => {
  assert.equal(spreadsheetTable('A\tB\nx|y\tz'), '| A | B |\n| --- | --- |\n| x\\|y | z |');
});

it('leaves an ordinary paste alone', () => {
  assert.equal(spreadsheetTable('just some words'), null);
  assert.equal(spreadsheetTable('one\trow only'), null);
  assert.equal(spreadsheetTable('A\tB\nno tabs on this line'), null);
  assert.equal(spreadsheetTable(''), null);
  assert.equal(spreadsheetTable('\tif (x) {\n\t\treturn;\n\t}'), null);
});
