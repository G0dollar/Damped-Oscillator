import { useEffect, useMemo, useRef, useState } from "react";
import { solve } from "../services/api.js";
import { Trajectory } from "../utils/trajectory.js";

let modelCounter = 0;

/** Wrap a raw backend response in the structures the interface works with. */
export function buildModel(data, params, mode, source) {
  const trajectory = new Trajectory(data.plot.points);
  const rk4pts = data.analysis?.verification?.rk4?.trajectory || null;
  return {
    id: ++modelCounter,
    mode,
    params: { ...params },
    source,
    steps: data.steps,
    analysis: data.analysis || null,
    trajectory,
    rk4: rk4pts
      ? { t: rk4pts.map((p) => p.t), y: rk4pts.map((p) => p.y), v: rk4pts.map((p) => p.v) }
      : null,
    yMax: trajectory.maxAbs("y"),
    vMax: trajectory.maxAbs("v"),
  };
}

/**
 * Debounced call of POST /api/solve.  The previous good model stays on screen
 * while a new one is being computed.
 */
export function useSolution(mode, params) {
  const [state, setState] = useState({ status: "loading", model: null, error: null, unavailable: false, note: null });
  const key = useMemo(() => JSON.stringify([mode, params.m, params.c, params.k, params.y0, params.v0, params.end]), [mode, params]);
  const first = useRef(true);

  useEffect(() => {
    const controller = new AbortController();
    const delay = first.current ? 0 : 260;
    first.current = false;
    const timer = setTimeout(async () => {
      setState((s) => ({ ...s, status: "loading" }));
      try {
        const { data, source, reason } = await solve(mode, params, { signal: controller.signal });
        setState({
          status: "ready",
          model: buildModel(data, params, mode, source),
          error: null,
          unavailable: false,
          note: source === "archive" ? reason : null,
        });
      } catch (error) {
        if (error && error.name === "AbortError") return;
        setState((s) => ({ ...s, status: "error", error: error.message, unavailable: !!error.unavailable }));
      }
    }, delay);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return state;
}
