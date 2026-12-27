/** Shapes of the content. example/content.ts and private/content.ts follow them. */
import type { View } from '../shared/protocol';

export type SceneId = 'notice' | 'cover' | 'worlds' | 'qr' | 'bridge' | 'court' | 'messages' | 'pool' | 'family' | 'gym' | 'memories' | 'journey' | 'poll' | 'thanks' | 'game' | 'final';
export type Game = 'bridge' | 'stars' | 'portrait' | 'reflexes' | 'podium';
/** What `ORDER` accepts: a scene, or `vote:` plus the id of a poll. */
export type Stop = Exclude<SceneId, 'poll' | 'game'> | 'rematch' | `vote:${string}` | `game:${Game}`;
/** How a vote turned out. */
export type Verdict = 'correct' | 'miss' | 'tie';
export interface Moment {
  id: string; voice?: string; view: View; shot?: number; game?: number;
  /** The narrator says one line or another depending on the vote. With no votes, this moment is skipped. */
  reaction?: Record<Verdict, { id: string; voice: string }>;
  /** If the room fails the challenge, this is said and moving forward repeats it. */
  miss?: { id: string; voice: string };
  /** Extra seconds of silence before the voice. */
  wait?: number; photos?: string[];
}
export interface Scene { id: SceneId; act?: string; title?: string; moments: Moment[] }

/** How a character looks. Colors are hexadecimal; leave optional fields out when they do not apply. */
export interface Look {
  skin: string; hair: string; clothes: string; trousers: string; shoes: string;
  hairstyle: 'short' | 'bangs' | 'quiff' | 'long' | 'plain' | 'wavy' | 'messy' | 'curtains' | 'rippled' | 'straight' | 'layered' | 'beachWaves' | 'ponytail';
  /** Feminine features. The newer hairstyles do not imply it: it has to be set. */
  she?: boolean;
  face?: 'sweet' | 'lively' | 'simple';
  /** Without this, long hairstyles wear a dress and short ones trousers. */
  dress?: boolean;
  pattern?: 'plain' | 'shirt' | 'polo' | 'stripe' | 'nordic' | 'football' | 'lace' | 'sporty' | 'corset';
  /** Color of the fabric details and of the ponytail ribbon. */
  accent?: string;
  /** With a pattern: from this height (0..1) down, the color of the trousers or skirt shows. */
  waist?: number; navel?: boolean;
  sleeves?: 'short' | 'long' | 'none'; shorts?: boolean;
  ribbon?: string; visor?: string; wristband?: string;
  earrings?: string; necklace?: string; glasses?: string; lips?: string;
  /** Color the lapels of an open shirt lighten towards. */
  lapels?: string;
  /** Costume: the color of each accessory. */
  bowTie?: string; hat?: string; headband?: string; beret?: string; suspenders?: string; gloves?: string; pearls?: string; boa?: string;
  /** Open smile. */
  laugh?: boolean;
}

export type Icon = 'heart' | 'star' | 'house' | 'tree' | 'plane' | 'music' | 'cake' | 'beach' | 'gift';
export interface Photo { src: string; caption: string; voice: string; reveal: 'all' | 'none'; secrets: string[]; screens?: string[] }
export interface Message { from: 'he' | 'she'; text: string }
export interface Milestone { icon: Icon; date: string; title: string; voice: string; /** What people do on the phone; if missing, they feed the balloon's flame. */ view?: View }
export interface Poll {
  id: string; question: string; options: string[]; figures: ('he' | 'she' | 'both')[];
  /** 0, 1 or 2 when the answer is known. With null it only shows what the room thought. */
  answer: number | null;
  /** What the narrator says when the vote opens and closes. */
  voice: string; closing: string;
  /** The reaction to the result, before `closing`. Without it, the general lines `SCRIPT['extra-…']` are used. */
  reactions?: Record<Verdict, string>;
  /** A line for before the question, with the stage set of `theme` in view. */
  leadIn?: string;
  theme?: 'iceCream' | 'message' | 'gala';
  /** With `gala` and `leadIn`: the two lines of the sign, for example ['Fiesta de', 'Disfraces']. */
  signboard?: [string, string];
}
/** The narrator's line by moment id, for example 'cover-2'. */
export type Voice = Record<string, string>;
export interface Texts {
  acts: Partial<Record<SceneId | 'rematch' | `vote:${string}` | `game:${Game}`, [act: string, title: string]>>; hearts: string; planes: string; lanterns: string;
  /** The opening warning: a headline and its stamp per line, and the fine print that scrolls underneath. */
  notices: { title: string; stamp: string }[]; terms: string[];
  /** The two teams on the court's scoreboard. */
  scoreboard: [string, string];
  /** What gets typed and deleted on the giant phone before sending. */
  typing: string[];
  /** Four memories on the special mention's board, and the photo in the middle. */
  clues: string[]; thanksPhoto: string;
  /** Credits: role and name. Guests are added automatically. */
  credits: [string, string][];
}
