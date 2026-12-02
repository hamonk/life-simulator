import type { Effect, Gender, GameState, Rel, StatKey, Text, Year } from "./types";
import { CAST, npcName } from "./cast";

export const YEARS: Year[] = ["freshman", "sophomore", "junior", "senior"];
export const SEMESTER_DAYS = 10;
const SAVE_KEY = "hs-life-sim-save-v1";

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function newGame(name: string, gender: Gender, year: Year): GameState {
  const yi = YEARS.indexOf(year);
  const rels: Record<string, Rel> = {};
  for (const n of CAST) rels[n.id] = { friend: yi * 3, romance: 0 };
  return {
    version: 1,
    player: { name, gender },
    year,
    day: 1,
    phase: 0,
    stats: { popularity: 10 + yi * 6, kindness: 50, grades: 70, drama: 0 },
    rels,
    flags: {},
    seen: [],
    dating: null,
    plans: [],
    log: [],
    talked: [],
    semestersDone: 0,
    used: [],
    quests: {},
  };
}

export function rel(s: GameState, id: string): Rel {
  if (!s.rels[id]) s.rels[id] = { friend: 0, romance: 0 };
  return s.rels[id];
}

export function apply(s: GameState, effects: Effect[] | undefined): string[] {
  const notes: string[] = [];
  if (!effects) return notes;
  for (const e of effects) {
    if (e.npc) {
      const r = rel(s, e.npc);
      if (e.friend) {
        r.friend = clamp(r.friend + e.friend, -100, 100);
        notes.push(`${npcName(e.npc)} ${e.friend > 0 ? "liked that" : "didn't like that"}`);
      }
      if (e.romance) {
        r.romance = clamp(r.romance + e.romance, 0, 100);
        if (e.romance > 0) notes.push(`${npcName(e.npc)} is warming up to you`);
      }
    }
    for (const k of ["popularity", "kindness", "grades", "drama"] as StatKey[]) {
      const d = e[k];
      if (d) {
        s.stats[k] = clamp(s.stats[k] + d, 0, 100);
        notes.push(`${label(k)} ${d > 0 ? "+" : ""}${d}`);
      }
    }
    if (e.set) Object.assign(s.flags, e.set);
    if (e.used) markUsed(s, e.used);
    if (e.log) s.log.push(fmt(e.log, s));
    if (e.plan && !s.plans.some((p) => p.kind === e.plan!.kind && p.npc === e.plan!.npc)) s.plans.push(e.plan);
    if (e.date !== undefined) {
      if (e.date && s.dating && s.dating !== e.date) {
        const ex = s.dating;
        rel(s, ex).romance = 0;
        rel(s, ex).friend = clamp(rel(s, ex).friend - 30, -100, 100);
        s.log.push(`You and ${npcName(ex)} are over. ${npcName(ex)} is not taking it well.`);
      }
      s.dating = e.date;
    }
  }
  return notes;
}

export const isUsed = (s: GameState, k: string) => s.used.includes(k);
export function markUsed(s: GameState, k: string) {
  if (!s.used.includes(k)) s.used.push(k);
}

/** First candidate not used yet; when all are used, the family is reset so the oldest comes back last. */
export function fresh<T>(s: GameState, items: T[], key: (t: T) => string): T | undefined {
  if (!items.length) return undefined;
  const left = items.filter((t) => !isUsed(s, key(t)));
  if (left.length) return left[0];
  const keys = new Set(items.map(key));
  s.used = s.used.filter((k) => !keys.has(k));
  return items[0];
}

export function label(k: StatKey): string {
  return { popularity: "Popularity", kindness: "Kindness", grades: "Grades", drama: "Drama" }[k];
}

export function relStatus(s: GameState, id: string): string {
  const r = rel(s, id);
  if (s.dating === id) return "Dating";
  if (r.friend <= -40) return "Enemy";
  if (r.friend <= -15) return "Rival";
  if (r.romance >= 30) return "Crush";
  if (r.friend >= 60) return "Best friend";
  if (r.friend >= 25) return "Friend";
  if (r.friend >= 8) return "Friendly";
  return "Acquaintance";
}

export function fmt(t: Text, s: GameState): string {
  const raw = typeof t === "function" ? t(s) : t;
  const partner = s.dating ? npcName(s.dating) : "your crush";
  return raw
    .replace(/\{name\}/g, s.player.name)
    .replace(/\{year\}/g, s.year)
    .replace(/\{bud\}/g, s.player.gender === "m" ? "dude" : "girl")
    .replace(/\{partner\}/g, partner);
}

export const flag = (s: GameState, k: string) => s.flags[k];
export const isFriday = (s: GameState) => s.day % 5 === 0;
export const weekday = (s: GameState) => ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"][(s.day - 1) % 5];

export function topCrush(s: GameState, min = 0): string | null {
  let best: string | null = null;
  let bv = min;
  for (const n of CAST) {
    const r = rel(s, n.id);
    if (r.romance > bv) {
      bv = r.romance;
      best = n.id;
    }
  }
  return best;
}

export function save(s: GameState) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
  } catch {
    /* storage unavailable */
  }
}

export function load(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as GameState;
    if (s.version !== 1) return null;
    s.used ??= [];
    s.quests ??= {};
    return s;
  } catch {
    return null;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* ignore */
  }
}
