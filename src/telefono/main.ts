import './estilos.css';
import type { Continuo } from '../compartido/efectos';
import { Conexion } from '../compartido/conexion';
import { COLORES, MAX_DESEO, MAX_NOMBRE, RE_SALA, REACCIONES, type Persona, type Reaccion, type Vista } from '../compartido/protocolo';
import { borrarTrazo, cuadro, fotoCuadrada, limpiarCuadro, PINCEL, pintarNiebla, totalCuadros, type Mural } from '../compartido/mural';
import { SonidoBorrado } from './borrado';
import { alSacudir, contexto, fx, vistaPermisos } from './preparar';
import { avion, encuentro, focos, fogata, ICONO, luciernaga, mano, pie, puentecito, taller } from './dibujos';

const app = document.getElementById('app')!;
const sala = (new URLSearchParams(location.search).get('s') ?? '').toUpperCase();
const NOMBRE_R: Record<Reaccion, string> = { corazon: 'Mandar un corazón', estrella: 'Mandar una estrella', risa: 'Mandar una risa' };

// ───────── Quién soy (se recuerda al recargar) ─────────
const guardado = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const guardar = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* modo privado */ } };
const id = guardado('id') ?? [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('');
guardar('id', id);
let nombre = guardado('nombre') ?? '', color = Number(guardado('color') ?? Math.floor(Math.random() * COLORES.length));

let vista: Vista = { tipo: 'sala' }, gente: Persona[] = [], puente = 0, conteo: number[] = [], miVoto: number | undefined, miDeseo = '', dentro = false, calma = false, reloj = 0;
let red: Conexion | undefined, limpiar: (() => void) | undefined;

// ───────── Escenografía de fondo ─────────
document.body.insertAdjacentHTML('afterbegin', `<div id="cielo" aria-hidden="true">${Array.from({ length: 46 }, () => `<i style="left:${Math.random() * 100}%;top:${Math.random() * 62}%;--o:${(0.3 + Math.random() * 0.7).toFixed(2)}"></i>`).join('')}
<svg viewBox="0 0 400 300" preserveAspectRatio="none"><path fill="var(--cerro1)" d="M0 110C50 60 90 70 140 105S230 40 290 74s70 30 110 6V300H0Z"/><path fill="var(--cerro2)" d="M0 170c60-40 110-10 160 6s110-56 160-30 60 20 80 10V300H0Z"/><path fill="var(--suelo)" d="M0 238c90-34 180-34 270-8s100 12 130 2V300H0Z"/></svg></div><p id="red" role="status" hidden>Reconectando…</p>`);

const h = (html: string) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild as HTMLElement; };
const texto = (e: Element | null, s: string) => { if (e) e.textContent = s; };
const vibrar = (ms: number | number[]) => { try { navigator.vibrate?.(ms); } catch { /* iPhone no vibra desde la web */ } };

function mostrar(v: HTMLElement, ambiente: string) {
  limpiar?.(); limpiar = undefined;
  document.body.dataset.ambiente = ambiente;
  document.body.style.setProperty('--mio', COLORES[color]);
  app.replaceChildren(v);
}

// ───────── Entrada ─────────
function entrada() {
  const v = h(`<form class="vista"><h1>Conviértete en luciérnaga</h1><div class="centro"><div class="bicho"></div></div>
<div class="entrar"><label>Tu nombre<input type="text" maxlength="${MAX_NOMBRE}" autocomplete="given-name" autocapitalize="words" enterkeyhint="done" required></label>
<fieldset class="colores"><legend>Tu luz</legend>${COLORES.map((c, i) => `<label><input type="radio" name="c" value="${i}" aria-label="Color ${i + 1}" ${i === color ? 'checked' : ''}><span style="--c:${c}"></span></label>`).join('')}</fieldset>
<button class="principal">Encender mi luz</button></div></form>`);
  const campo = v.querySelector('input')!, bicho = v.querySelector('.bicho')!;
  campo.value = nombre;
  const pintar = () => { bicho.innerHTML = luciernaga(COLORES[color]); };
  pintar();
  v.querySelector('.colores')!.addEventListener('change', (e) => { color = Number((e.target as HTMLInputElement).value); fx?.brincar(color); pintar(); });
  v.addEventListener('submit', (e) => {
    e.preventDefault();
    nombre = campo.value.trim(); if (!nombre) return;
    guardar('nombre', nombre); guardar('color', String(color));
    campo.blur(); mostrar(vistaPermisos(color, conectar), 'manana');
  });
  mostrar(v, 'manana');
}

