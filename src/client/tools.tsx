import { ArrowUp, ChevronLeft, ChevronRight, CircleStop, FileText, Network, Printer } from 'lucide';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { type Page, ApiError, ago, api, count, day, go, language, pagePath, state, t, tx, use, useLoad } from './lib.ts';
import { MapSize } from './mapsize.tsx';
import { Prose } from './page.tsx';
import { link } from './shell.tsx';
import { Avatar, Check, Dialog, Emoji, Form, Icon, IconButton, close, px } from './ui.tsx';

// ---------- questions answered from the wiki ----------
interface Turn { q: string; a: string; pages: { n: number; id: string; title: string; icon: string; space: string; due: boolean }[]; error?: string; done?: boolean; stopped?: boolean }
export function Ask({ first }: { first: string }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const asked = useRef(false);
  const writing = useRef<AbortController | null>(null);
  const run = async (q: string) => {
    if (!q.trim() || busy) return;
    setBusy(true);
    const { signal } = (writing.current = new AbortController());
    const before = turns.filter((x) => x.done).map(({ q: a, a: b }) => ({ q: a, a: b }));
    const change = (f: (x: Turn) => Turn) => setTurns((l) => [...l.slice(0, -1), f(l.at(-1)!)]);
    setTurns((l) => [...l, { q, a: '', pages: [] }]);
    try {
      const r = await fetch('/api/ask', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question: q, before }), signal });
      if (!r.ok || !r.body) throw new ApiError(r.status, t((await r.json().catch(() => ({}))).error ?? 'Something went wrong. Try again.'));
      const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
      let rest = '';
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        rest += value;
        const parts = rest.split('\n\n');
        rest = parts.pop()!;
        for (const p of parts) {
          const e = JSON.parse(p.slice(6));
          if (e.pages) change((x) => ({ ...x, pages: e.pages }));
          if (e.text) change((x) => ({ ...x, a: x.a + e.text }));
          if (e.error) change((x) => ({ ...x, error: t(e.error) }));
          if (e.done) change((x) => ({ ...x, done: true }));
        }
      }
    } catch (e) { change((x) => signal.aborted ? { ...x, stopped: !x.done } : { ...x, error: (e as Error).message }); }
    setBusy(false);
    box.current?.focus();
  };
  useEffect(() => { if (first && !asked.current) { asked.current = true; void run(first); } else box.current?.focus(); }, []);
  useEffect(() => () => writing.current?.abort(), []);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [turns]);
  const send = () => { if (busy) return; const el = box.current!; const q = el.value; el.value = ''; void run(q); };
  return (
    <div class="sheet ask">
      <h1>{t('Ask the wiki')}</h1>
      <p class="lead">{t('Answers come only from pages you can open, with links to check them.')}</p>
      {turns.map((x, i) => {
        const cited = new Set([...x.a.matchAll(/\[(\d+)\]/g)].map((m) => Number(m[1])));
        const shown = x.done || x.stopped ? x.pages.filter((p) => cited.has(p.n)) : [];
        const body = x.a.replace(/\[(\d+)\](?!\()/g, (m, n) => { const p = x.pages.find((y) => y.n === Number(n)); return p ? `[${n}](/p/${p.id})` : m; });
        return (
          <section class="turn" key={i}>
            <h2>{x.q}</h2>
            {body ? <Prose body={body} /> : !x.error && !x.stopped && <p class="empty" role="status">{x.pages.length ? count(x.pages.length, 'Reading {0} page…', 'Reading {0} pages…') : t('Looking through the wiki…')}</p>}
            {x.error && <p class="error" role="alert">{x.error}</p>}
            {x.stopped && <p class="quiet" role="status">{t('You stopped this answer.')}</p>}
            {shown.length > 0 && <div class="cited">{shown.map((p) => <a key={p.n} {...link(pagePath(p))}><b>{p.n}</b><Emoji icon={p.icon} fallback={<Icon i={FileText} size={14} />} />{p.title}{p.due && <span class="due-dot due" title={t('Needs a check')} />}</a>)}</div>}
          </section>
        );
      })}
      <div class="ask-in"><textarea ref={box} rows={2} aria-label={t('Your question')} placeholder={turns.length ? t('Ask something else') : t('How many days of holiday do we get?')} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } }} />{busy
        // The second click of a double click on Ask lands here, and must not stop the answer it just asked for.
        ? <button type="button" class="primary" aria-label={t('Stop the answer')} title={t('Stop the answer')} onClick={(e) => { if (e.detail < 2) writing.current?.abort(); }}><Icon i={CircleStop} size={17} /></button>
        : <button type="button" class="primary" aria-label={t('Ask')} onClick={send}><Icon i={ArrowUp} size={17} /></button>}</div>
      <div ref={end} />
    </div>
  );
}

