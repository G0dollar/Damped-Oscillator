import math
from fractions import Fraction


def format_display_number(value):
    if isinstance(value, complex):
        real = format_display_number(value.real)
        imaginary = format_display_number(abs(value.imag))
        sign = "+" if value.imag >= 0 else "-"
        if imaginary == "1":
            imaginary_term = "i"
        elif "/" in imaginary:
            imaginary_term = f"({imaginary})i"
        else:
            imaginary_term = f"{imaginary}i"
        return f"{real} {sign} {imaginary_term}"

    if value != 0 and abs(value) < 1e-6:
            return f"{value:.6e}"

    value = float(value)
    if not math.isfinite(value):
        return str(value)
    if value == 0:
        return "0"

    fraction = Fraction(value).limit_denominator(100)
    if abs(float(fraction) - value) <= 1e-9:
        return str(fraction)
    return format(value, ".4g")
