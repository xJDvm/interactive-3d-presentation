import './estilos.css';
import type { Continuo } from '../compartido/efectos';
import { Conexion } from '../compartido/conexion';
import { BORRADOR, COLORES, colgados, PINTURAS, MAX_DESEO, MAX_NOMBRE, RE_SALA, type Marcador, type Persona, type Reaccion, type Vista } from '../compartido/protocolo';
import { borrarTrazo, cuadro, fotoCuadrada, limpiarCuadro, PINCEL, pintarNiebla, totalCuadros, type Mural } from '../compartido/mural';
import { SonidoBorrado } from './borrado';
import { alSacudir, contexto, fx, vistaPermisos } from './preparar';
import { anillos, avion, chispa, encuentro, focos, fogata, luciernaga, mano, palaYpelota, pesa, pie, puentecito, subida, taller } from './dibujos';
import { guardarFoto } from '../compartido/recursos';
import { ICONO } from '../compartido/iconos';
import { estrellas, reflejos } from './juegos';
import { Hoja } from './lienzo';

const app = document.getElementById('app')!;
const sala = (new URLSearchParams(location.search).get('s') ?? '').toUpperCase();
const NOMBRE_R: Record<Reaccion, string> = { corazon: 'Mandar un corazón', estrella: 'Mandar una estrella', risa: 'Mandar una risa', aplauso: 'Aplaudir', pelota: 'Lanzar una pelota', balon: 'Patear el balón', bola: 'Lanzar una bola de pool', pesa: 'Lanzar una pesa', nota: 'Mandar música', gato: 'Mandar un gato', tomate: 'Lanzar un tomate', helado: 'Mandar un helado', roto: 'Mandar un corazón roto' };

// ───────── Quién soy (se recuerda al recargar) ─────────
const guardado = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const guardar = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* modo privado */ } };
const id = guardado('id') ?? [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('');
guardar('id', id);
let nombre = guardado('nombre') ?? '', color = Number(guardado('color') ?? Math.floor(Math.random() * COLORES.length));

let vista: Vista = { tipo: 'sala' }, gente: Persona[] = [], puente = 0, fuerza = 1, marcador: Marcador | undefined, conteo: number[] = [], miVoto: number | undefined, miDeseo = '', dentro = false, calma = false, reloj = 0, pintura = 0;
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
        // Si no se pudo, la foto se pide cuando toque
        for (const f of m.vista.precarga ?? []) if (!listas.has(f)) listas.set(f, guardarFoto(f).then(() => fotoCuadrada(f, 0, LADO)).catch(() => { listas.delete(f); return null; }));
        const cambia = JSON.stringify(vista) !== JSON.stringify(m.vista);
        const sigue = vista.tipo === 'encuesta' && m.vista.tipo === 'encuesta' && vista.id === m.vista.id;
        if (vista.tipo === 'encuesta' && !sigue) { conteo = []; miVoto = undefined; }
        vista = m.vista;
        if (vista.tipo !== 'luces' && vista.tipo !== 'fin') encendida = false;
        else if (encendida) red?.enviar({ t: 'luz' });
        // Por si votó mientras no había señal
        if (!cambia && vista.tipo === 'galeria' && !calma) red?.enviar({ t: 'elige', quien: miElegido });
        if (cambia) { clearTimeout(pintura); pintar(); if (!calma) vibrar(30); }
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
        clearTimeout(pintura); if (calma) pintar(); else pintura = window.setTimeout(pintar, 40);
        break;
      }
      case 'mural': mural = m.mural; if (!calma && vista.tipo === 'recuerdo') refrescar(); break;
      case 'borrar': { const i = mural?.quien[m.id]; if (i !== undefined && vista.tipo === 'recuerdo') alTrazo?.(i, m.pts); break; }
      case 'puente': puente = m.progreso; fuerza = m.fuerza ?? 1; refrescar(); break;
      case 'marcador': marcador = m.marcador; refrescar(); break;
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
  ({ sala: pSala, mira: () => pMira(v as any), dibujo: () => pDibujo(v as any), estrellas: () => pEstrellas(v as any), reflejos: pReflejos, retrato: () => pRetrato(v as any), galeria: () => pGaleria(v as any), tabla: () => pTabla(v as any), puente: () => pPuente(v as any), pasos: pPasos, recuerdo: () => pRecuerdo(v as any), aviones: pAviones, toques: () => pToques(v as any), globo: () => pGlobo(v as any), encuesta: () => pEncuesta(v as any), deseo: pDeseo, luces: pLuces, fin: pFin } as Record<Vista['tipo'], () => void>)[v.tipo]?.();
}

/** Una chispa del color de cada quien que se queda un momento donde pasó la luciérnaga. */
const CADA = 48;
function chispear(x: number, y: number, c?: string) {
  const e = document.createElement('i'), s = 10 + Math.random() * 20; e.className = 'polvo'; e.style.cssText = `left:${x + (Math.random() - 0.5) * 34}px;top:${y + (Math.random() - 0.5) * 34}px;width:${s}px;height:${s}px`; if (c) e.style.setProperty('--mio', c);
  document.body.append(e); setTimeout(() => e.remove(), 1100);
}
/**
 * Hace que la luciérnaga siga al dedo, aquí y en la pantalla grande, dejando un rastro de luz. Un toque sin arrastrar la hace brincar.
 * Con `fija` se queda donde la dejen; `alMover` avisa la posición, de -1 a 1.
 * Con `mapa` llega a toda la pantalla y las posiciones, de -1 a 1, son dentro de ese elemento.
 */
