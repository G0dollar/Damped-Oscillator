import math
import unittest

from oscillator.steps import generate_steps
from oscillator.verification import rk4_integrate


class TestVerification(unittest.TestCase):
    def test_verification_step_checks_residual_and_rk4_for_damping_cases(self):
        cases = (
            (1, 5, 4, 2, -1),
            (1, 2, 5, 3, 4),
        )

        for parameters in cases:
            with self.subTest(parameters=parameters):
                steps = generate_steps(*parameters)
                titles = [step["title"] for step in steps]
                verification_step = next(
                    step for step in steps if step["title"] == "Verification"
                )

                self.assertEqual(
                    titles.index("Verification"),
                    titles.index("Particular Solution") + 1,
                )
                self.assertIsInstance(verification_step["result"], str)
                self.assertIn("Initial-condition check:", verification_step["result"])
                self.assertIn("Match: Yes", verification_step["result"])
                self.assertIn("Residual ≈ 0: Yes", verification_step["result"])
                self.assertIn(
                    "|residual| ≤ 1e-9",
                    verification_step["formula"],
                )
                self.assertIn("+ 1e-12", verification_step["formula"])
                self.assertNotIn("1.000000e-09", verification_step["formula"])
                self.assertNotIn("1.000000e-12", verification_step["formula"])

                difference_line = next(
                    line
                    for line in verification_step["result"].splitlines()
                    if line.startswith("Maximum absolute difference")
                )
                difference = float(difference_line.rsplit(": ", 1)[1])
                self.assertLess(difference, 1e-6)

    def test_rk4_solves_the_unit_harmonic_oscillator(self):
        y, _ = rk4_integrate(1, 0, 1, 1, 0, 1, 1e-3)

        self.assertAlmostEqual(y, math.cos(1), delta=1e-6)

    def test_verification_skips_rk4_for_very_stiff_parameters(self):
        steps = generate_steps(1, 100_000, 1, 1, 0)
        verification_step = next(
            step for step in steps if step["title"] == "Verification"
        )

        self.assertIn(
            "Numerical check skipped (very stiff parameters)",
            verification_step["result"],
        )

    def test_rlc_verification_uses_charge_and_current_symbols(self):
        steps = generate_steps(1, 2, 5, 3, 4, mode="rlc")
        verification_step = next(
            step for step in steps if step["title"] == "Verification"
        )

        self.assertIn("q(0)", verification_step["result"])
        self.assertIn("i(0)", verification_step["result"])
        self.assertIn("q | i | i'", verification_step["result"])


if __name__ == "__main__":
    unittest.main()