function conectar() {
  dentro = true; pintar();
  red = new Conexion(sala, () => ({ t: 'hola', rol: 'invitado', id, nombre, color }), (m) => {
    switch (m.t) {
      case 'gente': gente = m.gente; refrescar(); break;
      case 'vista': {
        const cambia = JSON.stringify(vista) !== JSON.stringify(m.vista);
        const sigue = vista.tipo === 'encuesta' && m.vista.tipo === 'encuesta' && vista.id === m.vista.id;
        if (vista.tipo === 'encuesta' && !sigue) { conteo = []; miVoto = undefined; }
        vista = m.vista;
        if (vista.tipo !== 'luces' && vista.tipo !== 'fin') encendida = false;
        else if (encendida) red?.enviar({ t: 'luz' });
        if (cambia) { pintar(); if (!calma) vibrar(30); }
        break;
      }
      case 'calma': {
        clearTimeout(reloj);
        const igual = calma === m.si; calma = m.si;
        // Por si la computadora se cierra a mitad de una frase, nadie se queda a oscuras
        if (calma) reloj = window.setTimeout(() => { calma = false; fx?.atenuar(1); pintar(); }, 30000);
        if (igual) break;
        fx?.atenuar(calma ? 0.25 : 1);
        if (!calma) { vibrar(40); if (vista.tipo !== 'sala') fx?.despertar(); }
        // El cambio de escena llega justo después: así no se pinta la anterior por un instante
        setTimeout(pintar, 60);
        break;
      }
      case 'mural': mural = m.mural; if (!calma && vista.tipo === 'recuerdo') refrescar(); break;
      case 'borrar': { const i = mural?.quien[m.id]; if (i !== undefined && vista.tipo === 'recuerdo') alTrazo?.(i, m.pts); break; }
      case 'puente': puente = m.progreso; refrescar(); break;
      case 'votos': conteo = m.conteo; miVoto = m.tuyo; refrescar(); break;
      case 'mi-deseo': if (miDeseo !== m.texto) { miDeseo = m.texto; if (vista.tipo === 'deseo' && !document.querySelector('.linterna.arriba')) pintar(); } break;
      case 'reiniciada': miDeseo = ''; miVoto = undefined; conteo = []; puente = 0; pintar(); break;
      case 'rechazado': red?.cerrar(); mostrar(h(`<div class="vista"><div class="centro"><h1></h1></div></div>`), 'manana'); texto(app.querySelector('h1'), m.motivo); break;
    }
  }, (ok) => { document.getElementById('red')!.hidden = ok; });
}

// ───────── Una pantalla por momento ─────────
let refrescar = () => {};
function pintar() {
  refrescar = () => {};
  if (calma && vista.tipo !== 'sala') { if (!app.querySelector('.tenue')) pCalma(); return; }
  const v = vista;
  ({ sala: pSala, mira: () => pMira(v as any), puente: pPuente, pasos: pPasos, recuerdo: () => pRecuerdo(v as any), aviones: pAviones, globo: () => pGlobo(v as any), encuesta: () => pEncuesta(v as any), deseo: pDeseo, luces: pLuces, fin: pFin } as Record<Vista['tipo'], () => void>)[v.tipo]?.();
}

/** Hace que la luciérnaga siga al dedo, aquí y en la pantalla grande. Un toque sin arrastrar la hace brincar. */
function movible(b: HTMLElement) {
  b.classList.add('movible');
  let x0 = 0, y0 = 0, lleva = false, lejos = false, ultimo = 0, vuelta = 0, x = 0, y = 0, cuando = 0, zumbido: Continuo | undefined;
  const mandar = (forzar = false) => { const t = performance.now(); if (forzar || t - ultimo > 110) { ultimo = t; red?.enviar({ t: 'mover', x: +(x / (innerWidth * 0.4)).toFixed(2), y: +(y / (innerHeight * 0.3)).toFixed(2) }); } };
  const brincar = () => { b.classList.remove('brinca'); void b.offsetWidth; b.classList.add('brinca'); fx?.brincar(color); red?.enviar({ t: 'toque', n: 1 }); };
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); clearTimeout(vuelta); x0 = e.clientX - x; y0 = e.clientY - y; lleva = true; lejos = false; b.classList.add('lleva'); });
  b.addEventListener('pointermove', (e) => {
    if (!lleva) return;
    const nx = e.clientX - x0, ny = e.clientY - y0;
    if (Math.hypot(nx - x, ny - y) > 6) lejos = true;
    if (!lejos) return;
    zumbido ??= fx?.volar(color); zumbido?.mover(-ny / (innerHeight * 0.3), Math.hypot(nx - x, ny - y) / Math.max(4, e.timeStamp - cuando)); cuando = e.timeStamp;
    x = Math.max(-innerWidth * 0.4, Math.min(innerWidth * 0.4, nx)); y = Math.max(-innerHeight * 0.3, Math.min(innerHeight * 0.3, ny));
    b.style.transform = `translate(${x}px, ${y}px) rotate(${Math.max(-14, Math.min(14, x / 12))}deg)`; mandar();
  });
  const soltar = () => {
    if (!lleva) return; lleva = false; b.classList.remove('lleva'); zumbido?.soltar(); zumbido = undefined;
    if (!lejos) return brincar();
    mandar(true); vuelta = window.setTimeout(() => { x = y = 0; b.style.transform = ''; }, 3500);
  };
  b.addEventListener('pointerup', soltar); b.addEventListener('pointercancel', soltar);
  b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); brincar(); } });
  const dejar = alSacudir(() => { if (!lleva) { vibrar(20); brincar(); } });
  return () => { dejar(); zumbido?.soltar(); };
}

