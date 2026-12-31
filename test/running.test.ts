import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { type Away, Bucket, Faraway, NO_AWAY, locked, makeKey, unlocked } from '../src/server/away.ts';
import { Copies } from '../src/server/copies.ts';
import { Db } from '../src/server/db.ts';
import { checkCopy } from '../src/server/files.ts';
import { Health } from '../src/server/health.ts';
import * as report from '../src/server/report.ts';
import { Storage } from './storage.ts';
import { type Who, wiki } from './helpers.ts';

type Wiki = Awaited<ReturnType<typeof wiki>>;
const DAY = 86_400_000;
Bucket.patience = 1;

describe('old versions', () => {
  let w: Wiki, sam: Who, page: string;
  before(async () => { w = await wiki(); sam = await w.invite('Sam'); page = await w.page(sam, { title: 'Long life', body: 'start' }); });
  after(() => w.stop());
  const text = (n: number) => `# Plan\n\n${'A line that stays the same. '.repeat(40)}\n\nStep ${n} äöü 日本語 👍`;
  const list = async (before?: number) => (await sam.get(`/pages/${page}/history${before ? `?before=${before}` : ''}`)).data as any[];

  it('packs them small, and reads them as before', async () => {
    for (let i = 1; i <= 130; i++) await sam.put(`/pages/${page}/body`, { body: text(i) });
    const first = await list();
    assert.equal(first.length, 100);
    const rest = await list(first.at(-1)!.id);
    assert.equal(rest.length, 31);
    const all = [...first, ...rest];
    const before = new Map<number, any>();
    for (const v of all) before.set(v.id, (await sam.get(`/pages/${page}/history/${v.id}`)).data);
    assert.equal(await w.app.pages.versions.pack(), 0, 'what is from today stays as it is');
    w.db.raw.exec(`UPDATE revisions SET saved_at = saved_at - ${3 * DAY} WHERE id <> (SELECT max(id) FROM revisions)`);
    assert.equal(await w.app.pages.versions.pack(), 130);
    assert.equal(await w.app.pages.versions.pack(), 0);
    const [plain, packed] = [w.db.raw.prepare('SELECT sum(length(body)) n FROM revisions').get()!['n'], w.db.raw.prepare('SELECT sum(length(body)) n FROM packs').get()!['n']] as number[];
    assert.ok(plain! < 5000 && packed! < 2000, `${plain} and ${packed} bytes for 150,000`);
    for (const v of all) { const now = (await sam.get(`/pages/${page}/history/${v.id}`)).data; assert.deepEqual([now.body, now.before, now.title], [before.get(v.id).body, before.get(v.id).before, 'Long life']); }
    assert.deepEqual((await list()).map((v) => v.size), first.map((v) => v.size));
    assert.equal(w.app.pages.versions.broken(), 0);
    // Going back to one of them works too.
    await sam.post(`/pages/${page}/history/${all[50]!.id}`);
    assert.equal((await sam.get(`/pages/${page}`)).data.body, before.get(all[50]!.id).body);
  });

  it('deletes one for good, so nothing of it is left on the disk', async () => {
    const secret = 'hunter2-SECRET-passphrase';
    const other = await w.page(sam, { title: 'Keys', body: 'nothing' });
    await sam.put(`/pages/${other}/body`, { body: `the key is ${secret}` });
    for (let i = 0; i < 25; i++) await sam.put(`/pages/${other}/body`, { body: `safe ${i}` });
    const hist = () => sam.get(`/pages/${other}/history`).then((r) => r.data as any[]);
    const bad = (await hist()).at(-2)!;
    const onDisk = () => ['wiki.db', 'wiki.db-wal'].some((f) => existsSync(join(w.dir, f)) && readFileSync(join(w.dir, f)).includes(secret));
    assert.ok(onDisk());
    assert.equal((await sam.del(`/pages/${other}/history/${bad.id}`)).status, 403, 'only for people who manage the space');
    assert.equal((await w.owner.del(`/pages/${other}/history/${(await hist())[0]!.id}`)).status, 400, 'not the newest');
    assert.equal((await w.owner.del(`/pages/${page}/history/${bad.id}`)).status, 404, 'not through another page');
    assert.equal((await w.owner.del(`/pages/${other}/history/${bad.id}`)).status, 200);
    assert.equal((await sam.get(`/pages/${other}/history/${bad.id}`)).status, 404);
    assert.ok(!onDisk());
    // The same for one that was packed already.
    await sam.put(`/pages/${other}/body`, { body: 'once more' });
    w.db.raw.exec(`UPDATE revisions SET saved_at = saved_at - ${3 * DAY}`);
    assert.ok(await w.app.pages.versions.pack() >= 25);
    const packed = (await hist())[5]!;
    assert.equal((await w.owner.del(`/pages/${other}/history/${packed.id}`)).status, 200);
    assert.equal((await sam.get(`/pages/${other}/history/${packed.id}`)).status, 404);
    assert.equal(w.app.pages.versions.broken(), 0);
    assert.equal((await sam.get(`/pages/${other}/history/${(await hist())[4]!.id}`)).status, 200);
  });
});

