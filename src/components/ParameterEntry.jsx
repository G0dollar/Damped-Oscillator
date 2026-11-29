import { useEffect, useRef, useState } from "react";
import Tex from "./Tex.jsx";
import ParameterSlider from "./ParameterSlider.jsx";
import { fixed } from "../utils/format.js";

/** Domain rules from the backend's validation (enforced again by the API). */
export function validateParam(key, value, mode) {
  if (!Number.isFinite(value)) return "Enter a number";
  if (key === "m" && value <= 0) return "Must be greater than 0";
  if (key === "c" && value < 0) return "Must not be negative";
  if (key === "k") {
    if (mode === "rlc" && value <= 0) return "1/C must be greater than 0";
    if (value < 0) return "Must not be negative";
  }
  if (key === "end" && value <= 0) return "Must be greater than 0";
  if (Math.abs(value) > 1e6) return "Out of range";
  return null;
}

/** One row of the parameter table: symbol, name, unit, measurement field, scale, note. */
export default function ParameterEntry({ id, name, def, mode, value, onCommit }) {
  const [draft, setDraft] = useState(fixed(value, def.decimals).replace("\u2212", "-"));
  const [error, setError] = useState(null);
  const focused = useRef(false);

  useEffect(() => {
    if (!focused.current) {
      setDraft(fixed(value, def.decimals).replace("\u2212", "-"));
      setError(null);
    }
  }, [value, def.decimals]);

  const onText = (text) => {
    setDraft(text);
    const num = Number(text.replace("\u2212", "-"));
    const message = text.trim() === "" ? "Enter a number" : validateParam(name, num, mode);
    setError(message);
    if (!message) onCommit(num);
  };

  return (
    <div role="group" aria-labelledby={`${id}-name`} className="grid items-center gap-x-6 gap-y-2 border-b border-[var(--rule-soft)] py-4 md:grid-cols-[13rem_minmax(0,1fr)]">
      <div className="flex items-baseline gap-3">
        <span className="font-display w-[3.2rem] shrink-0 text-[2rem] leading-none" aria-hidden="true">
          <Tex tex={def.tex} />
        </span>
        <div>
          <p id={`${id}-name`} className="eyebrow !text-[0.62rem] !tracking-[0.16em]" style={{ color: "var(--ink)" }}>
            {def.name}
          </p>
          <p className="small-caption !text-[0.78rem]">{def.note}</p>
        </div>
      </div>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-5 gap-y-1 sm:grid-cols-[auto_minmax(0,1fr)]">
        <div className="flex items-baseline gap-2">
          <input
            id={`${id}-field`}
            className="measure-field"
            inputMode="decimal"
            value={draft}
            aria-label={`${def.name} (${def.unit})`}
            aria-invalid={!!error}
            aria-describedby={error ? `${id}-err` : undefined}
            onFocus={() => (focused.current = true)}
            onBlur={() => {
              focused.current = false;
              setDraft(fixed(value, def.decimals).replace("\u2212", "-"));
              setError(null);
            }}
            onChange={(e) => onText(e.target.value)}
          />
          <span className="mono w-[3.6rem] text-[0.78rem] text-[var(--graphite)]">{def.unit}</span>
        </div>
        <ParameterSlider id={`${id}-range`} label={`${def.name} slider`} min={def.min} max={def.max} step={def.step} value={value} onChange={(v) => onText(String(Number(v.toFixed(6))))} />
        {error && (
          <p id={`${id}-err`} role="alert" className="mono col-span-2 text-[0.72rem]" style={{ color: "var(--vermilion)" }}>
            ✎ {error}
          </p>
        )}
      </div>
    </div>
  );
}
