export type HairStyle = "short" | "messy" | "buzz" | "long" | "ponytail" | "curly" | "curlyLong" | "bob" | "braid" | "bun" | "fade";

export interface Look {
  build: "m" | "f";
  height: number;
  skin: number;
  hair: number;
  hairStyle: HairStyle;
  eyes: number;
  top: number;
  sleeves?: number;
  pants: number;
  shoes: number;
  glasses?: boolean;
  skirt?: boolean;
}

export interface Reply {
  text: string;
  friend?: number;
  romance?: number;
  popularity?: number;
  kindness?: number;
  drama?: number;
  set?: Record<string, boolean | string>;
  react: string;
  /** Follow-up question after this reply, for longer conversations. */
  next?: Topic;
}

export interface Topic {
  id?: string;
  line: string;
  replies: Reply[];
  when?: (s: import("./types").GameState) => boolean;
}

export interface NPC {
  id: string;
  name: string;
  first: string;
  vibe: string;
  clique: "popular" | "athletes" | "brains" | "creatives" | "loner";
  look: Look;
  banter?: boolean;
  hangout: { bg: string; place: string };
  club?: { name: string; bg: string };
  greet: [string, string, string];
  flirtYes: string;
  flirtNo: string;
  hangYes: string;
  hangNo: string;
  dateYes: string;
  dateNo: string;
  roast: string;
  compliment: string;
  topics: Topic[];
}

export interface Teacher {
  id: string;
  name: string;
  subject: string;
  look: Look;
}

const SKIN = { fair: 0xf1c7a8, light: 0xe8b796, tan: 0xc68a62, brown: 0x8d5a3b, deep: 0x5e3a26, olive: 0xd3a27a };

export const PLAYER_LOOKS: Record<"m" | "f", Look> = {
  m: { build: "m", height: 1.8, skin: SKIN.light, hair: 0x5a3a22, hairStyle: "messy", eyes: 0x3f8f4a, top: 0x1f2a4a, pants: 0x34465e, shoes: 0xf2f2f2 },
  f: { build: "f", height: 1.67, skin: SKIN.fair, hair: 0xe2c27a, hairStyle: "long", eyes: 0x6b4226, top: 0x7b9cc4, pants: 0x2f3e57, shoes: 0xffffff },
};

