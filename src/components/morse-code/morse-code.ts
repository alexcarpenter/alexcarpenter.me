import {
  CARP,
  copyAt,
  isSounding,
  timeline,
  TONE_HZ,
  UNIT_SECONDS,
  type Copy,
} from "./morse";

const { marks, units } = timeline(CARP);
const DURATION = units * UNIT_SECONDS;
const RAMP = 0.005;
const LEAD_IN = 0.05;
const HOLD_MS = 1500;

const STATUS = { ready: "QRV", sending: "TX", sent: "73" };

type Playback = { startsAt: number; stop: () => void };

const button = document.querySelector<HTMLButtonElement>("[data-morse]");
if (button) setup(button);

function setup(button: HTMLButtonElement) {
  const reveal = button.querySelector("[data-ref='reveal']");
  const letters = [
    ...button.querySelectorAll<HTMLElement>("[data-ref='letter']"),
  ];
  const code = button.querySelector("[data-ref='code']");
  const layers = [...button.querySelectorAll("[data-ref='layer']")];
  const status = button.querySelector("[data-ref='status']");
  const unitWidth = Number(reveal?.getAttribute("width")) / units;
  let context: AudioContext | null = null;
  let playback: Playback | null = null;
  let frame = 0;
  let reset = 0;

  button.addEventListener("click", () => {
    if (playback) {
      finish();
      clear();
      return;
    }
    clearTimeout(reset);
    context ??= new AudioContext();
    void context.resume();
    playback = key(context);
    button.toggleAttribute("data-lit", true);
    label("Stop");
    report(STATUS.sending);
    draw(context, playback);
  });

  function draw(context: AudioContext, current: Playback) {
    const heard = context.currentTime - (context.outputLatency || 0);
    const unit = (heard - current.startsAt) / UNIT_SECONDS;
    if (unit >= units) {
      finish();
      write(copyAt(marks, units));
      report(STATUS.sent);
      reset = window.setTimeout(clear, HOLD_MS);
      return;
    }

    drawTape(unit);
    write(copyAt(marks, unit));
    frame = requestAnimationFrame(() => draw(context, current));
  }

  function finish() {
    cancelAnimationFrame(frame);
    playback?.stop();
    playback = null;
    label("Play");
    drawTape(units);
  }

  function clear() {
    button.removeAttribute("data-lit");
    report(STATUS.ready);
  }

  function drawTape(unit: number) {
    reveal?.setAttribute("width", String(Math.max(0, unit) * unitWidth));
    for (const layer of layers) {
      for (const [index, mark] of marks.entries()) {
        layer.children[index]?.toggleAttribute(
          "data-on",
          isSounding(mark, unit),
        );
      }
    }
  }

  function write(copy: Copy) {
    for (const [index, letter] of letters.entries()) {
      letter.hidden = index >= copy.letters.length;
    }
    if (code) code.textContent = copy.code;
  }

  function report(text: string) {
    if (status) status.textContent = text;
  }

  function label(verb: "Play" | "Stop") {
    button.setAttribute("aria-label", `${verb} CARP in Morse code`);
  }
}

function key(context: AudioContext): Playback {
  const startsAt = context.currentTime + LEAD_IN;
  const tone = new OscillatorNode(context, { frequency: TONE_HZ });
  const keyer = new GainNode(context, { gain: 0 });
  const volume = new GainNode(context, { gain: 0.15 });
  tone.connect(keyer).connect(volume).connect(context.destination);

  for (const mark of marks) {
    const on = startsAt + mark.start * UNIT_SECONDS;
    const off = on + mark.units * UNIT_SECONDS;
    keyer.gain.setValueAtTime(0, on);
    keyer.gain.linearRampToValueAtTime(1, on + RAMP);
    keyer.gain.setValueAtTime(1, off - RAMP);
    keyer.gain.linearRampToValueAtTime(0, off);
  }
  tone.start(startsAt);
  tone.stop(startsAt + DURATION);

  return {
    startsAt,
    stop() {
      volume.gain.setTargetAtTime(0, context.currentTime, RAMP);
      tone.stop(context.currentTime + RAMP * 10);
    },
  };
}
