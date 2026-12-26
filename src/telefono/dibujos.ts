import type { Reaccion } from '../compartido/protocolo';

export const ICONO: Record<Reaccion, string> = {
  corazon: `<svg class="ico" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 90C44 80 7 62 7 34 7 10 38 4 50 28 62 4 93 10 93 34 93 62 56 80 50 90Z" fill="#e4574c"/><path d="M20 34c0-10 7-15 14-15" fill="none" stroke="#ffb3a3" stroke-width="7" stroke-linecap="round"/></svg>`,
  estrella: `<svg class="ico" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 8l13 27 30 4-22 21 6 30-27-15-27 15 6-30L7 39l30-4z" fill="#f7b733" stroke="#f7b733" stroke-width="8" stroke-linejoin="round"/></svg>`,
  risa: `<svg class="ico" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="43" fill="#ffd45e"/><path d="M24 43q9-13 18 0M58 43q9-13 18 0" fill="none" stroke="#4b2b38" stroke-width="6" stroke-linecap="round"/><path d="M25 56h50q-3 25-25 25T25 56z" fill="#4b2b38"/></svg>`,
};

export const luciernaga = (color: string) => `<svg viewBox="0 0 200 200" aria-hidden="true">
<defs><radialGradient id="h"><stop offset="0" stop-color="${color}" stop-opacity=".95"/><stop offset=".5" stop-color="${color}" stop-opacity=".4"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs>
<circle cx="100" cy="124" r="98" fill="url(#h)"/>
<ellipse class="ala" cx="54" cy="84" rx="46" ry="21" transform="rotate(18 54 84)" fill="#fffdf2" opacity=".85"/><ellipse class="ala d" cx="146" cy="84" rx="46" ry="21" transform="rotate(-18 146 84)" fill="#fffdf2" opacity=".85"/>
<ellipse cx="100" cy="128" rx="35" ry="42" fill="${color}"/><path d="M69 118q31 14 62 0M67 137q33 14 66 0" fill="none" stroke="#4b2b38" stroke-opacity=".28" stroke-width="5"/>
<circle cx="100" cy="76" r="30" fill="#4b2b38"/><path d="M84 52q-6-22-20-22M116 52q6-22 20-22" fill="none" stroke="#4b2b38" stroke-width="5" stroke-linecap="round"/>
<circle cx="89" cy="74" r="8" fill="#fff"/><circle cx="111" cy="74" r="8" fill="#fff"/><circle cx="90" cy="75" r="4" fill="#2a1520"/><circle cx="110" cy="75" r="4" fill="#2a1520"/><path d="M91 90q9 8 18 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>`;

export const pie = (izq: boolean) => `<svg viewBox="0 0 120 220" aria-hidden="true"><g ${izq ? '' : 'transform="translate(120 0) scale(-1 1)"'} fill="#fff6e4" stroke="#5a2f45" stroke-width="7" stroke-linejoin="round"><path d="M58 14c30 0 44 26 42 58-2 26-10 36-12 58H34C32 104 18 84 18 56 18 30 34 14 58 14z"/><path d="M36 150h50c4 32-4 56-24 56s-30-24-26-56z"/></g></svg>`;

/** Dos corazones que se acercan según avanza la caminata. */
export const encuentro = (p: number) => {
  const c = (x: number, col: string) => `<path transform="translate(${x} 34) scale(.42)" d="M0 40C-6 30-43 12-43-16-43-40-12-46 0-22 12-46 43-40 43-16 43 12 6 30 0 40Z" fill="${col}"/>`;
  return `<svg viewBox="0 0 360 68" role="img" aria-label="Caminata al ${Math.round(p * 100)} por ciento"><path d="M24 58H336" stroke="#fff6e4" stroke-opacity=".45" stroke-width="6" stroke-linecap="round" stroke-dasharray="2 14"/>${c(28 + p * 136, '#2f7f8c')}${c(332 - p * 136, '#e4574c')}</svg>`;
};

export const mano = `<svg viewBox="0 0 120 170" aria-hidden="true"><g class="mano"><g class="rayos" stroke="#f0a63a" stroke-width="6" stroke-linecap="round"><path d="M60 14V2M26 24l-8-9M94 24l8-9M12 54H0M108 54h12"/></g><rect x="34" y="24" width="52" height="86" rx="10" fill="#3a1c2e"/><rect x="40" y="32" width="40" height="70" rx="4" fill="#ffd166"/><path d="M60 76c-3-5-14-10-14-20 0-9 11-10 14-2 3-8 14-7 14 2 0 10-11 15-14 20z" fill="#e4574c"/><path d="M36 170v-34c-10-8-14-22-12-40 1-8 11-8 11 0v18h40V96c0-3 3-5 6-5 8 0 9 6 9 12 0 20-6 26-14 34v33z" fill="#d99a72"/><path d="M35 84h10M35 97h10M35 110h10" stroke="#d99a72" stroke-width="12" stroke-linecap="round"/></g></svg>`;