describe('a trash that empties itself', () => {
  it('deletes what has been there long enough, with its files, and nothing else', async (t) => {
    const w = await wiki();
    t.after(w.stop);
    const add = async (title: string, parent?: string) => w.page(w.owner, { title, ...(parent ? { parent } : {}) });
    const [old, fresh, kept] = [await add('Old'), await add('Fresh'), await add('Kept')];
    const inside = await add('Inside old', old);
    const apart = await add('Trashed earlier on its own', old);
    const file = (await (await w.owner.raw(`/api/pages/${inside}/files?name=a.txt`, { method: 'POST', body: 'x' })).json()).url.split('/')[2];
    for (const p of [apart, old, fresh]) await w.owner.del(`/pages/${p}`);
    const age = (id: string, days: number) => w.db.raw.exec(`UPDATE pages SET trashed_at = trashed_at - ${days * DAY} WHERE trash_root = '${id}'`);
    age(old, 31); age(fresh, 29); age(apart, 5);
    assert.deepEqual(w.app.pages.emptyTrash(30), [file]);
    const left = w.db.raw.prepare('SELECT title FROM pages WHERE id IN (?, ?, ?, ?, ?) ORDER BY title').all(old, fresh, kept, inside, apart).map((p) => p['title']);
    assert.deepEqual(left, ['Fresh', 'Kept', 'Trashed earlier on its own']);
    assert.equal((await w.owner.put('/admin/rules', { trashDays: 30 })).status, 200);
    assert.equal((await w.owner.get('/admin')).data.rules.trashDays, 30);
    await w.owner.put('/admin/rules', { trashDays: 7 });
    assert.equal((await w.owner.get('/admin')).data.rules.trashDays, 0, 'only the choices there are');
  });
});

