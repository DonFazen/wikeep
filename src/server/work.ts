import { type Access, type Actor, Fail, type PageRow, type People, type User, log, notFound } from './core.ts';
import { type Db, LIST } from './db.ts';
import { type Pages, unindexed } from './pages.ts';
import { tasksIn } from '../shared/text.ts';

// What people have to do: tasks they were given on some page, and pages they were asked to read. And what the wiki could do better.

const DAY = 86_400_000;
const clocks = new Map<string, Intl.DateTimeFormat>();
const clock = (zone: string) => {
  let c = clocks.get(zone);
  if (!c) clocks.set(zone, c = new Intl.DateTimeFormat('en', { timeZone: zone || undefined, year: 'numeric', month: '2-digit', day: '2-digit' }));
  return c;
};
export const knownZone = (zone: unknown): zone is string => { try { return typeof zone === 'string' && !!clock(zone); } catch { return false; } };
/** Which day it is in a time zone, like 2027-02-28. Someone without one gets the zone of the server. */
export const dayIn = (zone: string, now = Date.now()) => {
  const p = Object.fromEntries(clock(knownZone(zone) ? zone : '').formatToParts(now).map((x) => [x.type, x.value]));
  return `${p['year']}-${p['month']}-${p['day']}`;
};
interface Who { all: boolean; people: string[]; groups: string[] }
interface Ask { page_id: string; user_id: string | null; at: number; who: string; note: string }

export class Work {
  constructor(private db: Db, private access: Access, private pages: Pages, private people: People) {
    pages.finder.indexed = (id, body) => this.note(id, body);
    pages.asked = (actor, id) => this.askFor(actor.user, id);
  }

  // ---------- tasks ----------

  private today(userId: string, now = Date.now()) { return dayIn(this.db.get<{ zone: string }>('SELECT zone FROM users WHERE id = ?', userId)?.zone ?? '', now); }

  /** Remembers the tasks of a page that name a person or a day. The page itself stays the only place where they are kept. */
  private note(id: string, body: string) {
    const had = this.db.all<any>('SELECT at, user_id, text, done, due, told, made FROM tasks WHERE page_id = ? ORDER BY at, user_id', id);
    const now = Date.now();
    const page = this.db.get<{ updated_at: number; updated_via: string }>('SELECT updated_at, updated_via FROM pages WHERE id = ?', id);
    // What was written long ago, or came with an import, is no news to anybody.
    const fresh = !!page && page.updated_via !== 'import' && now - page.updated_at < 600_000;
    const found = tasksIn(body).slice(0, 500).flatMap((t) => {
      const who = t.text.includes('@') ? this.pages.mentioned(t.text) : [];
      return who.length ? who.map((user) => ({ ...t, user })) : t.due ? [{ ...t, user: '' }] : [];
    }).sort((a, b) => a.at - b.at || (a.user < b.user ? -1 : 1));
    if (had.length === found.length && had.every((h, i) => { const f = found[i]!; return h.at === f.at && h.user_id === f.user && h.text === f.text && !!h.done === f.done && h.due === f.due; })) return;
    this.db.run('DELETE FROM tasks WHERE page_id = ?', id);
    for (const f of found) {
      const before = had.find((h) => h.user_id === f.user && h.text === f.text) ?? had.find((h) => h.user_id === f.user && h.at === f.at && h.told > 0);
      const told = before ? (before.told === 2 && before.due !== f.due ? 1 : before.told) : fresh ? 0 : f.due && f.due < this.today(f.user, now) ? 2 : 1;
      this.db.run('INSERT OR IGNORE INTO tasks (page_id, at, user_id, text, done, due, told, made) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', id, f.at, f.user, f.text, f.done ? 1 : 0, f.due, told, before?.text === f.text ? before.made : now);
    }
  }

