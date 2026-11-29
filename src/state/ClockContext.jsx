import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";

// ONE central playback clock.  The diagram, the graph cursor, the readouts and
// the timeline all read `t` from here — nothing animates on its own.

const ClockContext = createContext(null);

export function ClockProvider({ duration, children }) {
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [loop, setLoop] = useState(false);
  const tRef = useRef(0);
  const durationRef = useRef(duration);
  const speedRef = useRef(speed);
  const loopRef = useRef(loop);
  durationRef.current = duration;
  speedRef.current = speed;
  loopRef.current = loop;

  const commit = useCallback((value) => {
    tRef.current = value;
    setT(value);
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

  const value = useMemo(
    () => ({ t, duration, playing, speed, loop, play, pause, toggle, reset, seek, setSpeed, setLoop }),
    [t, duration, playing, speed, loop, play, pause, toggle, reset, seek]
  );
  return <ClockContext.Provider value={value}>{children}</ClockContext.Provider>;
}

export function useClock() {
  const ctx = useContext(ClockContext);
  if (!ctx) throw new Error("useClock must be used inside <ClockProvider>");
  return ctx;
}
