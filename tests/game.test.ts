import { describe, expect, it } from "vitest";
import { CAST } from "../src/game/cast";
import { apply, newGame, rel, relStatus } from "../src/game/state";
import { ALL_EVENTS, findEvent } from "../src/game/story";
import { nextTopic, topicsFor } from "../src/game/talk";
import { freeReply, matchChoice } from "../src/game/typed";
import { QUESTS, QUEST_TALKS, updateQuests } from "../src/game/quests";
import { C, F } from "../src/game/dsl";
import { talkScene } from "../src/game/talk";
import { afterScene, afterSchoolPlans, futureLines, genericClass, genericLunch, semesterTitles } from "../src/game/scenes";
import { lunchTables, periods } from "../src/game/schedule";
import type { GameState, Scene } from "../src/game/types";

function assertGraph(sc: Scene) {
  const keys = new Set(Object.keys(sc.nodes));
  expect(keys.has(sc.start ?? "start"), `${sc.id} has start`).toBe(true);
  for (const [k, n] of Object.entries(sc.nodes)) {
    if (n.goto && n.goto !== "@hub") expect(keys.has(n.goto), `${sc.id}.${k} -> ${n.goto}`).toBe(true);
    for (const c of n.choices ?? []) if (c.goto && c.goto !== "@hub") expect(keys.has(c.goto), `${sc.id}.${k} choice -> ${c.goto}`).toBe(true);
  }
}

function states(): GameState[] {
  const out: GameState[] = [];
  for (const y of ["freshman", "sophomore", "junior", "senior"] as const)
    for (let day = 1; day <= 10; day++) {
      const s = newGame("Test", day % 2 ? "m" : "f", y);
      s.day = day;
      out.push(s);
      const t = newGame("Test", "f", y);
      t.day = day;
      for (const id of Object.keys(t.rels)) t.rels[id] = { friend: day % 3 === 0 ? -50 : 50, romance: 60 };
      Object.assign(t.flags, { snitched_jasmine: true, helped_ava: true, stood_up_to_jake: true, ran_for_president: true, invited_party: true, kissed_at_party: "chloe", dance_date: "tyler", cheated: true });
      t.dating = "chloe";
      t.semestersDone = 1;
      Object.assign(t.flags, { report_back: true, tryouts_on: true, band_on: true, band_drummer: true, band_flyer: true, band_room: true, cold_war: true, truce_maddie: true, truce_jasmine: true, prank_on: true, regrets_on: true, regret_target: "jake", party_host: "tyler" });
      for (const q of QUESTS) t.quests[q.id] = "active";
      out.push(t);
    }
  return out;
}

describe("state", () => {
  it("applies and clamps effects", () => {
    const s = newGame("Sam", "m", "freshman");
    apply(s, [{ npc: "maddie", friend: 500, romance: -10, popularity: 200 }]);
    expect(rel(s, "maddie")).toEqual({ friend: 100, romance: 0 });
    expect(s.stats.popularity).toBe(100);
  });

  it("starting to date someone new ends the old relationship", () => {
    const s = newGame("Sam", "f", "junior");
    apply(s, [{ date: "tyler" }]);
    rel(s, "tyler").romance = 50;
    apply(s, [{ date: "riley" }]);
    expect(s.dating).toBe("riley");
    expect(rel(s, "tyler").romance).toBe(0);
    expect(s.log.join(" ")).toContain("Tyler");
  });

  it("labels relationships", () => {
    const s = newGame("Sam", "m", "senior");
    s.rels.jake = { friend: -50, romance: 0 };
    s.rels.ava = { friend: 70, romance: 0 };
    expect(relStatus(s, "jake")).toBe("Enemy");
    expect(relStatus(s, "ava")).toBe("Best friend");
  });
});

