// Short scholarly notes for the margins.  Case-specific notes state only
// standard consequences of the backend's classification.

export const CASE_NOTES = {
  underdamped: { roots: "Complex roots produce oscillatory behaviour.", physical: "Oscillation survives, inside a shrinking envelope." },
  overdamped: { roots: "Two distinct real roots: the response is a sum of two decaying exponentials.", physical: "Too much damping: a slow, non-oscillatory return." },
  critical: { roots: "A repeated root needs the extra solution t·e^{rt}.", physical: "Critical damping avoids oscillation." },
  undamped: { roots: "Purely imaginary roots: oscillation without decay.", physical: "No dissipation, so nothing is lost." },
  zero_stiffness: { roots: "One root is zero: the response levels off at a constant.", physical: "Nothing restores the system to y = 0." },
  free_motion: { roots: "A double zero root: motion at constant velocity.", physical: "No spring, no damping." },
};
