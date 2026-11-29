import unittest

from oscillator.classification import classify
from oscillator.eigenvalues import build_state_matrix, calculate_eigen_values


class TestEigenvalues(unittest.TestCase):
    def test_state_matrix_and_eigenvalues_match_characteristic_roots(self):
        cases = [
            ("overdamped", (1, 5, 4), [[0, 1], [-4, -5]]),
            ("critical", (1, 4, 4), [[0, 1], [-4, -4]]),
            ("underdamped", (1, 2, 5), [[0, 1], [-5, -2]]),
            ("undamped", (1, 0, 4), [[0, 1], [-4, 0]]),
            ("zero_stiffness", (1, 2, 0), [[0, 1], [0, -2]]),
            ("free_motion", (1, 0, 0), [[0, 1], [0, 0]]),
        ]

        for expected_case, parameters, expected_matrix in cases:
            with self.subTest(damping_case=expected_case):
                matrix = build_state_matrix(*parameters)
                self.assertEqual(matrix, expected_matrix)

                _, damping_case, roots = classify(*parameters)
                self.assertEqual(damping_case, expected_case)
                eigenvalues = calculate_eigen_values(matrix)
                self.assertEqual(len(eigenvalues), len(roots))

                unmatched_roots = list(roots)
                for eigenvalue in eigenvalues:
                    closest_root = min(
                        unmatched_roots,
                        key=lambda root: abs(eigenvalue - root),
                    )
                    self.assertAlmostEqual(
                        abs(eigenvalue - closest_root),
                        0,
                        delta=1e-10,
                    )
                    unmatched_roots.remove(closest_root)
                self.assertEqual(unmatched_roots, [])

    def test_state_matrix_rejects_nonpositive_mass(self):
        for mass in (0, -1):
            with self.subTest(mass=mass):
                with self.assertRaisesRegex(ValueError, "mass must be positive"):
                    build_state_matrix(mass, 1, 1)


if __name__ == "__main__":
    unittest.main()
