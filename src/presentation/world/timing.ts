import { clamp } from './base';

/**
 * Timing of the current line. Scenes rely on this and not on fixed seconds:
 * when the script or the voice changes, the animation stretches or shrinks by itself.
 */
export const timing = {
  /** Seconds, counted from the start of the shot, at which the voice starts. */
  startAt: 0,
  /** Real duration of the audio, or an estimate from the text if there is no audio yet. */
  duration: 0,
  /** Seconds since the Moon stopped speaking; -1 while she speaks. */
  end: -1,
  /** Second of the shot at which the voice reaches fraction `f` (0 to 1). */
  at(f: number) { return this.startAt + this.duration * f; },
  /** Duration requested as a part of the voice, between a reasonable minimum and maximum. */
  part(f: number, min: number, max: number) { return clamp(this.duration * f, min, max); },
};
