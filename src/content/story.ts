import type { Reaction, View } from '../shared/protocol';
import { FEATURED, POLLS, PHOTOS, SCENE_PHOTOS, SCRIPT, MILESTONES, ORDER, PRONOUNCED, TEXTS } from '@content';
import type { Poll, Scene, Moment, Stop, Verdict } from './types';
import { SCENE_TEXT } from './ui-text';

export { FEATURED, COSTUMES, POLLS, PHOTOS, CATS, MILESTONES, MESSAGES, MATCHMAKERS, COUPLE, TEXTS, TITLE, outfits } from '@content';
export type { Poll, Scene, Icon, SceneId, Moment, Verdict } from './types';

/**
 * The scenes that exist. `ORDER`, in example/content.ts (or private/content.ts if it exists), says which ones play
 * and in what order; the texts, photos and polls come from there too.
 * - `voice` is what the narrator says. After changing it, run `npm run voices` to regenerate the audio.
 * - `view` is what the phones show during that moment.
 * - `shot` is the animation on screen. If left out, it is the position of the moment within its scene.
 * - `game` is the estimated number of seconds to play after the voice. Only `npm run timings` uses it.
 */
const act = (id: keyof typeof TEXTS.acts) => { const [a, title] = TEXTS.acts[id] ?? []; return { act: a, title }; };
/** A moment with the line that shares its id. */
const m = (id: string, view: View, o: Partial<Moment> = {}): Moment => ({ id, voice: SCRIPT[id], view, ...o });
const look = (title: string, ambience: 'afternoon' | 'dusk' | 'night' = 'night', ...things: Reaction[]): View => ({ kind: 'look', title, ambience, ...(things.length ? { things } : {}) });
const draw = (title: string, ambience: 'afternoon' | 'dusk' | 'night' = 'night'): View => ({ kind: 'drawing', title, ambience });
const TABLE: View = { kind: 'standings' };
const miss = (): Partial<Moment> => (SCRIPT['game-miss'] ? { miss: { id: 'game-miss', voice: SCRIPT['game-miss'] } } : {});
const ROOM: View = { kind: 'room' };

const pollView = (e: Poll, closed: boolean, wait = false): View => ({
  kind: 'poll', id: e.id, question: e.question, options: e.options,
  closed, answer: closed && !wait ? e.answer : undefined, wait: wait || undefined,
});

/** Shots of poll k: 4k the stage set, 4k+1 the vote, 4k+2 the reaction and 4k+3 the truth. */
function vote(id: string): Scene {
  const k = POLLS.findIndex((e) => e.id === id), e = POLLS[k];
  if (!e) throw new Error(`ORDER asks for the poll "${id}", which is not in POLLS`);
  const line = (r: Verdict) => (e.reactions ? { id: `${id}-${r}`, voice: e.reactions[r] } : { id: `extra-${r}`, voice: SCRIPT[`extra-${r}`] });
  const hasVerdict = e.answer !== null && (e.reactions || SCRIPT['extra-correct']);
  return {
    id: 'poll', ...(TEXTS.acts[`vote:${id}`] ? act(`vote:${id}`) : k === 0 ? act('poll') : {}),
    moments: [
      ...(e.leadIn ? [{ id: `${id}-lead-in`, voice: e.leadIn, view: e.theme === 'iceCream' ? look(SCENE_TEXT.iceCream, 'afternoon', 'iceCream') : e.theme === 'gala' ? look(SCENE_TEXT.gala, 'night', 'star', 'applause', 'heart') : look(SCENE_TEXT.whoWasIt, 'night', 'laugh', 'star'), shot: k * 4, game: 1 }] : []),
      { id: `${id}-question`, voice: e.voice, view: pollView(e, false), shot: k * 4 + 1, game: 11 },
      ...(hasVerdict ? [{ id: `${id}-reaction`, view: pollView(e, true, true), shot: k * 4 + 2, game: 1, wait: 1.2, reaction: { correct: line('correct'), miss: line('miss'), tie: line('tie') } }] : []),
      { id: `${id}-truth`, voice: e.closing, view: pollView(e, true), shot: k * 4 + 3, game: 4 },
    ],
  };
}

