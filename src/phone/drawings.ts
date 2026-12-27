import { PHONE_TEXT } from '../content/ui-text';

export const fireflySvg = (color: string) => `<svg viewBox="0 0 200 200" aria-hidden="true">
<defs><radialGradient id="h"><stop offset="0" stop-color="${color}" stop-opacity=".95"/><stop offset=".5" stop-color="${color}" stop-opacity=".4"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient></defs>
<circle cx="100" cy="124" r="98" fill="url(#h)"/>
<ellipse class="wing" cx="54" cy="84" rx="46" ry="21" transform="rotate(18 54 84)" fill="#fffdf2" opacity=".85"/><ellipse class="wing d" cx="146" cy="84" rx="46" ry="21" transform="rotate(-18 146 84)" fill="#fffdf2" opacity=".85"/>
<ellipse cx="100" cy="128" rx="35" ry="42" fill="${color}"/><path d="M69 118q31 14 62 0M67 137q33 14 66 0" fill="none" stroke="#4b2b38" stroke-opacity=".28" stroke-width="5"/>
<circle cx="100" cy="76" r="30" fill="#4b2b38"/><path d="M84 52q-6-22-20-22M116 52q6-22 20-22" fill="none" stroke="#4b2b38" stroke-width="5" stroke-linecap="round"/>
<circle cx="89" cy="74" r="8" fill="#fff"/><circle cx="111" cy="74" r="8" fill="#fff"/><circle cx="90" cy="75" r="4" fill="#2a1520"/><circle cx="110" cy="75" r="4" fill="#2a1520"/><path d="M91 90q9 8 18 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>`;

export const foot = (left: boolean) => `<svg viewBox="0 0 120 220" aria-hidden="true"><g ${left ? '' : 'transform="translate(120 0) scale(-1 1)"'} fill="#fff6e4" stroke="#5a2f45" stroke-width="7" stroke-linejoin="round"><path d="M58 14c30 0 44 26 42 58-2 26-10 36-12 58H34C32 104 18 84 18 56 18 30 34 14 58 14z"/><path d="M36 150h50c4 32-4 56-24 56s-30-24-26-56z"/></g></svg>`;

/** Two hearts that get closer as the walk progresses. */
export const meeting = (p: number) => {
  const c = (x: number, col: string) => `<path transform="translate(${x} 34) scale(.42)" d="M0 40C-6 30-43 12-43-16-43-40-12-46 0-22 12-46 43-40 43-16 43 12 6 30 0 40Z" fill="${col}"/>`;
  return `<svg viewBox="0 0 360 68" role="img" aria-label="${PHONE_TEXT.walkProgress(Math.round(p * 100))}"><path d="M24 58H336" stroke="#fff6e4" stroke-opacity=".45" stroke-width="6" stroke-linecap="round" stroke-dasharray="2 14"/>${c(28 + p * 136, '#2f7f8c')}${c(332 - p * 136, '#e4574c')}</svg>`;
};

export const hand = `<svg viewBox="0 0 120 170" aria-hidden="true"><g class="hand"><g class="rays" stroke="#f0a63a" stroke-width="6" stroke-linecap="round"><path d="M60 14V2M26 24l-8-9M94 24l8-9M12 54H0M108 54h12"/></g><rect x="34" y="24" width="52" height="86" rx="10" fill="#3a1c2e"/><rect x="40" y="32" width="40" height="70" rx="4" fill="#ffd166"/><path d="M60 76c-3-5-14-10-14-20 0-9 11-10 14-2 3-8 14-7 14 2 0 10-11 15-14 20z" fill="#e4574c"/><path d="M36 170v-34c-10-8-14-22-12-40 1-8 11-8 11 0v18h40V96c0-3 3-5 6-5 8 0 9 6 9 12 0 20-6 26-14 34v33z" fill="#d99a72"/><path d="M35 84h10M35 97h10M35 110h10" stroke="#d99a72" stroke-width="12" stroke-linecap="round"/></g></svg>`;

