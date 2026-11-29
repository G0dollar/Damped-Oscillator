"""Structured analysis block for the notebook front end.

This module adds NO new mathematics.  It re-uses the existing classification,
Gaussian elimination, solution, Wronskian, eigenvalue and RK4 modules and
exposes their results as structured JSON (instead of formatted text) so the
front end can plot and tabulate them without parsing prose.
"""

import math

from .classification import classify
from .eigenvalues import build_state_matrix, calculate_eigen_values
from .initial_conditions import build_initial_condition_system
from .linear_system import get_coefficient
from .solution import evaluate_solution
from .verification import (
    MAX_RK4_STEPS,
    ode_residual,
    rk4_integrate,
    rk4_step_size,
)
from .wronskian import calculate_wronskian

RK4_AGREEMENT_TOLERANCE = 1e-6


def _number(value):
    if isinstance(value, complex):
        return {"re": value.real, "im": value.imag}
    return {"re": float(value), "im": 0.0}


def _residual_row(m, c, k, damping_case, roots, c1, c2, t):
    y, y1, y2 = evaluate_solution(damping_case, roots, c1, c2, t)
    residual = ode_residual(m, c, k, y, y1, y2)
    scale = abs(m * y2) + abs(c * y1) + abs(k * y)
    tolerance = 1e-9 * scale + 1e-12
    return {
        "t": t, "y": y, "v": y1, "a": y2,
        "residual": residual, "tolerance": tolerance,
        "ok": abs(residual) <= tolerance,
    }


def _rk4_block(m, c, k, y0, v0, start, end, samples, eigenvalues,
               damping_case, roots, c1, c2, analytic_y):
    step = rk4_step_size(eigenvalues)
    block = {
        "performed": False,
        "reason": None,
        "step_size": step,
        "check_times": [1, 2],
        "max_difference_at_checks": None,
        "trajectory": None,
        "max_trajectory_difference": None,
    }

    interval_steps = 1 / step if step > 0 else math.inf
    if not math.isfinite(interval_steps) or 2 * math.ceil(interval_steps) > MAX_RK4_STEPS:
        block["reason"] = (
            "Numerical check skipped (very stiff parameters): the RK4 step "
            f"count would exceed {MAX_RK4_STEPS:,}."
        )
        return block

    differences = []
    ny, nv = y0, v0
    for target in (1, 2):
        ny, nv = rk4_integrate(m, c, k, ny, nv, 1, step)
        cy, _, _ = evaluate_solution(damping_case, roots, c1, c2, target)
        differences.append(abs(ny - cy))
    block["performed"] = True
    block["max_difference_at_checks"] = max(differences)

    duration = end - start
    dt = duration / (samples - 1)
    total_steps = (samples - 1) * max(1, math.ceil(dt / step)) if start == 0 else math.inf
    if start != 0:
        block["reason"] = (
            "RK4 trajectory is only integrated from t = 0; the plot window "
            "starts later, so only the t = 1 and t = 2 checks were run."
        )
        return block
    if total_steps > MAX_RK4_STEPS:
        block["reason"] = (
            "RK4 trajectory over the full plot window would exceed "
            f"{MAX_RK4_STEPS:,} steps; only the t = 1 and t = 2 checks were run."
        )
        return block

    trajectory = [{"t": start, "y": y0, "v": v0}]
    ry, rv = y0, v0
    max_diff = 0.0
    for index in range(1, samples):
        ry, rv = rk4_integrate(m, c, k, ry, rv, dt, step)
        t = start + duration * (index / (samples - 1))
        trajectory.append({"t": t, "y": ry, "v": rv})
        max_diff = max(max_diff, abs(ry - analytic_y[index]))
    block["trajectory"] = trajectory
    block["max_trajectory_difference"] = max_diff
    return block


