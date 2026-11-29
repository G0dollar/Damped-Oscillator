import { clamp } from "../utils/format.js";

/** A fine instrument scale. */
export default function ParameterSlider({ id, label, min, max, step, value, onChange }) {
  return (
    <input
      id={id}
      type="range"
      className="scale-slider"
      min={min}
      max={max}
      step={step}
      value={clamp(value, min, max)}
      onChange={(e) => onChange(Number(e.target.value))}
      aria-label={label}
    />
  );
}
