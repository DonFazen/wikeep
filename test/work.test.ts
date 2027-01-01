import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { dayIn } from '../src/server/work.ts';
import { setTask, tasksIn } from '../src/shared/text.ts';
import { Typist, type Who, wiki } from './helpers.ts';

type Wiki = Awaited<ReturnType<typeof wiki>>;
const DAY = 86_400_000;
/** In the zone of this computer, which is what someone without a browser gets. */
const day = (n: number) => dayIn('', Date.now() + n * DAY);
const until = async (ok: () => unknown, what: string) => { for (let i = 0; i < 200; i++) { if (await ok()) return; await new Promise((r) => setTimeout(r, 25)); } throw new Error(`Waited too long for: ${what}`); };

describe('reading tasks', () => {
  it('finds them the way the page counts them, with their day', () => {
    const md = ['- [ ] Plain', '```', '- [ ] In code', '```', '1. [x] Done **boldly** by 2027-02-28', '> - [ ] Quoted `code` 2027-13-01', '  * [ ] See [the plan](/p/abc) and [[Budget|money]] 2027-02-30', '- [ ]', 'text [ ] no'].join('\n');
    assert.deepEqual(tasksIn(md), [
      { at: 0, text: 'Plain', done: false, due: null }, { at: 1, text: 'Done boldly by 2027-02-28', done: true, due: '2027-02-28' },
      { at: 2, text: 'Quoted code 2027-13-01', done: false, due: null }, { at: 3, text: 'See the plan and money 2027-02-30', done: false, due: null },
    ]);
    assert.equal(setTask(md, 2, true, 'Quoted code 2027-13-01')!.split('\n')[5], '> - [x] Quoted `code` 2027-13-01');
    assert.equal(setTask(`- [ ] New first\n${md}`, 0, true, 'Plain')!.split('\n').slice(0, 2).join('|'), '- [ ] New first|- [x] Plain', 'found again after the page changed');
    assert.equal(setTask(md, 0, true, 'Gone'), null);
    assert.equal(setTask(md, 4, true), null, 'a bare [ ] item is not rendered as a checkbox');
  });
  it('counts only rendered checkboxes in comments, code, lists, quotes and details', () => {
    const md = [
      '<!--', '- [ ] hidden', '-->', '',
      '    - [ ] indented example', '', '\t- [ ] tab-indented example', '',
      '- [ ] real', '  - [x] nested', '> 1. [ ] quoted', '',
      '<details>', '<summary>More</summary>', '', '- [ ] inside details', '', '</details>',
    ].join('\n');
    assert.deepEqual(tasksIn(md), [
      { at: 0, text: 'real', done: false, due: null },
      { at: 1, text: 'nested', done: true, due: null },
      { at: 2, text: 'quoted', done: false, due: null },
      { at: 3, text: 'inside details', done: false, due: null },
    ]);
    for (const [index, from, to] of [
      [0, '- [ ] real', '- [x] real'],
      [1, '  - [x] nested', '  - [ ] nested'],
      [2, '> 1. [ ] quoted', '> 1. [x] quoted'],
      [3, '- [ ] inside details', '- [x] inside details'],
    ] as const) assert.equal(setTask(md, index, index !== 1), md.replace(from, to));
    assert.equal(setTask(md, 4, true), null);
    assert.equal(setTask(md, 0, true, 'hidden'), null);
  });

});