/** Mientras la Luna habla: casi a oscuras, para que los ojos vayan a la pantalla grande. */
function pCalma() {
  const v = h(`<div class="vista tenue"><p>Mira la pantalla grande</p><div class="centro"><button class="bicho" aria-label="Tu luciérnaga">${luciernaga(COLORES[color])}</button></div><p></p></div>`);
  const dejar = movible(v.querySelector<HTMLElement>('.bicho')!);
  mostrar(v, 'calma'); limpiar = dejar;
}

/** Un pie y luego el otro: cada toque es un pasito de los dos. */
function pPasos() {
  const v = h(`<div class="vista"><h1>¡Ayúdalos a caminar!</h1><div class="centro"><div class="pies"><button aria-label="Pie izquierdo">${pie(true)}</button><button aria-label="Pie derecho">${pie(false)}</button></div></div><div class="puentecito"></div></div>`);
  const bs = [...v.querySelectorAll<HTMLElement>('.pies button')];
  let turno = 0, pend = 0, llegaron = false;
  const marcar = () => bs.forEach((b, i) => b.classList.toggle('toca', i === turno && puente < 1)); marcar();
  const pisar = (i: number) => { if (puente >= 1 || i !== turno) return; turno = 1 - turno; pend++; vibrar(14); fx?.paso(i === 0); marcar(); };
  bs.forEach((b, i) => {
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); pisar(i); });
    b.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); pisar(i); } });
  });
  const envio = setInterval(() => { if (pend && red?.enviar({ t: 'toque', n: Math.min(10, pend) })) pend = 0; }, 250);
  mostrar(v, 'tarde');
  limpiar = () => clearInterval(envio);
  refrescar = () => { v.querySelector('.puentecito')!.innerHTML = encuentro(puente); if (puente >= 1 && !llegaron) { llegaron = true; texto(v.querySelector('h1'), '¡Llegaron! Mira la pantalla'); marcar(); fx?.logro(); } };
  refrescar();
}

function pSala() {
  const v = h(`<div class="vista"><h1></h1><div class="centro"><button class="bicho" aria-label="Tu luciérnaga: arrástrala o tócala">${luciernaga(COLORES[color])}</button></div><p>Búscate en la pantalla grande. Llévala con el dedo y allá también se mueve.</p><p class="gente"></p><button class="principal"></button></div>`);
  texto(v.querySelector('h1'), `¡Hola, ${nombre}!`);
  const b = v.querySelector<HTMLElement>('.bicho')!, l = v.querySelector<HTMLButtonElement>('.principal')!;
  const dejar = movible(b);
  const listo = () => !!gente.find((p) => p.id === id)?.listo;
  l.onclick = () => { vibrar(25); fx?.listo(!listo()); red?.enviar({ t: 'listo', listo: !listo() }); };
  mostrar(v, 'manana'); limpiar = dejar;
  refrescar = () => {
    const con = gente.filter((p) => p.conectada), n = con.filter((p) => p.listo).length;
    texto(l, listo() ? '¡Todo listo! Mira la pantalla' : 'Ya estoy aquí'); l.classList.toggle('hecho', listo());
    texto(v.querySelector('.gente'), con.length > 1 ? `${n} de ${con.length} ya están` : '');
  };
  refrescar();
}

