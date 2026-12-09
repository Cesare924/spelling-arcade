// App data model. The JSON shape matches the original web prototype,
// so a backup saved from the prototype restores into this app unchanged.
import type { Band } from '../data/gradeLists.ts';
import { PRIZE_BY_ID, PRIZE_AVATARS, FAMILY_EMOJI } from '../data/prizes.ts';

export type GameId =
  | 'derby' | 'race' | 'soccer' | 'hoops' | 'unicorn' | 'balloon' | 'catcher' | 'moonrocket'
  | 'scramble' | 'snake' | 'wheel' | 'detective' | 'memory' | 'icecream' | 'space' | 'bonk' | 'fieldgoal'
  | 'hockey' | 'bowling' | 'minigolf' | 'tennis' | 'fishing' | 'beehive' | 'train' | 'wordbowl' | 'dino' | 'puppy';
export const GAME_IDS: GameId[] = ['derby', 'race', 'soccer', 'hoops', 'fieldgoal', 'hockey', 'bowling', 'minigolf', 'tennis', 'unicorn', 'dino', 'puppy', 'balloon', 'catcher', 'moonrocket',
  'scramble', 'snake', 'wheel', 'detective', 'fishing', 'beehive', 'train', 'wordbowl', 'memory', 'icecream', 'space', 'bonk'];

export interface Settings {
  voiceGender: 'any' | 'female' | 'male';
  voiceName: string;
  grade: Band;
  input: 'auto' | 'tiles' | 'keys';
  peek: 'on' | 'once' | 'off';
  tries: number;
  mix: number;
  rate: 'slow' | 'normal' | 'fast';
  twice: boolean;
  sentence: boolean;
  caps: boolean;
  firstBonus: boolean;
  cost: number;
  maxGames: number;
  maxMin: number;
  off: GameId[];
  diff: 'easy' | 'normal' | 'hard';
  sfx: boolean;
  voice: boolean;
  big: boolean;
  hc: boolean;
  calm: boolean;
}
export const DEFAULT_SET: Settings = {
  voiceGender: 'any', voiceName: '', grade: '23', input: 'auto', peek: 'off', tries: 2, mix: 15, rate: 'normal',
  twice: false, sentence: true, caps: false, firstBonus: false, cost: 1, maxGames: 0, maxMin: 0, off: [],
  diff: 'normal', sfx: true, voice: true, big: false, hc: false, calm: false,
};

export interface WordList { id: string; name: string; created: number; test: string; src: string; words: string[] }
export interface WordStat { c: number; m: number; s: number; a: number; f: number; b: number; due: string }
export interface Kid {
  lists: WordList[]; cur: string | null; stats: Record<string, WordStat>; hist: Record<string, { c: number; m: number }>;
  day: { date: string; games: number; ms: number }; stars: number; tokens: number; spelled: number;
  best: Record<string, number>; favs: GameId[]; set: Settings;
  /** Prize Counter: ticket balance, lifetime totals, owned prizes, looks turned on, saving goal, family prize requests. */
  tickets: number; tix: { earned: number; spent: number }; tday: Record<string, number>; owned: string[]; looksOn: string[]; goal: string; famReq: FamReq[];
}
/** A real-world prize a grown-up made. kids: [] means every kid can pick it. */
export interface FamPrize { id: string; name: string; em: string; price: number; freq: 'any' | 'week' | 'month' | 'once'; kids: string[] }
/** A kid's request for a family prize. Its tickets are set aside until a grown-up answers. */
export interface FamReq { id: string; pid: string; name: string; em: string; price: number; at: number; st: 'wait' | 'ok' | 'no'; done: number }
export interface Profile { id: string; name: string; avatar: string }
export interface Root {
  v: 2; profiles: Profile[]; active: string; pin: string; P: Record<string, Kid>;
  sent: Record<string, string>; defs: Record<string, string>; lastBackup: number; setupDone: boolean; updatedAt: number;
  fam: { on: boolean; prizes: FamPrize[] };
}

export const AVATARS = ['🦄', '🐶', '🐱', '🦊', '🐼', '🐸', '🦁', '🐵', '🐙', '🦖', '🐧', '🐝', '🐯', '🐰'];
/** Free avatars plus the ones kids can win at the Prize Counter. */
const ANY_AVATAR = [...AVATARS, ...PRIZE_AVATARS];

