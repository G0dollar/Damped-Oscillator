def build_initial_condition_system(damping_case, roots, y0, v0):
    r1, r2 = roots
    if damping_case in ("overdamped", "zero_stiffness"):
        matrix = [[1, 1], [r1, r2]]
    elif damping_case in ("critical", "free_motion"):
        matrix = [[1, 0], [r1, 1]]
    elif damping_case in ("underdamped", "undamped"):
        matrix = [[1, 0], [r1.real, abs(r1.imag)]]
    else:
        raise ValueError("unknown damping case")
    return (matrix, [y0, v0])