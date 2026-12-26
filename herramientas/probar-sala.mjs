// Prueba el servidor de verdad. Primero: npm run dev   Luego: npm run probar [ws://localhost:8787]
import assert from 'node:assert/strict';
const BASE = process.argv[2] ?? 'ws://localhost:8787';
const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const sala = Array.from({ length: 5 }, () => L[Math.floor(Math.random() * L.length)]).join('');
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

async function entrar(hola) {
  const ws = new WebSocket(`${BASE}/ws/${sala}`), msgs = [];
  ws.onmessage = (e) => e.data !== 'pong' && msgs.push(JSON.parse(e.data));
  await new Promise((r, x) => { ws.onopen = r; ws.onerror = () => x(new Error('No abre ' + BASE)); });
  const yo = {
    ws, msgs, mandar: (m) => ws.send(JSON.stringify(m)), ultimo: (t) => msgs.filter((m) => m.t === t).at(-1),
    async espera(t, ok = () => true) { for (let i = 0; i < 60; i++) { const m = msgs.filter((x) => x.t === t && ok(x)).at(-1); if (m) return m; await pausa(50); } throw new Error(`No llegó «${t}»`); },
  };
  if (hola) yo.mandar(hola);
  return yo;
}
const inv = (n) => ({ t: 'hola', rol: 'invitado', id: 'prueba-' + n, nombre: 'Prueba ' + n, color: n });
const LLAVE = 'x'.repeat(32), ENC = { tipo: 'encuesta', id: 'e1', pregunta: '¿?', opciones: ['A', 'B'] };

const pc = await entrar({ t: 'hola', rol: 'anfitrion', llave: LLAVE });
await pc.espera('gente');
const a = await entrar(inv(1)), b = await entrar(inv(2));
await pc.espera('gente', (m) => m.gente.length === 2);
a.mandar({ t: 'listo', listo: true });
await pc.espera('gente', (m) => m.gente.some((p) => p.listo));

pc.mandar({ t: 'vista', vista: { tipo: 'puente' } });
await a.espera('vista', (m) => m.vista.tipo === 'puente'); await b.espera('vista', (m) => m.vista.tipo === 'puente');
a.mandar({ t: 'toque', n: 5 }); assert.equal((await pc.espera('toque')).n, 5);
pc.mandar({ t: 'puente', progreso: 0.4 }); await b.espera('puente', (m) => m.progreso === 0.4);

a.mandar({ t: 'mover', x: 0.5, y: -7 });
const mov = await pc.espera('mover'); assert.deepEqual([mov.id, mov.x, mov.y], ['prueba-1', 0.5, -1], 'la luciérnaga se mueve y no se sale');
pc.mandar({ t: 'calma', si: true }); await a.espera('calma', (m) => m.si);

const tarde = await entrar(inv(3));
assert.equal((await tarde.espera('vista')).vista.tipo, 'puente', 'quien entra tarde ve el momento actual');
await tarde.espera('calma', (m) => m.si); pc.mandar({ t: 'calma', si: false }); await a.espera('calma', (m) => !m.si);
await tarde.espera('puente', (m) => m.progreso === 0.4);

const REC = { tipo: 'recuerdo', src: '', pie: 'x', numero: 1, secretos: [] };
const mural = { numero: 1, filas: [1, 1], quien: { 'prueba-1': 0, 'prueba-2': 1 }, hechos: [] };
pc.mandar({ t: 'vista', vista: REC }); pc.mandar({ t: 'mural', mural }); await a.espera('mural', (m) => m.mural.quien['prueba-1'] === 0);
a.mandar({ t: 'borrar', pts: [5, 6, 500, -4] });
for (const x of [pc, b]) { const m = await x.espera('borrar'); assert.deepEqual([m.id, m.pts], ['prueba-1', [5, 6, 99, 0]], 'todos ven el borrado'); }
assert.equal(a.ultimo('borrar'), undefined, 'el borrado propio no vuelve');
a.mandar({ t: 'cuadrito', i: 0 }); assert.equal((await pc.espera('cuadrito')).i, 0);
const tarde2 = await entrar(inv(4)); await tarde2.espera('mural'); tarde2.ws.close();
b.mandar({ t: 'luz' }); assert.equal((await pc.espera('luz')).id, 'prueba-2');

