// Communication with the Flask backend (POST /api/solve, GET /api/health).
//
// All mathematics is performed by the Python engine.  When the page is opened
// without a server (for example as a static file), the preset experiments fall
// back to *recorded backend responses* (src/data/archive.json, produced by
// scripts/export_archive.py).  Responses are tagged with their `source` so the
// interface can say plainly where numbers came from.

// The recorded archive is ~0.5 MB of JSON.  Loading it as a JSON module would
// parse it on every visit, even though it is only needed when no backend is
// reachable — so it is imported lazily as raw text and parsed only on the
// offline path.
let archivePromise = null;
function loadArchive() {
  if (!archivePromise) archivePromise = import("../data/archive.json?raw").then((m) => JSON.parse(m.default));
  return archivePromise;
}

function apiBase() {
  try {
    const fromQuery = new URLSearchParams(window.location.search).get("api");
    if (fromQuery) return fromQuery.replace(/\/$/, "");
  } catch {
    /* ignore */
  }
  return (import.meta.env && import.meta.env.VITE_API_URL) || "";
}

export class ApiError extends Error {
  constructor(message, { status = 0, unavailable = false } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.unavailable = unavailable;
  }
}

export function archiveKey(mode, p) {
  return [mode, p.m, p.c, p.k, p.y0, p.v0, p.end].map(String).join("|");
}

/**
 * Solve one system.
 * @returns {Promise<{data:object, source:'backend'|'archive'}>}
 */
export async function solve(mode, params, { samples = 601, signal } = {}) {
  const body = {
    mode,
    m: params.m,
    c: params.c,
    k: params.k,
    y0: params.y0,
    v0: params.v0,
    start: 0,
    end: params.end,
    samples,
  };

  let response;
  try {
    response = await fetch(`${apiBase()}/api/solve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error && error.name === "AbortError") throw error;
    return fromArchive(mode, params, "The backend could not be reached.");
  }

  const type = response.headers.get("content-type") || "";
  if (!type.includes("application/json")) {
    return fromArchive(mode, params, "No oscillator API is served from this address.");
  }

  const json = await response.json();
  if (response.ok && Array.isArray(json.steps) && json.plot) {
    return { data: json, source: "backend" };
  }
  if (response.status >= 500) return fromArchive(mode, params, "The backend reported an internal error.");
  throw new ApiError(json.error || `Request failed (${response.status}).`, { status: response.status });
}

/** Returns a Promise — the archive module is fetched only when this runs. */
async function fromArchive(mode, params, reason) {
  const archive = await loadArchive();
  const hit = archive[archiveKey(mode, params)];
  if (hit) return { data: hit, source: "archive", reason };
  throw new ApiError(
    `${reason} Only the four preset experiments are available from the recorded archive — run the Flask server to solve arbitrary parameters.`,
    { unavailable: true }
  );
}

export async function health() {
  try {
    const response = await fetch(`${apiBase()}/api/health`);
    const type = response.headers.get("content-type") || "";
    if (!response.ok || !type.includes("application/json")) return false;
    const json = await response.json();
    return json.status === "ok";
  } catch {
    return false;
  }
}