describe('tasks across pages', () => {
  let w: Wiki, sam: Who, mia: Who;
  before(async () => { w = await wiki(); sam = await w.invite('Sam Lee'); mia = await w.invite('Mia'); });
  after(() => w.stop());
  const mine = async (who: Who, more = '') => (await who.get(`/tasks?${more}`)).data as any[];

  it('gives everyone their own list, soonest first, and lets them tick it', async () => {
    const page = await w.page(w.owner, { title: 'Launch', body: `- [ ] Book the room @Sam Lee ${day(5)}\n- [ ] Call @Mia and @Sam Lee\n- [ ] Nobody in particular\n- [x] Old one @Mia ${day(-9)}` });
    const soon = await w.page(w.owner, { title: 'Soon', body: `- [ ] Today @Sam Lee ${day(0)}` });
    const tasks = await mine(sam);
    assert.deepEqual(tasks.map((t) => [t.title, t.at, t.due, t.canEdit]), [['Soon', 0, day(0), true], ['Launch', 0, day(5), true], ['Launch', 1, null, true]]);
    assert.equal((await sam.get('/me')).data.tasksDue, 1);
    assert.deepEqual((await mine(mia)).map((t) => t.text), ['Call @Mia and @Sam Lee']);
    assert.deepEqual((await mine(mia, 'done=1')).map((t) => t.at), [3]);
    const all = await mine(mia, 'who=all');
    assert.deepEqual(all.find((t) => t.at === 1 && t.page === page)!.who.map((p: any) => p.name).sort(), ['Mia', 'Sam Lee']);
    // Someone adds a line above, and then the list ticks the right one.
    await w.owner.put(`/pages/${page}/body`, { body: `- [ ] A new first line\n${(await w.owner.get(`/pages/${page}`)).data.body}` });
    assert.equal((await sam.post(`/pages/${page}/task`, { index: 0, on: true, text: tasks[1].text })).status, 200);
    assert.match((await sam.get(`/pages/${page}`)).data.body, /^- \[ \] A new first line\n- \[x\] Book the room/);
    assert.equal((await sam.post(`/pages/${page}/task`, { index: 0, on: true, text: 'Not there' })).status, 409);
    assert.deepEqual((await mine(sam)).map((t) => t.title), ['Soon', 'Launch']);
    await w.owner.del(`/pages/${soon}`);
    assert.deepEqual((await mine(sam)).map((t) => t.title), ['Launch']);
  });

  it('never shows a task from a page someone cannot open', async () => {
    const space = (await w.owner.post('/spaces', { name: 'Private', private: true })).data.id;
    await w.page(w.owner, { space, title: 'Secret', body: `- [ ] Secret work @Mia ${day(1)}` });
    const limited = await w.page(w.owner, { title: 'Limited', body: `- [ ] Limited work @Mia ${day(1)}` });
    assert.ok((await mine(mia)).some((t) => t.title === 'Limited'));
    await w.owner.put(`/pages/${limited}/limits`, { closed: 2, people: [] });
    for (const q of ['', 'who=all', `who=all&space=${space}`]) assert.ok(!/Secret|Limited/.test(JSON.stringify(await mine(mia, q))), q);
    assert.ok(/Secret/.test(JSON.stringify(await mine(w.owner, 'who=all'))));
    w.db.raw.exec("UPDATE tasks SET made = 0, told = 0 WHERE user_id <> ''");
    const before = (await mia.get('/notices')).data.length;
    w.app.work.tell();
    assert.ok(!(await mia.get('/notices')).data.slice(0, 10).some((n: any) => /Secret|Limited/.test(n.title)));
    assert.ok((await mia.get('/notices')).data.length >= before);
  });

  it('tells people once about a new task, when the words are settled, and once when it is due', async () => {
    const nia = await w.invite('Nia');
    const page = await w.page(w.owner, { title: 'Notes', body: '' });
    const t = new Typist(w.base, page, w.owner.cookie);
    await t.ready;
    t.text.insert(0, `- [ ] Send the file @Nia ${day(0)}`);
    await until(async () => (await mine(nia)).length === 1, 'the task to be found');
    const said = async () => (await nia.get('/notices')).data.map((n: any) => n.kind);
    const work = w.app.work;
    work.tell(Date.now());
    assert.deepEqual(await said(), ['taskdue'], 'due today, and too new to be announced as well');
    work.tell(Date.now() + 61_000);
    work.tell(Date.now() + 61_000);
    assert.deepEqual(await said(), ['taskdue']);
    t.text.insert(t.text.length, `\n- [ ] Another @Nia\n- [ ] For myself @Olga Owner`);
    await until(async () => (await mine(nia)).length === 2, 'the second task');
    work.tell(Date.now());
    assert.deepEqual(await said(), ['taskdue']);
    work.tell(Date.now() + 61_000);
    work.tell(Date.now() + 61_000);
    assert.deepEqual((await said()).sort(), ['task', 'taskdue']);
    assert.ok(!(await w.owner.get('/notices')).data.some((n: any) => n.kind === 'task'), 'not about what they gave themselves');
    t.stop();
  });
});

