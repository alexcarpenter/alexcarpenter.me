export type Letter = { char: string; code: string };
export type Mark = {
  path: string;
  sent: string;
  completes?: string;
  start: number;
  units: number;
};
export type Timeline = {
  marks: Mark[];
  units: number;
};

export const CARP: Letter[] = [
  { char: "C", code: "-.-." },
  { char: "A", code: ".-" },
  { char: "R", code: ".-." },
  { char: "P", code: ".--." },
];

export const WPM = 20;
export const TONE_HZ = 600;
export const UNIT_SECONDS = 60 / 50 / WPM;

const MARK_GAP = 1;
const LETTER_GAP = 3;

export function timeline(word: Letter[]): Timeline {
  const marks: Mark[] = [];
  let cursor = 0;
  let sent = "";

  for (const [index, letter] of word.entries()) {
    if (index > 0) cursor += LETTER_GAP;
    for (let i = 0; i < letter.code.length; i++) {
      if (i > 0) cursor += MARK_GAP;
      const units = letter.code[i] === "-" ? 3 : 1;
      const path = letter.code.slice(0, i + 1);
      const completes = path === letter.code ? letter.char : undefined;
      marks.push({ path, sent, completes, start: cursor, units });
      cursor += units;
    }
    sent += letter.char;
  }

  return { marks, units: cursor };
}

export type Copy = { letters: string; code: string };

export function copyAt(marks: Mark[], unit: number): Copy {
  const mark = marks.findLast((mark) => mark.start <= unit);
  if (!mark) return { letters: "", code: "" };
  const ended = unit >= mark.start + mark.units;
  return ended && mark.completes
    ? { letters: mark.sent + mark.completes, code: "" }
    : { letters: mark.sent, code: mark.path };
}

export function isSounding(mark: Mark, unit: number): boolean {
  return unit >= mark.start && unit < mark.start + mark.units;
}
