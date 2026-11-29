import math
import unittest

from oscillator.classification import classify
from oscillator.display import format_display_number
from oscillator.initial_conditions import build_initial_condition_system
from oscillator.wronskian import calculate_wronskian
from oscillator.steps import generate_steps


class TestWronskian(unittest.TestCase):
    def test_wronskian_matches_each_damping_case_and_stays_nonzero(self):
        cases = [
            ("overdamped", (1, 5, 4), lambda t: -3 * math.exp(-5 * t)),
            ("critical", (1, 4, 4), lambda t: math.exp(-4 * t)),
            (
                "underdamped",
                (1, 2, 5),
                lambda t: 2 * math.exp(-2 * t),
            ),
            ("undamped", (1, 0, 4), lambda _t: 2),
            ("zero_stiffness", (1, 2, 0), lambda t: -2 * math.exp(-2 * t)),
            ("free_motion", (1, 0, 0), lambda _t: 1),
        ]

        for expected_case, parameters, expected_value in cases:
            with self.subTest(damping_case=expected_case):
                _, damping_case, roots = classify(*parameters)
                self.assertEqual(damping_case, expected_case)

                for t in (0, 0.5, 2):
                    with self.subTest(t=t):
                        wronskian = calculate_wronskian(damping_case, roots, t)
                        self.assertAlmostEqual(wronskian, expected_value(t))
                        self.assertNotEqual(wronskian, 0)

    def test_small_nonzero_wronskian_is_displayed_correctly(self):
        steps = generate_steps(1, 1e-13, 0, 1, 0)

        wronskian_step = next(
            step for step in steps
            if step["title"] == "Wronskian – Linear Independence"
        )

        self.assertIn("-1.000000e-13", wronskian_step["result"])
        self.assertIn("Linearly independent: Yes", wronskian_step["result"])

    def test_initial_condition_determinant_equals_wronskian_for_all_cases(self):
        cases = [
            (1, 5, 4),
            (1, 6, 9),
            (1, 2, 5),
            (1, 0, 4),
            (1, 2, 0),
            (1, 0, 0),
        ]

        for parameters in cases:
            with self.subTest(parameters=parameters):
                _, damping_case, roots = classify(*parameters)
                matrix, _ = build_initial_condition_system(
                    damping_case, roots, 1, 2
                )
                determinant = (
                    matrix[0][0] * matrix[1][1]
                    - matrix[0][1] * matrix[1][0]
                )
                wronskian_at_zero = calculate_wronskian(
                    damping_case, roots, 0
                )

                steps = generate_steps(*parameters, 1, 2)
                wronskian_step = next(
                    step for step in steps
                    if step["title"] == "Wronskian – Linear Independence"
                )
                result = wronskian_step["result"]

                self.assertLessEqual(
                    abs(determinant - wronskian_at_zero), 1e-9
                )
                self.assertIn(
                    f"W(0) = {format_display_number(wronskian_at_zero)}",
                    result,
                )
                self.assertIn(
                    "Determinant of the initial-condition matrix: "
                    f"{format_display_number(determinant)}",
                    result,
                )
                self.assertIn("They are equal: Yes", result)

    def test_unknown_damping_case_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "unknown damping type"):
            calculate_wronskian("unknown", (0, 0), 0)


if __name__ == "__main__":
    unittest.main()
