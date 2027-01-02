import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import WebSocket from 'ws';
import * as Y from 'yjs';
import * as sync from 'y-protocols/sync';
import * as enc from 'lib0/encoding';
import * as dec from 'lib0/decoding';
import { createApp, type Options } from '../src/server/app.ts';
import { Db } from '../src/server/db.ts';

export interface Who { get: Call; post: Call; put: Call; patch: Call; del: Call; raw: (path: string, init?: RequestInit) => Promise<Response>; cookie: string }
type Call = (path: string, body?: unknown) => Promise<{ status: number; data: any }>;

export async function wiki(opts: Partial<Options> = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'wk-'));
  const db = new Db(dir);
  const app = createApp(db, { publicDir: join(dir, 'none'), version: 'test', ...opts });
  await new Promise<void>((r) => app.server.listen(0, '127.0.0.1', r));
  const base = `http://127.0.0.1:${(app.server.address() as any).port}`;
  const as = (auth: Record<string, string>): Who => {
    const raw = (path: string, init: RequestInit = {}) => fetch(base + path, { redirect: 'manual', ...init, headers: { ...auth, ...(init.headers as any) } });
    const call = (method: string): Call => async (path, body) => {
      const r = await raw(`/api${path}`, { method, ...(body !== undefined ? { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } } : {}) });
      return { status: r.status, data: await r.json().catch(() => null) };
    };
    return { get: call('GET'), post: call('POST'), put: call('PUT'), patch: call('PATCH'), del: call('DELETE'), raw, cookie: auth['cookie'] ?? '' };
  };
  const nobody = as({});
  const session = async (path: string, body: object) => {
    const r = await nobody.raw(`/api${path}`, { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } });
    if (r.status !== 200) throw new Error(`${path}: ${r.status} ${await r.text()}`);
    return as({ cookie: r.headers.get('set-cookie')!.split(';')[0]! });
  };
  const password = 'correct horse battery';
  const owner = await session('/setup', { code: app.setupCode, team: 'Test', name: 'Olga Owner', email: 'olga@example.com', password });
  const invite = async (name: string, role = 'member', email?: string) => {
    const { data } = await owner.post('/invites', { role });
    return session(`/invite/${data.link.split('/').pop()}`, { name, email: email ?? `${name.split(' ')[0]!.toLowerCase()}@example.com`, password });
  };
  const id = async (w: Who) => (await w.get('/me')).data.user.id as string;
  const key = async (w: Who, scope: string) => (await w.post('/keys', { name: scope, scope })).data.key as string;
  const team = (await owner.get('/me')).data.spaces[0].id as string;
  const page = async (w: Who, body: object = {}) => { const r = await w.post('/pages', { space: team, title: 'Page', ...body }); if (r.status !== 200) throw new Error(JSON.stringify(r)); return r.data.id as string; };
  return { app, db, dir, base, as, nobody, session, owner, invite, id, key, team, page, password, stop: async () => { const slow = wholeTables(db); await app.close(); rmSync(dir, { recursive: true, force: true }); if (slow.length) throw new Error(`These read a whole table, so they get slower with every page:\n\n${slow.join('\n\n')}`); } };
}