export const workshop = `<svg viewBox="0 0 360 400" aria-hidden="true">
<g id="plank"><rect x="24" y="258" width="312" height="86" rx="14" fill="#a56a40"/><rect x="24" y="246" width="312" height="86" rx="14" fill="#d6a06c"/>
<path d="M44 272q80-12 150 2t126-4M44 304q70 12 140 0t136 4" fill="none" stroke="#b87c4e" stroke-width="5" stroke-linecap="round"/>
<circle cx="52" cy="289" r="7" fill="#7b5038"/><circle cx="308" cy="289" r="7" fill="#7b5038"/>
<g id="nail"><rect x="133" y="196" width="12" height="72" fill="#8f97a8"/><rect x="118" y="186" width="42" height="13" rx="6" fill="#c3cad8"/></g><path d="M112 262h54v28h-54z" fill="#d6a06c"/><ellipse cx="139" cy="263" rx="15" ry="4" fill="#7b5038"/></g>
<g id="hammer"><rect x="150" y="146" width="180" height="24" rx="12" fill="#b8553f"/><rect x="112" y="112" width="54" height="78" rx="10" fill="#5b6478"/><rect x="108" y="170" width="62" height="20" rx="7" fill="#798399"/></g></svg>`;

export const miniBridge = (p: number, n = 13) => {
  const t = Array.from({ length: n }, (_, i) => {
    const x = 30 + i * (300 / n), y = 24 + 18 * (1 - ((i + 0.5) / n * 2 - 1) ** 2), on = i < Math.round(p * n);
    return `<rect x="${x + 2}" y="${y}" width="${300 / n - 4}" height="9" rx="3" fill="${on ? '#ffd9a0' : 'rgb(255 246 228 / .28)'}"/>`;
  }).join('');
  return `<svg viewBox="0 0 360 62" role="img" aria-label="${PHONE_TEXT.bridgeProgress(Math.round(p * 100))}"><path d="M0 62V26q0-6 8-6h24v42zM360 62V26q0-6-8-6h-24v42z" fill="#6fa54c"/>${t}</svg>`;
};

export const plane = (color: string) => `<svg viewBox="0 0 240 280" aria-hidden="true"><path d="M120 12 28 236l80-26z" fill="#fffaf0"/><path d="M120 12l92 224-80-26z" fill="#fff1da"/><path d="M120 12l-12 198 12 50 12-50z" fill="${color}"/><path d="M120 12l-12 198 12 50z" fill="#1d1433" opacity=".16"/></svg>`;

/** String of lights between the two rooftops. */
export const bulbs = (p: number, n = 13) => {
  const t = Array.from({ length: n }, (_, i) => {
    const q = (i + 0.5) / n, x = 24 + q * 312, y = 18 + Math.sin(q * Math.PI) * 26, on = i < Math.round(p * n);
    return `<circle cx="${x}" cy="${y + 8}" r="${on ? 8 : 6}" fill="${on ? '#ffd166' : 'rgb(255 246 228 / .28)'}"/>`;
  }).join('');
  return `<svg viewBox="0 0 360 68" role="img" aria-label="${PHONE_TEXT.lightsProgress(Math.round(p * 100))}"><path d="M12 14Q180 74 348 14" fill="none" stroke="#fff6e4" stroke-opacity=".5" stroke-width="3"/>${t}</svg>`;
};

/** The balloon climbing the rope up to the star. */
export const rise = (p: number) => `<svg viewBox="0 0 90 360" role="img" aria-label="${PHONE_TEXT.balloonProgress(Math.round(p * 100))}"><path d="M45 48V344" stroke="#fff6e4" stroke-opacity=".5" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 14"/><path transform="translate(15 4) scale(.6)" d="M50 8l13 27 30 4-22 21 6 30-27-15-27 15 6-30L7 39l30-4z" fill="#ffd166" stroke="#ffd166" stroke-width="${p >= 1 ? 16 : 6}" stroke-linejoin="round"/><g transform="translate(0 ${264 - p * 214})"><path d="M45 4c24 0 34 18 34 32 0 18-18 28-24 40H35C29 64 11 54 11 36 11 22 21 4 45 4z" fill="#ffc65c"/><path d="M45 4c10 6 14 20 14 32s-6 28-8 40H39c-2-12-8-28-8-40S35 10 45 4z" fill="#4f7fc0"/><rect x="33" y="82" width="24" height="16" rx="4" fill="#b87c4e"/></g></svg>`;

