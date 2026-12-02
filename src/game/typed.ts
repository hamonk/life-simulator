import type { Choice, Effect, GameState } from "./types";
import { CAST, npc, npcName } from "./cast";
import { fmt, rel } from "./state";
import { F, pick } from "./dsl";

/** Offline reader for typed replies: works out the tone/intent and matches it to the written choices. */
export type Tone = "flirt" | "kind" | "mean" | "funny" | "ask" | "agree" | "disagree" | "leave";
const TONES: Tone[] = ["flirt", "kind", "mean", "funny", "ask", "agree", "disagree", "leave"];

const LEX: Record<Tone, RegExp[]> = {
  flirt: [/\b(cute|hot|pretty|handsome|beautiful|gorgeous|attractive|sexy|kiss|crush|date|babe|darling|sweetheart)\b/, /\b(like|love|miss) (you|u)\b/, /\bgo out\b/, /\byour (eyes|smile|hair)\b/, /❤|😍|😘|😉|<3/],
  kind: [/\b(thanks?|thank you|thx|sorry|proud|amazing|awesome|great|nice|glad|care|support|help|appreciate|respect|brave|talented|smart|okay\?|ok\?)\b/, /\bhere for you\b/, /\bare you (ok|okay|alright)\b/, /\byou (got|can do) this\b/, /\bdon'?t worry\b/],
  mean: [/\b(stupid|dumb|idiot|loser|ugly|hate|annoying|lame|cringe|gross|pathetic|shut up|suck|sucks|weirdo|freak|trash|clown|fake)\b/, /\bwho cares\b/, /\bgo away\b/, /\bleave me alone\b/, /\bf+u+c*k|\bwtf\b|\bstfu\b/],
  funny: [/\b(lol|lmao|haha+|hehe|jk|bruh|lmfao|rofl)\b/, /😂|🤣|💀/, /\bjoke|kidding\b/],
  ask: [/\?\s*$/, /^(what|why|how|who|where|when|which|do|does|did|are|is|can|could|would|will|should)\b/],
  agree: [/^(yes|yeah|yep|yup|ya|sure|totally|definitely|absolutely|of course|ok|okay|deal|bet|for sure|i'?m in|let'?s go|count me in)\b/, /\bsounds good\b/],
  disagree: [/^(no|nah|nope|never|not really)\b/, /\bi (can'?t|won'?t|don'?t want)\b/, /\bno way\b/, /\bi'?m good\b/],
  leave: [/\b(bye|goodbye|gotta go|later|see ya|see you|cya|ttyl|peace out)\b/],
};

const STOP = new Set("a an the i you me my your it is are was be to of and or in on at for with that this so just im i'm it's its do not no yes what why how who when where which think about really know like get go want one can would could should will did does have has had".split(" "));
const words = (t: string) => t.toLowerCase().replace(/[^a-z0-9' ]+/g, " ").split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w)).map((w) => w.replace(/(ing|ed|es|s)$/, ""));

export function tones(text: string): Record<Tone, number> {
  const t = text.toLowerCase().trim();
  const out = Object.fromEntries(TONES.map((k) => [k, 0])) as Record<Tone, number>;
  for (const k of TONES) for (const r of LEX[k]) out[k] += (t.match(new RegExp(r.source, "g")) ?? []).length;
  if (/!\s*$/.test(t) && out.mean === 0) out.agree += 0.3;
  return out;
}

export function mainTone(text: string): Tone | null {
  const t = tones(text);
  let best: Tone | null = null;
  let bv = 0;
  for (const k of TONES) if (t[k] > bv) ((bv = t[k]), (best = k));
  return best;
}

function choiceTones(s: GameState, c: Choice): Record<Tone, number> {
  const out = tones(fmt(c.text, s).replace(/\*[^*]+\*/g, " "));
  for (const e of c.effects ?? []) {
    if ((e.romance ?? 0) > 0) out.flirt += 1.5;
    if ((e.kindness ?? 0) > 0) out.kind += 1;
    if ((e.kindness ?? 0) < 0 || ((e.friend ?? 0) < -4 && (e.drama ?? 0) > 0)) out.mean += 1;
    if (e.plan || e.date) out.agree += 0.5;
  }
  if (!c.goto) out.leave += 1.5;
  return out;
}

/** Index of the written choice that best matches what the player typed, or -1 if nothing is close. */
export function matchChoice(s: GameState, text: string, choices: Choice[]): number {
  // Sentence breaks become "|" so a negation in one sentence can't cancel a name in the next.
  const norm = (t: string) => t.toLowerCase().replace(/\*[^*]+\*/g, " ").replace(/[.!?;]+/g, " | ").replace(/[^a-z0-9|]+/g, " ").replace(/^[\s|]+|[\s|]+$/g, "").replace(/\s+/g, " ");
  const typed = norm(text);
  // A choice's own words inside what you typed count as picking it, unless you negated them ("no deal", "won't chicken out").
  let exact = -1;
  let exactLen = 0;
  if (typed) choices.forEach((c, i) => {
    const ct = norm(fmt(c.text, s));
    if (!ct || ct.length <= exactLen) return;
    const at = ` ${typed} `.indexOf(` ${ct} `);
    if (at < 0) return;
    if (/\b(no|not|nah|never|\w+n t)\s*$/.test(typed.slice(0, at))) return;
    exact = i;
    exactLen = ct.length;
  });
  if (exact >= 0) return exact;
  const tw = new Set(words(text));
  const tt = tones(text);
  let best = -1;
  let bv = 1;
  choices.forEach((c, i) => {
    const cw = words(fmt(c.text, s));
    const overlap = cw.filter((w) => tw.has(w)).length;
    // Tone alone can't commit you to a choice that changes the story (sets a flag or makes plans).
    const commits = (c.effects ?? []).some((e) => e.set || e.plan || e.date !== undefined);
    if (commits && !overlap) return;
    const ct = choiceTones(s, c);
    let score = overlap * 1.2;
    // A question alone says little about which answer you meant, so it barely counts.
    for (const k of TONES) score += Math.min(tt[k], 2) * Math.min(ct[k], 2) * (k === "ask" ? 0.2 : 0.8);
    if (score > bv) ((bv = score), (best = i));
  });
  return best;
}

type Clique = "popular" | "athletes" | "brains" | "creatives" | "loner";
const REACT: Record<Tone | "none", Partial<Record<Clique, string[]>> & { all: string[] }> = {
  flirt: {
    all: ["*laughs, a little flustered* Where did THAT come from?", "Okay, smooth. I see you.", "*looks at you for a second too long* ...Careful."],
    popular: ["Obviously. But keep going.", "Cute. You're getting better at this."],
    brains: ["That's... statistically very charming. Ugh. I'm blushing."],
    loner: ["*hides behind her hair* Stop, you can't just SAY things like that."],
  },
  kind: {
    all: ["That's really sweet. Thanks.", "*smiles* You're actually one of the good ones.", "I needed to hear that today."],
    popular: ["Aw. Okay, you can stay.", "See, this is why people like you."],
    athletes: ["Appreciate you. For real."],
    creatives: ["*quiet smile* ...Thanks. That means more than you know."],
  },
  mean: {
    all: ["Wow. Okay. Didn't know we were doing that.", "*stares* Say that again. I dare you.", "Rude. Noted."],
    popular: ["Excuse me? Do you know who you're talking to?"],
    athletes: ["Ha. You wanna go? Kidding. ...Mostly."],
    loner: ["*flinches* ...Okay. Sorry I bothered you."],
  },
  funny: {
    all: ["*snorts* You're ridiculous.", "Okay, that got me.", "Why are you like this? *laughing*"],
    brains: ["That joke had a 40% chance of landing. It landed."],
  },
  ask: {
    all: ["Hm. Good question. I'll have to think about it.", "Honestly? I don't know. What do you think?", "Why do you want to know? ...Okay, fine, maybe."],
    popular: ["You'd have to earn that information."],
    creatives: ["Some things are better as a mystery."],
  },
  agree: { all: ["Right? Finally someone gets it.", "Exactly. You get me.", "See, this is why I talk to you."] },
  disagree: { all: ["Agree to disagree.", "Hm. You're wrong, but I respect it.", "Okay, okay. Fair."] },
  leave: { all: ["Later!", "See you around.", "Bye! Don't be a stranger."] },
  none: { all: ["*nods slowly* ...Yeah. I feel that.", "Huh. I never thought about it like that.", "Okay, random. But I'm here for it.", "*tilts head* Go on..."] },
};

const TOPICAL: [RegExp, (s: GameState, id: string) => string][] = [
  [/\b(dance|prom|homecoming)\b/, (s) => (s.flags.dance_date ? `I heard you're going with ${npcName(String(s.flags.dance_date))}. Cute.` : "The dance? Everyone's acting like it's the end of the world. ...It kind of is.")],
  [/\b(party|parties)\b/, () => "Parties are fun until someone cries in the bathroom. Which is always."],
  [/\b(football|game|touchdown)\b/, () => "Friday games are the only time this whole school is on the same side."],
  [/\b(homework|test|quiz|exam|grade|class)\b/, () => "Don't remind me. I'm choosing denial."],
  [/\b(report|gossip|rumou?r|account)\b/, () => "Whoever's posting that stuff knows WAY too much. It's creepy."],
  [/\b(election|president|vote)\b/, () => "Student politics are scarier than real politics, I swear."],
  [/\b(music|song|guitar|band)\b/, () => "Music's the only thing that gets me through this place."],
];

/** Reply for a typed line that didn't match any written choice. Small, capped effects so typing isn't an exploit. */
export function freeReply(s: GameState, id: string, text: string): { line: string; effects: Effect[] } {
  const low = text.toLowerCase();
  const seed = s.day * 7 + s.phase + text.length;
  const other = CAST.find((c) => c.id !== id && new RegExp(`\\b${c.first.toLowerCase()}\\b`).test(low));
  const tone = mainTone(text);
  const isNpc = CAST.some((c) => c.id === id);
  const clique = (isNpc ? npc(id).clique : "brains") as Clique;
  let line: string;
  if (other && tone !== "flirt" && tone !== "mean") line = opinion(s, id, other.id);
  else {
    const topical = TOPICAL.find(([r]) => r.test(low));
    if (topical && (tone === null || tone === "ask")) line = topical[1](s, id);
    else {
      const set = REACT[tone ?? "none"];
      line = pick([...(set[clique] ?? []), ...set.all], seed);
    }
  }
  if (tone === "flirt" && s.dating === id) line = pick(["*grins* You're lucky you're cute.", "Say that again. Slower.", "*bumps your shoulder* Stop, people are looking. ...Don't stop."], seed);
  const capKey = `typed:${id}:${s.day}:${s.phase}`;
  const effects: Effect[] = [];
  if (isNpc && !s.used.includes(capKey)) {
    const r = rel(s, id);
    const banter = !!npc(id).banter;
    const fx = tone === "flirt" ? F(id, 1, r.friend >= 0 ? 3 : 0) : tone === "kind" ? F(id, 3, 0, { kindness: 1 }) : tone === "mean" ? (banter ? F(id, 1) : F(id, -5, 0, { kindness: -1 })) : tone === "funny" ? F(id, 2) : F(id, 1);
    effects.push({ ...fx, used: capKey });
  }
  return { line, effects };
}

const OPINION: Record<string, Record<string, string>> = {
  maddie: { tyler: "Tyler? We're done. I don't care. I don't. Stop looking at me like that.", jasmine: "Jasmine is my best friend. Which is exactly why I don't trust her.", ava: "The new girl? She's... fine. I guess.", sophia: "Sophia thinks being smart is a personality." },
  tyler: { maddie: "Maddie's not as tough as she acts. Don't tell her I said that.", jake: "Jake's my boy. He's going through stuff. Doesn't excuse it, but yeah.", marcus: "Marcus is the funniest dude alive. Don't tell him, his ego's already huge." },
  jasmine: { maddie: "Oh, I have SO much to say about Maddie. Not here. Walls have ears.", riley: "Riley is a mystery and I HATE mysteries I haven't solved." },
  ethan: { sophia: "Sophia and I have been academic rivals since third grade. She's winning. Barely.", ava: "Ava's cool. She actually laughs at my jokes. Rare.", jake: "Jake once put me in a trash can. I've forgiven him. I have not forgotten." },
  chloe: { riley: "Riley's songs are like my paintings. Neither of us shows anyone.", liam: "Liam is a lot. In the best way." },
  marcus: { zoe: "Zoe could beat me one-on-one. I will never admit that out loud.", jake: "Jake's alright when he's not being Jake." },
  riley: { chloe: "Chloe gets it. She doesn't need everything explained.", jake: "Jake's dad is worse than Jake. That's all I'll say." },
  sophia: { maddie: "Maddie treats student government like a popularity contest. Which, unfortunately, it is.", ethan: "Ethan is the only person here who can keep up with me. Don't tell him." },
  jake: { ava: "...I shouldn't have done that to her. Whatever. Drop it.", tyler: "Tyler's my brother. Not by blood. Doesn't matter." },
  ava: { jake: "Jake scares me a little. But sometimes he looks really sad?", ethan: "Ethan's so funny! He made me snort milk at lunch." },
  liam: { chloe: "Chloe is my muse. She doesn't know yet.", maddie: "Maddie would be a phenomenal villain. In a play. Or in life." },
  zoe: { maddie: "Maddie's the fakest person in this building.", marcus: "Marcus talks a big game. I've seen his free throws." },
};

export function opinion(s: GameState, id: string, other: string): string {
  const specific = OPINION[id]?.[other];
  if (specific) return specific;
  if (s.dating === other) return `You and ${npcName(other)}? Honestly, I see it.`;
  const r = rel(s, other);
  if (r.friend <= -15) return `I heard you and ${npcName(other)} have beef. I'm staying out of it.`;
  const same = CAST.some((c) => c.id === id) && npc(id).clique === npc(other).clique;
  return same ? `${npcName(other)}? We're tight. Good people.` : `${npcName(other)}? We don't really talk. Different worlds.`;
}
