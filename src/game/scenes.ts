import type { DNode, EventCtx, GameState, Plan, Scene } from "./types";
import { CAST, npc, npcName, TEACHERS } from "./cast";
import { flag, fresh, isFriday, markUsed, rel, relStatus, YEARS } from "./state";
import { danceName } from "./story";
import { nextTopic, topicNodes } from "./talk";
import { C, F, N, S, pick, scene } from "./dsl";

const teacherName = (id?: string) => TEACHERS.find((t) => t.id === id)?.name ?? "The teacher";

export function genericClass(s: GameState, ctx: EventCtx): Scene {
  const p = ctx.neighbor ?? "ava";
  const t = ctx.teacher ?? "t_lopez";
  const pn = npcName(p);
  const seed = s.day * 3 + s.phase;
  const flavor: Record<string, DNode> = {
    English: N(t, `${s.player.name}, read your poem out loud, please.`, [
      C("Read it with total confidence.", [S({ popularity: 3, grades: 2 })], "e1"),
      C(`Dedicate it to ${pn}.`, [F(p, 3, 6, { drama: 3, popularity: 1 })], "e2"),
      C("Mumble through it.", [S({ popularity: -2 })], "e3"),
    ]),
    Chemistry: N(t, "Today: flame tests. Goggles ON. I mean it.", [
      C(`Let ${pn} light the burner.`, [F(p, 4)], "c1"),
      C("Make the flame turn green on purpose.", [S({ popularity: 2, grades: 2 })], "c2"),
      C("Wear your goggles on your forehead.", [S({ popularity: 1, grades: -2 })], "c3"),
    ]),
    History: N(t, "Debate time. Was the American Revolution worth it? Pick a side with your neighbor.", [
      C(`Team up with ${pn} and crush it.`, [F(p, 5, 0, { grades: 2 })], "h1"),
      C(`Argue against ${pn} just for fun.`, [F(p, n(p).banter ? 4 : -4, 0, { drama: 2 })], "h2"),
      C("Make the whole thing a comedy bit.", [S({ popularity: 3, grades: -2 })], "h3"),
    ]),
    Math: N(t, `${s.player.name}, come solve this one on the board.`, [
      C("Nail it.", [S({ grades: 3 })], "m1"),
      C(`Ask ${pn} to help you.`, [F(p, 4, 2)], "m2"),
      C("Draw a smiley face and sit down.", [S({ popularity: 2, grades: -3 })], "m3"),
    ]),
    Gym: N(t, "Mile run! Pace yourselves, people.", [
      C(`Race ${pn}.`, [F(p, 5, 0, { popularity: 1 })], "g1"),
      C(`Walk and talk with ${pn}.`, [F(p, 6, 2)], "g2"),
      C("Fake a cramp.", [S({ popularity: -1 })], "g3"),
    ]),
    Art: N(t, "Portrait day! Draw the person next to you. Be kind. Be honest.", [
      C(`Draw ${pn} really beautifully.`, [F(p, 5, 6)], "a1"),
      C(`Draw ${pn} as a cartoon.`, [F(p, n(p).banter ? 6 : -2, 0, { popularity: 2 })], "a2"),
      C("Draw yourself instead.", [S({ popularity: -1 })], "a3"),
    ]),
  };
  const flavorEnds: Record<string, DNode> = {
    e1: N("narrator", "Silence. Then applause. Even Maddie claps. Kind of."),
    e2: N(p, "*turns bright red while the class oohs*"),
    e3: N("narrator", "Nobody hears a word. That's probably for the best."),
    c1: N(p, "Look, it's purple! ...Is it supposed to be purple?"),
    c2: N(t, "...Copper chloride. Impressive. Don't do it again."),
    c3: N(t, "Goggles go on your EYES. Points off."),
    h1: N(p, "We destroyed them. High five."),
    h2: N(p, "You're SO wrong. This is fun though."),
    h3: N("narrator", "Mrs. Patel tries not to laugh and fails."),
    m1: N(t, "Correct. Elegant, even."),
    m2: N(p, "*whispers the answer while pretending to cough*"),
    m3: N(t, "I'll give you partial credit for artistic merit. Zero, actually."),
    g1: N(p, "Okay, you're faster than you look. Rematch tomorrow."),
    g2: N(p, "This is the best mile I've ever run. By which I mean walked."),
    g3: N("t_dunn", "That's the fourth cramp this week. Walk it off."),
    a1: N(p, "Wait... is that how you see me? *quiet smile*"),
    a2: N(p, "My NOSE is not that big! *laughing*"),
    a3: N("t_okafor", "A self-portrait. Bold choice. I respect it."),
  };
  const kind = fresh(s, [0, 1, 2, 3].map((k) => (k + seed) % 4), (k) => `cls:${ctx.subject}:${k}`)!;
  markUsed(s, `cls:${ctx.subject}:${kind}`);
  if (kind === 0 && ctx.subject && flavor[ctx.subject]) return scene("class", { start: flavor[ctx.subject], ...flavorEnds });
  if (kind === 1)
    return scene("class", {
      start: N(t, "Pair up with your neighbor and finish the worksheet. You have twenty minutes.", undefined, "q"),
      ...topicFor(s, p, "q"),
    });
  if (kind === 2 && s.dating)
    return scene("class", {
      start: N("narrator", s.dating === p ? `${pn} slides you a note with a tiny doodle of the two of you. "Bored. Miss you. You're RIGHT there and I miss you."` : `${pn} slides you a note: "Okay, are you and ${npcName(s.dating)} actually serious?"`, [
        C(s.dating === p ? "Draw a heart back." : "Write \"Very.\"", [F(s.dating, 1, 3)], "n4"),
        C("Write \"Pay attention.\"", [F(p, -1)], "n3"),
      ]),
      n4: N(p, s.dating === p ? "*hides a huge smile behind their textbook*" : "*reads it* Ugh. Cute. Fine."),
      n3: N(p, "Boring."),
    });
  if (kind === 2)
    return scene("class", {
      start: N("narrator", `${pn} slides you a note: "Who do you like? Be honest. I won't tell."`, [
        C(`Write "${pn}."`, [F(p, 3, 8, { drama: 2 })], "n1"),
        C("Write someone else's name.", [F(p, 1, 0, { drama: 4, set: { wrote_crush_note: true } })], "n2"),
        C("Write \"Nobody. Pay attention.\"", [F(p, -1)], "n3"),
      ]),
      n1: N(p, "*reads it twice, then looks at you with a huge grin*"),
      n2: N(p, "*gasps silently* Oh, this is GOOD."),
      n3: N(p, "Boring."),
    });
  return scene("class", {
    start: N(t, `Pop quiz! ${teacherName(t)} hands out the papers.`, undefined, "z"),
    z: N(p, "*whispers* Psst. I didn't study at all. Let me see your answers?", [
      C("Tilt your paper so they can see.", [F(p, 6, 0, { grades: -1, set: { let_copy: true } })], "z1"),
      C("Cover your paper.", [F(p, -4, 0, { grades: 2 })], "z2"),
      C("Write the answers on your hand for them.", [F(p, 8, 0, { grades: -2, drama: 2 })], "z1"),
    ]),
    z1: N(p, "*mouths* You're a lifesaver."),
    z2: N(p, "Wow. Okay. Cold."),
  });
}