function movible(b: HTMLElement, { fija = false, alMover, mapa }: { fija?: boolean; alMover?: (x: number, y: number) => void; mapa?: HTMLElement } = {}) {
  b.classList.add('movible');
  let x0 = 0, y0 = 0, lleva = false, lejos = false, ultimo = 0, vuelta = 0, x = 0, y = 0, cuando = 0, zumbido: Continuo | undefined;
  let brasa = 0;
  /** Su centro sin moverla. Sale de la maquetación, para que no lo cambie el vuelo a medias. */
  const casa = () => { const r = (b.offsetParent ?? document.body).getBoundingClientRect(); return { x: r.left + b.offsetLeft + b.offsetWidth / 2, y: r.top + b.offsetTop + b.offsetHeight / 2 }; };
  const donde = (): [number, number] => { if (!mapa) return [x / (innerWidth * 0.4), y / (innerHeight * 0.3)]; const c = casa(), r = mapa.getBoundingClientRect(); return [((c.x + x - r.left) / r.width) * 2 - 1, ((c.y + y - r.top) / r.height) * 2 - 1]; };
  const poner = () => { b.style.transform = `translate(${x}px, ${y}px) rotate(${Math.max(-14, Math.min(14, x / 12))}deg)`; alMover?.(...donde()); };
  let cola = 0;
  /** Si va muy seguido se espera un momento, pero la última posición siempre sale: es donde se detuvo el dedo. */
  const mandar = (forzar = false) => { const t = performance.now(); clearTimeout(cola); if (!forzar && t - ultimo <= CADA) cola = window.setTimeout(() => mandar(true), CADA); else { ultimo = t; const [a, c] = donde(); red?.enviar({ t: 'mover', x: +a.toFixed(2), y: +c.toFixed(2) }); } };
  const brincar = () => { b.classList.remove('brinca'); void b.offsetWidth; b.classList.add('brinca'); fx?.brincar(color); red?.enviar({ t: 'toque', n: 1 }); };
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); clearTimeout(vuelta); x0 = e.clientX - x; y0 = e.clientY - y; lleva = true; lejos = false; b.classList.add('lleva'); });
  b.addEventListener('pointermove', (e) => {
    if (!lleva) return;
    const nx = e.clientX - x0, ny = e.clientY - y0;
    if (Math.hypot(nx - x, ny - y) > 6) lejos = true;
    if (!lejos) return;
    zumbido ??= fx?.volar(color); zumbido?.mover(-ny / (innerHeight * 0.3), Math.hypot(nx - x, ny - y) / Math.max(4, e.timeStamp - cuando)); cuando = e.timeStamp;
    if (mapa) { const c = casa(); x = Math.max(24 - c.x, Math.min(innerWidth - 24 - c.x, nx)); y = Math.max(24 - c.y, Math.min(innerHeight - 24 - c.y, ny)); }
    else { x = Math.max(-innerWidth * 0.4, Math.min(innerWidth * 0.4, nx)); y = Math.max(-innerHeight * 0.3, Math.min(innerHeight * 0.3, ny)); }
    poner(); mandar();
    if (e.timeStamp - brasa > 28) { brasa = e.timeStamp; const r = b.getBoundingClientRect(); chispear(r.left + r.width / 2, r.top + r.height * 0.6); }
  });
  const soltar = () => {
    if (!lleva) return; lleva = false; b.classList.remove('lleva'); zumbido?.soltar(); zumbido = undefined;
    if (!lejos) return brincar();
    mandar(true); if (!fija) vuelta = window.setTimeout(() => { x = y = 0; b.style.transform = ''; }, 3500);
  };
  b.addEventListener('pointerup', soltar); b.addEventListener('pointercancel', soltar);
  b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); brincar(); } });
  const dejar = alSacudir(() => { if (!lleva) { vibrar(20); brincar(); } });
  /** Vuela sola hasta un punto (de -1 a 1). */
  const ir = (a: number, c: number) => { x = a * innerWidth * 0.4; y = c * innerHeight * 0.3; poner(); mandar(true); };
  /** Vuela sola hasta el centro de un elemento. */
  const irA = (e: Element) => { const r = e.getBoundingClientRect(), c = casa(); x = r.left + r.width / 2 - c.x; y = r.top + r.height * 0.66 - c.y; poner(); mandar(true); };
  return Object.assign(() => { dejar(); clearTimeout(cola); clearTimeout(vuelta); zumbido?.soltar(); }, { ir, irA });
}

/** Mientras la Luna habla: casi a oscuras, para que los ojos vayan a la pantalla grande. */
function pCalma() {
  const v = h(`<div class="vista tenue"><p>Mira la pantalla grande</p><div class="centro"><button class="bicho" aria-label="Tu luciérnaga">${luciernaga(COLORES[color])}</button></div><p></p></div>`);
  const dejar = movible(v.querySelector<HTMLElement>('.bicho')!);
  mostrar(v, 'calma'); limpiar = dejar;
}

