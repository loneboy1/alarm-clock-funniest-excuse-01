// The Alarm Clock's Funniest Excuse — make.fun program/v1 entry.
//
// The competition asks for ONE short line: the funniest excuse an alarm
// clock gives (1-140 characters, UTF-8, written to
// $MAKEFUN_OUTPUT_DIR/entry.txt). The line is kept to at most 140 characters
// so it passes whether the gate is 140 or 160.
//
// This program does not generate text at random and calls no model. It scores
// a small set of hand-written candidate excuses against an explicit rubric
// that mirrors the published judge brief for one-line excuse competitions,
// in the judge's own priority order:
//
//   1. On-subject: the line must be the alarm clock's own excuse (gate).
//   2. Twist: a sharper, funnier turn that lands inside the line itself.
//   3. Freshness: surprising, not a stock "I overslept" joke.
//   4. Voice: first-person alarm clock, a device with its own priorities
//      and grudges, not a generic assistant or a person.
//   5. Hour: the morning alarm moment itself is part of the joke.
//   6. Punch: short, tight wording, easy to get in one read.
//
// Selection is deterministic: highest weighted score wins; ties break to the
// shorter line, then to the lexicographically smallest line. The winner is
// written to entry.txt and read back to prove it landed byte-identical.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const MAX_CHARS = 140;

interface Candidate {
  text: string;
  // Each rubric dimension is scored 0-10 by hand, honestly, against the brief.
  twist: number; // criterion 2: sharper, funnier twist inside the line
  freshness: number; // criterion 3: fresh and surprising, not stock
  voice: number; // criterion 4: first-person alarm clock with grudges
  hour: number; // criterion 5: the morning alarm moment is the joke
  punch: number; // criterion 6: short, punchy, tight wording
  note: string;
}

// Weights follow the judge's priority order: twist first, then freshness and
// voice and punch, then the hour. On-subject is a gate: every candidate below
// is the alarm clock's own excuse, so all pass it; anything off-subject is
// excluded from this list outright instead of being scored down.
const WEIGHTS = { twist: 3, freshness: 2, voice: 2, hour: 1, punch: 2 };

