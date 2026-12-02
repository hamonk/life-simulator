import type { DNode, Effect, GameState, Text } from "./types";
import { CAST, npcName } from "./cast";
import { apply, fmt, isUsed, rel } from "./state";
import { arcOf } from "./arc";
import { C, F, N } from "./dsl";

export interface QuestStep {
  text: Text;
  done: (s: GameState) => boolean;
}

export interface Quest {
  id: string;
  title: string;
  arc: "intro" | "any" | "sophomore" | "junior" | "senior";
  blurb: Text;
  starts: (s: GameState) => boolean;
  steps: QuestStep[];
  failed?: (s: GameState) => boolean;
  reward: Effect[];
}

/** Conversation option that only shows up while a quest needs it. */
export interface QuestTalk {
  quest: string;
  npc: string;
  label: string;
  when?: (s: GameState) => boolean;
  nodes: (key: string) => Record<string, DNode>;
}

const f = (k: string) => (s: GameState) => !!s.flags[k];
const count = (s: GameState, prefix: string) => s.used.filter((k) => k.startsWith(prefix)).length;
const tablesTried = (s: GameState) => ["popular", "athletes", "brains", "creatives", "corner"].filter((t) => isUsed(s, `table:${t}`)).length;
/** The election result is announced on the morning of Day 7. */
const afterElection = (s: GameState) => s.day > 7 || (s.day === 7 && s.phase > 0);
const metPeople = (s: GameState) => CAST.filter((c) => s.used.some((k) => k.startsWith(`met:${c.id}:`))).length;