/** Cada toque clava un poco; al hundirse el clavo, la tabla sale volando hacia la pantalla grande. */
function pPuente() {
  const v = h(`<div class="vista"><h1>¡Clava tablas!</h1><button class="centro martillar" aria-label="Martillar">${taller}</button><div class="puentecito"></div></div>`);
  const btn = v.querySelector<HTMLElement>('.martillar')!, mar = v.querySelector('#martillo')!, cl = v.querySelector<SVGGElement>('#clavo')!, tab = v.querySelector('#tabla')!;
  let hundido = 0, pend = 0, volando = false;
  const GOLPES = 5;
  const pegar = () => {
    if (puente >= 1) return;
    pend++; vibrar(12); fx?.martillo(hundido / GOLPES);
    mar.classList.add('pega'); setTimeout(() => mar.classList.remove('pega'), 70);
    if (volando) return;
    cl.setAttribute('transform', `translate(0 ${(++hundido / GOLPES) * 62})`);
    if (hundido >= GOLPES) {
      volando = true; vibrar([20, 30, 40]); fx?.tabla(); tab.classList.add('vuela');
      setTimeout(() => { hundido = 0; volando = false; cl.setAttribute('transform', ''); tab.classList.remove('vuela'); }, 480);
    }
  };
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); pegar(); });
  btn.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); pegar(); } });
  const envio = setInterval(() => { if (pend && red?.enviar({ t: 'toque', n: Math.min(10, pend) })) pend = 0; }, 250);
  mostrar(v, 'tarde');
  limpiar = () => clearInterval(envio);
  let ultimo = -1;
  refrescar = () => {
    if (puente === ultimo) return; ultimo = puente;
    v.querySelector('.puentecito')!.innerHTML = puentecito(puente);
    if (puente >= 1) { texto(v.querySelector('h1'), '¡Lo logramos! Mira la pantalla'); vibrar([40, 60, 80]); fx?.logro(); }
  };
  refrescar();
}

/** Se dobla solo; al deslizarlo hacia arriba (o tocarlo) cruza de una azotea a la otra. */
function pAviones() {
  const v = h(`<div class="vista"><h1>Lanza tu avioncito</h1><div class="centro"><button class="avion" aria-label="Lanzar un avioncito de papel">${avion(COLORES[color])}</button></div><p>Deslízalo hacia arriba</p><div class="puentecito"></div></div>`);
  const b = v.querySelector<HTMLElement>('.avion')!;
  let y0: number | null = null, x0 = 0, ido = false;
  const soltar = (dx = 0) => {
    if (ido) return; ido = true;
    red?.enviar({ t: 'toque', n: 1 }); vibrar(18); fx?.avion();
    b.style.setProperty('--dx', `${dx * 1.6}px`); b.style.transform = ''; b.classList.add('vuela');
    setTimeout(() => { ido = false; b.classList.remove('vuela'); b.classList.add('dobla'); setTimeout(() => b.classList.remove('dobla'), 300); }, 480);
  };
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); y0 = e.clientY; x0 = e.clientX; });
  b.addEventListener('pointermove', (e) => { if (y0 !== null && !ido) b.style.transform = `translate(${(e.clientX - x0) * 0.6}px, ${Math.min(30, e.clientY - y0)}px)`; });
  const fin = (e: PointerEvent) => { if (y0 === null) return; const dy = e.clientY - y0, dx = e.clientX - x0; y0 = null; if (dy < -45 || Math.hypot(dx, dy) < 9) soltar(dx); else b.style.transform = ''; };
  b.addEventListener('pointerup', fin); b.addEventListener('pointercancel', () => { y0 = null; b.style.transform = ''; });
  b.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); soltar(); } });
  mostrar(v, 'noche');
  let ultimo = -1;
  refrescar = () => {
    if (puente === ultimo) return; ultimo = puente;
    v.querySelector('.puentecito')!.innerHTML = focos(puente);
    texto(v.querySelector('h1'), puente >= 1 ? '¡Todas encendidas!' : 'Lanza tu avioncito');
  };
  refrescar();
}

/** Mientras el dedo está en la llama, el globo sube en la pantalla grande. */
function pGlobo(o: Extract<Vista, { tipo: 'globo' }>) {
  const v = h(`<div class="vista"><h1>Mantén el dedo en la llama</h1><button class="centro fogata" aria-label="Avivar la llama del globo">${fogata}</button><p class="pie"></p></div>`);
  texto(v.querySelector('.pie'), o.titulo);
  const b = v.querySelector<HTMLElement>('.fogata')!;
  let prendida = false, calor = 0;
  const poner = (si: boolean) => { if (prendida === si) return; prendida = si; b.classList.toggle('viva', si); if (si) vibrar(20); };
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); poner(true); });
  for (const f of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) b.addEventListener(f, () => poner(false));
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); poner(true); } });
  b.addEventListener('keyup', () => poner(false));
  const envio = setInterval(() => {
    calor = Math.max(0, Math.min(1, calor + (prendida ? 0.12 : -0.1))); b.style.setProperty('--calor', calor.toFixed(2));
    if (prendida) { red?.enviar({ t: 'toque', n: 2 }); fx?.llama(calor); }
  }, 250);
  mostrar(v, 'tarde');
  limpiar = () => clearInterval(envio);
}