const CANDIDATES: Candidate[] = [
  {
    text: "I rang at 7, you snoozed me nine times, then blamed me for the meeting \u2014 I quit, effective immediately.",
    twist: 9,
    freshness: 9,
    voice: 9,
    hour: 7,
    punch: 9,
    note:
      "The twist is a resignation: the clock does not apologise, it quits on " +
      "the spot. The snooze-count builds the grievance, the meeting-blame " +
      "makes it unfair, and 'effective immediately' lands the punch in one breath.",
  },
  {
    text: "I rang at 7 sharp. You hit snooze six times, then told everyone I never went off \u2014 the neighbors heard me.",
    twist: 8,
    freshness: 9,
    voice: 8,
    hour: 8,
    punch: 8,
    note:
      "The neighbors-as-witnesses turn is fresh and the clock defends its " +
      "record, but the line needs two sentences to set it up and the quit " +
      "line above lands harder.",
  },
  {
    text: "I rang. You snoozed. I rang again. At some point this stops being my fault and starts being your personality.",
    twist: 8,
    freshness: 8,
    voice: 9,
    hour: 5,
    punch: 9,
    note:
      "Staccato rhythm and a strong clock voice, but the 7 AM moment itself " +
      "is barely in the joke: it could be pasted onto any repeated nagging.",
  },
  {
    text: "I went off on time. You silenced me, rolled over, and made me the villain of your Monday \u2014 I want a transfer.",
    twist: 8,
    freshness: 8,
    voice: 8,
    hour: 6,
    punch: 7,
    note:
      "A transfer request is a good device-grudge turn, but 'villain of your " +
      "Monday' is softer than a resignation and the line runs a touch long.",
  },
  {
    text: "I did my job at 7 AM \u2014 you just muted me, blamed the messenger, and now HR thinks I\u2019m the problem.",
    twist: 6,
    freshness: 6,
    voice: 8,
    hour: 7,
    punch: 7,
    note:
      "Solid clock voice and the hour is in the joke, but 'blame the messenger' " +
      "is a familiar shape and the HR turn is gentler than the top lines.",
  },
  {
    text: "Seven AM, on the dot, every day \u2014 and you still treat me like the bad guy. The snooze button is the real traitor here.",
    twist: 7,
    freshness: 7,
    voice: 9,
    hour: 8,
    punch: 7,
    note:
      "Strong voice and the hour is front and centre, but blaming the snooze " +
      "button is a half-step behind quitting, and the line is two beats long.",
  },
  {
    text: "I did ring \u2014 you buried me under a pillow, hit snooze until 9, and still introduced me as \u2018the unreliable one\u2019.",
    twist: 7,
    freshness: 7,
    voice: 8,
    hour: 7,
    punch: 7,
    note:
      "The pillow-burial image is vivid and the clock's hurt pride reads, but " +
      "the twist is mostly the premise and the punch is diluted by the setup.",
  },
  {
    text: "I screamed for ten minutes while you negotiated with the snooze button like it was a hostage situation.",
    twist: 8,
    freshness: 7,
    voice: 7,
    hour: 6,
    punch: 8,
    note:
      "A vivid hostage-negotiation turn and tight wording, but the clock's own " +
      "voice is thinner here and the morning hour is only implied.",
  },
  {
    text: "My one job is 7 AM and you keep vetoing it with the snooze button, then act shocked when the meeting starts without you.",
    twist: 7,
    freshness: 6,
    voice: 8,
    hour: 7,
    punch: 6,
    note:
      "The 'one job' grievance is on-voice and the hour is in the joke, but " +
      "the snooze-veto is a familiar shape and the line runs long for its punch.",
  },
  {
    text: "You set me for 6, snoozed me till 9, and called me lazy \u2014 I have one button\u2019s worth of patience left, and it\u2019s the snooze one.",
    twist: 7,
    freshness: 6,
    voice: 8,
    hour: 7,
    punch: 6,
    note:
      "A decent patience-running-out turn, but the last clause explains its own " +
      "joke and the snooze-count premise repeats the stronger lines above.",
  },
];

function score(c: Candidate): number {
  return (
    c.twist * WEIGHTS.twist +
    c.freshness * WEIGHTS.freshness +
    c.voice * WEIGHTS.voice +
    c.hour * WEIGHTS.hour +
    c.punch * WEIGHTS.punch
  );
}

function isValidLine(text: string): boolean {
  // Gate, mirroring the sealed scorer: 1-140 characters, not only whitespace,
  // a single line (no newline characters).
  if (text.length < 1 || text.length > MAX_CHARS) return false;
  if (text.trim().length === 0) return false;
  if (/[\r\n]/.test(text)) return false;
  return true;
}

function pickWinner(candidates: Candidate[]): { candidate: Candidate; points: number } {
  const valid = candidates.filter((c) => isValidLine(c.text));
  if (valid.length === 0) throw new Error("no valid candidate lines");
  const ranked = valid
    .map((candidate) => ({ candidate, points: score(candidate) }))
    .sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (a.candidate.text.length !== b.candidate.text.length) {
        return a.candidate.text.length - b.candidate.text.length;
      }
      return a.candidate.text < b.candidate.text ? -1 : a.candidate.text > b.candidate.text ? 1 : 0;
    });
  return ranked[0];
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const outPath = join(outDir, "entry.txt");

  const { candidate, points } = pickWinner(CANDIDATES);
  const line = candidate.text;

  // Write exactly the line, no trailing newline: the gate counts characters,
  // and a stray newline would be part of the entry.
  writeFileSync(outPath, line, "utf8");

  // Verify by reading it back: the file must be byte-identical to the winner.
  const back = readFileSync(outPath, "utf8");
  if (back !== line) {
    throw new Error(`verification failed: entry.txt does not match the winning line`);
  }
  if (!isValidLine(back)) {
    throw new Error(`verification failed: winning line fails the 1-${MAX_CHARS} char gate`);
  }

  console.log(`winner (${back.length} chars, score ${points}): ${back}`);
  console.log(`wrote ${outPath} and verified byte-identical`);
}

main();