export const QUESTS: Quest[] = [
  { id: "people", arc: "intro", title: "Find your people", blurb: "New semester, new you. Figure out where you fit.", starts: () => true,
    steps: [
      { text: (s) => `Talk to 5 different people (${Math.min(5, metPeople(s))}/5)`, done: (s) => metPeople(s) >= 5 },
      { text: (s) => `Try 2 different lunch tables (${Math.min(2, tablesTried(s))}/2)`, done: (s) => tablesTried(s) >= 2 },
      { text: "Make a real friend (Friend status with anyone)", done: (s) => CAST.some((c) => rel(s, c.id).friend >= 25) },
    ], reward: [{ popularity: 4, log: "Quest complete: you found your people." }] },
  { id: "election", arc: "intro", title: "Class president", blurb: "Sophia's running. Back her campaign, or run against her.", starts: f("supports_sophia"),
    steps: [
      { text: "Get 3 people to promise their vote", done: (s) => count(s, "vote:") >= 3 },
      { text: "Win the election (Day 7)", done: afterElection },
    ], failed: (s) => afterElection(s) && count(s, "vote:") < 3, reward: [{ npc: "sophia", friend: 8, log: "Quest complete: Sophia won, and she knows you helped." }] },
  { id: "campaign", arc: "intro", title: "Run for president", blurb: "You're running against Sophia. You need votes.", starts: f("ran_for_president"),
    steps: [
      { text: (s) => `Win over voters in conversation (${Math.min(4, count(s, "vote:"))}/4)`, done: (s) => count(s, "vote:") >= 4 },
      { text: "Win the election (Day 7)", done: (s) => !!s.flags.president },
    ], failed: (s) => afterElection(s) && !s.flags.president, reward: [{ popularity: 6, log: "Quest complete: you're class president." }] },
  { id: "ava", arc: "intro", title: "The new girl", blurb: "Ava doesn't know anyone. You could change that.", starts: f("helped_ava"),
    steps: [
      { text: "Sit with Ava at lunch", done: (s) => isUsed(s, "table:corner") || !!s.flags.ava_lunch_with },
      { text: "Become Ava's friend", done: (s) => rel(s, "ava").friend >= 25 },
      { text: "Have Ava's back when it matters (Day 9)", done: (s) => !!s.flags.reported_bullying || !!s.flags.hunting_bully },
    ], reward: [{ npc: "ava", friend: 8, kindness: 4, log: "Quest complete: Ava has a best friend here now. It's you." }] },
  { id: "dance", arc: "any", title: "A date for the dance", blurb: (s) => `The big dance is Day 10. Don't go alone.`, starts: (s) => s.day % 10 >= 6 || s.day % 10 === 0,
    steps: [
      { text: "Get close to someone (Crush, Friend or Dating)", done: (s) => !!s.dating || CAST.some((c) => rel(s, c.id).romance >= 25 || rel(s, c.id).friend >= 30) },
      { text: "Ask them to the dance (talk to them)", done: f("dance_date") },
    ], failed: (s) => s.day % 10 === 0 && s.phase >= 5 && !s.flags.dance_date, reward: [{ popularity: 3, log: "Quest complete: you've got a date to the dance." }] },
  // Sophomore
  { id: "report", arc: "sophomore", title: "Unmask the Hallway Report", blurb: "Someone is posting everyone's secrets. Find three clues, then name them.", starts: f("report_back"),
    steps: [
      { text: "Ask Ethan about when the posts go up", done: f("clue_times") },
      { text: "Ask Marcus what he saw in the locker room", done: f("clue_phone") },
      { text: "Ask Chloe about the photos", done: f("clue_angle") },
      { text: "Name the culprit (Day 8)", done: (s) => s.flags.report_named === "liam" },
    ], failed: (s) => (!!s.flags.report_named && s.flags.report_named !== "liam") || (s.day > 8 && !s.flags.report_named), reward: [{ popularity: 5, drama: 3, log: "Quest complete: you unmasked the Hallway Report." }] },
  { id: "tryouts", arc: "sophomore", title: "Make varsity", blurb: "Varsity tryouts are Day 6 in gym. Zoe and Marcus will train you.", starts: f("tryouts_on"),
    steps: [
      { text: "Train with Zoe or Marcus after school (club)", done: (s) => isUsed(s, "club:zoe") || isUsed(s, "club:marcus") },
      { text: "Get a pep talk from Coach Dunn's favorite (Tyler)", done: f("tyler_tips") },
      { text: "Crush tryouts in Gym (Day 6+)", done: f("made_varsity") },
    ], reward: [{ popularity: 6, log: "Quest complete: you made varsity." }] },
  // Junior
  { id: "band", arc: "junior", title: "Riley's big night", blurb: "Battle of the Bands is Day 9. Riley needs a drummer, a flyer, and a stage.", starts: f("band_on"),
    steps: [
      { text: "Convince Marcus to play drums", done: f("band_drummer") },
      { text: "Get Chloe to design the flyer", done: f("band_flyer") },
      { text: "Get Mr. Okafor to let you rehearse in the art studio (Art class)", done: f("band_room") },
      { text: "Play the show (after school, Day 9)", done: f("band_played") },
    ], reward: [{ npc: "riley", friend: 10, popularity: 5, log: "Quest complete: Riley's band brought the house down." }] },
  { id: "truce", arc: "junior", title: "Cold war", blurb: "Maddie and Jasmine are at war, and the school is picking sides. Broker a truce.", starts: f("cold_war"),
    steps: [
      { text: "Hear Maddie's side", done: f("truce_maddie") },
      { text: "Hear Jasmine's side", done: f("truce_jasmine") },
      { text: "Stay on good terms with both (Friendly)", done: (s) => rel(s, "maddie").friend >= 8 && rel(s, "jasmine").friend >= 8 },
      { text: "Sit them down at lunch (Day 7)", done: f("truce_done") },
    ], reward: [{ popularity: 5, kindness: 3, log: "Quest complete: Maddie and Jasmine made up, thanks to you." }] },
  // Senior
  { id: "prank", arc: "senior", title: "Legendary senior prank", blurb: "Marcus says every senior class leaves a mark. Build a crew of three.", starts: f("prank_on"),
    steps: [
      { text: (s) => `Recruit a crew: Zoe, Ethan, Liam or Jasmine (${Math.min(3, count(s, "crew:"))}/3)`, done: (s) => count(s, "crew:") >= 3 },
      { text: "Pull it off (Day 8 morning)", done: f("prank_done") },
    ], reward: [{ popularity: 8, drama: 4, log: "Quest complete: your prank will be talked about for years." }] },
  { id: "regrets", arc: "senior", title: "No regrets", blurb: "Last year. Fix one bridge before it's gone forever.", starts: f("regrets_on"),
    steps: [
      { text: (s) => `Have the hard conversation with ${npcName(String(s.flags.regret_target ?? "jake"))}`, done: f("regret_talked") },
      { text: (s) => `Get back on good terms with ${npcName(String(s.flags.regret_target ?? "jake"))}`, done: (s) => rel(s, String(s.flags.regret_target ?? "jake")).friend >= 5 },
    ], reward: [{ kindness: 6, log: "Quest complete: no regrets." }] },
];

