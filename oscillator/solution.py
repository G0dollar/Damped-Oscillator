import math

def evaluate_solution(damping_case, roots, C1, C2, t):
    r1, r2 = roots
    if damping_case in ("overdamped", "zero_stiffness"):
        y = C1 * math.exp(r1 * t) + C2 * math.exp(r2 * t)
        y1 = C1 * r1 * math.exp(r1 * t) + C2 * r2 * math.exp(r2 * t)
        y2 = C1 * r1 ** 2 * math.exp(r1 * t) + C2 * r2 ** 2 * math.exp(r2 * t)
    elif damping_case in ("critical", "free_motion"):
        y = math.exp(r1 * t) * (C1 + C2 * t)
        y1 = math.exp(r1 * t) * (r1 * (C1 + C2 * t) + C2)
        y2 = r1 * math.exp(r1 * t) * (r1 * (C1 + C2 * t) + 2 * C2)
    elif damping_case in ("underdamped", "undamped"):
        alpha = r1.real
        beta = abs(r1.imag)
        base = C1 * math.cos(beta * t) + C2 * math.sin(beta * t)
        base_derivative = beta * (-C1 * math.sin(beta * t) + C2 * math.cos(beta * t))
        y = math.exp(alpha * t) * base
        y1 = math.exp(alpha * t) * (alpha * base + base_derivative)
        y2 = math.exp(alpha * t) * ((alpha**2 - beta**2) * base + 2 * alpha * base_derivative)
    else:
        raise ValueError("unknown damping case")
    return (y, y1, y2)
