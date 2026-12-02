import { describe, expect, it } from "vitest";
import { CAST } from "../src/game/cast";
import { apply, newGame, rel, relStatus } from "../src/game/state";
import { EVENTS, findEvent } from "../src/game/story";
import { talkScene } from "../src/game/talk";
import { afterScene, afterSchoolPlans, futureLines, genericClass, genericLunch, semesterTitles } from "../src/game/scenes";
import { lunchTables, periods } from "../src/game/schedule";
import type { GameState, Scene } from "../src/game/types";

function assertGraph(sc: Scene) {
  const keys = new Set(Object.keys(sc.nodes));
  expect(keys.has(sc.start ?? "start"), `${sc.id} has start`).toBe(true);
  for (const [k, n] of Object.entries(sc.nodes)) {
    if (n.goto) expect(keys.has(n.goto), `${sc.id}.${k} -> ${n.goto}`).toBe(true);
    for (const c of n.choices ?? []) if (c.goto) expect(keys.has(c.goto), `${sc.id}.${k} choice -> ${c.goto}`).toBe(true);
  }
}

function states(): GameState[] {
  const out: GameState[] = [];
  for (const y of ["freshman", "senior"] as const)
    for (let day = 1; day <= 10; day++) {
      const s = newGame("Test", day % 2 ? "m" : "f", y);
      s.day = day;
      out.push(s);
      const t = newGame("Test", "f", y);
      t.day = day;
      for (const id of Object.keys(t.rels)) t.rels[id] = { friend: day % 3 === 0 ? -50 : 50, romance: 60 };
      Object.assign(t.flags, { snitched_jasmine: true, helped_ava: true, stood_up_to_jake: true, ran_for_president: true, invited_party: true, kissed_at_party: "chloe", dance_date: "tyler", cheated: true });
      t.dating = "chloe";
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
    for (const s of states()) for (const e of EVENTS) assertGraph(e.scene(s, { neighbor: "ethan", table: "popular", subject: "Chemistry", teacher: "t_harris" }));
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
