// Choosing clear voices. Phones list many American English voices, and some are
// novelty or robotic voices (iPhone: Albert, Bubbles, Zarvox, Grandpa...) or small
// "compact" voices that are hard to understand. These are hidden, and the rest are
// ranked so the clearest voice comes first.

export interface RawVoice { identifier: string; name: string; language: string; quality?: string }

const NOVELTY = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|junior|ralph|kathy|fred|eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley)\b/i;

/** True for voices kids shouldn't hear: novelty voices and Apple's older "Eloquence" voices. */
export function isNovelty(v: RawVoice): boolean {
  return /speech\.synthesis\.voice|eloquence/i.test(v.identifier) || NOVELTY.test(v.name.trim());
}

// Voices known to be clear for single words.
const CLEAR = /samantha|ava|allison|evan|nathan|zoe|joelle|noelle|susan|tom|nicky|aaron|tpf|tpc|sfg|iob|iog|iol|iom|tpd/i;

/** Higher is better. */
export function voiceScore(v: RawVoice): number {
  const s = `${v.identifier} ${v.name}`;
  let n = 0;
  if (/premium/i.test(s)) n += 40;
  else if (/enhanced/i.test(s) || /enhanced/i.test(v.quality || '')) n += 30;
  if (/compact/i.test(s)) n -= 20;
  if (/siri/i.test(s)) n += 5;
  // Android: on-phone voices work offline and start fast; network voices can lag or fail.
  if (/-local$/i.test(v.identifier)) n += 10;
  if (/-network$/i.test(v.identifier)) n -= 10;
  if (CLEAR.test(s)) n += 8;
  return n;
}

/** American English voices, novelty ones removed, clearest first. */
export function rankVoices<T extends RawVoice>(all: T[]): T[] {
  return all
    .filter(v => /^en[-_]US/i.test(v.language) && !isNovelty(v))
    .map((v, i) => ({ v, i, s: voiceScore(v) }))
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map(x => x.v);
}

/** A friendly label: "Ava (Premium)", "Samantha (Enhanced)". */
export function voiceLabel(v: RawVoice): string {
  const base = v.name.replace(/\s*\(.*\)$/, '').trim() || 'Voice';
  const s = `${v.identifier} ${v.name}`;
  if (/premium/i.test(s)) return `${base} (Premium)`;
  if (/enhanced/i.test(s) || /enhanced/i.test(v.quality || '')) return `${base} (Enhanced)`;
  return base;
}
