"""Calculate the Wronskian for each damping case."""

import math


def calculate_wronskian(damping_type, roots, t):
    r1, r2 = roots
    if damping_type == "underdamped" or damping_type == "undamped":
        a = r1.real
        b = abs(r1.imag)
        return b * math.exp(2 * a * t)
    elif damping_type == "critical" or damping_type == "free_motion":
        return math.exp(2 * r1.real * t)
    elif damping_type == "overdamped" or damping_type == "zero_stiffness":
        return (r2 - r1) * math.exp((r1 + r2) * t)
    else:
        raise ValueError("unknown damping type")
