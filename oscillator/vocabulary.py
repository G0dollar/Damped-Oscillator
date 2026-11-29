"""Display vocabulary for mechanical and RLC walkthroughs."""

MECHANICAL_VOCABULARY = {
    "quantity_word": "displacement",
    "quantity_symbol": "y",
    "derivative_symbol": "y'",
    "second_derivative_symbol": "y''",
    "initial_quantity_symbol": "y₀",
    "initial_rate_symbol": "v₀",
    "rate_word": "velocity",
    "inertia_word": "mass",
    "inertia_symbol": "m",
    "damping_word": "damping",
    "damping_symbol": "c",
    "restoring_word": "stiffness",
    "restoring_symbol": "k",
    "rest_state": "equilibrium",
    "system_word": "system",
    "discriminant_text": "c² - 4mk",
    "characteristic_equation_explanation": (
        "Substitute the system parameters into the characteristic equation."
    ),
    "characteristic_equation_formula": "mr² + cr + k = 0",
    "classification_title": "Damping Classification",
    "classification_explanation": (
        "Calculate the discriminant to determine the damping regime of the oscillator."
    ),
    "discriminant_formula": "D = c² - 4mk",
    "characteristic_roots_formula": "r = (-c ± √(c² - 4mk)) / 2m",
    "damping_case_names": {
        "overdamped": "overdamped",
        "critical": "critically damped",
        "underdamped": "underdamped",
        "undamped": "undamped",
        "zero_stiffness": "zero stiffness",
        "free_motion": "free motion",
    },
    "solution_formulas": {
        "underdamped": "y = e^(αt)(C₁ cos(βt) + C₂ sin(βt))",
        "undamped": "y = C₁ cos(ωt) + C₂ sin(ωt)",
        "zero_stiffness": "y = C₁ + C₂e^(-(c/m)t)",
        "free_motion": "y = C₁ + C₂t",
        "critical": "y = e^(rt)(C₁ + C₂t)",
        "overdamped": "y = C₁e^(r₁t) + C₂e^(r₂t)",
    },
    "case_explanations": {
        "underdamped": (
            "The system has complex conjugate roots with a negative real component. "
            "Its motion oscillates while the amplitude gradually decreases over time."
        ),
        "undamped": (
            "With c = 0, the roots are purely imaginary. The system oscillates "
            "with constant amplitude and angular frequency ω = sqrt(k/m)."
        ),
        "zero_stiffness": (
            "With k = 0, there is no spring and no restoring force. Damping "
            "makes the velocity decay exponentially, while the position settles "
            "at y₀ + mv₀/c instead of returning to zero."
        ),
        "free_motion": (
            "With c = 0 and k = 0, no force acts on the system. It moves at "
            "constant velocity, so there is no equilibrium to return to."
        ),
        "critical": (
            "The system has two identical real roots. "
            "It returns to equilibrium as quickly as possible without oscillating."
        ),
        "overdamped": (
            "The system has two distinct real roots. "
            "It returns to equilibrium without oscillating, but more slowly than a critically damped system."
        ),
    },
    "initial_conditions_explanation": (
        "Apply the initial conditions {quantity_symbol}(0) = {y0} and "
        "{derivative_symbol}(0) = {v0} to determine the constants C₁ and C₂."
    ),
    "initial_conditions_formula": (
        "{quantity_symbol}(0) = {initial_quantity_symbol},   "
        "{derivative_symbol}(0) = {initial_rate_symbol}"
    ),
    "particular_solution_explanation": (
        "Substitute the calculated constants C₁ and C₂ "
        "into the general solution to obtain the particular solution."
    ),
    "wronskian_formula": "W(t) = y₁(t)y₂'(t) - y₁'(t)y₂(t)",
    "eigenvalue_expressions": {
        "overdamped": "λ₁ = r₁, λ₂ = r₂",
        "critical": "λ₁ = λ₂ = r",
        "underdamped": "λ₁,₂ = α ± βi",
        "undamped": "λ₁,₂ = ±ωi",
        "zero_stiffness": "λ₁ = 0, λ₂ = -c/m",
        "free_motion": "λ₁ = λ₂ = 0",
    },
    "state_matrix_formula": "X' = AX,  A = [[0, 1], [-k/m, -c/m]]",
    "verification_title": "Verification",
    "verification_explanation": (
        "Check the initial data, substitute the closed-form displacement into "
        "the differential equation, and compare with an independent RK4 solve."
    ),
    "verification_formula": "Residual = m y'' + c y' + k y",
    "residual_scale_formula": "|m y''| + |c y'| + |k y|",
    "initial_check_heading": "Initial-condition check:",
    "initial_quantity_check": (
        "{quantity_symbol}(0): computed {computed}; "
        "input {initial_quantity_symbol} = {input}; Match: {match}"
    ),
    "initial_rate_check": (
        "{derivative_symbol}(0): computed {computed}; "
        "input {initial_rate_symbol} = {input}; Match: {match}"
    ),
    "substitution_heading": "Closed-form substitution:",
    "substitution_table_header": (
        "t | {quantity_symbol} | {derivative_symbol} | "
        "{second_derivative_symbol} | residual"
    ),
    "residual_result_label": "Residual ≈ 0",
    "numerical_check_heading": "Independent RK4 check:",
    "rk4_step_size_label": "Step size h",
    "rk4_difference_label": (
        "Maximum absolute difference in {quantity_symbol} at t = {t1}, {t2}"
    ),
    "numerical_check_skipped": (
        "Numerical check skipped (very stiff parameters)"
    ),
    "physical_meaning_title": "Physical Meaning",
    "physical_meaning_explanation": (
        "Relate the calculated damping case to the expected displacement plot."
    ),
    "natural_frequency_formula": "Natural angular frequency ω₀ = sqrt(k/m)",
    "damping_ratio_formula": "Damping ratio ζ = c / (2 sqrt(mk))",
    "damping_ratio_not_defined": (
        "Damping ratio ζ is not defined when k = {zero}."
    ),
    "physical_case_lines": {
        "underdamped": (
            "Damped frequency ωd = β = {beta}",
            "Period T = 2π/β = {period}",
            "Envelope decay rate α = {alpha}",
            "Time constant τ = 1/|α| = {time_constant}",
            "Expect oscillations with an exponentially shrinking envelope.",
        ),
        "undamped": (
            "Period T = 2π/ω₀ = {period}",
            "No decay.",
            "Expect sustained oscillation with constant amplitude.",
        ),
        "critical": (
            "Time constant τ = 1/|r| = 2m/c = {time_constant}",
            "Expect the displacement to return to equilibrium without oscillating.",
        ),
        "overdamped": (
            "The slower root r_slow = {slow_root} has the smaller |r| and dominates after a short time.",
            "Time constant τ = 1/|r_slow| = {time_constant}",
            "Expect the faster exponential to fade first, leaving the slower decay toward equilibrium.",
        ),
        "zero_stiffness": (
            "Final settled value = y₀ + m v₀/c = {final_value}",
            "Expect velocity to decay while the displacement settles at a fixed offset.",
        ),
        "free_motion": (
            "Constant velocity v₀ = {initial_rate}.",
            "Expect a straight-line displacement with no return to equilibrium.",
        ),
    },
}

