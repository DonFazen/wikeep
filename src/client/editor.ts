import { type Extension, type EditorState, Facet, type Range, RangeSetBuilder, StateField, Prec } from '@codemirror/state';
import { Decoration, type DecorationSet, EditorView, ViewPlugin, type ViewUpdate, WidgetType, drawSelection, dropCursor, keymap, placeholder } from '@codemirror/view';
import { defaultKeymap, indentWithTab } from '@codemirror/commands';
import { HighlightStyle, ensureSyntaxTree, syntaxHighlighting, syntaxTree } from '@codemirror/language';
import { type Completion, type CompletionContext, type CompletionResult, autocompletion, closeBrackets, closeBracketsKeymap, completionKeymap } from '@codemirror/autocomplete';
import { markdown, markdownKeymap, markdownLanguage } from '@codemirror/lang-markdown';
import { tags as g } from '@lezer/highlight';
import { yCollab, yUndoManagerKeymap } from 'y-codemirror.next';
import { UndoManager } from 'yjs';
import { api, attempt, blocks, pagePath, state, t, toast } from './lib.ts';
import type { LiveDoc } from './livedoc.ts';
import { LANGS } from './languages.ts';
import { render } from './markdown.ts';
import { spreadsheetTable } from './spreadsheet.ts';

const look = HighlightStyle.define([
  { tag: g.strong, fontWeight: '700' }, { tag: g.emphasis, fontStyle: 'italic' }, { tag: g.strikethrough, textDecoration: 'line-through' },
  { tag: g.link, class: 'cm-a' }, { tag: g.url, class: 'cm-url' }, { tag: g.monospace, class: 'cm-mono' },
  { tag: [g.processingInstruction, g.contentSeparator], class: 'cm-mark' },
  { tag: [g.keyword, g.operatorKeyword, g.modifier], class: 'tok-k' }, { tag: [g.string, g.special(g.string)], class: 'tok-s' }, { tag: g.comment, class: 'tok-c' },
  { tag: [g.number, g.bool, g.null], class: 'tok-n' }, { tag: [g.function(g.variableName), g.function(g.propertyName), g.tagName], class: 'tok-f' }, { tag: [g.typeName, g.className, g.attributeName], class: 'tok-t' },
]);

type Draw = (src: string | null, replace: (url: string) => void) => void;
const drawer = Facet.define<Draw>();

// ---------- what the page looks like while you type ----------
class Tick extends WidgetType {
  constructor(readonly on: boolean) { super(); }
  eq(o: Tick) { return o.on === this.on; }
  toDOM(view: EditorView) {
    const i = document.createElement('input');
    i.type = 'checkbox';
    i.checked = this.on;
    i.className = 'cm-tick';
    i.setAttribute('aria-label', this.on ? t('Done') : t('Not done'));
    i.onmousedown = (e) => {
      e.preventDefault();
      const at = view.posAtDOM(i);
      view.dispatch({ changes: { from: at + 1, to: at + 2, insert: this.on ? ' ' : 'x' }, userEvent: 'input' });
    };
    return i;
  }
  ignoreEvent() { return true; }
}
class Dot extends WidgetType { eq() { return true; } toDOM() { const s = document.createElement('span'); s.className = 'cm-dot'; s.textContent = '•'; return s; } }
class Rule extends WidgetType { eq() { return true; } toDOM() { const s = document.createElement('span'); s.className = 'cm-hr'; return s; } }
class Picture extends WidgetType {
  constructor(readonly src: string, readonly alt: string) { super(); }
  eq(o: Picture) { return o.src === this.src && o.alt === this.alt; }
  toDOM(view: EditorView) {
    const i = document.createElement('img');
    i.src = this.src;
    i.alt = this.alt;
    i.className = 'cm-img';
    i.onload = () => view.requestMeasure();
    if (!/\/drawing\.svg$/.test(this.src)) return i;
    const box = document.createElement('span');
    box.className = 'cm-drawing';
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = t('Edit drawing');
    b.onmousedown = (e) => {
      e.preventDefault();
      view.state.facet(drawer)[0]?.(this.src, (url) => { const at = view.state.doc.toString().indexOf(this.src); if (at >= 0) view.dispatch({ changes: { from: at, to: at + this.src.length, insert: url } }); });
    };
    box.append(i, b);
    return box;
  }
  ignoreEvent(e: Event) { return (e.target as HTMLElement).tagName === 'BUTTON'; }
}
class TableView extends WidgetType {
  constructor(readonly source: string) { super(); }
  eq(o: TableView) { return o.source === this.source; }
  toDOM(view: EditorView) {
    const d = document.createElement('div');
    d.className = 'cm-table prose';
    d.innerHTML = render(this.source);
    d.title = t('Click to edit this table');
    d.onmousedown = (e) => { e.preventDefault(); view.dispatch({ selection: { anchor: view.posAtDOM(d) + 2 } }); view.focus(); };
    return d;
  }
  ignoreEvent() { return true; }
}