const SCENES: Record<Exclude<Stop, `vote:${string}`>, () => Scene> = {
  notice: () => ({ id: 'notice', moments: [{ id: 'notice-0', view: ROOM }, ...TEXTS.notices.map((_, i) => m(`notice-${i + 1}`, ROOM, { shot: i + 1 }))] }),
  cover: () => ({ id: 'cover', moments: [{ id: 'cover-1', view: ROOM }, m('cover-2', ROOM), m('cover-3', ROOM)] }),
  worlds: () => ({ id: 'worlds', ...act('worlds'), moments: [m('worlds-1', ROOM), m('worlds-2', ROOM), m('worlds-3', ROOM)] }),
  qr: () => ({ id: 'qr', moments: [m('qr-1', ROOM)] }),
  bridge: () => ({
    id: 'bridge', ...act('bridge'),
    moments: [m('bridge-1', { kind: 'bridge' }), m('bridge-2', { kind: 'steps' }), m('bridge-3', look(TEXTS.hearts, 'afternoon'))],
  }),
  court: () => ({
    id: 'court', ...act('court'),
    moments: [
      m('padel-1', look(SCENE_TEXT.padelWarmUp, 'afternoon', 'ball', 'applause'), { game: 1 }),
      m('padel-2', { kind: 'taps', motif: 'ball', title: SCENE_TEXT.padelRally, achievement: SCENE_TEXT.padelDone }, { game: 20 }),
      m('padel-3', look(SCENE_TEXT.slowMotion, 'afternoon', 'heart', 'star'), { game: 1 }), m('padel-4', look(SCENE_TEXT.cheerUp, 'afternoon', 'applause', 'laugh'), { game: 3, wait: 1.4 }),
      m('end-1', look(SCENE_TEXT.theEnd, 'night', 'broken'), { game: 4 }), m('end-2', look(SCENE_TEXT.complain, 'night', 'tomato', 'laugh'), { game: 1, wait: 2 }),
    ],
  }),
  rematch: () => ({ id: 'court', ...act('rematch'), moments: [m('rematch-2', look(SCENE_TEXT.crowd, 'afternoon', 'ball', 'applause'), { shot: 6, game: 4 })] }),
  // The Royal Herald interrupts the tale with a challenge. If the room misses the goal, "the tale is over" and it repeats, easier.
  // It is another voice; until it has audio, he speaks with a speech bubble
  'game:bridge': () => ({ id: 'bridge', ...act('game:bridge'), moments: [m('game-bridge', { kind: 'bridge', game: 20 }, { shot: 0, game: 21 }), m('game-bridge-end', TABLE, { shot: 1, game: 4, ...miss() })] }),
  'game:stars': () => ({ id: 'game', ...act('game:stars'), moments: [m('game-stars', { kind: 'stars', game: 22 }, { shot: 0, game: 23 }), m('game-stars-end', TABLE, { shot: 1, game: 4, ...miss() })] }),
  'game:portrait': () => ({ id: 'game', ...act('game:portrait'), moments: [m('game-portrait', { kind: 'portrait', game: 40 }, { shot: 6, game: 41 }), m('game-portrait-vote', { kind: 'gallery', game: 20 }, { shot: 7, game: 21 }), m('game-portrait-end', TABLE, { shot: 1, game: 4 })] }),
  'game:reflexes': () => ({ id: 'game', ...act('game:reflexes'), moments: [m('game-reflexes', { kind: 'reflexes', game: 24 }, { shot: 2, game: 25 }), m('game-reflexes-end', TABLE, { shot: 3, game: 4, ...miss() })] }),
  'game:podium': () => ({ id: 'game', ...act('game:podium'), moments: [m('game-podium', { kind: 'standings', final: true }, { shot: 4, game: 5 }), m('game-podium-end', { kind: 'standings', final: true }, { shot: 5, game: 5 })] }),
  messages: () => ({
    id: 'messages', ...act('messages'),
    moments: [m('messages-1', { kind: 'planes' }, { game: 6, shot: 0 }), m('messages-2', { kind: 'planes' }, { game: 25, shot: 1 }), m('messages-3', look(TEXTS.planes, 'night', 'heart', 'laugh'), { game: 6, shot: 2 })].filter((x) => x.voice),
  }),
  pool: () => ({ id: 'pool', ...act('pool'), moments: [m('pool-1', look(SCENE_TEXT.poolBreak, 'night', 'poolBall', 'laugh'), { game: 4 })] }),
  family: () => ({
    id: 'family', ...act('family'),
    moments: !SCRIPT['family-2'] ? [m('family-1', look(TEXTS.hearts, 'afternoon', 'heart'), { shot: 2, game: 8 })] : [m('family-1', look(SCENE_TEXT.familyBreathe), { game: 1 }), m('family-2', look(SCENE_TEXT.familySupport), { game: 14 }), m('family-3', look(SCENE_TEXT.familySurvived, 'afternoon'), { game: 4 })],
  }),
  gym: () => ({
    id: 'gym', ...act('gym'),
    moments: [m('gym-1', look(SCENE_TEXT.gymWarmUp, 'night', 'dumbbell', 'laugh'), { game: 1 }), m('gym-2', { kind: 'taps', motif: 'dumbbell', title: SCENE_TEXT.gymLift, achievement: SCENE_TEXT.gymDone }, { game: 18 }), m('gym-3', look(SCENE_TEXT.gymOneMore, 'night', 'dumbbell', 'applause', 'heart'), { game: 4 })],
  }),
  memories: () => ({
    id: 'memories', ...act('memories'),
    moments: PHOTOS.map((f, i) => ({ id: `memories-${i + 1}`, voice: f.voice, view: f.reveal === 'all' ? { kind: 'memory', src: f.src, caption: f.caption, number: i + 1, secrets: f.secrets } : look(f.caption, 'dusk', 'star', 'heart', 'laugh') })),
  }),
  journey: () => ({
    id: 'journey', ...act('journey'),
    moments: MILESTONES.map((h, i) => ({ id: `journey-${i + 1}`, voice: h.voice, view: h.view ?? { kind: 'balloon', number: i + 1, title: h.title }, game: 14 })),
  }),
  thanks: () => ({
    id: 'thanks', ...act('thanks'),
    moments: [
      m('thanks-1', look(SCENE_TEXT.specialMention, 'night', 'star'), { game: 1 }), m('thanks-2', look(SCENE_TEXT.specialMention, 'night', 'star', 'cat'), { game: 1 }), m('thanks-3', look(SCENE_TEXT.applause, 'night', 'applause', 'cat'), { game: 4 }), m('thanks-4', draw(SCENE_TEXT.drawGift), { game: 18 }),
      m('thanks-5', { kind: 'taps', motif: 'rings', title: SCENE_TEXT.goodWishes, achievement: SCENE_TEXT.wishesDone }, { game: 20 }), m('thanks-6', look(SCENE_TEXT.sendLove, 'night', 'heart', 'cat'), { game: 4 }),
    ],
  }),
  final: () => ({
    id: 'final', ...act('final'),
    moments: [
      m('final-1', { kind: 'wish' }), m('final-2', look(TEXTS.lanterns, 'night', 'star', 'heart')), m('final-3', { kind: 'lights' }), m('final-4', { kind: 'end' }),
      // With these two lines there are also credits and a post-credits scene
      ...(SCRIPT['final-5'] ? [m('final-5', { kind: 'end' }, { shot: 4, game: 24 })] : []),
      ...(SCRIPT.postcredits ? [m('postcredits', { kind: 'end' }, { shot: 5, game: 4, wait: 1 })] : []),
    ],
  }),
};

