// Interpolation of the backend-computed solution.  The only source of
// values is the plot samples returned by POST /api/solve.

export class Trajectory {
  /**
   * @param {{t:number,y:number,v?:number,a?:number}[]} points backend samples
   */
  constructor(points) {
    const n = points.length;
    this.n = n;
    this.T = new Float64Array(n);
    this.Y = new Float64Array(n);
    this.V = new Float64Array(n);
    this.A = new Float64Array(n);
    points.forEach((p, i) => {
      this.T[i] = p.t;
      this.Y[i] = p.y;
    });
    const hasV = points.every((p) => typeof p.v === "number");
    const hasA = points.every((p) => typeof p.a === "number");
    if (hasV) points.forEach((p, i) => (this.V[i] = p.v));
    else this.#differentiate(this.Y, this.V);
    if (hasA) points.forEach((p, i) => (this.A[i] = p.a));
    else this.#differentiate(this.V, this.A);
    this.t0 = this.T[0];
    this.t1 = this.T[n - 1];
    this.dt = (this.t1 - this.t0) / (n - 1);
    this.derivativesFromBackend = hasV;
  }

  #differentiate(src, dst) {
    const n = this.n;
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1);
      const b = Math.min(n - 1, i + 1);
      dst[i] = (src[b] - src[a]) / (this.T[b] - this.T[a]);
    }
  }

  get duration() {
    return this.t1 - this.t0;
  }

  /** Cubic Hermite interpolation of y (using v) and v (using a). */
  at(t) {
    const tt = Math.min(this.t1, Math.max(this.t0, t));
    let i = Math.floor((tt - this.t0) / this.dt);
    if (i >= this.n - 1) i = this.n - 2;
    if (i < 0) i = 0;
    const h = this.T[i + 1] - this.T[i];
    const s = (tt - this.T[i]) / h;
    const s2 = s * s;
    const s3 = s2 * s;
    const h00 = 2 * s3 - 3 * s2 + 1;
    const h10 = s3 - 2 * s2 + s;
    const h01 = -2 * s3 + 3 * s2;
    const h11 = s3 - s2;
    const y = h00 * this.Y[i] + h10 * h * this.V[i] + h01 * this.Y[i + 1] + h11 * h * this.V[i + 1];
    const v = h00 * this.V[i] + h10 * h * this.A[i] + h01 * this.V[i + 1] + h11 * h * this.A[i + 1];
    return { t: tt, y, v };
  }

  maxAbs(key) {
    const arr = key === "v" ? this.V : this.Y;
    let m = 0;
    for (let i = 0; i < this.n; i++) m = Math.max(m, Math.abs(arr[i]));
    return m;
  }

  /** Array form for plotting. */
  series(key = "y") {
    const arr = key === "v" ? this.V : this.Y;
    return { x: Array.from(this.T), y: Array.from(arr) };
  }
}