  tasks(actor: Actor, o: { who?: string; done?: boolean; space?: string } = {}) {
    const can = this.access.filter(actor.user);
    const everyone = o.who === 'all';
    const rows = this.db.all<any>(`SELECT t.page_id page, t.at, t.text, t.done, t.due, t.user_id who, p.title, p.icon, p.space_id, p.guard, p.lock, s.name space
      FROM tasks t ${everyone ? 'INDEXED BY tasks_open' : ''} CROSS JOIN pages p ON p.id = t.page_id CROSS JOIN spaces s ON s.id = p.space_id
      WHERE ${everyone ? '' : 't.user_id = ? AND '}t.done = ? AND p.trashed_at IS NULL AND p.is_template = 0 ${o.space ? 'AND p.space_id = ? ' : ''}AND ${unindexed(can.sql)}
      ORDER BY t.due IS NULL, t.due ${o.done ? 'DESC' : ''}, t.page_id, t.at LIMIT 400`, ...(everyone ? [] : [actor.user.id]), o.done ? 1 : 0, ...(o.space ? [o.space] : []), ...can.args);
    const out: any[] = [];
    for (const r of rows) {
      const u = r.who && this.people.byId(r.who);
      const who = u ? [{ id: u.id, name: u.name, color: u.color }] : [];
      const last = out.find((x) => x.page === r.page && x.at === r.at);
      if (last) { last.who.push(...who); continue; }
      out.push({ page: r.page, at: r.at, text: r.text, done: !!r.done, due: r.due, title: r.title, icon: r.icon, space: r.space, who, canEdit: this.access.level(actor.user, r) >= 2 });
    }
    return out;
  }
  /** Open tasks that are due today or late, for the number in the sidebar. */
  due(user: User) {
    const can = this.access.filter(user);
    return this.db.get<{ c: number }>(`SELECT count(*) c FROM tasks t CROSS JOIN pages p ON p.id = t.page_id WHERE t.user_id = ? AND t.done = 0 AND t.due <= ? AND p.trashed_at IS NULL AND p.is_template = 0 AND ${unindexed(can.sql)}`, user.id, this.today(user.id), ...can.args)!.c;
  }
  /** Tells people about tasks they were given, once the words have not changed for a minute, and again when the day has come. */
  tell(now = Date.now()) {
    const PAGE = 'p.id, p.space_id, p.guard, p.lock, p.updated_by, p.trashed_at, p.is_template';
    const news = this.db.all<any>(`SELECT t.page_id, t.at, t.user_id, ${PAGE} FROM tasks t INDEXED BY tasks_new CROSS JOIN pages p ON p.id = t.page_id WHERE t.told = 0 AND t.done = 0 AND t.user_id <> '' AND t.made < ? LIMIT 200`, now - 60_000);
    // The day comes first at UTC+14. Everybody else is told when it has come to them.
    const late = this.db.all<any>(`SELECT t.page_id, t.at, t.user_id, t.due, u.zone, ${PAGE} FROM tasks t INDEXED BY tasks_due CROSS JOIN pages p ON p.id = t.page_id CROSS JOIN users u ON u.id = t.user_id WHERE t.done = 0 AND t.due IS NOT NULL AND t.due <= ? AND t.told < 2`, dayIn('UTC', now + 14 * 3_600_000)).filter((r) => r.due <= dayIn(r.zone, now)).slice(0, 200);
    const said = new Set<string>();
    const say = (rows: any[], kind: string, told: number) => {
      for (const r of rows) {
        this.db.run('UPDATE tasks SET told = ? WHERE page_id = ? AND at = ? AND user_id = ?', told, r.page_id, r.at, r.user_id);
        const key = `${kind} ${r.user_id} ${r.page_id}`;
        if (said.has(key) || r.trashed_at || r.is_template || (kind === 'task' && r.user_id === r.updated_by) || !this.pages.canOpen(r.user_id, r)) continue;
        said.add(key);
        this.pages.tell(r.user_id, kind, r.page_id, kind === 'task' ? r.updated_by : null);
      }
    };
    if (news.length || late.length) this.db.tx(() => { say(news, 'task', 1); say(late, 'taskdue', 2); });
  }

  // ---------- pages people were asked to read ----------