export const STORY: Scene[] = ORDER.map((p) => (p.startsWith('vote:') ? vote(p.slice(5)) : SCENES[p as keyof typeof SCENES]()))
  .map((e) => ({ ...e, moments: e.moments.map((x) => ({ ...x, photos: SCENE_PHOTOS[x.id] })) }));

/** Everything that has to be recorded, without repeats: every line and every possible reaction. */
export const LINES: [id: string, voice: string][] = [...new Map(STORY.flatMap((e) => e.moments).flatMap((x): [string, string][] => [
  ...(x.voice ? [[x.id, x.voice] as [string, string]] : []), ...[...Object.values(x.reaction ?? {}), ...(x.miss ? [x.miss] : [])].map((r): [string, string] => [r.id, r.voice]),
])).entries()];

/** The text as it should be read aloud: replaces the names that are pronounced differently. */
export const pronounce = (t: string) => Object.entries(PRONOUNCED).reduce((x, [a, b]) => x.replaceAll(a, b), t);

export function verdict(e: Poll, tally: number[] = []): Verdict | null {
  const max = Math.max(0, ...tally); if (!max || e.answer === null) return null;
  const above = tally.filter((n) => n === max).length;
  return above > 1 ? 'tie' : tally[e.answer] === max ? 'correct' : 'miss';
}