describe('emptying the trash of a space', () => {
  it('deletes what this person may delete and has seen, with its files, and writes that down', async (t) => {
    const w = await wiki();
    t.after(w.stop);
    const sam = await w.invite('Sam');
    const add = async (title: string, parent?: string) => w.page(w.owner, { title, ...(parent ? { parent } : {}) });
    const upload = async (page: string) => join(w.dir, 'files', (await (await w.owner.raw(`/api/pages/${page}/files?name=a.txt`, { method: 'POST', body: page })).json()).url.split('/')[2]);
    const [old, lone, closed, kept] = [await add('Old'), await add('Lone'), await add('Closed'), await add('Kept')];
    const inside = await add('Inside old', old);
    const files = { inside: await upload(inside), closed: await upload(closed), kept: await upload(kept) };
    // Sam can read this one, but not change it.
    assert.equal((await w.owner.put(`/pages/${closed}/limits`, { closed: 1, people: [] })).status, 200);
    for (const p of [old, lone, closed]) assert.equal((await w.owner.del(`/pages/${p}`)).status, 200);
    const other = (await w.owner.post('/spaces', { name: 'Other' })).data.id;
    const elsewhere = await w.page(w.owner, { space: other, title: 'Elsewhere' });
    await w.owner.del(`/pages/${elsewhere}`);
    const trash = async (who: Who, space = w.team) => (await who.get(`/spaces/${space}/trash`)).data.map((p: any) => p.title).sort();
    assert.deepEqual(await trash(sam), ['Lone', 'Old']);

    // A page that went into the trash after Sam looked at the list stays.
    const seen = (await sam.get(`/spaces/${w.team}/trash`)).data[0].at;
    const late = await add('Late');
    await w.owner.del(`/pages/${late}`);
    w.db.raw.exec(`UPDATE pages SET trashed_at = ${seen + 1} WHERE id = '${late}'`);
    assert.equal((await sam.del(`/spaces/${w.team}/trash?until=${seen}`)).status, 200);
    assert.deepEqual(await trash(w.owner), ['Closed', 'Late']);
    assert.deepEqual([files.inside, files.closed, files.kept].map((f) => existsSync(f)), [false, true, true]);
    assert.equal((await w.owner.get(`/pages/${kept}`)).status, 200);

    // The owner may delete the rest. A name that not everyone may see is not in the activity list.
    assert.equal((await w.owner.del(`/spaces/${w.team}/trash`)).status, 200);
    assert.deepEqual(await trash(w.owner), []);
    assert.deepEqual(await trash(w.owner, other), ['Elsewhere'], 'another space keeps its trash');
    assert.ok(!existsSync(files.closed));
    const list = (await w.owner.get('/activity?action=page.erased')).data.map((a: any) => `${a.who}: ${a.detail}`).sort();
    assert.deepEqual(list, ['Olga Owner: Closed', 'Olga Owner: Late', 'Sam: Lone', 'Sam: Old']);
    assert.equal((await w.owner.del(`/spaces/${w.team}/trash`)).status, 200, 'nothing left to do');
  });
  it('is not for guests, keys, or people who can only read', async (t) => {
    const w = await wiki();
    t.after(w.stop);
    const space = (await w.owner.post('/spaces', { name: 'Read only', teamRole: 'view' })).data.id;
    const page = await w.page(w.owner, { space, title: 'Stays' });
    await w.owner.del(`/pages/${page}`);
    const [sam, gus, key] = [await w.invite('Sam'), await w.invite('Gus', 'guest'), w.as({ authorization: `Bearer ${await w.key(w.owner, 'write')}` })];
    await sam.del(`/spaces/${space}/trash`);
    assert.equal((await gus.del(`/spaces/${space}/trash`)).status, 404);
    assert.equal((await key.del(`/spaces/${space}/trash`)).status, 403);
    assert.equal((await w.nobody.del(`/spaces/${space}/trash`)).status, 401);
    assert.equal((await w.owner.get(`/spaces/${space}/trash`)).data.length, 1);
  });
});

