import type { Choice, DNode, Effect, GameState, Scene } from "./types";
import { npc, npcName, type Reply, type Topic } from "./cast";
import { rel } from "./state";
import { danceName } from "./story";
import { C, F, N, pick, scene } from "./dsl";

export function replyEffects(id: string, r: Reply): Effect[] {
  return [F(id, r.friend ?? 0, r.romance ?? 0, { popularity: r.popularity, kindness: r.kindness, drama: r.drama, set: r.set })];
}

export function topicNodes(id: string, t: Topic, prefix: string, after?: string): Record<string, DNode> {
  const nodes: Record<string, DNode> = {};
  nodes[prefix] = N(id, t.line, t.replies.map((r, i) => C(r.text, replyEffects(id, r), `${prefix}_${i}`)));
  t.replies.forEach((r, i) => (nodes[`${prefix}_${i}`] = N(id, r.react, undefined, after)));
  return nodes;
}

export function flirtChance(s: GameState, id: string): number {
  const r = rel(s, id);
  return Math.max(0.05, Math.min(0.95, 0.2 + r.friend / 200 + r.romance / 120 + s.stats.popularity / 400));
}

export function talkScene(s: GameState, id: string, roll = Math.random()): Scene {
  const n = npc(id);
  const r = rel(s, id);
  const after = s.phase >= 5;
  const greet = s.dating === id ? `Hey, you. *${n.first} lights up when they see you.*` : r.friend >= 25 ? n.greet[0] : r.friend <= -15 ? n.greet[2] : n.greet[1];
  const topic = pick(n.topics, s.day + s.phase * 2 + s.talked.length);
  const choices: Choice[] = [C("Chat", undefined, "topic")];
  choices.push(C("Compliment them", [F(id, r.friend <= -40 ? 1 : 4, 0, { kindness: 1 })], "compliment"));

  const flirtWorks = roll < flirtChance(s, id);
  const flirtFx: Effect[] = flirtWorks ? [F(id, 2, 7)] : [F(id, -2, 0, { popularity: -1 })];
  if (s.dating && s.dating !== id) {
    flirtFx.push(F(s.dating, -3, -6, { drama: 4, set: { flirted_while_dating: id } }));
    flirtFx.push({ log: `Word got back to ${npcName(s.dating)} that you were flirting with ${n.first}.` });
  }
  choices.push(C("Flirt", flirtFx, flirtWorks ? "flirtYes" : "flirtNo"));
  choices.push(C("Roast them", n.banter ? [F(id, 4, 0, { popularity: 1 })] : [F(id, -7, 0, { kindness: -2, drama: 2 })], "roast"));

  const planned = s.plans.some((p) => p.npc === id);
  if (!after && !planned && r.friend >= 10)
    choices.push(C("Want to hang out after school?", r.friend >= 20 ? [F(id, 2, 0, { plan: { kind: "hangout", npc: id, label: `Hang out with ${n.first} at ${n.hangout.place}` } })] : [F(id, -1)], r.friend >= 20 ? "hangYes" : "hangNo"));
  if (!after && !planned && (s.dating === id || r.romance >= 20)) {
    const yes = s.dating === id || (r.romance >= 30 && r.friend >= 5);
    choices.push(C(s.dating === id ? "Date tonight?" : "Ask them out on a date", yes ? [F(id, 2, 2, { plan: { kind: "date", npc: id, label: `Date with ${n.first}` } })] : [F(id, -2, -3)], yes ? "dateYes" : "dateNo"));
  }
  if (s.day >= 6 && s.day <= 10 && !s.flags.dance_date && (r.romance >= 15 || r.friend >= 30)) {
    const yes = r.romance >= 25 || r.friend >= 30 || s.dating === id;
    choices.push(C(`Ask to the ${danceName(s)}`, yes ? [F(id, 4, 5, { set: { dance_date: id, dance_asked: true }, log: `You're going to the ${danceName(s)} with ${n.first}.` })] : [F(id, -2, -4)], yes ? "danceYes" : "danceNo"));
  }
  choices.push(C("Gotta go"));

  return scene(`talk_${id}`, {
    start: N(id, greet, choices),
    ...topicNodes(id, topic, "topic"),
    compliment: N(id, r.friend <= -40 ? "Save it." : n.compliment),
    flirtYes: N(id, n.flirtYes),
    flirtNo: N(id, n.flirtNo),
    roast: N(id, n.roast),
    hangYes: N(id, n.hangYes),
    hangNo: N(id, n.hangNo),
    dateYes: N(id, n.dateYes),
    dateNo: N(id, n.dateNo),
    danceYes: N(id, `The ${danceName(s)}? With you? ...Yes. Absolutely yes.`),
    danceNo: N(id, `Sorry... I'm kind of hoping someone else asks me.`),
  });
}
