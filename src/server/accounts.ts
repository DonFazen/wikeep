import { Fail, type User, log } from './core.ts';
import { type Db, newId } from './db.ts';

// Things that happen to an account as a whole: handing over the wiki, leaving it for good, and seeing what it knows about you.

/** Private spaces that nobody can manage any more, because everyone who did has left. */
export function leftSpaces(db: Db): { id: string; name: string; pages: number }[] {
  const active = "JOIN users u ON u.id = m.user_id AND u.disabled = 0 AND u.role <> 'guest'";
  return db.all(`SELECT s.id, s.name, (SELECT count(*) FROM pages p WHERE p.space_id = s.id AND p.trashed_at IS NULL) pages FROM spaces s WHERE s.private = 1
    AND NOT EXISTS (SELECT 1 FROM space_members m ${active} WHERE m.space_id = s.id AND m.role = 'manage')
    AND NOT EXISTS (SELECT 1 FROM space_groups g JOIN group_members m ON m.group_id = g.group_id ${active} WHERE g.space_id = s.id AND g.role = 'manage') ORDER BY s.name`);
}

export function handOver(db: Db, from: User, to: User, ip: string) {
  if (to.id === from.id) throw new Fail(400, 'You already are the owner.');
  if (to.disabled || to.role === 'guest') throw new Fail(400, 'Choose someone who is a member or an admin.');
  db.tx(() => {
    db.run("UPDATE users SET role = 'admin' WHERE id = ?", from.id);
    db.run("UPDATE users SET role = 'owner' WHERE id = ?", to.id);
    log(db, { user: from }, 'owner.changed', to.email, ip);
  });
}

/** Moves an account to another email address. */
export function readdress(db: Db, them: User, email: string, by: { user: { id: string } } | null, ip = '') {
  if (email.toLowerCase() === them.email.toLowerCase()) return;
  if (db.get('SELECT 1 FROM users WHERE email = ? AND id <> ?', email, them.id)) throw new Fail(409, 'Someone here already uses that address.');
  db.tx(() => {
    db.run('UPDATE users SET email = ? WHERE id = ?', email, them.id);
    // Links that were sent to the old address must not open the account any more.
    db.run('DELETE FROM resets WHERE user_id = ?', them.id);
    log(db, by, 'person.email', `${them.email} to ${email}`, ip);
  });
}

export const GONE = 'Former member';
/** Forgets who someone was. What they wrote belongs to the team and stays, under no name. */
export function erase(db: Db, them: User, by: User, ip: string) {
  if (them.role === 'owner') throw new Fail(403, 'The owner cannot be changed.');
  if (!them.disabled) throw new Fail(400, 'Remove this person first.');
  db.tx(() => {
    db.run("UPDATE users SET email = ?, name = ?, password = 'none', color = '#77817e', role = 'guest', lang = '', zone = '', totp = NULL, outside_id = NULL, outside_name = NULL, erased = 1 WHERE id = ?", `${them.id}@erased.invalid`, GONE, them.id);
    for (const t of ['sessions', 'tokens', 'identities', 'recovery_codes', 'resets', 'notices', 'visits', 'stars', 'follows', 'reactions', 'space_members', 'group_members', 'page_people', 'tasks', 'confirms']) db.run(`DELETE FROM ${t} WHERE user_id = ?`, them.id);
    db.run('UPDATE notices SET actor_id = NULL WHERE actor_id = ?', them.id);
    db.run('UPDATE pages SET owner_id = NULL WHERE owner_id = ?', them.id);
    // The address they have now, and the ones they had before.
    const moves = db.all<{ detail: string }>("SELECT detail FROM activity WHERE action = 'person.email' ORDER BY id DESC").map((a) => /^(\S+) to (\S+)/.exec(a.detail)).filter((m) => m !== null);
    const theirs = new Set([them.email]);
    for (const m of moves) if (theirs.has(m[2]!)) theirs.add(m[1]!);
    for (const email of theirs) db.run("UPDATE activity SET detail = replace(detail, ?, 'someone') WHERE instr(detail, ?) > 0", email, email);
    db.run("UPDATE activity SET detail = '', ip = '' WHERE user_id = ?", them.id);
    log(db, { user: by }, 'person.erased', '', ip);
  });
}