/* ---------- dates ---------- */
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const pad2 = (n: number) => String(n).padStart(2, '0');
export const dateKey = (d: Date) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
export const today = () => dateKey(new Date());
export const addDays = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return dateKey(d); };
export function parseDay(s?: string): Date | null {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || '');
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}
export function daysUntil(s: string): number | null {
  const d = parseDay(s); if (!d) return null;
  return Math.round((d.getTime() - parseDay(today())!.getTime()) / 864e5);
}
export const weekName = () => 'Week of ' + new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/* ---------- normalize (defensive load of saved or backed-up data) ---------- */
// Saved data and backup files are treated as untrusted: every value is checked and limited,
// so a damaged or hand-edited backup can't break the app or set impossible values.
const WORD_RX = /^[A-Za-z][A-Za-z'\-]{0,23}$/;
const strs = (a: unknown): string[] => Array.isArray(a) ? a.filter((w): w is string => typeof w === 'string' && WORD_RX.test(w)).slice(0, 200) : [];
const isObj = (x: unknown): x is Record<string, any> => !!x && typeof x === 'object' && !Array.isArray(x);
const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
/** Own keys of a plain object, skipping keys that could change object prototypes. */
const safeKeys = (o: Record<string, any>, max: number) => Object.keys(o).filter(k => !BAD_KEYS.has(k)).slice(0, max);
const num = (v: unknown, lo: number, hi: number, dflt: number) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : dflt; };
const oneOf = <T,>(v: unknown, allowed: readonly T[], dflt: T): T => (allowed as readonly unknown[]).includes(v) ? v as T : dflt;

export function normSet(s: unknown, legacyMuted = false): Settings {
  const src = isObj(s) ? s : {};
  const o: Settings = JSON.parse(JSON.stringify(DEFAULT_SET));
  for (const k of Object.keys(DEFAULT_SET) as (keyof Settings)[]) {
    if (!(k in src)) continue;
    if (k === 'off') o.off = Array.isArray(src.off) ? src.off.filter((x: any) => GAME_IDS.includes(x)) : [];
    else if (typeof src[k] === typeof DEFAULT_SET[k]) (o as any)[k] = src[k];
  }
  if (legacyMuted && !('sfx' in src)) { o.sfx = false; o.voice = false; }
  // Choices must be ones the app offers, and numbers must be in range.
  o.grade = oneOf(o.grade, ['k1', '23', '46'] as const, DEFAULT_SET.grade);
  o.voiceGender = oneOf(o.voiceGender, ['any', 'female', 'male'] as const, 'any');
  o.voiceName = String(o.voiceName).slice(0, 200);
  o.input = oneOf(o.input, ['auto', 'tiles', 'keys'] as const, 'auto');
  o.peek = oneOf(o.peek, ['on', 'once', 'off'] as const, DEFAULT_SET.peek);
  o.rate = oneOf(o.rate, ['slow', 'normal', 'fast'] as const, 'normal');
  o.diff = oneOf(o.diff, ['easy', 'normal', 'hard'] as const, 'normal');
  o.tries = num(o.tries, 1, 3, 2);
  o.mix = num(o.mix, 5, 30, 15);
  o.cost = num(o.cost, 1, 3, 1);
  o.maxGames = num(o.maxGames, 0, 20, 0);
  o.maxMin = num(o.maxMin, 0, 120, 0);
  return o;
}

