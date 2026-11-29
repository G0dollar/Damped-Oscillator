"""Verify oscillator solutions using residuals and RK4 integration."""

import math


MAX_RK4_STEPS = 200_000


def ode_residual(m, c, k, y, y1, y2):
    return m * y2 + c * y1 + k * y


def rk4_step_size(eigenvalues):
    largest_eigenvalue = max(abs(value) for value in eigenvalues)
    if not math.isfinite(largest_eigenvalue):
        raise ValueError("eigenvalues must be finite for RK4 step sizing")
    if largest_eigenvalue == 0:
        return 1e-3
    return min(1e-3, 0.5 / largest_eigenvalue)


def rk4_integrate(m, c, k, y0, v0, target_time, step_size):
    if m <= 0:
        raise ValueError("the first equation coefficient must be positive")
    if not math.isfinite(target_time) or target_time < 0:
        raise ValueError("target time must be finite and nonnegative")
    if not math.isfinite(step_size) or step_size <= 0:
        raise ValueError("RK4 step size must be finite and positive")

    required_steps = target_time / step_size
    if not math.isfinite(required_steps) or required_steps > MAX_RK4_STEPS:
        raise ValueError("RK4 integration exceeds the maximum step count")
    step_count = math.ceil(required_steps)

    y = y0
    velocity = v0
    current_time = 0.0

    def acceleration(position, rate):
        return -(c / m) * rate - (k / m) * position

    for _ in range(step_count):
        h = min(step_size, target_time - current_time)

        k1_y = velocity
        k1_v = acceleration(y, velocity)

        k2_y = velocity + 0.5 * h * k1_v
        k2_v = acceleration(
            y + 0.5 * h * k1_y,
            velocity + 0.5 * h * k1_v,
        )

        k3_y = velocity + 0.5 * h * k2_v
        k3_v = acceleration(
            y + 0.5 * h * k2_y,
            velocity + 0.5 * h * k2_v,
        )

        k4_y = velocity + h * k3_v
        k4_v = acceleration(y + h * k3_y, velocity + h * k3_v)

        y += (h / 6) * (k1_y + 2 * k2_y + 2 * k3_y + k4_y)
        velocity += (h / 6) * (k1_v + 2 * k2_v + 2 * k3_v + k4_v)
        current_time += h

    return y, velocity
