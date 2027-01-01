import type { WebSocket } from 'ws';
import * as Y from 'yjs';
import * as sync from 'y-protocols/sync';
import * as presence from 'y-protocols/awareness';
import * as enc from 'lib0/encoding';
import * as dec from 'lib0/decoding';
import { type Access, type Actor, Fail, type PageRow, type User } from './core.ts';
import type { Db } from './db.ts';
import * as report from './report.ts';
import { smallestEdit } from '../shared/text.ts';

const SYNC = 0;
const PRESENCE = 1;
const SAVED = 2;
const TROUBLE = 3;
export const MAX_BODY = 2_000_000;
/** How long typing waits before it is stored. Everyone's changes are stored together. */
const PAUSE = 400;
// Always found by page id. Row numbers can be used again after a page is deleted.
const KEEP = 'UPDATE texts SET live = ? WHERE n = (SELECT n FROM pages WHERE id = ?)';
const STORE = 'UPDATE texts SET body = ?, live = ? WHERE n = (SELECT n FROM pages WHERE id = ?)';
const MAX_WAITING = 8 * 1024 * 1024;

interface Peer { ws: WebSocket; user: User; session: string; canEdit: boolean; clients: Set<number>; alive: boolean }
interface By { userId: string; via: Actor['via'] }
export interface SaveOptions { newRevision: boolean; note: string; typing: boolean; title?: string }
export type OnSaved = (pageId: string, body: string, by: By, opts: SaveOptions) => void;

/** One open page. The Y.Doc is the single source of truth while the page is open. */
class Room {
  readonly doc = new Y.Doc();
  readonly text = this.doc.getText('body');
  readonly presence = new presence.Awareness(this.doc);
  readonly peers = new Set<Peer>();
  lastEditor: string | null = null;
  /** Above zero while something is in the middle of using this page, so it is not closed under it. */
  inUse = 0;
  constructor(readonly id: string, public stored: string) { this.presence.setLocalState(null); }
}

export class Live {
  private rooms = new Map<string, Room>();
  private dirty = new Set<Room>();
  private timer: NodeJS.Timeout | undefined;
  private beat: NodeJS.Timeout;
  private complained = 0;
  private stopped = false;
  /** Set while changes cannot be stored, such as when the disk is full. They stay in memory and are tried again. */
  trouble: { since: number; message: string } | null = null;
  /** How often storing worked, and how often it did not. */
  saves = 0;
  failures = 0;
  onSaved: OnSaved = () => {};
  onClosed: (pageId: string) => void = () => {};
  onPresence: (pageId: string) => void = () => {};

  constructor(private db: Db, private access: Access) {
    this.beat = setInterval(() => {
      for (const room of this.rooms.values()) for (const p of room.peers) {
        if (!p.alive) { p.ws.terminate(); continue; }
        p.alive = false;
        p.ws.ping();
      }
    }, 30_000);
    this.beat.unref();
  }

  private open(id: string): Room {
    const known = this.rooms.get(id);
    if (known) return known;
    const row = this.db.get<{ body: string; live: Uint8Array | null }>('SELECT x.body, x.live FROM pages p JOIN texts x ON x.n = p.n WHERE p.id = ?', id);
    if (!row) throw new Fail(404, 'That page does not exist.');
    const room = new Room(id, row.body);
    if (row.live) Y.applyUpdate(room.doc, new Uint8Array(row.live));
    // The saved text wins if the two ever disagree, so nothing on screen can differ from what search and exports see.
    const edit = smallestEdit(room.text.toString(), row.body);
    if (edit) {
      this.apply(room, edit);
      // The words just put in must keep their identity. If this copy were lost, a tab that already has them would come back and add them a second time.
      try { this.db.run(KEEP, Y.encodeStateAsUpdate(room.doc), id); } catch { this.saveSoon(room); }
    }
    room.doc.on('update', (update: Uint8Array, origin: unknown) => {
      const e = enc.createEncoder();
      enc.writeVarUint(e, SYNC);
      sync.writeUpdate(e, update);
      this.send(room, enc.toUint8Array(e), origin as Peer | null);
      if (origin && typeof origin === 'object' && 'user' in origin) {
        room.lastEditor = (origin as Peer).user.id;
        this.saveSoon(room);
      }
    });
    room.presence.on('update', ({ added, updated, removed }: Record<string, number[]>, origin: unknown) => {
      if (origin && typeof origin === 'object' && 'clients' in origin) {
        for (const c of added!) (origin as Peer).clients.add(c);
        for (const c of removed!) (origin as Peer).clients.delete(c);
      }
      const e = enc.createEncoder();
      enc.writeVarUint(e, PRESENCE);
      enc.writeVarUint8Array(e, presence.encodeAwarenessUpdate(room.presence, [...added!, ...updated!, ...removed!]));
      this.send(room, enc.toUint8Array(e), null);
    });
    this.rooms.set(id, room);
    return room;
  }