const LARGE = new Set(['pages', 'texts', 'revisions', 'links', 'old_titles', 'visits', 'files', 'comments', 'notices', 'stamps', 'activity', 'tags', 'stars', 'follows', 'reactions', 'suggestions', 'shares', 'page_people', 'page_groups']);
/** Rare questions that are about everything there is. */
const ABOUT_ALL = [/SELECT count\(\*\) FROM pages WHERE trashed_at IS NULL\) pages/, /^SELECT f\.id, f\.name, p\.title page FROM files/, /FROM activity a .*ORDER BY a\.id DESC LIMIT/s, /^DELETE FROM reactions WHERE user_id/, /SET actor_id = NULL/, /^SELECT detail FROM activity WHERE action = 'person.email'/, /instr\(detail, \?\)/, /^SELECT coalesce\(sum\(size\), 0\) b FROM files/];
/** Asks the database how it would answer each question it was asked, and gives back the ones that go through a large table from start to end. */
export function wholeTables(db: Db): string[] {
  const out: string[] = [];
  for (const sql of db.used) {
    if (!/^\s*(SELECT|WITH|UPDATE|DELETE|INSERT)/i.test(sql) || ABOUT_ALL.some((x) => x.test(sql))) continue;
    const names = new Map([...sql.matchAll(/\b(?:FROM|JOIN|UPDATE|INTO)\s+(\w+)(?:\s+(?:AS\s+)?(?!ON\b|WHERE\b|SET\b|JOIN\b|LEFT\b|CROSS\b|ORDER\b|GROUP\b|LIMIT\b|USING\b|VALUES\b|SELECT\b|UNION\b)(\w+))?/gi)].flatMap((m) => [[m[1]!, m[1]!], [m[2] ?? m[1]!, m[1]!]] as [string, string][]));
    for (const row of db.raw.prepare(`EXPLAIN QUERY PLAN ${sql}`).all() as { detail: string }[]) {
      const m = /^SCAN (\w+)(.*)/.exec(row.detail);
      // Going through an index in order is fine when only the first few rows are wanted.
      if (m && LARGE.has(names.get(m[1]!) ?? '') && !(/USING (COVERING )?INDEX (pages_recent|pages_checks|pages_closed|pages_templates|pages_trash|links_title|notices_waiting|revisions_loose)/.test(m[2]!))) out.push(`${sql.replace(/\s+/g, ' ').slice(0, 600)}\n  -> ${row.detail}`);
    }
  }
  return out;
}

/** A tiny editor client that speaks the same protocol as the browser. Like a browser tab, it can lose its connection and come back with the text it has. */
export class Typist {
  doc = new Y.Doc();
  text = this.doc.getText('body');
  ws!: WebSocket;
  ready!: Promise<void>;
  closed!: Promise<number>;
  saved = 0;
  /** The server said it cannot store anything right now. */
  trouble = false;
  /** The newest of this editor's own keystrokes that the server says are stored. */
  stored = 0;
  constructor(base: string, private page: string, private cookie: string, origin = base) {
    this.doc.on('update', (u: Uint8Array, from: unknown) => { if (from === this || this.ws.readyState !== 1) return; const e = enc.createEncoder(); enc.writeVarUint(e, 0); sync.writeUpdate(e, u); this.ws.send(enc.toUint8Array(e)); });
    this.connect(base, origin);
  }
  connect(base: string, origin = base) {
    const ws = this.ws = new WebSocket(`${base.replace('http', 'ws')}/live/${this.page}`, { headers: { cookie: this.cookie, origin } });
    ws.binaryType = 'arraybuffer';
    this.closed = new Promise((r) => ws.on('close', r));
    this.ready = new Promise((done, fail) => {
      ws.on('error', fail);
      ws.on('unexpected-response', (_q, r) => fail(new Error(`refused ${r.statusCode}`)));
      ws.on('open', () => { const e = enc.createEncoder(); enc.writeVarUint(e, 0); sync.writeSyncStep1(e, this.doc); ws.send(enc.toUint8Array(e)); });
      ws.on('message', (m: ArrayBuffer) => {
        const d = dec.createDecoder(new Uint8Array(m));
        const kind = dec.readVarUint(d);
        if (kind === 3) this.trouble = true;
        if (kind === 2) { this.trouble = false; this.saved++; this.stored = Y.decodeStateVector(dec.readVarUint8Array(d)).get(this.doc.clientID) ?? 0; }
        if (kind !== 0) return;
        const e = enc.createEncoder();
        enc.writeVarUint(e, 0);
        const step = sync.readSyncMessage(d, e, this.doc, this);
        if (enc.length(e) > 1) ws.send(enc.toUint8Array(e));
        if (step === 1) done();
      });
    });
    this.ready.catch(() => {});
  }
  stop() { this.ws.close(); }
}
export const until = async (ok: () => boolean | Promise<boolean>, what: string, ms = 5000) => { const end = Date.now() + ms; while (!(await ok())) { if (Date.now() > end) throw new Error(`Timed out: ${what}`); await new Promise((r) => setTimeout(r, 20)); } };
