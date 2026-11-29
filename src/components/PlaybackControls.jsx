import { Pause, Play, Repeat, RotateCcw } from "lucide-react";
import { useClockControls, useClockTime } from "../state/ClockContext.jsx";
import { fixed } from "../utils/format.js";

const SPEEDS = [0.25, 0.5, 1, 2, 4];

/** The time readout + scrubber: the only part of the transport that re-renders every frame. */
function TimeSlider() {
  const t = useClockTime();
  const { duration, seek } = useClockControls();
  return (
    <div className="mt-3 flex items-center gap-3">
      <span className="mono w-[4.6rem] shrink-0 text-right text-[0.82rem]">{fixed(t, 3)} s</span>
      <input
        type="range"
        className="timeline"
        min={0}
        max={duration}
        step={duration / 2000}
        value={t}
        onChange={(e) => seek(Number(e.target.value))}
        aria-label="Time"
        aria-valuetext={`${fixed(t, 3)} seconds of ${fixed(duration, 3)}`}
      />
      <span className="mono w-[4.6rem] shrink-0 text-[0.82rem] text-[var(--graphite)]">{fixed(duration, 2)} s</span>
    </div>
  );
}

/** Understated laboratory transport controls bound to the central clock. */
export default function PlaybackControls({ label = "Playback" }) {
  const { playing, speed, loop, toggle, reset, setSpeed, setLoop } = useClockControls();
  return (
    <div role="group" aria-label={label} className="border-y border-[var(--rule)] py-3">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="pen-button !px-3.5 !py-2" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
          {playing ? <Pause size={13} aria-hidden="true" /> : <Play size={13} aria-hidden="true" />}
          {playing ? "Pause" : "Play"}
        </button>
        <button type="button" className="pen-button !px-3.5 !py-2" onClick={reset}>
          <RotateCcw size={13} aria-hidden="true" /> Reset
        </button>
        <button type="button" className="pen-button !px-3 !py-2" aria-pressed={loop} onClick={() => setLoop(!loop)} aria-label="Loop playback">
          <Repeat size={13} aria-hidden="true" /> Loop
        </button>
        <div className="ml-auto flex items-center gap-1" role="group" aria-label="Playback speed">
          <span className="eyebrow mr-1 hidden sm:inline">Rate</span>
          {SPEEDS.map((s) => (
            <button key={s} type="button" className="pen-button !px-2 !py-1.5 mono !tracking-normal !normal-case" aria-pressed={speed === s} onClick={() => setSpeed(s)}>
              ×{s}
            </button>
          ))}
        </div>
      </div>
      <TimeSlider />
    </div>
  );
}
