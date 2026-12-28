import assert from "node:assert/strict";
import { test } from "node:test";
import { CARP, copyAt, isSounding, timeline } from "./morse.ts";

const PARIS = [
  { char: "P", code: ".--." },
  { char: "A", code: ".-" },
  { char: "R", code: ".-." },
  { char: "I", code: ".." },
  { char: "S", code: "..." },
];

test("PARIS is 50 units once its 7 unit word gap is added", () => {
  assert.equal(timeline(PARIS).units + 7, 50);
});

test("CARP is as long as PARIS, as the label claims", () => {
  assert.equal(timeline(CARP).units, timeline(PARIS).units);
});

test("a letter replaces its code once its last mark ends", () => {
  const { marks, units } = timeline(CARP);

  assert.deepEqual(copyAt(marks, -1), { letters: "", code: "" });
  assert.deepEqual(copyAt(marks, 0), { letters: "", code: "-" });
  assert.deepEqual(copyAt(marks, 3.9), { letters: "", code: "-" });
  assert.deepEqual(copyAt(marks, 4), { letters: "", code: "-." });
  assert.deepEqual(copyAt(marks, 10.9), { letters: "", code: "-.-." });
  assert.deepEqual(copyAt(marks, 11), { letters: "C", code: "" });
  assert.deepEqual(copyAt(marks, 14), { letters: "C", code: "." });
  assert.deepEqual(copyAt(marks, 19), { letters: "CA", code: "" });
  assert.deepEqual(copyAt(marks, units), { letters: "CARP", code: "" });
});

test("the tone is off in the gaps between marks", () => {
  const { marks, units } = timeline(CARP);
  const sounding = (unit: number) =>
    marks.findIndex((mark) => isSounding(mark, unit));

  assert.equal(sounding(-1), -1);
  assert.equal(sounding(0), 0);
  assert.equal(sounding(3), -1);
  assert.equal(sounding(4), 1);
  assert.equal(sounding(units), -1);
});