const hide = Decoration.replace({});
const line = (c: string) => Decoration.line({ class: c });
const HEAD = [1, 2, 3, 4, 5, 6].map((n) => line(`cm-h cm-h${n}`));
const QUOTE = line('cm-quote');
const CODE = line('cm-code');
const SAFE_IMG = /^(https:\/\/|\/files\/|data:image\/(png|jpeg|gif|webp);)/i;

function decorate(view: EditorView): DecorationSet {
  const { state: s } = view;
  const out: Range<Decoration>[] = [];
  const focus = view.hasFocus;
  const touches = (from: number, to: number) => focus && s.selection.ranges.some((r) => r.from <= to && r.to >= from);
  const lineTouched = (pos: number) => { const l = s.doc.lineAt(pos); return touches(l.from, l.to); };
  const seen = new Set<string>();
  const lines = (from: number, to: number, d: Decoration, key: string) => {
    for (let p = from; p <= to;) { const l = s.doc.lineAt(p); const k = key + l.from; if (!seen.has(k)) { seen.add(k); out.push(d.range(l.from)); } p = l.to + 1; }
  };
  for (const { from, to } of view.visibleRanges) {
    syntaxTree(s).iterate({
      from, to,
      enter: (n) => {
        const name = n.name;
        const h = /^(?:ATX|Setext)Heading(\d)$/.exec(name);
        if (h) { lines(n.from, n.to, HEAD[Number(h[1]) - 1]!, 'h'); return; }
        switch (name) {
          case 'HeaderMark': if (s.sliceDoc(n.from, n.from + 1) === '#' && !lineTouched(n.from)) out.push(hide.range(n.from, Math.min(n.to + (s.sliceDoc(n.to, n.to + 1) === ' ' ? 1 : 0), s.doc.lineAt(n.from).to))); break;
          case 'EmphasisMark': case 'StrikethroughMark': { const p = n.node.parent; if (p && !touches(p.from, p.to)) out.push(hide.range(n.from, n.to)); break; }
          case 'CodeMark': { const p = n.node.parent; if (p?.name === 'InlineCode' && !touches(p.from, p.to)) out.push(hide.range(n.from, n.to)); break; }
          case 'FencedCode': case 'CodeBlock': lines(n.from, n.to, CODE, 'c'); break;
          case 'Blockquote': lines(n.from, n.to, QUOTE, 'q'); break;
          case 'QuoteMark': if (!lineTouched(n.from)) out.push(hide.range(n.from, n.to + (s.sliceDoc(n.to, n.to + 1) === ' ' ? 1 : 0))); break;
          case 'HorizontalRule': if (!touches(n.from, n.to)) out.push(Decoration.replace({ widget: new Rule() }).range(n.from, n.to)); break;
          case 'TaskMarker': out.push(Decoration.replace({ widget: new Tick(/x/i.test(s.sliceDoc(n.from, n.to))) }).range(n.from, n.to)); break;
          case 'ListMark': {
            const task = n.node.parent?.getChild('Task');
            if (task) { if (!lineTouched(n.from)) out.push(hide.range(n.from, n.to + 1)); } else if (/^[-*+]$/.test(s.sliceDoc(n.from, n.to)) && !touches(n.from, n.to)) out.push(Decoration.replace({ widget: new Dot() }).range(n.from, n.to));
            break;
          }
          case 'Image': {
            const url = n.node.getChild('URL');
            const src = url ? s.sliceDoc(url.from, url.to) : '';
            if (!touches(n.from, n.to) && SAFE_IMG.test(src)) { out.push(Decoration.replace({ widget: new Picture(src, /^!\[([^\]]*)/.exec(s.sliceDoc(n.from, n.to))?.[1] ?? '') }).range(n.from, n.to)); return false; }
            break;
          }
          case 'Link': {
            const url = n.node.getChild('URL');
            if (url && !touches(n.from, n.to)) for (let c = n.node.firstChild; c; c = c.nextSibling) if (c.name === 'LinkMark' || c.name === 'URL' || c.name === 'LinkTitle') out.push(hide.range(c.from, c.to));
            break;
          }
        }
        return undefined;
      },
    });
  }
  return Decoration.set(out, true);
}
const livePreview = ViewPlugin.fromClass(class {
  decorations: DecorationSet;
  constructor(v: EditorView) { this.decorations = decorate(v); }
  update(u: ViewUpdate) { if (u.docChanged || u.viewportChanged || u.selectionSet || u.focusChanged || syntaxTree(u.startState) !== syntaxTree(u.state)) this.decorations = decorate(u.view); }
}, { decorations: (p) => p.decorations });

