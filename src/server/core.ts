import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { type Db, LIST, newId } from './db.ts';

export class Fail extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}
export const notFound = (what = 'That page') => new Fail(404, `${what} does not exist, or you do not have access to it.`);

export type Role = 'owner' | 'admin' | 'member' | 'guest';
export interface User { id: string; email: string; name: string; role: Role; color: string; disabled: number; created_at: number }

/** Who is acting, and how they reached us. Every read and write takes one of these. */
export interface Actor {
  user: User;
  via: 'web' | 'api' | 'ai' | 'import';
  scope: 'full' | 'write' | 'suggest' | 'read';
  /** Which sign-in this is, so one device can be signed out without the others. */
  session?: string;
  /** How they signed in: 'password', or the name of a sign-in provider. */
  way?: string;
  /** Set when the cookie should get a new end date. */
  renew?: string;
  /** Which access key was used, if any. */
  key?: string;
}

// ---------- access: the only place that decides who can see or change what ----------

export type Level = 0 | 1 | 2 | 3; // none, view, edit, manage
const LEVEL: Record<string, Level> = { view: 1, edit: 2, manage: 3 };

/** Everything one person may open and edit. Worked out once, and thrown away as soon as anything about access changes. */
interface Reach {
  spaces: Map<string, Level>;
  /** Pages with limits of their own: the ones this person may open, and the ones they may edit. */
  views: Set<string>; edits: Set<string>;
  json: { spaces: string; editSpaces: string; views: string; edits: string };
}
export interface PageRow {
  n: number; id: string; space_id: string; parent_id: string | null; position: number; title: string; icon: string; is_template: number;
  created_by: string | null; updated_by: string | null; updated_via: string; created_at: number; updated_at: number;
  owner_id: string | null; review_days: number | null; checked_at: number | null; trashed_at: number | null; trash_root: string | null;
  closed: 0 | 1 | 2; guard: string | null; lock: string | null;
}

export class Access {
  private known = new Map<string, Reach>();
  private version = 0;
  constructor(private db: Db) {}

  reach(user: User): Reach {
    if (this.version !== this.db.accessVersion) { this.known.clear(); this.version = this.db.accessVersion; }
    const key = `${user.id} ${user.role} ${user.disabled}`;
    let r = this.known.get(key);
    if (!r) {
      if (this.known.size > 10_000) this.known.clear();
      this.known.set(key, (r = this.work(user)));
    }
    return r;
  }

  private work(user: User): Reach {
    const spaces = new Map<string, Level>();
    if (!user.disabled) for (const s of this.db.all<any>(`SELECT s.id, s.private, s.team_role, m.role,
      (SELECT max(CASE g.role WHEN 'manage' THEN 3 WHEN 'edit' THEN 2 ELSE 1 END) FROM space_groups g JOIN group_members gm ON gm.group_id = g.group_id WHERE g.space_id = s.id AND gm.user_id = ?) via_group
      FROM spaces s LEFT JOIN space_members m ON m.space_id = s.id AND m.user_id = ?`, user.id, user.id)) {
      const own = Math.max(s.role ? LEVEL[s.role]! : 0, s.via_group ?? 0) as Level;
      const level = user.role === 'guest' ? Math.min(own, 2) : s.private ? own : Math.max(own, user.role === 'member' ? LEVEL[s.team_role]! : 3);
      if (level) spaces.set(s.id, level as Level);
    }
    const views = new Set<string>();
    const edits = new Set<string>();
    const rules = new Map(this.db.all<{ id: string; space_id: string; closed: number; above: string | null; own: number }>(`SELECT p.id, p.space_id, p.closed, a.guard above,
      max(coalesce((SELECT CASE role WHEN 'edit' THEN 2 ELSE 1 END FROM page_people WHERE page_id = p.id AND user_id = ?), 0),
        coalesce((SELECT max(CASE g.role WHEN 'edit' THEN 2 ELSE 1 END) FROM page_groups g JOIN group_members m ON m.group_id = g.group_id WHERE g.page_id = p.id AND m.user_id = ?), 0)) own
      FROM pages p LEFT JOIN pages a ON a.id = p.parent_id WHERE p.closed > 0`, user.id, user.id).map((r) => [r.id, r]));
    // A limited page inside another limited page needs both. People who manage the space can always open everything in it.
    const opens = (id: string | null, depth = 0): boolean => {
      if (!id || views.has(id)) return true;
      const r = rules.get(id);
      const level = r ? spaces.get(r.space_id) ?? 0 : 0;
      return !!r && level > 0 && (level === 3 || (r.own > 0 && depth < 200 && opens(r.above, depth + 1)));
    };
    for (const r of rules.values()) {
      if (r.closed === 2 && opens(r.id)) views.add(r.id);
      if (r.own === 2 || spaces.get(r.space_id) === 3) edits.add(r.id);
    }
    return { spaces, views, edits, json: { spaces: JSON.stringify([...spaces.keys()]), editSpaces: JSON.stringify([...spaces].filter(([, l]) => l >= 2).map(([id]) => id)), views: JSON.stringify([...views]), edits: JSON.stringify([...edits]) } };
  }