const n = (id: string) => npc(id);

/** Next unused topic for this person (marked used when chosen), so lunch/hangout talk doesn't repeat what you already heard. */
function topicFor(s: GameState, id: string, prefix: string, after?: string): Record<string, DNode> {
  const t = nextTopic(s, id);
  return t ? topicNodes(id, t.t, prefix, after, t.key) : topicNodes(id, pick(n(id).topics, s.day + s.phase), prefix, after);
}

export function genericLunch(s: GameState, members: string[], tableId: string): Scene {
  const sc = lunchInner(s, members, tableId);
  const st = sc.nodes[sc.start ?? "start"];
  st.effects = [...(st.effects ?? []), { used: `table:${tableId}` }];
  return sc;
}

function lunchInner(s: GameState, members: string[], tableId: string): Scene {
  const seed = s.day + s.phase;
  if (members.length === 0)
    return scene("lunch", {
      start: N("narrator", "You eat alone, scrolling your phone. It's peaceful. A little lonely.", [
        C("Text someone to join you.", [S({ popularity: -1 })], "a"),
        C("Enjoy the quiet.", [S({ grades: 1 })]),
      ]),
      a: N("narrator", "Nobody answers in time. Next time, pick a table with people at it."),
    }, undefined, "Lunch");
  if (tableId === "corner")
    return scene("lunch", {
      start: N("ava", "Oh! You're sitting with me? Nobody ever sits here.", [
        C("Of course. How's your day going?", [F("ava", 8, 0, { kindness: 3 })], "a"),
        C("Want to sit with the art kids tomorrow? I'll introduce you.", [F("ava", 10, 0, { kindness: 3, set: { ava_lunch_with: "creatives" } }), S({ log: "You helped Ava find a lunch table." })], "b"),
        C("Just needed a quiet spot.", [F("ava", 2)], "c"),
      ]),
      a: N("ava", "Better now. Honestly, way better now."),
      b: N("ava", "Really? You'd do that? *She looks like she might cry, in a good way.*"),
      c: N("ava", "That's okay. Quiet is nice."),
    }, undefined, "Lunch");
  const speaker = pick(members, seed);
  const base = scene("lunch", {}, undefined, "Lunch");
  if (tableId === "popular" && rel(s, "maddie").friend <= -15 && members.includes("maddie")) {
    base.nodes = {
      start: N("maddie", "Um, who invited you? This table is full.", [
        C("Sit down anyway.", [F("maddie", -5, 0, { popularity: 3, drama: 4 })], "a"),
        C("Fine. Whatever.", [S({ popularity: -3 })], "b"),
        C("Tyler, is it full?", [F("tyler", 3, 0, { drama: 2 })], "c"),
      ]),
      a: N("narrator", "You sit. Maddie stares. Jasmine films. Lunch has never been this tense."),
      b: N("narrator", "You walk away with your tray. A few people snicker."),
      c: N("tyler", "*scoots over* There's room. Relax, Maddie."),
    };
    return base;
  }
  const tableFx = tableId === "popular" ? { popularity: 2 } : tableId === "brains" ? { grades: 1 } : {};
  const intro: Record<string, string> = {
    popular: "The popular table is loud, glossy, and everyone is half-watching their phones.",
    athletes: "The athletes' table smells like sports drinks. Marcus is trying to balance a spoon on his nose.",
    brains: "Ethan and Sophia are arguing about the periodic table. Again.",
    creatives: "Chloe is sketching, Liam is rehearsing lines, and Riley has one earbud in.",
  };
  base.nodes = {
    start: N("narrator", intro[tableId] ?? "You sit down.", undefined, "t", [S(tableFx)]),
    ...topicFor(s, speaker, "t", "end"),
    end: N("narrator", "The bell rings. Lunch is over."),
  };
  if (flag(s, "popular_deal") && tableId !== "popular") {
    base.nodes.end = N("jasmine", "*walking past* Ooh, breaking your deal with Maddie? She's going to LOVE this.", undefined, undefined, [F("maddie", -8, 0, { drama: 3, set: { popular_deal: false } }), S({ log: "Maddie heard you broke your lunch deal." })]);
  }
  return base;
}