/** Everything the wiki holds about one person, for them to keep. */
export function dataAbout(db: Db, id: string) {
  const day = (n: number | null) => (n ? new Date(n).toISOString() : null);
  const list = <T>(sql: string, make: (r: any) => T) => db.all<any>(sql, id).map(make);
  const u = db.get<any>('SELECT id, email, name, role, color, lang, zone, created_at, totp FROM users WHERE id = ?', id)!;
  return {
    made: new Date().toISOString(),
    profile: { name: u.name, email: u.email, role: u.role, color: u.color, language: u.lang, timeZone: u.zone, joined: day(u.created_at), twoStep: !!u.totp },
    signedInOn: list('SELECT made_at, seen_at, ip, agent, way FROM sessions WHERE user_id = ?', (r) => ({ since: day(r.made_at), lastSeen: day(r.seen_at), address: r.ip, browser: r.agent, way: r.way })),
    keys: list('SELECT name, scope, created_at, used_at, expires_at FROM tokens WHERE user_id = ?', (r) => ({ name: r.name, may: r.scope, made: day(r.created_at), lastUsed: day(r.used_at), ends: day(r.expires_at) })),
    groups: list('SELECT g.name FROM group_members m JOIN groups g ON g.id = m.group_id WHERE m.user_id = ?', (r) => r.name),
    spaces: list('SELECT s.name, m.role FROM space_members m JOIN spaces s ON s.id = m.space_id WHERE m.user_id = ?', (r) => ({ name: r.name, may: r.role })),
    pagesCreated: list('SELECT DISTINCT p.id, p.title, p.created_at at FROM revisions r CROSS JOIN pages p ON p.id = r.page_id WHERE r.user_id = ? AND p.created_by = r.user_id', (r) => ({ id: r.id, title: r.title, at: day(r.at) })),
    edits: list('SELECT p.id, p.title, count(*) n, max(r.saved_at) at FROM revisions r CROSS JOIN pages p ON p.id = r.page_id WHERE r.user_id = ? GROUP BY p.id', (r) => ({ page: r.id, title: r.title, versions: r.n, last: day(r.at) })),
    comments: list('SELECT p.title, c.body, c.created_at at FROM comments c JOIN pages p ON p.id = c.page_id WHERE c.user_id = ? ORDER BY c.created_at', (r) => ({ page: r.title, text: r.body, at: day(r.at) })),
    pagesOpened: list('SELECT p.title, v.at FROM visits v CROSS JOIN pages p ON p.id = v.page_id WHERE v.user_id = ?', (r) => ({ page: r.title, last: day(r.at) })),
    starred: list('SELECT p.title FROM stars s CROSS JOIN pages p ON p.id = s.page_id WHERE s.user_id = ?', (r) => r.title),
    following: list('SELECT p.title FROM follows f CROSS JOIN pages p ON p.id = f.page_id WHERE f.user_id = ?', (r) => r.title),
    activity: list('SELECT at, action, detail, ip FROM activity WHERE user_id = ? ORDER BY id', (r) => ({ at: day(r.at), what: r.action, detail: r.detail, address: r.ip })),
  };
}

/** Puts someone in exactly these groups of a company system, making the ones that are new. Groups made by hand here are left alone. */
export function keepGroups(db: Db, userId: string, outside: string, names: string[]) {
  const want = new Set(names.map((n) => n.replace(/\s+/g, ' ').trim().slice(0, 60)).filter(Boolean).slice(0, 300));
  const have = db.all<{ id: string; name: string }>('SELECT g.id, g.name FROM group_members m JOIN groups g ON g.id = m.group_id WHERE m.user_id = ? AND g.outside = ?', userId, outside);
  if (have.length === want.size && have.every((g) => want.has(g.name))) return;
  db.tx(() => {
    for (const g of have) if (!want.has(g.name)) db.run('DELETE FROM group_members WHERE group_id = ? AND user_id = ?', g.id, userId);
    for (const name of want) {
      let g = db.get<{ id: string; outside: string }>('SELECT id, outside FROM groups WHERE name = ?', name);
      if (g && g.outside !== outside) continue;
      if (!g) { g = { id: newId(8), outside }; db.run('INSERT INTO groups (id, name, created_at, outside) VALUES (?, ?, ?, ?)', g.id, name, Date.now(), outside); }
      db.run('INSERT OR IGNORE INTO group_members VALUES (?, ?)', g.id, userId);
    }
  });
}
