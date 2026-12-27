import { DurableObject } from 'cloudflare:workers';
import type { FromHost, FromGuest, FromServer, Wish, Scoreboard, Person, View, Mural } from '../shared/protocol';
import { COLORS, MAX_WISH, ERASER, SHEET, MAX_DRAWING, MAX_NAME, MAX_STROKES, REACTIONS } from '../shared/protocol';
import type { Env } from './index';

type Attachment = { role: 'new' } | { role: 'host' } | { role: 'guest'; id: string };
type Profile = Omit<Person, 'connected'>;

const MAX_PEOPLE = 60;
/**
 * What is seen live is broadcast first and saved afterwards. Without this, every message waits for the
 * disk to confirm. If something got lost, the computer's next message corrects it.
 */
const NOW = { allowUnconfirmed: true };
const LIFETIME_MS = 48 * 3600 * 1000;

/** One room = one show. Keeps what is being shown so latecomers see it right away. */
export class Room extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  async fetch(): Promise<Response> {
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    server.serializeAttachment({ role: 'new' } satisfies Attachment);
    return new Response(null, { status: 101, webSocket: client });
  }

  async alarm() { await this.ctx.storage.deleteAll(); }

  async webSocketMessage(ws: WebSocket, raw: string | ArrayBuffer) {
    if (typeof raw !== 'string' || raw.length > 12000) return;
    let m: FromHost | FromGuest;
    try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    const me = ws.deserializeAttachment() as Attachment;

    if (m.t === 'hello') return m.role === 'host' ? this.hostJoins(ws, m.hostKey) : this.guestJoins(ws, m);
    if (me.role === 'host') return this.fromHost(m as FromHost);
    if (me.role === 'guest') return this.fromGuest(ws, me.id, m as FromGuest);
  }

  async webSocketClose(ws: WebSocket) { await this.leftRoom(ws); }
  async webSocketError(ws: WebSocket) { await this.leftRoom(ws); }

  private async leftRoom(ws: WebSocket) {
    if ((ws.deserializeAttachment() as Attachment).role === 'guest') await this.notifyPeople(ws);
  }

  // ---- Joining ----

  private async hostJoins(ws: WebSocket, hostKey: unknown) {
    if (typeof hostKey !== 'string' || hostKey.length < 16 || hostKey.length > 100) return;
    const saved = await this.ctx.storage.get<string>('key');
    if (saved && saved !== hostKey) {
      this.sendTo(ws, { t: 'rejected', reason: 'taken' });
      return ws.close(4003, 'key');
    }
    if (!saved) {
      await this.ctx.storage.put('key', hostKey);
      await this.ctx.storage.setAlarm(Date.now() + LIFETIME_MS);
    }
    ws.serializeAttachment({ role: 'host' } satisfies Attachment);
    this.sendTo(ws, { t: 'people', people: await this.people() });
    this.sendTo(ws, { t: 'wishes', wishes: await this.wishes() });
    const v = await this.view();
    if (v.kind === 'poll') this.sendTo(ws, await this.votes(v.id, v.options.length));
  }

  private async guestJoins(ws: WebSocket, m: Extract<FromGuest, { t: 'hello' }>) {
    const id = String(m.id ?? '');
    const name = String(m.name ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_NAME);
    if (!/^[\w-]{8,40}$/.test(id) || !name) return;
    const profiles = await this.ctx.storage.list<Profile>({ prefix: 'p:' });
    if (!profiles.has('p:' + id) && profiles.size >= MAX_PEOPLE) {
      return this.sendTo(ws, { t: 'rejected', reason: 'full' });
    }
    const color = Math.abs(Math.trunc(Number(m.color) || 0)) % COLORS.length;
    await this.ctx.storage.put<Profile>('p:' + id, { id, name, color, ready: profiles.get('p:' + id)?.ready ?? false });
    ws.serializeAttachment({ role: 'guest', id } satisfies Attachment);

    const view = await this.view();
    this.sendTo(ws, { t: 'calm', on: (await this.ctx.storage.get<boolean>('calm')) ?? false });
    const mural = view.kind === 'memory' ? await this.ctx.storage.get<Mural>('mural') : undefined;
    if (mural) this.sendTo(ws, { t: 'mural', mural });
    this.sendTo(ws, { t: 'view', view });
    this.sendTo(ws, { t: 'bridge', amount: (await this.ctx.storage.get<number>('bridge')) ?? 0 });
    const scoreboard = await this.ctx.storage.get<Scoreboard>('scoreboard');
    if (scoreboard) this.sendTo(ws, { t: 'scoreboard', scoreboard });
    const d = await this.ctx.storage.get<Wish>('d:' + id);
    if (d) this.sendTo(ws, { t: 'my-wish', text: d.text });
    if (view.kind === 'poll') this.sendTo(ws, await this.votes(view.id, view.options.length, id));
    await this.notifyPeople();
  }

  // ---- Messages ----

  private async fromHost(m: FromHost) {
    if (m.t === 'view' && m.view && typeof m.view.kind === 'string') {
      this.toGuests({ t: 'view', view: m.view });
      void this.ctx.storage.put('view', m.view, NOW);
      if (m.view.kind === 'poll') await this.notifyVotes(m.view.id, m.view.options.length);
    } else if (m.t === 'bridge') {
      const amount = Math.max(0, Math.min(1, Number(m.amount) || 0));
      this.toGuests({ t: 'bridge', amount, strength: Math.max(0, Math.min(1, Number(m.strength ?? 1) || 0)) });
      void this.ctx.storage.put('bridge', amount, NOW);
    } else if (m.t === 'scoreboard') {
      this.toGuests({ t: 'scoreboard', scoreboard: m.scoreboard });
      void this.ctx.storage.put('scoreboard', m.scoreboard, NOW);
    } else if (m.t === 'calm') {
      this.toGuests({ t: 'calm', on: !!m.on });
      void this.ctx.storage.put('calm', !!m.on, NOW);
    } else if (m.t === 'mural') {
      this.toGuests({ t: 'mural', mural: m.mural });
      void this.ctx.storage.put('mural', m.mural, NOW);
    } else if (m.t === 'reset') {
      // Clears what was played (votes, wishes, bridge) and keeps the key and the connected people.
      for (const prefix of ['v:', 'd:']) {
        const keys = [...(await this.ctx.storage.list({ prefix })).keys()];
        for (let i = 0; i < keys.length; i += 128) await this.ctx.storage.delete(keys.slice(i, i + 128));
      }
      const aliveIds = this.aliveIds();
      for (const [k, p] of await this.ctx.storage.list<Profile>({ prefix: 'p:' })) {
        if (aliveIds.has(p.id)) await this.ctx.storage.put<Profile>(k, { ...p, ready: false });
        else await this.ctx.storage.delete(k);
      }
      await this.ctx.storage.put('bridge', 0); await this.ctx.storage.delete('scoreboard');
      this.toGuests({ t: 'wasReset' });
      this.toHost({ t: 'wishes', wishes: [] });
      await this.notifyPeople();
    }
  }

  private async fromGuest(ws: WebSocket, id: string, m: FromGuest) {
    switch (m.t) {
      case 'ready': {
        const p = await this.ctx.storage.get<Profile>('p:' + id);
        if (!p) return;
        await this.ctx.storage.put<Profile>('p:' + id, { ...p, ready: !!m.ready });
        return this.notifyPeople();
      }
      case 'reaction':
        if (REACTIONS.includes(m.r)) this.toHost({ t: 'reaction', id, r: m.r });
        return;
      case 'tap':
        return this.toHost({ t: 'tap', id, n: Math.max(0, Math.min(10, Math.trunc(Number(m.n)) || 0)) });
      case 'move': {
        const x = Number(m.x), y = Number(m.y);
        if (Number.isFinite(x) && Number.isFinite(y)) this.toHost({ t: 'move', id, x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) });
        return;
      }
      case 'wipe': {
        // Goes to the screen and the other phones; it is not saved
        if (!Array.isArray(m.pts) || m.pts.length < 2 || m.pts.length > 80) return;
        const pts = m.pts.slice(0, m.pts.length & ~1).map((v) => Math.max(0, Math.min(99, Math.round(Number(v)) || 0)));
        const msg: FromServer = { t: 'wipe', id, pts };
        this.toHost(msg);
        return this.toGuests(msg, ws);
      }
      case 'points': {
        const n = Math.trunc(Number(m.n));
        if (Number.isFinite(n)) this.toHost({ t: 'points', id, n: Math.max(0, Math.min(9999, n)) });
        return;
      }
      case 'choose':
        if (typeof m.who !== 'string' || m.who.length > 40) return;
        // Nobody votes for their own, unless they are alone in the room
        if (m.who === id && this.aliveIds().size > 1) return;
        return this.toHost({ t: 'choose', id, who: m.who });
      case 'drawing': {
        // Empty is valid too: it is someone who erased their whole portrait
        if (!Array.isArray(m.strokes) || m.strokes.length > MAX_STROKES) return;
        let free = MAX_DRAWING; const whole = (v: unknown, max: number) => Math.max(0, Math.min(max, Math.round(Number(v)) || 0));
        const strokes = m.strokes.filter(Array.isArray).map(([pencil, ...q]) => {
          const pts = q.slice(0, Math.max(0, Math.min(free, q.length)) & ~1).map((v) => whole(v, SHEET)); free -= pts.length + 1;
          return [whole(pencil, ERASER * 3 + 2), ...pts];
        }).filter((q) => q.length > 2);
        this.toHost({ t: 'drawing', id, strokes });
        return;
      }
      case 'tile':
        if (Number.isInteger(m.i)) this.toHost({ t: 'tile', id, i: m.i });
        return;
      case 'light':
        return this.toHost({ t: 'light', id });
      case 'vote': {
        const v = await this.view();
        if (v.kind !== 'poll' || v.closed || v.id !== m.poll) return;
        if (!Number.isInteger(m.option) || m.option < -1 || m.option >= v.options.length) return;
        if (m.option < 0) void this.ctx.storage.delete(`v:${v.id}:${id}`, NOW); else void this.ctx.storage.put(`v:${v.id}:${id}`, m.option, NOW);
        return this.notifyVotes(v.id, v.options.length);
      }
      case 'wish': {
        const text = String(m.text ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_WISH);
        const p = await this.ctx.storage.get<Profile>('p:' + id);
        if (!text || !p) return;
        await this.ctx.storage.put<Wish>('d:' + id, { id, name: p.name, text });
        this.sendTo(ws, { t: 'my-wish', text });
        return this.toHost({ t: 'wishes', wishes: await this.wishes() });
      }
    }
  }

  // ---- Queries and notifications ----

  private async view(): Promise<View> { return (await this.ctx.storage.get<View>('view')) ?? { kind: 'room' }; }
  private async wishes() { return [...(await this.ctx.storage.list<Wish>({ prefix: 'd:' })).values()]; }

  private aliveIds(except?: WebSocket) {
    const ids = new Set<string>();
    for (const w of this.ctx.getWebSockets()) {
      const a = w.deserializeAttachment() as Attachment;
      if (w !== except && w.readyState === WebSocket.OPEN && a.role === 'guest') ids.add(a.id);
    }
    return ids;
  }

  private async people(except?: WebSocket): Promise<Person[]> {
    const aliveIds = this.aliveIds(except);
    return [...(await this.ctx.storage.list<Profile>({ prefix: 'p:' })).values()].map((p) => ({ ...p, connected: aliveIds.has(p.id) }));
  }

  private async notifyPeople(except?: WebSocket) {
    const m: FromServer = { t: 'people', people: await this.people(except) };
    this.toHost(m);
    this.toGuests(m, except);
  }

  private async count(poll: string, n: number) {
    const tally: number[] = Array(n).fill(0), prefix = `v:${poll}:`;
    const all = await this.ctx.storage.list<number>({ prefix });
    for (const o of all.values()) if (o < n) tally[o]++;
    // Without `id` it is for the computer: only it knows who voted for what
    return (id?: string): FromServer => ({ t: 'votes', poll, tally, ...(id ? { yours: all.get(prefix + id) } : { voterChoices: Object.fromEntries([...all].map(([k, o]) => [k.slice(prefix.length), o])) }) });
  }
  private async votes(poll: string, n: number, id?: string) { return (await this.count(poll, n))(id); }

  private async notifyVotes(poll: string, n: number) {
    const from = await this.count(poll, n);
    this.toHost(from());
    for (const w of this.ctx.getWebSockets()) {
      const a = w.deserializeAttachment() as Attachment;
      if (a.role === 'guest') this.sendTo(w, from(a.id));
    }
  }

  private sendTo(ws: WebSocket, m: FromServer) { try { ws.send(JSON.stringify(m)); } catch { /* already gone */ } }
  private toRole(role: Attachment['role'], m: FromServer, except?: WebSocket) {
    for (const w of this.ctx.getWebSockets()) if (w !== except && (w.deserializeAttachment() as Attachment).role === role) this.sendTo(w, m);
  }
  private toHost(m: FromServer) { this.toRole('host', m); }
  private toGuests(m: FromServer, except?: WebSocket) { this.toRole('guest', m, except); }
}
