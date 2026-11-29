import unittest

from oscillator.steps import generate_steps


class TestPhysicalMeaning(unittest.TestCase):
    def physical_meaning_result(self, *parameters, mode="mechanical"):
        steps = generate_steps(*parameters, mode=mode)
        titles = [step["title"] for step in steps]
        self.assertEqual(
            titles.index("Physical Meaning"),
            titles.index("State Matrix and Eigenvalues") + 1,
        )
        step = next(step for step in steps if step["title"] == "Physical Meaning")
        self.assertIsInstance(step["result"], str)
        return step["result"]

    def test_underdamped_physical_values(self):
        result = self.physical_meaning_result(1, 2, 5, 3, 4)

        self.assertIn("ω₀ = sqrt(k/m) = 2.236", result)
        self.assertIn("ζ = c / (2 sqrt(mk)) = 0.4472", result)
        self.assertIn("Damped frequency ωd = β = 2", result)
        self.assertIn("Period T = 2π/β = 3.142", result)
        self.assertIn("Envelope decay rate α = -1", result)
        self.assertIn("Time constant τ = 1/|α| = 1", result)

    def test_overdamped_physical_values(self):
        result = self.physical_meaning_result(1, 5, 4, 3, 4)

        self.assertIn("ω₀ = sqrt(k/m) = 2", result)
        self.assertIn("ζ = c / (2 sqrt(mk)) = 5/4", result)
        self.assertIn("r_slow = -1", result)
        self.assertIn("Time constant τ = 1/|r_slow| = 1", result)

    def test_critical_physical_values(self):
        result = self.physical_meaning_result(1, 6, 9, 3, 4)

        self.assertIn("ω₀ = sqrt(k/m) = 3", result)
        self.assertIn("ζ = c / (2 sqrt(mk)) = 1", result)
        self.assertIn("Time constant τ = 1/|r| = 2m/c = 1/3", result)

    def test_undamped_physical_values(self):
        result = self.physical_meaning_result(1, 0, 4, 3, 4)

        self.assertIn("ω₀ = sqrt(k/m) = 2", result)
        self.assertIn("ζ = c / (2 sqrt(mk)) = 0", result)
        self.assertIn("Period T = 2π/ω₀ = 3.142", result)
        self.assertIn("No decay.", result)

    def test_zero_stiffness_and_free_motion_physical_values(self):
        zero_stiffness = self.physical_meaning_result(1, 2, 0, 3, 4)
        self.assertIn("Damping ratio ζ is not defined when k = 0.", zero_stiffness)
        self.assertIn("Final settled value = y₀ + m v₀/c = 5", zero_stiffness)

        free_motion = self.physical_meaning_result(1, 0, 0, 3, 4)
        self.assertIn("Constant velocity v₀ = 4.", free_motion)
        self.assertIn("no return to equilibrium", free_motion)

    def test_rlc_physical_meaning_uses_circuit_vocabulary(self):
        result = self.physical_meaning_result(1, 2, 5, 3, 4, mode="rlc")

        self.assertIn("ω₀ = sqrt((1/C)/L) = 2.236", result)
        self.assertIn("ζ = R / (2 sqrt(L/C)) = 0.4472", result)
        self.assertIn("charge", result)
        self.assertNotIn("equilibrium", result)


if __name__ == "__main__":
    unittest.main()