  private includes(a: Ask, user: User): boolean {
    if (user.id === a.user_id) return false;
    const who = JSON.parse(a.who) as Who;
    return who.all || who.people.includes(user.id) || (who.groups.length > 0 && !!this.db.get(`SELECT 1 FROM group_members WHERE user_id = ? AND group_id IN ${LIST}`, user.id, JSON.stringify(who.groups)));
  }
  private audience(a: Ask, page: PageRow): User[] {
    const who = JSON.parse(a.who) as Who;
    const ids = who.all ? this.db.all<{ id: string }>('SELECT id FROM users WHERE disabled = 0').map((u) => u.id) : [...new Set([...who.people, ...this.db.all<{ user_id: string }>(`SELECT DISTINCT user_id FROM group_members WHERE group_id IN ${LIST}`, JSON.stringify(who.groups)).map((m) => m.user_id)])];
    return ids.map((id) => this.people.byId(id)).filter((u): u is User => !!u && !u.disabled && u.id !== a.user_id && this.access.level(u, page) >= 1);
  }
  private find(id: string) { return this.db.get<Ask>('SELECT * FROM asks WHERE page_id = ?', id); }
  /** What this person should know about it, for the top of the page. */
  askFor(user: User, id: string) {
    const a = this.find(id);
    if (!a) return null;
    const by = a.user_id && this.people.byId(a.user_id);
    const done = this.db.get<{ at: number }>('SELECT at FROM confirms WHERE page_id = ? AND user_id = ?', id, user.id)?.at ?? 0;
    return { at: a.at, note: a.note, by: by ? { id: by.id, name: by.name, color: by.color } : null, mine: this.includes(a, user), done: done >= a.at ? done : null };
  }
  ask(actor: Actor, id: string, input: any, ip: string) {
    const page = this.access.page(actor, id, 2);
    if (actor.scope !== 'full') throw new Fail(403, 'Access keys cannot do that. Sign in instead.');
    if (input === null) { this.db.run('DELETE FROM asks WHERE page_id = ?', id); this.pages.emit({ type: 'page', page: id }); return; }
    const list = (v: unknown) => (Array.isArray(v) ? v.map(String).slice(0, 500) : []);
    const who: Who = { all: input.all === true, people: list(input.people), groups: list(input.groups) };
    if (!who.all && !who.people.length && !who.groups.length) throw new Fail(400, 'Choose who should read it.');
    const a: Ask = { page_id: id, user_id: actor.user.id, at: Date.now(), who: JSON.stringify(who), note: String(input.note ?? '').replace(/\s+/g, ' ').trim().slice(0, 300) };
    const people = this.audience(a, page);
    if (!people.length) throw new Fail(400, 'None of them can open this page.');
    this.db.tx(() => {
      this.db.run('INSERT INTO asks (page_id, user_id, at, who, note) VALUES (?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET user_id = excluded.user_id, at = excluded.at, who = excluded.who, note = excluded.note', id, a.user_id, a.at, a.who, a.note);
      for (const u of people) this.pages.tell(u.id, 'read', id, actor.user.id);
      log(this.db, actor, 'page.asked', this.pages.publicName(page), ip);
    });
    this.pages.emit({ type: 'page', page: id });
  }
  confirm(actor: Actor, id: string) {
    this.access.page(actor, id);
    if (actor.scope !== 'full') throw new Fail(403, 'Access keys cannot do that. Sign in instead.');
    const a = this.find(id);
    if (!a || !this.includes(a, actor.user)) throw notFound('That request');
    this.db.run('INSERT INTO confirms (page_id, user_id, at) VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET at = excluded.at', id, actor.user.id, Date.now());
  }
  /** Who has read it and who has not. For people who can edit the page. */
  readers(actor: Actor, id: string) {
    const page = this.access.page(actor, id, 2);
    const a = this.find(id);
    if (!a) return null;
    const done = new Map(this.db.all<{ user_id: string; at: number }>('SELECT user_id, at FROM confirms WHERE page_id = ? AND at >= ?', id, a.at).map((c) => [c.user_id, c.at]));
    const people = this.audience(a, page).map((u) => ({ id: u.id, name: u.name, color: u.color, at: done.get(u.id) ?? null })).sort((x, y) => (x.at === null ? 0 : 1) - (y.at === null ? 0 : 1) || x.name.localeCompare(y.name));
    return { ...JSON.parse(a.who) as Who, note: a.note, at: a.at, people };
  }
  /** Pages that wait for this person. Someone who joins later sees what everybody was asked to read. */
  toRead(user: User) {
    const can = this.access.filter(user);
    return this.db.all<any>(`SELECT a.*, p.title, p.icon, s.name space FROM asks a CROSS JOIN pages p ON p.id = a.page_id CROSS JOIN spaces s ON s.id = p.space_id LEFT JOIN confirms c ON c.page_id = a.page_id AND c.user_id = ?
      WHERE p.trashed_at IS NULL AND (c.at IS NULL OR c.at < a.at) AND ${unindexed(can.sql)} ORDER BY a.at LIMIT 200`, user.id, ...can.args)
      .filter((a) => this.includes(a, user)).slice(0, 20).map((a) => ({ id: a.page_id, title: a.title, icon: a.icon, space: a.space, at: a.at, by: this.people.byId(a.user_id)?.name ?? '' }));
  }