describe('the day it is for each person', () => {
  // These two are 26 hours apart, so it is never the same day in both.
  const [AHEAD, BEHIND] = ['Pacific/Kiritimati', 'Etc/GMT+12'];
  let w: Wiki;
  before(async () => { w = await wiki(); });
  after(() => w.stop());
  const from = async (name: string, zone: string) => { const who = await w.invite(name); assert.equal((await who.patch('/me', { zone })).status, 200); return who; };
  const number = async (who: Who) => (await who.get('/me')).data.tasksDue;

  it('knows which day it is in a zone', () => {
    const at = Date.parse('2027-02-28T20:00:00Z');
    assert.deepEqual(['Asia/Kolkata', 'America/Los_Angeles', 'UTC'].map((z) => dayIn(z, at)), ['2027-03-01', '2027-02-28', '2027-02-28']);
    assert.equal(dayIn('America/Los_Angeles', Date.parse('2027-03-01T05:00:00Z')), '2027-02-28');
    // Close to midnight in UTC, so that a computer in any other zone is on another day for one of the two.
    for (const near of [Date.parse('2027-02-28T23:59:00Z'), Date.parse('2027-03-01T00:01:00Z')]) {
      const d = new Date(near);
      const here = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      assert.deepEqual([dayIn('', near), dayIn('Mars/Olympus', near)], [here, here], 'the zone of the server for everyone else');
    }
  });
  it('counts a task when its day has come to that person', async () => {
    const [una, bo] = [await from('Una', AHEAD), await from('Bo', BEHIND)];
    await w.page(w.owner, { title: 'Both', body: `- [ ] Call @Una @Bo ${dayIn(AHEAD)}` });
    assert.deepEqual([await number(una), await number(bo)], [1, 0]);
    await w.page(w.owner, { title: 'Both again', body: `- [ ] Call again @Una @Bo ${dayIn(BEHIND)}` });
    assert.deepEqual([await number(una), await number(bo)], [2, 1]);
    await bo.patch('/me', { zone: AHEAD });
    assert.equal(await number(bo), 2, 'after a journey');
  });
  it('tells each person when their own day begins, once', async () => {
    const [ina, cal] = [await from('Ina', 'Asia/Kolkata'), await from('Cal', 'America/Los_Angeles')];
    await w.page(w.owner, { title: 'Report', body: '- [ ] Hand it in @Ina @Cal 2030-01-10' });
    const told = async (at: string) => { w.app.work.tell(Date.parse(at)); return Promise.all([ina, cal].map(async (x) => (await x.get('/notices')).data.filter((n: any) => n.kind === 'taskdue').length)); };
    assert.deepEqual(await told('2030-01-09T18:29:59Z'), [0, 0]);
    assert.deepEqual(await told('2030-01-09T18:30:00Z'), [1, 0], 'midnight in India');
    assert.deepEqual(await told('2030-01-10T07:59:59Z'), [1, 0], 'still the evening before in California');
    assert.deepEqual(await told('2030-01-10T08:00:00Z'), [1, 1]);
    assert.deepEqual(await told('2030-01-11T12:00:00Z'), [1, 1]);
  });
  it('says nothing about old pages where the task was late for that person already', async () => {
    await from('Abe', AHEAD); await from('Bea', BEHIND);
    const body = `- [ ] Long ago @Abe @Bea ${dayIn(BEHIND)}`;
    const id = await w.page(w.owner, { title: 'Old', body: '' });
    w.db.run('UPDATE pages SET updated_at = 1 WHERE id = ?', id);
    w.app.pages.finder.indexed(id, body);
    assert.deepEqual(w.db.all<any>('SELECT u.name, t.told FROM tasks t JOIN users u ON u.id = t.user_id WHERE t.page_id = ? ORDER BY u.name', id).map((t) => [t.name, t.told]), [['Abe', 2], ['Bea', 1]]);
  });
  it('keeps the zone with the person, for as long as they are here', async () => {
    const zed = await from('Zed', 'Asia/Kolkata');
    assert.equal((await zed.get('/me')).data.user.zone, 'Asia/Kolkata');
    for (const zone of ['Mars/Olympus', '', 5, null]) { await zed.patch('/me', { zone }); assert.equal((await zed.get('/me')).data.user.zone, '', `${zone} is no zone`); }
    await zed.patch('/me', { zone: 'Asia/Kolkata' });
    assert.equal((await w.owner.get('/me')).data.user.zone, '');
    assert.equal(JSON.parse(await (await zed.raw('/api/me/data')).text()).profile.timeZone, 'Asia/Kolkata');
    const id = await w.id(zed);
    assert.equal((await w.owner.patch(`/people/${id}`, { disabled: true })).status, 200);
    assert.equal((await w.owner.del(`/people/${id}`)).status, 200);
    assert.equal(w.db.get<any>('SELECT zone FROM users WHERE id = ?', id)!.zone, '');
  });
});