const voteTalk = (q: string, who: string): QuestTalk => ({
  quest: q, npc: who, label: q === "election" ? "Will you vote for Sophia?" : "Will you vote for me?", when: (s) => s.day < 7 && !isUsed(s, `vote:${who}`) && who !== "sophia",
  nodes: (k) => {
    const yes = (s: GameState) => rel(s, who).friend >= 8;
    return {
      [k]: N(who, (s) => (yes(s) ? "Yeah, okay. You've got my vote." : "Hmm. Convince me."), [
        C("Thanks, I owe you.", [{ used: `vote:${who}` }, F(who, 2)], "@hub", yes),
        C("Promise better lunches.", [{ used: `vote:${who}` }, F(who, 3, 0, { popularity: 1 })], `${k}_ok`, (s) => !yes(s) && s.stats.popularity >= 25),
        C("Please? I need this.", [F(who, -1)], `${k}_no`, (s) => !yes(s)),
      ]),
      [`${k}_ok`]: N(who, "Better lunches? ...Fine. You're on."),
      [`${k}_no`]: N(who, "Get to know me first. Then we'll talk.", undefined, "@hub"),
    };
  },
});

const clue = (q: string, who: string, flag: string, label: string, lines: [string, string]): QuestTalk => ({
  quest: q, npc: who, label, when: (s) => !s.flags[flag],
  nodes: (k) => ({
    [k]: N(who, lines[0], [C("Go on...", [F(who, 2, 0, { set: { [flag]: true } })], `${k}_b`, (s) => rel(s, who).friend >= 0), C("Never mind.", undefined, "@hub")]),
    [`${k}_b`]: N(who, lines[1], undefined, "@hub"),
  }),
});

const crew = (who: string, pitch: string): QuestTalk => ({
  quest: "prank", npc: who, label: "Want in on the senior prank?", when: (s) => !isUsed(s, `crew:${who}`) && !s.flags.prank_done,
  nodes: (k) => ({
    [k]: N(who, pitch, [
      C("You're in.", [{ used: `crew:${who}` }, F(who, 4)], "@hub", (s) => rel(s, who).friend >= 5),
      C("Come on, it'll be legendary.", [F(who, -1)], `${k}_no`, (s) => rel(s, who).friend < 5),
    ]),
    [`${k}_no`]: N(who, "I don't trust you enough to get expelled with you. Yet.", undefined, "@hub"),
  }),
});