export function afterSchoolPlans(s: GameState): Plan[] {
  const plans: Plan[] = [];
  if (s.day % 10 === 0) plans.push({ kind: "dance", label: `Go to the ${danceName(s)}` });
  if (s.day % 10 === 5 && flag(s, "invited_party")) plans.push({ kind: "party", label: `Go to ${npcName(String(flag(s, "party_host") ?? "maddie"))}'s party` });
  if (isFriday(s) && s.day % 10 !== 0) plans.push({ kind: "game", label: "Friday night football game" });
  if (s.day % 10 !== 5 && s.day % 10 !== 0 && rel(s, "maddie").friend >= 30 && s.day % 3 === 0) plans.push({ kind: "party", label: "Small get-together at Maddie's" });
  plans.push(...s.plans);
  const clubs = CAST.filter((c) => c.club && rel(s, c.id).friend >= 0);
  const club = pick(clubs, s.day);
  if (club) plans.push({ kind: "club", npc: club.id, label: `Join ${club.first} at ${club.club!.name}` });
  if (s.quests?.band === "active" && s.day % 10 === 9 && ["band_drummer", "band_flyer", "band_room"].every((k) => flag(s, k)))
    plans.unshift({ kind: "party", npc: "riley", label: "Play Battle of the Bands with Riley", scene: "band" });
  plans.push({ kind: "home", label: "Head home" });
  return plans;
}

