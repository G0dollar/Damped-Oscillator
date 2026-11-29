# Damped Oscillator Unifier

This math-focused application solves one homogeneous second-order differential equation step by step and presents it as either a mass-spring system or a series RLC circuit. The mechanical model is \(m y'' + c y' + k y = 0\); the circuit model uses the same mathematics with inductance \(L\), resistance \(R\), reciprocal capacitance \(1/C\), charge \(q\), and current \(i=q'\).

## Model and damping cases

The initial conditions are \(y(0)=y_0\) and \(y'(0)=v_0\). The characteristic discriminant is \(D=c^2-4mk\). The classifier uses tolerance \(\epsilon=10^{-12}\max(c^2,4mk)\) when identifying critical damping. The special \(k=0\) cases are handled separately:

| Case           | Condition                                             |
| -------------- | ----------------------------------------------------- | --- | ----------------------------------- |
| Overdamped     | \(D>\epsilon\): two distinct real roots               |
| Critical       | \(                                                    | D   | \le\epsilon\): a repeated real root |
| Underdamped    | \(D<-\epsilon\) and \(c>0\): complex roots with decay |
| Undamped       | \(c=0,\ k>0\): sustained oscillation                  |
| Zero stiffness | \(k=0,\ c>0\): mechanical mode only                   |
| Free motion    | \(c=0,\ k=0\): mechanical mode only                   |

RLC mode requires \(1/C>0\), so zero stiffness and free motion are not available in that mode.

## Mechanical-to-circuit mapping

| Mass-spring          | Series RLC      |
| -------------------- | --------------- |
| \(m\)                | \(L\)           |
| \(c\)                | \(R\)           |
| \(k\)                | \(1/C\)         |
| \(y\) (displacement) | \(q\) (charge)  |
| \(y'\) (velocity)    | \(i\) (current) |
| \(y_0\)              | \(q_0\)         |
| \(v_0\)              | \(i_0\)         |

## Walkthrough

1. Characteristic Equation
2. Damping Classification (RLC mode: Response Classification)
3. Characteristic Roots
4. General Solution
5. Wronskian – Linear Independence
6. Initial Conditions
7. Particular Solution
8. Verification
9. State Matrix and Eigenvalues
10. Physical Meaning

## Implementation and dependencies

The project implements Gaussian elimination with recorded row operations, the 2x2 eigenvalue calculation from trace and determinant, Wronskian formulas, and an independent RK4 verification check. Its number formatter handles display rounding, simple fractions, and small values in scientific notation.

Flask is the only third-party runtime dependency. The remaining code uses the Python standard library. The project does not use SymPy, NumPy, or SciPy.

## API

`POST /api/solve` accepts a JSON object. `mode` is optional and defaults to `"mechanical"`; its supported values are `"mechanical"` and `"rlc"`. The required fields are:

- `m`, `c`, `k`: finite numbers; \(m>0,\ c\ge0,\ k\ge0\). In RLC mode these represent \(L,\ R,\ 1/C\), and `k` must be greater than zero.
- `y0`, `v0`: finite initial values (RLC mode: \(q_0,\ i_0\)).
- `start`, `end`: finite times with `end > start`.
- `samples`: integer from 2 through 2001.

Successful responses have this shape (`...` and type placeholders are illustrative):

```text
{
  "steps": [
    {
      "title": "...",
      "explanation": "...",
      "formula": "...",
      "result": "..." or { "structured": "result" }
    },
    ...
  ],
  "plot": {
    "points": [{"t": <number>, "y": <number>}, ...]
  }
}
```

Each step includes `title`, `explanation`, `formula`, and `result`; the Initial Conditions result is structured data containing the starting augmented matrix, row-operation trace, and constants. Plot points contain `t` and the numerical solution under `y`.

Invalid request bodies, fields, basic parameter values, or sample counts return HTTP 400. HTTP 422 is returned for an unknown mode, nonpositive RLC `k` (\(1/C\)), a non-finite discriminant or solution, numeric overflow, or a computation that cannot produce a finite solution. `GET /api/health` returns the health status.

## Limitations

The model is second-order, has constant coefficients, and is homogeneous; it has no forcing term. For very stiff parameters, the independent RK4 comparison is skipped when its required step count would exceed 200,000.

## Run on Windows

Run these commands in PowerShell from the project directory:

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python app.py
```

Open `http://127.0.0.1:5000`. To run the tests from the project directory:

```powershell
python -m unittest discover
```

## Project layout

- `app.py` — Flask routes, input validation, response assembly, and plot sampling.
- `requirements.txt` — third-party Python dependency list (Flask).
- `oscillator/` — math, validation, vocabulary, solution, and walkthrough modules.
- `oscillator/__init__.py` — marks the math modules as a Python package.
- `oscillator/classification.py` — discriminant tolerance, damping case, and roots.
- `oscillator/display.py` — display formatting for numbers and roots.
- `oscillator/eigenvalues.py` — state matrix and trace/determinant eigenvalue routine.
- `oscillator/initial_conditions.py` — 2x2 initial-condition coefficient system.
- `oscillator/linear_system.py` — Gaussian elimination and row-operation trace.
- `oscillator/solution.py` — closed-form solution and derivative evaluation.
- `oscillator/solver.py` — combines classification, constants, and solution evaluation.
- `oscillator/steps.py` — assembles the ordered walkthrough and verification results.
- `oscillator/validation.py` — mechanical parameter validation.
- `oscillator/verification.py` — ODE residual and RK4 integration.
- `oscillator/vocabulary.py` — mechanical and RLC display terms.
- `oscillator/wronskian.py` — Wronskian calculation by damping case.
- `static/css/` — page styles.
- `static/js/` — browser-side inputs, mode handling, rendering, and plotting.
- `templates/index.html` — single-page application template.
- `tests/test_app.py` — Flask route and request-validation tests.
- `tests/test_eigenvalues.py` — state-matrix and eigenvalue tests.
- `tests/test_physical_meaning.py` — physical-meaning output tests.
- `tests/test_solver.py` — solver and damping-classification tests.
- `tests/test_steps_formatting.py` — walkthrough order, display, and RLC tests.
- `tests/test_verification.py` — residual and RK4 verification tests.
- `tests/test_wronskian.py` — Wronskian and determinant comparison tests.
- `Solutions/` — handwritten mathematical derivations grouped by stage.
- `Solutions/stage0math/` — characteristic equation and damping-case derivations.
- `Solutions/stage1math/` — general-solution derivations.
- `Solutions/stage2math/` — solution derivative derivations.
- `Solutions/stage4math/` — Wronskian derivations.
- `scripts/create_zip.ps1` — creates a clean, timestamped project archive.