  private apply(room: Room, edit: { at: number; remove: number; insert: string }, origin: unknown = 'server') {
    room.doc.transact(() => {
      if (edit.remove) room.text.delete(edit.at, edit.remove);
      if (edit.insert) room.text.insert(edit.at, edit.insert);
    }, origin);
  }

  private send(room: Room, data: Uint8Array, except: Peer | null) {
    for (const p of room.peers) if (p !== except && p.ws.readyState === 1) {
      // A browser that stopped reading would fill our memory. It reconnects and catches up by itself.
      if (p.ws.bufferedAmount > MAX_WAITING) p.ws.terminate(); else p.ws.send(data);
    }
  }

  // ---------- storing ----------

  private saveSoon(room: Room) {
    this.dirty.add(room);
    this.timer ??= setTimeout(() => this.flush(), this.trouble ? 5000 : PAUSE);
  }

  /** Stores every page that is waiting, in one go, so the disk is touched once however many people are typing. */
  private flush() {
    clearTimeout(this.timer);
    this.timer = undefined;
    const rooms = [...this.dirty];
    if (!rooms.length) return;
    try {
      this.db.tx(() => { for (const r of rooms) this.store(r); });
      for (const r of rooms) this.stored(r);
      this.saves++;
    } catch (e) {
      // One page must never hold up the others, so try them one by one.
      let failed = rooms.length === 1 ? (e as Error) : null;
      if (!failed) for (const r of rooms) try { this.db.tx(() => this.store(r)); this.stored(r); } catch (x) { failed = x as Error; }
      if (failed) this.failed(failed);
    }
    if (!this.dirty.size && this.trouble) { this.trouble = null; report.info('Storing changes works again.'); }
  }
  private store(room: Room, by?: By, opts: SaveOptions = { newRevision: false, note: '', typing: true }) {
    const body = room.text.toString();
    this.db.run(STORE, body, Y.encodeStateAsUpdate(room.doc), room.id);
    const who = by ?? (room.lastEditor ? { userId: room.lastEditor, via: 'web' as const } : null);
    if (who && (body !== room.stored || opts.newRevision)) this.onSaved(room.id, body, who, opts);
  }
  private stored(room: Room) {
    this.dirty.delete(room);
    room.stored = room.text.toString();
    // Tells each editor which of their keystrokes are now safely stored.
    const e = enc.createEncoder();
    enc.writeVarUint(e, SAVED);
    enc.writeVarUint8Array(e, Y.encodeStateVector(room.doc));
    const message = enc.toUint8Array(e);
    this.db.after(() => this.send(room, message, null));
    if (!room.peers.size && !room.inUse) this.forget(room);
  }
  private failed(e: Error) {
    this.failures++;
    this.trouble ??= { since: Date.now(), message: e.message };
    if (Date.now() - this.complained > 60_000) { this.complained = Date.now(); report.problem(`Could not store changes to ${this.dirty.size} page(s). They are kept in memory and tried again. ${e.message}`); }
    const m = enc.createEncoder();
    enc.writeVarUint(m, TROUBLE);
    for (const r of this.dirty) this.send(r, enc.toUint8Array(m), null);
    this.timer ??= setTimeout(() => this.flush(), 5000);
  }

  private closeIfEmpty(room: Room) {
    if (this.stopped || room.peers.size || room.inUse || this.rooms.get(room.id) !== room) return;
    // A page with changes that could not be stored yet stays open until they are.
    if (this.dirty.has(room)) this.flush(); else this.forget(room);
  }
  private forget(room: Room) {
    if (!this.rooms.delete(room.id)) return;
    room.presence.destroy();
    room.doc.destroy();
    this.onClosed(room.id);
  }

  // ---------- reading and changing ----------

  /** The newest text, including edits that are still being typed. */
  text(id: string): string {
    const room = this.rooms.get(id);
    return room ? room.text.toString() : this.db.get<{ body: string }>('SELECT x.body FROM pages p JOIN texts x ON x.n = p.n WHERE p.id = ?', id)?.body ?? '';
  }
  isOpen(id: string) { return !!this.rooms.get(id)?.peers.size; }

  /** Changes a page from outside the editor, and its title if one is given. People who are typing keep their cursors and their words. */
  change(id: string, actor: Actor, make: (now: string) => string, note = '', title?: string): string {
    const room = this.open(id);
    room.inUse++;
    try {
      if (this.dirty.has(room)) this.flush();
      const next = make(room.text.toString()).replace(/\r\n?/g, '\n');
      if (next.length > MAX_BODY) throw new Fail(413, 'That page is too long. Split it into smaller pages.');
      const edit = smallestEdit(room.text.toString(), next);
      if (edit || title !== undefined) {
        const undo = room.text.toString();
        if (edit) this.apply(room, edit);
        try { this.db.tx(() => this.store(room, { userId: actor.user.id, via: actor.via }, { newRevision: true, note, typing: false, title })); } catch (e) {
          // Whoever asked for this change is told it failed, so it must not stay on the page.
          const back = smallestEdit(room.text.toString(), undo);
          if (back) this.apply(room, back);
          throw e;
        }
        this.stored(room);
      }
      return next;
    } finally {
      room.inUse--;
      this.closeIfEmpty(room);
    }
  }

