import type { HelpTopic } from "./types";

// IDA voice phase 2 (10 Dec 2026): the simple style calibration, approved by Brandon 10 Dec 2026
// (reviews/IDA_VOICE_SIMPLE_CALIBRATION_2026-12-10.md, mockup reviews/mockup-ida-voice-step-2026-12-10.html).
// Words read 10 Dec 2026 from src/components/ida/VoiceCalibration.tsx and src/lib/voiceStyle.ts (the step in Finish
// setup and Settings > IDA > Voice), LUMEN routes/idaVoiceStyle.js and lib/voice/calibration.js (what is saved, the
// weights) and arion-api routes/arion/voiceLooks.js (the look pictures). Its Tour and Self Guided are the page's stop
// in the Settings walkthrough (journeys/content/argusPages.ts ida_voice); the Self Guided ranks nothing.
// Updated the same day after IA's own visual round (Brandon: "I don't really want to get pigeon holed into a style"):
// two look questions (picture type, then design), 2 or 3 topics or rounds (stops when the order holds), Mix it up.
export const TOPIC: HelpTopic = {
  id: "ida-voice",
  group: "argus",
  title: "Set how IDA writes and what your posts look like",
  short: "IDA voice",
  answer:
    "You rank short samples and IDA follows your order. It lives in {path}, and as a step of Finish setup. Six steps: a few brand and voice questions, social text, blog text (you can skip it), social look, blog images (skipped with blog) and Done. Each part takes 2 or 3 topics or rounds and stops once your order holds. Each saves on its own; Re-run starts again and keeps your answers; Mix it up sets how often IDA tries something new.",
  learn: "To learn how to set your voice:",
  path: ["Settings (the gear)", "IDA", "Voice"],
  open: { label: "Open Voice", route: "/app/services/argus_settings?view=ida&tab=voice" },
  tour: ["settings.ida_voice"],
  selfGuided: ["settings.ida_voice"],
  asks: [
    "set my voice",
    "how ida writes",
    "rank the sample posts",
    "voice calibration",
    "change how my posts sound",
    "change what my posts look like",
    "re-run my voice",
    "redo my writing style",
    "pick my social look",
    "mix it up more",
    "trying something new",
    "we don't blog",
  ],
  minutes: 15,
  updated: "2026-12-12",
  sections: [
    {
      heading: "What it is",
      asks: ["what is ida voice", "why rank samples", "does ida learn from what i approve", "where is my email voice", "voice examples keywords and avoid list", "how does ida pick a style for a post", "picture or design", "why only two rounds"],
      text: [
        "IDA writes five short samples for each topic, each in a different style, and you rank them. When two topics in a row give the same order, that part is done (three at most). Your order becomes how IDA writes: each new draft is written in one of your top styles, picked by your order (first place most often).",
        "The looks ask two questions. First the picture: the same words with your work, an abstract picture, a diagram, a person at work or words only. Then the design, around your top picture: dark tech grid, light editorial, bold poster, full photo with overlay and light infographic. Pictures are your own photos where they fit, else IDA's.",
        "Your voice examples, keywords and avoid list stay on Brand kit, Voice. Email voice is set in SPARK.",
      ],
    },
    {
      heading: "Mix it up, and Trying something new",
      asks: ["mix it up more", "mix it up less", "trying something new", "why did ida use a different style", "will ida always use my top style"],
      text: [
        "So you never get stuck in one style, about 2 in 10 drafts try a style, picture or design outside your top two. Those drafts say Trying something new on the approval card.",
        "Approving one moves that style up your order, editing it moves it up a little, and sending it back moves it down.",
        "To change how often IDA tries something new, open Settings (the gear) → IDA → Voice and, on Done, press Mix it up less, Normal or Mix it up more. It saves straight away.",
      ],
    },
    {
      // 12 Dec 2026 (launch knowledge pass): the writing rules that went live on 12 Dec (LUMEN 5b6932f3, arion-api 073b5ff).
      heading: "What IDA's writing is like, and what to do when a draft is off",
      asks: [
        "how does ida write my posts",
        "how do i make ida write like me",
        "make ida sound like me",
        "why are my social posts so short",
        "why does my blog post sound like a robot",
        "why does my blog start with scary numbers",
        "does ida use scare tactics",
        "how do i make ida write like me",
        "how do i teach ida my voice",
        "can ida learn my writing style",
        "ida wrote a wall of text",
        "my draft doesnt sound like me",
      ],
      text: [
        "IDA writes a social post as a line or two, never a wall of text. A blog post uses short plain sentences, opens on your reader's week and not on a scary number, names its sources, and ends without pressure. A blog preview shows its title once.",
        "To make it sound more like you: finish the voice steps in Settings (the gear) → IDA → Voice, and keep your own words, avoid list and keywords on Brand kit, Voice. Approving, editing or sending back a draft teaches IDA your order.",
        "If one draft is still off, edit it before you approve it, or send it back; nothing is posted until you approve it.",
      ],
    },
    {
      heading: "Steps: rank a topic",
      asks: ["how do i rank", "can two be the same rank", "redo this one", "not a topic i'd post", "rank every one not sent back", "save this topic", "what does close call mean", "results tab"],
      steps: [
        "Open Settings (the gear) → IDA → Voice, or the IDA voice step in Finish setup.",
        "Answer the brand and voice questions. Each has I'm not sure. Press Save & Continue.",
        "On each topic, give each sample a rank from 1 (most like you) to 5. Ties are fine.",
        "To send one back, tick Redo this one and pick a reason, like Too pushy. The next topic writes that style again.",
        "If you would never post about the topic, press Not a topic I'd post, then Save and skip.",
        "Press Save this topic. When two topics in a row give the same order the part is done; otherwise a third topic opens. You can stop here and come back any time.",
        "On Social look, rank the pictures first, then the designs, around your top picture.",
        "Results shows your order by average rank (lower is more like you). A close call settles from the drafts you approve.",
      ],
    },
    {
      heading: "Steps: skip blog, re-run",
      asks: ["we don't blog", "skip the blog steps", "re-run my voice", "start my voice again", "change my voice later"],
      steps: [
        "On Blog text, press We don't blog: skip this. Blog images are skipped too; I do blog after all turns them back on.",
        "To start again, open Settings (the gear) → IDA → Voice and press Re-run on Done. Your answers are kept, and your last result is used until the new one is ranked.",
      ],
    },
  ],
};
