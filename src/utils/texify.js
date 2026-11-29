// Converts the backend's plain-text mathematics (for example
// "y = e^(-t/5)(C₁ cos(1.99t) + C₂ sin(1.99t))") into TeX for KaTeX.
// It only re-typesets; it never evaluates or alters any value.

const GREEK = {
  α: "\\alpha", β: "\\beta", γ: "\\gamma", δ: "\\delta", ε: "\\epsilon", ζ: "\\zeta", η: "\\eta",
  θ: "\\theta", λ: "\\lambda", μ: "\\mu", π: "\\pi", ρ: "\\rho", σ: "\\sigma", τ: "\\tau",
  φ: "\\varphi", ω: "\\omega", Δ: "\\Delta", Ω: "\\Omega", Σ: "\\Sigma",
};
const SUBS = { "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4", "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9" };
const SUPS = { "²": "2", "³": "3", "¹": "1" };
const FUNCS = new Set(["cos", "sin", "tan", "exp", "ln", "log"]);
const OPS = {
  "+": "+", "-": "-", "=": "=", ",": ",\\;", ":": ":\\;", ";": ";\\;",
  "≤": "\\le ", "≥": "\\ge ", "≈": "\\approx ", "±": "\\pm ", "←": "\\leftarrow ", "↔": "\\leftrightarrow ",
  "<": "<", ">": ">", "*": "\\cdot ", "×": "\\times ", "·": "\\cdot ", "−": "-",
};

const isLetter = (ch) => /[A-Za-z]/.test(ch || "");
const isDigit = (ch) => /[0-9]/.test(ch || "");
const isGreek = (ch) => ch in GREEK;

