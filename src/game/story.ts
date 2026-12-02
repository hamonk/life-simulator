import type { DNode, EventCtx, GameState, StoryEvent, Trigger } from "./types";
import { npc, npcName } from "./cast";
import { flag, rel, topCrush } from "./state";
import { currentPeriod } from "./schedule";
import { C, F, N, S, scene } from "./dsl";
import { arcOf } from "./arc";
import { ARC_EVENTS } from "./arcs";

const yearIntro: Record<string, string> = {
  freshman: "First day of high school. The building is huge, and everyone looks older than you.",
  sophomore: "Sophomore year. You're not the new kid anymore, but you're not exactly anyone yet either.",
  junior: "Junior year: the year everyone says matters most. No pressure.",
  senior: "Senior year. One last shot to make it legendary.",
};

export const danceName = (s: GameState) => (s.year === "senior" || s.year === "junior" ? "Prom" : "Homecoming Dance");

const onDay = (d: number) => (s: GameState) => s.day === d;
const phaseIs = (key: string) => (s: GameState) => currentPeriod(s).key === key;

export const EVENTS: StoryEvent[] = [
  // ---------- Day 1 ----------
  {
    id: "m_d1", at: "morning", when: onDay(1),
    scene: (s) => scene("m_d1", {
      start: N("narrator", yearIntro[s.year], undefined, "j1"),
      j1: N("jasmine", "Oh my god, hi! You're {name}, right? I'm Jasmine. I know everyone. Okay, have you heard?", undefined, "j2"),
      j2: N("jasmine", "Tyler Brooks dumped Maddie Cole last night. By TEXT. She doesn't know that everyone knows yet.", [
        C("No way! Tell me everything.", [F("jasmine", 6, 0, { drama: 3, set: { heard_breakup: true } })], "j3"),
        C("That's kind of their business.", [F("jasmine", -2, 0, { kindness: 2 })], "j4"),
        C("Who even are they?", [F("jasmine", 2)], "j5"),
      ]),
      j3: N("jasmine", "Okay, so she cried in the parking lot and he just drove off. Keep it quiet. Or don't, I'm not your mom. Find your way to English, Room 101!"),
      j4: N("jasmine", "Ugh, a nice person. Fine. You'll learn. English is Room 101, by the way."),
      j5: N("jasmine", "Only the most famous couple in school! Stick with me, I'll teach you everything. Go find Room 101, English starts soon."),
    }, "school"),
  },
  {
    id: "c_d1_english", at: "class", subject: "English", when: onDay(1),
    scene: () => scene("c_d1", {
      start: N("t_lopez", "Good morning! Today we're starting with first impressions. Journal for ten minutes, please. Quietly.", undefined, "n1"),
      n1: N("narrator", "A folded note lands on your desk. It's from Maddie Cole: \"Is everyone saying Tyler dumped me by TEXT? Who's saying that?\"", [
        C("Write back: \"Jasmine's telling everyone.\"", [F("maddie", 8, 0, { drama: 5, set: { snitched_jasmine: true } }), F("jasmine", -15), S({ log: "You told Maddie that Jasmine was spreading the breakup story." })], "a"),
        C("Write back: \"Haven't heard anything.\"", [F("maddie", 1)], "b"),
        C("Write back: \"Are you okay?\"", [F("maddie", 5, 0, { kindness: 3 })], "c"),
        C("Write back: \"Everyone knows. Sorry.\"", [F("maddie", -6, 0, { drama: 3 })], "d"),
      ]),
      a: N("maddie", "*turns around and glares across the room at Jasmine* ...Thanks. I won't forget this."),
      b: N("narrator", "Maddie reads it, frowns, and crumples it up. She doesn't believe you, but she lets it go."),
      c: N("maddie", "*mouths* \"...thank you.\" For a second she looks like she might actually cry."),
      d: N("maddie", "*reads it, goes pale, and doesn't look at you for the rest of class*"),
    }),
  },
  {
    id: "pa_d1_lunch", at: "passing", phase: "lunch", when: onDay(1),
    scene: () => scene("pa_d1", {
      start: N("narrator", "On your way to lunch, Jake Miller slams the new girl's books out of her hands. Papers everywhere. People laugh.", undefined, "j"),
      j: N("jake", "Oops. Maybe watch where you're going, new girl.", [
        C("\"Back off, Jake.\" Help her pick them up.", [F("ava", 15, 0, { kindness: 5, drama: 2, set: { helped_ava: true, stood_up_to_jake: true } }), F("jake", -15), S({ log: "You stood up to Jake for Ava. Jake looked embarrassed in front of everyone." })], "a"),
        C("Laugh along with everyone.", [F("jake", 8, 0, { kindness: -6, popularity: 2, set: { laughed_at_ava: true } }), F("ava", -15), S({ log: "You laughed when Jake humiliated Ava." })], "b"),
        C("Quietly help her pick up her stuff.", [F("ava", 10, 0, { kindness: 3, set: { helped_ava: true } })], "c"),
        C("Keep walking.", [F("ava", -3)], "d"),
      ]),
      a: N("ava", "*whispers* Thank you. I'm Ava. I just moved here. ...That was really brave.", undefined, "a2"),
      a2: N("jake", "*mutters* You're gonna regret that."),
      b: N("ava", "*gathers her papers fast, eyes wet, and doesn't look at you*"),
      c: N("ava", "Thanks. I'm Ava. Most people just walk past."),
      d: N("narrator", "You keep walking. Behind you, someone finally helps her. It isn't you."),
    }),
  },
  {
    id: "l_d1_popular", at: "lunch", when: (s) => s.day === 1,
    scene: (s, ctx) => ctx.table !== "popular" ? scene("skip", { start: N("narrator", "") }) : scene("l_d1", {
      start: N("maddie", "Um, that's Jasmine's seat. ...Actually, she can stand. Sit. But there's a rule.", undefined, "r"),
      r: N("maddie", "If you sit here, you don't sit with the losers. Ever. Deal?", [
        C("Deal.", [F("maddie", 8, 0, { popularity: 6, kindness: -3, set: { popular_deal: true } }), S({ log: "You made a deal with Maddie: sit with the popular kids, ditch everyone else." })], "a"),
        C("I'll sit wherever I want.", [F("maddie", -6, 0, { popularity: 2, drama: 3 }), F("tyler", 6)], "b"),
        C("Who decides who's a loser?", [F("maddie", -3, 0, { kindness: 2 }), F("tyler", 3)], "c"),
      ]),
      a: N("maddie", "Perfect. You're going to fit in here just fine."),
      b: N("tyler", "*laughs* Finally, someone who doesn't let Maddie run their life. Sit next to me."),
      c: N("maddie", "Me. Obviously. *Tyler snorts into his drink.*"),
    }, undefined, "Lunch"),
  },
  // ---------- Day 2 ----------
  {
    id: "m_d2_jasmine", at: "morning", when: (s) => s.day === 2 && !!flag(s, "snitched_jasmine"),
    scene: () => scene("m_d2a", {
      start: N("narrator", "Your phone buzzes before first period. A text from Jasmine.", undefined, "t"),
      t: N("jasmine", "\"thx for throwing me under the bus with maddie. noted.\""),
    }, "school"),
  },
  {
    id: "m_d2_ava", at: "morning", when: (s) => s.day === 2 && !!flag(s, "helped_ava"),
    scene: () => scene("m_d2b", {
      start: N("ava", "Hi! Um. I made you something. It's a friendship bracelet. Is that too much? That's too much.", [
        C("I love it. Put it on me.", [F("ava", 8, 0, { kindness: 2 })], "a"),
        C("Ha, it's a little much. But thanks.", [F("ava", 2)], "b"),
        C("Uh... I'm good.", [F("ava", -8, 0, { kindness: -2 })], "c"),
      ]),
      a: N("ava", "*beams* Okay! Best friends! I mean. Friends! Normal friends. See you in class!"),
      b: N("ava", "Yeah, my mom said it was too much. Okay! See you later."),
      c: N("ava", "Oh. Right. Sorry. *shoves it back in her bag*"),
    }, "school"),
  },
  {
    id: "m_d2_marcus", at: "morning", when: onDay(2),
    scene: () => scene("m_d2c", {
      start: N("narrator", "The morning announcements crackle on. Instead of the principal, a very bad British accent fills the school.", undefined, "a"),
      a: N("marcus", "\"Good morning, peasants. Today's lunch is mystery meat. Again.\" *You can hear Coach Dunn yelling in the background.*"),
    }, "school"),
  },
  {
    id: "c_d2_chem", at: "class", subject: "Chemistry", when: onDay(2),
    scene: (s, ctx) => {
      const p = ctx.neighbor ?? "ethan";
      return scene("c_d2", {
        start: N("t_harris", "Lab partners: whoever you're sitting next to. Two drops of the catalyst. TWO. Not seven.", undefined, "n"),
        n: N("narrator", `Your lab partner ${npcName(p)} adds the catalyst. It's definitely more than two drops. Foam erupts out of the beaker and all over the desk.`, undefined, "h"),
        h: N("t_harris", "WHO is responsible for this?", [
          C("\"That was me. Sorry, Mr. Harris.\"", [F(p, 12, 2, { grades: -3, kindness: 4 }), S({ log: `You took the blame for ${npcName(p)} in chemistry.` })], "a"),
          C(`"It was ${npcName(p)}."`, [F(p, -12, 0, { grades: 1, drama: 3 }), S({ log: `You threw ${npcName(p)} under the bus in chemistry.` })], "b"),
          C("\"Honestly? Best experiment this year.\"", [F(p, 5, 0, { popularity: 3, grades: -2 })], "c"),
        ]),
        a: N(p, "*whispers* You didn't have to do that. I owe you. Big time."),
        b: N(p, "Wow. Thanks a lot, partner."),
        c: N("t_harris", "Detention-worthy comedy. *The whole class laughs anyway.*"),
      });
    },
  },
  {
    id: "pa_d2_p3", at: "passing", phase: "p3", when: onDay(2),
    scene: () => scene("pa_d2", {
      start: N("sophia", "{name}. I'm running for class president, and I need people with... range. Will you help my campaign?", [
        C("Count me in.", [F("sophia", 10, 0, { set: { supports_sophia: true } })], "a"),
        C("Actually, I'm thinking of running myself.", [F("sophia", -15, 0, { drama: 6, popularity: 2, set: { ran_for_president: true } }), S({ log: "You announced you're running for class president against Sophia." })], "b"),
        C("Politics isn't my thing.", [F("sophia", -2)], "c"),
      ]),
      a: N("sophia", "Excellent. I'll send you the poster schedule. It's color-coded."),
      b: N("sophia", "...Oh. Then may the best candidate win. *It's obvious she means herself.*"),
      c: N("sophia", "Fine. But you'll still vote, right? Right."),
    }),
  },
  {
    id: "l_d2_tyler", at: "lunch", when: (s) => s.day === 2 && rel(s, "tyler").friend >= 5,
    scene: () => scene("l_d2", {
      start: N("tyler", "Hey, mind if I sit with you? Everyone at my table is talking about Maddie. I need a break.", [
        C("Of course. Sit.", [F("tyler", 6, 3)], "a"),
        C("Only if you share your fries.", [F("tyler", 5, 4, { popularity: 2 })], "b"),
        C("Won't Maddie get mad?", [F("tyler", 1, 0, { drama: 2 })], "c"),
      ]),
      a: N("tyler", "Thanks. It's nice talking to someone who doesn't want something from me."),
      b: N("tyler", "*slides the whole tray over* Deal. You drive a hard bargain."),
      c: N("tyler", "Maddie's always mad. Today I just don't care."),
    }, undefined, "Lunch"),
  },
  // ---------- Day 3 ----------
  {
    id: "m_d3_rumor", at: "morning", when: (s) => s.day === 3 && (s.stats.drama >= 12 || rel(s, "maddie").friend <= -10 || rel(s, "jasmine").friend <= -10),
    scene: (s) => {
      const who = rel(s, "jasmine").friend <= rel(s, "maddie").friend ? "jasmine" : "maddie";
      return scene("m_d3a", {
        start: N("narrator", `Everyone is looking at their phones, then at you. Someone posted: "${s.player.name} is two-faced. Ask anyone." People say ${npcName(who)} started it.`, [
          C(`Confront ${npcName(who)} in front of everyone.`, [F(who, -10, 0, { drama: 6, popularity: 2, set: { confronted_rumor: who } })], "a"),
          C("Ignore it. Rumors die.", [S({ kindness: 2, popularity: -2 })], "b"),
          C("Post a savage clapback.", [F(who, -12, 0, { popularity: 4, drama: 8 })], "c"),
        ]),
        a: N(who, "Prove it was me. *Half the hallway is filming.*"),
        b: N("narrator", "You keep your head down. By lunch, people have moved on to something else. Mostly."),
        c: N("narrator", "Your post gets more likes than theirs. The war is officially on."),
      }, "school");
    },
  },
  {
    id: "m_d3_posters", at: "morning", when: onDay(3),
    scene: () => scene("m_d3b", {
      start: N("narrator", "Campaign posters cover the hallway: \"SOPHIA NGUYEN — RESULTS, NOT EXCUSES.\" Jake is drawing a mustache on one.", [
        C("Tell Jake to knock it off.", [F("sophia", 6, 0, { kindness: 2 }), F("jake", -5)], "a"),
        C("Draw glasses on it too.", [F("jake", 6, 0, { kindness: -2, popularity: 1 }), F("sophia", -8, 0, { drama: 2 })], "b"),
        C("Not my problem.", [])],
      ),
      a: N("jake", "Relax. It's just a poster. *He leaves anyway.*"),
      b: N("jake", "Ha! You're alright."),
    }, "school"),
  },
  {
    id: "l_d3_foodfight", at: "lunch", when: onDay(3),
    scene: () => scene("l_d3", {
      start: N("marcus", "*stands on a chair* LADIES AND GENTLEMEN... FOOD FIIIIIGHT!", undefined, "n"),
      n: N("narrator", "Mashed potatoes fly. A taco hits Maddie square in the hair. Chaos.", [
        C("Grab a pudding cup and join in!", [F("marcus", 8, 0, { popularity: 5, grades: -2, drama: 3, set: { food_fight: true } }), F("maddie", -3)], "a"),
        C("Drag Ava under the table to safety.", [F("ava", 8, 0, { kindness: 3 })], "b"),
        C("Help the lunch staff stop it.", [F("sophia", 5, 0, { popularity: -3, kindness: 2 }), F("marcus", -5)], "c"),
      ]),
      a: N("narrator", "Your pudding cup lands perfectly on Jake's forehead. The cafeteria ERUPTS. You're a legend for exactly one day."),
      b: N("ava", "*from under the table* This is the most exciting thing that's ever happened to me."),
      c: N("t_dunn", "Thank you. At least someone in this school has sense. JOHNSON! MY OFFICE!"),
    }, undefined, "Lunch"),
  },
  {
    id: "pa_d3_p4", at: "passing", phase: "p4", when: (s) => s.day === 3 && rel(s, "riley").friend >= -5,
    scene: () => scene("pa_d3", {
      start: N("riley", "Hey. I'm skipping fourth. Roof access door's broken. You coming?", [
        C("Let's go.", [F("riley", 8, 6, { grades: -3, drama: 3, set: { skipped_with_riley: true, skip_class: true } })], "a"),
        C("I can't. I'll get caught.", [F("riley", -2)], "b"),
        C("Only if you play me that song.", [F("riley", 6, 8, { grades: -3, drama: 3, set: { skipped_with_riley: true, skip_class: true } })], "a"),
      ]),
      a: N("narrator", "The roof is windy and quiet. The whole town is spread out under a gray sky. Riley pulls out a beat-up guitar.", undefined, "a2"),
      a2: N("riley", "Nobody comes up here. It's the only place I can breathe.", [
        C("Thanks for showing me.", [F("riley", 6, 4)], "a3"),
        C("*sit close and listen to him play*", [F("riley", 4, 8)], "a3"),
        C("Is this where you go when things are bad at home?", [F("riley", 8, 2, { kindness: 2 })], "a4"),
      ]),
      a3: N("narrator", "You stay until the final bell rings below. No one ever finds out. Probably."),
      a4: N("riley", "...Yeah. It is. You're the first person who's asked."),
      b: N("riley", "Suit yourself. Offer's open."),
    }),
  },
  // ---------- Day 4 ----------
  {
    id: "m_d4_party", at: "morning", when: onDay(4),
    scene: (s) => {
      const invited = s.stats.popularity >= 22 || rel(s, "maddie").friend >= 15 || rel(s, "tyler").friend >= 18;
      if (invited)
        return scene("m_d4a", {
          start: N(rel(s, "tyler").friend >= rel(s, "maddie").friend ? "tyler" : "maddie", "Party at Maddie's Friday night. You're on the list. Don't make it weird.", [
            C("I'll be there.", [S({ popularity: 3, set: { invited_party: true } })], "a"),
            C("Can I bring a friend?", [S({ popularity: 1, set: { invited_party: true, party_plus_one: true } })], "a"),
          ]),
          a: N("narrator", "You're invited to the party of the year. Friday, after school."),
        }, "school");
      if (rel(s, "marcus").friend >= 10)
        return scene("m_d4b", {
          start: N("marcus", "Psst. Maddie's party Friday. You're not on the list... but I'm on the list, and I'm sneaking you in.", [
            C("You're the best.", [F("marcus", 5, 0, { set: { invited_party: true } })], "a"),
          ]),
          a: N("narrator", "You're going to the party Friday. Unofficially."),
        }, "school");
      return scene("m_d4c", {
        start: N("narrator", "Everyone is talking about Maddie's party on Friday. You were not invited.", [
          C("Beg Jasmine to get you in.", [F("jasmine", -2, 0, { drama: 2, popularity: -1, set: { invited_party: rel(s, "jasmine").friend >= 0 } })], "a"),
          C("Who cares. Parties are overrated.", [S({ kindness: 1 })], "b"),
        ]),
        a: N("jasmine", rel(s, "jasmine").friend >= 0 ? "Ugh, FINE. You're in. You owe me." : "After what you did? Hard pass."),
        b: N("narrator", "You tell yourself it doesn't bother you."),
      }, "school");
    },
  },
  {
    id: "c_d4_math", at: "class", subject: "Math", when: onDay(4),
    scene: () => scene("c_d4", {
      start: N("t_chen", "Pop quiz. Phones away. Eyes on your own paper.", undefined, "n"),
      n: N("riley", "*slides you a crumpled paper under the desk* Answers. Don't ask how.", [
        C("Copy the answers.", [F("riley", 4, 0, { grades: 4, set: { cheated: true } }), S({ log: "You cheated on Ms. Chen's pop quiz." })], "a"),
        C("Push it back.", [F("riley", -2, 0, { kindness: 1 })], "b"),
        C("Tell Ms. Chen.", [F("riley", -20, 0, { grades: 2, popularity: -4, drama: 4, set: { snitched_riley: true } }), S({ log: "You reported Riley for cheating." })], "c"),
      ]),
      a: N("narrator", "You get a 100. Ms. Chen looks at your paper for a long, long moment."),
      b: N("riley", "*shrugs* Your loss."),
      c: N("t_chen", "Mr. Thompson. Hallway. Now. *The whole class stares at you as Riley leaves.*"),
    }),
  },
  {
    id: "pa_d4_confess", arc: "any", at: "passing", phase: "p2", when: (s) => s.day >= 4 && !flag(s, "confessed") && !!topCrush(s, 24) && s.dating !== topCrush(s, 24),
    scene: (s) => {
      const c = topCrush(s, 24)!;
      return scene("pa_conf", {
        start: N(c, "Hey, can I tell you something? I've been trying to say it all week. ...I kind of really like you.", [
          C("I like you too.", [F(c, 6, 12, { drama: 3, set: { confessed: c } }), { date: c, log: `You and ${npcName(c)} are officially together!` }], "a"),
          C("I think we're better as friends.", [F(c, 5, -30, { set: { confessed: c } })], "b"),
          C("*laugh* Wait, seriously?", [F(c, -20, -40, { kindness: -5, drama: 4, set: { confessed: c } })], "c"),
        ]),
        a: N(c, "*grins so wide it looks like it hurts* Okay. Okay! This is happening."),
        b: N(c, "Yeah. No, totally. Friends. That's... great."),
        c: N(c, "*face falls* Forget I said anything."),
      });
    },
  },
  // ---------- Day 5 ----------
  {
    id: "m_d5_pep", at: "morning", when: onDay(5),
    scene: () => scene("m_d5", {
      start: N("narrator", "Friday pep rally! The gym shakes as the cheer squad tumbles and the football team runs out to screaming.", [
        C("Scream louder than anyone.", [S({ popularity: 3 }), F("tyler", 3)], "a"),
        C("Sit with Ava so she's not alone.", [F("ava", 6, 0, { kindness: 2 })], "b"),
        C("Sneak under the bleachers with Riley.", [F("riley", 4, 4, { drama: 2 })], "c"),
      ]),
      a: N("tyler", "*points at you from the floor* THAT'S what I'm talking about!"),
      b: N("ava", "My old school didn't even have a pep rally. This is insane."),
      c: N("riley", "Pep rallies are just mandatory joy."),
    }),
  },
  {
    id: "c_d5_gym", at: "class", subject: "Gym", when: onDay(5),
    scene: () => scene("c_d5", {
      start: N("t_dunn", "DODGEBALL. Shirts versus skins— kidding. Red pinnies versus blue. GO!", undefined, "n"),
      n: N("narrator", "It's down to you and Jake. He's winding up a throw at Ava, who's frozen in place.", [
        C("Dive in front of Ava.", [F("ava", 10, 0, { kindness: 4, popularity: 2 }), F("jake", -3)], "a"),
        C("Peg Jake first. Hard.", [F("jake", -6, 0, { popularity: 5, drama: 2 }), F("zoe", 4)], "b"),
        C("Let it happen.", [F("ava", -6)], "c"),
      ]),
      a: N("narrator", "The ball smacks you in the shoulder. You're out, but Ava survives and wins the round. The class goes wild."),
      b: N("narrator", "Your ball hits Jake right in the chest. Silence. Then the whole gym cheers. Zoe high-fives you."),
      c: N("narrator", "Ava gets hit. She laughs it off, but she's quiet for the rest of class."),
    }),
  },
  // ---------- Day 6+ ----------
  {
    id: "m_d6", at: "morning", when: onDay(6),
    scene: (s) => {
      const kissed = flag(s, "kissed_at_party");
      const nodes: Record<string, DNode> = kissed
        ? {
            start: N("jasmine", `So. EVERYONE saw you and ${npcName(String(kissed))} at the party. It's all anyone's talking about.`, [
              C("Good. Let them talk.", [S({ popularity: 4, drama: 4 })], "a"),
              C("Can we not make this a thing?", [F("jasmine", -2)], "b"),
            ]),
            a: N("jasmine", "Iconic behavior. I'm obsessed.", undefined, "d"),
            b: N("jasmine", "Oh, it's already a thing, babe.", undefined, "d"),
            d: N("narrator", `Posters are going up everywhere: the ${danceName(s)} is NEXT FRIDAY. Everyone's scrambling for a date.`),
          }
        : {
            start: N("narrator", `Monday. Posters are going up everywhere: the ${danceName(s)} is NEXT FRIDAY. Everyone's scrambling for a date.`),
          };
      return scene("m_d6", nodes, "school");
    },
  },
  {
    id: "pa_d6_ask", arc: "any", at: "passing", phase: "lunch", when: (s) => s.day >= 6 && s.day <= 9 && !flag(s, "dance_date") && !flag(s, "dance_asked") && !!askerFor(s),
    scene: (s) => {
      const a = askerFor(s)!;
      return scene("pa_ask", {
        start: N(a, `So... the ${danceName(s)}. Do you want to go? With me?`, [
          C("Yes! I'd love to.", [F(a, 6, 8, { set: { dance_date: a, dance_asked: true } }), S({ log: `You're going to the ${danceName(s)} with ${npcName(a)}.` })], "a"),
          C("As friends?", [F(a, 3, -5, { set: { dance_date: a, dance_asked: true } })], "b"),
          C("Sorry, I'm hoping someone else asks.", [F(a, -6, -10, { drama: 2, set: { dance_asked: true } })], "c"),
        ]),
        a: N(a, "YES. Okay. I'm going to go freak out privately now."),
        b: N(a, "Friends. Totally. Still counts!"),
        c: N(a, "Oh. Yeah. Good luck with that."),
      });
    },
  },
  {
    id: "m_d7_election", at: "morning", when: onDay(7),
    scene: (s) => {
      if (flag(s, "ran_for_president")) {
        const won = s.stats.popularity + s.stats.kindness / 2 >= 55;
        return scene("m_d7a", {
          start: N("narrator", won ? "The principal reads the results over the intercom: YOU are the new class president!" : "The principal reads the results over the intercom: Sophia Nguyen wins class president. By a lot.", undefined, "b"),
          b: won
            ? N("sophia", "Congratulations. Genuinely. ...I'll be watching every decision you make.", [
                C("Want to be my vice president?", [F("sophia", 15, 0, { set: { president: true } })], "c"),
                C("Better luck next year.", [F("sophia", -10, 0, { popularity: 2, set: { president: true } })], "d"),
              ])
            : N("sophia", "Good race. You almost made me nervous. Almost.", [
                C("You earned it.", [F("sophia", 8, 0, { kindness: 2 })], "c2"),
                C("This was rigged.", [F("sophia", -10, 0, { drama: 5, popularity: -2 })], "d2"),
              ]),
          c: N("sophia", "...Okay. That's actually smart. Fine. Yes."),
          d: N("sophia", "We'll see."),
          c2: N("sophia", "Thanks. Help me plan the dance? I could use someone with your... charm."),
          d2: N("sophia", "Wow. Sore loser AND wrong."),
        }, "school");
      }
      const won = rel(s, "sophia").friend >= 5 || !!flag(s, "supports_sophia");
      return scene("m_d7b", won
        ? { start: N("sophia", "We won class president! I couldn't have done it without you. Seriously.", [C("Madam President!", [F("sophia", 6)])]) }
        : { start: N("narrator", "Maddie's pick wins class president. Sophia walks past you in silence, jaw tight.") }, "school");
    },
  },
  {
    id: "pa_d7_jake", at: "passing", phase: "p2", when: (s) => s.day >= 7 && !!flag(s, "stood_up_to_jake") && !flag(s, "jake_showdown"),
    scene: (s) => scene("pa_jake", {
      start: N("jake", "*blocks your way at the lockers* You made me look stupid in front of everyone last week.", [
        C("You made yourself look stupid.", [F("jake", -8, 0, { popularity: s.stats.popularity >= 30 ? 4 : -2, drama: 5, set: { jake_showdown: "fight" } })], "a"),
        C("Maybe. But you were being cruel to Ava.", [F("jake", 6, 0, { kindness: 3, set: { jake_showdown: "talk" } })], "b"),
        C("Look, I'm sorry, okay?", [F("jake", 4, 0, { popularity: -2, set: { jake_showdown: "sorry" } })], "c"),
      ]),
      a: N("narrator", "Jake shoves your locker shut inches from your face. A teacher rounds the corner and he backs off. This isn't over."),
      b: N("jake", "*long pause* ...My dad says stuff like that to me. Whatever. I'll lay off her."),
      c: N("jake", "*smirks* Yeah. Thought so."),
    }),
  },
  {
    id: "m_d8_report", at: "morning", when: onDay(8),
    scene: (s) => {
      const exposed = flag(s, "jas_source") ? "being Jasmine's secret gossip source" : flag(s, "cheated") ? "cheating on Ms. Chen's quiz" : flag(s, "skipped_with_riley") ? "skipping class on the roof with Riley" : null;
      return scene("m_d8", {
        start: N("narrator", "A new anonymous account, \"The Hallway Report,\" goes live overnight. The whole school is reading it.", undefined, exposed ? "x" : "y"),
        x: N("narrator", `Post #3 is about you: "Guess who's been ${exposed}?" Your phone won't stop buzzing.`, [
          C("Own it. \"Yeah, and?\"", [S({ popularity: 3, drama: 5 })], "x1"),
          C("Find out who runs it.", [F("jasmine", -6, 0, { drama: 4, set: { hunting_report: true } })], "x2"),
          C("Lay low and hope it blows over.", [S({ popularity: -3 })], "x3"),
        ]),
        x1: N("marcus", "Yo, that's the most confident thing I've ever seen. Respect."),
        x2: N("ethan", "I traced the account's posting times. They match Jasmine's free periods. Just saying."),
        x3: N("narrator", "It takes all day, but eventually people find something new to talk about."),
        y: N("narrator", "Somehow, none of it is about you. Maddie, on the other hand, is having a very bad morning."),
      }, "school");
    },
  },
  {
    id: "c_d8_chem", at: "class", subject: "Chemistry", when: (s) => s.day === 8 && rel(s, "chloe").friend >= 10,
    scene: (s) => scene("c_d8", {
      start: N("chloe", rel(s, "chloe").romance >= 20 ? "*slides her sketchbook over* This is my art show piece. Don't freak out. ...It's you." : "*slides her sketchbook over* This is my art show piece. Is it good? Be honest.", [
        C("It's beautiful. You're so talented.", [F("chloe", 8, 4)], "a"),
        C("Honestly? The left side needs work.", [F("chloe", 4, 0)], "b"),
        C("It's fine, I guess.", [F("chloe", -6)], "c"),
      ]),
      a: N("chloe", "*hides her face behind her hair, smiling* Okay. Okay, I'm entering it."),
      b: N("chloe", "...You're right. Thank you for actually being honest."),
      c: N("chloe", "Oh. Okay."),
    }),
  },
  {
    id: "pa_d9_ava", at: "passing", phase: "p3", when: (s) => s.day === 9 && rel(s, "ava").friend >= 15,
    scene: () => scene("pa_ava", {
      start: N("ava", "*shows you her phone, hands shaking* Someone keeps sending me these. They're from an account with no picture. They say I should go back where I came from.", [
        C("Let's go to the counselor. Right now. I'll come with you.", [F("ava", 12, 0, { kindness: 5, set: { reported_bullying: true } }), S({ log: "You helped Ava report the messages to the counselor." })], "a"),
        C("I'm finding out who did this.", [F("ava", 8, 0, { drama: 4, set: { hunting_bully: true } })], "b"),
        C("Just block them. Ignore it.", [F("ava", 1)], "c"),
      ]),
      a: N("ava", "Thank you. I didn't want to go alone. You're... you're really my best friend here."),
      b: N("ethan", "*leaning over* Give me five minutes and her phone. ...It's a burner made by someone on Jake's team."),
      c: N("ava", "Yeah. I guess. *She doesn't look convinced.*"),
    }),
  },
  {
    id: "m_d10", arc: "any", at: "morning", when: onDay(10),
    scene: (s) => scene("m_d10", {
      start: N("narrator", flag(s, "dance_date")
        ? `It's the day of the ${danceName(s)}. You're going with ${npcName(String(flag(s, "dance_date")))}. Butterflies all day.`
        : `It's the day of the ${danceName(s)} and you still don't have a date. There's still time to ask someone before the end of the day.`),
    }, "school"),
  },
];

