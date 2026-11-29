import Tex from "./Tex.jsx";

/** Hand-drawn pencil arrow pointing back toward the main column. */
export function PencilArrow({ className = "", direction = "left", width = 64 }) {
  const flip = direction === "right" ? "scale(-1,1)" : undefined;
  return (
    <svg className={className} width={width} height="26" viewBox="0 0 64 26" fill="none" aria-hidden="true" style={{ filter: "url(#pencil-rough)" }}>
      <g transform={flip} style={{ transformOrigin: "32px 13px" }}>
        <path d="M62 17 C 46 22, 30 20, 10 11" stroke="#5b5d63" strokeWidth="1.4" strokeLinecap="round" markerEnd="url(#arrow-pencil)" />
      </g>
    </svg>
  );
}

/**
 * Marginal annotation.
 * variant: "hand" (short pencil note), "note" (small printed note),
 *          "definition" (boxed definition), "figure" (figure reference)
 */
export default function MarginalNote({ variant = "note", title, children, tex, arrow = true, tilt = -1.2, label }) {
  if (variant === "hand") {
    return (
      <aside className="relative max-w-[15rem] lg:max-w-none" aria-label={label || "Pencil annotation"}>
        <p className="pencil text-[1.28rem]" style={{ transform: `rotate(${tilt}deg)`, transformOrigin: "left top" }}>
          {children}
        </p>
        {arrow && <PencilArrow className="mt-0.5 hidden lg:block" />}
      </aside>
    );
  }
  if (variant === "definition") {
    return (
      <aside className="border border-[var(--rule)] bg-[rgba(250,247,238,0.55)] px-3 py-2.5" aria-label={label || `Definition: ${title}`}>
        <p className="eyebrow !text-[0.6rem] !tracking-[0.22em]" style={{ color: "var(--prussian)" }}>
          Def. · {title}
        </p>
        {tex && (
          <div className="mt-1">
            <Tex tex={tex} />
          </div>
        )}
        {children && <p className="small-caption mt-1 !text-[0.78rem]">{children}</p>}
      </aside>
    );
  }
  if (variant === "figure") {
    return (
      <aside className="small-caption" aria-label={label || "Figure reference"}>
        <span className="eyebrow !text-[0.6rem]" style={{ color: "var(--vermilion)" }}>
          {title}
        </span>
        <span className="mt-0.5 block">{children}</span>
      </aside>
    );
  }
  return (
    <aside className="border-l border-[var(--rule)] pl-3" aria-label={label || "Marginal note"}>
      {title && <p className="eyebrow !text-[0.6rem] !tracking-[0.2em]">{title}</p>}
      <p className="small-caption !text-[0.82rem] !leading-[1.5]" style={{ color: "#4a4c52" }}>
        {children}
      </p>
    </aside>
  );
}