RLC_VOCABULARY = {
    "quantity_word": "charge",
    "quantity_symbol": "q",
    "derivative_symbol": "i",
    "second_derivative_symbol": "i'",
    "initial_quantity_symbol": "q₀",
    "initial_rate_symbol": "i₀",
    "rate_word": "current",
    "inertia_word": "inductance",
    "inertia_symbol": "L",
    "damping_word": "resistance",
    "damping_symbol": "R",
    "restoring_word": "reciprocal capacitance",
    "restoring_symbol": "1/C",
    "rest_state": "zero charge",
    "system_word": "circuit",
    "discriminant_text": "R² - 4L/C",
    "characteristic_equation_explanation": (
        "Substitute the inductance, resistance, and reciprocal capacitance "
        "into the characteristic equation."
    ),
    "characteristic_equation_formula": "Lr² + Rr + 1/C = 0",
    "classification_title": "Response Classification",
    "classification_explanation": (
        "Calculate the discriminant to determine the response regime of the circuit."
    ),
    "discriminant_formula": "D = R² - 4L/C",
    "characteristic_roots_formula": "r = (-R ± √(R² - 4L/C)) / 2L",
    "damping_case_names": {
        "overdamped": "overdamped",
        "critical": "critically damped",
        "underdamped": "underdamped",
        "undamped": "undamped",
    },
    "solution_formulas": {
        "underdamped": "q = e^(αt)(C₁ cos(βt) + C₂ sin(βt))",
        "undamped": "q = C₁ cos(ωt) + C₂ sin(ωt)",
        "critical": "q = e^(rt)(C₁ + C₂t)",
        "overdamped": "q = C₁e^(r₁t) + C₂e^(r₂t)",
    },
    "case_explanations": {
        "underdamped": (
            "The circuit has complex conjugate roots with a negative real component. "
            "Its charge oscillates while the amplitude gradually decreases over time."
        ),
        "undamped": (
            "With R = 0, the roots are purely imaginary. The circuit oscillates "
            "with constant charge amplitude and angular frequency ω = sqrt(1/(LC))."
        ),
        "critical": (
            "The circuit has two identical real roots. "
            "Its charge approaches zero charge as quickly as possible without oscillating."
        ),
        "overdamped": (
            "The circuit has two distinct real roots. "
            "Its charge approaches zero charge without oscillating, but more slowly "
            "than a critically damped response."
        ),
    },
    "initial_conditions_explanation": (
        "Apply the initial conditions {quantity_symbol}(0) = {y0} and "
        "{derivative_symbol}(0) = {v0} to determine the constants C₁ and C₂."
    ),
    "initial_conditions_formula": (
        "{quantity_symbol}(0) = {initial_quantity_symbol},   "
        "{derivative_symbol}(0) = {initial_rate_symbol}"
    ),
    "particular_solution_explanation": (
        "Substitute the calculated constants C₁ and C₂ "
        "into the general charge solution to obtain the particular solution."
    ),
    "wronskian_formula": "W(t) = q₁(t)i₂(t) - i₁(t)q₂(t)",
    "eigenvalue_expressions": {
        "overdamped": "λ₁ = r₁, λ₂ = r₂",
        "critical": "λ₁ = λ₂ = r",
        "underdamped": "λ₁,₂ = α ± βi",
        "undamped": "λ₁,₂ = ±ωi",
    },
    "state_matrix_formula": "X' = AX,  A = [[0, 1], [-1/(LC), -R/L]]",
    "verification_title": "Verification",
    "verification_explanation": (
        "Check the initial charge and current, substitute the closed-form charge "
        "into the circuit equation, and compare with an independent RK4 solve."
    ),
    "verification_formula": "Residual = L i' + R i + (1/C) q",
    "residual_scale_formula": "|L i'| + |R i| + |(1/C) q|",
    "initial_check_heading": "Initial-condition check:",
    "initial_quantity_check": (
        "{quantity_symbol}(0): computed {computed}; "
        "input {initial_quantity_symbol} = {input}; Match: {match}"
    ),
    "initial_rate_check": (
        "{derivative_symbol}(0): computed {computed}; "
        "input {initial_rate_symbol} = {input}; Match: {match}"
    ),
    "substitution_heading": "Closed-form substitution:",
    "substitution_table_header": (
        "t | {quantity_symbol} | {derivative_symbol} | "
        "{second_derivative_symbol} | residual"
    ),
    "residual_result_label": "Residual ≈ 0",
    "numerical_check_heading": "Independent RK4 check:",
    "rk4_step_size_label": "Step size h",
    "rk4_difference_label": (
        "Maximum absolute difference in {quantity_symbol} at t = {t1}, {t2}"
    ),
    "numerical_check_skipped": (
        "Numerical check skipped (very stiff parameters)"
    ),
    "physical_meaning_title": "Physical Meaning",
    "physical_meaning_explanation": (
        "Relate the calculated response case to the expected charge plot."
    ),
    "natural_frequency_formula": (
        "Natural angular frequency ω₀ = sqrt((1/C)/L)"
    ),
    "damping_ratio_formula": "Damping ratio ζ = R / (2 sqrt(L/C))",
    "damping_ratio_not_defined": (
        "Damping ratio ζ is not defined when 1/C = {zero}."
    ),
    "physical_case_lines": {
        "underdamped": (
            "Damped frequency ωd = β = {beta}",
            "Period T = 2π/β = {period}",
            "Envelope decay rate α = {alpha}",
            "Time constant τ = 1/|α| = {time_constant}",
            "Expect charge oscillations with an exponentially shrinking envelope.",
        ),
        "undamped": (
            "Period T = 2π/ω₀ = {period}",
            "No decay.",
            "Expect sustained charge oscillation with constant amplitude.",
        ),
        "critical": (
            "Time constant τ = 1/|r| = 2L/R = {time_constant}",
            "Expect charge to approach zero without oscillating.",
        ),
        "overdamped": (
            "The slower root r_slow = {slow_root} has the smaller |r| and dominates after a short time.",
            "Time constant τ = 1/|r_slow| = {time_constant}",
            "Expect the faster exponential to fade first, leaving the slower decay toward zero charge.",
        ),
    },
}

VOCABULARIES = {
    "mechanical": MECHANICAL_VOCABULARY,
    "rlc": RLC_VOCABULARY,
}


def get_vocabulary(mode):
    if not isinstance(mode, str) or mode not in VOCABULARIES:
        raise ValueError(f"Unknown mode: {mode!r}")
    return VOCABULARIES[mode]