function lanzar(r: Reaccion, desde: Element) {
  const c = desde.getBoundingClientRect(), e = h(`<div class="vuelo">${ICONO[r]}</div>`);
  e.style.cssText = `left:${c.left + c.width / 2 - 37}px;top:${c.top + c.height / 2 - 37}px;--dx:${(Math.random() - 0.5) * 140}px;--g:${(Math.random() - 0.5) * 70}deg`;
  document.body.append(e); setTimeout(() => e.remove(), 1050);
  fx?.reaccion(r); vibrar(15); red?.enviar({ t: 'reaccion', r });
}
function pMira(o: Extract<Vista, { tipo: 'mira' }>) {
  const v = h(`<div class="vista"><h1></h1><div class="centro"><button class="lanzar" aria-label="${NOMBRE_R.corazon}">${ICONO.corazon}</button></div><div class="fila">${REACCIONES.filter((r) => r !== 'corazon').map((r) => `<button data-r="${r}" aria-label="${NOMBRE_R[r]}">${ICONO[r]}</button>`).join('')}</div></div>`);
  texto(v.querySelector('h1'), o.titulo);
  v.querySelector<HTMLElement>('.lanzar')!.onclick = (e) => lanzar('corazon', e.currentTarget as Element);
  v.querySelectorAll<HTMLElement>('[data-r]').forEach((b) => { b.onclick = () => lanzar(b.dataset.r as Reaccion, b); });
  mostrar(v, o.ambiente);
}

// ───────── La foto que se limpia entre todos ─────────
let mural: Mural | null = null;
const LADO = 600, MW = 26;
/** Estado de la foto en curso: sobrevive a los cambios de pantalla y guarda también lo que limpian los demás. */
let foto: { numero: number; img: HTMLCanvasElement; niebla: HTMLCanvasElement; visto: Map<number, { m: Uint8Array; n: number }>; hechos: Set<number> } | null = null;
let alTrazo: ((i: number, pts: number[]) => void) | undefined;

function prepararFoto(o: Extract<Vista, { tipo: 'recuerdo' }>) {
  if (!mural || mural.numero !== o.numero) return false;
  if (foto?.numero === o.numero && mural.hechos.length >= foto.hechos.size) return true;
  const niebla = document.createElement('canvas'), img = document.createElement('canvas'); niebla.width = niebla.height = img.width = img.height = LADO;
  const c = niebla.getContext('2d')!;
  for (let i = 0; i < totalCuadros(mural.filas); i++) {
    const p = gente.find((g) => mural!.quien[g.id] === i);
    pintarNiebla(c, cuadro(mural.filas, i), LADO, p ? COLORES[p.color] : '#aab6f0', p?.nombre);
  }
  foto = { numero: o.numero, img, niebla, visto: new Map(), hechos: new Set() };
  const f = foto;
  void fotoCuadrada(o.src, o.numero - 1, LADO).then((cv) => { f.img.getContext('2d')!.drawImage(cv, 0, 0); if (foto === f) refrescar(); });
  return true;
}
/** Suma un trazo de cualquiera y devuelve qué parte de ese cuadrito va limpia. */
function sumar(i: number, pts: number[]) {
  if (!foto || !mural) return 0;
  const r = cuadro(mural.filas, i); borrarTrazo(foto.niebla.getContext('2d')!, r, LADO, pts);
  let v = foto.visto.get(i); if (!v) foto.visto.set(i, (v = { m: new Uint8Array(MW * MW), n: 0 }));
  const men = Math.min(r.w, r.h), rx = (PINCEL * men / r.w) * MW, ry = (PINCEL * men / r.h) * MW;
  const marcar = (x: number, y: number) => {
    for (let b = Math.max(0, Math.ceil(y - ry)); b < Math.min(MW, y + ry); b++) for (let a = Math.max(0, Math.ceil(x - rx)); a < Math.min(MW, x + rx); a++)
      if (((a - x) / rx) ** 2 + ((b - y) / ry) ** 2 <= 1 && !v!.m[b * MW + a]) { v!.m[b * MW + a] = 1; v!.n++; }
  };
  for (let k = 0; k < pts.length; k += 2) {
    const x = (pts[k] / 99) * MW, y = (pts[k + 1] / 99) * MW, x0 = k ? (pts[k - 2] / 99) * MW : x, y0 = k ? (pts[k - 1] / 99) * MW : y, n = Math.max(1, Math.ceil(Math.hypot(x - x0, y - y0)));
    for (let j = 1; j <= n; j++) marcar(x0 + ((x - x0) * j) / n, y0 + ((y - y0) * j) / n);
  }
  return v.n / (MW * MW);
}

