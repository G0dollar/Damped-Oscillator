import math
from .validation import validate_mass_spring

def classify(m, c, k):
    validate_mass_spring(m, c, k)
    discriminant = c ** 2 - 4 * m * k
    damping_case = ""
    roots = set()

    tolerance = 1e-12 * max(c**2, 4 * m * k)

    if c == 0 and k == 0:
        damping_case = "free_motion"
        roots = (0.0, 0.0)
    elif k == 0 and c > 0:
        damping_case = "zero_stiffness"
        roots = (0.0, -c / m)
    elif abs(discriminant) <= tolerance :
        damping_case = "critical"
        roots = (-c / (2 * m), -c / (2 * m))
    elif discriminant > 0:
        damping_case = "overdamped"
        roots = ((-c + math.sqrt(discriminant)) / (2 * m), (-c - math.sqrt(discriminant)) / (2 * m))
    else:
        damping_case = "undamped" if c == 0 and k > 0 else "underdamped"
        roots = (complex(-c / (2 * m), math.sqrt(-discriminant) / (2 * m)), complex(-c / (2 * m), -math.sqrt(-discriminant) / (2 * m)))

    return (discriminant, damping_case, roots)
