import { CAST, npc, npcName } from "./cast";
import { flag, rel } from "./state";
import type { GameState, Plan } from "./types";

export type OutingVenue = "stadium" | "party" | "park";
export interface OutStep {
  text: string;
  spot?: string;
  npc?: string;
  /** Scripted venue moment that plays when the step is reached. */
  anim?: string;
  /** Toast shown when the step is done. */
  done?: string;
}
export interface Outing {
  venue: OutingVenue;
  steps: OutStep[];
  /** NPC id -> index into the venue's npcSpots. */
  guests: [string, number][];
  /** Optional spots: toast shown when used. */
  extras: Record<string, string>;
  /** NPC who walks with you once you meet them. */
  follow?: string;
}

const closest = (s: GameState, skip: string[], n: number) =>
  CAST.map((c) => c.id)
    .filter((id) => !skip.includes(id))
    .sort((a, b) => rel(s, b).friend + rel(s, b).romance - (rel(s, a).friend + rel(s, a).romance))
    .slice(0, n);

/** Walkable after-school plan, or null when the plan stays a dialogue scene. */
export function outingFor(s: GameState, p: Plan): Outing | null {
  if (p.scene) return null;
  if (p.kind === "game") {
    const crowd = closest(s, ["tyler"], 4);
    return {
      venue: "stadium",
      guests: [["tyler", 4], ...crowd.map((id, i): [string, number] => [id, i < 4 ? i : 5])],
      steps: [
        { text: "Find a spot in the bleachers", spot: "seat", anim: "touchdown", done: "TOUCHDOWN! Tyler takes it all the way. The bleachers are shaking." },
        { text: "Run down to the end zone and celebrate with the team", spot: "endzone" },
      ],
      extras: { snack: "Nachos acquired. Cheese everywhere." },
    };
  }
  if (p.kind === "party") {
    const host = /Small get-together/.test(p.label) ? "maddie" : String(flag(s, "party_host") ?? "maddie");
    const guests = closest(s, [host], 7);
    return {
      venue: "party",
      guests: [[host, 0], ...guests.map((id, i): [string, number] => [id, i + 1])],
      steps: [
        { text: `Find ${npcName(host)} and say hi`, npc: host, done: `${npcName(host)} is glad you came.` },
        { text: "Grab a drink in the kitchen", spot: "drink", done: "Red cup in hand. You look like you belong here." },
        { text: "Join the circle in the living room", spot: "circle" },
      ],
      extras: { pool: "You dip your feet in the pool. Someone cannonballs. You're soaked." },
    };
  }
  // Hangouts at the diner, arcade or field keep their own scene; only park hangouts and dates walk the park.
  if (p.npc && (p.kind === "date" || (p.kind === "hangout" && npc(p.npc).hangout.bg === "park"))) {
    const name = npcName(p.npc);
    return {
      venue: "park",
      guests: [[p.npc, 1]],
      follow: p.npc,
      steps: p.kind === "date"
        ? [
            { text: `Meet ${name} by the fountain`, npc: p.npc, done: `${name} falls into step beside you.` },
            { text: "Get something from the food truck", spot: "truck", done: "Two tacos, one shared lemonade." },
            { text: "Sit on a bench together", spot: "bench" },
          ]
        : [
            { text: `Find ${name} in the park`, npc: p.npc, done: `${name} waves you over.` },
            { text: "Grab food from the truck", spot: "truck", done: "Fries for the walk." },
            { text: "Walk to the fountain", spot: "fountain" },
          ],
      extras: { fountain: "You toss a coin in the fountain.", bench: "Nice spot to sit for a second." },
    };
  }
  return null;
}