// ---------- a picture of how pages link ----------
export function LinkMap({ space }: { space: string }) {
  const s = use((x) => x.me!.spaces.find((y) => y.id === space));
  const { data, error } = useLoad(() => api<{ pages: { id: string; title: string; icon: string; parent: string | null }[]; links: { a: string; b: string }[] }>(`/spaces/${space}/map`), [space]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const dark = use((x) => x.version['theme']);
  const [lone, setLone] = useState(0);
  const view = useRef<{ zoom: (by: number) => void; fit: () => void } | null>(null);
  useEffect(() => {
    if (!data || !canvas.current) return;
    const el = canvas.current;
    const g = el.getContext('2d')!;
    const css = getComputedStyle(document.documentElement);
    const [ink, dim, line, page] = ['--ink', '--dim', '--line', '--page'].map((v) => css.getPropertyValue(v).trim()) as [string, string, string, string];
    const nodes = data.pages.map((p, i) => ({ ...p, x: Math.cos(i * 2.4) * Math.sqrt(i + 1) * 26, y: Math.sin(i * 2.4) * Math.sqrt(i + 1) * 26, vx: 0, vy: 0, n: 0 }));
    const by = new Map(nodes.map((n) => [n.id, n]));
    const edges = [...data.links.map((l) => ({ a: by.get(l.a)!, b: by.get(l.b)!, tree: false })), ...data.pages.filter((p) => p.parent && by.has(p.parent)).map((p) => ({ a: by.get(p.parent!)!, b: by.get(p.id)!, tree: true }))];
    for (const e of edges) { e.a.n++; e.b.n++; }
    setLone(nodes.filter((n) => !n.n).length);
    let [scale, ox, oy, heat, frame] = [1, 0, 0, 1, 0];
    let hot: (typeof nodes)[number] | null = null;
    let held: (typeof nodes)[number] | null = null;
    let moved = 0;
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step = () => {
      const cell = 120;
      const grid = new Map<string, typeof nodes>();
      for (const n of nodes) { const k = `${Math.floor(n.x / cell)},${Math.floor(n.y / cell)}`; const c = grid.get(k); if (c) c.push(n); else grid.set(k, [n]); }
      for (const n of nodes) {
        const [cx, cy] = [Math.floor(n.x / cell), Math.floor(n.y / cell)];
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const m of grid.get(`${cx + i},${cy + j}`) ?? []) {
          if (m === n) continue;
          const [dx, dy] = [n.x - m.x || 0.1, n.y - m.y || 0.1];
          const d = Math.max(60, dx * dx + dy * dy);
          n.vx += (dx / d) * 95 * heat; n.vy += (dy / d) * 95 * heat;
        }
        n.vx -= n.x * 0.003 * heat; n.vy -= n.y * 0.003 * heat;
      }
      for (const e of edges) { const [dx, dy] = [e.b.x - e.a.x, e.b.y - e.a.y]; const d = Math.hypot(dx, dy) || 1; const f = ((d - 80) / d) * 0.045 * heat; e.a.vx += dx * f; e.a.vy += dy * f; e.b.vx -= dx * f; e.b.vy -= dy * f; }
      for (const n of nodes) { if (n !== held) { n.x += n.vx; n.y += n.vy; } n.vx *= 0.6; n.vy *= 0.6; }
      heat *= 0.985;
    };
    const paint = () => {
      const r = el.getBoundingClientRect();
      const q = devicePixelRatio || 1;
      if (el.width !== Math.round(r.width * q)) { el.width = Math.round(r.width * q); el.height = Math.round(r.height * q); }
      g.setTransform(q, 0, 0, q, 0, 0);
      g.clearRect(0, 0, r.width, r.height);
      g.translate(r.width / 2 + ox, r.height / 2 + oy);
      g.scale(scale, scale);
      const near = new Set<unknown>(hot ? [hot, ...edges.flatMap((e) => (e.a === hot ? [e.b] : e.b === hot ? [e.a] : []))] : []);
      for (const e of edges) { const lit = hot && (e.a === hot || e.b === hot); g.strokeStyle = lit ? ink : line; g.lineWidth = (lit ? 1.6 : 1) / scale; g.setLineDash(e.tree ? [3 / scale, 4 / scale] : []); g.beginPath(); g.moveTo(e.a.x, e.a.y); g.lineTo(e.b.x, e.b.y); g.stroke(); }
      g.setLineDash([]);
      g.textAlign = 'center';
      for (const n of nodes) {
        const size = 4 + Math.min(9, Math.sqrt(n.n) * 2.2);
        g.globalAlpha = hot && !near.has(n) ? 0.25 : 1;
        g.fillStyle = ink;
        g.beginPath(); g.arc(n.x, n.y, size, 0, 7); g.fill();
        if (scale > 0.75 || n.n > 5 || near.has(n)) { g.font = `${n === hot ? 600 : 400} ${12.5 / Math.max(scale, 0.75)}px Inter Variable, sans-serif`; g.lineWidth = 4 / scale; g.strokeStyle = page; g.fillStyle = n === hot ? ink : dim; const label = n.title.length > 32 ? `${n.title.slice(0, 30)}…` : n.title; const y = n.y + size + 14 / Math.max(scale, 0.75); g.strokeText(label, n.x, y); g.fillText(label, n.x, y); }
        g.globalAlpha = 1;
      }
    };
    const loop = () => { if (heat > 0.02) { step(); } paint(); frame = heat > 0.02 || held ? requestAnimationFrame(loop) : 0; };
    const wake = () => { if (!frame) frame = requestAnimationFrame(loop); };
    if (calm) { while (heat > 0.02) step(); }
    for (let i = 0; i < 60; i++) step();
    const far = Math.max(...nodes.map((n) => Math.hypot(n.x, n.y)), 100);
    scale = Math.min(1.4, (Math.min(el.clientWidth, el.clientHeight) / 2 - 40) / far);
    let smallest = Math.min(0.1, scale);
    wake();
    /** Changes the size, and keeps one point of the screen where it is. The point is counted from the middle of the map. */
    const zoom = (to: number, x = 0, y = 0) => { const k = Math.min(4, Math.max(smallest, to)); ox = x - ((x - ox) * k) / scale; oy = y - ((y - oy) * k) / scale; scale = k; wake(); };
    const fit = () => {
      const ends = (v: 'x' | 'y') => { const all = nodes.map((n) => n[v]); return [all.reduce((a, b) => Math.min(a, b), Infinity), all.reduce((a, b) => Math.max(a, b), -Infinity)] as const; };
      const [[left, right], [top, bottom]] = [ends('x'), ends('y')];
      if (left > right) return;
      // Titles are drawn under their page and stick out at both sides.
      scale = Math.max(0.01, Math.min(1.4, (el.clientWidth - 160) / Math.max(1, right - left), (el.clientHeight - 90) / Math.max(1, bottom - top)));
      smallest = Math.min(0.1, scale);
      ox = (-(left + right) / 2) * scale; oy = (-(top + bottom) / 2) * scale;
      wake();
    };
    view.current = { zoom: (by) => zoom(scale * by), fit };
    const spot = (e: PointerEvent | WheelEvent) => { const r = el.getBoundingClientRect(); return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2] as const; };
    const at = (e: PointerEvent) => { const [x, y] = spot(e); return [(x - ox) / scale, (y - oy) / scale] as const; };
    const find = (e: PointerEvent) => { const [x, y] = at(e); let best = null; let d = 16 / scale + 6; for (const n of nodes) { const k = Math.hypot(n.x - x, n.y - y); if (k < d) { d = k; best = n; } } return best; };
    const fingers = new Map<number, readonly [number, number]>();
    /** The middle of the first two fingers, and how far apart they are. */
    const pinch = () => { const [[ax, ay], [bx, by]] = [...fingers.values()] as [readonly [number, number], readonly [number, number]]; return { x: (ax + bx) / 2, y: (ay + by) / 2, wide: Math.max(1, Math.hypot(ax - bx, ay - by)) }; };
    el.onpointerdown = (e) => {
      fingers.set(e.pointerId, spot(e));
      el.setPointerCapture(e.pointerId);
      // A second finger means zoom, so nothing is dragged or opened.
      if (fingers.size > 1) held = null; else { held = find(e); moved = 0; }
    };
    el.onpointermove = (e) => {
      if (fingers.size > 1 && fingers.has(e.pointerId)) {
        const was = pinch();
        fingers.set(e.pointerId, spot(e));
        const is = pinch();
        zoom((scale * is.wide) / was.wide, was.x, was.y);
        ox += is.x - was.x; oy += is.y - was.y;
        return;
      }
      if (fingers.has(e.pointerId)) fingers.set(e.pointerId, spot(e));
      if (e.buttons) { moved += Math.abs(e.movementX) + Math.abs(e.movementY); if (held) { [held.x, held.y] = at(e); heat = Math.max(heat, 0.25); } else { ox += e.movementX; oy += e.movementY; } } else { const h = find(e); if (h !== hot) { hot = h; el.style.cursor = h ? 'pointer' : 'grab'; } }
      wake();
    };
    el.onpointerup = (e) => { fingers.delete(e.pointerId); if (held && moved < 5) go(pagePath(held)); held = null; };
    el.onpointercancel = (e) => { fingers.delete(e.pointerId); held = null; };
    el.onwheel = (e) => { e.preventDefault(); zoom(scale * Math.exp(-e.deltaY * 0.0014), ...spot(e)); };
    el.onkeydown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const keys: Record<string, () => void> = {
        '+': () => zoom(scale * 1.25), '=': () => zoom(scale * 1.25), '-': () => zoom(scale / 1.25), 0: fit,
        ArrowLeft: () => { ox += 60; }, ArrowRight: () => { ox -= 60; }, ArrowUp: () => { oy += 60; }, ArrowDown: () => { oy -= 60; },
      };
      const run = keys[e.key];
      if (run) { e.preventDefault(); run(); wake(); }
    };
    const size = new ResizeObserver(wake);
    size.observe(el);
    return () => { cancelAnimationFrame(frame); size.disconnect(); };
  }, [data, dark]);
  return (
    <div class="map">
      <header><h1><Icon i={Network} size={22} /> {s?.name}</h1><p>{data && [count(data.pages.length, '{0} page', '{0} pages'), count(data.links.length, '{0} link', '{0} links'), lone > 0 && count(lone, '{0} page on its own', '{0} pages on their own')].filter(Boolean).join(', ')}. {t('Solid lines are links, dashed lines show which page is inside which.')}</p></header>
      {error && <p class="error">{error.message}</p>}
      <canvas ref={canvas} role="img" aria-label={t('Map of links between pages')} tabIndex={0} aria-keyshortcuts="Plus - 0 ArrowLeft ArrowRight ArrowUp ArrowDown" />
      <MapSize zoom={(by) => view.current?.zoom(by)} fit={() => view.current?.fit()} />
      {data && <ul class="only-readers">{data.pages.map((p) => <li key={p.id}><a {...link(pagePath(p))}>{p.title}</a></li>)}</ul>}
    </div>
  );
}

