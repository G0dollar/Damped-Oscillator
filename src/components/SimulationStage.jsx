import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useClock } from "../state/ClockContext.jsx";
import MechanicalDiagram from "./MechanicalDiagram.jsx";
import CircuitDiagram from "./CircuitDiagram.jsx";

/** The physical experiment: both systems draw from the same sampled state. */
export default function SimulationStage({ model }) {
  const { t } = useClock();
  const reduce = useReducedMotion();
  const s = model.trajectory.at(t);
  const mechanical = model.mode === "mechanical";
  return (
    <div className="graphpaper relative">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={model.mode}
          initial={reduce ? false : { opacity: 0, y: 8, filter: "blur(2px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={reduce ? undefined : { opacity: 0, y: -6 }}
          transition={{ duration: 0.35, ease: [0.2, 0.7, 0.2, 1] }}
          className="px-2 pb-1 pt-3 sm:px-4"
        >
          {mechanical ? (
            <MechanicalDiagram y={s.y} v={s.v} yMax={model.yMax} vMax={model.vMax} params={model.params} />
          ) : (
            <CircuitDiagram q={s.y} i={s.v} q0={model.params.y0} qMax={model.yMax} iMax={model.vMax} params={model.params} />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