  // ---------- what could be better ----------

  /** Someone looked for this and found nothing. Kept without their name. */
  missed(q: string) {
    const text = q.replace(/\s+/g, ' ').trim().slice(0, 80);
    if (text.length < 3 || text.startsWith('#')) return;
    this.db.tx(() => {
      this.db.run('INSERT INTO misses (q, n, at) VALUES (?, 1, ?) ON CONFLICT DO UPDATE SET n = n + 1, at = excluded.at', text, Date.now());
      this.db.run('DELETE FROM misses WHERE q NOT IN (SELECT q FROM misses ORDER BY at DESC LIMIT 500)');
    });
  }
  insights(actor: Actor, space: string, now = Date.now()) {
    this.access.needSpace(actor, space, 2);
    const can = this.access.filter(actor.user);
    const see = unindexed(can.sql);
    const month = now - 30 * DAY;
    const half = now - 182 * DAY;
    const ROW = "p.id, p.title, p.icon, p.updated_at at";
    const n = (sql: string, ...args: any[]) => this.db.get<{ c: number }>(sql, ...args)!.c;
    const admin = actor.user.role === 'owner' || actor.user.role === 'admin';
    return {
      pages: n(`SELECT count(*) c FROM pages p WHERE p.space_id = ? AND p.trashed_at IS NULL AND ${see}`, space, ...can.args),
      readers: n('SELECT count(DISTINCT v.user_id) c FROM pages p CROSS JOIN visits v ON v.page_id = p.id WHERE p.space_id = ? AND v.at > ?', space, month),
      changed: n(`SELECT count(*) c FROM pages p WHERE p.space_id = ? AND p.trashed_at IS NULL AND p.updated_at > ? AND ${see}`, space, month, ...can.args),
      popular: this.db.all(`SELECT ${ROW}, count(*) people FROM pages p CROSS JOIN visits v ON v.page_id = p.id WHERE p.space_id = ? AND p.trashed_at IS NULL AND v.at > ? AND ${see} GROUP BY p.id ORDER BY people DESC, p.title LIMIT 15`, space, month, ...can.args),
      forgotten: this.db.all(`SELECT ${ROW} FROM pages p WHERE p.space_id = ? AND p.trashed_at IS NULL AND p.is_template = 0 AND p.updated_at < ? AND NOT EXISTS (SELECT 1 FROM visits v WHERE v.page_id = p.id AND v.at > ?) AND ${see} ORDER BY p.updated_at LIMIT 30`, space, half, half, ...can.args),
      ...(admin ? { missed: this.db.all('SELECT q, n, at FROM misses ORDER BY n DESC, at DESC LIMIT 20') } : {}),
    };
  }

  /** For a list of pages inside a page. */
  pagesFor(actor: Actor, o: { under?: string; space?: string; tag?: string; sort?: string; limit?: number }) {
    const where: string[] = ['p.trashed_at IS NULL', 'p.is_template = 0'];
    const args: string[] = [];
    if (o.under) { const p = this.access.page(actor, o.under); where.push('p.space_id = ?', 'p.parent_id = ?'); args.push(p.space_id, p.id); } else if (o.space) { this.access.needSpace(actor, o.space, 1); where.push('p.space_id = ?'); args.push(o.space); }
    if (o.tag) { where.push('p.id IN (SELECT page_id FROM tags WHERE tag = ? COLLATE NOCASE)'); args.push(o.tag.replace(/^#/, '')); }
    if (args.length === 0) throw new Fail(400, 'Say which pages to list.');
    const order = o.sort === 'changed' ? 'p.updated_at DESC' : o.sort === 'created' ? 'p.created_at DESC' : o.under && o.sort !== 'title' ? 'p.position, p.n' : 'p.title COLLATE NOCASE';
    return this.pages.list(actor, where.join(' AND '), args, order, Math.min(200, Math.max(1, Math.floor(o.limit ?? 50))));
  }
}