/** El primer toque sale enseguida; si siguen muy rápido, se juntan de a poquitos para no saturar la red. */
function alInstante(cada = 70) {
  let pend = 0, reloj = 0;
  const mandar = () => { reloj = 0; if (!pend) return; pend = red?.enviar({ t: 'toque', n: Math.min(10, pend) }) ? Math.max(0, pend - 10) : Math.min(10, pend); reloj = window.setTimeout(mandar, cada); };
  return { sumar() { pend++; if (!reloj) mandar(); }, parar() { clearTimeout(reloj); reloj = -1; } };
}

/** Un pie y luego el otro: cada toque es un pasito de los dos. */
function pPasos() {
  const v = h(`<div class="vista"><h1>¡Ayúdalos a caminar!</h1><div class="centro"><div class="pies"><button aria-label="Pie izquierdo">${pie(true)}</button><button aria-label="Pie derecho">${pie(false)}</button></div></div><div class="puentecito"></div></div>`);
  const bs = [...v.querySelectorAll<HTMLElement>('.pies button')];
  let turno = 0, llegaron = false;
  const marcar = () => bs.forEach((b, i) => b.classList.toggle('toca', i === turno && puente < 1)); marcar();
  const pisar = (i: number) => { if (puente >= 1 || i !== turno) return; turno = 1 - turno; envio.sumar(); vibrar(14); fx?.paso(i === 0); marcar(); };
  bs.forEach((b, i) => {
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); pisar(i); });
    b.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); pisar(i); } });
  });
  const envio = alInstante();
  mostrar(v, 'tarde');
  limpiar = envio.parar;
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
function pPuente(o: Extract<Vista, { tipo: 'puente' }>) {
  const v = h(`<div class="vista"><h1>¡Clava tablas!</h1>${o.juego ? '<p class="cuenta"></p>' : ''}<button class="centro martillar" aria-label="Martillar">${taller}</button><div class="puentecito"></div></div>`);
  const btn = v.querySelector<HTMLElement>('.martillar')!, mar = v.querySelector('#martillo')!, cl = v.querySelector<SVGGElement>('#clavo')!, tab = v.querySelector('#tabla')!;
  let hundido = 0, volando = false, mias = 0, resta = o.juego ?? 0;
  const acabo = () => (o.juego ? resta <= 0 : puente >= 1);
  const GOLPES = 5;
  const pegar = () => {
    if (acabo()) return;
    envio.sumar(); vibrar(12); fx?.martillo(hundido / GOLPES);
    mar.classList.add('pega'); setTimeout(() => mar.classList.remove('pega'), 70);
    if (volando) return;
    cl.setAttribute('transform', `translate(0 ${(++hundido / GOLPES) * 62})`);
    if (hundido >= GOLPES) {
      volando = true; mias++; contar(); vibrar([20, 30, 40]); fx?.tabla(); tab.classList.add('vuela');
      setTimeout(() => { hundido = 0; volando = false; cl.setAttribute('transform', ''); tab.classList.remove('vuela'); }, 480);
    }
  };
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); pegar(); });
  btn.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); pegar(); } });
  const envio = alInstante();
  const contar = () => texto(v.querySelector('.cuenta'), resta > 0 ? `${mias} ${mias === 1 ? 'tabla' : 'tablas'}. Quedan ${Math.ceil(resta)} segundos` : '');
  const reloj = o.juego ? setInterval(() => { resta -= 0.25; contar(); if (resta <= 0) { clearInterval(reloj); vibrar([80, 60, 120]); fx?.silbato(true); texto(v.querySelector('h1'), `¡Tiempo! Clavaste ${mias} ${mias === 1 ? 'tabla' : 'tablas'}`); } }, 250) : 0;
  contar(); mostrar(v, 'tarde');
  limpiar = () => { envio.parar(); clearInterval(reloj); };
  let ultimo = -1;
  if (!o.juego) refrescar = () => {
    if (puente === ultimo) return; ultimo = puente;
    v.querySelector('.puentecito')!.innerHTML = puentecito(puente);
    if (puente >= 1) { texto(v.querySelector('h1'), '¡Lo logramos! Mira la pantalla'); vibrar([40, 60, 80]); fx?.logro(); }
  };
  refrescar();
}

