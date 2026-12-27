// Tests the real server. First: npm run dev   Then: npm run test:room [ws://localhost:8787]
import assert from 'node:assert/strict';
const BASE = process.argv[2] ?? 'ws://localhost:8787';
const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const room = Array.from({ length: 5 }, () => L[Math.floor(Math.random() * L.length)]).join('');
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

async function join(hello) {
  const ws = new WebSocket(`${BASE}/ws/${room}`), msgs = [];
  ws.onmessage = (e) => e.data !== 'pong' && msgs.push(JSON.parse(e.data));
  await new Promise((r, x) => { ws.onopen = r; ws.onerror = () => x(new Error('Could not open ' + BASE)); });
  const me = {
    ws, msgs, send: (m) => ws.send(JSON.stringify(m)), last: (t) => msgs.filter((m) => m.t === t).at(-1),
    async wait(t, ok = () => true) { for (let i = 0; i < 60; i++) { const m = msgs.filter((x) => x.t === t && ok(x)).at(-1); if (m) return m; await pause(50); } throw new Error(`"${t}" never arrived`); },
  };
  if (hello) me.send(hello);
  return me;
}
const guest = (n) => ({ t: 'hello', role: 'guest', id: 'tester-' + n, name: 'Guest ' + n, color: n });
const KEY = 'x'.repeat(32), POLL = { kind: 'poll', id: 'e1', question: '?', options: ['A', 'B'] };

const pc = await join({ t: 'hello', role: 'host', hostKey: KEY });
await pc.wait('people');
const a = await join(guest(1)), b = await join(guest(2));
await pc.wait('people', (m) => m.people.length === 2);
a.send({ t: 'ready', ready: true });
await pc.wait('people', (m) => m.people.some((p) => p.ready));

pc.send({ t: 'view', view: { kind: 'bridge' } });
await a.wait('view', (m) => m.view.kind === 'bridge'); await b.wait('view', (m) => m.view.kind === 'bridge');
a.send({ t: 'tap', n: 5 }); assert.equal((await pc.wait('tap')).n, 5);
pc.send({ t: 'bridge', amount: 0.4 }); await b.wait('bridge', (m) => m.amount === 0.4);

a.send({ t: 'move', x: 0.5, y: -7 });
const movement = await pc.wait('move'); assert.deepEqual([movement.id, movement.x, movement.y], ['tester-1', 0.5, -1], 'the firefly moves and stays in bounds');
pc.send({ t: 'calm', on: true }); await a.wait('calm', (m) => m.on);

const latecomer = await join(guest(3));
assert.equal((await latecomer.wait('view')).view.kind, 'bridge', 'latecomers see the current moment');
await latecomer.wait('calm', (m) => m.on); pc.send({ t: 'calm', on: false }); await a.wait('calm', (m) => !m.on);
await latecomer.wait('bridge', (m) => m.amount === 0.4);

const MEMORY = { kind: 'memory', src: '', caption: 'x', number: 1, secrets: [] };
const mural = { number: 1, rows: [1, 1], who: { 'tester-1': 0, 'tester-2': 1 }, done: [] };
pc.send({ t: 'view', view: MEMORY }); pc.send({ t: 'mural', mural }); await a.wait('mural', (m) => m.mural.who['tester-1'] === 0);
a.send({ t: 'wipe', pts: [5, 6, 500, -4] });
for (const x of [pc, b]) { const m = await x.wait('wipe'); assert.deepEqual([m.id, m.pts], ['tester-1', [5, 6, 99, 0]], 'everyone sees the wipe'); }
assert.equal(a.last('wipe'), undefined, 'your own wipe does not come back');
a.send({ t: 'tile', i: 0 }); assert.equal((await pc.wait('tile')).i, 0);
const latecomer2 = await join(guest(4)); await latecomer2.wait('mural'); latecomer2.ws.close();
b.send({ t: 'light' }); assert.equal((await pc.wait('light')).id, 'tester-2');

