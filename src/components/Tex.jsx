import { memo, useMemo } from "react";
import katex from "katex";

/** KaTeX renderer. Pass either `tex` (TeX source) or children as a string. */
function TexBase({ tex, children, display = false, className = "", scroll = false, label }) {
  const source = tex ?? (typeof children === "string" ? children : "");
  const html = useMemo(() => {
    try {
      return katex.renderToString(source, {
        displayMode: display,
        throwOnError: false,
        strict: "ignore",
        output: "html",
        trust: false,
        macros: { "\\d": "\\mathrm{d}" },
      });
    } catch {
      return source;
    }
  }, [source, display]);
  const Tag = display ? "div" : "span";
  return (
    <Tag
      className={`${display ? "" : "tex-inline"} ${scroll ? "tex-scroll" : ""} ${className}`}
      role="math"
      aria-label={label ?? source}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export const Tex = memo(TexBase);
export default Tex;