describe("content", () => {
  it("every story event scene is a valid graph in many states", () => {
    for (const s of states()) for (const e of ALL_EVENTS()) assertGraph(e.scene(s, { neighbor: "ethan", table: "popular", subject: "Chemistry", teacher: "t_harris" }));
  });

  it("every talk, class, lunch and after-school scene is a valid graph", () => {
    for (const s of states()) {
      for (const n of CAST) for (const roll of [0, 0.99]) assertGraph(talkScene(s, n.id, roll));
      for (const p of periods(s)) if (p.subject) assertGraph(genericClass(s, { neighbor: "zoe", subject: p.subject, teacher: p.teacher }));
      for (const t of lunchTables(s)) assertGraph(genericLunch(s, t.members, t.id));
      for (const p of afterSchoolPlans(s)) assertGraph(afterScene(s, p));
      for (const n of CAST) assertGraph(afterScene(s, { kind: "date", npc: n.id, label: "" }));
      expect(semesterTitles(s).length).toBeGreaterThan(0);
      expect(futureLines(s).length).toBeGreaterThan(0);
    }
  });

  it("day 1 starts with the Jasmine gossip intro", () => {
    const s = newGame("Sam", "m", "freshman");
    expect(findEvent(s, "morning")?.id).toBe("m_d1");
  });

  it("the Friday party only appears when invited", () => {
    const s = newGame("Sam", "m", "junior");
    s.day = 5;
    expect(afterSchoolPlans(s).some((p) => p.kind === "party")).toBe(false);
    s.flags.invited_party = true;
    expect(afterSchoolPlans(s).some((p) => p.kind === "party")).toBe(true);
  });

  it("choices made early change later events", () => {
    const s = newGame("Sam", "m", "freshman");
    s.day = 2;
    s.flags.helped_ava = true;
    expect(findEvent(s, "morning")?.id).toBe("m_d2_ava");
    s.flags.snitched_jasmine = true;
    expect(findEvent(s, "morning")?.id).toBe("m_d2_jasmine");
  });
});

describe("conversations", () => {
  it("re-talking never runs out and doesn't repeat a topic", () => {
    const s = newGame("Sam", "m", "freshman");
    const seen = new Set<string>();
    for (let i = 0; i < 6; i++) {
      const t = nextTopic(s, "riley");
      if (!t) break;
      expect(seen.has(t.key)).toBe(false);
      seen.add(t.key);
      apply(s, [{ used: t.key }]);
    }
    expect(seen.size).toBeGreaterThanOrEqual(4);
    const sc = talkScene(s, "riley", 0.5, true);
    expect(sc.rebuild).toBeTypeOf("function");
    expect(sc.nodes.start.choices!.length).toBeGreaterThan(2);
  });

  it("your partner never asks who you like", () => {
    const s = newGame("Sam", "m", "junior");
    s.day = 5;
    s.dating = "riley";
    s.rels.riley = { friend: 60, romance: 80 };
    const keys = topicsFor(s, "riley").map((t) => t.key);
    expect(keys.some((k) => k.includes("s_crush"))).toBe(false);
    expect(keys.some((k) => k.includes("c_"))).toBe(true);
    for (let d = 1; d <= 10; d++) {
      s.day = d;
      const sc = genericClass(s, { neighbor: "riley", subject: "English", teacher: "t_brooks" });
      expect(JSON.stringify(sc.nodes)).not.toContain("Who do you like");
    }
  });

  it("generic class scenes rotate instead of repeating", () => {
    const s = newGame("Sam", "m", "freshman");
    const starts = new Set<string>();
    for (let i = 0; i < 4; i++) starts.add(String(genericClass(s, { neighbor: "zoe", subject: "Math", teacher: "t_chen" }).nodes.start.text));
    expect(starts.size).toBe(4);
  });
});