export function afterScene(s: GameState, p: Plan): Scene {
  if (p.scene === "band") return bandScene(s);
  switch (p.kind) {
    case "hangout": return hangoutScene(s, p.npc!);
    case "date": return dateScene(s, p.npc!);
    case "party": return partyScene(s);
    case "game": return gameScene(s);
    case "dance": return danceScene(s);
    case "club": return clubScene(s, p.npc!);
    default: return homeScene(s);
  }
}

function hangoutScene(s: GameState, id: string): Scene {
  const c = n(id);
  return scene("hang", {
    start: N("narrator", `You meet ${c.first} at ${c.hangout.place}.`, undefined, "t"),
    ...topicFor(s, id, "t", "deep"),
    deep: N(id, "This is nice. I don't really get to just... hang out like this.", [
      C("Open up about something personal.", [F(id, 9, 2)], "d1"),
      C("Keep it light and make them laugh.", [F(id, 5, 1)], "d2"),
      C("Check your phone the whole time.", [F(id, -6)], "d3"),
    ]),
    d1: N(id, "Thanks for telling me that. Seriously. I've got your back, okay?"),
    d2: N(id, "*laughing* Stop, my stomach hurts. Same time next week?"),
    d3: N(id, "...Am I boring you? I'll let you go."),
  }, c.hangout.bg, `Hanging out with ${c.first}`);
}

function dateScene(s: GameState, id: string): Scene {
  const c = n(id);
  const already = s.dating === id;
  return scene("date", {
    start: N(id, already ? "Hey, you. I've been waiting all day for this." : "Hi. You look... really nice.", [
      C("You look amazing.", [F(id, 2, 6)], "t"),
      C("*nervous laugh* I almost wore my pajamas.", [F(id, 3, 3)], "t"),
      C("*check your phone*", [F(id, -3, -6)], "t"),
    ]),
    ...topicFor(s, id, "t", "end"),
    end: N("narrator", "The evening flies by. Before you know it, it's time to say goodnight.", [
      C("Hold their hand.", [F(id, 2, 5)], "e1"),
      C("Kiss them on the cheek.", [F(id, 2, 9)], "e2", (st) => rel(st, id).romance >= 35),
      C("Kiss them on the cheek.", [F(id, -2, -3)], "e2b", (st) => rel(st, id).romance < 35),
      C("Ask if they want to make it official.", [F(id, 5, 10), { date: id, log: `You and ${c.first} are officially together!` }], "e3", (st) => st.dating !== id && rel(st, id).romance >= 45),
      C("Ask if they want to make it official.", [F(id, 0, -4)], "e3b", (st) => st.dating !== id && rel(st, id).romance < 45),
      C("Ask if they want to make it official.", [F(id, 0, 2)], "e4", (st) => st.dating === id),
      C("Just say goodnight.", [F(id, 2, 1)], "e5"),
    ]),
    e1: N(id, "*squeezes your hand* Text me when you get home?"),
    e2: N(id, "*touches their cheek and smiles all the way to the car*"),
    e2b: N(id, "Oh! Um. *awkward laugh* Maybe slow down a little."),
    e3: N(id, "Official? ...Yes. Yes, obviously yes."),
    e3b: N(id, "I like you. I just want to take it slow, okay?"),
    e4: N(id, "We already are, silly. But I like hearing you ask."),
    e5: N(id, "Goodnight. This was really fun."),
  }, c.hangout.bg, `Date with ${c.first}`);
}