describe('watching over it', () => {
  it('has numbers for Prometheus, only for whoever has the key', async (t) => {
    const closed = await wiki();
    t.after(closed.stop);
    assert.equal((await closed.nobody.raw('/metrics')).status, 404);
    const w = await wiki({ metricsKey: 'watch-me' });
    t.after(w.stop);
    const page = await w.page(w.owner, { title: 'Counted "page"' });
    await w.owner.get(`/pages/${page}`);
    await w.owner.get(`/pages/${page}`);
    await w.owner.get('/pages/doesnotexist');
    assert.equal((await w.nobody.raw('/metrics')).status, 401);
    assert.equal((await w.owner.raw('/metrics')).status, 401, 'signing in is not enough');
    const r = await w.as({ authorization: 'Bearer watch-me' }).raw('/metrics');
    assert.match(r.headers.get('content-type')!, /^text\/plain; version=0\.0\.4/);
    const text = await r.text();
    for (const line of text.trim().split('\n')) assert.match(line, /^(# (HELP|TYPE) wikeep_\w+ .+|wikeep_\w+(\{(\w+="([^"\\\n]|\\.)*",?)+\})? -?\d+(\.\d+)?(e[+-]?\d+)?)$/i, line);
    assert.match(text, /wikeep_requests_total\{method="GET",route="\/api\/pages\/:id",status="2xx"\} 2\n/);
    assert.match(text, /wikeep_requests_total\{method="GET",route="\/api\/pages\/:id",status="4xx"\} 1\n/);
    assert.match(text, /wikeep_saving_ok 1\n/);
    assert.ok(!text.includes(page) && !text.includes('Counted'), 'nothing about single pages');
  });

  it('tells admins what needs a look, and nobody else', async (t) => {
    const w = await wiki();
    t.after(w.stop);
    const sam = await w.invite('Sam');
    assert.equal((await sam.get('/admin/health')).status, 403);
    const state = async () => { const h = (await w.owner.get('/admin/health')).data; return { ...h, by: Object.fromEntries(h.checks.map((c: any) => [c.id, c])) }; };
    let h = await state();
    assert.deepEqual([h.by.saving.state, h.by.copies.state, h.by.https, h.by.twostep.n], ['ok', 'warn', undefined, 1]);
    assert.ok(h.facts.sizes.db > 0 && h.facts.disk.free > 0 && h.facts.started <= Date.now());
    await w.owner.put('/admin/copies', { daily: true, keep: 2 });
    await w.owner.put('/admin/copynow', {});
    await w.owner.put('/admin/base', { base: 'http://wiki.example.com' });
    await w.nobody.raw('/healthz', { headers: { 'x-forwarded-for': '1.2.3.4' } });
    h = await state();
    assert.deepEqual([h.by.copies.state, h.by.https.state, h.by.proxy.state], ['ok', 'warn', 'warn']);
    // The disk stops working.
    w.db.raw.exec('CREATE TEMP TRIGGER full BEFORE UPDATE ON texts BEGIN SELECT RAISE(FAIL, \'database or disk is full\'); END');
    const page = await w.page(w.owner, { body: 'a' });
    assert.equal((await w.owner.put(`/pages/${page}/body`, { body: 'b' })).status, 507);
    w.db.raw.exec('DROP TRIGGER temp.full');
  });

  it('gives an unexpected error a number that is in the log too', async (t) => {
    const w = await wiki();
    t.after(w.stop);
    const said: string[] = [];
    const was = console.error;
    console.error = (...a: unknown[]) => { said.push(a.map((x) => (x instanceof Error ? x.stack : String(x))).join(' ')); };
    t.after(() => { console.error = was; });
    w.app.pages.home = () => { throw new Error('surprise'); };
    const r = await w.owner.get('/home');
    console.error = was;
    assert.equal(r.status, 500);
    assert.match(r.data.ref, /^[0-9a-f]{6}$/);
    assert.ok(!JSON.stringify(r.data).includes('surprise'));
    assert.ok(said.some((l) => l.includes(r.data.ref) && l.includes('GET /api/home') && l.includes('Error: surprise')));
    assert.equal(report.problems[0]!.text, `GET /api/home did not work (${r.data.ref}).`);
    assert.equal((await w.owner.get('/admin/health')).data.problems[0].text, report.problems[0]!.text);
  });

  it('hears about new versions only when asked to', async (t) => {
    const w = await wiki({ version: '0.3.0' });
    t.after(w.stop);
    const asked: string[] = [];
    let tag = 'v0.10.1';
    const github = createServer((req, res) => { asked.push(JSON.stringify(req.headers)); res.end(JSON.stringify({ tag_name: tag, html_url: `https://github.com/uniqueopensource/wikeep/releases/tag/${tag}` })); });
    await new Promise<void>((r) => github.listen(0, '127.0.0.1', r));
    t.after(() => github.close());
    const h = new Health({ db: w.db, live: w.app.live, copies: new Copies(w.db), version: '0.3.0' } as any);
    const at = `http://127.0.0.1:${(github.address() as any).port}`;
    await h.askForUpdate(at);
    assert.equal(asked.length, 0, 'it is off');
    w.db.setSetting('updates', '1');
    await h.askForUpdate(at);
    assert.ok(!/test|olga|127\.0\.0\.1:\d+\/p/i.test(asked[0]!.replace(/"host":"[^"]*"/, '')), 'nothing about the wiki goes along');
    const now = (await w.owner.get('/admin/health')).data;
    assert.deepEqual([now.updates.on, now.updates.latest.version, now.checks.find((c: any) => c.id === 'update').text], [true, '0.10.1', '0.10.1']);
    tag = 'v0.2.9';
    await h.askForUpdate(at);
    assert.equal((await w.owner.get('/admin/health')).data.updates.latest, null, 'an older one is no news');
  });

  it('lets a slow upload take its time', async (t) => {
    const w = await wiki();
    t.after(w.stop);
    assert.equal(w.app.server.requestTimeout, 0);
    assert.ok(w.app.server.keepAliveTimeout > 75_000 && w.app.server.headersTimeout > w.app.server.keepAliveTimeout);
  });
});

describe('copies in cloud storage', () => {
  let w: Wiki, s: Storage, settings: Away;
  const dirs: string[] = [];
  const folder = () => { const d = mkdtempSync(join(tmpdir(), 'wk-away-')); dirs.push(d); return join(d, 'copy'); };
  before(async () => {
    w = await wiki();
    s = await new Storage().start();
    settings = { ...NO_AWAY, on: true, endpoint: s.endpoint, region: 'eu-test-1', bucket: 'copies', folder: 'our wiki/ü+1', keyId: s.keyId, secret: s.secret, keep: 2 };
  });
  after(async () => { await s.stop(); await w.stop(); for (const d of dirs) rmSync(d, { recursive: true, force: true }); });
  const upload = async (body: string | Buffer, name = 'a.txt') => { const p = await w.page(w.owner, { title: name }); return { page: p, file: (await (await w.owner.raw(`/api/pages/${p}/files?name=${name}`, { method: 'POST', body: body as BodyInit })).json()).url.split('/')[2] as string }; };
  const day = (name: string) => { const [c] = new Copies(w.db).list(); return { from: join(w.dir, 'backups', c!.name), name }; };

  it('says what is wrong before it is saved', async () => {
    const put = (more: object) => w.owner.put('/admin/away', { ...settings, ...more });
    assert.match((await put({ secret: 'wrong' })).data.error, /403 SignatureDoesNotMatch/);
    assert.match((await put({ bucket: 'other' })).data.error, /no bucket called other/);
    assert.match((await put({ endpoint: 'http://127.0.0.1:1' })).data.error, /does not answer/);
    assert.equal((await put({ keyId: '' })).status, 400);
    assert.equal((await w.owner.get('/admin')).data.away.on, false);
    const admin = await w.invite('Ann', 'admin');
    assert.equal((await admin.put('/admin/away', settings)).status, 403, 'whoever sets this can read everything');
  });

  it('sends a copy, and brings it back whole on another computer', async () => {
    const big = Buffer.alloc(40 * 1024 * 1024, 'large file ');
    const [a, b] = [await upload('small'), await upload(big, 'big.bin')];
    assert.equal((await w.owner.put('/admin/away', settings)).status, 200);
    const seen = (await w.owner.get('/admin')).data;
    assert.ok(!JSON.stringify(seen).includes(s.secret) && seen.away.secretSet);
    assert.equal((await w.owner.put('/admin/copynow', {})).status, 200);
    assert.ok((await w.owner.get('/admin')).data.copies.away.at > 0);
    const h = (await w.owner.get('/admin/health')).data.checks.find((c: any) => c.id === 'away');
    assert.equal(h.state, 'ok');
    assert.ok(s.asked.some((x) => /partNumber=3/.test(x)), 'a large file goes in parts');
    const to = folder();
    const got = await new Faraway(settings).fetch(to);
    assert.equal(got.files, 2);
    assert.equal(readFileSync(join(to, 'files', a.file), 'utf8'), 'small');
    assert.ok(readFileSync(join(to, 'files', b.file)).equals(big));
    assert.ok(checkCopy(to).pages >= 2);
    const again = new Db(to);
    assert.equal(again.get<any>('SELECT title FROM pages WHERE id = ?', a.page).title, 'a.txt');
    again.close();
    // Nothing is sent twice.
    s.asked.length = 0;
    await w.owner.put('/admin/copynow', {});
    assert.ok(!s.asked.some((x) => /^(PUT|POST).*\/files\//.test(x)));
  });

  it('carries on after hiccups, and says so when it cannot', async () => {
    s.broken = { status: 503, times: 3 };
    assert.equal((await w.owner.put('/admin/copynow', {})).status, 200);
    s.broken = { status: 503, times: 1000 };
    const r = await w.owner.put('/admin/copynow', {});
    assert.match(r.data.error, /does not answer/);
    const h = (await w.owner.get('/admin/health')).data.checks.find((c: any) => c.id === 'away');
    assert.deepEqual([h.state, /does not answer/.test(h.text)], ['bad', true]);
    s.broken = null;
    await w.owner.put('/admin/copynow', {});
    assert.equal((await w.owner.get('/admin/health')).data.checks.find((c: any) => c.id === 'away').state, 'ok');
    assert.equal(s.open, 0, 'no half upload is left that someone would pay for');
  });

  it('keeps as many as it should, and only the files they need', async () => {
    const far = new Faraway(settings);
    const wikiId = w.db.setting('wiki')!;
    const gone = await upload('soon gone', 'gone.txt');
    await w.owner.put('/admin/copynow', {});
    const { from } = day('');
    for (const name of ['2020-01-01', '2020-01-02']) await far.send(from, name, wikiId);
    // Yesterday's upload was cut off in the middle.
    s.things.set('our wiki/ü+1/2019-12-31/wiki.db.gz', Buffer.from('half'));
    await w.owner.del(`/pages/${gone.page}`);
    await w.owner.del(`/pages/${gone.page}/forever`);
    const today = (await far.copies())[0]!.name;
    await w.owner.put('/admin/copynow', {});
    assert.deepEqual((await far.copies()).map((c) => c.name), [today, '2020-01-02']);
    const keys = [...s.things.keys()];
    assert.ok(!keys.some((k) => /2020-01-01|2019-12-31/.test(k)));
    assert.ok(keys.includes(`our wiki/ü+1/files/${gone.file}`), 'the copy from the 2nd still needs it');
    for (const name of ['2030-01-01', '2030-01-02']) await far.send(day('').from, name, wikiId);
    assert.ok(![...s.things.keys()].some((k) => k.endsWith(gone.file)), 'now nobody does');
    assert.equal((await far.fetch(folder())).name, '2030-01-02');
    await assert.rejects(far.fetch(folder(), '1999-01-01'), /There is no copy from 1999-01-01/);
  });

  it('never mixes the copies of two wikis', async () => {
    const other = await wiki();
    try { assert.match((await other.owner.put('/admin/away', settings)).data.error, /holds the copies of another wiki/); } finally { await other.stop(); }
  });

  it('can lock everything with a passphrase, which nothing opens without', async () => {
    const mine = { ...settings, folder: 'locked', phrase: 'a long passphrase' };
    assert.match((await w.owner.put('/admin/away', { ...mine, phrase: 'short' })).data.error, /at least 10/);
    assert.equal((await w.owner.put('/admin/away', mine)).status, 200);
    const page = await w.page(w.owner, { title: 'Hidden title', body: 'hidden words' });
    await upload('hidden file');
    await w.owner.put('/admin/copynow', {});
    const theirs = [...s.things].filter(([k]) => k.startsWith('locked/'));
    assert.ok(theirs.length > 4);
    for (const [k, v] of theirs) assert.ok(!v.includes('hidden') && (k.endsWith('.json') || v.subarray(0, 4).toString() === 'WKC1'), k);
    await assert.rejects(new Faraway({ ...mine, phrase: '' }).fetch(folder()), /is locked/);
    await assert.rejects(new Faraway({ ...mine, phrase: 'another passphrase' }).fetch(folder()), /not the passphrase/);
    const to = folder();
    await new Faraway(mine).fetch(to);
    const db = new Db(to);
    assert.equal(db.get<any>('SELECT x.body FROM pages p JOIN texts x ON x.n = p.n WHERE p.id = ?', page).body, 'hidden words');
    db.close();
    // The same passphrase does not send files again. Another one has to.
    s.asked.length = 0;
    await w.owner.put('/admin/copynow', {});
    assert.ok(!s.asked.some((x) => /^PUT.*\/files-/.test(x)));
    // Someone changes a file in the storage.
    const [k, v] = theirs.find(([x]) => /\/files-/.test(x))!;
    const bad = Buffer.from(v);
    bad[bad.length - 20]! ^= 1;
    s.things.set(k, bad);
    await assert.rejects(new Faraway(mine).fetch(folder()), /damaged/);
    s.things.set(k, v);
  });

  it('notices pieces that are cut off, swapped or changed', async () => {
    const { key } = makeKey('some passphrase');
    async function* give(b: Buffer, step = 100_000) { for (let i = 0; i < b.length; i += step) yield b.subarray(i, i + step); }
    const all = async (from: AsyncIterable<Buffer>) => { const x: Buffer[] = []; for await (const c of from) x.push(c); return Buffer.concat(x); };
    const MB = 1024 * 1024;
    for (const size of [0, 1, MB - 1, MB, MB + 1, 3 * MB, 3 * MB + 5]) {
      const plain = Buffer.alloc(size, 'abc ');
      const shut = await all(locked(give(plain), key));
      assert.ok((await all(unlocked(give(shut, 77_777), key))).equals(plain), `${size}`);
      if (size > MB) {
        const piece = MB + 16;
        await assert.rejects(all(unlocked(give(shut.subarray(0, 12 + piece)), key)), /damaged|missing/, 'cut off');
        const swapped = Buffer.concat([shut.subarray(0, 12), shut.subarray(12 + piece, 12 + 2 * piece), shut.subarray(12, 12 + piece), shut.subarray(12 + 2 * piece)]);
        if (size >= 3 * MB) await assert.rejects(all(unlocked(give(swapped), key)), /damaged/, 'swapped');
      }
    }
    await assert.rejects(all(unlocked(give(Buffer.from('something else entirely')), key)), /does not look like/);
  });
});