// Games: drawings, points, portraits and scoreboard
a.send({ t: 'drawing', strokes: [[4, 1, 2, 300, -4, 7], 'x', [], [5], [999, 8, 9]] }); assert.deepEqual((await pc.wait('drawing')).strokes, [[4, 1, 2, 199, 0], [38, 8, 9]], 'the drawing arrives sanitized, with its pencil');
a.send({ t: 'drawing', strokes: [] }); await pc.wait('drawing', (m) => !m.strokes.length);
const full = Array.from({ length: 150 }, () => [38, ...Array(14).fill(199)]); a.send({ t: 'drawing', strokes: full }); assert.deepEqual((await pc.wait('drawing', (m) => m.strokes.length === 150)).strokes, full, 'a full drawing fits whole');
a.send({ t: 'points', n: 12.7 }); assert.equal((await pc.wait('points')).n, 12);
a.send({ t: 'choose', who: 'tester-1' }); a.send({ t: 'choose', who: 'tester-2' }); assert.equal((await pc.wait('choose')).who, 'tester-2'); assert.equal(pc.msgs.filter((m) => m.t === 'choose').length, 1, 'nobody votes for their own portrait');
{
  const soloRoom = 'ZZZZ' + L[Math.floor(Math.random() * L.length)], openSocket = async (hello) => { const ws = new WebSocket(`${BASE}/ws/${soloRoom}`), msgs = []; ws.onmessage = (e) => msgs.push(e.data); await new Promise((r) => { ws.onopen = r; }); ws.send(JSON.stringify(hello)); await pause(200); return { ws, msgs }; };
  const p = await openSocket({ t: 'hello', role: 'host', hostKey: KEY }), s = await openSocket(guest(1)), votes = () => p.msgs.filter((m) => m.includes('"choose"')).length;
  s.ws.send(JSON.stringify({ t: 'choose', who: 'tester-1' })); await pause(200); assert.equal(votes(), 1, 'alone, they can vote for their own');
  const o = await openSocket(guest(2)); s.ws.send(JSON.stringify({ t: 'choose', who: 'tester-1' })); await pause(200); assert.equal(votes(), 1, 'with more people they cannot');
  for (const x of [p, s, o]) x.ws.close();
}
pc.send({ t: 'scoreboard', scoreboard: { rows: [{ id: 'tester-1', round: 3, points: 100 }], phase: 'closed' } }); await b.wait('scoreboard', (m) => m.scoreboard.rows[0].points === 100);
pc.send({ t: 'bridge', amount: 0.5, strength: 0 }); await b.wait('bridge', (m) => m.strength === 0);

pc.send({ t: 'view', view: POLL }); await a.wait('view', (m) => m.view.kind === 'poll');
a.send({ t: 'vote', poll: 'e1', option: 0 }); a.send({ t: 'vote', poll: 'e1', option: 1 });
b.send({ t: 'vote', poll: 'e1', option: 1 }); b.send({ t: 'vote', poll: 'e1', option: 9 });
await pc.wait('votes', (m) => m.tally[0] === 0 && m.tally[1] === 2);
assert.deepEqual(pc.last('votes').voterChoices, { 'tester-1': 1, 'tester-2': 1 }, 'the computer knows who voted for what'); await a.wait('votes', (m) => m.tally[1] === 2); assert.equal(a.msgs.some((m) => m.voterChoices), false, 'the phones do not');
a.send({ t: 'vote', poll: 'e1', option: -1 }); await pc.wait('votes', (m) => m.tally[1] === 1); const seenSoFar = pc.msgs.length;
a.send({ t: 'vote', poll: 'e1', option: 1 }); await pc.wait('votes', (m) => m.tally[1] === 2 && pc.msgs.indexOf(m) >= seenSoFar);
pc.send({ t: 'view', view: { ...POLL, closed: true } }); await a.wait('view', (m) => m.view.closed);
a.send({ t: 'vote', poll: 'e1', option: 0 }); await pause(200);
assert.deepEqual(pc.last('votes').tally, [0, 2], 'once closed it takes no votes');

a.send({ t: 'wish', text: '  May   you be very happy ' });
assert.equal((await pc.wait('wishes', (m) => m.wishes.length)).wishes[0].text, 'May you be very happy');

const intruder = await join({ t: 'hello', role: 'host', hostKey: 'y'.repeat(32) });
await intruder.wait('rejected');
b.send({ t: 'view', view: { kind: 'end' } }); b.send({ t: 'calm', on: true }); b.send({ t: 'reset' }); await pause(200);
assert.equal(a.last('view').view.kind, 'poll', 'a phone cannot control the presentation');
assert.equal(a.last('calm').on, false, 'a phone cannot dim the others');

b.ws.close(); await pc.wait('people', (m) => m.people.some((p) => p.id === 'tester-2' && !p.connected));
const b2 = await join(guest(2)); assert.equal((await b2.wait('votes')).yours, 1, 'after reconnecting it remembers its vote');

pc.send({ t: 'reset' }); await a.wait('wasReset'); await pc.wait('wishes', (m) => !m.wishes.length);
for (const x of [pc, a, b2, latecomer]) x.ws.close();
console.log('✓ All good in room', room);
process.exit(0);