export function normalizeKid(d: unknown): Kid {
  const x = isObj(d) ? d : {};
  let lists: WordList[] = Array.isArray(x.lists) ? x.lists.filter(isObj).slice(0, 80).map((l: any) => ({
    id: String(l.id || uid()), name: String(l.name || 'Word list').slice(0, 40), created: +l.created || 0,
    test: parseDay(l.test) ? l.test : '', src: typeof l.src === 'string' ? l.src.slice(0, 12) : '', words: strs(l.words),
  })) : [];
  if (!lists.length && strs(x.words).length) lists = [{ id: uid(), name: 'My first list', created: Date.now(), test: '', src: '', words: strs(x.words) }];
  const cur = lists.some(l => l.id === x.cur) ? x.cur : (lists.length ? lists[lists.length - 1].id : null);
  const stats: Record<string, WordStat> = {};
  const N = (v: unknown) => num(v, 0, 1e6, 0);
  if (isObj(x.stats)) for (const k of safeKeys(x.stats, 5000)) { const s = x.stats[k]; if (isObj(s) && k.length <= 24) stats[k] = { c: N(s.c), m: N(s.m), s: N(s.s), a: N(s.a), f: N(s.f), b: num(s.b, 0, 5, 0), due: parseDay(s.due) ? s.due : '' }; }
  const hist: Kid['hist'] = {};
  if (isObj(x.hist)) Object.keys(x.hist).filter(k => parseDay(k)).sort().slice(-90).forEach(k => { const h = isObj(x.hist[k]) ? x.hist[k] : {}; hist[k] = { c: N(h.c), m: N(h.m) }; });
  const day = isObj(x.day) && x.day.date === today() ? { date: today(), games: num(x.day.games, 0, 1000, 0), ms: num(x.day.ms, 0, 864e5, 0) } : { date: today(), games: 0, ms: 0 };
  return {
    lists, cur, stats, hist, day,
    stars: N(x.stars),
    tokens: N(x.tokens),
    spelled: N(x.spelled),
    best: isObj(x.best) ? Object.fromEntries(safeKeys(x.best, 50).filter(k => GAME_IDS.includes(k as GameId)).map(k => [k, N(x.best[k])])) : {},
    favs: Array.isArray(x.favs) ? x.favs.filter((g: any) => GAME_IDS.includes(g)) : [],
    set: normSet(x.set, !!x.muted),
    tickets: num(x.tickets, 0, 1e6, 0),
    tix: { earned: num(isObj(x.tix) ? x.tix.earned : 0, 0, 1e7, 0), spent: num(isObj(x.tix) ? x.tix.spent : 0, 0, 1e7, 0) },
    tday: isObj(x.tday) ? Object.fromEntries(Object.keys(x.tday).filter(k => parseDay(k)).sort().slice(-14).map(k => [k, num(x.tday[k], 0, 1e5, 0)])) : {},
    owned: uniq(Array.isArray(x.owned) ? x.owned.filter((id: any) => typeof id === 'string' && !!PRIZE_BY_ID[id]) : []),
    looksOn: uniq(Array.isArray(x.looksOn) ? x.looksOn.filter((id: any) => typeof id === 'string' && PRIZE_BY_ID[id]?.kind === 'look' && x.owned?.includes?.(id)) : []),
    goal: typeof x.goal === 'string' && x.goal.length <= 40 ? x.goal : '',
    famReq: Array.isArray(x.famReq) ? x.famReq.filter(isObj).slice(-40).map(normReq).filter((q: FamReq | null): q is FamReq => !!q) : [],
  };
}
const uniq = (a: string[]) => [...new Set(a)];
const cleanName = (v: unknown, max: number) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max);
function normReq(q: Record<string, any>): FamReq | null {
  const st = oneOf(q.st, ['wait', 'ok', 'no'] as const, 'no');
  const name = cleanName(q.name, 30); if (!name) return null;
  return { id: String(q.id || uid()).slice(0, 24), pid: String(q.pid || '').slice(0, 24), name, em: FAMILY_EMOJI.includes(q.em) ? q.em : '🎁',
    price: num(q.price, 1, 5000, 1), at: num(q.at, 0, 9e15, 0), st, done: num(q.done, 0, 9e15, 0) };
}
export function normFamPrize(p: unknown): FamPrize | null {
  if (!isObj(p)) return null;
  const name = cleanName(p.name, 30); if (!name) return null;
  return { id: String(p.id || uid()).slice(0, 24), name, em: FAMILY_EMOJI.includes(p.em) ? p.em : '🎁', price: num(p.price, 5, 5000, 100),
    freq: oneOf(p.freq, ['any', 'week', 'month', 'once'] as const, 'any'), kids: Array.isArray(p.kids) ? p.kids.filter((k: any) => typeof k === 'string').slice(0, 8) : [] };
}
function normFam(f: unknown): Root['fam'] {
  const x = isObj(f) ? f : {};
  return { on: x.on !== false, prizes: Array.isArray(x.prizes) ? x.prizes.slice(0, 30).map(normFamPrize).filter((p: FamPrize | null): p is FamPrize => !!p) : [] };
}

function strMap(x: unknown, max: number, len: number) {
  const out: Record<string, string> = {}; let n = 0;
  if (isObj(x)) for (const k of safeKeys(x, max)) if (typeof x[k] === 'string' && k.length <= 24) { out[k] = x[k].slice(0, len); n++; }
  return out;
}

