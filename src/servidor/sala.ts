import { DurableObject } from 'cloudflare:workers';
import type { DeAnfitrion, DeInvitado, DeServidor, Deseo, Marcador, Persona, Vista, Mural } from '../compartido/protocolo';
import { COLORES, MAX_DESEO, BORRADOR, HOJA, MAX_DIBUJO, MAX_NOMBRE, MAX_TRAZOS, REACCIONES } from '../compartido/protocolo';
import type { Env } from './index';

type Adjunto = { rol: 'nuevo' } | { rol: 'anfitrion' } | { rol: 'invitado'; id: string };
type Ficha = Omit<Persona, 'conectada'>;

const MAX_GENTE = 60;
/**
 * Lo que se ve en vivo se reparte primero y se guarda después. Sin esto, cada mensaje espera a que el
 * disco confirme. Si se perdiera algo, el siguiente mensaje de la computadora lo corrige.
 */
const YA = { allowUnconfirmed: true };
const VIDA_MS = 48 * 3600 * 1000;

/** Una sala = una función. Guarda qué se está mostrando para que quien entre tarde lo vea al momento. */
export class Sala extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  async fetch(): Promise<Response> {
    const { 0: cliente, 1: servidor } = new WebSocketPair();
    this.ctx.acceptWebSocket(servidor);
    servidor.serializeAttachment({ rol: 'nuevo' } satisfies Adjunto);
    return new Response(null, { status: 101, webSocket: cliente });
  }

  async alarm() { await this.ctx.storage.deleteAll(); }

  async webSocketMessage(ws: WebSocket, crudo: string | ArrayBuffer) {
    if (typeof crudo !== 'string' || crudo.length > 12000) return;
    let m: DeAnfitrion | DeInvitado;
    try { m = JSON.parse(crudo); } catch { return; }
    if (!m || typeof m !== 'object') return;
    const yo = ws.deserializeAttachment() as Adjunto;

    if (m.t === 'hola') return m.rol === 'anfitrion' ? this.entraAnfitrion(ws, m.llave) : this.entraInvitado(ws, m);
    if (yo.rol === 'anfitrion') return this.deAnfitrion(m as DeAnfitrion);
    if (yo.rol === 'invitado') return this.deInvitado(ws, yo.id, m as DeInvitado);
  }

  async webSocketClose(ws: WebSocket) { await this.seFue(ws); }
  async webSocketError(ws: WebSocket) { await this.seFue(ws); }

  private async seFue(ws: WebSocket) {
    if ((ws.deserializeAttachment() as Adjunto).rol === 'invitado') await this.avisarGente(ws);
  }

  // ---- Entradas ----

  private async entraAnfitrion(ws: WebSocket, llave: unknown) {
    if (typeof llave !== 'string' || llave.length < 16 || llave.length > 100) return;
    const guardada = await this.ctx.storage.get<string>('llave');
    if (guardada && guardada !== llave) {
      this.a(ws, { t: 'rechazado', motivo: 'Esta sala ya la controla otra computadora.' });
      return ws.close(4003, 'llave');
    }
    if (!guardada) {
      await this.ctx.storage.put('llave', llave);
      await this.ctx.storage.setAlarm(Date.now() + VIDA_MS);
    }
    ws.serializeAttachment({ rol: 'anfitrion' } satisfies Adjunto);
    this.a(ws, { t: 'gente', gente: await this.gente() });
    this.a(ws, { t: 'deseos', deseos: await this.deseos() });
    const v = await this.vista();
    if (v.tipo === 'encuesta') this.a(ws, await this.votos(v.id, v.opciones.length));
  }

  private async entraInvitado(ws: WebSocket, m: Extract<DeInvitado, { t: 'hola' }>) {
    const id = String(m.id ?? '');
    const nombre = String(m.nombre ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_NOMBRE);
    if (!/^[\w-]{8,40}$/.test(id) || !nombre) return;
    const fichas = await this.ctx.storage.list<Ficha>({ prefix: 'p:' });
    if (!fichas.has('p:' + id) && fichas.size >= MAX_GENTE) {
      return this.a(ws, { t: 'rechazado', motivo: 'La sala está llena.' });
    }
    const color = Math.abs(Math.trunc(Number(m.color) || 0)) % COLORES.length;
    await this.ctx.storage.put<Ficha>('p:' + id, { id, nombre, color, listo: fichas.get('p:' + id)?.listo ?? false });
    ws.serializeAttachment({ rol: 'invitado', id } satisfies Adjunto);

    const vista = await this.vista();
    this.a(ws, { t: 'calma', si: (await this.ctx.storage.get<boolean>('calma')) ?? false });
    const mural = vista.tipo === 'recuerdo' ? await this.ctx.storage.get<Mural>('mural') : undefined;
    if (mural) this.a(ws, { t: 'mural', mural });
    this.a(ws, { t: 'vista', vista });
    this.a(ws, { t: 'puente', progreso: (await this.ctx.storage.get<number>('puente')) ?? 0 });
    const marcador = await this.ctx.storage.get<Marcador>('marcador');
    if (marcador) this.a(ws, { t: 'marcador', marcador });
    const d = await this.ctx.storage.get<Deseo>('d:' + id);
    if (d) this.a(ws, { t: 'mi-deseo', texto: d.texto });
    if (vista.tipo === 'encuesta') this.a(ws, await this.votos(vista.id, vista.opciones.length, id));
    await this.avisarGente();
  }

  // ---- Mensajes ----

  private async deAnfitrion(m: DeAnfitrion) {
    if (m.t === 'vista' && m.vista && typeof m.vista.tipo === 'string') {
      this.aInvitados({ t: 'vista', vista: m.vista });
      void this.ctx.storage.put('vista', m.vista, YA);
      if (m.vista.tipo === 'encuesta') await this.avisarVotos(m.vista.id, m.vista.opciones.length);
    } else if (m.t === 'puente') {
      const progreso = Math.max(0, Math.min(1, Number(m.progreso) || 0));
      this.aInvitados({ t: 'puente', progreso, fuerza: Math.max(0, Math.min(1, Number(m.fuerza ?? 1) || 0)) });
      void this.ctx.storage.put('puente', progreso, YA);
    } else if (m.t === 'marcador') {
      this.aInvitados({ t: 'marcador', marcador: m.marcador });
      void this.ctx.storage.put('marcador', m.marcador, YA);
    } else if (m.t === 'calma') {
      this.aInvitados({ t: 'calma', si: !!m.si });
      void this.ctx.storage.put('calma', !!m.si, YA);
    } else if (m.t === 'mural') {
      this.aInvitados({ t: 'mural', mural: m.mural });
      void this.ctx.storage.put('mural', m.mural, YA);
    } else if (m.t === 'reiniciar') {
      // Borra lo jugado (votos, deseos, puente) y conserva la llave y la gente conectada.
      for (const prefix of ['v:', 'd:']) {
        const claves = [...(await this.ctx.storage.list({ prefix })).keys()];
        for (let i = 0; i < claves.length; i += 128) await this.ctx.storage.delete(claves.slice(i, i + 128));
      }
      const vivos = this.vivos();
      for (const [k, p] of await this.ctx.storage.list<Ficha>({ prefix: 'p:' })) {
        if (vivos.has(p.id)) await this.ctx.storage.put<Ficha>(k, { ...p, listo: false });
        else await this.ctx.storage.delete(k);
      }
      await this.ctx.storage.put('puente', 0); await this.ctx.storage.delete('marcador');
      this.aInvitados({ t: 'reiniciada' });
      this.aAnfitrion({ t: 'deseos', deseos: [] });
      await this.avisarGente();
    }
  }

  private async deInvitado(ws: WebSocket, id: string, m: DeInvitado) {
    switch (m.t) {
      case 'listo': {
        const p = await this.ctx.storage.get<Ficha>('p:' + id);
        if (!p) return;
        await this.ctx.storage.put<Ficha>('p:' + id, { ...p, listo: !!m.listo });
        return this.avisarGente();
      }
      case 'reaccion':
        if (REACCIONES.includes(m.r)) this.aAnfitrion({ t: 'reaccion', id, r: m.r });
        return;
      case 'toque':
        return this.aAnfitrion({ t: 'toque', id, n: Math.max(0, Math.min(10, Math.trunc(Number(m.n)) || 0)) });
      case 'mover': {
        const x = Number(m.x), y = Number(m.y);
        if (Number.isFinite(x) && Number.isFinite(y)) this.aAnfitrion({ t: 'mover', id, x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) });
        return;
      }
      case 'borrar': {
        // Va a la pantalla y a los demás teléfonos; no se guarda
        if (!Array.isArray(m.pts) || m.pts.length < 2 || m.pts.length > 80) return;
        const pts = m.pts.slice(0, m.pts.length & ~1).map((v) => Math.max(0, Math.min(99, Math.round(Number(v)) || 0)));
        const msg: DeServidor = { t: 'borrar', id, pts };
        this.aAnfitrion(msg);
        return this.aInvitados(msg, ws);
      }
      case 'puntos': {
        const n = Math.trunc(Number(m.n));
        if (Number.isFinite(n)) this.aAnfitrion({ t: 'puntos', id, n: Math.max(0, Math.min(9999, n)) });
        return;
      }
      case 'elige':
        if (typeof m.quien !== 'string' || m.quien.length > 40) return;
        // Nadie vota por el suyo, salvo que esté a solas en la sala
        if (m.quien === id && this.vivos().size > 1) return;
        return this.aAnfitrion({ t: 'elige', id, quien: m.quien });
      case 'dibujo': {
        // Vacío también vale: es quien borró todo su retrato
        if (!Array.isArray(m.trazos) || m.trazos.length > MAX_TRAZOS) return;
        let libres = MAX_DIBUJO; const entero = (v: unknown, max: number) => Math.max(0, Math.min(max, Math.round(Number(v)) || 0));
        const trazos = m.trazos.filter(Array.isArray).map(([lapiz, ...q]) => {
          const pts = q.slice(0, Math.max(0, Math.min(libres, q.length)) & ~1).map((v) => entero(v, HOJA)); libres -= pts.length + 1;
          return [entero(lapiz, BORRADOR * 3 + 2), ...pts];
        }).filter((q) => q.length > 2);
        this.aAnfitrion({ t: 'dibujo', id, trazos });
        return;
      }
      case 'cuadrito':
        if (Number.isInteger(m.i)) this.aAnfitrion({ t: 'cuadrito', id, i: m.i });
        return;
      case 'luz':
        return this.aAnfitrion({ t: 'luz', id });
      case 'voto': {
        const v = await this.vista();
        if (v.tipo !== 'encuesta' || v.cerrada || v.id !== m.encuesta) return;
        if (!Number.isInteger(m.opcion) || m.opcion < -1 || m.opcion >= v.opciones.length) return;
        if (m.opcion < 0) void this.ctx.storage.delete(`v:${v.id}:${id}`, YA); else void this.ctx.storage.put(`v:${v.id}:${id}`, m.opcion, YA);
        return this.avisarVotos(v.id, v.opciones.length);
      }
      case 'deseo': {
        const texto = String(m.texto ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_DESEO);
        const p = await this.ctx.storage.get<Ficha>('p:' + id);
        if (!texto || !p) return;
        await this.ctx.storage.put<Deseo>('d:' + id, { id, nombre: p.nombre, texto });
        this.a(ws, { t: 'mi-deseo', texto });
        return this.aAnfitrion({ t: 'deseos', deseos: await this.deseos() });
      }
    }
  }

  // ---- Consultas y avisos ----

  private async vista(): Promise<Vista> { return (await this.ctx.storage.get<Vista>('vista')) ?? { tipo: 'sala' }; }
  private async deseos() { return [...(await this.ctx.storage.list<Deseo>({ prefix: 'd:' })).values()]; }

  private vivos(salvo?: WebSocket) {
    const ids = new Set<string>();
    for (const w of this.ctx.getWebSockets()) {
      const a = w.deserializeAttachment() as Adjunto;
      if (w !== salvo && w.readyState === WebSocket.OPEN && a.rol === 'invitado') ids.add(a.id);
    }
    return ids;
  }

  private async gente(salvo?: WebSocket): Promise<Persona[]> {
    const vivos = this.vivos(salvo);
    return [...(await this.ctx.storage.list<Ficha>({ prefix: 'p:' })).values()].map((p) => ({ ...p, conectada: vivos.has(p.id) }));
  }

  private async avisarGente(salvo?: WebSocket) {
    const m: DeServidor = { t: 'gente', gente: await this.gente(salvo) };
    this.aAnfitrion(m);
    this.aInvitados(m, salvo);
  }

  private async contar(encuesta: string, n: number) {
    const conteo: number[] = Array(n).fill(0), prefix = `v:${encuesta}:`;
    const todos = await this.ctx.storage.list<number>({ prefix });
    for (const o of todos.values()) if (o < n) conteo[o]++;
    // Sin `id` es para la computadora: solo ella sabe quién votó qué
    return (id?: string): DeServidor => ({ t: 'votos', encuesta, conteo, ...(id ? { tuyo: todos.get(prefix + id) } : { quienes: Object.fromEntries([...todos].map(([k, o]) => [k.slice(prefix.length), o])) }) });
  }
  private async votos(encuesta: string, n: number, id?: string) { return (await this.contar(encuesta, n))(id); }

  private async avisarVotos(encuesta: string, n: number) {
    const de = await this.contar(encuesta, n);
    this.aAnfitrion(de());
    for (const w of this.ctx.getWebSockets()) {
      const a = w.deserializeAttachment() as Adjunto;
      if (a.rol === 'invitado') this.a(w, de(a.id));
    }
  }

  private a(ws: WebSocket, m: DeServidor) { try { ws.send(JSON.stringify(m)); } catch { /* ya se fue */ } }
  private aRol(rol: Adjunto['rol'], m: DeServidor, salvo?: WebSocket) {
    for (const w of this.ctx.getWebSockets()) if (w !== salvo && (w.deserializeAttachment() as Adjunto).rol === rol) this.a(w, m);
  }
  private aAnfitrion(m: DeServidor) { this.aRol('anfitrion', m); }
  private aInvitados(m: DeServidor, salvo?: WebSocket) { this.aRol('invitado', m, salvo); }
}
