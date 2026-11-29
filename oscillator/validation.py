import math

def validate_mass_spring(m, c, k):
    for name, value in (("mass", m), ("damping", c), ("spring constant", k)):
        if not isinstance(value, (int, float)) or not math.isfinite(value):
            raise ValueError(f"{name} must be a finite number")

    if m <= 0:
        raise ValueError("mass must be greater than zero")
    if c < 0:
        raise ValueError("damping cannot be negative")
    if k < 0:
        raise ValueError("spring constant cannot be negative")
