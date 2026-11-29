"""Flask application for the damped-oscillator walkthrough."""

import math
from flask import Flask, jsonify, render_template, request
from oscillator.steps import generate_steps
from oscillator.solver import solve


REQUIRED_FIELDS = ("m", "c", "k", "y0", "v0", "start", "end", "samples")
NUMERIC_FIELDS = ("m", "c", "k", "y0", "v0", "start", "end")


def _finite_number(data: dict, field: str) -> float:
    value = data[field]
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError(f"'{field}' must be a number.")
    try:
        number = float(value)
    except OverflowError as error:
        raise ValueError(f"'{field}' must be finite.") from error
    if not math.isfinite(number):
        raise ValueError(f"'{field}' must be finite.")
    return number


def create_app() -> Flask:
    app = Flask(__name__)

    @app.get("/")
    def index():
        return render_template("index.html")

    @app.get("/api/health")
    def health():
        return jsonify({"status": "ok"})

    @app.route("/api/solve", methods=["POST"])
    def api_solve():
        data = request.get_json(silent=True)
        if not isinstance(data, dict):
            return jsonify({"error": "Request body must be a valid JSON object."}), 400

        mode = data.get("mode", "mechanical")
        if mode not in ("mechanical", "rlc"):
            return jsonify({
                "error": "mode must be 'mechanical' or 'rlc'."
            }), 422

        missing_fields = [field for field in REQUIRED_FIELDS if field not in data]
        if missing_fields:
            return jsonify({
                "error": f"Missing required field(s): {', '.join(missing_fields)}."
            }), 400

        try:
            values = {
                field: _finite_number(data, field)
                for field in NUMERIC_FIELDS
            }
        except ValueError as error:
            return jsonify({"error": str(error)}), 400

        m, c, k = values["m"], values["c"], values["k"]
        y0, v0 = values["y0"], values["v0"]
        start, end = values["start"], values["end"]
        samples = data["samples"]

        if m <= 0:
            return jsonify({"error": "'m' must be greater than zero."}), 400
        if c < 0:
            return jsonify({"error": "'c' must be nonnegative."}), 400
        if mode == "rlc" and k <= 0:
            return jsonify({
                "error": "1/C must be greater than zero."
            }), 422
        if k < 0:
            return jsonify({"error": "'k' must be nonnegative."}), 400
        if end <= start:
            return jsonify({"error": "'end' must be greater than 'start'."}), 400
        if not math.isfinite(end - start):
            return jsonify({"error": "The requested time interval is too large."}), 400
        if (
            isinstance(samples, bool)
            or not isinstance(samples, int)
            or not 2 <= samples <= 2001
        ):
            return jsonify({
                "error": "'samples' must be an integer between 2 and 2001."
            }), 400

        try:
            discriminant = c**2 - 4 * m * k
            if not math.isfinite(discriminant):
                return jsonify({
                    "error": "These parameters produce a non-finite discriminant."
                }), 422

            steps = generate_steps(m, c, k, y0, v0, mode=mode)
            points = []
            duration = end - start

            for index in range(samples):
                t = start + duration * (index / (samples - 1))
                _, y, _, _ = solve(m, c, k, y0, v0, t)
                if not math.isfinite(t) or not math.isfinite(y):
                    return jsonify({
                        "error": "These inputs produce non-finite solution values."
                    }), 422
                points.append({"t": t, "y": y})
        except OverflowError:
            return jsonify({
                "error": "These inputs exceed the finite numeric range."
            }), 422
        except (ValueError, ZeroDivisionError) as error:
            return jsonify({
                "error": f"Unable to compute a finite solution: {error}"
            }), 422

        return jsonify({"steps": steps, "plot": {"points": points}})

    return app


app = create_app()


if __name__ == "__main__":
    app.run()
