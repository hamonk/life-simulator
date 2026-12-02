import type { GameState } from "./types";
import { npc, npcName, type Topic } from "./cast";
import { rel } from "./state";
import { pick } from "./dsl";

const friendly = (min: number) => (s: GameState, id?: string) => !!id && rel(s, id).friend >= min;

/** Extra per-person topics; deeper ones unlock as you get closer. Replies with `next` keep the conversation going. */
export const EXTRA_TOPICS: Record<string, Topic[]> = {
  maddie: [
    { id: "cheer", line: "Cheer tryouts for JV are next week and half these girls can't even do a cartwheel.", replies: [
      { text: "You'll whip them into shape.", friend: 4, react: "Obviously. It's a gift and a curse." },
      { text: "Maybe go easy on them?", friend: -1, kindness: 2, react: "Easy doesn't win trophies." },
      { text: "Can I try out?", friend: 3, popularity: 1, react: "...Show me a cartwheel. Right now. I'm serious.", next: { line: "*watches you* Okay. Not terrible. Why do you actually want to?", replies: [
        { text: "To hang out with you more.", friend: 4, romance: 4, react: "*flips her hair to hide a smile* That's the correct answer." },
        { text: "Popularity, honestly.", friend: 2, popularity: 2, react: "Finally, someone honest about it." },
      ] } },
    ] },
    { id: "mask", when: (s) => rel(s, "maddie").friend >= 20, line: "Can I tell you something? Everyone thinks I have it all together. My mom checks my weight every Sunday.", replies: [
      { text: "That's not okay. You know that, right?", friend: 8, kindness: 3, react: "...Nobody's ever said that out loud to me.", next: { line: "Please don't tell Jasmine. She'd post it by lunch.", replies: [
        { text: "I'd never. Your secret's safe.", friend: 6, set: { maddie_secret: true }, react: "*squeezes your arm* Okay. Okay. Thank you." },
        { text: "Maybe you should tell someone who can help.", friend: 4, kindness: 2, react: "Maybe. Not today. But maybe." },
      ] } },
      { text: "Everyone's mom is weird.", friend: -2, react: "Right. Forget it." },
    ] },
    { id: "crown", line: "I've won every crown this school has. Is it weird that it's never felt like enough?", replies: [
      { text: "What would feel like enough?", friend: 5, react: "...I don't know. That's the scary part." },
      { text: "Win more crowns, obviously.", friend: 3, popularity: 1, react: "*laughs* See, THAT'S why I keep you around." },
    ] },
  ],
  tyler: [
    { id: "scout", line: "A college scout is coming to the game. Coach says if I mess this up, it's over.", replies: [
      { text: "You won't. You're the best player here.", friend: 5, react: "Tell that to my hands at 2am." },
      { text: "Do you even want to play in college?", friend: 6, react: "...Nobody's asked me that. Ever.", next: { line: "Honestly? I want to study architecture. Is that dumb?", replies: [
        { text: "Not dumb at all. Do it.", friend: 7, kindness: 2, set: { tyler_dream: true }, react: "*stares at you* Okay. Maybe I will." },
        { text: "Football pays better.", friend: -2, react: "Yeah. That's what my dad says too." },
      ] } },
    ] },
    { id: "jake", when: friendly(15), line: "Jake's been sleeping in his truck. Don't tell anyone. I don't know what to do.", replies: [
      { text: "We should tell a counselor.", friend: 6, kindness: 4, set: { jake_help: true }, react: "Yeah. You're right. Will you come with me?" },
      { text: "Let him crash at your place.", friend: 5, kindness: 2, react: "My parents would freak. ...But maybe." },
      { text: "That's his problem.", friend: -8, kindness: -3, react: "He's my best friend. It's my problem too." },
    ] },
    { id: "music", line: "Don't laugh. I've been learning piano. It calms me down before games.", replies: [
      { text: "That's actually really cool.", friend: 5, romance: 2, react: "You think? Okay. Maybe I'll play for you sometime." },
      { text: "*laughs* The quarterback plays piano?", friend: -3, react: "And now you see why I don't tell people." },
    ] },
  ],
  jasmine: [
    { id: "scoop", line: "Okay, I have tea. Huge tea. But it costs one piece of tea in return.", replies: [
      { text: "Fine. Marcus has a secret crush on Zoe.", friend: 6, drama: 4, set: { jas_source: true }, react: "I KNEW IT. Okay, your turn's paid. Ethan got rejected from a coding camp and cried in the bathroom." },
      { text: "I don't trade gossip.", friend: -2, kindness: 2, react: "Ugh, a saint. Fine. You get nothing." },
      { text: "Make something up. I'll believe it.", friend: 3, react: "*cackles* Oh, I like you." },
    ] },
    { id: "lonely", when: friendly(20), line: "Real talk? Everyone tells me things but nobody actually calls me just to hang out.", replies: [
      { text: "I'll call you. Tonight.", friend: 8, kindness: 2, react: "...You better. I'll know if you don't. I know everything." },
      { text: "Maybe stop spreading their secrets?", friend: 2, kindness: 1, react: "*winces* Okay. Fair. That stung. But fair." },
    ] },
    { id: "podcast", line: "I'm starting a podcast. 'Hallway Confidential.' You'd be my first guest.", replies: [
      { text: "I'm in. Let's go.", friend: 5, popularity: 2, drama: 2, react: "Episode one: you. I'll bring the good mic." },
      { text: "Absolutely not.", friend: -1, react: "You'll come around. They always do." },
    ] },
  ],
  ethan: [
    { id: "robot", line: "Our robot is named Gary. Gary is on fire. Not metaphorically.", replies: [
      { text: "Can I help rebuild Gary?", friend: 6, react: "You'd do that for Gary? Okay. Bring snacks and no fear.", next: { line: "Hold this wire. Don't touch the red one. ...Why are you touching the red one?", replies: [
        { text: "It looked lonely.", friend: 5, react: "*sparks fly* Gary lives! Through no fault of yours." },
        { text: "Sorry! Sorry!", friend: 2, react: "It's fine. Gary forgives you. I'm still deciding." },
      ] } },
      { text: "Rest in peace, Gary.", friend: 3, react: "Gary isn't dead. Gary is resting. Angrily." },
    ] },
    { id: "camp", when: friendly(20), line: "I got rejected from the coding camp I've wanted since I was ten. I haven't told my parents.", replies: [
      { text: "Their loss. Seriously.", friend: 6, kindness: 2, react: "You'd say that even if it wasn't true. ...Thanks." },
      { text: "Want help telling them?", friend: 8, kindness: 3, react: "Would you... actually come over? They like you." },
    ] },
    { id: "game", line: "Settle this. Best video game of all time. Wrong answers get blocked.", replies: [
      { text: "Minecraft.", friend: 2, react: "Acceptable. Boring, but acceptable." },
      { text: "Anything with a good story.", friend: 4, react: "Okay, you're officially smarter than half this school." },
      { text: "I don't really play games.", friend: -1, react: "I'm going to pretend you didn't say that." },
    ] },
  ],
  chloe: [
    { id: "show", line: "Mr. Okafor wants me to enter the regional art show. I keep almost saying no.", replies: [
      { text: "Say yes. I'll be there.", friend: 6, romance: 2, react: "You'd come? ...Okay. That changes things." },
      { text: "What are you scared of?", friend: 5, react: "That people will see what I actually think about. That's what art is." },
    ] },
    { id: "sketch", when: friendly(15), line: "*flips her sketchbook shut too fast* You didn't see that.", replies: [
      { text: "Was that... me?", romance: 4, drama: 1, react: "*turns red* It's a study. Of light. You happened to be in the light." },
      { text: "I didn't see anything.", friend: 4, react: "*relieved* Thank you." },
    ] },
    { id: "colors", line: "If you were a color, you'd be... hm. Give me a second.", replies: [
      { text: "Gold, obviously.", friend: 2, react: "Nope. Too obvious. You're more of a late-afternoon orange." },
      { text: "What color are you?", friend: 4, react: "Gray-blue. Like a storm that never quite starts." },
    ] },
  ],
  marcus: [
    { id: "bit", line: "I'm going to do the morning announcements as a pirate tomorrow. Need a first mate.", replies: [
      { text: "Aye aye, captain.", friend: 6, popularity: 2, react: "THAT'S what I'm talking about. Bring an eyepatch." },
      { text: "You're going to get suspended.", friend: -1, react: "Suspended in GLORY." },
    ] },
    { id: "real", when: friendly(20), line: "You ever feel like if you stop joking for one second, everyone will see you're not okay?", replies: [
      { text: "Every day. You can stop around me.", friend: 9, kindness: 3, react: "*long breath* ...Okay. Thanks, man. Just... thanks." },
      { text: "You? Not okay? Come on.", friend: -2, react: "*laughs* Yeah. Kidding. Obviously." },
    ] },
    { id: "zoe", line: "Hypothetically. If someone liked Zoe. How would someone tell Zoe without Zoe killing someone?", replies: [
      { text: "Challenge her to one-on-one. Lose on purpose.", friend: 5, react: "She'd KNOW. ...Okay, but what if I lose by accident? Which I would." },
      { text: "Just tell her. She hates games.", friend: 4, set: { marcus_zoe: true }, react: "You're right. Oh no, you're right." },
    ] },
  ],
  riley: [
    { id: "home", when: friendly(20), line: "My dad sold my guitar last night. Said it was a waste of time.", replies: [
      { text: "That's awful. Use mine whenever.", friend: 8, kindness: 3, react: "...You'd do that? Nobody does stuff like that for me." },
      { text: "We'll get it back. Which pawn shop?", friend: 7, drama: 2, set: { riley_guitar: true }, react: "*half smile* You're kind of crazy. Okay. Pine Street." },
    ] },
    { id: "lyrics", line: "Give me a word. Any word. I'm stuck on this song.", replies: [
      { text: "Midnight.", friend: 3, react: "Cliché. ...But it works. Annoying." },
      { text: "Hallways.", friend: 4, react: "*writes it down* Hallways. Yeah. That's the song." },
      { text: "Your name.", romance: 4, react: "*stops writing* ...Careful." },
    ] },
    { id: "skip", line: "If you could skip one class forever, which one?", replies: [
      { text: "Math. Every time.", friend: 3, react: "Ms. Chen would hunt you down personally." },
      { text: "None. I kind of like school.", friend: 1, react: "Huh. Weird. But I believe you." },
    ] },
  ],
  sophia: [
    { id: "plan", line: "I have a ten-year plan. Do you want to see it? It's laminated.", replies: [
      { text: "Show me everything.", friend: 5, react: "Finally. Step one: valedictorian. Step forty: Supreme Court." },
      { text: "What if the plan changes?", friend: 3, react: "*genuinely horrified* It won't. ...It can't. Right?" },
    ] },
    { id: "tired", when: friendly(20), line: "I slept three hours. I don't remember the last time I did something just for fun.", replies: [
      { text: "Then today we're doing something dumb. Together.", friend: 8, romance: 2, react: "*small laugh* Dumb how? I need a schedule. ...Fine. No schedule." },
      { text: "That sounds lonely.", friend: 5, kindness: 2, react: "It is. Thanks for noticing." },
    ] },
    { id: "rival", line: "Ethan beat me on the physics test by ONE point. I'm normal about it.", replies: [
      { text: "You're clearly not.", friend: 3, react: "I am SO normal. I've only thought about it 400 times." },
      { text: "Next time, you'll crush him.", friend: 5, react: "I will. And I'll be gracious about it. Mostly." },
    ] },
  ],
  jake: [
    { id: "lift", line: "You lift? You look like you don't lift.", replies: [
      { text: "Teach me, then.", friend: 5, react: "*surprised* ...Really? Okay. Weight room, after school. Don't cry." },
      { text: "At least I can read.", friend: -6, drama: 2, react: "*steps closer* Say that again." },
    ] },
    { id: "dad", when: friendly(10), line: "My dad came to practice drunk yesterday. Everyone saw. Don't say you're sorry.", replies: [
      { text: "I won't. Want to get out of here for a bit?", friend: 8, kindness: 2, react: "*nods* Yeah. Yeah, okay." },
      { text: "That explains a lot about you.", friend: -6, react: "*jaw tight* Yeah. Thanks for that." },
    ] },
    { id: "ava", when: (s) => !!s.flags.helped_ava, line: "Does the new girl hate me? ...Not that I care.", replies: [
      { text: "You could apologize.", friend: 4, kindness: 2, set: { jake_apology_idea: true }, react: "Me? Apologize? ...How would I even do that?" },
      { text: "Yeah. She does.", friend: -1, react: "Cool. Whatever. Good." },
    ] },
  ],
  ava: [
    { id: "old", line: "At my old school I was on the debate team. Here I can barely order lunch without panicking.", replies: [
      { text: "Debate? You should argue with Sophia.", friend: 5, react: "*laughs* She'd destroy me. ...Or would she?" },
      { text: "You're doing great. Seriously.", friend: 6, kindness: 2, react: "You're just saying that. But please keep saying that." },
    ] },
    { id: "secret", when: friendly(25), line: "Can I tell you a secret? I moved because my parents split up. I'm living with my abuela.", replies: [
      { text: "Thank you for telling me. How are you doing with it?", friend: 8, kindness: 3, react: "Better since I met you. That's not a joke." },
      { text: "My family's a mess too.", friend: 6, react: "Really? ...Okay, I feel less alone now." },
    ] },
    { id: "joke", line: "Why did the scarecrow win an award? ...Because he was outstanding in his field. I'm sorry.", replies: [
      { text: "*groan* That was terrible. Tell another.", friend: 6, react: "Okay, what do you call a fake noodle? An IMPASTA." },
      { text: "*laugh* Ava, that's so bad.", friend: 4, react: "I know! I've been saving it all week!" },
    ] },
  ],
  liam: [
    { id: "audition", line: "Auditions for the spring musical are Friday. Run lines with me? You'd be the love interest.", replies: [
      { text: "*dramatically* Wherefore art thou, Liam?", friend: 6, popularity: 1, react: "OH, a natural! I'm getting chills!" },
      { text: "I'll be the tree in the background.", friend: 3, react: "Every great show needs a committed tree." },
    ] },
    { id: "out", when: friendly(20), line: "My parents still think theater is a 'phase.' It's been a phase for twelve years.", replies: [
      { text: "Then make it the best phase ever.", friend: 7, react: "*clutches heart* I'm putting that on a poster." },
      { text: "Have you shown them how good you are?", friend: 5, react: "...No. They've never come to a show. Maybe you could come too?" },
    ] },
    { id: "fame", line: "When I'm famous, I'm thanking you in my speech. Unless you wrong me.", replies: [
      { text: "I'd never wrong you.", friend: 4, react: "That's what they all say in act one." },
      { text: "Thank me first.", friend: 3, react: "Bold. I'll consider it." },
    ] },
  ],
  zoe: [
    { id: "captain", line: "Coach wants me to cut two freshmen from the team. They're trying so hard.", replies: [
      { text: "Fight for them. You're captain.", friend: 6, kindness: 2, react: "Yeah. Yeah, I will. Thanks for pushing me." },
      { text: "That's sports. Cut them.", friend: -2, react: "Wow. Cold. ...You're not wrong, but cold." },
    ] },
    { id: "marcus", when: (s) => !!s.flags.marcus_zoe, line: "Marcus keeps 'accidentally' showing up at my practices. What's his deal?", replies: [
      { text: "He likes you. Like, LIKES you.", friend: 4, drama: 2, react: "*stops dead* ...Shut up. Seriously? ...Huh." },
      { text: "No idea.", friend: 1, react: "Weird. Whatever. Pass me the ball." },
    ] },
    { id: "scholar", when: friendly(20), line: "If I don't get a soccer scholarship, I can't afford college. That's it. That's the whole plan.", replies: [
      { text: "Then we make sure scouts see you.", friend: 8, react: "*fist bump* Okay. Team effort." },
      { text: "There are other ways. I'll help you look.", friend: 6, kindness: 2, react: "...I didn't know I needed to hear that." },
    ] },
  ],
};