// ---------- one person ----------
/** Every calendar day shown in the year grid, in the reader's own time zone. Noon keeps summer time changes from shifting a day. */
function yearDays(now = new Date()) {
  const year = now.getFullYear(), month = now.getMonth(), date = now.getDate();
  const length = 364 + now.getDay();
  return Array.from({ length }, (_, i) => {
    const at = new Date(year, month, date - (length - 1 - i), 12);
    const key = `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`;
    return { key, at };
  });
}
export function PersonScreen({ id }: { id: string }) {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const { data, error } = useLoad(() => api<any>(`/people/${id}${zone ? `?zone=${encodeURIComponent(zone)}` : ''}`), [id, zone]);
  if (error) return <div class="sheet"><h1>{t('We could not find that person')}</h1><p>{error.message}</p></div>;
  if (!data) return null;
  const counts = new Map<string, number>(data.days.map((d: any) => [d.day, d.c]));
  const total = data.days.reduce((a: number, d: any) => a + d.c, 0);
  const squares = yearDays();
  return (
    <div class="sheet">
      <div class="person"><Avatar who={data} size={64} /><div><h1>{data.name}</h1><p class="quiet">{tx('Joined {0}', day(data.at))}</p></div></div>
      <section><h2>{count(total, '{0} edit in the last year', '{0} edits in the last year')}</h2>
        <div class="year" role="img" aria-label={count(total, '{0} edit in the last year', '{0} edits in the last year')}>{squares.map(({ key, at }) => { const c = counts.get(key) ?? 0; return <i key={key} class={`l${c === 0 ? 0 : c < 3 ? 1 : c < 7 ? 2 : 3}`} title={`${at.toLocaleDateString(language)}: ${c}`} />; })}</div></section>
      {data.looksAfter.length > 0 && <section><h2>{t('Looks after')}</h2><div class="rows">{data.looksAfter.map((p: any) => <a class="row" key={p.id} {...link(pagePath(p))}><Emoji icon={p.icon} fallback={<Icon i={FileText} />} /><span class="grow"><strong>{p.title}</strong><small>{p.space}</small></span>{p.fresh.state !== 'ok' && p.fresh.state !== 'none' && <span class={`due-dot ${p.fresh.state}`} />}</a>)}</div></section>}
      <section><h2>{t('Worked on')}</h2>{!data.pages.length && <p class="empty">{t('Nothing you can open yet.')}</p>}<div class="rows">{data.pages.map((p: any) => <a class="row" key={p.id} {...link(pagePath(p))}><Emoji icon={p.icon} fallback={<Icon i={FileText} />} /><span class="grow"><strong>{p.title}</strong><small>{p.space}</small></span><time>{ago(p.at)}</time></a>)}</div></section>
    </div>
  );
}

