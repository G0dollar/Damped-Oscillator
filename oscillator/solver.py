from .validation import validate_mass_spring
from .classification import classify
from .initial_conditions import build_initial_condition_system
from .linear_system import get_coefficient
from .solution import evaluate_solution

def solve(m, c, k, y0, v0, t):
    validate_mass_spring(m, c, k)
    _, damping_case, roots = classify(m, c, k)
    matrix, rhs = build_initial_condition_system(damping_case, roots, y0, v0)
    cx, _, _ = get_coefficient(matrix, rhs)
    c1, c2 = cx
    y, y1, y2 = evaluate_solution(damping_case, roots, c1, c2, t)
    return (cx, y, y1, y2)