/** Un botón grande para tocar muchas veces: devolver la pelota, subir la pesa o mandar buenos deseos. */
function pToques(o: Extract<Vista, { tipo: 'toques' }>) {
  const c = COLORES[color], dibujo = o.motivo === 'pelota' ? palaYpelota(c) : o.motivo === 'pesa' ? pesa(c) : chispa(c);
  const v = h(`<div class="vista"><h1></h1><button class="centro martillar ${o.motivo}" aria-label="Tocar">${dibujo}</button><div class="puentecito"></div></div>`), b = v.querySelector<HTMLElement>('.martillar')!;
  let cuantos = 0, lado = 1;
  const dar = () => {
    cuantos++; envio.sumar(); vibrar(12); lado = -lado; b.style.setProperty('--lado', String(lado));
    if (o.motivo === 'pelota') fx?.raqueta(); else if (o.motivo === 'pesa') fx?.pesa(); else fx?.deseo(color + (cuantos % 3));
    b.classList.remove('da'); void b.offsetWidth; b.classList.add('da');
    if (o.motivo === 'anillos') { const d = h(`<div class="vuelo">${ICONO.corazon}</div>`), q = b.getBoundingClientRect(); d.style.cssText = `left:${q.left + q.width / 2 - 37}px;top:${q.top + q.height / 2 - 37}px;--dx:${(Math.random() - 0.5) * 160}px;--g:${(Math.random() - 0.5) * 70}deg`; document.body.append(d); setTimeout(() => d.remove(), 1050); }
  };
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); dar(); });
  b.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); dar(); } });
  const envio = alInstante();
  mostrar(v, o.motivo === 'pelota' ? 'tarde' : 'noche');
  limpiar = envio.parar;
  let ultimo = -1;
  refrescar = () => {
    v.classList.toggle('frio', fuerza === 0 && puente < 1);
    texto(v.querySelector('h1'), puente >= 1 ? o.logro : fuerza === 0 ? '¡Se congela! ¡Más rápido!' : o.titulo);
    if (puente === ultimo) return; const antes = ultimo; ultimo = puente;
    v.querySelector('.puentecito')!.innerHTML = o.motivo === 'anillos' ? anillos(puente) : focos(puente);
    if (puente >= 1 && antes >= 0) { vibrar([40, 60, 80]); fx?.logro(); }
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
    texto(v.querySelector('h1'), puente >= 1 ? '¡Todas encendidas!' : fuerza === 0 ? '¡Se congela! ¡Lancen más!' : 'Lanza tu avioncito'); v.classList.toggle('frio', fuerza === 0 && puente < 1);
    if (puente === ultimo) return; ultimo = puente;
    v.querySelector('.puentecito')!.innerHTML = focos(puente);
  };
  refrescar();
}

/** Mientras los dedos estén en la llama, el globo sube hacia su estrella; al soltar, baja. */
function pGlobo(_o: Extract<Vista, { tipo: 'globo' }>) {
  const v = h(`<div class="vista"><h1></h1><div class="centro globo"><div class="subida"></div><button class="fogata" aria-label="Avivar la llama del globo">${fogata}</button></div><p class="pie"></p></div>`);
  const b = v.querySelector<HTMLElement>('.fogata')!;
  let prendida = false, calor = 0, llego = false, ultimo = -1;
  const poner = (si: boolean) => { if (prendida === si) return; prendida = si; b.classList.toggle('viva', si); if (si) { vibrar(20); if (performance.now() - ultimoCalor > 120) { clearInterval(envio); calentar(); envio = window.setInterval(calentar, 250); } } refrescar(); };
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); poner(true); });
  for (const f of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) b.addEventListener(f, () => poner(false));
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); poner(true); } });
  b.addEventListener('keyup', () => poner(false));
  let ultimoCalor = 0;
  const calentar = () => {
    ultimoCalor = performance.now(); calor = Math.max(0, Math.min(1, calor + (prendida ? 0.12 : -0.1))); b.style.setProperty('--calor', calor.toFixed(2));
    if (prendida) { if (!llego) red?.enviar({ t: 'toque', n: 2 }); fx?.llama(calor); }
  };
  let envio = window.setInterval(calentar, 250);
  mostrar(v, 'tarde');
  limpiar = () => clearInterval(envio);
  refrescar = () => {
    if (puente >= 1 && !llego) { llego = true; vibrar([40, 60, 80]); fx?.logro(); }
    if (puente !== ultimo) { ultimo = puente; v.querySelector('.subida')!.innerHTML = subida(puente); }
    texto(v.querySelector('h1'), llego ? '¡Llegaron a la estrella!' : prendida ? '¡Sube! No lo sueltes' : 'Deja el dedo aquí para subir el globo');
    texto(v.querySelector('.pie'), llego ? 'Mira la pantalla' : 'Con todos los dedos puestos llega a la estrella. Si sueltan, baja.');
  };
  refrescar();
}

function lanzar(r: Reaccion, desde: Element) {
  const c = desde.getBoundingClientRect(), e = h(`<div class="vuelo">${ICONO[r]}</div>`);
  e.style.cssText = `left:${c.left + c.width / 2 - 37}px;top:${c.top + c.height / 2 - 37}px;--dx:${(Math.random() - 0.5) * 140}px;--g:${(Math.random() - 0.5) * 70}deg`;
  document.body.append(e); setTimeout(() => e.remove(), 1050);
  fx?.reaccion(r); vibrar(15); red?.enviar({ t: 'reaccion', r });
}
/** La luciérnaga vuela por la pantalla grande y desde donde esté lanza cosas distintas en cada escena. */
function pMira(o: Extract<Vista, { tipo: 'mira' }>) {
  const v = h(`<div class="vista"><h1></h1><div class="centro"><button class="bicho" aria-label="Tu luciérnaga: arrástrala o tócala">${luciernaga(COLORES[color])}</button></div><div class="fila">${(o.cosas ?? ['corazon', 'estrella', 'risa']).map((r) => `<button data-r="${r}" aria-label="${NOMBRE_R[r]}">${ICONO[r]}</button>`).join('')}</div></div>`);
  texto(v.querySelector('h1'), o.titulo);
  const b = v.querySelector<HTMLElement>('.bicho')!, dejar = movible(b);
  v.querySelectorAll<HTMLElement>('[data-r]').forEach((x) => { x.onclick = () => lanzar(x.dataset.r as Reaccion, b); });
  mostrar(v, o.ambiente); limpiar = dejar;
}