export function normalizeRoot(d: unknown): Root {
  const x = isObj(d) ? d : {};
  if (Array.isArray(x.profiles) && isObj(x.P)) {
    const profiles: Profile[] = x.profiles.filter((p: any) => p && p.id && x.P[p.id]).slice(0, 8)
      .map((p: any) => ({ id: String(p.id), name: String(p.name || 'Speller').slice(0, 20), avatar: ANY_AVATAR.includes(p.avatar) ? p.avatar : '🦄' }));
    if (profiles.length) {
      const P: Record<string, Kid> = {};
      profiles.forEach(p => { P[p.id] = normalizeKid(x.P[p.id]); });
      return {
        v: 2, profiles, active: profiles.some(p => p.id === x.active) ? x.active : profiles[0].id,
        pin: /^\d{4}$/.test(x.pin || '') ? x.pin : '', P, sent: strMap(x.sent, 400, 200), defs: strMap(x.defs, 400, 220),
        lastBackup: +x.lastBackup || 0, setupDone: !!x.setupDone, updatedAt: +x.updatedAt || 0,
        fam: normFam(x.fam),
      };
    }
  }
  const id = uid();
  return { v: 2, profiles: [{ id, name: 'Speller', avatar: '🦄' }], active: id, pin: '', P: { [id]: normalizeKid(x) },
    sent: {}, defs: {}, lastBackup: +x.lastBackup || 0, setupDone: !!x.setupDone, updatedAt: +x.updatedAt || 0, fam: normFam(null) };
}

/* ---------- queries ---------- */
export const norm = (w: string) => String(w || '').trim().toLowerCase().replace(/[’‘]/g, "'");
export const kidOf = (r: Root): Kid => r.P[r.active];
export const profileOf = (r: Root): Profile => r.profiles.find(p => p.id === r.active) || r.profiles[0];
export const curList = (k: Kid) => k.lists.find(l => l.id === k.cur) || null;
export function allWords(k: Kid): string[] {
  const seen = new Set<string>(), out: string[] = [];
  for (const l of k.lists) for (const w of l.words) { const n = norm(w); if (!seen.has(n)) { seen.add(n); out.push(w); } }
  return out;
}
export const trickyWords = (k: Kid) => allWords(k).filter(w => { const s = k.stats[norm(w)]; return !!s && s.m > 0 && s.s < 2; });
export const dueWords = (k: Kid) => { const t = today(); return allWords(k).filter(w => { const s = k.stats[norm(w)]; return !!s && s.a > 0 && !!s.due && s.due <= t; }); };
export const isMastered = (s?: WordStat) => !!s && s.c > 0 && (s.m === 0 || s.s >= 2);
export function streak(k: Kid): number {
  const has = (key: string) => { const x = k.hist[key]; return !!x && x.c + x.m > 0; };
  const d = new Date();
  if (!has(dateKey(d))) { d.setDate(d.getDate() - 1); if (!has(dateKey(d))) return 0; }
  let n = 0; while (has(dateKey(d)) && n < 999) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
export function upcomingTest(k: Kid) {
  return k.lists.filter(l => l.test && l.words.length).map(l => ({ l, d: daysUntil(l.test) }))
    .filter(o => o.d != null && o.d >= 0 && o.d <= 7).sort((a, b) => a.d! - b.d!)[0] || null;
}
export function whenText(d: number, s: string) {
  if (d === 0) return 'today'; if (d === 1) return 'tomorrow';
  return 'on ' + parseDay(s)!.toLocaleDateString('en-US', { weekday: 'long' });
}
export const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

/* ---------- daily game limits ---------- */
/** Today's game record, reset when the date changes. */
export function dayRec(k: Kid) { if (k.day.date !== today()) k.day = { date: today(), games: 0, ms: 0 }; return k.day; }
export function limitReason(k: Kid): string {
  const d = k.day.date === today() ? k.day : { games: 0, ms: 0 };
  if (k.set.maxGames && d.games >= k.set.maxGames) return `That's all ${k.set.maxGames} games for today. Come back tomorrow! 🌙`;
  if (k.set.maxMin && d.ms >= k.set.maxMin * 60000) return `Play time is up for today (${k.set.maxMin} min). Come back tomorrow! 🌙`;
  return '';
}

/* ---------- kids ---------- */
export function addKid(r: Root): Profile | null {
  if (r.profiles.length >= 8) return null;
  const id = uid(), used = r.profiles.map(p => p.avatar);
  const p = { id, name: 'Kid ' + (r.profiles.length + 1), avatar: AVATARS.find(a => !used.includes(a)) || '🦄' };
  r.profiles.push(p); r.P[id] = normalizeKid({}); return p;
}
export function removeKid(r: Root, id: string) {
  if (r.profiles.length <= 1) return;
  r.profiles = r.profiles.filter(p => p.id !== id); delete r.P[id];
  for (const p of r.fam.prizes) p.kids = p.kids.filter(k => k !== id);
  if (r.active === id) r.active = r.profiles[0].id;
}
