import { useClockTime } from "../state/ClockContext.jsx";
import { fixed } from "../utils/format.js";
import { MODES } from "../utils/presets.js";
import Tex from "./Tex.jsx";

/** Laboratory instrument readouts, all from the same clock sample. */
export default function Readouts({ model }) {
  const t = useClockTime();
  const q = MODES[model.mode].quantity;
  const s = model.trajectory.at(t);
  const cells = [
    { label: "Time", tex: "t", value: fixed(s.t, 3), unit: "s" },
    { label: q.name, tex: q.tex, value: fixed(s.y, 4, { plus: true }), unit: q.unit },
    { label: q.rateName, tex: q.rateTex, value: fixed(s.v, 4, { plus: true }), unit: q.rateUnit },
  ];
  return (
    <dl className="grid grid-cols-3 border border-[var(--rule)] bg-[rgba(250,247,238,0.5)]" aria-label="Instrument readings (updated with the playback clock)">
      {cells.map((c, index) => (
        <div key={c.label} className={`px-3 py-2.5 sm:px-4 ${index ? "border-l border-[var(--rule)]" : ""}`}>
          <dt className="eyebrow !text-[0.58rem] flex items-center gap-1.5">
            {c.label} <Tex tex={c.tex} className="!text-[0.95em] normal-case" />
          </dt>
          <dd className="mono mt-1 text-[1.1rem] leading-tight font-medium sm:text-[1.45rem]">
            {c.value}
            <span className="ml-1 text-[0.68rem] font-normal text-[var(--graphite)] sm:text-[0.8rem]">{c.unit}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}