// Juegos: dibujos, puntos, retratos y marcador
a.mandar({ t: 'dibujo', trazos: [[4, 1, 2, 300, -4, 7], 'x', [], [5], [999, 8, 9]] }); assert.deepEqual((await pc.espera('dibujo')).trazos, [[4, 1, 2, 199, 0], [38, 8, 9]], 'el dibujo llega limpio, con su lápiz');
a.mandar({ t: 'dibujo', trazos: [] }); await pc.espera('dibujo', (m) => !m.trazos.length);
const lleno = Array.from({ length: 150 }, () => [38, ...Array(14).fill(199)]); a.mandar({ t: 'dibujo', trazos: lleno }); assert.deepEqual((await pc.espera('dibujo', (m) => m.trazos.length === 150)).trazos, lleno, 'un dibujo lleno cabe entero');
a.mandar({ t: 'puntos', n: 12.7 }); assert.equal((await pc.espera('puntos')).n, 12);
a.mandar({ t: 'elige', quien: 'prueba-1' }); a.mandar({ t: 'elige', quien: 'prueba-2' }); assert.equal((await pc.espera('elige')).quien, 'prueba-2'); assert.equal(pc.msgs.filter((m) => m.t === 'elige').length, 1, 'nadie vota por su propio retrato');
{
  const una = 'ZZZZ' + L[Math.floor(Math.random() * L.length)], abre = async (hola) => { const ws = new WebSocket(`${BASE}/ws/${una}`), msgs = []; ws.onmessage = (e) => msgs.push(e.data); await new Promise((r) => { ws.onopen = r; }); ws.send(JSON.stringify(hola)); await pausa(200); return { ws, msgs }; };
  const p = await abre({ t: 'hola', rol: 'anfitrion', llave: LLAVE }), s = await abre(inv(1)), votos = () => p.msgs.filter((m) => m.includes('"elige"')).length;
  s.ws.send(JSON.stringify({ t: 'elige', quien: 'prueba-1' })); await pausa(200); assert.equal(votos(), 1, 'a solas sí puede votar por el suyo');
  const o = await abre(inv(2)); s.ws.send(JSON.stringify({ t: 'elige', quien: 'prueba-1' })); await pausa(200); assert.equal(votos(), 1, 'con más gente ya no');
  for (const x of [p, s, o]) x.ws.close();
}
pc.mandar({ t: 'marcador', marcador: { filas: [{ id: 'prueba-1', ronda: 3, puntos: 100 }], fase: 'cerrado' } }); await b.espera('marcador', (m) => m.marcador.filas[0].puntos === 100);
pc.mandar({ t: 'puente', progreso: 0.5, fuerza: 0 }); await b.espera('puente', (m) => m.fuerza === 0);

pc.mandar({ t: 'vista', vista: ENC }); await a.espera('vista', (m) => m.vista.tipo === 'encuesta');
a.mandar({ t: 'voto', encuesta: 'e1', opcion: 0 }); a.mandar({ t: 'voto', encuesta: 'e1', opcion: 1 });
b.mandar({ t: 'voto', encuesta: 'e1', opcion: 1 }); b.mandar({ t: 'voto', encuesta: 'e1', opcion: 9 });
await pc.espera('votos', (m) => m.conteo[0] === 0 && m.conteo[1] === 2);
assert.deepEqual(pc.ultimo('votos').quienes, { 'prueba-1': 1, 'prueba-2': 1 }, 'la computadora sabe quién votó qué'); await a.espera('votos', (m) => m.conteo[1] === 2); assert.equal(a.msgs.some((m) => m.quienes), false, 'los teléfonos no');
a.mandar({ t: 'voto', encuesta: 'e1', opcion: -1 }); await pc.espera('votos', (m) => m.conteo[1] === 1); const van = pc.msgs.length;
a.mandar({ t: 'voto', encuesta: 'e1', opcion: 1 }); await pc.espera('votos', (m) => m.conteo[1] === 2 && pc.msgs.indexOf(m) >= van);
pc.mandar({ t: 'vista', vista: { ...ENC, cerrada: true } }); await a.espera('vista', (m) => m.vista.cerrada);
a.mandar({ t: 'voto', encuesta: 'e1', opcion: 0 }); await pausa(200);
assert.deepEqual(pc.ultimo('votos').conteo, [0, 2], 'cerrada no acepta votos');

a.mandar({ t: 'deseo', texto: '  Que   sean muy felices ' });
assert.equal((await pc.espera('deseos', (m) => m.deseos.length)).deseos[0].texto, 'Que sean muy felices');

const intruso = await entrar({ t: 'hola', rol: 'anfitrion', llave: 'y'.repeat(32) });
await intruso.espera('rechazado');
b.mandar({ t: 'vista', vista: { tipo: 'fin' } }); b.mandar({ t: 'calma', si: true }); b.mandar({ t: 'reiniciar' }); await pausa(200);
assert.equal(a.ultimo('vista').vista.tipo, 'encuesta', 'un teléfono no puede mandar en la presentación');
assert.equal(a.ultimo('calma').si, false, 'un teléfono no puede apagar a los demás');

b.ws.close(); await pc.espera('gente', (m) => m.gente.some((p) => p.id === 'prueba-2' && !p.conectada));
const b2 = await entrar(inv(2)); assert.equal((await b2.espera('votos')).tuyo, 1, 'al reconectar recuerda su voto');

pc.mandar({ t: 'reiniciar' }); await a.espera('reiniciada'); await pc.espera('deseos', (m) => !m.deseos.length);
for (const x of [pc, a, b2, tarde]) x.ws.close();
console.log('✓ Todo bien en la sala', sala);
process.exit(0);
