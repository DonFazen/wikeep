import { GFM, parser } from '@lezer/markdown';

/** The smallest single replacement that turns `from` into `to`. Never splits a surrogate pair. */
export function smallestEdit(from: string, to: string): { at: number; remove: number; insert: string } | null {
  if (from === to) return null;
  let a = 0;
  const max = Math.min(from.length, to.length);
  while (a < max && from.charCodeAt(a) === to.charCodeAt(a)) a++;
  if (a > 0 && isHigh(from.charCodeAt(a - 1))) a--;
  let b = 0;
  while (b < max - a && from.charCodeAt(from.length - 1 - b) === to.charCodeAt(to.length - 1 - b)) b++;
  if (b > 0 && isLow(from.charCodeAt(from.length - b))) b--;
  return { at: a, remove: from.length - a - b, insert: to.slice(a, to.length - b) };
}
const isHigh = (c: number) => c >= 0xd800 && c <= 0xdbff;
const isLow = (c: number) => c >= 0xdc00 && c <= 0xdfff;

/** Replaces fenced and inline code with spaces, so links inside code are not treated as links. */
export function withoutCode(md: string): string {
  return md
    .replace(/^( {0,3})(`{3,}|~{3,})[^\n]*\n[\s\S]*?(?:^ {0,3}\2[`~]*[ \t]*$|(?![\s\S]))/gm, (m) => m.replace(/[^\n]/g, ' '))
    .replace(/(`+)(?!`)[^\n]*?[^`]\1(?!`)/g, (m) => ' '.repeat(m.length));
}

/** `whole` is set when there is a # in a [[link]]: "C# guide" can be the title of a page, or the page "C" and a heading in it. */
export interface PageLink { id?: string; title?: string; whole?: string }
/** Finds links to other pages: [text](/p/id) and [[Page title]]. */
export function pageLinks(md: string): PageLink[] {
  // Hide code first so an example containing a comment opener cannot hide real links.
  const text = withoutCode(md).replace(/<!--[\s\S]*?(?:-->|$)/g, ' ');
  const seen = new Set<string>();
  const out: PageLink[] = [];
  const add = (key: string, link: PageLink) => { if (!seen.has(key)) { seen.add(key); out.push(link); } };
  for (const m of text.matchAll(/\]\(<?\/p\/([a-z0-9]+)/g)) add(m[1]!, { id: m[1]! });
  for (const m of text.matchAll(/\[\[([^\[\]|\n]{1,200})(?:\|[^\[\]\n]{1,200})?\]\]/g)) {
    const whole = m[1]!.trim();
    const title = whole.split('#')[0]!.trim();
    if (whole) add(`[[${whole.toLowerCase()}`, whole.includes('#') ? { title, whole } : { title });
  }
  return out;
}

const taskParser = parser.configure(GFM);
interface TaskMarker { check: number; end: number }

/** Positions of the rendered Markdown task markers, preserving original source offsets. */
function taskMarkers(md: string): TaskMarker[] {
  if (!/\[[ xX]\]/.test(md)) return [];
  const markers: TaskMarker[] = [];
  taskParser.parse(md).cursor().iterate((node) => {
    if (node.name !== 'TaskMarker') return;
    const newline = md.indexOf('\n', node.to);
    const end = newline < 0 ? md.length : newline;
    // Marked does not render bare checkboxes without text on their first line.
    if (md.slice(node.to, end).trim()) markers.push({ check: node.from + 1, end });
  });
  return markers;
}

export interface Task { at: number; text: string; done: boolean; due: string | null }
function readTask(md: string, marker: TaskMarker, at: number): Task {
  const line = md.slice(marker.check + 2, marker.end);
  const day = /(?<![\d-])20\d\d-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])(?![\d-])/.exec(line)?.[0] ?? null;
  const text = line.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\[\[([^\]|]*)(?:\|([^\]]*))?\]\]/g, (_, a, b) => b ?? a).replace(/[*_~`]{1,3}(?=\S)|(?<=\S)[*_~`]{1,3}/g, '').replace(/\s+/g, ' ').trim().slice(0, 300);
  return { at, text, done: md[marker.check] !== ' ', due: day && new Date(day).toISOString().startsWith(day) ? day : null };
}

/** The tasks on a page, in order. A day is written like 2027-01-31. */
export function tasksIn(md: string): Task[] {
  return taskMarkers(md).map((marker, index) => readTask(md, marker, index));
}
/** Ticks or unticks the nth task on a page. Returns null if there is no such task any more.
 *  `text` is what the task says, for lists that may be older than the page. */
export function setTask(md: string, n: number, on: boolean, text?: string): string | null {
  const markers = taskMarkers(md);
  if (text !== undefined) {
    const all = markers.map((marker, index) => readTask(md, marker, index));
    if (all[n]?.text !== text) { const now = all.find((x) => x.text === text); if (!now) return null; n = now.at; }
  }
  const marker = markers[n];
  return marker ? md.slice(0, marker.check) + (on ? 'x' : ' ') + md.slice(marker.check + 1) : null;
}

// Fold one Latin letter at a time so offsets still point into the original NFC text.
// Marks in other scripts can be vowels.
export function searchText(text: string): string {
  const latin = /(?![A-Za-z])\p{Script=Latin}/gu;
  const plain = text.replace(latin, (letter) => letter.normalize('NFD').replace(/\p{M}/gu, ''));
  return plain.toLowerCase();
}