export function askerFor(s: GameState): string | null {
  if (s.dating) return s.dating;
  const c = topCrush(s, 18);
  if (c) return c;
  let best: string | null = null;
  let bv = 34;
  for (const id of Object.keys(s.rels)) {
    if (rel(s, id).friend > bv) {
      bv = rel(s, id).friend;
      best = id;
    }
  }
  return best;
}

export const ALL_EVENTS = (): StoryEvent[] => [...EVENTS, ...ARC_EVENTS];
export const EVERY_SEMESTER = () => new Set(ALL_EVENTS().filter((e) => e.arc === "any").map((e) => e.id));

export function findEvent(s: GameState, at: Trigger, ctx: EventCtx = {}): StoryEvent | null {
  const key = currentPeriod(s).key;
  const arc = arcOf(s);
  const list = ALL_EVENTS().filter(
    (e) =>
      e.at === at &&
      ((e.arc ?? "intro") === arc || e.arc === "any") &&
      !s.seen.includes(e.id) &&
      (!e.subject || e.subject === ctx.subject) &&
      (!e.phase || e.phase === key) &&
      (!e.npc || e.npc === ctx.neighbor) &&
      (!e.when || e.when(s)),
  );
  for (const e of list) {
    const sc = e.scene(s, ctx);
    if (sc.id !== "skip") return e;
  }
  return null;
}

export const castExists = (id: string) => !!npc(id);
