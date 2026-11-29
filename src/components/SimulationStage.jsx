import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useClockTime } from "../state/ClockContext.jsx";
import MechanicalDiagram from "./MechanicalDiagram.jsx";
import CircuitDiagram from "./CircuitDiagram.jsx";

/**
 * The only part of the stage that re-renders every frame.  The frame
 * subscription lives here and nowhere else, so the animation shell below
 * (AnimatePresence, motion wrapper) is not reconciled on each tick.
 */
function LiveDiagram({ model }) {
  const t = useClockTime();
  const s = model.trajectory.at(t);
  const common = { yMax: model.yMax, vMax: model.vMax, params: model.params };
  return model.mode === "mechanical" ? (
    <MechanicalDiagram y={s.y} v={s.v} {...common} />
  ) : (
    <CircuitDiagram q={s.y} i={s.v} q0={model.params.y0} qMax={model.yMax} iMax={model.vMax} params={model.params} />
  );
}

/** The physical experiment: both systems draw from the same sampled state. */
export default function SimulationStage({ model }) {
  const reduce = useReducedMotion();
  return (
    <div className="graphpaper relative">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={model.mode}
          initial={reduce ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? undefined : { opacity: 0, y: -6 }}
          transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
          className="px-2 pb-1 pt-3 sm:px-4"
        >
          <LiveDiagram model={model} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