function partyScene(s: GameState): Scene {
  const crush = s.dating ?? Object.keys(s.rels).sort((a, b) => rel(s, b).romance - rel(s, a).romance)[0];
  const cn = npcName(crush);
  const enemy = rel(s, "maddie").friend <= -20 ? "maddie" : rel(s, "jasmine").friend <= -20 ? "jasmine" : null;
  return scene("party", {
    start: N("narrator", `Music is shaking the windows. Half the school is crammed into ${npcName(String(flag(s, "party_host") ?? "maddie"))}'s place.`, undefined, "tod"),
    tod: N("jasmine", s.dating ? `Truth or dare! {name}, you're up. Truth: what's the most embarrassing thing ${cn} does when nobody's looking?` : "Truth or dare! {name}, you're up. Truth: who do you have a crush on?", [
      C(`"${cn}."`, [F(crush, 3, 8, { drama: 5, popularity: 2 })], "t1"),
      C("Lie and name someone random.", [S({ drama: 3 })], "t2"),
      C("\"Dare.\"", [S({ popularity: 2 })], "t3"),
    ]),
    t1: N(crush, "*everyone screams; across the room, they're blushing*", undefined, enemy ? "enemy" : "balcony"),
    t2: N("jasmine", "Liar. I can always tell. But fine.", undefined, enemy ? "enemy" : "balcony"),
    t3: N("jasmine", "I dare you to text the last person you texted 'I miss you.' Go.", [
      C("Do it.", [S({ popularity: 3, drama: 3 })], enemy ? "enemy" : "balcony"),
      C("Chicken out.", [S({ popularity: -2 })], enemy ? "enemy" : "balcony"),
    ]),
    enemy: N(enemy ?? "maddie", `*turns off the music* Everyone, did you know ${s.player.name} is fake? Ask anyone. Actually, get out of my house.`, [
      C("Walk out with your head high.", [S({ kindness: 2, popularity: -2 })], "balcony"),
      C("Fire back. Loudly.", [F(enemy ?? "maddie", -10, 0, { drama: 8, popularity: 3 })], "balcony"),
      C("Turn the music back on and keep dancing.", [S({ popularity: 5, drama: 4 })], "balcony"),
    ]),
    balcony: N(crush, "*finds you out on the back porch later* Hey. It's quieter out here.", [
      C("Lean in and kiss them.", [F(crush, 4, 12, { drama: 4, set: { kissed_at_party: crush } }), S({ log: `You kissed ${cn} at the party.` })], "k1", (st) => rel(st, crush).romance >= 35),
      C("Lean in and kiss them.", [F(crush, -4, -4, { drama: 3 })], "k2", (st) => rel(st, crush).romance < 35),
      C("Talk until the party ends.", [F(crush, 6, 5)], "k3"),
      C("Head home early.", [], "k4"),
    ]),
    k1: N(crush, "*after a long moment* ...Wow. Okay. I've been wanting that for a while."),
    k2: N(crush, "Whoa, hey. I... think we're just friends. Sorry."),
    k3: N(crush, "This was the best part of the whole party."),
    k4: N("narrator", "You slip out the front door. The music fades behind you."),
  }, "party", "Maddie's party");
}

function gameScene(s: GameState): Scene {
  const tylerFan = rel(s, "tyler").romance >= 20 || rel(s, "tyler").friend >= 30;
  return scene("game", {
    start: N("narrator", "Friday night lights. The bleachers are packed and the band is way too loud.", undefined, "td"),
    td: N("narrator", tylerFan ? "Tyler scores the winning touchdown, then points straight at you in the stands. Everyone turns to look." : "Tyler scores the winning touchdown. The stadium explodes.", [
      C("Scream and jump on the bleachers.", [F("tyler", 3, tylerFan ? 4 : 0, { popularity: 3 })], "a"),
      C("Share a blanket with Ava and Ethan.", [F("ava", 4), F("ethan", 4)], "b"),
      C("Sneak behind the stands with Zoe and Marcus.", [F("zoe", 4), F("marcus", 4, 0, { drama: 2 })], "c"),
    ]),
    a: N("tyler", "*after the game, helmet in hand* Did you see that? That one was for you."),
    b: N("ethan", "Statistically, this is the best night of my life."),
    c: N("marcus", "Shh! Coach is RIGHT there. ...Okay he saw us. RUN."),
  }, "field", "Friday night game");
}