function pRecuerdo(o: Extract<Vista, { tipo: 'recuerdo' }>) {
  let modo = '', frotar: SonidoBorrado | undefined, envio = 0;
  const parar = () => { frotar?.cerrar(); frotar = undefined; clearInterval(envio); alTrazo = undefined; };
  const copiar = (cv: HTMLCanvasElement, r = { x: 0, y: 0, w: 1, h: 1 }, img = true) => {
    const c = cv.getContext('2d')!; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, cv.width, cv.height);
    for (const f of img ? [foto!.img, foto!.niebla] : [foto!.niebla]) c.drawImage(f, r.x * LADO, r.y * LADO, r.w * LADO, r.h * LADO, 0, 0, cv.width, cv.height);
  };
  const caja = (r: { w: number; h: number }) => { const W = Math.min(innerWidth - 44, 420), H = innerHeight * 0.5, k = Math.min(W / r.w, H / r.h); return `width:${Math.round(r.w * k)}px;height:${Math.round(r.h * k)}px`; };

  const limpiarMio = (i: number) => {
    const r = cuadro(mural!.filas, i);
    const v = h(`<div class="vista"><h1>Limpia tu cuadrito</h1><div class="centro"><div class="cuadro" style="${caja(r)}"><canvas></canvas><canvas></canvas></div></div><div class="abajo"><div class="cuadro"><canvas width="312" height="312"></canvas><i class="tuyo" style="left:${r.x * 100}%;top:${r.y * 100}%;width:${r.w * 100}%;height:${r.h * 100}%"></i></div><p><b></b>Así van los demás</p></div></div>`);
    mostrar(v, 'ocaso');
    const zona = v.querySelector<HTMLElement>('.centro .cuadro')!, [cf, cn] = zona.querySelectorAll('canvas'), mini = v.querySelector<HTMLCanvasElement>('.abajo canvas')!;
    const e = Math.min(2, devicePixelRatio), lado = (zona.clientWidth * e) / r.w; // píxeles que mediría la foto entera a esta escala
    for (const c of [cf, cn]) { c.width = zona.clientWidth * e; c.height = zona.clientHeight * e; }
    const cc = cn.getContext('2d')!, aqui = { x: 0, y: 0, w: r.w, h: r.h };
    const pintarFoto = () => { cf.getContext('2d')!.drawImage(foto!.img, r.x * LADO, r.y * LADO, r.w * LADO, r.h * LADO, 0, 0, cf.width, cf.height); };
    if (foto!.visto.has(i)) copiar(cn, r, false); else pintarNiebla(cc, aqui, lado, COLORES[color]);
    pintarFoto(); copiar(mini);
    frotar = new SonidoBorrado(contexto(), fx?.salida);
    let pend: number[] = [], px = 0, py = 0, tp = 0, baja = false, enviado = false, sucio = false, avance = 0;
    const revisar = () => { if (avance > 0.8 && !enviado) { enviado = true; mandar(); vibrar([20, 30, 40]); fx?.acierto(); red?.enviar({ t: 'cuadrito', i }); setTimeout(() => { enviado = false; }, 1500); } };
    const mandar = () => { if (pend.length >= 2) { red?.enviar({ t: 'borrar', pts: pend.slice(-80) }); pend = baja ? pend.slice(-2) : []; if (baja) quieto = true; } };
    let quieto = false;
    const punto = (ev: PointerEvent) => {
      const b = zona.getBoundingClientRect(), x = Math.round(Math.max(0, Math.min(1, (ev.clientX - b.left) / b.width)) * 99), y = Math.round(Math.max(0, Math.min(1, (ev.clientY - b.top) / b.height)) * 99);
      if (baja && x === px && y === py) return;
      const t = performance.now(), tr = baja ? [px, py, x, y] : [x, y];
      if (baja) frotar?.frotar(Math.hypot(((x - px) / 99) * b.width, ((y - py) / 99) * b.height) / Math.max(1, t - tp), avance);
      borrarTrazo(cc, aqui, lado, tr); avance = sumar(i, tr); sucio = true; quieto = false;
      pend.push(x, y); px = x; py = y; tp = t; baja = true; revisar();
    };
    zona.addEventListener('pointerdown', (ev) => { ev.preventDefault(); zona.setPointerCapture(ev.pointerId); baja = false; pend = []; punto(ev); });
    zona.addEventListener('pointermove', (ev) => { if (baja) punto(ev); });
    const fin = () => { if (!baja) return; baja = false; mandar(); };
    zona.addEventListener('pointerup', fin); zona.addEventListener('pointercancel', fin);
    alTrazo = (j, pts) => { sucio = true; const a = sumar(j, pts); if (j === i) { avance = a; borrarTrazo(cc, aqui, lado, pts); revisar(); } };
    envio = window.setInterval(() => { if (pend.length > 2 || (pend.length === 2 && !quieto)) mandar(); if (sucio) { sucio = false; copiar(mini); } }, 110);
    return () => { pintarFoto(); copiar(mini); const f = totalCuadros(mural!.filas) - mural!.hechos.length; texto(v.querySelector('.abajo b'), f === 1 ? 'Falta 1 cuadrito' : `Faltan ${f} cuadritos`); };
  };

  const mirarTodos = () => {
    const v = h(`<div class="vista"><h1></h1><div class="centro"><div class="cuadro" style="${caja({ w: 1, h: 1 })}"><canvas width="${LADO}" height="${LADO}"></canvas></div></div><p class="gente"></p></div>`), cv = v.querySelector('canvas')!;
    let sucio = false;
    alTrazo = (j, pts) => { sumar(j, pts); sucio = true; };
    envio = window.setInterval(() => { if (sucio) { sucio = false; copiar(cv); } }, 110);
    mostrar(v, 'ocaso');
    return () => {
      copiar(cv); const f = totalCuadros(mural!.filas) - mural!.hechos.length;
      texto(v.querySelector('h1'), mural!.quien[id] === undefined ? 'La están limpiando entre todos' : '¡Tu cuadrito quedó listo!'); texto(v.querySelector('.gente'), f === 1 ? 'Falta 1 cuadrito' : `Faltan ${f} cuadritos`);
    };
  };

  const completa = () => {
    let suma = 0; for (const c of id) suma = (suma * 31 + c.charCodeAt(0)) >>> 0;
    const v = h(`<div class="vista"><h1></h1><div class="centro"><div class="cuadro" style="${caja({ w: 1, h: 1 })}"><canvas width="${LADO}" height="${LADO}"></canvas></div></div>${o.secretos.length ? '<p class="secreto"><small>Solo lo sabes tú. Cuéntalo:</small><span></span></p>' : ''}</div>`), cv = v.querySelector('canvas')!;
    texto(v.querySelector('h1'), o.pie); texto(v.querySelector('.secreto span'), o.secretos[(suma + o.numero) % (o.secretos.length || 1)]);
    mostrar(v, 'ocaso'); vibrar([30, 40, 30, 40, 60]); fx?.logro();
    return () => { cv.getContext('2d')!.drawImage(foto!.img, 0, 0); };
  };

  const espera = () => { mostrar(h(`<div class="vista"><h1>Se está empañando la foto…</h1><div class="centro"></div></div>`), 'ocaso'); return () => {}; };

  let pintarModo = () => {};
  refrescar = () => {
    const hay = prepararFoto(o), mio = hay ? mural!.quien[id] : undefined;
    if (hay) for (const i of mural!.hechos) if (!foto!.hechos.has(i)) { foto!.hechos.add(i); limpiarCuadro(foto!.niebla.getContext('2d')!, cuadro(mural!.filas, i), LADO); }
    const nuevo = !hay ? 'espera' : mural!.hechos.length >= totalCuadros(mural!.filas) ? 'completa' : mio === undefined || mural!.hechos.includes(mio) ? 'todos' : 'mio-' + mio;
    if (nuevo !== modo) {
      parar(); modo = nuevo;
      pintarModo = nuevo === 'espera' ? espera() : nuevo === 'completa' ? completa() : nuevo === 'todos' ? mirarTodos() : limpiarMio(mio!);
      limpiar = parar;
    }
    pintarModo();
  };
  refrescar();
}