// ---------- paper and PDF ----------
export function PrintDialog({ page }: { page: Page }) {
  return (
    <Dialog title={t('Print or save as PDF')}>
      <p>{t('Your browser’s print window opens next. To get a file, choose “Save as PDF” there.')}</p>
      <Form action={t('Continue')} cancel run={async (d) => { close(); window.open(`/print/${page.id}${d.below ? '?below' : ''}`, '_blank'); }}><Check label={t('Include the pages inside this one')} name="below" hint={t('They are added in order, after a list of contents.')} /></Form>
    </Dialog>
  );
}
interface Leaf { id: string; title: string; icon: string; depth: number; body: string; links: Record<string, string | null> }
export function Print({ id, below }: { id: string; below: boolean }) {
  const { data, error } = useLoad(() => api<{ space: string; updatedAt: number; pages: Leaf[] }>(`/pages/${id}/branch${below ? '?below=1' : ''}`), [id]);
  useEffect(() => {
    if (!data) return;
    document.title = data.pages[0]!.title;
    let stop = false;
    void (async () => {
      const end = Date.now() + 15_000;
      const waiting = () => [...document.images].some((i) => !i.complete) || document.querySelector('.mermaid-box:not([data-done]), .math:not([data-done])') || [...document.querySelectorAll('.mermaid-box')].some((b) => !b.querySelector('svg, .diagram-error'));
      await document.fonts.ready;
      do await new Promise((r) => setTimeout(r, 300)); while (!stop && Date.now() < end && waiting());
      if (!stop) { document.documentElement.dataset.ready = '1'; if (!navigator.webdriver) print(); }
    })();
    return () => { stop = true; };
  }, [data]);
  if (error) return <div class="sheet"><p class="error">{error.message}</p></div>;
  if (!data) return null;
  const here = new Set(data.pages.map((p) => p.id));
  const go2 = (p: string) => (here.has(p) ? `#pg-${p}` : `${state.me!.base}/p/${p}`);
  return (
    <main class="print">
      <p class="no-print"><button type="button" class="primary" onClick={() => print()}><Icon i={Printer} size={16} />{t('Print or save as PDF')}</button></p>
      {data.pages.length > 1 && <section class="contents"><p class="label">{data.space}</p><h1>{data.pages[0]!.title}</h1><p class="quiet">{day(data.updatedAt)}</p><ol>{data.pages.map((p) => <li key={p.id} style={{ paddingLeft: px(p.depth * 18) }}><a href={`#pg-${p.id}`}>{p.title}</a></li>)}</ol></section>}
      {data.pages.map((p) => <article key={p.id} id={`pg-${p.id}`}><h1 class="title">{p.icon && <Emoji icon={p.icon} />}{p.title}</h1><Prose body={p.body} links={p.links} pageLink={go2} /></article>)}
    </main>
  );
}