def build_analysis(m, c, k, y0, v0, start, end, samples):
    discriminant, damping_case, roots = classify(m, c, k)
    matrix, rhs = build_initial_condition_system(damping_case, roots, y0, v0)
    (c1, c2), _, _ = get_coefficient(matrix, rhs)
    state_matrix = build_state_matrix(m, c, k)
    eigenvalues = calculate_eigen_values(state_matrix)

    omega0 = math.sqrt(k / m)
    zeta = c / (2 * math.sqrt(m * k)) if k > 0 else None

    # Analytical series on the plot grid (same grid as /api/solve plot points).
    duration = end - start
    analytic_y = []
    max_abs_y = 0.0
    max_residual_ratio = 0.0
    for index in range(samples):
        t = start + duration * (index / (samples - 1))
        y, y1, y2 = evaluate_solution(damping_case, roots, c1, c2, t)
        analytic_y.append(y)
        max_abs_y = max(max_abs_y, abs(y))
        scale = abs(m * y2) + abs(c * y1) + abs(k * y)
        if scale > 0:
            max_residual_ratio = max(
                max_residual_ratio, abs(ode_residual(m, c, k, y, y1, y2)) / scale
            )

    # Initial-condition check.
    iy, iv, _ = evaluate_solution(damping_case, roots, c1, c2, 0)
    initial = {
        "position": {"computed": iy, "input": y0,
                     "match": math.isclose(iy, y0, rel_tol=1e-9, abs_tol=1e-12)},
        "rate": {"computed": iv, "input": v0,
                 "match": math.isclose(iv, v0, rel_tol=1e-9, abs_tol=1e-12)},
    }

    residual_rows = [
        _residual_row(m, c, k, damping_case, roots, c1, c2, t) for t in (0, 1, 2)
    ]
    residual_ok = all(row["ok"] for row in residual_rows)

    rk4 = _rk4_block(m, c, k, y0, v0, start, end, samples, eigenvalues,
                     damping_case, roots, c1, c2, analytic_y)

    eig_sorted = sorted(eigenvalues, key=lambda z: (complex(z).real, complex(z).imag))
    root_sorted = sorted(roots, key=lambda z: (complex(z).real, complex(z).imag))
    eigen_match = all(
        math.isclose(complex(a).real, complex(b).real, rel_tol=1e-9, abs_tol=1e-9)
        and math.isclose(complex(a).imag, complex(b).imag, rel_tol=1e-9, abs_tol=1e-9)
        for a, b in zip(eig_sorted, root_sorted)
    )

    w0 = calculate_wronskian(damping_case, roots, 0)
    det = matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0]

    initial_ok = initial["position"]["match"] and initial["rate"]["match"]
    if not rk4["performed"]:
        status = "skipped"
    else:
        scale = max(1.0, max_abs_y)
        diff = rk4["max_trajectory_difference"]
        if diff is None:
            diff = rk4["max_difference_at_checks"]
        agrees = diff <= RK4_AGREEMENT_TOLERANCE * scale
        status = "verified" if (initial_ok and residual_ok and agrees) else "comparison"

    return {
        "status": status,
        "damping_case": damping_case,
        "discriminant": discriminant,
        "roots": [_number(r) for r in roots],
        "natural_frequency": omega0,
        "damping_ratio": zeta,
        "constants": {"C1": c1, "C2": c2},
        "max_abs_response": max_abs_y,
        "state_matrix": state_matrix,
        "eigenvalues": [_number(e) for e in eigenvalues],
        "eigenvalues_match_roots": eigen_match,
        "wronskian": {
            "at_zero": w0,
            "determinant": det,
            "equal": math.isclose(w0, det, rel_tol=1e-9, abs_tol=1e-12),
            "independent": w0 != 0,
        },
        "verification": {
            "initial": initial,
            "residual": {
                "rows": residual_rows,
                "ok": residual_ok,
                "max_relative_over_window": max_residual_ratio,
            },
            "rk4": rk4,
            "agreement_tolerance": RK4_AGREEMENT_TOLERANCE,
        },
    }
