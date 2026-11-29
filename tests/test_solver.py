from oscillator.solver import solve
from oscillator.verification import ode_residual
from oscillator.classification import classify
from oscillator.steps import DAMPING_CASE_DISPLAY_NAMES, generate_steps

import math
import unittest

def residual_is_zero(m, c, k, y0, v0, t):
    _, y, y1, y2 = solve(m, c, k, y0, v0, t)
    ans = ode_residual(m, c, k, y, y1 ,y2)
    return math.isclose(ans, 0.0, abs_tol=1e-10)

class TestSolver(unittest.TestCase):

    def test_classification_matches_hand_solved_roots(self):
        cases = [
            ((1, 5, 4), "overdamped", (-1, -4)),
            ((2, 9, 4), "overdamped", (-0.5, -4)),
            ((1, 6, 9), "critical", (-3, -3)),
            ((2, 4, 2), "critical", (-1, -1)),
            ((1, 2, 5), "underdamped", (complex(-1, 2), complex(-1, -2))),
            ((2, 2, 5), "underdamped", (complex(-0.5, 1.5), complex(-0.5, -1.5))),
            ((1, 0, 4), "undamped", (complex(0, 2), complex(0, -2))),
            ((1, 2, 0), "zero_stiffness", (0, -2)),
            ((1, 0, 0), "free_motion", (0, 0)),
        ]

        for parameters, expected_case, expected_roots in cases:
            with self.subTest(parameters=parameters):
                _, damping_case, roots = classify(*parameters)
                self.assertEqual(damping_case, expected_case)
                for actual, expected in zip(roots, expected_roots):
                    if isinstance(expected, complex):
                        self.assertAlmostEqual(actual.real, expected.real, delta=1e-10)
                        self.assertAlmostEqual(actual.imag, expected.imag, delta=1e-10)
                    else:
                        self.assertAlmostEqual(actual, expected, delta=1e-10)

    def test_classifier_cases_have_display_names(self):
        parameters = [
            (1, 5, 4),
            (1, 4, 4),
            (1, 2, 5),
            (1, 0, 4),
            (1, 2, 0),
            (1, 0, 0),
        ]

        for values in parameters:
            with self.subTest(parameters=values):
                _, damping_case, _ = classify(*values)
                self.assertIn(damping_case, DAMPING_CASE_DISPLAY_NAMES)

    def test_hand_solved_overdamped_constants(self):
        constants, _, _, _ = solve(1, 5, 4, 2, -1, 0)
        self.assertAlmostEqual(constants[0], 7 / 3, delta=1e-10)
        self.assertAlmostEqual(constants[1], -1 / 3, delta=1e-10)

        # TODO: Add constants for other cases after teammates hand-solve them.

    def test_undamped(self):
        self.assertTrue(residual_is_zero(1, 0, 5, 3, 4, 0.5))

    def test_undamped_classification(self):
        _, damping_case, roots = classify(1, 0, 4)

        self.assertEqual(damping_case, "undamped")
        self.assertEqual(roots, (2j, -2j))

    def test_underdamped(self):
        self.assertTrue(residual_is_zero(1, 2, 5, 3, 4, 0.5))

    def test_critical(self):
        self.assertTrue(residual_is_zero(1, 4, 4, 3, 4, 0.5))

    def test_overdamped(self):
        self.assertTrue(residual_is_zero(1, 5, 4, 3, 4, 0.5))

    def test_zero_stiffness(self):
        self.assertTrue(residual_is_zero(1, 2, 0, 3, 4, 0.5))

    def test_zero_stiffness_classification_and_final_offset(self):
        _, damping_case, roots = classify(1, 2, 0)
        constants, position, velocity, _ = solve(1, 2, 0, 3, 4, 20)

        self.assertEqual(damping_case, "zero_stiffness")
        self.assertEqual(roots, (0.0, -2.0))
        self.assertAlmostEqual(constants[0], 5.0)
        self.assertAlmostEqual(position, 5.0)
        self.assertAlmostEqual(velocity, 0.0)

        steps = generate_steps(1, 2, 0, 3, 4)
        general_solution = next(
            step for step in steps if step["title"] == "General Solution"
        )
        classification = next(
            step for step in steps if step["title"] == "Damping Classification"
        )
        self.assertIn("zero stiffness", classification["result"])
        self.assertIn("settles at y₀ + mv₀/c", general_solution["explanation"])

    def test_free_motion_classification_and_solution(self):
        _, damping_case, roots = classify(1, 0, 0)
        constants, position, velocity, acceleration = solve(1, 0, 0, 3, 4, 2)

        self.assertEqual(damping_case, "free_motion")
        self.assertEqual(roots, (0, 0))
        self.assertEqual(constants, (3, 4))
        self.assertEqual(position, 11)
        self.assertEqual(velocity, 4)
        self.assertEqual(acceleration, 0)

        steps = generate_steps(1, 0, 0, 3, 4)
        root_step = next(step for step in steps if step["title"] == "Characteristic Roots")
        general_solution = next(step for step in steps if step["title"] == "General Solution")
        particular_solution = next(step for step in steps if step["title"] == "Particular Solution")
        classification = next(
            step for step in steps if step["title"] == "Damping Classification"
        )
        self.assertEqual(root_step["result"], "r1 = r2 = 0")
        self.assertIn("free motion", classification["result"])
        self.assertIn("no force acts", general_solution["explanation"])
        self.assertEqual(general_solution["formula"], "y = C₁ + C₂t")
        self.assertEqual(general_solution["result"], "y = C₁ + C₂t")
        self.assertEqual(particular_solution["result"], "y = 3 + 4t")

    def test_initial_conditions(self):
        cases = [
            (1, 2, 5),
            (1, 4, 4),
            (1, 5, 4),
            (1, 0, 5),
            (1, 2, 0)
        ]

        y0 = 3
        v0 = 4

        for m, c, k in cases:
            _, y, y1, _ = solve(m, c, k, y0, v0, 0)

            self.assertAlmostEqual(y, y0, places=10)
            self.assertAlmostEqual(y1, v0, places=10)