describe('pages people are asked to read', () => {
  let w: Wiki, sam: Who, mia: Who, page: string;
  before(async () => { w = await wiki(); sam = await w.invite('Sam'); mia = await w.invite('Mia'); page = await w.page(w.owner, { title: 'Safety rules', body: 'x' }); });
  after(() => w.stop());

  it('asks, counts, and asks again', async () => {
    assert.equal((await sam.post(`/pages/${page}/confirm`)).status, 404, 'nobody asked');
    assert.equal((await w.owner.put(`/pages/${page}/ask`, { people: [] })).status, 400);
    assert.equal((await w.owner.put(`/pages/${page}/ask`, { all: true, note: 'Before Friday, please' })).status, 200);
    const seen = (await sam.get(`/pages/${page}`)).data.ask;
    assert.deepEqual([seen.mine, seen.done, seen.note, seen.by.name], [true, null, 'Before Friday, please', 'Olga Owner']);
    assert.equal((await w.owner.get(`/pages/${page}`)).data.ask.mine, false, 'not the one who asks');
    assert.deepEqual((await sam.get('/home')).data.toRead.map((p: any) => [p.title, p.by]), [['Safety rules', 'Olga Owner']]);
    assert.equal((await sam.get('/notices')).data[0].kind, 'read');
    assert.equal((await sam.post(`/pages/${page}/confirm`)).status, 200);
    assert.ok((await sam.get(`/pages/${page}`)).data.ask.done > 0);
    assert.deepEqual((await sam.get('/home')).data.toRead, []);
    const list = (await w.owner.get(`/pages/${page}/ask`)).data;
    assert.deepEqual(list.people.map((p: any) => [p.name, !!p.at]), [['Mia', false], ['Sam', true]]);
    // Whoever joins later sees it too.
    const nia = await w.invite('Nia');
    assert.equal((await nia.get('/home')).data.toRead.length, 1);
    await new Promise((r) => setTimeout(r, 5));
    await w.owner.put(`/pages/${page}/ask`, { people: [await w.id(sam)], note: '' });
    assert.equal((await sam.get(`/pages/${page}`)).data.ask.done, null, 'a new request needs a new answer');
    assert.equal((await mia.get(`/pages/${page}`)).data.ask.mine, false);
    assert.deepEqual((await mia.get('/home')).data.toRead, []);
    await w.owner.put(`/pages/${page}/ask`, { off: true });
    assert.equal((await sam.get(`/pages/${page}`)).data.ask, null);
  });

  it('only asks people who can open the page, and only tells editors who has read it', async () => {
    const space = (await w.owner.post('/spaces', { name: 'Private', private: true })).data.id;
    await w.owner.put(`/spaces/${space}/members/${await w.id(sam)}`, { role: 'view' });
    const secret = await w.page(w.owner, { space, title: 'Secret' });
    assert.equal((await w.owner.put(`/pages/${secret}/ask`, { people: [await w.id(mia)] })).status, 400);
    await w.owner.put(`/pages/${secret}/ask`, { all: true });
    assert.deepEqual((await w.owner.get(`/pages/${secret}/ask`)).data.people.map((p: any) => p.name), ['Sam']);
    assert.ok(!(await mia.get('/notices')).data.some((n: any) => n.title === 'Secret'));
    assert.deepEqual([(await mia.get('/home')).data.toRead, (await mia.post(`/pages/${secret}/confirm`)).status], [[], 404]);
    assert.equal((await sam.get(`/pages/${secret}/ask`)).status, 403);
    assert.equal((await sam.put(`/pages/${secret}/ask`, { all: true })).status, 403);
  });
});

