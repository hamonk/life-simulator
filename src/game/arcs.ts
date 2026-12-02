import type { GameState, StoryEvent } from "./types";
import { CAST, npcName } from "./cast";
import { rel } from "./state";
import { C, F, N, S, scene } from "./dsl";

const on = (d: number) => (s: GameState) => s.day === d;
const fl = (s: GameState, k: string) => s.flags[k];
const dance = (s: GameState) => (s.year === "junior" || s.year === "senior" ? "Prom" : "Homecoming Dance");
const worst = (s: GameState) => [...CAST].sort((a, b) => rel(s, a.id).friend - rel(s, b.id).friend)[0].id;

/** Storylines for every year after your first semester, so each year plays out differently. */
export const ARC_EVENTS: StoryEvent[] = [
  // ================= Sophomore: The Hallway Report =================
  { id: "so_d1", arc: "sophomore", at: "morning", when: on(1), scene: () => scene("so_d1", {
    start: N("narrator", "Sophomore year, day one. Every phone in the lobby buzzes at the same time.", undefined, "b"),
    b: N("jasmine", "It's BACK. The Hallway Report. Last night it posted that Tyler failed his driver's test THREE times. I didn't even know that! Me! I know everything!", [
      C("Let's find out who runs it.", [F("jasmine", 6, 0, { set: { report_back: true } })], "a"),
      C("Honestly, it's kind of funny.", [F("jasmine", 2, 0, { drama: 2, set: { report_back: true } })], "c"),
    ]),
    a: N("jasmine", "Yes! Partners in crime-solving. Start with Ethan. He's a nerd, he'll have data."),
    c: N("jasmine", "Funny until it's about you, babe. Mark my words."),
  }, "school") },
  { id: "so_d2_lunch", arc: "sophomore", at: "lunch", when: on(2), scene: (s, ctx) => scene("so_d2", {
    start: N("zoe", ctx.table === "athletes" ? "*slams a flyer on the table* Varsity tryouts. Day 6, in gym. You're coming." : "*walks over with a flyer* Varsity tryouts, Day 6. I've seen you in gym. You're coming.", [
      C("I'm in.", [F("zoe", 5, 0, { set: { tryouts_on: true } })], "a"),
      C("I'm not really a sports person.", [F("zoe", -1)], "b"),
    ]),
    a: N("marcus", "*leaning over* Train with us after school. We'll make you a beast. A small beast. A beast-ling."),
    b: N("zoe", "Everyone's a sports person when the bus leaves for away games. Think about it."),
  }, undefined, "Lunch") },
  { id: "so_d3_post", arc: "sophomore", at: "morning", when: on(3), scene: (s) => {
    const victim = s.dating ? npcName(s.dating) : "Ava";
    return scene("so_d3", {
      start: N("narrator", `New Hallway Report post: a photo of ${victim} crying in the stairwell. Caption: "Trouble in paradise?" It has 400 likes.`, [
        C("Report the post. Everyone, report it.", [S({ kindness: 3, popularity: 1 })], "a"),
        C(`Find ${victim} right now.`, [...(s.dating ? [F(s.dating, 5, 4)] : [F("ava", 6)]), S({ kindness: 2 })], "b"),
        C("Post a comment roasting the account.", [S({ popularity: 3, drama: 4 })], "c"),
      ]),
      a: N("narrator", "By lunch the post is down. A new one goes up an hour later. Whoever this is, they're not stopping."),
      b: N(s.dating ?? "ava", "*wipes eyes* I didn't even know anyone was there. Who DOES this?"),
      c: N("narrator", "Your comment gets 200 likes. The account replies: \"Careful. You're next.\""),
    }, "school");
  } },
  { id: "so_d4_party", arc: "sophomore", at: "morning", when: on(4), scene: (s) => scene("so_d4", {
    start: N("tyler", "Bonfire at the lake Friday. My parents are out of town. You're coming, right?", [
      C("Wouldn't miss it.", [F("tyler", 3, 0, { set: { invited_party: true, party_host: "tyler" } })], "a"),
      C("Can I bring someone?", [F("tyler", 2, 0, { set: { invited_party: true, party_host: "tyler", party_plus_one: true } })], "a"),
    ]),
    a: N("tyler", "Bring a jacket. And marshmallows. Mostly marshmallows."),
  }, "school") },
  { id: "so_d5_spirit", arc: "sophomore", at: "morning", when: on(5), scene: () => scene("so_d5", {
    start: N("narrator", "Spirit Week: Twin Day. Everyone is dressed as a matching pair. You forgot.", [
      C("Grab Marcus and swap shirts in the bathroom.", [F("marcus", 6, 0, { popularity: 2 })], "a"),
      C("Twin with Ava. She brought two of everything, just in case.", [F("ava", 7)], "b"),
      C("Commit. Say you're twins with the vending machine.", [S({ popularity: 3, drama: 1 })], "c"),
    ]),
    a: N("marcus", "We look NOTHING alike and that's the joke. Legends."),
    b: N("ava", "I hoped someone would ask! I've been holding this second hoodie since 7am!"),
    c: N("narrator", "Somehow this wins Best Costume. The vending machine has no comment."),
  }, "school") },
  { id: "so_d6_tryout", arc: "sophomore", at: "class", subject: "Gym", when: (s) => s.day >= 6 && !!fl(s, "tryouts_on") && !fl(s, "made_varsity"), scene: (s) => {
    const trained = s.used.some((k) => k === "club:zoe" || k === "club:marcus");
    return scene("so_tryout", {
      start: N("t_dunn", "Varsity tryouts! Suicides until I say stop. Then more suicides.", undefined, "b"),
      b: N("narrator", trained ? "Your legs are burning, but all that training is paying off. You're still running when half the gym has collapsed." : "Your lungs are on fire. You're not sure you can keep going.", [
        C("Keep running. Never stop.", [S({ set: { made_varsity: trained || !!fl(s, "tyler_tips") }, popularity: 2 })], trained || fl(s, "tyler_tips") ? "y" : "n"),
        C("Fake an injury.", [S({ popularity: -2 })], "n"),
      ]),
      y: N("t_dunn", "*blows whistle* YOU. You never stopped. You're on varsity, kid."),
      n: N("t_dunn", "Not this year. Come back stronger."),
    });
  } },
  { id: "so_d7_jake", arc: "sophomore", at: "passing", phase: "p3", when: on(7), scene: () => scene("so_d7", {
    start: N("narrator", "Shouting in the parking lot. Jake's dad is yelling at him in front of the whole school. Jake is just standing there.", [
      C("Walk over and stand next to Jake.", [F("jake", 15, 0, { kindness: 4, set: { stood_with_jake: true } }), S({ log: "You stood next to Jake when his dad showed up." })], "a"),
      C("Get Coach Dunn.", [F("jake", 6, 0, { kindness: 2 })], "b"),
      C("Film it.", [F("jake", -20, 0, { kindness: -5, drama: 5 })], "c"),
    ]),
    a: N("jake", "*after his dad drives off, very quietly* ...Why'd you do that? ...Thanks."),
    b: N("t_dunn", "Mr. Miller. A word. NOW. *Jake looks at you like he can't believe someone helped.*"),
    c: N("narrator", "Your video gets shared. Jake finds out who filmed it. Of course he does."),
  }) },
  { id: "so_d8_name", arc: "sophomore", at: "morning", when: (s) => s.day === 8 && s.quests.report === "active", scene: (s) => {
    const clues = ["clue_times", "clue_phone", "clue_angle"].filter((k) => fl(s, k)).length;
    return scene("so_d8", {
      start: N("jasmine", `Okay, detective. ${clues} clue${clues === 1 ? "" : "s"}. Who's the Hallway Report?`, [
        C("Liam.", [S({ set: { report_named: "liam" } })], clues >= 2 ? "right" : "guess"),
        C("Sophia.", [F("sophia", -10, 0, { drama: 4, set: { report_named: "sophia" } })], "wrong"),
        C("Maddie.", [F("maddie", -10, 0, { drama: 4, set: { report_named: "maddie" } })], "wrong"),
      ]),
      right: N("liam", "*in the auditorium, holding a second phone* ...You figured it out. I just wanted people to look at ME for once. Is that so bad?", [
        C("Delete it. Today. And I won't tell.", [F("liam", 8, 0, { kindness: 4 }), S({ log: "You caught Liam running the Hallway Report and made him shut it down." })], "r1"),
        C("Expose him to the whole school.", [F("liam", -25, 0, { popularity: 6, drama: 6 }), S({ log: "You exposed Liam as the Hallway Report." })], "r2"),
      ]),
      guess: N("narrator", "You say it with more confidence than you have. Liam goes pale. Lucky guess, but it's right.", undefined, "right"),
      r1: N("liam", "*deletes the account* Okay. It's gone. ...Thank you for not ending me."),
      r2: N("narrator", "Your post goes viral. Liam doesn't come to school for three days."),
      wrong: N("narrator", "You were wrong. Very publicly wrong. The Hallway Report posts one word: \"Close.\""),
    }, "school");
  } },
  // ================= Junior: Battle of the Bands & the Cold War =================
  { id: "ju_d1", arc: "junior", at: "morning", when: on(1), scene: () => scene("ju_d1", {
    start: N("narrator", "Junior year. Before you even reach your locker, you hear it: Maddie and Jasmine screaming at each other in the lobby.", undefined, "b"),
    b: N("maddie", "*to the whole lobby* She posted my private texts! Twenty YEARS, Jasmine!", [
      C("Step between them.", [F("maddie", 2), F("jasmine", 2), S({ kindness: 2, set: { cold_war: true } })], "a"),
      C("Pick Maddie's side.", [F("maddie", 8), F("jasmine", -10, 0, { drama: 4, set: { cold_war: true } })], "c"),
      C("Pick Jasmine's side.", [F("jasmine", 8), F("maddie", -10, 0, { drama: 4, set: { cold_war: true } })], "c"),
    ]),
    a: N("narrator", "They both storm off in opposite directions. The school is officially at war. Someone needs to fix this."),
    c: N("narrator", "You've picked a side. By lunch, so has everyone else."),
  }, "school") },
  { id: "ju_d2_riley", arc: "junior", at: "passing", phase: "p2", when: on(2), scene: () => scene("ju_d2", {
    start: N("riley", "Battle of the Bands is Day 9. I want to enter. I've never played for anyone. ...Will you help me pull it off?", [
      C("Absolutely. Let's do it.", [F("riley", 8, 2, { set: { band_on: true } })], "a"),
      C("Only if you dedicate a song to me.", [F("riley", 5, 5, { set: { band_on: true } })], "a"),
      C("I'm swamped this year. Sorry.", [F("riley", -4)], "b"),
    ]),
    a: N("riley", "Okay. We need a drummer, a flyer, and somewhere to practice. Marcus can drum. Chloe draws. Mr. Okafor has the art room."),
    b: N("riley", "Yeah. Figured."),
  }) },
  { id: "ju_d3_room", arc: "junior", at: "class", subject: "Art", when: (s) => !!fl(s, "band_on") && !fl(s, "band_room"), scene: () => scene("ju_room", {
    start: N("t_okafor", "Free studio day. Paint what you feel. Yes, that is an assignment.", [
      C("Ask Mr. Okafor if Riley's band can rehearse here.", [S({ set: { band_room: true } }), F("riley", 3)], "a"),
      C("Just paint.", [S({ grades: 1 })], "b"),
    ]),
    a: N("t_okafor", "A band? In my studio? ...Art is art. After school. Clean up the paint."),
    b: N("narrator", "You paint something abstract. Mr. Okafor calls it \"brave.\""),
  }) },
  { id: "ju_d4_party", arc: "junior", at: "morning", when: on(4), scene: () => scene("ju_d4", {
    start: N("marcus", "Since Maddie and Jasmine are at war, NOBODY is throwing a party. So I am. Friday. My garage. Be there.", [
      C("I'll bring speakers.", [F("marcus", 4, 0, { set: { invited_party: true, party_host: "marcus" } })], "a"),
      C("Is your garage even big enough?", [F("marcus", 2, 0, { set: { invited_party: true, party_host: "marcus" } })], "a"),
    ]),
    a: N("marcus", "It's going to be LEGENDARY. Or a fire hazard. Possibly both."),
  }, "school") },
  { id: "ju_d5_tyler", arc: "junior", at: "lunch", when: on(5), scene: () => scene("ju_d5", {
    start: N("tyler", "*sits next to you, not eating* I think I want to quit football. My dad would lose his mind.", [
      C("Do what makes you happy. I've got your back.", [F("tyler", 10, 3, { kindness: 2, set: { tyler_quit: true } })], "a"),
      C("Finish the season, then decide.", [F("tyler", 5)], "b"),
      C("You'd be throwing away a scholarship.", [F("tyler", -3)], "c"),
    ]),
    a: N("tyler", "*exhales* Okay. Okay. You're the first person who didn't say 'think about your future.'"),
    b: N("tyler", "Yeah. That's smart. Thanks."),
    c: N("tyler", "...You sound like my dad."),
  }, undefined, "Lunch") },
  { id: "ju_d7_truce", arc: "junior", at: "lunch", when: (s) => s.day >= 7 && s.quests.truce === "active" && !!fl(s, "truce_maddie") && !!fl(s, "truce_jasmine"), scene: (s) => scene("ju_truce", {
    start: N("narrator", "You get Maddie and Jasmine to the same table. Neither will look at the other.", [
      C("\"Jasmine's phone was stolen. She didn't post it.\"", [S({ set: { truce_done: rel(s, "maddie").friend >= 8 && rel(s, "jasmine").friend >= 8 } })], rel(s, "maddie").friend >= 8 && rel(s, "jasmine").friend >= 8 ? "y" : "n"),
      C("Give up. Some fights can't be fixed.", [S({ drama: 2 })], "n2"),
    ]),
    y: N("maddie", "*long silence* ...Is that true? *Jasmine nods, crying.* ...Okay. Come here. *They hug. The whole cafeteria claps.*"),
    n: N("maddie", "And why should I believe YOU? You've barely talked to me all week. *She leaves.*"),
    n2: N("narrator", "They sit in silence until the bell. The war goes on."),
  }, undefined, "Lunch") },
  { id: "ju_d8_promposal", arc: "junior", at: "morning", when: on(8), scene: (s) => scene("ju_d8", {
    start: N("liam", s.flags.dance_date ? "I heard you've got a Prom date! Tell me you're doing a promposal. A real one. With a sign." : "Prom is in TWO DAYS and you haven't asked anyone? I'll build you a promposal sign. Just pick someone.", [
      C("Help me make it huge.", [F("liam", 5, 0, { popularity: 2 })], "a"),
      C("I'll keep it simple.", [F("liam", -1)], "b"),
    ]),
    a: N("liam", "Glitter. Fog machine. Possibly a small orchestra. Leave it to me."),
    b: N("liam", "Simple. Boring. Probably romantic. Ugh, fine."),
  }, "school") },
  // ================= Senior: Prank, regrets, goodbyes =================
  { id: "se_d1", arc: "senior", at: "morning", when: on(1), scene: (s) => scene("se_d1", {
    start: N("marcus", "SENIORS! Last year! Every senior class leaves a prank behind. Ours has to be the best one in history. You're in charge of the crew.", [
      C("I'm in. Let's make history.", [F("marcus", 6, 0, { set: { prank_on: true, prank_ok: true, regrets_on: true, regret_target: worst(s) } })], "a"),
      C("I'll think about it.", [S({ set: { prank_on: true, regrets_on: true, regret_target: worst(s) } })], "a"),
    ]),
    a: N("narrator", `Your senior year has started. Somewhere in the hallway, ${npcName(worst(s))} walks past without looking at you. There's a lot left unsaid.`),
  }, "school") },
  { id: "se_d2_letters", arc: "senior", at: "lunch", when: on(2), scene: () => scene("se_d2", {
    start: N("sophia", "*staring at her phone* I didn't get into my dream school. Ten-year plan. Gone in one email.", [
      C("The plan was always going to change. You'll be amazing anywhere.", [F("sophia", 10, 2, { kindness: 3 })], "a"),
      C("Want to skip next period and get milkshakes?", [F("sophia", 8, 4, { drama: 1 })], "b"),
      C("At least you applied?", [F("sophia", -2)], "c"),
    ]),
    a: N("sophia", "*laughs through tears* You're the only person who didn't say 'there's always next year.'"),
    b: N("sophia", "Sophia Nguyen. Skipping class. ...Yes. Absolutely yes."),
    c: N("sophia", "Thanks. That's... something."),
  }, undefined, "Lunch") },
  { id: "se_d4_party", arc: "senior", at: "morning", when: on(4), scene: () => scene("se_d4", {
    start: N("maddie", "Last big party of my high school life. Friday. Everyone's invited. Even people I hate. It's called growth.", [
      C("Growth looks good on you.", [F("maddie", 5, 0, { set: { invited_party: true, party_host: "maddie" } })], "a"),
      C("I'll be there.", [S({ set: { invited_party: true, party_host: "maddie" } })], "a"),
    ]),
    a: N("maddie", "Wear something you'll want in photos forever."),
  }, "school") },
  { id: "se_d5_sunrise", arc: "senior", at: "morning", when: on(5), scene: () => scene("se_d5", {
    start: N("narrator", "Senior Sunrise. The whole class sits on the football field at 6am with blankets and donuts, watching the sky turn orange.", [
      C("Sit with your oldest friends.", [...CAST.filter((c) => c.clique === "brains" || c.clique === "loner").map((c) => F(c.id, 3))], "a"),
      C("Sit with the person you like.", [S({ drama: 1 })], "b"),
      C("Sit alone and take it in.", [S({ kindness: 1 })], "c"),
    ]),
    a: N("ethan", "Statistically, we will never all be in one place again. ...That's sad. Pass the donuts."),
    b: N("narrator", "Your shoulders touch. Neither of you moves away."),
    c: N("narrator", "You realize you're going to miss this place. Even the hallways."),
  }, "school") },
  { id: "se_d8_prank", arc: "senior", at: "morning", when: (s) => s.day === 8 && s.quests.prank === "active", scene: (s) => {
    const crew = s.used.filter((k) => k.startsWith("crew:")).length;
    return scene("se_d8", {
      start: N("narrator", crew >= 3 ? "6:45am. The crew is in position. Ethan has the bell system. Liam has the costumes. The lobby is full of 2,000 rubber ducks." : `6:45am. Only ${crew} of your crew showed up. It's going to be tight.`, [
        C("Execute the plan.", [S({ set: { prank_done: crew >= 3 }, drama: 3 })], crew >= 3 ? "y" : "n"),
        C("Call it off.", [S({ kindness: 1 })], "off"),
      ]),
      y: N("narrator", "The first bell plays the Mario theme. The doors open. Ducks everywhere. Even the principal laughs. You are LEGENDS."),
      n: N("narrator", "Halfway through, Coach Dunn catches you with a bag of ducks. \"Nice try. Detention.\""),
      off: N("marcus", "Off? OFF? ...Fine. Probably smart. Still sad."),
    }, "school");
  } },
  { id: "se_d9_super", arc: "senior", at: "class", subject: "History", when: (s) => s.day >= 9, scene: (s) => scene("se_super", {
    start: N("t_patel", "Yearbook superlative ballots! Vote now. And yes, 'Most Likely to Be Late' is a real category.", [
      C(`Vote ${s.dating ? npcName(s.dating) : "Ava"} for Best Smile.`, [F(s.dating ?? "ava", 4, 2)], "a"),
      C("Vote yourself for everything.", [S({ popularity: 1, drama: 1 })], "b"),
      C("Write in Mrs. Patel for Best Teacher.", [S({ grades: 1, kindness: 1 })], "c"),
    ]),
    a: N("narrator", "You fold your ballot. Somewhere across the room, someone is voting for you too."),
    b: N("t_patel", "I saw that. Bold. I respect it."),
    c: N("t_patel", "*pretends not to be touched, very badly*"),
  }) },
];

export const arcDance = dance;