describe("typed answers", () => {
  const s = newGame("Sam", "f", "freshman");
  const choices = [C("You're amazing, honestly.", [F("ava", 4, 0, { kindness: 1 })], "a"), C("Ugh, you're so annoying.", [F("ava", -5, 0, { kindness: -2 })], "b"), C("Gotta go")];
  it("matches typed text to the closest written choice", () => {
    expect(matchChoice(s, "thank you, you are so sweet and awesome", choices)).toBe(0);
    expect(matchChoice(s, "shut up loser", choices)).toBe(1);
    expect(matchChoice(s, "bye", choices)).toBe(2);
  });
  it("matches a compliment in the talk menu, and doesn't force an unrelated question onto a choice", () => {
    const t = newGame("Sam", "m", "freshman");
    const hub = talkScene(t, "tyler", 0.5).nodes.start.choices!;
    expect(hub[matchChoice(t, "you're awesome, thanks", hub)]?.text).toBe("Compliment them");
    for (const n of CAST) for (const topic of n.topics) {
      const cs = topic.replies.map((r) => C(r.text, [F(n.id, r.friend ?? 0, r.romance ?? 0, { kindness: r.kindness })], "x"));
      expect(matchChoice(t, "what do you think about football?", cs), `${n.id}: ${topic.line}`).toBe(-1);
    }
  });
  it("typing a choice's exact words picks it, but tone alone never commits you to a story choice", () => {
    const t = newGame("Sam", "f", "freshman");
    const cs = [C("Go on...", [F("ethan", 2, 0, { set: { clue_times: true } })], "a"), C("How are you, really?", [F("ethan", 2)], "b"), C("Never mind.")];
    expect(matchChoice(t, "go on", cs)).toBe(0);
    expect(matchChoice(t, "How are you, really?", cs)).toBe(1);
    const report = [C("Let's go to the counselor. Right now.", [F("ava", 12, 0, { kindness: 5, set: { reported_bullying: true } })], "a"), C("Just block them.", [F("ava", 1)], "c")];
    expect(matchChoice(t, "I'm so sorry. I want to help.", report)).toBe(-1);
    expect(matchChoice(t, "we should go to the counselor", report)).toBe(0);
    const deal = [C("Deal.", [F("maddie", 5, 0, { set: { maddie_deal: true } })], "a"), C("I'll sit wherever I want.", [F("maddie", -5)], "b")];
    expect(matchChoice(t, "No deal. I'll sit wherever I want", deal)).toBe(1);
    expect(matchChoice(t, "I'll sit here. Deal.", deal)).toBe(0);
    const dare = [C("Do it.", [F("jasmine", 3)], "a"), C("Chicken out.", [F("jasmine", -2)], "b")];
    expect(matchChoice(t, "I won't chicken out. Do it.", dare)).toBe(0);
    const accuse = [C("Liam.", [F("liam", 0, 0, { set: { report_named: "liam" } })], "a"), C("Sophia.", [F("sophia", -10, 0, { set: { report_named: "sophia" } })], "b")];
    expect(matchChoice(t, "Liam did it. It wasn't Sophia", accuse)).toBe(0);
    expect(matchChoice(t, "I thought it was Liam, but it wasn't. Sophia did it", accuse)).toBe(1);
    const date = [C("*Check your phone.*", [F("ava", -3, -3)], "a"), C("You look amazing tonight.", [F("ava", 2, 4)], "b")];
    expect(matchChoice(t, "😍", date)).toBe(1);
  });
  it("answers anything else with an in-character line and a capped effect", () => {
    const a = freeReply(s, "ava", "what do you think about the gossip account?");
    expect(a.line.length).toBeGreaterThan(5);
    apply(s, a.effects);
    expect(freeReply(s, "ava", "you're cute").effects.length).toBe(0);
  });
});

describe("quests and storylines", () => {
  it("every quest conversation is a valid graph", () => {
    for (const q of QUEST_TALKS) {
      const nodes = q.nodes("k");
      assertGraph({ id: q.quest, nodes: { start: { who: "narrator", text: "", goto: "k" }, ...nodes } });
    }
  });
  it("quests start, then complete with a reward", () => {
    const s = newGame("Sam", "m", "freshman");
    expect(updateQuests(s)).toContain("New quest: Find your people");
    s.flags.helped_ava = true;
    updateQuests(s);
    expect(s.quests.ava).toBe("active");
    Object.assign(s.flags, { ava_lunch_with: true, reported_bullying: true });
    s.rels.ava.friend = 30;
    expect(updateQuests(s).join(" ")).toContain("Quest complete: The new girl");
  });
  it("each later year has its own day-1 storyline", () => {
    const ids = (["sophomore", "junior", "senior"] as const).map((y) => {
      const s = newGame("Sam", "m", y);
      s.semestersDone = 1;
      return findEvent(s, "morning")?.id;
    });
    expect(ids).toEqual(["so_d1", "ju_d1", "se_d1"]);
  });
});

describe("walkable outings", () => {
  it("turns the game, parties, hangouts and dates into venue steps", async () => {
    const { outingFor } = await import("../src/game/outings");
    const t = newGame("Sam", "m", "junior");
    const game = outingFor(t, { kind: "game", label: "Friday night football game" })!;
    expect(game.venue).toBe("stadium");
    expect(game.steps.some((x) => x.anim === "touchdown")).toBe(true);
    expect(game.guests.find(([id]) => id === "tyler")).toBeTruthy();
    const party = outingFor(t, { kind: "party", label: "Small get-together at Maddie's" })!;
    expect(party.steps[0].npc).toBe("maddie");
    expect(new Set(party.guests.map(([id]) => id)).size).toBe(party.guests.length);
    const date = outingFor(t, { kind: "date", npc: "riley", label: "Date with Riley" })!;
    expect(date.venue).toBe("park");
    expect(date.follow).toBe("riley");
    expect(outingFor(t, { kind: "party", npc: "riley", label: "Band", scene: "band" })).toBeNull();
    expect(outingFor(t, { kind: "home", label: "Go home" })).toBeNull();
    for (const c of CAST) {
      const o = outingFor(t, { kind: "hangout", npc: c.id, label: "Hang out" });
      expect(!!o).toBe(c.hangout.bg === "park");
    }
  });
});