/** Shared topics anyone can raise, checked against what's actually going on so they never contradict the story. */
export function SHARED_TOPICS(id: string): Topic[] {
  const name = npc(id).first;
  return [
    { id: "s_crush", when: (s) => !s.dating && s.day % 10 >= 3 && rel(s, id).friend >= 10, line: "Okay, real question. Do you like anyone right now?", replies: [
      { text: "Maybe. Why?", romance: 2, drama: 1, react: "No reason. *very obviously a reason*" },
      { text: "Not really.", react: "Hm. Boring. But okay." },
      { text: "You, maybe.", romance: 5, drama: 2, react: "*stares* You can't just SAY that. ...Say it again." },
    ] },
    { id: "s_couple", when: (s) => !!s.dating && s.dating !== id, line: `So... you and ${"{partner}"}. How's that going?`, replies: [
      { text: "Really good, honestly.", friend: 2, react: "Ugh, cute. I'm happy for you. Mostly." },
      { text: "It's complicated.", drama: 2, react: "Complicated? Oh, I need details." },
      { text: "Why, are you jealous?", drama: 2, react: "*rolls eyes* In your dreams." },
    ] },
    { id: "s_year", line: "Can you believe we're {year}s? Feels like yesterday we were lost looking for the gym.", replies: [
      { text: "Time's going way too fast.", friend: 3, react: "Right? Blink and we're old." },
      { text: "Honestly, it can't go fast enough.", friend: 1, react: "Ha. Fair." },
    ] },
    { id: "s_weekend", when: (s) => s.day % 5 === 4 || s.day % 5 === 0, line: "Any big weekend plans?", replies: [
      { text: "Nothing yet. Got ideas?", friend: 3, react: "Maybe. Stay tuned." },
      { text: "Sleeping for 48 hours.", friend: 2, react: "Honestly? Goals." },
    ] },
    { id: "s_teacher", line: "Which teacher do you think secretly hates us the most?", replies: [
      { text: "Ms. Chen. No contest.", friend: 2, react: "She smiled once. I think it was a mistake." },
      { text: "Coach Dunn. He yells for fun.", friend: 2, react: "That man has never used an indoor voice." },
      { text: "They all love me, actually.", friend: 1, react: "*squints* Teacher's pet." },
    ] },
    { id: "s_after", when: (s) => s.semestersDone > 0 || s.year === "senior", line: `What do you think you'll be doing after all this? ${name} wants to know.`, replies: [
      { text: "No idea. That's terrifying.", friend: 3, react: "Same. Let's be terrified together." },
      { text: "Something big. You'll see.", friend: 2, popularity: 1, react: "I believe it, actually." },
    ] },
  ];
}