export const bonfire = `<svg viewBox="0 0 300 360" aria-hidden="true">
<g class="flame"><path d="M150 20c14 62 84 96 84 176 0 54-38 88-84 88s-84-34-84-88c0-44 26-62 40-94 8 18 18 26 28 30 4-40 2-74 16-112z" fill="#f08a3c"/><path d="M152 118c10 40 46 60 46 106 0 34-22 54-48 54s-48-20-48-52c0-28 16-40 24-60 8 10 14 14 18 14 2-24 2-42 8-62z" fill="#ffd166"/><ellipse cx="150" cy="244" rx="23" ry="30" fill="#fff6d8"/></g>
<rect x="86" y="284" width="128" height="26" rx="13" fill="#5b6478"/><rect x="110" y="306" width="80" height="40" rx="12" fill="#434a5e"/></svg>`;

export const racketAndBall = (color: string) => `<svg viewBox="0 0 320 420" aria-hidden="true"><g class="ball"><circle cx="160" cy="118" r="38" fill="${color}"/><path d="M128 98q34 18 62-6M130 140q32-16 62 4" fill="none" stroke="#fff6e4" stroke-width="6" stroke-linecap="round"/></g>
<g class="racket"><rect x="142" y="322" width="36" height="96" rx="16" fill="#26306b"/><ellipse cx="160" cy="246" rx="92" ry="98" fill="#26306b"/><ellipse cx="160" cy="246" rx="76" ry="82" fill="#5cc8d7"/><g fill="#26306b">${[[0, 0], [-32, 0], [32, 0], [-16, -30], [16, -30], [-16, 30], [16, 30], [0, -56], [0, 56]].map(([x, y]) => `<circle cx="${160 + x}" cy="${246 + y}" r="7"/>`).join('')}</g></g></svg>`;
export const dumbbell = (color: string) => `<svg viewBox="0 0 360 300" aria-hidden="true"><g class="bar"><rect x="20" y="142" width="320" height="16" rx="8" fill="#cfd6e2"/><rect x="60" y="62" width="34" height="176" rx="14" fill="${color}"/><rect x="266" y="62" width="34" height="176" rx="14" fill="${color}"/><rect x="34" y="92" width="24" height="116" rx="10" fill="#ffd166"/><rect x="302" y="92" width="24" height="116" rx="10" fill="#ffd166"/></g></svg>`;
export const spark = (color: string) => `<svg viewBox="0 0 300 300" aria-hidden="true"><circle cx="150" cy="150" r="120" fill="${color}" opacity=".22"/><circle cx="150" cy="150" r="84" fill="${color}" opacity=".4"/><path class="key" d="M150 206C142 190 92 164 92 126 92 92 134 84 150 116 166 84 208 92 208 126 208 164 158 190 150 206Z" fill="#fff6e4"/></svg>`;
/** Two rings being drawn. */
export const rings = (p: number) => { const c = (x: number, col: string) => `<circle cx="${x}" cy="46" r="34" fill="none" stroke="#fff6e4" stroke-opacity=".22" stroke-width="8"/><circle cx="${x}" cy="46" r="34" fill="none" stroke="${col}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${(p * 213.6).toFixed(1)} 214" transform="rotate(-90 ${x} 46)"/>`; return `<svg viewBox="0 0 360 92" role="img" aria-label="${PHONE_TEXT.wishesProgress(Math.round(p * 100))}">${c(158, '#ffd166')}${c(202, '#ffb45c')}</svg>`; };