function pEncuesta(o: Extract<Vista, { tipo: 'encuesta' }>) {
  const v = h(`<div class="vista"><h1></h1><div class="centro"><div class="opciones">${o.opciones.map(() => '<button><i></i><span></span><b></b></button>').join('')}</div></div><p class="gente"></p></div>`);
  texto(v.querySelector('h1'), o.pregunta);
  const bs = [...v.querySelectorAll<HTMLButtonElement>('.opciones button')];
  bs.forEach((b, i) => { texto(b.querySelector('span'), o.opciones[i]); b.disabled = !!o.cerrada; b.onclick = () => { miVoto = i; vibrar(20); fx?.votar(i); red?.enviar({ t: 'voto', encuesta: o.id, opcion: i }); refrescar(); }; });
  mostrar(v, 'ocaso');
  refrescar = () => {
    const tot = conteo.reduce((a, b) => a + b, 0), max = Math.max(0, ...conteo);
    bs.forEach((b, i) => {
      const n = conteo[i] ?? 0;
      b.classList.toggle('mia', miVoto === i); b.setAttribute('aria-pressed', String(miVoto === i));
      b.style.setProperty('--p', o.cerrada && tot ? `${(n / tot) * 100}%` : '0%');
      b.classList.toggle('gana', !!o.cerrada && (o.correcta == null ? n === max && max > 0 : o.correcta === i));
      texto(b.querySelector('b'), o.cerrada ? String(n) : '');
    });
    texto(v.querySelector('.gente'), o.cerrada ? 'Votación cerrada' : miVoto === undefined ? 'Mira cómo crecen las torres' : 'Puedes cambiar tu voto hasta que cierre');
  };
  refrescar();
  if (o.cerrada && miVoto !== undefined) { if (bs[miVoto]?.classList.contains('gana')) fx?.acierto(); else fx?.casi(); }
}