export const QUEST_TALKS: QuestTalk[] = [
  ...["maddie", "tyler", "jasmine", "ethan", "chloe", "marcus", "riley", "jake", "ava", "liam", "zoe"].flatMap((w) => [voteTalk("election", w), voteTalk("campaign", w)]),
  clue("report", "ethan", "clue_times", "About the Hallway Report...", ["I already logged every post. Want the pattern?", "Every post goes up between 7:02 and 7:10 AM. On the library Wi-Fi. Who's in the building that early?"]),
  clue("report", "marcus", "clue_phone", "Seen anything weird lately?", ["Weird? Bro, I see weird every day. But okay, one thing...", "Liam had TWO phones in the locker room. When I asked, he said one was a 'prop.' A prop for WHAT?"]),
  clue("report", "chloe", "clue_angle", "Can you look at these photos?", ["*studies the posts* These are all shot from above. The same angle every time...", "That's the stage balcony in the auditorium. Only drama club has the key."]),
  { quest: "tryouts", npc: "tyler", label: "Any tips for tryouts?", when: (s) => !s.flags.tyler_tips, nodes: (k) => ({ [k]: N("tyler", "Coach Dunn only cares about one thing: you never stop running. Even when you're losing. ESPECIALLY then.", undefined, "@hub", [F("tyler", 3, 0, { set: { tyler_tips: true } })]) }) },
  { quest: "band", npc: "marcus", label: "Riley's band needs a drummer.", when: (s) => !s.flags.band_drummer, nodes: (k) => ({
    [k]: N("marcus", "Me? On drums? I've been waiting my whole life for someone to ask.", [C("So that's a yes?", [F("marcus", 4, 0, { set: { band_drummer: true } })], `${k}_y`)]),
    [`${k}_y`]: N("marcus", "That's a HELL yes. Tell Riley I want a solo.", undefined, "@hub"),
  }) },
  { quest: "band", npc: "chloe", label: "Could you design a flyer for Riley's band?", when: (s) => !s.flags.band_flyer, nodes: (k) => ({
    [k]: N("chloe", "*already sketching* For Riley? ...Fine. But I'm doing it my way.", undefined, "@hub", [F("chloe", 3, 0, { set: { band_flyer: true } })]),
  }) },
  { quest: "truce", npc: "maddie", label: "What happened with Jasmine?", when: (s) => !s.flags.truce_maddie, nodes: (k) => ({
    [k]: N("maddie", "She posted a screenshot of my texts. My PRIVATE texts. About my mom. Twenty years of friendship and she does that.", [
      C("That was really wrong of her.", [F("maddie", 5, 0, { set: { truce_maddie: true } })], "@hub"),
      C("Would you forgive her if she meant it?", [F("maddie", 2, 0, { set: { truce_maddie: true } })], `${k}_f`),
    ]),
    [`${k}_f`]: N("maddie", "...If she MEANT it. Big if.", undefined, "@hub"),
  }) },
  { quest: "truce", npc: "jasmine", label: "What happened with Maddie?", when: (s) => !s.flags.truce_jasmine, nodes: (k) => ({
    [k]: N("jasmine", "I didn't post it! My phone was stolen at the party. Nobody believes me, because I'm 'the gossip.'", [
      C("I believe you.", [F("jasmine", 6, 0, { set: { truce_jasmine: true } })], "@hub"),
      C("You kind of earned that reputation.", [F("jasmine", -2, 0, { set: { truce_jasmine: true } })], `${k}_r`),
    ]),
    [`${k}_r`]: N("jasmine", "*eyes wet* Yeah. I know. That's what sucks.", undefined, "@hub"),
  }) },
  crew("zoe", "A prank? I'm in if it's physical. Or legendary. Preferably both."),
  crew("ethan", "I can hack the bell schedule to play the Mario theme. Hypothetically."),
  crew("liam", "Costumes. Choreography. A full musical number in the lobby. I've dreamed of this."),
  crew("jasmine", "Lookout? Please. I know every teacher's schedule down to the bathroom breaks."),
  ...CAST.map((c): QuestTalk => ({ quest: "regrets", npc: c.id, label: "Can we talk about what happened between us?", when: (s) => s.flags.regret_target === c.id && !s.flags.regret_talked, nodes: (k) => ({
    [k]: N(c.id, "*crosses arms* ...Fine. Talk.", [
      C("I was wrong. I'm sorry.", [F(c.id, 12, 0, { kindness: 3, set: { regret_talked: true } })], `${k}_a`),
      C("We both said things. Can we start over?", [F(c.id, 8, 0, { set: { regret_talked: true } })], `${k}_a`),
    ]),
    [`${k}_a`]: N(c.id, "*long pause* ...Okay. Thanks for actually saying it. It's a start.", undefined, "@hub"),
  }) })),
];

export const questOn = (s: GameState, id: string) => s.quests[id] === "active";

export function questTalks(s: GameState, npc: string): (QuestTalk & { key: string })[] {
  return QUEST_TALKS.map((q, i) => ({ ...q, key: `q${i}` })).filter((q) => q.npc === npc && questOn(s, q.quest) && (!q.when || q.when(s)));
}

/** Starts, completes or fails quests based on the current state; returns toast lines. */
export function updateQuests(s: GameState): string[] {
  const notes: string[] = [];
  const arc = arcOf(s);
  for (const q of QUESTS) {
    const st = s.quests[q.id];
    if (!st && (q.arc === arc || q.arc === "any") && q.starts(s)) {
      s.quests[q.id] = "active";
      notes.push(`New quest: ${q.title}`);
    }
    if (s.quests[q.id] !== "active") continue;
    if (q.steps.every((x) => x.done(s))) {
      s.quests[q.id] = "done";
      notes.push(`Quest complete: ${q.title}!`, ...apply(s, q.reward));
    } else if (q.failed?.(s)) {
      s.quests[q.id] = "failed";
      notes.push(`Quest failed: ${q.title}`);
    }
  }
  return notes;
}

export function activeQuests(s: GameState) {
  return QUESTS.filter((q) => s.quests[q.id] === "active").map((q) => ({ q, next: q.steps.find((x) => !x.done(s)) }));
}

export const stepText = (s: GameState, t: Text) => fmt(t, s);
/** Quests that belong to one semester are cleared so the next year's versions can start fresh. */
export function resetSemesterQuests(s: GameState) {
  for (const q of QUESTS) {
    if (q.arc === "any") delete s.quests[q.id];
    else if (s.quests[q.id] === "active") s.quests[q.id] = "failed";
  }
}
