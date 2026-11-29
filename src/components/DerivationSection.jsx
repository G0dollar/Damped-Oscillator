import { forwardRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import BackendText from "./BackendText.jsx";
import { Row } from "./NotebookPage.jsx";
import { pad2 } from "../utils/format.js";

/**
 * One numbered step of the derivation: heading, explanation, symbolic
 * formula, substitution of the actual numbers, final result, and optional
 * expandable working.  All text/formulae come from the backend step.
 */
const DerivationSection = forwardRef(function DerivationSection(
  { number, step, margin, working, extra, resultLabel = "With these values", children, active },
  ref
) {
  const reduce = useReducedMotion();
  const paragraphs = (step.explanation || "").split(/\n\s*\n/).filter(Boolean);
  const hasResult = typeof step.result === "string" && step.result.trim().length > 0;
  return (
    <motion.article
      ref={ref}
      id={`step-${number}`}
      data-step={number}
      aria-labelledby={`step-${number}-title`}
      initial={reduce ? false : { opacity: 0, y: 22 }}
      whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 0.6, ease: [0.2, 0.7, 0.2, 1] }}
    >
      <Row margin={margin}>
        <div className="flex items-baseline gap-3">
          <span className="mono text-[0.78rem] tracking-wider" style={{ color: active ? "var(--vermilion)" : "var(--graphite)", transition: "color .3s" }}>
            {pad2(number)}
          </span>
          <span className="text-[var(--rule)]" aria-hidden="true">—</span>
          <h3 id={`step-${number}-title`} className="font-display text-[1.9rem] leading-tight font-medium">
            {step.title}
          </h3>
        </div>
        <motion.div className="rule mt-2" initial={reduce ? false : { scaleX: 0 }} whileInView={reduce ? undefined : { scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 0.9, ease: [0.2, 0.7, 0.2, 1] }} />

        {paragraphs.map((p, i) => (
          <p key={i} className="prose-body mt-3 max-w-[40rem] !text-[1.12rem]">
            {p}
          </p>
        ))}

        {step.formula && (
          <div className="mt-3">
            <BackendText text={step.formula} />
          </div>
        )}

        {hasResult && (
          <div className="mt-2 border-l-2 border-[var(--prussian)] bg-[rgba(250,247,238,0.5)] py-2 pl-4">
            <p className="eyebrow !text-[0.58rem]" style={{ color: "var(--prussian)" }}>
              {resultLabel}
            </p>
            <BackendText text={step.result} />
          </div>
        )}

        {children}

        {working && (
          <details className="group mt-3">
            <summary className="details-marker eyebrow cursor-pointer list-none !text-[0.62rem] hover:text-[var(--ink)]">
              <span className="mr-2 inline-block transition-transform group-open:rotate-90" aria-hidden="true">▸</span>
              Show working
            </summary>
            <div className="mt-2 border-l border-dashed border-[var(--rule)] pl-4">{working}</div>
          </details>
        )}
        {extra}
      </Row>
    </motion.article>
  );
});

export default DerivationSection;