/** Hoja para dibujar: la luciérnaga va en la punta del trazo, dejando su estela, aquí y en la pantalla grande. */
const NOMBRE_T = ['Naranja', 'Amarillo', 'Verde', 'Celeste', 'Azul', 'Rosado', 'Rojo', 'Lima', 'Blanco', 'Morado', 'Marrón', 'Negro'];
let miGrosor = 1;
function dibujar(titulo: string, ambiente: string, pie: string) {
  const svg = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const v = h(`<div class="vista dibujar"><h1></h1><div class="centro"><div class="marco-hoja"><canvas class="hoja" aria-label="Hoja para dibujar con el dedo"></canvas><div class="pluma">${luciernaga(COLORES[color])}</div></div></div>
<div class="tintas">${PINTURAS.map((c, i) => `<button style="--c:${c}" data-tinta="${i}" aria-label="${NOMBRE_T[i]}"></button>`).join('')}</div>
<div class="utiles">${['fino', 'mediano', 'grueso'].map((n, i) => `<button data-grosor="${i}" aria-label="Lápiz ${n}"><i style="--t:${[7, 14, 26][i]}px"></i></button>`).join('')}<button data-tinta="${BORRADOR}" aria-label="Borrador">${svg('<path d="m8.5 19.5-5-5a1.6 1.6 0 0 1 0-2.2l8.3-8.3a1.6 1.6 0 0 1 2.2 0l5.5 5.5a1.6 1.6 0 0 1 0 2.2l-7.8 7.8ZM7.8 8l7.7 7.7M8.5 19.5H20"/>')}</button><button class="deshacer" aria-label="Deshacer el último trazo">${svg('<path d="M8 5 4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11H9"/>')}</button><button class="vaciar" aria-label="Borrar todo">${svg('<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10.5 11v5M13.5 11v5"/>')}</button></div>
<p class="gente"></p><button class="principal" disabled>Enviar</button></div>`);
  texto(v.querySelector('h1'), titulo); texto(v.querySelector('.gente'), pie);
  const hoja = new Hoja(v.querySelector('canvas')!), pluma = v.querySelector<HTMLElement>('.pluma')!; let ultimo = 0, zumbido: Continuo | undefined;
  const elegir = () => {
    v.querySelectorAll<HTMLElement>('[data-tinta]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.tinta! === hoja.tinta)));
    v.querySelectorAll<HTMLElement>('[data-grosor]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.grosor! === hoja.grosor)));
    v.style.setProperty('--tinta-actual', hoja.borrando ? '#fff6e4' : PINTURAS[hoja.tinta]);
  };
  // Se empieza con el color de su luciérnaga
  hoja.tinta = color; hoja.grosor = miGrosor; elegir();
  v.querySelectorAll<HTMLElement>('[data-tinta]').forEach((b) => { b.onclick = () => { hoja.tinta = +b.dataset.tinta!; elegir(); fx?.boton(); }; });
  v.querySelectorAll<HTMLElement>('[data-grosor]').forEach((b) => { b.onclick = () => { hoja.grosor = miGrosor = +b.dataset.grosor!; elegir(); fx?.boton(); }; });
  hoja.alTrazar = (x, y, fin) => {
    pluma.style.left = `${x * 100}%`; pluma.style.top = `${y * 100}%`; const t = performance.now();
    if (fin) { zumbido?.soltar(); zumbido = undefined; if (hoja.lleno()) texto(v.querySelector('.gente'), 'Se acabó la tinta. Deshaz un trazo para seguir'); }
    else { zumbido ??= fx?.volar(color); zumbido?.mover(1 - y * 2, 0.5); const r = hoja.cv.getBoundingClientRect(); chispear(r.left + x * r.width, r.top + y * r.height, hoja.borrando ? '#fff6e4' : PINTURAS[hoja.tinta]); }
    if (fin || t - ultimo > CADA) { ultimo = t; red?.enviar({ t: 'mover', x: +(x * 1.6 - 0.8).toFixed(2), y: +(y * 1.6 - 0.8).toFixed(2) }); }
  };
  v.querySelector<HTMLElement>('.deshacer')!.onclick = () => { hoja.deshacer(); fx?.boton(); };
  v.querySelector<HTMLElement>('.vaciar')!.onclick = () => { hoja.vaciar(); fx?.boton(); };
  mostrar(v, ambiente); limpiar = () => zumbido?.soltar();
  return { v, hoja, b: v.querySelector<HTMLButtonElement>('.principal')! };
}
/** Al enviar, el dibujo sale volando a la pantalla grande. */
function pDibujo(o: Extract<Vista, { tipo: 'dibujo' }>) {
  const { v, hoja, b } = dibujar(o.titulo, o.ambiente, 'Dibuja con tu luciérnaga');
  hoja.alCambiar = () => { b.disabled = !hoja.trazos.length; };
  b.onclick = () => {
    if (!hoja.trazos.length || !red?.enviar({ t: 'dibujo', trazos: hoja.trazos })) return;
    vibrar([20, 40, 60]); fx?.linterna();
    const c = hoja.cv, copia = h('<canvas class="hoja vuela"></canvas>') as HTMLCanvasElement, r = c.getBoundingClientRect(); copia.width = c.width; copia.height = c.height; copia.getContext('2d')!.drawImage(c, 0, 0); copia.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px`; document.body.append(copia); setTimeout(() => copia.remove(), 900);
    hoja.vaciar(); texto(v.querySelector('.gente'), '¡Míralo en la pantalla grande! Puedes hacer otro');
  };
}

// ───────── Las pruebas del Heraldo ─────────
const entorno = () => ({ color: COLORES[color], tono: color, fx, vibrar, puntos: (n: number) => { red?.enviar({ t: 'puntos', n }); }, mover: (x: number, y: number) => { red?.enviar({ t: 'mover', x: +x.toFixed(2), y: +y.toFixed(2) }); } });

function pEstrellas(o: Extract<Vista, { tipo: 'estrellas' }>) {
  const v = h(`<div class="vista"><h1>Atrapa las doradas</h1><div class="centro cielo"></div><p class="gente">Lleva tu luciérnaga con el dedo. Las rojas restan 2</p></div>`);
  mostrar(v, 'noche');
  limpiar = estrellas(v.querySelector('.cielo')!, o.juego, entorno(), (n) => { fx?.silbato(true); vibrar([80, 60, 120]); texto(v.querySelector('h1'), `¡Tiempo! Atrapaste ${n}`); texto(v.querySelector('.gente'), 'Mira la pantalla grande'); });
}
function pReflejos() {
  const v = h(`<div class="vista reflejo"><button class="todo"><h1></h1><p></p></button></div>`), b = v.querySelector<HTMLElement>('.todo')!;
  const poner = (e: string, t: string, nota: string) => { v.dataset.e = e; texto(v.querySelector('h1'), t); texto(v.querySelector('p'), nota); };
  mostrar(v, 'calma');
  limpiar = reflejos(poner, b, entorno(), (n) => { fx?.logro(); poner('bien', `${n} puntos`, 'Mira la pantalla grande'); });
}
/** El retrato se va viendo en la pantalla grande mientras se dibuja; no hay que entregarlo. */
function pRetrato(o: Extract<Vista, { tipo: 'retrato' }>) {
  let resta = o.juego; const { v, hoja, b } = dibujar('Dibuja al Heraldo', 'noche', ''), callar = limpiar; b.remove();
  let cambio = false; miElegido = ''; const mandar = () => { if (cambio && red?.enviar({ t: 'dibujo', trazos: hoja.trazos })) cambio = false; };
  const pintar = () => texto(v.querySelector('.gente'), resta <= 0 ? '¡Tiempo! Ya está colgado en palacio' : `Una estrella con corona y bigote. Quedan ${Math.ceil(resta)} segundos`), traza = hoja.alTrazar!;
  hoja.alTrazar = (x, y, fin) => { traza(x, y, fin); if (fin) mandar(); };
  hoja.alCambiar = () => { cambio = true; };
  const reloj = setInterval(() => {
    resta -= 0.5; pintar(); if (resta % 1 === 0 || resta <= 0.5) mandar();
    if (resta <= 0) { clearInterval(reloj); v.classList.add('cerrado'); fx?.silbato(true); }
  }, 500);
  pintar(); limpiar = () => { clearInterval(reloj); callar?.(); };
}
/** Por quién votó, para que siga marcado si la pantalla se vuelve a pintar. */
let miElegido = '';
function pGaleria(o: Extract<Vista, { tipo: 'galeria' }>) {
  // Nadie vota por el suyo, salvo que esté a solas en la sala
  const solo = () => gente.filter((p) => p.conectada).length <= 1, aSolas = solo(), autores = o.autores ?? [], vale = (q: string) => aSolas || q !== id, hay = autores.some((a) => vale(a.id));
  // Los mismos sitios que en la pantalla grande
  const { col, filas } = colgados(autores.length), fila = (f: number) => autores.slice(f * col, (f + 1) * col).map((a) => `<button style="--c:${COLORES[a.color]};width:${100 / col}%" class="autor" data-id="${autores.indexOf(a)}"><span></span></button>`).join('');
  const v = h(`<div class="vista votar galeria"><h1>${hay ? '¿Cuál es el mejor retrato?' : autores.length ? 'El tuyo es el único retrato' : 'Nadie dibujó al Heraldo'}</h1><div class="mapa" style="--n:${col}">${Array.from({ length: filas }, (_, f) => `<div>${fila(f)}</div>`).join('')}</div><div class="pista"><button class="bicho" aria-label="Tu luciérnaga: llévala a un retrato">${luciernaga(COLORES[color])}</button></div><p class="gente"></p></div>`);
  const bs = [...v.querySelectorAll<HTMLButtonElement>('.autor')], mapa = v.querySelector<HTMLElement>('.mapa')!; let cerrada = false, sobre = -1, espera = 0, listo = false;
  const votar = () => { clearTimeout(espera); espera = 0; const q = autores[sobre], quien = q && vale(q.id) ? q.id : ''; if (cerrada || quien === miElegido) return; if (red?.enviar({ t: 'elige', quien })) miElegido = quien; };
  const marcar = () => {
    bs.forEach((b, i) => { b.classList.toggle('mia', i === sobre && vale(autores[i].id)); b.classList.toggle('propio', !vale(autores[i].id)); });
    const n = autores[sobre], nom = n?.id === id ? 'tu retrato' : `el retrato de ${n?.nombre}`, votado = autores.find((a) => a.id === miElegido);
    texto(v.querySelector('.gente'), !hay ? 'Mira la pantalla grande' : cerrada ? (votado ? `¡Listo! Votaste por ${votado.id === id ? 'tu retrato' : votado.nombre}` : 'Se acabó el tiempo para votar') : !n ? 'Lleva tu luciérnaga hasta un retrato' : vale(n.id) ? `Estás sobre ${nom}` : 'Ese es el tuyo: elige otro');
  };
  const vuelo = movible(v.querySelector<HTMLElement>('.bicho')!, { fija: true, mapa, alMover: (x, y) => {
    if (!listo || cerrada) return; const r = mapa.getBoundingClientRect(), px = r.left + ((x + 1) / 2) * r.width, py = r.top + ((y + 1) / 2) * r.height;
    const k = bs.findIndex((b) => { const q = b.getBoundingClientRect(); return px >= q.left && px < q.right && py >= q.top && py < q.bottom; });
    if (k === sobre) return; sobre = k; if (k >= 0 && vale(autores[k].id)) { vibrar(25); fx?.votar(k % 4); }
    marcar(); clearTimeout(espera); espera = window.setTimeout(votar, 90);
  } });
  bs.forEach((b, i) => { const n = autores[i].id === id ? 'El tuyo' : autores[i].nombre; texto(b.querySelector('span'), n); b.style.setProperty('--l', String(Math.max(4, ...n.split(' ').map((p) => p.length)))); b.setAttribute('aria-label', autores[i].id === id ? 'Tu retrato' : `Ir al retrato de ${autores[i].nombre}`); b.onclick = () => { if (!cerrada && vale(autores[i].id)) vuelo.irA(b); }; });
  // El marcador dice cuándo se cierra la votación
  refrescar = () => { if (solo() !== aSolas) { if (!solo() && miElegido === id) miElegido = ''; pintar(); return; } const ya = marcador?.fase === 'cerrado'; if (ya !== cerrada) { if (ya && espera) votar(); cerrada = ya; v.classList.toggle('cerrado', cerrada); marcar(); } };
  mostrar(v, 'noche'); limpiar = () => { vuelo(); if (espera) votar(); };
  const antes = autores.findIndex((a) => a.id === miElegido); if (antes >= 0) { sobre = antes; vuelo.irA(bs[antes]); } else miElegido = '';
  listo = true; red?.enviar({ t: 'elige', quien: miElegido }); marcar(); refrescar();
}
const PUESTO = ['', '1.er', '2.º', '3.er'];
/** Cómo va cada quien. En el podio espera a que el Heraldo diga el nombre. */
function pTabla(o: Extract<Vista, { tipo: 'tabla' }>) {
  const v = h(`<div class="vista"><h1></h1><div class="centro"><ol class="puntos"></ol></div><p class="gente"></p></div>`); let dicho = '';
  mostrar(v, 'noche');
  refrescar = () => {
    const f = marcador?.filas ?? [], yo = f.find((x) => x.id === id), lugar = yo ? f.filter((x) => x.puntos > yo.puntos).length + 1 : 0, misterio = o.final && marcador?.fase !== 'podio', gano = lugar === 1 && !!yo?.puntos;
    const t = marcador?.fase === 'perdido' ? 'Se acabó el cuento' : misterio ? 'La corona es para…' : o.final ? (gano ? '¡La corona es tuya!' : lugar ? `Quedaste de ${PUESTO[lugar] ?? lugar + '.º'} lugar` : '¡Un aplauso!') : yo ? `Llevas ${yo.puntos} puntos` : 'Así van';
    texto(v.querySelector('h1'), t);
    if (t !== dicho) { dicho = t; if (o.final && !misterio && !calma) { if (gano) { fx?.logro(); vibrar([60, 60, 60, 60, 200]); } else fx?.acierto(); } }
    texto(v.querySelector('.gente'), marcador?.fase === 'perdido' ? 'Prepárate: hay otra oportunidad' : '');
    v.querySelector('.puntos')!.replaceChildren(...(misterio || marcador?.fase === 'perdido' ? [] : f.slice(0, 7).map((x) => { const p = gente.find((g) => g.id === x.id), li = h('<li><span></span><b></b></li>'); li.style.setProperty('--c', COLORES[p?.color ?? 0]); li.classList.toggle('yo', x.id === id); texto(li.querySelector('span'), p?.nombre ?? ''); texto(li.querySelector('b'), String(x.puntos)); return li; })));
  };
  refrescar();
}

// ───────── La foto que se limpia entre todos ─────────
let mural: Mural | null = null;
/** Fotos bajadas y dibujadas desde que se entra, para que aparezcan al momento. */
const listas = new Map<string, Promise<HTMLCanvasElement | null>>();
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
  void (listas.get(o.src) ?? Promise.resolve(null)).then((cv) => cv ?? fotoCuadrada(o.src, o.numero - 1, LADO)).then((cv) => { f.img.getContext('2d')!.drawImage(cv, 0, 0); if (foto === f) refrescar(); });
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
    envio = window.setInterval(() => { if (pend.length > 2 || (pend.length === 2 && !quieto)) mandar(); if (sucio) { sucio = false; copiar(mini); } }, 60);
    return () => { pintarFoto(); copiar(mini); const f = totalCuadros(mural!.filas) - mural!.hechos.length; texto(v.querySelector('.abajo b'), f === 1 ? 'Falta 1 cuadrito' : `Faltan ${f} cuadritos`); };
  };

  const mirarTodos = () => {
    const v = h(`<div class="vista"><h1></h1><div class="centro"><div class="cuadro" style="${caja({ w: 1, h: 1 })}"><canvas width="${LADO}" height="${LADO}"></canvas></div></div><p class="gente"></p></div>`), cv = v.querySelector('canvas')!;
    let sucio = false;
    alTrazo = (j, pts) => { sumar(j, pts); sucio = true; };
    envio = window.setInterval(() => { if (sucio) { sucio = false; copiar(cv); } }, 60);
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

/** Se vota con la luciérnaga: el lado donde está es su respuesta. En el medio no cuenta. */
function pEncuesta(o: Extract<Vista, { tipo: 'encuesta' }>) {
  const n = o.opciones.length, v = h(`<div class="vista votar${n === 2 ? ' dos-lados' : ''}"><div class="zonas">${o.opciones.map((_, i) => `<button class="zona" style="--c:${['#3f8f9c', '#d9604c', '#c98a2c', '#8a6bbd'][i % 4]}"><span></span><b></b></button>`).join('')}</div><h1></h1><div class="centro"><button class="bicho" aria-label="Tu luciérnaga: llévala a un lado">${luciernaga(COLORES[color])}</button></div><p class="gente"></p></div>`);
  texto(v.querySelector('h1'), o.pregunta);
  const zs = [...v.querySelectorAll<HTMLElement>('.zona')], lado = (x: number) => (n === 2 ? (x < -0.24 ? 0 : x > 0.24 ? 1 : -1) : Math.max(0, Math.min(n - 1, Math.floor(((x + 1) / 2) * n))));
  let aqui = miVoto ?? -1, espera = 0, listo = false;
  const votar = () => { clearTimeout(espera); espera = window.setTimeout(() => { if (o.cerrada || (miVoto ?? -1) === aqui) return; miVoto = aqui < 0 ? undefined : aqui; red?.enviar({ t: 'voto', encuesta: o.id, opcion: aqui }); refrescar(); }, 90); };
  const b = v.querySelector<HTMLElement>('.bicho')!;
  const vuelo = movible(b, { fija: true, alMover: (x) => { const k = lado(x); if (!listo || o.cerrada || k === aqui) return; aqui = k; if (k >= 0) { vibrar(25); fx?.votar(k); } votar(); refrescar(); } });
  const centro = (i: number) => ((i + 0.5) / n) * 2 - 1;
  zs.forEach((z, i) => { texto(z.querySelector('span'), o.opciones[i]); z.setAttribute('aria-label', `Ir al lado de ${o.opciones[i]}`); z.onclick = () => { if (!o.cerrada) vuelo.ir(centro(i) * 1.1, (Math.random() - 0.5) * 0.7); }; });
  mostrar(v, 'ocaso'); limpiar = () => { vuelo(); if (espera) { clearTimeout(espera); if (!o.cerrada && (miVoto ?? -1) !== aqui && vista.tipo === 'encuesta' && vista.id === o.id && !vista.cerrada) red?.enviar({ t: 'voto', encuesta: o.id, opcion: aqui }); } };
  if (miVoto !== undefined) vuelo.ir(centro(miVoto) * 1.1, 0); else if (!o.cerrada) vuelo.ir(0, 0);
  // Con tres o más opciones no hay medio: no cuenta hasta que la mueva
  listo = true;
  let recuperado = miVoto !== undefined;
  refrescar = () => {
    const tot = conteo.reduce((a, c) => a + c, 0), max = Math.max(0, ...conteo);
    if (!recuperado && miVoto !== undefined && aqui < 0) { recuperado = true; aqui = miVoto; vuelo.ir(centro(miVoto) * 1.1, 0); }
    zs.forEach((z, i) => {
      z.classList.toggle('mia', aqui === i); z.classList.toggle('gana', !!o.cerrada && !o.espera && (o.correcta == null ? conteo[i] === max && max > 0 : o.correcta === i));
      texto(z.querySelector('b'), o.cerrada && tot ? String(conteo[i] ?? 0) : '');
    });
    texto(v.querySelector('.gente'), o.espera ? 'El jurado delibera…' : o.cerrada ? 'Votación cerrada' : aqui < 0 ? 'Lleva tu luciérnaga al lado de tu respuesta' : `Estás del lado de ${o.opciones[aqui]}`);
  };
  refrescar();
  if (o.cerrada && !o.espera && miVoto !== undefined) { if (zs[miVoto]?.classList.contains('gana')) fx?.acierto(); else fx?.casi(); }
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
else {
  // Las letras primero, para que nada salte al aparecer; si la red anda mal, se entra igual
  await Promise.race([Promise.all(['400 40px "Caprasimo"', '700 40px "Figtree Variable"'].map((f) => document.fonts.load(f, 'áñ¿Aa'))).catch(() => {}), new Promise((r) => setTimeout(r, 3000))]);
  entrada();
}