/** Se escribe en la linterna y se suelta deslizándola: sale del teléfono y aparece en la pantalla grande. */
function pDeseo() {
  if (miDeseo) {
    const v = h(`<div class="vista"><h1>Tu linterna ya está en el cielo</h1><div class="centro"><p class="mio" style="font:400 27px/1.25 Caprasimo,serif"></p></div><button class="principal hecho">Cambiar mi deseo</button></div>`);
    texto(v.querySelector('.mio'), `“${miDeseo}”`);
    v.querySelector<HTMLElement>('.principal')!.onclick = () => { miDeseo = ''; fx?.boton(); pDeseo(); };
    return mostrar(v, 'noche');
  }
  const v = h(`<div class="vista"><h1>Escríbeles un deseo</h1><div class="centro"><div class="linterna"><textarea maxlength="${MAX_DESEO}" aria-label="Tu deseo" placeholder="Que siempre…" enterkeyhint="done"></textarea><small></small></div></div><button class="principal" disabled>Soltar la linterna</button></div>`);
  const l = v.querySelector<HTMLElement>('.linterna')!, a = v.querySelector('textarea')!, b = v.querySelector<HTMLButtonElement>('.principal')!, nota = v.querySelector('small');
  const act = () => { const t = a.value.trim(); b.disabled = !t; texto(nota, t ? 'Deslízala hacia arriba' : `Firmado: ${nombre}`); }; act();
  a.oninput = act;
  a.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); a.blur(); } };
  let ida = false;
  const soltar = () => {
    const t = a.value.replace(/\s+/g, ' ').trim(); if (!t || ida) return;
    if (!red?.enviar({ t: 'deseo', texto: t })) { l.style.transform = ''; texto(nota, 'Sin conexión, prueba otra vez'); return; }
    ida = true; a.blur(); l.classList.add('arriba'); vibrar([20, 40, 60]); fx?.linterna();
    setTimeout(() => { miDeseo = t; if (vista.tipo === 'deseo') pDeseo(); }, 1500);
  };
  b.onclick = soltar;
  let y0: number | null = null;
  l.addEventListener('pointerdown', (e) => { y0 = e.clientY; });
  const mv = (e: PointerEvent) => { if (y0 !== null && !ida) l.style.transform = `translateY(${Math.min(0, e.clientY - y0)}px)`; };
  const up = (e: PointerEvent) => { if (y0 === null || ida) return; const d = e.clientY - y0; y0 = null; if (d < -90 && a.value.trim()) soltar(); else l.style.transform = ''; };
  addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  mostrar(v, 'noche');
  limpiar = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); };
}

/** Encender la luz es una decisión de cada quien: al tocar, su luciérnaga sube al cielo de la pantalla grande. */
let encendida = false;
function pLuces() {
  if (!encendida) {
    const v = h(`<div class="vista"><h1>Enciende tu luz</h1><div class="centro"><button class="bicho" aria-label="Encender mi luz">${luciernaga(COLORES[color])}</button></div><p>Va a subir al cielo de ellos dos.</p><button class="principal">Encender</button></div>`);
    const si = () => { if (!red?.enviar({ t: 'luz' })) return; encendida = true; vibrar([30, 50, 90]); fx?.linterna(); pLuces(); };
    v.querySelectorAll<HTMLElement>('button').forEach((b) => { b.onclick = si; });
    return mostrar(v, 'calma');
  }
  brillar(`${mano}<h1>¡Levántalo! La pantalla hacia ellos dos</h1>`);
}
function pFin() { brillar('<h1>Buenas noches. Tu luz se quedó en su cielo</h1>'); }

/** Pantalla encendida que late a la vez en todos los teléfonos y alumbra el cuarto. */
function brillar(dentro: string) {
  const v = h(`<div class="luz">${dentro}</div>`);
  mostrar(v, 'noche');
  let c = 0;
  const lat = () => { v.style.filter = `brightness(${(0.9 + 0.1 * Math.sin((Date.now() / 4000) * Math.PI * 2)).toFixed(3)})`; c = requestAnimationFrame(lat); };
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) lat();
  limpiar = () => cancelAnimationFrame(c);
}

// ───────── Arranque ─────────
if (!RE_SALA.test(sala)) mostrar(h(`<div class="vista"><div class="centro"><h1>Escanea el código QR de la pantalla grande para entrar</h1></div></div>`), 'manana');
else entrada();
