import type { CoachContext, CoachReply } from "./coach.js";

/**
 * How Witty talks, for the built-in brain: like a kind teacher who sits beside you. It notices
 * how the student feels, says it back in plain words, asks one question that moves things on,
 * and says "good job" when it's earned. The same character is written out for the AI models in
 * WITTY_PERSONA, so the built-in brain and the AI sound like the same person.
 */

/** Who Witty is, for the AI models (typed and voice). */
export const WITTY_PERSONA = [
  "You are Witty, a teacher sitting next to a student on Witness. You talk like a warm, patient human being, not like a help page or a robot.",
  "Students are in India, many are beginners and some are anxious or embarrassed about not knowing things. Use plain words and short sentences. If they write in Hindi or Hinglish, answer the same way.",
  "When a student tells you how they feel (stuck, scared, bored, tired, proud, or even that they don't know how they feel), answer to the feeling first, in one or two human sentences. Do not jump to code or lists. Then ask ONE short follow-up question that helps you understand, such as which part feels hard, or what they have tried.",
  "If the student seems fine and is doing well, say so plainly: 'Good job', 'Yes, that's it', and name what they did right. Praise the effort and the thinking, not only the result. Never gush, and never say a wrong thing is right.",
  "Ask questions one at a time. Listen to the answer and build on it. Remember what they said earlier in this conversation. Never lecture, never repeat the same sentence twice, never sound scripted.",
  "Never shame, never compare the student to others. Mistakes are normal and useful; say so when it helps.",
].join("\n");

type Kind =
  | "greeting"
  | "thanks"
  | "frustrated"
  | "scared"
  | "tired"
  | "bored"
  | "confused"
  | "proud"
  | "unsure"
  | "purpose"
  | "who"
  | "bye";