  editors(id: string): { id: string; name: string; color: string }[] {
    const seen = new Map<string, { id: string; name: string; color: string }>();
    for (const p of this.rooms.get(id)?.peers ?? []) if (p.canEdit) seen.set(p.user.id, { id: p.user.id, name: p.user.name, color: p.user.color });
    return [...seen.values()];
  }
  /** How many pages are open and how many people are in them, for the health page. */
  count() { let people = 0; for (const r of this.rooms.values()) people += r.peers.size; return { pages: this.rooms.size, people, waiting: this.dirty.size }; }

  join(ws: WebSocket, actor: Actor, pageId: string) {
    const page = this.access.page(actor, pageId);
    const room = this.open(pageId);
    const peer: Peer = { ws, user: actor.user, session: actor.session ?? '', canEdit: this.access.level(actor.user, page) >= 2, clients: new Set(), alive: true };
    room.peers.add(peer);
    ws.binaryType = 'nodebuffer';
    ws.on('pong', () => { peer.alive = true; });
    ws.on('error', () => ws.terminate());
    ws.on('close', () => {
      room.peers.delete(peer);
      presence.removeAwarenessStates(room.presence, [...peer.clients], 'left');
      this.closeIfEmpty(room);
      this.onPresence(pageId);
    });
    ws.on('message', (raw: Buffer) => {
      peer.alive = true;
      try { this.receive(room, peer, new Uint8Array(raw)); } catch { ws.close(1003, 'Unreadable message'); }
    });

    const hello = enc.createEncoder();
    enc.writeVarUint(hello, SYNC);
    sync.writeSyncStep1(hello, room.doc);
    ws.send(enc.toUint8Array(hello));
    const here = [...room.presence.getStates().keys()];
    if (here.length) {
      const e = enc.createEncoder();
      enc.writeVarUint(e, PRESENCE);
      enc.writeVarUint8Array(e, presence.encodeAwarenessUpdate(room.presence, here));
      ws.send(enc.toUint8Array(e));
    }
    this.onPresence(pageId);
  }

  private receive(room: Room, peer: Peer, data: Uint8Array) {
    const d = dec.createDecoder(data);
    const kind = dec.readVarUint(d);
    if (kind === SYNC) {
      const step = dec.readVarUint(d);
      if (step === sync.messageYjsSyncStep1) {
        const e = enc.createEncoder();
        enc.writeVarUint(e, SYNC);
        sync.readSyncStep1(d, e, room.doc);
        peer.ws.send(enc.toUint8Array(e));
      } else if (peer.canEdit) {
        const update = dec.readVarUint8Array(d);
        if (room.text.length + update.length > MAX_BODY * 2) return peer.ws.close(1009, 'Page too long');
        Y.applyUpdate(room.doc, update, peer);
      }
    } else if (kind === PRESENCE) {
      // The name and color always come from the signed-in account, never from the browser.
      const { id, name, color } = peer.user;
      const update = presence.modifyAwarenessUpdate(dec.readVarUint8Array(d), (s: any) => (s && peer.canEdit ? { cursor: s.cursor, user: { id, name, color } } : null));
      presence.applyAwarenessUpdate(room.presence, update, peer);
    }
  }

  /** Call after any change to roles, members, limits or pages: people who lost access are disconnected at once. */
  recheck(byId: (id: string) => User | undefined) {
    for (const room of this.rooms.values()) {
      if (!room.peers.size) continue;
      const page = this.db.get<Pick<PageRow, 'space_id' | 'guard' | 'lock' | 'trashed_at'>>('SELECT space_id, guard, lock, trashed_at FROM pages WHERE id = ?', room.id);
      for (const p of [...room.peers]) {
        const user = byId(p.user.id);
        const level = page && !page.trashed_at && user ? this.access.level(user, page) : 0;
        if (level === 0 || (level >= 2) !== p.canEdit) p.ws.close(4403, 'Access changed');
        else if (user) p.user = user;
      }
    }
  }
  /** Disconnects a person everywhere, or only where they used one particular sign-in. */
  dropUser(userId: string, session?: string) {
    for (const room of this.rooms.values()) for (const p of [...room.peers]) if (p.user.id === userId && (session === undefined || p.session === session)) p.ws.close(4401, 'Signed out');
  }

  /** Stores what is waiting. Used when the program is about to stop, whatever the reason. */
  saveNow() { this.flush(); return this.dirty.size; }

  stop() {
    clearInterval(this.beat);
    this.onPresence = () => {};
    const left = this.saveNow();
    clearTimeout(this.timer);
    if (left) report.problem(`${left} page(s) could not be stored before stopping.`);
    this.stopped = true;
    for (const room of [...this.rooms.values()]) for (const p of room.peers) p.ws.terminate();
  }
}