export const CAST: NPC[] = [
  {
    id: "maddie", name: "Madison Cole", first: "Maddie", clique: "popular",
    vibe: "Queen bee and cheer captain. Charming when you're useful, ruthless when you're not.",
    look: { build: "f", height: 1.68, skin: SKIN.fair, hair: 0x8e3b1e, hairStyle: "long", eyes: 0x7a6a3a, top: 0xf0b6c8, pants: 0xf4efe6, shoes: 0xe8d7c8, skirt: true },
    hangout: { bg: "diner", place: "the diner on Fifth" },
    greet: ["Oh good, it's you. Finally someone worth talking to.", "Hey. Cute outfit. Kind of.", "Ugh. Do you need something?"],
    flirtYes: "Okay, smooth. I'll allow it.", flirtNo: "Cute try. Not happening.",
    hangYes: "Fine. You can come shopping with me. You're carrying the bags.", hangNo: "I'm booked. Like, forever.",
    dateYes: "A date? ...Pick me up at six. Don't be weird about it.", dateNo: "Babe, no. You're not on that level yet.",
    roast: "Excuse me? Nobody talks to me like that.", compliment: "I know. But thank you for noticing.",
    topics: [
      { line: "Be honest. Is anyone talking about me and Tyler?", replies: [
        { text: "People are saying he dumped you by text.", friend: -4, drama: 4, react: "WHAT. Who said that? I'll find out, don't worry." },
        { text: "Nobody that matters.", friend: 6, react: "Right answer. You're smarter than you look." },
        { text: "Are you doing okay, though?", friend: 4, kindness: 2, react: "...Yeah. Thanks for asking. Nobody ever asks." },
      ] },
      { line: "I'm planning the theme for the next party. Vote: neon or all-white?", replies: [
        { text: "Neon. Obviously.", friend: 5, react: "Finally, someone with taste." },
        { text: "All-white, very classy.", friend: 2, react: "Hmm. Bold. I'll think about it." },
        { text: "Do I even get invited?", friend: -1, popularity: 1, react: "Depends how the rest of this week goes." },
      ] },
      { line: "Sophia Nguyen thinks she can win class president over MY pick. Cute, right?", replies: [
        { text: "Sophia's actually pretty great.", friend: -6, kindness: 2, react: "Wow. Okay. Noted." },
        { text: "She doesn't stand a chance.", friend: 5, kindness: -2, react: "Exactly. You get it." },
        { text: "Why don't you run yourself?", friend: 3, react: "I'd win. Obviously. But I'm way too busy." },
      ] },
    ],
  },
  {
    id: "tyler", name: "Tyler Brooks", first: "Tyler", clique: "popular",
    vibe: "Star quarterback. Laid-back, nicer than people expect, tired of the drama.",
    look: { build: "m", height: 1.88, skin: SKIN.light, hair: 0xb08a4a, hairStyle: "short", eyes: 0x4a78b5, top: 0xb3202a, sleeves: 0xf2f2f2, pants: 0x2b3a55, shoes: 0x202020 },
    hangout: { bg: "field", place: "the football field" }, club: { name: "football practice", bg: "field" },
    greet: ["{name}! My favorite person in this building.", "Hey, what's up?", "...Oh. Hey."],
    flirtYes: "Ha, okay, now I'm blushing. Don't tell the team.", flirtNo: "Haha... I'm kind of not there right now. Sorry.",
    hangYes: "Yeah! Come watch practice, then we'll grab food.", hangNo: "Coach has me running drills all week. Rain check?",
    dateYes: "For real? Yeah. I'd like that a lot.", dateNo: "I'm still figuring stuff out after Maddie. Sorry.",
    roast: "Wow, okay. Didn't know we were doing that.", compliment: "Thanks, man. Means a lot, honestly.",
    topics: [
      { line: "Everybody acts like I'm just 'the quarterback.' I actually kind of like poetry. Don't laugh.", replies: [
        { text: "That's actually really cool.", friend: 6, romance: 3, react: "Yeah? You're the first person I've told." },
        { text: "*laughs* Poetry? You?", friend: -6, react: "...Yeah. Forget I said anything." },
        { text: "Recite one. Right now.", friend: 3, popularity: 1, react: "Ha! Maybe someday. If you're lucky." },
      ] },
      { line: "The whole Maddie thing is a mess. I didn't dump her by text, by the way. We talked.", replies: [
        { text: "I believe you.", friend: 6, react: "Thanks. Seriously. That's more than most people say." },
        { text: "Jasmine's telling everyone otherwise.", friend: 1, drama: 3, react: "Of course she is. That girl's a group chat with legs." },
        { text: "So... you're single?", romance: 4, react: "Ha. Smooth. Yeah, I guess I am." },
      ] },
      { line: "Big game Friday. You coming?", replies: [
        { text: "Wouldn't miss it.", friend: 5, react: "Sweet. I'll look for you in the stands." },
        { text: "Football's not really my thing.", friend: -1, react: "Fair. Come for the snacks then." },
        { text: "Only if you score for me.", romance: 4, popularity: 1, react: "Deal. That touchdown's got your name on it." },
      ] },
    ],
  },
  {
    id: "jasmine", name: "Jasmine Reyes", first: "Jasmine", clique: "popular",
    vibe: "Knows every secret in school before it happens. Fun, loud, and dangerous to cross.",
    look: { build: "f", height: 1.62, skin: SKIN.tan, hair: 0x2a1a12, hairStyle: "curlyLong", eyes: 0x4a2e1c, top: 0xe0a92a, pants: 0x2c2c3a, shoes: 0xf5f5f5 },
    hangout: { bg: "arcade", place: "the mall" }, banter: true,
    greet: ["{name}! Come here, I have SO much to tell you.", "Heyyy. Heard anything good?", "Oh. It's the snitch."],
    flirtYes: "Okay, I'm screenshotting this moment in my brain.", flirtNo: "Hah! Babe, I'd ruin you. Pass.",
    hangYes: "Mall after school. I need someone to judge outfits with.", hangNo: "Can't. I'm investigating something. Very important.",
    dateYes: "A DATE? Oh my god. Yes. Everyone's going to freak.", dateNo: "Aw. You're sweet, but no.",
    roast: "Ooh, she bites! Okay, I respect that.", compliment: "Stop, you're going to make me cry. Again.",
    topics: [
      { line: "Okay. Riley Thompson got caught on the roof last week. With WHO, though?", replies: [
        { text: "Tell me everything!", friend: 6, drama: 3, react: "Okay so... I don't know yet. But I WILL." },
        { text: "Maybe leave Riley alone.", friend: -3, kindness: 3, react: "Boring! But okay, saint." },
        { text: "I might know something...", friend: 4, drama: 5, react: "Shut UP. You have to tell me later." },
      ] },
      { line: "Rank the hottest people in our grade. Go. I won't tell anyone.", replies: [
        { text: "No way, you'll tell everyone.", friend: 2, react: "...Fair. I absolutely would." },
        { text: "Tyler, then honestly you.", friend: 5, romance: 3, react: "Me?! Okay this is going in the diary." },
        { text: "Ranking people is kind of gross.", friend: -2, kindness: 2, react: "Ugh, fine. You're no fun." },
      ] },
      { line: "I'm thinking of starting an anonymous gossip account. Thoughts?", replies: [
        { text: "That's going to blow up. Do it.", friend: 5, drama: 4, react: "I KNEW you'd get it." },
        { text: "That's going to hurt people.", friend: -3, kindness: 3, react: "Okay, okay, Mom. Maybe." },
        { text: "Can I be your source?", friend: 6, drama: 6, set: { jas_source: true }, react: "Partners in crime. I love it." },
      ] },
    ],
  },
  {
    id: "ethan", name: "Ethan Park", first: "Ethan", clique: "brains",
    vibe: "Robotics club captain. Sarcastic, brilliant, secretly the most loyal friend you'll ever have.",
    look: { build: "m", height: 1.75, skin: SKIN.olive, hair: 0x15110e, hairStyle: "short", eyes: 0x2a1a10, top: 0x7c7f86, pants: 0x3c3a36, shoes: 0x3a2a20, glasses: true },
    hangout: { bg: "arcade", place: "the arcade" }, club: { name: "robotics club", bg: "bedroom" }, banter: true,
    greet: ["Oh, thank god. A human with a functioning brain.", "Hey. Statistically, you're having an okay day.", "If you're here to copy my homework, the answer's no."],
    flirtYes: "I... have no data for this situation. But I don't hate it.", flirtNo: "That's... a joke, right? Haha. Right.",
    hangYes: "Arcade. I will destroy you at air hockey.", hangNo: "Robot competition prep. It's life or death. Mostly death.",
    dateYes: "Wait. Like a real date? Okay. Yes. I'll make a spreadsheet.", dateNo: "I think we're better as friends. My heart rate agrees.",
    roast: "Wow. Weak. I'll give it a 4 out of 10.", compliment: "Huh. I'm writing that down for bad days.",
    topics: [
      { line: "Our robot caught fire during testing. Small fire. Medium fire.", replies: [
        { text: "Was anyone hurt?!", friend: 4, kindness: 2, react: "Only my pride. And Mr. Harris's eyebrows." },
        { text: "That's the most interesting thing to happen here all year.", friend: 6, react: "RIGHT? Finally someone appreciates science." },
        { text: "Nerd problems.", friend: -3, react: "Says the person who needs a calculator for tips." },
      ] },
      { line: "Sophia keeps beating me in chem by one point. ONE. I'm losing my mind.", replies: [
        { text: "Want to study together? I'll quiz you.", friend: 6, react: "You'd do that? Okay. You're officially my favorite." },
        { text: "Just sabotage her lab.", friend: 2, kindness: -3, react: "Tempting. Evil. But tempting." },
        { text: "Maybe ask her to study with you.", friend: 3, react: "With the enemy? ...Actually, that's genius." },
      ] },
      { line: "Do you ever feel like everybody else got a manual for high school and we didn't?", replies: [
        { text: "Every single day.", friend: 6, react: "Okay good. I thought it was just me." },
        { text: "Nah, I've got this figured out.", friend: -1, popularity: 1, react: "Teach me your ways, oh wise one." },
        { text: "We could write our own manual.", friend: 5, react: "Chapter one: Avoid Jake Miller at all costs." },
      ] },
    ],
  },
  {
    id: "chloe", name: "Chloe Bennett", first: "Chloe", clique: "creatives",
    vibe: "Quiet painter with cherry-red hair. Notices everything. Hard to know, worth it.",
    look: { build: "f", height: 1.63, skin: SKIN.fair, hair: 0xa01e28, hairStyle: "bob", eyes: 0x3a5a3a, top: 0x8a2c2c, pants: 0x222222, shoes: 0x1a1a1a },
    hangout: { bg: "park", place: "the park" }, club: { name: "art club", bg: "park" },
    greet: ["Hey, you. I was hoping I'd see you.", "Oh. Hi.", "..."],
    flirtYes: "*smiles into her sleeve* You're kind of trouble, you know that?", flirtNo: "Um. I'm not... sorry.",
    hangYes: "I'm sketching in the park later. You can come. Just don't look until it's done.", hangNo: "I need some alone time today. Sorry.",
    dateYes: "...Yeah. I'd really like that.", dateNo: "I don't think I'm ready. Sorry.",
    roast: "Okay. I'll just... go.", compliment: "Oh. Nobody's ever said that. Thank you.",
    topics: [
      { line: "I'm entering a painting in the art show. It's kind of personal.", replies: [
        { text: "Can I see it?", friend: 5, romance: 3, react: "Maybe. If you promise to be honest." },
        { text: "I bet it's amazing.", friend: 4, react: "You haven't even seen it. But thanks." },
        { text: "Art shows are kind of pointless.", friend: -6, react: "Right. Okay." },
      ] },
      { line: "What song is stuck in your head right now?", replies: [
        { text: "Something sad and acoustic.", friend: 6, react: "Okay, you just got way more interesting." },
        { text: "Whatever's trending.", friend: 1, react: "Oh. Cool. That's... cool." },
        { text: "Your voice, actually.", romance: 5, react: "*turns red* That's so cheesy. ...Keep going." },
      ] },
      { line: "Maddie made fun of my hair again today.", replies: [
        { text: "Your hair is the best thing in this school.", friend: 5, romance: 3, react: "*laughs* Okay, that helped." },
        { text: "Want me to say something to her?", friend: 6, kindness: 3, react: "You'd do that? ...Maybe. Thank you." },
        { text: "Maybe dye it back?", friend: -6, react: "Wow. Never mind." },
      ] },
    ],
  },
  {
    id: "marcus", name: "Marcus Johnson", first: "Marcus", clique: "athletes",
    vibe: "Basketball star and full-time class clown. Turns every bad day into a bit.",
    look: { build: "m", height: 1.86, skin: SKIN.deep, hair: 0x0e0a08, hairStyle: "fade", eyes: 0x2a1a10, top: 0xe86a1c, pants: 0x2a2a2a, shoes: 0xf5f5f5 },
    hangout: { bg: "arcade", place: "the arcade" }, club: { name: "basketball open gym", bg: "field" }, banter: true,
    greet: ["THE LEGEND HAS ARRIVED. Everybody clap.", "Yo yo yo! What's good?", "Oh, it's you. Cool. Cool cool cool."],
    flirtYes: "Hold up, hold up. Did you just flirt with me? I'm telling my mom.", flirtNo: "Haha, you funny. Real funny.",
    hangYes: "Arcade, and loser buys pizza.", hangNo: "Got practice, my bad.",
    dateYes: "Bet. I'm wearing my good hoodie.", dateNo: "Nah, we're homies. Homies forever.",
    roast: "OHHHH! Okay! Okay! You got me! I'm gonna get you back though.", compliment: "Stop it. Keep going. No, stop. Keep going.",
    topics: [
      { line: "I'm thinking about pranking the whole school over the intercom. You in?", replies: [
        { text: "Absolutely. What's the plan?", friend: 6, drama: 3, react: "Step one: we need a duck. Don't ask." },
        { text: "We'll get detention.", friend: -2, react: "Detention's just a nap room with rules." },
        { text: "Only if I get to do the voice.", friend: 7, popularity: 2, react: "A true artist. Respect." },
      ] },
      { line: "Real talk... my grades are kinda bad. Coach says I might not play.", replies: [
        { text: "I'll help you study.", friend: 7, kindness: 3, react: "For real? Man, I owe you big." },
        { text: "Just copy Ethan's homework.", friend: 2, kindness: -2, react: "Ethan guards that thing like a dragon." },
        { text: "You'll figure it out.", friend: 1, react: "Yeah... hopefully." },
      ] },
      { line: "Who would win in a fight: Coach Dunn or a bear?", replies: [
        { text: "Coach Dunn. The bear runs away.", friend: 6, react: "EXACTLY. Bear's scared of the whistle." },
        { text: "The bear, obviously.", friend: 3, react: "You've never seen Coach on a Monday." },
        { text: "Why do you think about this?", friend: -1, react: "Because I'm a deep thinker, obviously." },
      ] },
    ],
  },
  {
    id: "riley", name: "Riley Thompson", first: "Riley", clique: "creatives",
    vibe: "Leather jacket, skips class, plays guitar. The mysterious one everyone wonders about.",
    look: { build: "m", height: 1.8, skin: SKIN.fair, hair: 0x101010, hairStyle: "messy", eyes: 0x8a8f96, top: 0x1c1c1c, pants: 0x1a1d24, shoes: 0x2a2018 },
    hangout: { bg: "park", place: "the old park" },
    greet: ["Hey. You're... not like the rest of them.", "Sup.", "Not now."],
    flirtYes: "*small smirk* Careful. I might start liking you.", flirtNo: "Don't.",
    hangYes: "I know a spot where nobody bugs you. Meet me after school.", hangNo: "I don't really do 'hanging out.'",
    dateYes: "...Yeah. Okay. Don't make it a big thing.", dateNo: "I'm not good for anybody right now.",
    roast: "*shrugs* Heard worse.", compliment: "*looks away* ...Thanks.",
    topics: [
      { line: "Do you ever just want to leave? Like, get in a car and drive until you hit the ocean?", replies: [
        { text: "All the time.", friend: 5, romance: 3, react: "Yeah. Maybe one day we will." },
        { text: "Not really. I like it here.", friend: -1, react: "Must be nice." },
        { text: "What are you running from?", friend: 4, kindness: 2, react: "...Long story. Maybe I'll tell you someday." },
      ] },
      { line: "I wrote a song. It's probably terrible.", replies: [
        { text: "Play it for me sometime.", friend: 5, romance: 4, react: "Maybe. If you don't laugh." },
        { text: "I bet it's great.", friend: 3, react: "You don't know that. But okay." },
        { text: "Is it about someone?", romance: 3, drama: 2, react: "*looks at you a second too long* ...Maybe." },
      ] },
      { line: "People think I'm trouble.", replies: [
        { text: "Are you?", friend: 3, romance: 2, react: "Only the fun kind." },
        { text: "I don't think you are.", friend: 6, react: "You'd be the first." },
        { text: "You kind of are, though.", friend: -3, react: "Yeah. I know." },
      ] },
    ],
  },
  {
    id: "sophia", name: "Sophia Nguyen", first: "Sophia", clique: "brains",
    vibe: "Student council, top of the class, running for president. Competitive to the bone.",
    look: { build: "f", height: 1.6, skin: SKIN.olive, hair: 0x0d0b0a, hairStyle: "ponytail", eyes: 0x2a1a10, top: 0x1f2c4f, pants: 0x2a2a2a, shoes: 0x111111, skirt: true },
    hangout: { bg: "diner", place: "the diner" }, club: { name: "student council", bg: "diner" },
    greet: ["{name}! Exactly who I wanted to see.", "Hi. I have four minutes. Go.", "Oh. You."],
    flirtYes: "Hm. I'm penciling you into my heart. In pen, actually.", flirtNo: "I don't have time for that. Literally. Check my planner.",
    hangYes: "Study session at the diner? It counts as fun if there are fries.", hangNo: "I'm double-booked. Triple, actually.",
    dateYes: "Okay. Yes. But I'm picking the restaurant.", dateNo: "No. Respectfully. No.",
    roast: "Interesting choice. Wrong, but interesting.", compliment: "Thank you. I work very hard at it.",
    topics: [
      { line: "Can I count on your vote for class president?", replies: [
        { text: "Of course. You'd be great.", friend: 6, react: "Thank you. I won't let you down." },
        { text: "Maybe I'll run against you.", friend: -6, drama: 4, react: "Oh. Well. Good luck. You'll need it." },
        { text: "What's in it for me?", friend: -2, popularity: 1, react: "A functioning student government. You're welcome." },
      ] },
      { line: "My parents want me to get into an Ivy. I haven't slept in three days.", replies: [
        { text: "Hey. You're allowed to rest.", friend: 6, kindness: 3, react: "...Nobody's said that to me before." },
        { text: "You'll get in. You're a machine.", friend: 2, react: "A machine that's running out of battery." },
        { text: "Ivies are overrated.", friend: -2, react: "Tell that to my mom." },
      ] },
      { line: "Ethan thinks he's better than me at chemistry. He's not.", replies: [
        { text: "You two should just date already.", friend: 3, drama: 3, react: "WHAT? No! ...Why would you say that?" },
        { text: "You're definitely better.", friend: 4, react: "Thank you. Finally, someone sees it." },
        { text: "He's actually really good.", friend: -2, react: "Hmph. Fine. He's... okay." },
      ] },
    ],
  },
  {
    id: "jake", name: "Jake Miller", first: "Jake", clique: "popular",
    vibe: "Linebacker, Tyler's best friend, and the school's resident bully. Something's off at home.",
    look: { build: "m", height: 1.85, skin: SKIN.light, hair: 0x7a5a3a, hairStyle: "buzz", eyes: 0x5a6a7a, top: 0x15151a, pants: 0x3a4250, shoes: 0x202020 },
    hangout: { bg: "field", place: "the field" }, club: { name: "weight room", bg: "field" }, banter: true,
    greet: ["Hey. You're alright, you know that?", "What do you want?", "Keep walking."],
    flirtYes: "...Huh. Didn't see that coming. Not mad about it.", flirtNo: "Get out of here, weirdo.",
    hangYes: "Fine. Field after practice. Don't be lame.", hangNo: "Nah.",
    dateYes: "Uh. Yeah. Okay. Don't tell the guys yet.", dateNo: "No way.",
    roast: "You wanna go? Say that again.", compliment: "...Whatever. Thanks.",
    topics: [
      { line: "Coach says I'm benched if I get one more detention. Like I care.", replies: [
        { text: "You clearly care.", friend: 4, react: "...Maybe. Don't tell anyone." },
        { text: "Then stop being a jerk.", friend: -5, kindness: 1, react: "Watch it." },
        { text: "Want help staying out of trouble?", friend: 6, kindness: 2, react: "*stares* ...Why would you help me?" },
      ] },
      { line: "That new girl Ava is so weird, right?", replies: [
        { text: "Yeah, super weird.", friend: 5, kindness: -4, react: "See? You get it." },
        { text: "She's nice. Leave her alone.", friend: -4, kindness: 3, react: "Whatever. Defend her then." },
        { text: "Why do you even care?", friend: 1, react: "I don't. Shut up." },
      ] },
      { line: "My dad didn't show up to my game. Again.", replies: [
        { text: "That's really messed up. I'm sorry.", friend: 7, kindness: 3, react: "...Yeah. Thanks. Don't make it weird." },
        { text: "So that's why you're so angry all the time.", friend: -3, react: "You don't know anything about me." },
        { text: "I'll come to the next one.", friend: 6, romance: 2, react: "You... would? Okay." },
      ] },
    ],
  },
  {
    id: "ava", name: "Ava Martinez", first: "Ava", clique: "loner",
    vibe: "The new transfer student. Sweet, nervous, and way funnier once she trusts you.",
    look: { build: "f", height: 1.6, skin: SKIN.light, hair: 0x4a2c1a, hairStyle: "braid", eyes: 0x5a3a20, top: 0xefe4d0, pants: 0x4a5a78, shoes: 0xf0f0f0 },
    hangout: { bg: "diner", place: "the diner" },
    greet: ["{name}! Hi! I saved you a spot.", "Oh, hi! Um, hi.", "...Oh. Hi."],
    flirtYes: "Oh! Um. Wow. *giggles* Okay. Yes. Hi.", flirtNo: "Oh, um... I think you're just being nice.",
    hangYes: "Really? Yes! I mean... yeah, sure, cool.", hangNo: "I have to help my mom at the store, sorry.",
    dateYes: "You want to go on a date. With me. ...YES. Sorry. Yes.", dateNo: "I... think we're just friends. But thank you!",
    roast: "Oh. Okay. *looks at the floor*", compliment: "Really? That's the nicest thing anyone's said since I moved here.",
    topics: [
      { line: "I still get lost going to chemistry. Is that bad?", replies: [
        { text: "I'll walk you there.", friend: 6, kindness: 3, react: "Really? Thank you so much!" },
        { text: "It's literally down the hall.", friend: -3, react: "Right. Sorry. I'll figure it out." },
        { text: "Me too, honestly.", friend: 5, react: "Oh thank god. We can be lost together." },
      ] },
      { line: "At my old school I had a best friend. Here I eat lunch alone.", replies: [
        { text: "Sit with me today.", friend: 8, kindness: 3, react: "Are you sure? ...Okay. Yes. Thank you." },
        { text: "It gets better. Promise.", friend: 4, react: "I hope so." },
        { text: "That's kind of sad.", friend: -2, react: "Yeah. I know." },
      ] },
      { line: "Jake keeps making fun of my accent.", replies: [
        { text: "Your accent is awesome. Ignore him.", friend: 5, react: "*smiles* Okay. I'll try." },
        { text: "I'll handle Jake.", friend: 6, kindness: 2, drama: 2, react: "Please be careful. He's huge." },
        { text: "Just try to fit in more.", friend: -5, kindness: -2, react: "Oh. Okay." },
      ] },
    ],
  },
  {
    id: "liam", name: "Liam Carter", first: "Liam", clique: "creatives",
    vibe: "Theater kid. Everything is a performance, and he'd want you in the front row.",
    look: { build: "m", height: 1.76, skin: SKIN.light, hair: 0x5c3a22, hairStyle: "curly", eyes: 0x6a4a2a, top: 0xc8961e, pants: 0x3a3a3a, shoes: 0x5a3a22 },
    hangout: { bg: "diner", place: "the diner" }, club: { name: "drama club", bg: "dance" }, banter: true,
    greet: ["*gasps* My muse has entered the room!", "Darling. Hello.", "Oh, it's the villain of my story."],
    flirtYes: "*fans himself* Somebody fetch my fainting couch.", flirtNo: "Darling, no. But I'm flattered, truly.",
    hangYes: "Come to rehearsal! You can be a tree. A very important tree.", hangNo: "I have rehearsal. And then a second rehearsal.",
    dateYes: "A date! This is the plot twist of the SEMESTER.", dateNo: "You're my best co-star, not my love interest.",
    roast: "*clutches chest* Brutal. Brilliant. I'm stealing it.", compliment: "Say it louder, for the people in the back.",
    topics: [
      { line: "Auditions for the spring musical are next week. You should try out!", replies: [
        { text: "Only if you coach me.", friend: 6, react: "Oh, it would be my HONOR." },
        { text: "I can't sing.", friend: 2, react: "Nobody here can. That's never stopped us." },
        { text: "Musicals are cringe.", friend: -6, react: "How DARE you. In MY hallway." },
      ] },
      { line: "Rate my outfit. Scale of one to iconic.", replies: [
        { text: "Iconic. Obviously.", friend: 5, react: "Correct. You may stay." },
        { text: "A solid seven.", friend: 3, react: "Honest. I respect honesty. It's a nine." },
        { text: "Is that a scarf or a blanket?", friend: 4, popularity: 1, react: "*laughs* It's a LIFESTYLE." },
      ] },
      { line: "Sometimes I think everyone only likes 'Liam the performer.' Not actual me.", replies: [
        { text: "I like actual you.", friend: 7, romance: 2, react: "...Okay, I need a minute. That was nice." },
        { text: "Then show people the real you.", friend: 5, kindness: 2, react: "Scariest role ever. But maybe." },
        { text: "Performer Liam is more fun.", friend: -3, react: "Right. Of course." },
      ] },
    ],
  },
  {
    id: "zoe", name: "Zoe Adams", first: "Zoe", clique: "athletes",
    vibe: "Soccer captain. Blunt, fearless, and allergic to fake people.",
    look: { build: "f", height: 1.7, skin: SKIN.light, hair: 0x8a6a42, hairStyle: "ponytail", eyes: 0x5a6a5a, top: 0x1d6a3a, sleeves: 0xf0f0f0, pants: 0x1d1d22, shoes: 0xf5f5f5 },
    hangout: { bg: "park", place: "the park" }, club: { name: "soccer practice", bg: "field" }, banter: true,
    greet: ["Hey! Finally, someone real.", "Sup. Make it quick.", "Oh great. You."],
    flirtYes: "Ha! Bold. I like bold.", flirtNo: "Nope. But points for guts.",
    hangYes: "Come kick a ball around at the park. Try to keep up.", hangNo: "Practice. Always practice.",
    dateYes: "Sure. But I'm not wearing a dress.", dateNo: "Nah. You're cool though.",
    roast: "Ha! Okay, you've got a mouth on you. Respect.", compliment: "Don't get sappy on me.",
    topics: [
      { line: "Maddie said soccer isn't a 'real' sport. I'm about to lose it.", replies: [
        { text: "Want me to back you up?", friend: 6, drama: 2, react: "Yes. Let's go. Right now." },
        { text: "Ignore her. She's just jealous.", friend: 4, react: "...Yeah. Probably." },
        { text: "Cheer's harder, honestly.", friend: -6, react: "Wow. Traitor." },
      ] },
      { line: "Race you to the end of the hall. Loser buys smoothies.", replies: [
        { text: "You're on!", friend: 6, popularity: 2, react: "Ha! You almost had me. Almost." },
        { text: "We'll get in trouble.", friend: -2, react: "Ugh. Fine, rule follower." },
        { text: "Only if you give me a head start.", friend: 3, react: "Five seconds. That's all you get." },
      ] },
      { line: "Everyone thinks I'm tough. Some days I just want to cry in the locker room.", replies: [
        { text: "You can be both, you know.", friend: 7, kindness: 3, react: "...Yeah. Thanks. Seriously." },
        { text: "You? Cry? No way.", friend: -2, react: "Right. Never mind." },
        { text: "I'll bring tissues and snacks.", friend: 6, react: "*laughs* You're a weirdo. A good one." },
      ] },
    ],
  },
];

