import type { Choice, DNode, Effect, GameState, Scene } from "./types";
import { CAST, npc, npcName, type Reply, type Topic } from "./cast";
import { isUsed, rel } from "./state";
import { danceName } from "./story";
import { C, F, N, pick, scene } from "./dsl";
import { COUPLE_TOPICS, EXTRA_TOPICS, SHARED_TOPICS, MOODS } from "./topics";
import { opinion } from "./typed";
import { questTalks } from "./quests";

export function replyEffects(id: string, r: Reply, used?: string): Effect[] {
  return [{ ...F(id, r.friend ?? 0, r.romance ?? 0, { popularity: r.popularity, kindness: r.kindness, drama: r.drama, set: r.set }), used }];
}

/** Topic nodes: question → replies → reaction → (follow-up question → ...) → `after`. */
export function topicNodes(id: string, t: Topic, prefix: string, after?: string, used?: string): Record<string, DNode> {
  const nodes: Record<string, DNode> = {};
  nodes[prefix] = N(id, t.line, t.replies.map((r, i) => C(r.text, replyEffects(id, r, used), `${prefix}_${i}`)));
  t.replies.forEach((r, i) => {
    const k = `${prefix}_${i}`;
    if (r.next) {
      nodes[k] = N(id, r.react, undefined, `${k}n`);
      Object.assign(nodes, topicNodes(id, r.next, `${k}n`, after));
    } else nodes[k] = N(id, r.react, undefined, after);
  });
  return nodes;
}

export function flirtChance(s: GameState, id: string): number {
  const r = rel(s, id);
  return Math.max(0.05, Math.min(0.95, 0.2 + r.friend / 200 + r.romance / 120 + s.stats.popularity / 400));
}

export const topicKey = (id: string, t: Topic, i: number) => `t:${id}:${t.id ?? i}`;

/** Every topic this person could bring up right now, own topics first, then shared/couple ones. */
export function topicsFor(s: GameState, id: string): { key: string; t: Topic }[] {
  const own = [...npc(id).topics, ...(EXTRA_TOPICS[id] ?? [])].map((t, i) => ({ key: topicKey(id, t, i), t }));
  const shared = (s.dating === id ? COUPLE_TOPICS(id) : []).concat(SHARED_TOPICS(id)).map((t) => ({ key: `t:${id}:${t.id}`, t }));
  return [...own, ...shared].filter((x) => !x.t.when || x.t.when(s));
}

export const nextTopic = (s: GameState, id: string) => topicsFor(s, id).find((x) => !isUsed(s, x.key));

function greeting(s: GameState, id: string, again: boolean, roll: number): string {
  const n = npc(id);
  const r = rel(s, id);
  const seed = Math.floor(roll * 1000) + s.day;
  if (again) return pick(s.dating === id ? ["*leans into you* What else?", "Mm. Keep talking, I like it.", "You're still here. Good."] : r.friend <= -15 ? ["Are we done?", "*sighs* What.", "Make it fast."] : ["So, what else?", "Anything else on your mind?", "Okay, what else is going on?", "And?"], seed);
  const met = isUsed(s, `met:${id}:${s.day}:${s.phase}`);
  if (met) return pick(s.dating === id ? ["Back already? Couldn't stay away, huh?", "*smiles* Missed me in the last five minutes?"] : r.friend <= -15 ? ["You again? Seriously?", "We JUST talked."] : ["Oh, hey again!", "Back for more?", "Twice in one period. People will talk."], seed);
  if (s.dating === id) return pick([`Hey, you. *${n.first} lights up when they see you.*`, `*${n.first} slips their hand into yours* Hi.`, "There you are. I was literally just thinking about you.", "Hi, favorite person."], seed);
  return r.friend >= 25 ? n.greet[0] : r.friend <= -15 ? n.greet[2] : n.greet[1];
}

const hubBack = (who: string, text: string, effects?: Effect[]) => N(who, text, undefined, "@hub", effects);