function clubScene(s: GameState, id: string): Scene {
  const c = n(id);
  markUsed(s, `club:${id}`);
  return scene("club", {
    start: N(id, `You came to ${c.club!.name}! Okay, grab a spot. We're short-handed today.`, [
      C("Throw yourself into it.", [F(id, 6, 0, { grades: 1 })], "a"),
      C("Mostly just hang out and joke around.", [F(id, 4, 0, { popularity: 1 })], "b"),
    ]),
    a: N(id, "You're actually good at this. You should come every week."),
    b: N(id, "We got nothing done, but that was the most fun I've had all week."),
  }, c.club!.bg, c.club!.name[0].toUpperCase() + c.club!.name.slice(1));
}

function homeScene(s: GameState): Scene {
  const top = Object.keys(s.rels).sort((a, b) => rel(s, b).friend - rel(s, a).friend)[0];
  return scene("home", {
    start: N("narrator", `Home. Your phone buzzes: ${npcName(top)} sent you a meme. It's actually funny.`, [
      C("Do your homework.", [S({ grades: 3 })], "a"),
      C(`Text ${npcName(top)} back for hours.`, [F(top, 5)], "b"),
      C("Scroll everyone's stories.", [S({ popularity: 1, drama: 1 })], "c"),
    ]),
    a: N("narrator", "Done before dinner. Your future self thanks you."),
    b: N(top, "\"ok but how are you ACTUALLY doing\""),
    c: N("narrator", "Three hours later, you know way too much about everyone's weekend."),
  }, "bedroom", "Home");
}

function danceScene(s: GameState): Scene {
  const date = flag(s, "dance_date") ? String(flag(s, "dance_date")) : null;
  const crowned = s.stats.popularity >= 45;
  const dn = danceName(s);
  return scene("dance", {
    start: N("narrator", date ? `You walk into the ${dn} with ${npcName(date)}. The gym is unrecognizable: lights, balloons, a disco ball.` : `You walk into the ${dn} alone. The gym is unrecognizable: lights, balloons, a disco ball.`, undefined, "crown"),
    crown: N("t_dunn", crowned ? `And this year's ${dn} royalty is... ${s.player.name.toUpperCase()}!` : `And this year's ${dn} royalty is... MADISON COLE and TYLER BROOKS!`, [
      C(crowned ? "Accept the crown with a bow." : "Cheer for them.", [S(crowned ? { popularity: 5, set: { crowned: true } } : { kindness: 1 })], "slow"),
      C(crowned ? "Give the crown to Ava." : "Roll your eyes.", [S(crowned ? { kindness: 6, popularity: 2, set: { crowned: true } } : { drama: 1 }), ...(crowned ? [F("ava", 10)] : [])], "slow"),
    ]),
    slow: N(date ?? "narrator", date ? "*holds out a hand* They're playing a slow song. Dance with me?" : "A slow song starts. Couples pair off around you.", date
      ? [C("Dance close.", [F(date, 4, 8)], "end"), C("Dance goofy to make them laugh.", [F(date, 6, 3)], "end")]
      : [C("Ask Ava and Ethan to dance as a group.", [F("ava", 4), F("ethan", 4)], "end"), C("Get punch and people-watch.", [], "end")]),
    end: N("narrator", "The lights come up. Just like that, the first semester is over."),
  }, "dance", dn);
}