/** Topics only for the person you're dating, so a partner never asks who you like. */
export function COUPLE_TOPICS(id: string): Topic[] {
  const list: Topic[] = [
    { id: "c_us", line: "Do you ever think about how we almost didn't happen?", replies: [
      { text: "All the time. Glad we did.", romance: 4, react: "*smiles* Me too. A lot." },
      { text: "We were always going to happen.", romance: 5, react: "Okay, that's the cheesiest thing anyone's ever said. I love it." },
    ] },
    { id: "c_jealous", when: (s) => !!s.flags.flirted_while_dating, line: "People are saying you were flirting with someone. Is that true?", replies: [
      { text: "It meant nothing. I'm sorry.", friend: 2, romance: 2, set: { flirted_while_dating: false }, react: "...Okay. Just don't make me feel like that again." },
      { text: "Since when do you listen to rumors?", friend: -3, romance: -4, drama: 3, react: "Since they kept being about you." },
    ] },
    { id: "c_meet", line: "My parents want to meet you. Like, officially. Dinner.", replies: [
      { text: "I'll bring flowers. And charm.", romance: 4, react: "My mom is going to adore you. My dad, we'll see." },
      { text: "Isn't that kind of soon?", romance: -2, react: "Oh. Yeah. No, you're right. Forget it." },
    ] },
    { id: "c_song", line: "What's our song? We need a song. Every couple has a song.", replies: [
      { text: "Whatever was playing when we first talked.", romance: 4, react: "That was the cafeteria microwave beeping." },
      { text: "You pick. I trust you.", romance: 3, react: "Dangerous. I have chaotic taste." },
    ] },
    { id: "c_future", when: (s) => s.year === "senior" || s.year === "junior", line: "What happens to us after graduation?", replies: [
      { text: "We figure it out together.", romance: 5, react: "Together. Okay. I like that answer." },
      { text: "Let's not think about it yet.", romance: 1, react: "Yeah. Let's just have now." },
    ] },
  ];
  return list.map((t) => ({ ...t, when: (s: GameState) => s.dating === id && (!t.when || t.when(s)) }));
}