function escapeText(word) {
  return word.replace(/[\\{}$&#_%^~]/g, " ");
}

class Parser {
  constructor(src, stash) {
    this.s = src;
    this.i = 0;
    this.stash = stash;
  }

  // ---- list of nodes: {k:'atom'|'op'|'sp', tex, inner?, frac?} ------------
  parseList(stopChar) {
    const nodes = [];
    while (this.i < this.s.length) {
      const ch = this.s[this.i];
      if (stopChar && ch === stopChar) break;
      if (ch === ")" && stopChar !== ")") {
        // stray closing paren: print it
        this.i++;
        nodes.push({ k: "op", tex: ")" });
        continue;
      }
      if (/\s/.test(ch)) {
        while (this.i < this.s.length && /\s/.test(this.s[this.i])) this.i++;
        nodes.push({ k: "sp" });
        continue;
      }
      if (ch === "/") {
        this.i++;
        this.makeFraction(nodes);
        continue;
      }
      if (ch === "," && SUBS[this.s[this.i + 1]] !== undefined) {
        this.i++;
        nodes.push({ k: "op", tex: "," });
        continue;
      }
      if (OPS[ch] !== undefined) {
        this.i++;
        nodes.push({ k: "op", tex: OPS[ch] });
        continue;
      }
      if (SUBS[ch] !== undefined) {
        nodes.push({ k: "atom", tex: `{}${this.subscripts(false)}` });
        continue;
      }
      const atom = this.parseAtom();
      if (atom) nodes.push(...atom);
    }
    return nodes;
  }

  makeFraction(nodes) {
    // numerator: trailing run of adjacent atoms (skipping one spacing node when slash is spaced)
    let hadSpace = false;
    if (nodes.length && nodes[nodes.length - 1].k === "sp") {
      nodes.pop();
      hadSpace = true;
    }
    const run = [];
    while (nodes.length && nodes[nodes.length - 1].k === "atom") run.unshift(nodes.pop());
    // skip spaces after slash
    while (this.i < this.s.length && /\s/.test(this.s[this.i])) this.i++;
    const den = [];
    while (this.i < this.s.length) {
      const ch = this.s[this.i];
      if (/\s/.test(ch) || OPS[ch] !== undefined || ch === ")" || ch === "/" || ch === "]") break;
      const atom = this.parseAtom();
      if (!atom) break;
      den.push(...atom);
    }
    const unwrap = (list) => (list.length === 1 && list[0].inner !== undefined ? list[0].inner : list.map((n) => n.tex).join(""));
    if (!run.length || !den.length) {
      nodes.push({ k: "op", tex: "/" });
      return;
    }
    nodes.push({ k: "atom", tex: `\\frac{${unwrap(run)}}{${unwrap(den)}}`, frac: true });
    void hadSpace;
  }

  parseAtom() {
    const s = this.s;
    const ch = s[this.i];

    if (ch === "\uE000") {
      const end = s.indexOf("\uE001", this.i);
      const idx = Number(s.slice(this.i + 1, end));
      this.i = end + 1;
      return [{ k: "atom", tex: this.stash[idx] }];
    }

    // numbers (with optional scientific exponent)
    if (isDigit(ch) || (ch === "." && isDigit(s[this.i + 1]))) {
      const m = /^\d*\.?\d+(?:e[+-]?\d+)?|^\d+\.?/.exec(s.slice(this.i));
      const text = m[0];
      this.i += text.length;
      const sci = /^(\d*\.?\d+)e([+-]?\d+)$/.exec(text);
      let tex = text;
      if (sci) {
        const mant = sci[1];
        const exp = Number(sci[2]);
        tex = `${Number(mant) === 1 ? "" : mant + "\\times "}10^{${exp}}`;
      }
      return [this.postfix({ k: "atom", tex })];
    }

    if (ch === "(") {
      this.i++;
      const inner = this.parseList(")");
      if (s[this.i] === ")") this.i++;
      const innerTex = this.join(inner);
      const onlyFrac = inner.length === 1 && inner[0].frac;
      const tall = /\\frac|\\sqrt/.test(innerTex);
      const open = tall ? "\\left(" : "(";
      const close = tall ? "\\right)" : ")";
      const atom = { k: "atom", tex: onlyFrac ? innerTex : `${open}${innerTex}${close}`, inner: innerTex };
      return [this.postfix(atom)];
    }

    if (ch === "|") {
      const end = s.indexOf("|", this.i + 1);
      if (end > 0) {
        const sub = new Parser(s.slice(this.i + 1, end), this.stash);
        const innerTex = sub.join(sub.parseList());
        this.i = end + 1;
        return [this.postfix({ k: "atom", tex: `\\left|${innerTex}\\right|`, inner: `\\left|${innerTex}\\right|` })];
      }
      this.i++;
      return [{ k: "op", tex: "|" }];
    }

    if (ch === "√") {
      this.i++;
      return [this.sqrt()];
    }

    if (ch === "'" || ch === "′") {
      this.i++;
      return [{ k: "atom", tex: "'" }];
    }

    if (ch === "^") {
      this.i++;
      return [{ k: "op", tex: "" }];
    }

    if (isGreek(ch)) {
      this.i++;
      let tex = GREEK[ch] + " ";
      // ωd / ωn → ω_d / ω_n
      if (ch === "ω" && /[dn]/.test(s[this.i] || "") && !isLetter(s[this.i + 1])) {
        tex += `_{${s[this.i]}}`;
        this.i++;
      }
      tex += this.subscripts();
      return [this.postfix({ k: "atom", tex })];
    }

    if (isLetter(ch)) {
      const m = /^[A-Za-z]+/.exec(s.slice(this.i));
      const word = m[0];
      if (word === "sqrt") {
        this.i += 4;
        return [this.sqrt()];
      }
      const lower = word.toLowerCase();
      if (FUNCS.has(lower)) {
        this.i += word.length;
        return [{ k: "atom", tex: `\\${lower}` }];
      }
      if (word.length >= 4) {
        this.i += word.length;
        return [{ k: "atom", tex: `\\text{${escapeText(word)}}` }];
      }
      if (word.length === 3 && /^[A-Z][a-z]{2}$/.test(word)) {
        // Yes / Yes-like short words
        this.i += 3;
        return [{ k: "atom", tex: `\\text{${word}}` }];
      }
      // single variables; the last one may carry a subscript
      const out = [];
      for (let j = 0; j < word.length; j++) {
        this.i++;
        let tex = word[j];
        if (j === word.length - 1 || word.length === 1) {
          tex += this.subscripts(word.length === 1);
        }
        out.push(this.postfix({ k: "atom", tex }));
      }
      return out;
    }

    // anything else: print literally (escaped)
    this.i++;
    return [{ k: "atom", tex: escapeText(ch) }];
  }

  subscripts(allowDigit = true) {
    const s = this.s;
    let sub = "";
    while (SUBS[s[this.i]] !== undefined) {
      sub += SUBS[s[this.i]];
      this.i++;
    }
    if (!sub && allowDigit && isDigit(s[this.i]) && !isDigit(s[this.i + 1]) && !isLetter(s[this.i + 1]) && s[this.i + 1] !== ".") {
      // r1, R2, C1: single letter followed by one digit
      const prev = s[this.i - 1];
      const before = s[this.i - 2];
      if (isLetter(prev) && !isLetter(before) && !isDigit(before)) {
        sub = s[this.i];
        this.i++;
      }
    }
    return sub ? `_{${sub}}` : "";
  }

  sqrt() {
    const s = this.s;
    while (/\s/.test(s[this.i] || "")) this.i++;
    if (s[this.i] === "(") {
      this.i++;
      const inner = this.parseList(")");
      if (s[this.i] === ")") this.i++;
      return this.postfix({ k: "atom", tex: `\\sqrt{${this.join(inner)}}` });
    }
    const a = this.parseAtom();
    return { k: "atom", tex: `\\sqrt{${a ? a.map((n) => n.tex).join("") : ""}}` };
  }

  postfix(atom) {
    const s = this.s;
    let tex = atom.tex;
    let changed = false;
    for (;;) {
      const ch = s[this.i];
      if (SUPS[ch] !== undefined) {
        tex = `${tex}^{${SUPS[ch]}}`;
        this.i++;
        changed = true;
      } else if (ch === "^") {
        this.i++;
        if (s[this.i] === "(") {
          this.i++;
          const inner = this.parseList(")");
          if (s[this.i] === ")") this.i++;
          tex = `${tex}^{${this.join(inner)}}`;
        } else {
          const nxt = this.parseAtom();
          tex = `${tex}^{${nxt ? nxt.map((n) => n.tex).join("") : ""}}`;
        }
        changed = true;
      } else if (ch === "'" || ch === "′") {
        tex = `${tex}'`;
        this.i++;
        changed = true;
      } else break;
    }
    return changed ? { k: "atom", tex } : atom;
  }

  join(nodes) {
    let out = "";
    for (let j = 0; j < nodes.length; j++) {
      const n = nodes[j];
      if (n.k === "sp") {
        const prev = nodes[j - 1];
        const next = nodes[j + 1];
        if (prev && next && prev.k === "atom" && next.k === "atom") out += "\\,";
        continue;
      }
      out += n.tex;
    }
    return out;
  }
}

function parseMatrixCells(text, stash) {
  const body = text.slice(2, -2);
  const rows = body.split(/\]\s*,\s*\[/).map((row) => row.split(/\s*,\s*/));
  const cells = rows.map((row) => row.map((cell) => texifyPlain(cell, stash)).join(" & "));
  return `\\begin{bmatrix}${cells.join("\\\\")}\\end{bmatrix}`;
}

function texifyPlain(text, stash) {
  const p = new Parser(text, stash);
  return p.join(p.parseList()).trim();
}

/** Convert one line of backend mathematics to TeX. Never throws. */
export function texify(input) {
  if (input === null || input === undefined) return "";
  try {
    let text = String(input)
      .replace(/<->/g, "↔")
      .replace(/<-/g, "←")
      .replace(/\binf\b/g, "∞");
    const stash = [];
    text = text.replace(/\[\[[^\]]*(?:\][^\]]*)*?\]\]/g, (match) => {
      stash.push(parseMatrixCells(match, stash));
      return `\uE000${stash.length - 1}\uE001`;
    });
    return texifyPlain(text, stash)
      .replace(/∞/g, "\\infty ");
  } catch {
    return `\\text{${escapeText(String(input))}}`;
  }
}