  space(user: User, spaceId: string): Level { return this.reach(user).spaces.get(spaceId) ?? 0; }
  /** Every space this person can open right now, with their level. */
  spaces(user: User): Map<string, Level> { return this.reach(user).spaces; }

  /** What this person may do with one page. */
  level(user: User, p: Pick<PageRow, 'space_id' | 'guard' | 'lock'>): Level {
    const r = this.reach(user);
    const space = r.spaces.get(p.space_id) ?? 0;
    if (!space || space === 3) return space;
    if (p.guard && !r.views.has(p.guard)) return 0;
    return p.lock ? (r.edits.has(p.lock) ? 2 : 1) : space;
  }

  /** The part of a WHERE clause that keeps a list to pages this person may open, or may edit. Every list of pages goes through here. */
  filter(user: User, need: 1 | 2 = 1, p = 'p'): { sql: string; args: string[] } {
    const { json } = this.reach(user);
    const sql = `${p}.space_id IN ${LIST} AND (${p}.guard IS NULL OR ${p}.guard IN ${LIST})`;
    return need === 1 ? { sql, args: [json.spaces, json.views] } : { sql: `${sql} AND CASE WHEN ${p}.lock IS NULL THEN ${p}.space_id IN ${LIST} ELSE ${p}.lock IN ${LIST} END`, args: [json.spaces, json.views, json.editSpaces, json.edits] };
  }

  /** Loads a page if the actor has at least `need`. Missing and forbidden look the same from outside. */
  page(actor: Actor, id: string, need: Level = 1, allowTrashed = false): PageRow {
    const page = this.db.get<PageRow>('SELECT * FROM pages WHERE id = ?', id);
    if (!page || (page.trashed_at && !allowTrashed)) throw notFound();
    this.need(actor, this.level(actor.user, page), need, 'That page', page.lock ? 'You can read this page but not edit it.' : undefined);
    return page;
  }

  needSpace(actor: Actor, spaceId: string, need: Level): Level { return this.need(actor, this.space(actor.user, spaceId), need, 'That space'); }
  private need(actor: Actor, level: Level, need: Level, what: string, readOnly = 'You can read this space but not edit it.'): Level {
    if (!level) throw notFound(what);
    if (level < need) throw new Fail(403, need === 3 ? 'Only people who manage this space can do that.' : readOnly);
    if (need >= 2 && (actor.scope === 'read' || actor.scope === 'suggest')) throw new Fail(403, 'This access key cannot change pages directly.');
    if (need === 3 && actor.scope !== 'full') throw new Fail(403, 'Access keys cannot manage spaces. Sign in to do that.');
    return level;
  }

  admin(actor: Actor) {
    if (actor.scope !== 'full' || (actor.user.role !== 'owner' && actor.user.role !== 'admin')) throw new Fail(403, 'Only admins can do that.');
  }
}

// ---------- secrets ----------

const scryptAsync = promisify(scrypt) as (pw: string, salt: Buffer, len: number, opts: object) => Promise<Buffer>;
const COST = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `s1$${salt.toString('base64')}$${(await scryptAsync(password.normalize('NFKC'), salt, 32, COST)).toString('base64')}`;
}
export async function checkPassword(password: string, stored: string): Promise<boolean> {
  const [, salt, hash] = stored.split('$');
  if (!salt || !hash) return false;
  return timingSafeEqual(await scryptAsync(password.normalize('NFKC'), Buffer.from(salt, 'base64'), 32, COST), Buffer.from(hash, 'base64'));
}
export const sha = (s: string) => createHash('sha256').update(s).digest('hex');
export const secret = (prefix = '') => prefix + randomBytes(24).toString('base64url');

export function goodPassword(p: unknown): string {
  if (typeof p !== 'string' || p.length < 10) throw new Fail(400, 'Use a password with at least 10 characters.');
  if (p.length > 200) throw new Fail(400, 'Use a password with at most 200 characters.');
  return p;
}
export function goodText(v: unknown, what: string, max: number, min = 1): string {
  if (typeof v !== 'string') throw new Fail(400, `${what} is missing.`);
  const t = v.trim();
  if (t.length < min) throw new Fail(400, `${what} cannot be empty.`);
  if (t.length > max) throw new Fail(400, `${what} can have at most ${max} characters.`);
  return t;
}
export function goodEmail(v: unknown): string {
  const t = goodText(v, 'Email', 200);
  if (!/^[^\s@]+@[^\s@]+$/.test(t)) throw new Fail(400, 'That email address does not look right.');
  return t;
}

