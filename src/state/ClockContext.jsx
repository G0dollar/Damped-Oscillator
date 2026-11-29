import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

// ONE central playback clock.  The diagram, the graph cursor, the readouts and
// the timeline all read `t` from here — nothing animates on its own.
//
// Performance notes:
//   * `t` changes on every animation frame, so the time context is isolated
//     from the controls context.  Components that only need play/pause/seek
//     (or want to register a per-frame callback) no longer re-render 60×/s.
//   * `useClockFrame(fn)` lets a component react to each frame WITHOUT
//     re-rendering at all (it receives `t` straight from the rAF loop).

const ControlsContext = createContext(null);
const TimeContext = createContext(0);

export function ClockProvider({ duration, children }) {
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [loop, setLoop] = useState(false);
  const tRef = useRef(0);
  const durationRef = useRef(duration);
  const speedRef = useRef(speed);
  const loopRef = useRef(loop);
  const listenersRef = useRef(new Set());
  durationRef.current = duration;
  speedRef.current = speed;
  loopRef.current = loop;

  const commit = useCallback((value) => {
    tRef.current = value;
    setT(value);
    // notify frame subscribers (no React render involved)
    const listeners = listenersRef.current;
    if (listeners.size) listeners.forEach((fn) => fn(value));
  }, []);

  // keep t within a new duration
  useEffect(() => {
    if (tRef.current > duration) commit(duration);
  }, [duration, commit]);

  useEffect(() => {
    if (!playing) return undefined;
    let raf = 0;
    let last = performance.now();
    const frame = (now) => {
      const dt = ((now - last) / 1000) * speedRef.current;
      last = now;
      let next = tRef.current + dt;
      const end = durationRef.current;
      if (next >= end) {
        if (loopRef.current) next = next % end;
        else {
          commit(end);
          setPlaying(false);
          return;
        }
      }
      commit(next);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [playing, commit]);

  const play = useCallback(() => {
    if (tRef.current >= durationRef.current - 1e-9) commit(0);
    setPlaying(true);
  }, [commit]);
  const pause = useCallback(() => setPlaying(false), []);
  const toggle = useCallback(() => {
    if (playing) setPlaying(false);
    else play();
  }, [playing, play]);
  const reset = useCallback(() => {
    setPlaying(false);
    commit(0);
  }, [commit]);
  const seek = useCallback(
    (value) => commit(Math.min(durationRef.current, Math.max(0, value))),
    [commit]
  );
  const setSpeedCb = setSpeed;
  const setLoopCb = setLoop;

  /** Register a per-frame callback. Returns an unsubscribe function. */
  const subscribe = useCallback((fn) => {
    listenersRef.current.add(fn);
    return () => listenersRef.current.delete(fn);
  }, []);

  const controls = useMemo(
    () => ({
      duration,
      playing,
      speed,
      loop,
      play,
      pause,
      toggle,
      reset,
      seek,
      setSpeed: setSpeedCb,
      setLoop: setLoopCb,
      subscribe,
    }),
    [duration, playing, speed, loop, play, pause, toggle, reset, seek, setSpeedCb, setLoopCb, subscribe]
  );

  return (
    <ControlsContext.Provider value={controls}>
      <TimeContext.Provider value={t}>{children}</TimeContext.Provider>
    </ControlsContext.Provider>
  );
}

/** Controls only — does NOT re-render on every frame. */
export function useClockControls() {
  const ctx = useContext(ControlsContext);
  if (!ctx) throw new Error("useClockControls must be used inside <ClockProvider>");
  return ctx;
}

/** The current time `t` — re-renders on every frame while playing. */
export function useClockTime() {
  return useContext(TimeContext);
}

/**
 * Invoke `callback(t)` on every clock tick without re-rendering the component.
 * The callback is stored in a ref, so it always sees fresh closures.
 */
export function useClockFrame(callback) {
  const controls = useContext(ControlsContext);
  const ref = useRef(callback);
  ref.current = callback;
  const subscribe = controls?.subscribe;
  useEffect(() => {
    if (!subscribe) return undefined;
    return subscribe((t) => ref.current(t));
  }, [subscribe]);
}
