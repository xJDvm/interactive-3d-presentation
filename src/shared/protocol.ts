/** Messages between the computer (host), the server and the phones (guests). */

export type View =
  | { kind: 'room' }
  /** The firefly flies with the finger and throws `things` (hearts, stars and laughs by default). */
  | { kind: 'look'; title: string; ambience: Ambience; things?: Reaction[] }
  /** A finger drawing that flies off to the big screen. */
  | { kind: 'drawing'; title: string; ambience: Ambience }
  /** With `game` it is a competition: each person adds up their own planks. */
  | { kind: 'bridge'; game?: number }
  /** Minigames: catching stars for `game` seconds, and tapping when the phone lights up. */
  | { kind: 'stars'; game: number }
  | { kind: 'reflexes'; game: number }
  /** Everyone draws the Herald; then the best portrait among the `authors` is voted. */
  | { kind: 'portrait'; game: number }
  | { kind: 'gallery'; game: number; authors?: { id: string; name: string; color: number }[] }
  /** Everyone's points. With `final`, it waits for the winner to be announced. */
  | { kind: 'standings'; final?: boolean }
  | { kind: 'steps' }
  /** The photo is wiped clean by everyone, one tile each. At the end, each phone gets one of the `secrets`. */
  | { kind: 'memory'; src: string; caption: string; number: number; secrets: string[] }
  /** Paper planes are thrown; `bridge` carries how many lights are on. */
  | { kind: 'planes' }
  /** Keeping a finger on the flame so the balloon rises to the star; `bridge` carries the height. */
  | { kind: 'balloon'; number: number; title: string }
  /** Lots of taps from everyone; `bridge` carries the progress. */
  | { kind: 'taps'; motif: 'ball' | 'dumbbell' | 'rings'; title: string; achievement: string }
  | { kind: 'poll'; id: string; question: string; options: string[]; closed?: boolean; answer?: number | null; wait?: boolean }
  | { kind: 'wish' }
  /** Each person turns on their light and raises the phone. */
  | { kind: 'lights' }
  | { kind: 'end' };

export type Ambience = 'afternoon' | 'dusk' | 'night';
export const REACTIONS = ['heart', 'star', 'laugh', 'applause', 'ball', 'soccerBall', 'poolBall', 'dumbbell', 'note', 'cat', 'tomato', 'iceCream', 'broken'] as const;
export type Reaction = (typeof REACTIONS)[number];

export interface Scoreboard {
  /** `round` is what they have in the current game; `points`, the sum of all of them. */
  rows: { id: string; round: number; points: number }[];
  /** 'lost': the room did not reach the goal and has to repeat. */
  phase: 'playing' | 'closed' | 'lost' | 'podium';
}
/**
 * A stroke: first its pencil (ink × 3 + thickness) and then x, y, x, y… from 0 to SHEET.
 * The ink is a color of INKS or ERASER. It is painted the same on the phone and on the screen: src/shared/strokes.ts.
 */
export type Stroke = number[];
export const SHEET = 199;
/** Limits of a whole drawing: how many numbers its strokes add up to and how many strokes it has. */
export const MAX_DRAWING = 2400, MAX_STROKES = 150;

export interface Person { id: string; name: string; color: number; ready: boolean; connected: boolean }
export interface Wish { id: string; name: string; text: string }

/** Travels with every view: photos the phone must have stored before they are needed. */
export interface Preload { preload?: string[] }

export type FromHost =
  | { t: 'hello'; role: 'host'; hostKey: string }
  | { t: 'view'; view: View & Preload }
  /** `strength`: 0 if almost nobody helps and everything freezes, 1 if it is going well. */
  | { t: 'bridge'; amount: number; strength?: number }
  | { t: 'scoreboard'; scoreboard: Scoreboard }
  /** While the Moon speaks, the phones stay almost dark. */
  | { t: 'calm'; on: boolean }
  | { t: 'mural'; mural: Mural }
  | { t: 'reset' };

export type FromGuest =
  | { t: 'hello'; role: 'guest'; id: string; name: string; color: number }
  | { t: 'ready'; ready: boolean }
  | { t: 'reaction'; r: Reaction }
  | { t: 'tap'; n: number }
  /** Position of the firefly, from -1 to 1. Not saved, only forwarded. */
  | { t: 'move'; x: number; y: number }
  /** Stroke over their tile: x, y, x, y… from 0 to 99. */
  | { t: 'wipe'; pts: number[] }
  | { t: 'tile'; i: number }
  | { t: 'light' }
  /** The option is the side where their firefly is; -1 if it went back to the middle. */
  | { t: 'vote'; poll: string; option: number }
  | { t: 'drawing'; strokes: Stroke[] }
  /** Vote for the portrait where their firefly is; empty if it left. For their own, only when nobody else is in the room. */
  | { t: 'choose'; who: string }
  /** What they have in the current minigame. */
  | { t: 'points'; n: number }
  | { t: 'wish'; text: string };

export type FromServer =
  | { t: 'people'; people: Person[] }
  | { t: 'view'; view: View & Preload }
  | { t: 'reaction'; id: string; r: Reaction }
  | { t: 'tap'; id: string; n: number }
  | { t: 'move'; id: string; x: number; y: number }
  | { t: 'calm'; on: boolean }
  | { t: 'mural'; mural: Mural }
  | { t: 'wipe'; id: string; pts: number[] }
  | { t: 'tile'; id: string; i: number }
  | { t: 'light'; id: string }
  | { t: 'bridge'; amount: number; strength?: number }
  | { t: 'scoreboard'; scoreboard: Scoreboard }
  | { t: 'drawing'; id: string; strokes: Stroke[] }
  | { t: 'points'; id: string; n: number }
  | { t: 'choose'; id: string; who: string }
  /** `voterChoices` (person → option) only goes to the computer, for the points. */
  | { t: 'votes'; poll: string; tally: number[]; yours?: number; voterChoices?: Record<string, number> }
  | { t: 'wishes'; wishes: Wish[] }
  | { t: 'my-wish'; text: string }
  | { t: 'wasReset' }
  | { t: 'rejected'; reason: 'taken' | 'full' };

export const COLORS = ['#ff8a5c', '#ffd166', '#7bd389', '#5cc8d7', '#8fa8ff', '#e58fd0', '#ff6b7d', '#c8e06b'];
/** How `n` portraits are hung: columns and rows. The same on the phone, so each one is in the same spot as on the screen. */
export const hangingGrid = (n: number) => (n > 4 ? { col: Math.ceil(n / 2), rows: 2 } : { col: Math.max(1, n), rows: 1 });
/** The drawing colors: the fireflies' plus four more. */
export const INKS = [...COLORS, '#fff6e4', '#b18bff', '#a5693f', '#0b0f26'], ERASER = INKS.length;
export const MAX_NAME = 16;
export const MAX_WISH = 90;
export const ROOM_RE = /^[A-HJ-NP-Z2-9]{5}$/;

export interface Mural {
  number: number;
  /** Tiles per row, from top to bottom. With 7 people: [3, 4]. This way none is ever left over. */
  rows: number[];
  /** Which tile each guest wipes. Two people can share one. */
  who: Record<string, number>;
  done: number[];
}