export const taller = `<svg viewBox="0 0 360 400" aria-hidden="true">
<g id="tabla"><rect x="24" y="258" width="312" height="86" rx="14" fill="#a56a40"/><rect x="24" y="246" width="312" height="86" rx="14" fill="#d6a06c"/>
<path d="M44 272q80-12 150 2t126-4M44 304q70 12 140 0t136 4" fill="none" stroke="#b87c4e" stroke-width="5" stroke-linecap="round"/>
<circle cx="52" cy="289" r="7" fill="#7b5038"/><circle cx="308" cy="289" r="7" fill="#7b5038"/>
<g id="clavo"><rect x="133" y="196" width="12" height="72" fill="#8f97a8"/><rect x="118" y="186" width="42" height="13" rx="6" fill="#c3cad8"/></g><path d="M112 262h54v28h-54z" fill="#d6a06c"/><ellipse cx="139" cy="263" rx="15" ry="4" fill="#7b5038"/></g>
<g id="martillo"><rect x="150" y="146" width="180" height="24" rx="12" fill="#b8553f"/><rect x="112" y="112" width="54" height="78" rx="10" fill="#5b6478"/><rect x="108" y="170" width="62" height="20" rx="7" fill="#798399"/></g></svg>`;

export const puentecito = (p: number, n = 13) => {
  const t = Array.from({ length: n }, (_, i) => {
    const x = 30 + i * (300 / n), y = 24 + 18 * (1 - ((i + 0.5) / n * 2 - 1) ** 2), si = i < Math.round(p * n);
    return `<rect x="${x + 2}" y="${y}" width="${300 / n - 4}" height="9" rx="3" fill="${si ? '#ffd9a0' : 'rgb(255 246 228 / .28)'}"/>`;
  }).join('');
  return `<svg viewBox="0 0 360 62" role="img" aria-label="Puente al ${Math.round(p * 100)} por ciento"><path d="M0 62V26q0-6 8-6h24v42zM360 62V26q0-6-8-6h-24v42z" fill="#6fa54c"/>${t}</svg>`;
};

export const avion = (color: string) => `<svg viewBox="0 0 240 280" aria-hidden="true"><path d="M120 12 28 236l80-26z" fill="#fffaf0"/><path d="M120 12l92 224-80-26z" fill="#fff1da"/><path d="M120 12l-12 198 12 50 12-50z" fill="${color}"/><path d="M120 12l-12 198 12 50z" fill="#1d1433" opacity=".16"/></svg>`;

/** Guirnalda entre las dos azoteas. */
export const focos = (p: number, n = 13) => {
  const t = Array.from({ length: n }, (_, i) => {
    const q = (i + 0.5) / n, x = 24 + q * 312, y = 18 + Math.sin(q * Math.PI) * 26, si = i < Math.round(p * n);
    return `<circle cx="${x}" cy="${y + 8}" r="${si ? 8 : 6}" fill="${si ? '#ffd166' : 'rgb(255 246 228 / .28)'}"/>`;
  }).join('');
  return `<svg viewBox="0 0 360 68" role="img" aria-label="Luces al ${Math.round(p * 100)} por ciento"><path d="M12 14Q180 74 348 14" fill="none" stroke="#fff6e4" stroke-opacity=".5" stroke-width="3"/>${t}</svg>`;
};

export const fogata = `<svg viewBox="0 0 300 360" aria-hidden="true">
<g class="llama"><path d="M150 20c14 62 84 96 84 176 0 54-38 88-84 88s-84-34-84-88c0-44 26-62 40-94 8 18 18 26 28 30 4-40 2-74 16-112z" fill="#f08a3c"/><path d="M152 118c10 40 46 60 46 106 0 34-22 54-48 54s-48-20-48-52c0-28 16-40 24-60 8 10 14 14 18 14 2-24 2-42 8-62z" fill="#ffd166"/><ellipse cx="150" cy="244" rx="23" ry="30" fill="#fff6d8"/></g>
<rect x="86" y="284" width="128" height="26" rx="13" fill="#5b6478"/><rect x="110" y="306" width="80" height="40" rx="12" fill="#434a5e"/></svg>`;