export function semesterTitles(s: GameState): string[] {
  const t: string[] = [];
  const friends = CAST.filter((c) => rel(s, c.id).friend >= 25).length;
  const enemies = CAST.filter((c) => rel(s, c.id).friend <= -15).length;
  if (s.stats.popularity >= 45) t.push("Most Popular");
  if (s.stats.kindness >= 65) t.push("Nicest Person in School");
  if (s.stats.kindness <= 35) t.push("Mean Streak");
  if (s.stats.drama >= 40) t.push("Drama Magnet");
  if (friends >= 5) t.push("Social Butterfly");
  if (enemies >= 3) t.push("Has Enemies");
  if (s.dating) t.push(`Cutest Couple (with ${npcName(s.dating)})`);
  if (flag(s, "president")) t.push("Class President");
  if (flag(s, "crowned")) t.push(`${danceName(s)} Royalty`);
  if (s.stats.grades >= 80) t.push("Honor Roll");
  if (!t.length) t.push("Flying Under the Radar");
  return t;
}

export function futureLines(s: GameState): string[] {
  const lines: string[] = [];
  const st = s.stats;
  const career =
    st.grades >= 80 && st.kindness >= 60 ? "a doctor who still volunteers on weekends"
    : st.grades >= 80 ? "a tech founder with a company everyone has heard of"
    : st.popularity >= 50 ? "a social media star with millions of followers"
    : st.kindness >= 65 ? "a teacher, and the one every student remembers"
    : st.drama >= 45 ? "a reality-TV producer (it was always going to happen)"
    : "happy in a job you actually like, which is rarer than you'd think";
  lines.push(`Ten years later, you're ${career}.`);
  if (s.dating) {
    const strong = rel(s, s.dating).romance >= 60;
    lines.push(strong ? `You and ${npcName(s.dating)} are still together. The proposal was even better than the ${danceName(s)}.` : `You and ${npcName(s.dating)} broke up after graduation, but you still smile when their name comes up.`);
  }
  const best = [...CAST].sort((a, b) => rel(s, b.id).friend - rel(s, a.id).friend)[0];
  if (rel(s, best.id).friend >= 25) lines.push(`${best.first} is still your best friend. You talk almost every day.`);
  const worst = [...CAST].sort((a, b) => rel(s, a.id).friend - rel(s, b.id).friend)[0];
  if (rel(s, worst.id).friend <= -15) lines.push(`You still unfollow ${worst.first} every time they pop up in your feed.`);
  if (flag(s, "helped_ava") && rel(s, "ava").friend >= 25) lines.push("Ava gave a speech at her graduation about the person who helped her on her first day. It was you.");
  if (flag(s, "laughed_at_ava")) lines.push("Ava became wildly successful. She does not remember you fondly.");
  if (rel(s, "jake").friend >= 20) lines.push("Jake turned his life around and became a youth football coach. He says you were part of why.");
  if (flag(s, "skipped_with_riley") && rel(s, "riley").romance >= 30) lines.push("Riley's band got big. One of their songs is obviously about you.");
  if (flag(s, "president")) lines.push("Being class president turned out to be the first line of a long résumé.");
  return lines;
}

export const nextYear = (s: GameState) => YEARS[YEARS.indexOf(s.year) + 1] ?? null;
export const statusSummary = (s: GameState) => CAST.map((c) => ({ id: c.id, status: relStatus(s, c.id) }));

function bandScene(s: GameState): Scene {
  return scene("band", {
    start: N("narrator", "The gym is packed. Chloe's flyers are everywhere. Marcus spins a drumstick and drops it. Riley is shaking backstage.", [
      C("\"Hey. Look at me. You were born for this.\"", [F("riley", 6, 3)], "a"),
      C("Push Riley onstage before they can run.", [F("riley", 2, 0, { drama: 1 })], "a"),
    ]),
    a: N("riley", "*first chord rings out* ...This next one's called \"Hallways.\"", undefined, "b"),
    b: N("narrator", "The crowd goes silent, then completely loses it. Even Coach Dunn is nodding along. Riley finds you in the crowd during the last chorus.", [
      C("Scream louder than anyone.", [F("riley", 5, 2, { popularity: 3, set: { band_played: true }, log: "Riley's band won Battle of the Bands." })], "c"),
    ]),
    c: N("riley", "*runs off stage and hugs you so hard you both almost fall* WE DID IT. YOU did it."),
  }, "party", "Battle of the Bands");
}