export function talkScene(s: GameState, id: string, roll = Math.random(), again = false): Scene {
  const n = npc(id);
  const r = rel(s, id);
  const after = s.phase >= 5;
  const today = `${s.day}:${s.phase}`;
  const nodes: Record<string, DNode> = {};
  const choices: Choice[] = [];
  const metFx: Effect[] = [{ used: `met:${id}:${today}` }];

  for (const q of questTalks(s, id)) {
    choices.push(C(q.label, [{ used: q.key }], q.key));
    Object.assign(nodes, q.nodes(q.key));
  }

  const t = nextTopic(s, id);
  if (t) {
    choices.push(C(s.dating === id ? "Talk" : "Chat", [{ used: t.key }], "topic"));
    Object.assign(nodes, topicNodes(id, t.t, "topic", "@hub"));
  } else if (!isUsed(s, `idle:${id}:${today}`)) {
    choices.push(C("Just hang out for a minute", [{ used: `idle:${id}:${today}` }, F(id, 1)], "idle"));
    nodes.idle = hubBack(id, pick(["*You two lean on the lockers and people-watch in comfortable silence.*", "*They show you a video on their phone. It's genuinely hilarious.*", "*You trade the dumbest thing that happened to each of you today.*"], s.day + s.phase));
  }

  const moodKey = `mood:${id}:${s.day}`;
  if (!isUsed(s, moodKey)) {
    choices.push(C("How are you, really?", [{ used: moodKey }, F(id, 2)], "mood"));
    nodes.mood = hubBack(id, MOODS(s, id));
  }

  const others = CAST.filter((c) => c.id !== id && (s.dating === c.id || Math.abs(rel(s, c.id).friend) >= 10 || rel(s, c.id).romance >= 10)).slice(0, 3);
  const opKey = (o: string) => `op:${id}:${o}`;
  const askable = others.filter((o) => !isUsed(s, opKey(o.id)));
  if (askable.length) {
    choices.push(C("Ask what they think of someone", undefined, "ask"));
    nodes.ask = N(id, "About who?", [...askable.map((o) => C(o.first, [{ used: opKey(o.id) }], `op_${o.id}`)), C("Never mind", undefined, "@hub")]);
    for (const o of askable) nodes[`op_${o.id}`] = hubBack(id, opinion(s, id, o.id));
  }

  const cmpKey = `cmp:${id}:${s.day}`;
  if (!isUsed(s, cmpKey)) {
    choices.push(C("Compliment them", [F(id, r.friend <= -40 ? 1 : 4, 0, { kindness: 1, used: cmpKey })], "compliment"));
    nodes.compliment = hubBack(id, r.friend <= -40 ? "Save it." : n.compliment);
  }

  const flKey = `fl:${id}:${today}`;
  if (!isUsed(s, flKey)) {
    if (s.dating === id) {
      choices.push(C("Be sweet", [F(id, 1, 3, { used: flKey })], "sweet"));
      nodes.sweet = hubBack(id, pick(["*rests their head on your shoulder for a second* Okay, you win today.", "Stop it. ...No, don't stop.", "You're going to make me late for class and I don't even care."], s.day));
    } else {
      const works = roll < flirtChance(s, id);
      const fx: Effect[] = works ? [F(id, 2, 7, { used: flKey })] : [F(id, -2, 0, { popularity: -1, used: flKey })];
      if (s.dating) {
        fx.push(F(s.dating, -3, -6, { drama: 4, set: { flirted_while_dating: id } }));
        fx.push({ log: `Word got back to ${npcName(s.dating)} that you were flirting with ${n.first}.` });
      }
      choices.push(C("Flirt", fx, works ? "flirtYes" : "flirtNo"));
      nodes.flirtYes = hubBack(id, n.flirtYes);
      nodes.flirtNo = hubBack(id, n.flirtNo);
    }
  }

  const roKey = `ro:${id}:${s.day}`;
  if (!isUsed(s, roKey)) {
    choices.push(C("Roast them", n.banter ? [F(id, 4, 0, { popularity: 1, used: roKey })] : [F(id, -7, 0, { kindness: -2, drama: 2, used: roKey })], "roast"));
    nodes.roast = hubBack(id, n.roast);
  }

  const planned = s.plans.some((p) => p.npc === id);
  if (!after && !planned && r.friend >= 10) {
    const yes = r.friend >= 20;
    choices.push(C("Want to hang out after school?", yes ? [F(id, 2, 0, { plan: { kind: "hangout", npc: id, label: `Hang out with ${n.first} at ${n.hangout.place}` } })] : [F(id, -1)], yes ? "hangYes" : "hangNo"));
    nodes.hangYes = hubBack(id, n.hangYes);
    nodes.hangNo = hubBack(id, n.hangNo);
  }
  if (!after && !planned && (s.dating === id || r.romance >= 20)) {
    const yes = s.dating === id || (r.romance >= 30 && r.friend >= 5);
    choices.push(C(s.dating === id ? "Date tonight?" : "Ask them out on a date", yes ? [F(id, 2, 2, { plan: { kind: "date", npc: id, label: `Date with ${n.first}` } })] : [F(id, -2, -3)], yes ? "dateYes" : "dateNo"));
    nodes.dateYes = hubBack(id, n.dateYes);
    nodes.dateNo = hubBack(id, n.dateNo);
  }
  if (s.day % 10 >= 6 || s.day % 10 === 0) {
    if (!s.flags.dance_date && !isUsed(s, `dance:${id}:${s.year}`) && (r.romance >= 15 || r.friend >= 30 || s.dating === id)) {
      const yes = r.romance >= 25 || r.friend >= 30 || s.dating === id;
      choices.push(C(`Ask to the ${danceName(s)}`, yes ? [F(id, 4, 5, { set: { dance_date: id, dance_asked: true }, log: `You're going to the ${danceName(s)} with ${n.first}.` })] : [F(id, -2, -4, { used: `dance:${id}:${s.year}` })], yes ? "danceYes" : "danceNo"));
      nodes.danceYes = hubBack(id, s.dating === id ? `Were you ever NOT taking me? ...Yes. Obviously yes.` : `The ${danceName(s)}? With you? ...Yes. Absolutely yes.`);
      nodes.danceNo = hubBack(id, "Sorry... I'm kind of hoping someone else asks me.");
    }
  }
  choices.push(C("Gotta go"));

  nodes.start = N(id, greeting(s, id, again, roll), choices, undefined, again ? undefined : metFx);
  const sc = scene(`talk_${id}`, nodes);
  sc.rebuild = () => talkScene(s, id, roll, true);
  return sc;
}