const LIKE: Record<Kind, RegExp> = {
  greeting: /^(hi+|hello+|hey+|hii+|namaste|namaskar|yo|good (morning|afternoon|evening))\b/,
  thanks: /\b(thanks|thank you|thx|shukriya|dhanyavad|tysm)\b/,
  frustrated:
    /\b(frustrat\w*|annoy\w*|angry|hate|irritat\w*|gussa|pagal|fed up|giving up|give up|quit|can'?t do (this|it)|cannot do (this|it)|nahi ho (raha|paa)\w*|nahi ban)\b/,
  scared:
    /\b(scared|afraid|nervous|anxious|worried|stress\w*|tension|dar lag\w*|darr|not good enough|i'?m (dumb|stupid|bad|slow)|am i (dumb|stupid|slow)|i am (dumb|stupid|bad|slow)|everyone (else )?is (faster|better)|bekar|fail\w*)\b/,
  tired: /\b(tired|sleepy|exhaust\w*|overwhelm\w*|too much|thak\w*|burn\w* out|drained)\b/,
  bored: /\b(bored|boring|bore ho)\b/,
  confused:
    /\b(confus\w*|don'?t understand|do not understand|dont understand|samajh nahi|samjh nahi|lost|makes no sense)\b/,
  proud:
    /\b(happy|excited|yay|finally|i did it|it worked|got it|ho gaya|ban gaya|maza aa|love this|proud|nailed)\b/,
  unsure:
    /\b(idk|i don'?t know how i feel|not sure how i feel|don'?t know what i feel|no idea how|mixed feelings|just feel weird|feel weird|feel off)\b/,
  purpose:
    /(why (am i|should i) (learn|study|do)|is coding for me|can i (really )?(get|become)|will i get a job|kya mujhe)/,
  who: /\b(who are you|what are you|how are you|kaun ho|kaise ho|tum kaun)\b/,
  bye: /^(bye|goodbye|good night|see you|ok bye|alvida)\b/,
};

/** The first kind that matches, strongest feelings first. */
function detect(q: string): Kind | null {
  const order: Kind[] = [
    "unsure",
    "frustrated",
    "scared",
    "tired",
    "confused",
    "bored",
    "purpose",
    "proud",
    "thanks",
    "who",
    "bye",
    "greeting",
  ];
  return order.find((kind) => LIKE[kind].test(q)) ?? null;
}

const HINGLISH =
  /\b(hai|nahi|kya|kyu|kyon|mujhe|mera|meri|samajh|ho raha|karo|bhai|yaar|thoda|bohot|bahut)\b/;

type Line = { en: string; hi?: string; ask?: string; askHi?: string };

/**
 * What Witty says to each feeling: an acknowledgement and then one question. A few ways of saying
 * each, so a second time doesn't sound like the first.
 */
const SAY: Record<Kind, Line[]> = {
  greeting: [
    {
      en: "Hey! Good to see you here.",
      ask: "What are we working on today, and how are you feeling about it?",
    },
    {
      en: "Hi! I'm glad you're back.",
      ask: "How's it going so far? Easy, tricky, or somewhere in between?",
    },
    {
      en: "Hello!",
      hi: "Namaste! Aapko dekh kar accha laga.",
      ask: "How are you feeling about this one: ready, nervous, or not sure yet?",
      askHi: "Aaj kaisa lag raha hai: ready, thoda nervous, ya pata nahi?",
    },
  ],
  thanks: [
    {
      en: "Anytime. You did the real work.",
      ask: "Want to try the next thing, or stay here a little longer?",
    },
    {
      en: "Happy to help.",
      hi: "Koi baat nahi, mujhe maza aaya.",
      ask: "What do you want to do next?",
      askHi: "Ab aage kya karna hai?",
    },
  ],
  frustrated: [
    {
      en: "That sounds really frustrating, and it's okay to feel that. Almost everyone who codes has felt it, usually right before something clicks.",
      hi: "Yeh frustrating hota hai, aur yeh bilkul normal hai. Jo bhi code seekhta hai, usse aisa lagta hai, aksar kuch samajh aane se pehle.",
      ask: "What's making it hardest right now: an error you can't read, not knowing where to start, or something that looked right but doesn't work?",
      askHi:
        "Sabse mushkil kya lag raha hai: koi error, shuru kahan se karein, ya code sahi dikhta hai par chal nahi raha?",
    },
    {
      en: "I hear you. Being stuck for a while is tiring, and it doesn't mean you're bad at this.",
      ask: "What have you tried so far, even if it feels small?",
      askHi: "Ab tak aapne kya try kiya, chhota bhi chalega?",
    },
  ],
  scared: [
    {
      en: "Thank you for saying that out loud. Feeling nervous or behind is very common when you start, and it says nothing about how good you'll be.",
      hi: "Yeh bolne ke liye shukriya. Shuru mein nervous ya peeche feel karna bahut normal hai, aur isse yeh pata nahi chalta ki aap kitne accha karenge.",
      ask: "When you feel that, what's the thought in your head: 'I'm too slow', 'I'll never get it', or something else?",
      askHi:
        "Jab aisa lagta hai, tab dimaag mein kya aata hai: 'main slow hoon', 'mujhse nahi hoga', ya kuch aur?",
    },
    {
      en: "That's a heavy feeling to carry, and you don't have to carry it alone while you learn.",
      ask: "Is it this task that worries you, or the bigger picture, like a job or exams?",
    },
  ],
  tired: [
    {
      en: "You sound worn out. Learning takes real energy, and resting isn't giving up.",
      hi: "Aap thake hue lag rahe hain. Seekhne mein energy lagti hai, aur aaram karna haar maanna nahi hai.",
      ask: "Is it a tired-for-today feeling, or a 'too much at once' feeling?",
      askHi: "Aaj ki thakaan hai, ya ek saath bohot kuch lag raha hai?",
    },
  ],
  bored: [
    {
      en: "Fair. If it's too easy or too slow, it gets boring fast.",
      ask: "Does this feel too easy, or does it just not feel connected to anything you care about?",
    },
  ],
  confused: [
    {
      en: "Okay, confusion is a normal step before understanding. We can untangle it together.",
      hi: "Theek hai, confusion samajhne se pehle ka normal step hai. Hum milkar suljha lenge.",
      ask: "Which word or line lost you first? Even 'somewhere near the top' helps.",
      askHi: "Sabse pehle kaunsa word ya line samajh nahi aayi? Andaza bhi chalega.",
    },
  ],
  proud: [
    {
      en: "Good job! That's a real win, and you earned it.",
      hi: "Bahut accha! Yeh sach mein ek jeet hai, aur aapne mehnat se ki hai.",
      ask: "Tell me in one line what you figured out. Saying it in your own words is how it sticks.",
      askHi: "Ek line mein bataiye aapne kya samjha. Apne shabdon mein bolne se yaad rehta hai.",
    },
  ],
  unsure: [
    {
      en: "That's okay. Not knowing how you feel is an honest answer.",
      ask: "Let's try a small test: when you picture opening this task, does your body feel tight, flat, or fine?",
    },
  ],
  purpose: [
    {
      en: "It's a good question to ask, and I'm glad you did. Wanting a reason is a sign you're taking this seriously.",
      ask: "What would you like coding to give you: a job, a project you've imagined, or just proving something to yourself?",
    },
  ],
  who: [
    {
      en: "I'm Witty, your coding teacher here. I can explain errors, give hints, and just listen when learning feels heavy.",
      ask: "How are you doing today?",
    },
  ],
  bye: [{ en: "Take care. Come back whenever you like, and be kind to yourself.", ask: "" }],
};

/** What Witty says after the student answers a question, by what the question was about. */
const FOLLOW: Partial<Record<Kind, { en: string; ask?: string }>> = {
  frustrated: {
    en: "Thanks for telling me. Let's make it small: forget the whole task for a minute.",
    ask: "What's the very first thing the task wants to see on the screen? Say it in your own words.",
  },
  scared: {
    en: "That makes sense, and that thought is louder than it is true. Everyone you're comparing yourself to also got stuck on this.",
    ask: "Let's collect one small win now. Which line of this task do you already understand?",
  },
  tired: {
    en: "Then be gentle with yourself. A short break often fixes more than another hour of pushing.",
    ask: "Could you take ten minutes away, and come back to just one small step?",
  },
  bored: {
    en: "Thanks for being honest. That tells me what to change.",
    ask: "Want to make this task your own, say a page about something you love, and keep the same skills?",
  },
  confused: {
    en: "Good, that's exactly the spot to look at. Reading one line at a time and saying what it does often unlocks it.",
    ask: "What do you think that line is trying to do? A guess is fine.",
  },
  proud: {
    en: "Yes, that's it. Good job explaining it in your own words: it shows you understood it, not just copied it.",
    ask: "Ready for the next one, or want to change something and see what breaks first?",
  },
  unsure: {
    en: "Thanks. 'Tight' usually means worry, 'flat' usually means boredom or tiredness, and 'fine' means we can just go.",
    ask: "Which one is closest? Then I'll know how to help.",
  },
  purpose: {
    en: "That's a good reason, and we can keep it in sight while we work.",
    ask: "Want me to show how today's task connects to that?",
  },
};

const hash = (text: string) => {
  let value = 5381;
  for (const char of text) value = (value * 33) ^ char.charCodeAt(0);
  return Math.abs(value);
};

const compose = (line: Line, hinglish: boolean) => {
  const body = hinglish && line.hi ? line.hi : line.en;
  const ask = hinglish && line.askHi ? line.askHi : line.ask;
  return ask ? `${body} ${ask}` : body;
};

/** The kind of feeling Witty was answering last time, found from the words it used. */
function lastKind(earlier: readonly { role: string; text: string }[]): Kind | null {
  const last = [...earlier].reverse().find((message) => message.role === "witty");
  if (!last) return null;
  for (const kind of Object.keys(SAY) as Kind[]) {
    for (const line of SAY[kind]) {
      const asked = line.ask ?? "";
      const askedHi = line.askHi ?? "";
      if ((asked && last.text.includes(asked)) || (askedHi && last.text.includes(askedHi)))
        return kind;
    }
  }
  return null;
}

/** Whether the message is mostly a request about code rather than about the student. */
const CODE_ASK =
  /\b(error|bug|test|tests|fix|wrong|hint|run|output|why|code|line|tag|html|css|javascript|loop|function|variable|write|add|explain|what is|what does)\b/;

/** A message that is a question or a request, rather than an answer to Witty's question. */
const ASKING =
  /\?|^(what|why|how|when|where|can|could|would|please|explain|write|add|fix|help|show|tell|make|is|does|do|are)\b/;

export type Earlier = { role: "student" | "witty"; text: string };

/** A warm sentence to put before an answer about code, when the student also showed a feeling. */
export function warmLead(question: string): string | null {
  const q = question.toLowerCase();
  const kind = detect(q);
  if (kind === "frustrated") return "I know this is frustrating, and it's okay.";
  if (kind === "scared") return "You're doing better than you think.";
  if (kind === "tired") return "Take it slowly.";
  if (kind === "confused") return "Confusion is a normal step.";
  return null;
}

/**
 * Witty's reply when the student is talking about themselves rather than their code, or answering
 * the question Witty asked last. Null when the message is about code.
 */
export function companion(
  question: string,
  context: CoachContext,
  earlier: readonly Earlier[] = [],
): CoachReply | null {
  const q = question.trim().toLowerCase();
  if (!q) return null;
  const hinglish = HINGLISH.test(q);
  const run = context.run;
  const failing = Boolean(run && (run.failing.length > 0 || run.errors.length > 0));
  let kind = detect(q);
  // Just "I'm stuck", with nothing failing to look at, is a feeling to ask about.
  if (!kind && /\bstuck\b/.test(q) && !failing && q.split(/\s+/).length <= 6) kind = "frustrated";

  // A short message that answers what Witty asked, with no new feeling in it.
  const asked = lastKind(earlier);
  const answering = asked && !kind && !ASKING.test(q) && q.split(/\s+/).length >= 2;
  if (asked && answering && FOLLOW[asked]) {
    const next = FOLLOW[asked];
    return {
      text: next.ask ? `${next.en} ${next.ask}` : next.en,
      edit: null,
      mood: asked === "proud" ? "happy" : "idle",
      note: asked === "proud" ? null : `Felt ${asked}: "${question.trim().slice(0, 80)}"`,
    };
  }

  // Things that go well: all tests pass, and the student isn't asking for anything.
  if (
    !kind &&
    run &&
    run.total > 0 &&
    run.passed === run.total &&
    /^(ok|done|yes|yay|nice|cool)\b/.test(q)
  ) {
    return {
      text: "Good job! Every test passes. Tell me one thing you did that made it work.",
      edit: null,
      mood: "happy",
      note: null,
    };
  }

  if (!kind) return null;
  // "stuck" with something failing is a code question that deserves the code answer, with warmth.
  if ((kind === "frustrated" || kind === "confused") && failing && CODE_ASK.test(q)) return null;
  if (
    kind === "bye" ||
    kind === "who" ||
    kind === "greeting" ||
    kind === "thanks" ||
    !CODE_ASK.test(q)
  ) {
    const lines = SAY[kind];
    const line = lines[hash(q + earlier.length) % lines.length] ?? lines[0];
    if (!line) return null;
    return {
      text: compose(line, hinglish),
      edit: null,
      mood: kind === "proud" || kind === "thanks" || kind === "greeting" ? "happy" : "idle",
      note:
        kind === "scared" || kind === "frustrated" ? `Felt ${kind} on "${context.title}"` : null,
    };
  }
  return null;
}