// Tables span several lines, so they need to be worked out before layout rather than in the plugin above.
function tables(s: EditorState): DecorationSet {
  const b = new RangeSetBuilder<Decoration>();
  (ensureSyntaxTree(s, s.doc.length, 60) ?? syntaxTree(s)).iterate({
    enter: (n) => {
      if (n.name === 'Document') return true;
      if (n.name !== 'Table') return false;
      const from = s.doc.lineAt(n.from).from;
      const to = s.doc.lineAt(n.to).to;
      if (!s.selection.ranges.some((r) => r.from <= to && r.to >= from)) b.add(from, to, Decoration.replace({ widget: new TableView(s.sliceDoc(from, to)), block: true }));
      return false;
    },
  });
  return b.finish();
}
const tableField = StateField.define<DecorationSet>({
  create: tables,
  update: (v, tr) => (tr.docChanged || tr.selection || syntaxTree(tr.startState) !== syntaxTree(tr.state) ? tables(tr.state) : v),
  provide: (f) => EditorView.decorations.from(f),
});

// ---------- the / menu, [[ links and @ people ----------
const block = (label: string, detail: string, text: string, cursor?: number): Completion => ({
  label, detail,
  apply: (view, _c, from, to) => view.dispatch({ changes: { from, to, insert: text }, selection: { anchor: from + (cursor ?? text.length) }, userEvent: 'input.complete' }),
});
const makeBlocks = () => [
  block(t('Heading'), t('Big'), '## '), block(t('Subheading'), t('Medium'), '### '), block(t('Bulleted list'), '', '- '), block(t('Numbered list'), '', '1. '), block(t('Task list'), t('Things to tick'), '- [ ] '),
  block(t('Table'), '', '| Name | Notes |\n| --- | --- |\n|  |  |\n', 34), block(t('Code'), '', '```\n\n```', 3), block(t('Quote'), '', '> '),
  block(t('Tip'), t('Colored note'), '> [!TIP]\n> '), block(t('Warning'), t('Colored note'), '> [!WARNING]\n> '), block(t('Divider'), '', '---\n'),
  block(t('Diagram'), t('Flowchart'), '```mermaid\nflowchart LR\n  Start --> Finish\n```\n', 24), block(t('Formula'), t('Math'), '$$\n\n$$', 3),
];
function menus(pageId: string, pickFile: () => void) {
  const upload: Completion = { label: t('Picture or file'), detail: t('Upload'), apply: (view, _c, from, to) => { view.dispatch({ changes: { from, to, insert: '' } }); pickFile(); } };
  const sketch: Completion = { label: t('Drawing'), detail: t('Boxes, arrows, by hand'), apply: (view, _c, from, to) => { view.dispatch({ changes: { from, to, insert: '' } }); view.state.facet(drawer)[0]?.(null, (url) => { const at = view.state.selection.main.head; const text = `![${t('Drawing')}](${url})\n`; view.dispatch({ changes: { from: at, insert: text }, selection: { anchor: at + text.length } }); }); } };
  return async (c: CompletionContext): Promise<CompletionResult | null> => {
    if (syntaxTree(c.state).resolveInner(c.pos, -1).name === 'CodeText') return null;
    const slash = c.matchBefore(/(?:^|(?<=^\s*))\/[\p{L}\p{M}\w ]*$/u);
    if (slash && /^\s*$/.test(c.state.sliceDoc(c.state.doc.lineAt(c.pos).from, slash.from))) return { from: slash.from, options: [...makeBlocks(), upload, sketch, ...[...blocks].map(([name, b]) => block(b.title, b.detail ?? '', `\`\`\`${name}\n${b.sample}\n\`\`\`\n`))].map((o) => ({ ...o, label: `/${o.label}`, displayLabel: o.label })), validFor: /^\/[\p{L}\p{M}\w ]*$/u };
    const link = c.matchBefore(/\[\[[^\[\]\n]*$/);
    if (link) {
      const q = link.text.slice(2);
      const found: { id: string; title: string; icon: string; space: { name: string } }[] = q.trim() ? await api(`/search?limit=8&q=${encodeURIComponent(q)}`) : (await api('/home')).recent.map((r: any) => ({ ...r, space: { name: r.space } }));
      if (c.aborted) return null;
      const close = c.state.sliceDoc(c.pos, c.pos + 2) === ']]' ? 2 : 0;
      return {
        from: link.from, filter: false,
        options: found.filter((p) => p.id !== pageId).map((p) => ({
          label: `[[${p.title}`, displayLabel: `${p.icon ? `${p.icon} ` : ''}${p.title}`, detail: p.space.name,
          apply: (view: EditorView, _x: Completion, from: number, to: number) => { const text = `[${p.title.replace(/([\\[\]])/g, '\\$1')}](/p/${p.id})`; view.dispatch({ changes: { from, to: to + close, insert: text }, selection: { anchor: from + text.length } }); },
        })),
      };
    }
    return null;
  };
}

// ---------- pictures and files ----------
export async function uploadInto(view: EditorView, pageId: string, files: File[], at = view.state.selection.main.head) {
  for (const f of files) {
    if (state.me && f.size > state.me.maxUpload) { toast(t('{0} is too large. The limit is {1} MB.', f.name, Math.floor(state.me.maxUpload / 1048576)), { bad: true }); continue; }
    const name = f.name && f.name !== 'image.png' ? f.name : `picture-${new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-')}.png`;
    toast(t('Uploading {0}…', name));
    const up = await attempt(() => api<{ url: string; name: string }>(`/pages/${pageId}/files?name=${encodeURIComponent(name)}`, { raw: f }), t('Added {0}', name));
    if (!up) continue;
    const label = up.name.replace(/[\[\]]/g, '');
    const text = `${/^image\//.test(f.type) ? '!' : ''}[${label}](${up.url})`;
    const pos = Math.min(at, view.state.doc.length);
    const pad = pos > 0 && view.state.sliceDoc(pos - 1, pos) !== '\n' ? ' ' : '';
    view.dispatch({ changes: { from: pos, insert: `${pad}${text}\n` }, selection: { anchor: pos + pad.length + text.length + 1 }, scrollIntoView: true });
    at = pos + pad.length + text.length + 1;
  }
}

/** Puts marks around the selection, or takes them off if they are already there. */
export function wrap(view: EditorView, mark: string, end = mark) {
  const { from, to } = view.state.selection.main;
  const s = view.state;
  if (s.sliceDoc(from - mark.length, from) === mark && s.sliceDoc(to, to + end.length) === end) view.dispatch({ changes: [{ from: from - mark.length, to: from }, { from: to, to: to + end.length }] });
  else view.dispatch({ changes: [{ from, insert: mark }, { from: to, insert: end }], selection: { anchor: from + mark.length, head: to + mark.length } });
  view.focus();
  return true;
}
export function addLink(view: EditorView) {
  const { from, to } = view.state.selection.main;
  const text = view.state.sliceDoc(from, to);
  view.dispatch({ changes: { from, to, insert: `[${text}](https://)` }, selection: { anchor: from + text.length + 3, head: from + text.length + 11 } });
  view.focus();
  return true;
}

/** Enter on an empty list item ends the list, with the blank line that keeps the next words out of it. */
function endList(view: EditorView): boolean {
  const { main } = view.state.selection;
  const l = view.state.doc.lineAt(main.head);
  if (!main.empty || main.head !== l.to || !/^(?:[-*+]|\d+[.)])(?: \[[ xX]\])? *$/.test(l.text) || l.number === 1) return false;
  view.dispatch({ changes: { from: l.from, to: l.to, insert: '\n' }, selection: { anchor: l.from + 1 }, scrollIntoView: true, userEvent: 'input' });
  return true;
}

export function createEditor(parent: HTMLElement, live: LiveDoc, pageId: string, on: { pickFile: () => void; done: () => void; draw: Draw; select: (v: EditorView) => void }): EditorView {
  const undo = new UndoManager(live.text);
  const extensions: Extension[] = [
    Prec.high(keymap.of([
      { key: 'Enter', run: endList },
      { key: 'Mod-b', run: (v) => wrap(v, '**') }, { key: 'Mod-i', run: (v) => wrap(v, '*') }, { key: 'Mod-e', run: (v) => wrap(v, '`') }, { key: 'Mod-Shift-x', run: (v) => wrap(v, '~~') },
      { key: 'Mod-Shift-k', run: addLink }, { key: 'Mod-s', run: () => { toast(t('Everything saves by itself')); return true; } }, { key: 'Mod-Enter', run: () => { on.done(); return true; } },
    ])),
    yCollab(live.text, live.presence, { undoManager: undo }),
    keymap.of([...yUndoManagerKeymap, ...closeBracketsKeymap, ...completionKeymap, ...markdownKeymap, ...defaultKeymap, indentWithTab]),
    markdown({ base: markdownLanguage, codeLanguages: LANGS }), syntaxHighlighting(look), closeBrackets(), drawSelection(), dropCursor(),
    EditorView.lineWrapping, livePreview, tableField, drawer.of(on.draw),
    autocompletion({ override: [menus(pageId, on.pickFile)], icons: false, activateOnTyping: true }),
    placeholder(t('Start writing, or type / to add something')),
    EditorView.contentAttributes.of({ 'aria-label': t('Page text'), spellcheck: 'true', autocapitalize: 'sentences' }),
    EditorView.updateListener.of((u) => { if (u.selectionSet || u.docChanged || u.focusChanged || u.geometryChanged) on.select(u.view); }),
    EditorView.domEventHandlers({
      paste(e, view) {
        const files = [...(e.clipboardData?.files ?? [])];
        const raw = e.clipboardData?.getData('text/plain') ?? '';
        const text = raw.trim();
        const { from, to } = view.state.selection.main;
        if (from !== to && /^https?:\/\/\S+$/.test(text)) { e.preventDefault(); view.dispatch({ changes: { from, to, insert: `[${view.state.sliceDoc(from, to)}](${text})` } }); return true; }
        const table = spreadsheetTable(raw);
        if (files.length && !table) { e.preventDefault(); void uploadInto(view, pageId, files); return true; }
        if (table) {
          let inCode = false;
          for (let n: any = syntaxTree(view.state).resolveInner(from, -1); n; n = n.parent) if (['CodeText', 'FencedCode', 'CodeBlock', 'InlineCode'].includes(n.name)) inCode = true;
          if (!inCode) {
            e.preventDefault();
            const before = from > 0 && view.state.sliceDoc(from - 1, from) !== '\n' ? '\n\n' : '';
            const insert = `${before}${table}\n`;
            view.dispatch({ changes: { from, to, insert }, selection: { anchor: from + insert.length }, userEvent: 'input.paste' });
            return true;
          }
        }
        return false;
      },
      drop(e, view) {
        const files = [...(e.dataTransfer?.files ?? [])];
        if (!files.length) return false;
        e.preventDefault();
        void uploadInto(view, pageId, files, view.posAtCoords({ x: e.clientX, y: e.clientY }) ?? undefined);
        return true;
      },
      click(e, view) {
        if (!(e.metaKey || e.ctrlKey)) return false;
        const pos = view.posAtCoords({ x: e.clientX, y: e.clientY });
        if (pos === null) return false;
        for (let n: any = syntaxTree(view.state).resolveInner(pos, 1); n; n = n.parent) {
          const url = n.name === 'Link' ? n.getChild('URL') : n.name === 'URL' ? n : null;
          if (url) { const href = view.state.sliceDoc(url.from, url.to); if (/^(https?:\/\/|\/(p|files)\/)/.test(href)) window.open(href, '_blank', 'noopener'); return true; }
        }
        return false;
      },
    }),
  ];
  const view = new EditorView({ doc: live.text.toString(), extensions, parent });
  return view;
}
export { pagePath };
