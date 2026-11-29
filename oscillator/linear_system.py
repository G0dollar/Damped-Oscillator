"""Gaussian elimination with a trace of elementary row operations."""

from .display import format_display_number


def get_coefficient(matrix, two_value):
    augmented = [
        [float(matrix[row][0]), float(matrix[row][1]), float(two_value[row])]
        for row in range(2)
    ]
    operations = []
    history = []

    def record(operation):
        operations.append(operation)
        history.append([row[:] for row in augmented])

    if abs(augmented[1][0]) > abs(augmented[0][0]):
        augmented[0], augmented[1] = augmented[1], augmented[0]
        record("R1 <-> R2")

    if augmented[0][0] == 0:
        raise ValueError("The system does not have a unique solution.")

    pivot = augmented[0][0]
    if pivot != 1:
        augmented[0] = [value / pivot for value in augmented[0]]
        divisor = format_display_number(pivot)
        if "/" in divisor:
            divisor = f"({divisor})"
        record(f"R1 <- R1 / {divisor}")

    factor = augmented[1][0]
    if factor != 0:
        augmented[1] = [
            augmented[1][column] - factor * augmented[0][column]
            for column in range(3)
        ]
        multiplier = format_display_number(abs(factor))
        multiplier_text = f"({multiplier}) " if multiplier != "1" else ""
        if factor < 0:
            record(f"R2 <- R2 + {multiplier_text}R1")
        else:
            record(f"R2 <- R2 - {multiplier_text}R1")

    if augmented[1][1] == 0:
        raise ValueError("The system does not have a unique solution.")

    pivot = augmented[1][1]
    if pivot != 1:
        augmented[1] = [value / pivot for value in augmented[1]]
        divisor = format_display_number(pivot)
        if "/" in divisor:
            divisor = f"({divisor})"
        record(f"R2 <- R2 / {divisor}")

    factor = augmented[0][1]
    if factor != 0:
        augmented[0] = [
            augmented[0][column] - factor * augmented[1][column]
            for column in range(3)
        ]
        multiplier = format_display_number(abs(factor))
        multiplier_text = f"({multiplier}) " if multiplier != "1" else ""
        if factor < 0:
            record(f"R1 <- R1 + {multiplier_text}R2")
        else:
            record(f"R1 <- R1 - {multiplier_text}R2")

    return (augmented[0][2], augmented[1][2]), operations, history
