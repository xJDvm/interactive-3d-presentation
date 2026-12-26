import type { Reaccion } from './protocolo';

const svg = (dentro: string) => `<svg class="ico" viewBox="0 0 100 100" aria-hidden="true">${dentro}</svg>`;

/** Lo que se lanza desde los teléfonos. La pantalla grande usa estos mismos dibujos. */
export const ICONO: Record<Reaccion, string> = {
  corazon: svg('<path d="M50 90C44 80 7 62 7 34 7 10 38 4 50 28 62 4 93 10 93 34 93 62 56 80 50 90Z" fill="#e4574c"/><path d="M20 34c0-10 7-15 14-15" fill="none" stroke="#ffb3a3" stroke-width="7" stroke-linecap="round"/>'),
  estrella: svg('<path d="M50 8l13 27 30 4-22 21 6 30-27-15-27 15 6-30L7 39l30-4z" fill="#f7b733" stroke="#f7b733" stroke-width="8" stroke-linejoin="round"/>'),
  risa: svg('<circle cx="50" cy="50" r="43" fill="#ffd45e"/><path d="M24 43q9-13 18 0M58 43q9-13 18 0" fill="none" stroke="#4b2b38" stroke-width="6" stroke-linecap="round"/><path d="M25 56h50q-3 25-25 25T25 56z" fill="#4b2b38"/>'),
  aplauso: svg('<g stroke="#ffd166" stroke-width="6" stroke-linecap="round"><path d="M50 17V5M30 21l-7-10M70 21l7-10"/></g><g fill="#eeb48c" stroke="#8a5238" stroke-width="4" stroke-linejoin="round"><path d="M46 92C24 92 12 76 16 56l6-24q2-7 8-5t4 9l-2 12 12-18q4-6 9-2t2 9L46 92z"/><path d="M54 92c22 0 34-16 30-36l-6-24q-2-7-8-5t-4 9l2 12-12-18q-4-6-9-2t-2 9l9 55z"/></g>'),
  pelota: svg('<circle cx="50" cy="50" r="42" fill="#d9f25a"/><path d="M17 26q26 22 2 50M83 26q-26 22-2 50" fill="none" stroke="#fffef0" stroke-width="7" stroke-linecap="round"/>'),
  balon: svg('<circle cx="50" cy="50" r="42" fill="#fffaf0" stroke="#26306b" stroke-width="5"/><path d="M50 32l17 13-6 20H39l-6-20z" fill="#26306b"/><path d="M50 32V10M67 45l22-8M61 65l13 18M39 65L26 83M33 45l-22-8" stroke="#26306b" stroke-width="5"/>'),
  bola: svg('<circle cx="50" cy="50" r="42" fill="#1f2350" stroke="#8fa8ff" stroke-width="4"/><circle cx="50" cy="44" r="21" fill="#fffaf0"/><path d="M50 43a7 7 0 1 0-.1 0zM50 59a8 8 0 1 0-.1 0z" fill="none" stroke="#1f2350" stroke-width="5"/>'),
  pesa: svg('<rect x="22" y="45" width="56" height="10" rx="5" fill="#cfd6e2"/><rect x="15" y="22" width="16" height="56" rx="7" fill="#5cc8d7"/><rect x="69" y="22" width="16" height="56" rx="7" fill="#5cc8d7"/><rect x="4" y="34" width="11" height="32" rx="5" fill="#ffd166"/><rect x="85" y="34" width="11" height="32" rx="5" fill="#ffd166"/>'),
  nota: svg('<path d="M36 74V20l46-10v54" fill="none" stroke="#8fa8ff" stroke-width="9" stroke-linejoin="round"/><path d="M36 34l46-10" stroke="#8fa8ff" stroke-width="9"/><ellipse cx="25" cy="76" rx="16" ry="12" fill="#8fa8ff"/><ellipse cx="71" cy="66" rx="16" ry="12" fill="#8fa8ff"/>'),
  gato: svg('<path d="M14 88C6 60 10 34 12 10l24 17q14-4 28 0L88 10c2 24 6 50-2 78q-36 14-72 0z" fill="#eba862"/><circle cx="33" cy="52" r="8" fill="#2a2030"/><circle cx="67" cy="52" r="8" fill="#2a2030"/><path d="M45 64h10l-5 6zM50 70q-6 10-13 4M50 70q6 10 13 4" fill="#c4574c" stroke="#5a3428" stroke-width="4" stroke-linecap="round"/><path d="M4 62l18 3M4 76l18-3M96 62l-18 3M96 76l-18-3" stroke="#fff6ea" stroke-width="4" stroke-linecap="round"/>'),
  tomate: svg('<path d="M50 26c26-12 44 4 42 28S72 92 50 92 10 78 8 54s16-40 42-28z" fill="#e4473c"/><path d="M50 28c-4-12-18-14-24-8 6 0 10 4 10 10-8-2-12 2-14 8 8-4 18-2 28-10 10 8 20 6 28 10-2-6-6-10-14-8 0-6 4-10 10-10-6-6-20-4-24 8z" fill="#5f9a4c"/><path d="M22 52c0-8 4-12 8-13" fill="none" stroke="#ff9d90" stroke-width="6" stroke-linecap="round"/>'),
  helado: svg('<path d="M28 52h44L50 97z" fill="#e0a765"/><path d="M36 58l22 22M64 58L42 80" stroke="#b87c4e" stroke-width="4"/><circle cx="33" cy="40" r="19" fill="#ffb3a3"/><circle cx="67" cy="40" r="19" fill="#fff1d6"/><circle cx="50" cy="24" r="20" fill="#8fd6c8"/><circle cx="52" cy="6" r="6" fill="#e4574c"/>'),
  // Las dos mitades van separadas para que la pantalla grande las pueda abrir
  roto: svg('<g class="izq"><path d="M46 88C36 78 5 60 5 34 5 11 34 5 47 26L38 42 51 54 40 68z" fill="#e4574c"/><path d="M18 34c0-10 7-15 14-15" fill="none" stroke="#ffb3a3" stroke-width="7" stroke-linecap="round"/></g><g class="der"><path d="M54 88C64 78 95 60 95 34 95 12 69 5 55 24L47 41 60 53 49 69z" fill="#c9403c"/></g>'),
};