export interface Hit { text: string; marks: [number, number][] }
/** A short piece of `body` around the first match, with the matching ranges. */
export function snippet(body: string, words: string[], size = 170): Hit {
  // Markdown signs are dropped only where they mark up a word (_emphasis_, **bold**,
  // a heading's #). Inside a word they are part of it: MAX_SIZE, a*b, a#b and a|b
  // must stay as written, or the search word is never found in the flattened text.
  const flat = body.replace(/^[ \t]*(?:[-*+]|\d+[.)])[ \t]+(?:\[[ xX]\][ \t]+)?/gm, '').replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^[ \t]*#{1,6}[ \t]+/gm, '').replace(/^[ \t]*>[ \t]?/gm, '')
    .replace(/(?<![\p{L}\p{M}\p{N}_])_+|(?<!_)_+(?![\p{L}\p{M}\p{N}_])/gu, '')
    .replace(/(?<![\p{L}\p{M}\p{N}])[*`~]+|[*`~]+(?![\p{L}\p{M}\p{N}])/gu, '')
    .replace(/(?<![\p{L}\p{N}])[#>|]+(?![\p{L}\p{N}])/gu, ' ')
    .replace(/\s+/g, ' ').trim();
  const low = searchText(flat);
  const first = Math.min(...words.map((w) => { const i = low.indexOf(searchText(w)); return i < 0 ? Infinity : i; }));
  let start = first === Infinity ? 0 : Math.max(0, first - 50);
  if (start > 0) { const s = flat.indexOf(' ', start); if (s > 0 && s < first) start = s + 1; }
  let text = flat.slice(start, start + size);
  if (start > 0) text = `…${text}`;
  if (start + size < flat.length) text += '…';
  return { text, marks: ranges(text, words) };
}
export function ranges(text: string, words: string[]): [number, number][] {
  const low = searchText(text);
  const hits: [number, number][] = [];
  if (low.length !== text.length) return hits;
  for (const w of words) {
    const lw = searchText(w);
    for (let i = low.indexOf(lw); lw && i >= 0; i = low.indexOf(lw, i + lw.length)) hits.push([i, i + lw.length]);
  }
  hits.sort((x, y) => x[0] - y[0]);
  const merged: [number, number][] = [];
  for (const h of hits) {
    const last = merged.at(-1);
    if (last && h[0] <= last[1]) last[1] = Math.max(last[1], h[1]); else merged.push([...h]);
  }
  return merged;
}

export type Fresh = 'none' | 'ok' | 'soon' | 'due';
const DAY = 86_400_000;
/** Whether a page has been checked recently enough, given how often it should be. */
export function freshness(p: { review_days: number | null; checked_at: number | null; created_at: number }, now = Date.now()): { state: Fresh; dueAt: number | null } {
  if (!p.review_days) return { state: 'none', dueAt: null };
  const dueAt = (p.checked_at ?? p.created_at) + p.review_days * DAY;
  return { state: now >= dueAt ? 'due' : now >= dueAt - Math.min(7, p.review_days / 4) * DAY ? 'soon' : 'ok', dueAt };
}

export const slug = (title: string) => title.toLowerCase().normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 60);

function withoutTags(s: string) {
  let before: string;
  do { before = s; s = s.replace(/<[^>]+>/g, ''); } while (s !== before);
  return s;
}
/** The address of a heading on its page: "Time off" is time-off. */
export const headingId = (text: string) => withoutTags(text.toLowerCase()).normalize('NFC')
  // Marks such as the vowel signs of Hindi and Thai are part of the word. The invisible ones (FE00 to FE0F) only choose the look of an emoji.
  .replace(/[^\p{L}\p{N}\p{Mn}\p{Mc}\s-]|[\uFE00-\uFE0F]/gu, '').trim().replace(/\s+/g, '-');

/** The address of a heading on a page that may already use it: the second Step is step-1, and a later Step 1 cannot take that address again. */
export function uniqueHeadingId(text: string, used: Set<string>): string {
  const base = headingId(text) || 'section';
  let id = base;
  for (let n = 1; used.has(id); n++) id = base + '-' + n;
  used.add(id);
  return id;
};

type Part = { type: string; raw: string; text?: string; label?: string; tokens?: Part[] };
/** The words a reader sees in a heading. Where a link leads and which file a picture shows are not among them. */
const seen = (parts: Part[]): string => parts.map((p) =>
  p.type === 'image' ? '' : p.type === 'wiki' ? p.label : p.type === 'codespan' ? p.text!.replace(/[<>]/g, '') : p.tokens ? seen(p.tokens) : p.raw).join('');

/**
 * The address of every heading on a page, in order. Until version 0.4 the address also held where a link in the heading leads.
 * That one is `was`. It keeps working, so no other heading may take it.
 */
export function headingIds(headings: { text: string; tokens: Part[] }[]): { id: string; was?: string }[] {
  const used = new Set<string>();
  const before = headings.map((h) => uniqueHeadingId(h.text, used));
  return headings.map((h, i) => {
    const words = seen(h.tokens), was = before[i]!;
    return headingId(words) === headingId(h.text) ? { id: was } : { id: uniqueHeadingId(words, used), was };
  });
}