export function MOODS(s: GameState, id: string): string {
  const r = rel(s, id);
  if (s.dating === id) return pick(["Better now that you're here. Honestly.", "Tired. But you're kind of my favorite part of the day."], s.day);
  if (r.friend <= -15) return "Why do you care? ...Fine. Not great. Happy?";
  const per: Record<string, string[]> = {
    maddie: ["Exhausted. Being perfect is a full-time job.", "Fine. Jasmine is being weird. Don't ask."],
    tyler: ["Coach has us running suicides at 6am. I can't feel my legs.", "Honestly? Kind of lonely, for a guy everyone knows."],
    jasmine: ["Thriving. Three people texted me secrets before first period.", "Low-key bored. Nobody's done anything scandalous in like an HOUR."],
    ethan: ["Running on two energy drinks and spite.", "Good, actually. Gary the robot moved forward six inches today."],
    chloe: ["Quiet. My head's full of colors today.", "I didn't sleep. I painted until 3am. Worth it."],
    marcus: ["Living my best life. Ask me why. Actually don't.", "Coach benched me for the pirate thing. Worth it."],
    riley: ["Same as always. Just getting through it.", "Better. Wrote something good last night."],
    sophia: ["I have four tests and a council meeting. I'm 'fine.'", "Honestly? Stressed. But thank you for asking. People don't."],
    jake: ["Don't ask. ...Bad night. Whatever.", "Alright. Hit a new bench max. That's something."],
    ava: ["Better than last week! I ordered lunch without stuttering.", "Kind of homesick. But this helps."],
    liam: ["I am a tortured artist today. It's going wonderfully.", "Nervous. Auditions are soon and I've memorized EVERYTHING."],
    zoe: ["Sore. Good sore. We won scrimmage.", "Annoyed. Maddie's been talking trash again."],
  };
  return pick(per[id] ?? ["Not bad. You?"], s.day + s.phase);
}

export const partnerName = (s: GameState) => (s.dating ? npcName(s.dating) : "");