const COLORS = ['#2f6b4b', '#8a4b0c', '#336789', '#7a3f6b', '#5b4a8c', '#5f6414', '#1c4563', '#96372f'];

// ---------- people and sign-in ----------

const DAY = 86_400_000;

/** Rules an admin sets for everyone. */
export interface Rules { twoStep: boolean; signOutDays: number; publicLinks: boolean; spaces: 'everyone' | 'admins'; exports: 'readers' | 'managers'; /** Days until something in the trash is deleted for good. 0 keeps it. */ trashDays: number }
export const RULES: Rules = { twoStep: false, signOutDays: 30, publicLinks: true, spaces: 'everyone', exports: 'readers', trashDays: 0 };
export interface From { ip: string; agent: string; way: string }
export interface Session { id: string; hash: string; made_at: number; seen_at: number; ip: string; agent: string; way: string }

export class People {
  private known = new Map<string, User | undefined>();
  private version = 0;
  constructor(private db: Db) {}

  add(email: string, name: string, password: string, role: Role): User {
    if (this.db.get('SELECT 1 FROM users WHERE email = ?', email)) throw new Fail(409, 'Someone already uses that email address. Sign in instead.');
    const count = this.db.get<{ c: number }>('SELECT count(*) c FROM users')!.c;
    const id = newId(8);
    this.db.run('INSERT INTO users (id, email, name, password, role, color, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', id, email, name, password, role, COLORS[count % COLORS.length]!, Date.now());
    return this.byId(id)!;
  }
  byId(id: string): User | undefined {
    if (this.version !== this.db.accessVersion) { this.known.clear(); this.version = this.db.accessVersion; }
    if (!this.known.has(id)) this.known.set(id, this.db.get<User>('SELECT id, email, name, role, color, disabled, created_at FROM users WHERE id = ? AND erased = 0', id));
    const user = this.known.get(id);
    return user && { ...user };
  }
  get rules(): Rules { return this.db.json('rules', RULES); }
  startSession(userId: string, from: From): string {
    const token = secret();
    const now = Date.now();
    this.db.run('DELETE FROM sessions WHERE expires_at < ?', now);
    this.db.run('INSERT INTO sessions (hash, user_id, expires_at, id, made_at, seen_at, ip, agent, way) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', sha(token), userId, now + this.rules.signOutDays * DAY, newId(12), now, now, from.ip, from.agent.slice(0, 300), from.way);
    return token;
  }
  /** Someone stays signed in for as long as they keep coming back. */
  fromSession(token: string, ip = ''): { user: User; hash: string; way: string; renewed: boolean } | undefined {
    const now = Date.now();
    const s = this.db.get<any>('SELECT hash, user_id, seen_at, expires_at, way FROM sessions WHERE hash = ? AND expires_at > ?', sha(token), now);
    const user = s && this.byId(s.user_id);
    if (!user || user.disabled) return undefined;
    const until = now + this.rules.signOutDays * DAY;
    // Written down now and then, not with every click.
    const renewed = now - s.seen_at > 600_000;
    if (renewed) this.db.run('UPDATE sessions SET seen_at = ?, expires_at = ?, ip = ? WHERE hash = ?', now, until, ip, s.hash);
    return { user, hash: s.hash, way: s.way, renewed };
  }
  sessions(userId: string): Session[] { return this.db.all<Session>('SELECT id, hash, made_at, seen_at, ip, agent, way FROM sessions WHERE user_id = ? AND expires_at > ? ORDER BY seen_at DESC', userId, Date.now()); }
  fromKey(key: string): { user: User; scope: Actor['scope']; id: string; name: string } | undefined {
    const t = this.db.get<any>('SELECT id, user_id, scope, name, used_at, expires_at FROM tokens WHERE hash = ?', sha(key));
    const user = t && this.byId(t.user_id);
    if (!user || user.disabled) return undefined;
    if (t.expires_at !== null && t.expires_at <= Date.now()) throw new Fail(401, 'This access key has ended. Make a new one in Settings.');
    if (!t.used_at || Date.now() - t.used_at > 60_000) this.db.run('UPDATE tokens SET used_at = ? WHERE id = ?', Date.now(), t.id);
    return { user, scope: t.scope, id: t.id, name: t.name };
  }
}

export function log(db: Db, actor: { user: { id: string } } | null, action: string, detail = '', ip = '') {
  db.run('INSERT INTO activity (at, user_id, action, detail, ip) VALUES (?, ?, ?, ?, ?)', Date.now(), actor?.user.id ?? null, action, detail.slice(0, 500), ip);
}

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
