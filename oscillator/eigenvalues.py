"""Build state matrices and calculate their eigenvalues."""

import cmath
import math


def build_state_matrix(m, c, k):
    if m <= 0:
        raise ValueError("mass must be positive")

    return [[0, 1], [-k / m, -c / m]]


def calculate_eigen_values(state_matrix):
    a, b = state_matrix[0]
    c, d = state_matrix[1]

    trace = a + d
    determinant = (a * d) - (b * c)

    discriminant = trace**2 - 4 * determinant

    if discriminant >= 0:
        sqrt_discriminant = math.sqrt(discriminant)
    else:
        sqrt_discriminant = cmath.sqrt(discriminant)

    lambda1 = (trace + sqrt_discriminant) / 2
    lambda2 = (trace - sqrt_discriminant) / 2

    return lambda1, lambda2