/** Classify a line of backend text for layout. */
export function classifyLine(rawLine) {
  const line = rawLine.trim();
  if (!line) return { type: "blank" };
  if (line.endsWith(":") && !/=/.test(line)) return { type: "heading", text: line.slice(0, -1) };

  const yn = /^(.*?):\s*(Yes|No)$/.exec(line);
  if (yn) return { type: "check", label: yn[1], value: yn[2] === "Yes" };

  if (/\|/.test(line) && / \| /.test(line)) return { type: "row", cells: line.split(" | ") };

  const kv = /^([A-Z][a-z]+ [^:]*?):\s+([^:]+)$/.exec(line) || /^([A-Z][a-z]+):\s+([^:]+)$/.exec(line);
  if (kv) return { type: "kv", label: kv[1], tex: texify(kv[2]) };

  const prefixed = /^((?:[A-Za-z]{2,}[ ]+)+?)(?=\S+\s*=)(.+)$/.exec(line);
  if (prefixed) return { type: "labelled", label: prefixed[1].trim(), tex: texify(prefixed[2].replace(/\.$/, "")) };

  if (/=/.test(line) || /\[\[/.test(line)) {
    // an equation unless it reads as a sentence
    if (/^[A-Z][a-z]+ [a-z]+ /.test(line) && /[a-z]{4,} [a-z]{3,}/.test(line)) return { type: "prose", text: line };
    return { type: "math", tex: texify(line) };
  }
  return { type: "prose", text: line };
}