export const TEACHERS: Teacher[] = [
  { id: "t_lopez", name: "Ms. Lopez", subject: "English", look: { build: "f", height: 1.64, skin: SKIN.tan, hair: 0x2a1a10, hairStyle: "curly", eyes: 0x3a2010, top: 0x7a1e2e, pants: 0x222222, shoes: 0x111111, glasses: true } },
  { id: "t_harris", name: "Mr. Harris", subject: "Chemistry", look: { build: "m", height: 1.78, skin: SKIN.light, hair: 0x9a9a9a, hairStyle: "short", eyes: 0x4a5a6a, top: 0xf4f4f4, pants: 0x3a3a3a, shoes: 0x111111, glasses: true } },
  { id: "t_patel", name: "Mrs. Patel", subject: "History", look: { build: "f", height: 1.6, skin: SKIN.brown, hair: 0x120c0a, hairStyle: "bun", eyes: 0x2a1a10, top: 0x1a7a7a, pants: 0x2a2a2a, shoes: 0x111111 } },
  { id: "t_chen", name: "Ms. Chen", subject: "Math", look: { build: "f", height: 1.62, skin: SKIN.olive, hair: 0x0a0808, hairStyle: "bob", eyes: 0x2a1a10, top: 0x3a3a40, pants: 0x2a2a2e, shoes: 0x111111 } },
  { id: "t_dunn", name: "Coach Dunn", subject: "Gym", look: { build: "m", height: 1.83, skin: SKIN.light, hair: 0x6a5a4a, hairStyle: "buzz", eyes: 0x4a5a6a, top: 0x1c2a52, pants: 0x2a2a2a, shoes: 0xf2f2f2 } },
  { id: "t_okafor", name: "Mr. Okafor", subject: "Art", look: { build: "m", height: 1.8, skin: SKIN.deep, hair: 0x0a0808, hairStyle: "short", eyes: 0x2a1a10, top: 0x5a7aa8, pants: 0x3a3a3a, shoes: 0x5a3a22, glasses: true } },
];

const BY_ID = new Map<string, { name: string; first: string }>([
  ...CAST.map((n) => [n.id, n] as const),
  ...TEACHERS.map((t) => [t.id, { name: t.name, first: t.name }] as const),
]);

export const npc = (id: string): NPC => {
  const n = CAST.find((c) => c.id === id);
  if (!n) throw new Error(`Unknown NPC ${id}`);
  return n;
};
export const npcName = (id: string): string => BY_ID.get(id)?.first ?? id;
export const fullName = (id: string): string => BY_ID.get(id)?.name ?? id;
export const portrait = (id: string): string => `${import.meta.env.BASE_URL}img/portraits/${id}.jpg`;