describe('what the wiki could do better', () => {
  it('shows what is read, what is forgotten, and what nobody found', async (t) => {
    const w = await wiki();
    t.after(w.stop);
    const sam = await w.invite('Sam');
    const [hot, old] = [await w.page(w.owner, { title: 'Hot' }), await w.page(w.owner, { title: 'Old' })];
    for (const who of [w.owner, sam]) await who.get(`/pages/${hot}`);
    await w.owner.get('/home');
    w.db.raw.exec(`UPDATE pages SET updated_at = updated_at - ${200 * DAY} WHERE id = '${old}'`);
    await sam.post('/search/missed', { q: 'parental leave' });
    await sam.post('/search/missed', { q: 'Parental  leave' });
    await sam.post('/search/missed', { q: 'Hot' });
    const see = (await w.owner.get(`/spaces/${w.team}/insights`)).data;
    assert.deepEqual([see.popular[0].title, see.popular[0].people, see.readers], ['Hot', 2, 2]);
    assert.deepEqual(see.forgotten.map((p: any) => p.title), ['Old']);
    assert.deepEqual(see.missed.map((m: any) => [m.q, m.n]), [['parental leave', 2]]);
    assert.equal((await sam.get(`/spaces/${w.team}/insights`)).data.missed, undefined, 'only for admins');
    const guest = await w.invite('Gus', 'guest');
    assert.equal((await guest.get(`/spaces/${w.team}/insights`)).status, 404);
  });

  it('lists pages inside a page, only the ones the reader may open', async (t) => {
    const w = await wiki();
    t.after(w.stop);
    const sam = await w.invite('Sam');
    const top = await w.page(w.owner, { title: 'Top' });
    const [b, a] = [await w.page(w.owner, { title: 'B', parent: top }), await w.page(w.owner, { title: 'A', parent: top })];
    await w.owner.patch(`/pages/${a}`, { tags: ['howto'] });
    const names = async (who: Who, q: string) => (await who.get(`/list?${q}`)).data.map((p: any) => p.title);
    assert.deepEqual(await names(sam, `under=${top}`), ['B', 'A']);
    assert.deepEqual(await names(sam, `under=${top}&sort=title`), ['A', 'B']);
    assert.deepEqual(await names(sam, 'tag=HowTo'), ['A']);
    await w.owner.put(`/pages/${b}/limits`, { closed: 2, people: [] });
    assert.deepEqual(await names(sam, `under=${top}`), ['A']);
    assert.equal((await sam.get('/list')).status, 400);
  });

  it('lets readers suggest an edit to a page they cannot change', async (t) => {
    const w = await wiki();
    t.after(w.stop);
    const sam = await w.invite('Sam');
    await w.owner.patch(`/spaces/${w.team}`, { teamRole: 'view' });
    const page = await w.page(w.owner, { title: 'Hours', body: 'Open from 8 to 5.' });
    assert.equal((await sam.put(`/pages/${page}/body`, { body: 'x' })).status, 403);
    assert.equal((await sam.post(`/pages/${page}/suggest`, { body: 'Open from 9 to 5.', note: 'New hours' })).status, 200);
    assert.equal((await sam.get(`/pages/${page}`)).data.body, 'Open from 8 to 5.');
    const [g] = (await w.owner.get(`/pages/${page}/suggestions`)).data;
    assert.deepEqual([g.note, g.who.name, g.via], ['New hours', 'Sam', 'web']);
    await w.owner.post(`/suggestions/${g.id}/accept`);
    assert.equal((await sam.get(`/pages/${page}`)).data.body, 'Open from 9 to 5.');
  });
});