// ---------- slides ----------
/** Splits a page into slides at its dividers, or at its headings if it has none. */
export function slides(title: string, body: string): string[] {
  const lines = body.split('\n');
  let code = '';
  const cuts: number[] = [];
  const heads: number[] = [];
  lines.forEach((l, i) => {
    const f = /^ {0,3}(`{3,}|~{3,})/.exec(l)?.[1];
    if (f) { if (!code) code = f; else if (f.startsWith(code)) code = ''; return; }
    if (code) return;
    if (/^ {0,3}(?:-{3,}|\*{3,}|_{3,})\s*$/.test(l) && !(lines[i - 1] ?? '').trim()) cuts.push(i);
    if (/^#{1,2} /.test(l)) heads.push(i);
  });
  const parts: string[] = [];
  if (cuts.length) { let at = 0; for (const c of [...cuts, lines.length]) { parts.push(lines.slice(at, c).join('\n')); at = c + 1; } } else { let at = 0; for (const h of [...heads.filter((x) => x > 0), lines.length]) { parts.push(lines.slice(at, h).join('\n')); at = h; } }
  const full = parts.map((p) => p.trim()).filter(Boolean);
  return /^#\s/.test(full[0] ?? '') ? full : [`# ${title}`, ...full];
}
export function Present({ id }: { id: string }) {
  const { data, error } = useLoad(() => api<{ pages: Leaf[] }>(`/pages/${id}/branch`), [id]);
  const [at, setAt] = useState(0);
  const p = data?.pages[0];
  const all = useMemo(() => (p ? slides(p.title, p.body) : []), [p]);
  const last = useRef(0); // read by the key handler, which starts before the page has arrived
  last.current = Math.max(0, all.length - 1);
  const step = (by: number) => setAt((x) => Math.min(Math.max(x + by, 0), last.current));
  const box = useRef<HTMLDivElement>(null);
  const leave = () => { if (document.fullscreenElement) void document.exitFullscreen(); go(`/p/${id}`); };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (['Enter', ' '].includes(e.key) && (e.target as HTMLElement).closest('a, button')) return; // it presses that button
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); step(1); }
      if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); step(-1); }
      if (e.key === 'Home') setAt(0);
      if (e.key === 'End') setAt(last.current);
      if (e.key === 'f') void document.documentElement.requestFullscreen?.().catch(() => {});
      if (e.key === 'Escape' && !document.fullscreenElement) leave();
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);
  // Shrinks a crowded slide until it fits.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => { let k = 1; el.style.fontSize = ''; while (el.scrollHeight > el.clientHeight + 2 && k > 0.45) { k -= 0.05; el.style.fontSize = `calc(clamp(18px, 2.5vw, 40px) * ${k})`; } };
    fit();
    const late = [setTimeout(fit, 250), setTimeout(fit, 900)];
    addEventListener('resize', fit);
    return () => { late.forEach(clearTimeout); removeEventListener('resize', fit); };
  }, [at, all]);
  if (error) return <div class="sheet"><p class="error">{error.message}</p></div>;
  if (!p) return null;
  const only = /^# [^\n]+$/.test(all[at] ?? '');
  return (
    <main class={`present ${only ? 'only-title' : ''}`} onClick={(e) => { if (!(e.target as HTMLElement).closest('a, button')) step(1); }}>
      <div class="slide" ref={box} key={at}><Prose body={all[at] ?? ''} links={p.links} /></div>
      <footer><span>{p.title}</span><span aria-live="polite">{at + 1} / {all.length}</span>
        <div class="controls" onMouseDown={(e) => e.preventDefault() /* keeps Space for the next slide after a click */}>
          <IconButton i={ChevronLeft} label={t('Previous slide')} disabled={at === 0} onClick={() => step(-1)} />
          <IconButton i={ChevronRight} label={t('Next slide')} disabled={at >= last.current} onClick={() => step(1)} />
          <button type="button" class="plain" onClick={leave}>{t('Close')}</button>
        </div></footer>
    </main>
  );
}
