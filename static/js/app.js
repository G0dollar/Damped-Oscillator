const form = document.querySelector("#solve-form");
const errorBox = document.querySelector("#form-error");
const submitButton = form.querySelector('button[type="submit"]');
const submitLabel = submitButton.querySelector(".button-label");
const resultsSection = document.querySelector("#results");
const stepList = document.querySelector("#step-list");
const responsePlot = document.querySelector("#response-plot");
const resultSummary = document.querySelector("#result-summary");
const solutionSummary = document.querySelector("#solution-summary");
const exampleButtons = [...document.querySelectorAll(".example-button")];
const modeInputs = [...document.querySelectorAll('input[name="model-mode"]')];
const playToggle = document.querySelector("#play-toggle");
const animationTime = document.querySelector("#animation-time");
const visualStatus = document.querySelector("#visual-status");

const svgNamespace = "http://www.w3.org/2000/svg";
const animationDuration = 12000;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

const exampleSets = {
  overdamped: { m: 1, c: 5, k: 4, y0: 2, v0: -1 },
  critical: { m: 1, c: 6, k: 9, y0: 3, v0: 4 },
  underdamped: { m: 1, c: 2, k: 5, y0: 3, v0: 4 },
  undamped: { m: 1, c: 0, k: 4, y0: 3, v0: 4 },
};

let activeMode = "mechanical";
let responsePoints = [];
let animationProgress = 0;
let animationFrame = null;
let animationStartTime = 0;
let animationStartProgress = 0;
let plotMarker = null;
let plotX = null;
let plotY = null;
let electronPhase = 0;
let electronTrackLength = 0;

const modeSettings = {
  mechanical: {
    equation: "m y″ + c y′ + ky = 0",
    title: "Spring-mass system",
    description:
      "The block moves with displacement y(t); the coil visualizes the restoring element.",
    parameters: {
      m: ["Mass", "m", "kg", "m > 0", "Mass slider"],
      c: ["Damping", "c", "N·s/m", "c ≥ 0", "Damping slider"],
      k: ["Stiffness", "k", "N/m", "k ≥ 0", "Stiffness slider"],
      y0: ["Initial position", "y₀", "m", "", "Initial position slider"],
      v0: ["Initial velocity", "v₀", "m/s", "", "Initial velocity slider"],
    },
    primaryLabel: "Displacement y(t)",
    secondaryLabel: "Velocity y′(t)",
    responseTitle: "Displacement y(t)",
    responseUnit: "m",
    responseAria: "Spring-mass displacement over time",
  },
  rlc: {
    equation: "L q″ + R q′ + (1/C)q = 0",
    title: "Series RLC circuit",
    description:
      "Charge q(t) evolves around the circuit; moving markers show current direction and relative strength.",
    parameters: {
      m: ["Inductance", "L", "H", "L > 0", "Inductance slider"],
      c: ["Resistance", "R", "Ω", "R ≥ 0", "Resistance slider"],
      k: ["Reciprocal capacitance", "1/C", "F⁻¹", "1/C > 0", "Reciprocal capacitance slider"],
      y0: ["Initial charge", "q₀", "C", "", "Initial charge slider"],
      v0: ["Initial current", "i₀", "A", "", "Initial current slider"],
    },
    primaryLabel: "Charge q(t)",
    secondaryLabel: "Current i(t) ≈ Δq/Δt",
    responseTitle: "Charge q(t)",
    responseUnit: "C",
    responseAria: "RLC circuit charge over time",
  },
};

function showError(message) {
  errorBox.textContent = message;
  errorBox.hidden = false;
  errorBox.focus();
}

function clearError() {
  errorBox.textContent = "";
  errorBox.hidden = true;
}

function svgElement(name, attributes = {}, text = "") {
  const element = document.createElementNS(svgNamespace, name);
  for (const [attribute, value] of Object.entries(attributes)) {
    element.setAttribute(attribute, value);
  }
  if (text) element.textContent = text;
  return element;
}

function formatNumber(value) {
  if (!Number.isFinite(value)) return "—";
  if (value !== 0 && Math.abs(value) < 1e-6) {
    return value.toExponential(3);
  }
  return Number(value.toPrecision(4)).toString();
}

function setMode(mode) {
  activeMode = mode;
  const settings = modeSettings[mode];

  document.querySelector("#model-equation").textContent = settings.equation;
  document.querySelector("#visual-title").textContent = settings.title;
  document.querySelector("#visual-description").textContent = settings.description;
  document
    .querySelector("#spring-schematic")
    .toggleAttribute("hidden", mode !== "mechanical");
  document
    .querySelector("#circuit-schematic")
    .toggleAttribute("hidden", mode !== "rlc");
  document.querySelector("#readout-primary-label").textContent = settings.primaryLabel;
  document.querySelector("#readout-secondary-label").textContent = settings.secondaryLabel;
  document.querySelector("#plot-title").textContent = settings.responseTitle;
  document.querySelector("#plot-unit").textContent = settings.responseUnit;
  responsePlot.setAttribute("aria-label", settings.responseAria);

  for (const [name, [label, symbol, unit, hint, sliderLabel]] of Object.entries(
    settings.parameters,
  )) {
    document.querySelector(`#${name}-label`).textContent = label;
    document.querySelector(`#${name}-symbol`).textContent = symbol;
    document.querySelector(`#${name}-unit`).textContent = unit;
    document.querySelector(`#${name}-entry-unit`).textContent = unit;
    const hintElement = document.querySelector(`#${name}-hint`);
    if (hintElement) hintElement.textContent = hint;
    document.querySelector(`#${name}-range`).setAttribute("aria-label", sliderLabel);
  }

  if (responsePoints.length) {
    updatePlaybackAt(animationProgress, 0);
  }
}

function connectRangeControls() {
  for (const numberInput of form.querySelectorAll('input[type="number"]')) {
    const rangeInput = document.querySelector(`#${numberInput.id}-range`);
    if (!rangeInput) continue;

    numberInput.addEventListener("input", () => {
      if (numberInput.value !== "") rangeInput.value = numberInput.value;
      markResponseStale();
    });

    rangeInput.addEventListener("input", () => {
      numberInput.value = rangeInput.value;
      markResponseStale();
    });
  }
}

function connectExampleButtons() {
  for (const button of exampleButtons) {
    button.addEventListener("click", () => {
      const values = exampleSets[button.dataset.example];
      for (const [name, value] of Object.entries(values)) {
        document.querySelector(`#${name}`).value = String(value);
        document.querySelector(`#${name}-range`).value = String(value);
      }
      form.requestSubmit();
    });
  }
}

function markResponseStale() {
  if (!responsePoints.length) return;
  stopAnimation();
  solutionSummary.textContent = "";
  solutionSummary.hidden = true;
  visualStatus.textContent = "Solve again";
  playToggle.disabled = true;
  animationTime.disabled = true;
  resultSummary.textContent =
    `${responsePoints.length} samples; inputs changed. Solve again.`;
}

function formatMatrixValue(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return String(value);
  return Number(value.toPrecision(6)).toString();
}

function renderAugmentedMatrix(matrix) {
  const table = document.createElement("table");
  table.className = "augmented-matrix";
  table.setAttribute("aria-label", "Two-equation augmented matrix");

  const header = document.createElement("thead");
  const headerRow = document.createElement("tr");
  for (const label of ["", "C₁", "C₂", "b"]) {
    const cell = document.createElement("th");
    cell.scope = "col";
    cell.textContent = label;
    headerRow.append(cell);
  }
  header.append(headerRow);
  table.append(header);

  const body = document.createElement("tbody");
  matrix.forEach((row, rowIndex) => {
    const tableRow = document.createElement("tr");
    const rowLabel = document.createElement("th");
    rowLabel.scope = "row";
    rowLabel.textContent = `R${rowIndex + 1}`;
    tableRow.append(rowLabel);

    row.forEach((value, columnIndex) => {
      const cell = document.createElement("td");
      if (columnIndex === 2) cell.className = "augmented-separator";
      cell.textContent = formatMatrixValue(value);
      tableRow.append(cell);
    });
    body.append(tableRow);
  });
  table.append(body);
  return table;
}

function renderInitialConditionResult(result) {
  const walkthrough = document.createElement("div");
  walkthrough.className = "matrix-walkthrough";

  const initial = document.createElement("div");
  initial.className = "matrix-stage";
  const initialLabel = document.createElement("p");
  initialLabel.className = "matrix-stage-label";
  initialLabel.textContent = "1. Initial augmented matrix";
  initial.append(initialLabel, renderAugmentedMatrix(result.initial_augmented_matrix));
  walkthrough.append(initial);

  const operations = document.createElement("ol");
  operations.className = "matrix-operations";
  operations.start = 2;
  result.row_operations.forEach((entry) => {
    const operationItem = document.createElement("li");
    const operation = document.createElement("code");
    operation.className = "matrix-operation";
    operation.textContent = entry.operation;

    const matrixLabel = document.createElement("p");
    matrixLabel.className = "matrix-stage-label";
    matrixLabel.textContent = "Resulting augmented matrix";
    operationItem.append(
      operation,
      matrixLabel,
      renderAugmentedMatrix(entry.resulting_matrix),
    );
    operations.append(operationItem);
  });
  walkthrough.append(operations);

  const constants = document.createElement("p");
  constants.className = "matrix-constants";
  constants.textContent =
    `Final values: C₁ = ${formatMatrixValue(result.constants.C1)}, ` +
    `C₂ = ${formatMatrixValue(result.constants.C2)}`;
  walkthrough.append(constants);
  return walkthrough;
}

function renderSteps(steps) {
  stepList.replaceChildren();

  for (const [index, step] of steps.entries()) {
    const card = document.createElement("article");
    card.className = "step-card";

    const title = document.createElement("h3");
    title.textContent = `Step ${index + 1}: ${step.title}`;
    card.append(title);

    if (step.explanation) {
      const explanation = document.createElement("p");
      explanation.className = "step-explanation";
      explanation.textContent = step.explanation;
      card.append(explanation);
    }

    if (step.formula) {
      const formula = document.createElement("pre");
      formula.className = "step-formula";
      formula.textContent = step.formula;
      card.append(formula);
    }

    if (
      step.result &&
      typeof step.result === "object" &&
      step.result.initial_augmented_matrix
    ) {
      card.append(renderInitialConditionResult(step.result));
    } else if (step.result !== undefined && step.result !== null && step.result !== "") {
      const result = document.createElement("pre");
      result.className = "step-result";
      if (
        step.title === "Verification" ||
        step.title === "State Matrix and Eigenvalues"
      ) {
        result.classList.add("step-result-mono");
      }
      result.textContent =
        typeof step.result === "string"
          ? step.result
          : JSON.stringify(step.result, null, 2);
      card.append(result);
    }

    stepList.append(card);
  }
}

function renderPlot(points) {
  const width = 760;
  const height = 300;
  const margin = { top: 16, right: 16, bottom: 40, left: 58 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const times = points.map((point) => point.t);
  const values = points.map((point) => point.y);
  const xMin = Math.min(...times);
  const xMax = Math.max(...times);
  let yMin = Math.min(...values);
  let yMax = Math.max(...values);

  if (yMin === yMax) {
    const padding = Math.max(Math.abs(yMin) * 0.1, 1);
    yMin -= padding;
    yMax += padding;
  } else {
    const padding = (yMax - yMin) * 0.08;
    yMin -= padding;
    yMax += padding;
  }

  plotX = (time) =>
    margin.left + ((time - xMin) / (xMax - xMin || 1)) * plotWidth;
  plotY = (value) =>
    margin.top + ((yMax - value) / (yMax - yMin)) * plotHeight;
  responsePlot.replaceChildren();
  responsePlot.setAttribute("viewBox", `0 0 ${width} ${height}`);

  for (let tick = 0; tick <= 4; tick += 1) {
    const fraction = tick / 4;
    const yValue = yMin + fraction * (yMax - yMin);
    const yPosition = plotY(yValue);
    responsePlot.append(
      svgElement("line", {
        x1: margin.left,
        y1: yPosition,
        x2: width - margin.right,
        y2: yPosition,
        class: "plot-gridline",
      }),
      svgElement(
        "text",
        {
          x: margin.left - 8,
          y: yPosition + 3,
          "text-anchor": "end",
          class: "plot-tick",
        },
        formatNumber(yValue),
      ),
    );
  }

  responsePlot.append(
    svgElement("line", {
      x1: margin.left,
      y1: margin.top,
      x2: margin.left,
      y2: height - margin.bottom,
      class: "plot-axis",
    }),
    svgElement("line", {
      x1: margin.left,
      y1: height - margin.bottom,
      x2: width - margin.right,
      y2: height - margin.bottom,
      class: "plot-axis",
    }),
  );

  for (const fraction of [0, 0.5, 1]) {
    const time = xMin + fraction * (xMax - xMin);
    responsePlot.append(
      svgElement(
        "text",
        {
          x: plotX(time),
          y: height - margin.bottom + 19,
          "text-anchor": "middle",
          class: "plot-tick",
        },
        formatNumber(time),
      ),
    );
  }

  const pointsAttribute = points
    .map((point) => `${plotX(point.t)},${plotY(point.y)}`)
    .join(" ");
  responsePlot.append(
    svgElement("polyline", { points: pointsAttribute, class: "plot-curve" }),
    svgElement(
      "text",
      {
        x: 16,
        y: margin.top + plotHeight / 2,
        transform: `rotate(-90 16 ${margin.top + plotHeight / 2})`,
        "text-anchor": "middle",
        class: "plot-axis-label",
      },
      activeMode === "mechanical" ? "y(t)" : "q(t)",
    ),
    svgElement(
      "text",
      {
        x: margin.left + plotWidth / 2,
        y: height - 5,
        "text-anchor": "middle",
        class: "plot-axis-label",
      },
      "time (s)",
    ),
  );
  plotMarker = svgElement("circle", {
    cx: plotX(points[0].t),
    cy: plotY(points[0].y),
    r: 5,
    class: "plot-marker",
  });
  responsePlot.append(plotMarker);
}

function pointAtProgress(progress) {
  if (responsePoints.length === 0) return null;

  const position = Math.max(0, Math.min(1, progress)) * (responsePoints.length - 1);
  const leftIndex = Math.floor(position);
  const rightIndex = Math.min(leftIndex + 1, responsePoints.length - 1);
  const fraction = position - leftIndex;
  const left = responsePoints[leftIndex];
  const right = responsePoints[rightIndex];
  const t = left.t + (right.t - left.t) * fraction;
  const y = left.y + (right.y - left.y) * fraction;
  const before = responsePoints[Math.max(0, leftIndex - 1)];
  const after = responsePoints[Math.min(responsePoints.length - 1, rightIndex + 1)];
  const derivative =
    after.t === before.t ? 0 : (after.y - before.y) / (after.t - before.t);

  return { t, y, derivative };
}

function setSpringPosition(value) {
  const maximum = Math.max(...responsePoints.map((point) => Math.abs(point.y)), 1e-12);
  const normalized = Math.max(-1, Math.min(1, value / maximum));
  const massCenter = 151 + normalized * 57;
  const massTop = massCenter - 27;
  const coilStart = 47;
  const turns = 8;
  const segmentCount = turns * 2;
  let path = `M180 36 L180 ${coilStart}`;

  for (let index = 1; index <= segmentCount; index += 1) {
    const x = index === segmentCount ? 180 : index % 2 ? 197 : 163;
    const y = coilStart + ((massTop - coilStart) * index) / segmentCount;
    path += ` L${x} ${y}`;
  }

  path += ` L180 ${massTop}`;
  document.querySelector("#spring-coil").setAttribute("d", path);
  document.querySelector("#mass-block").setAttribute("y", massTop);
  document.querySelector("#mass-mark").setAttribute("y", massCenter + 6);
}

function setCircuitElectrons(current, deltaSeconds) {
  const track = document.querySelector("#electron-track");
  const electrons = [...document.querySelectorAll("#circuit-schematic .electron")];
  if (!electronTrackLength) electronTrackLength = track.getTotalLength();

  const maxCurrent = Math.max(
    ...responsePoints.slice(1).map((point, index) => {
      const previous = responsePoints[index];
      return Math.abs((point.y - previous.y) / (point.t - previous.t));
    }),
    1e-12,
  );
  const relativeCurrent = Math.max(-1, Math.min(1, current / maxCurrent));
  electronPhase = (electronPhase + relativeCurrent * deltaSeconds * 0.55) % 1;
  if (electronPhase < 0) electronPhase += 1;

  electrons.forEach((electron, index) => {
    const fraction = (electronPhase + index / electrons.length) % 1;
    const location = track.getPointAtLength(fraction * electronTrackLength);
    electron.setAttribute("cx", location.x);
    electron.setAttribute("cy", location.y);
  });
}

function updatePlaybackAt(progress, deltaSeconds = 0) {
  const point = pointAtProgress(progress);
  if (!point) return;

  animationProgress = progress;
  animationTime.value = String(Math.round(progress * 1000));
  document.querySelector("#readout-time").textContent = `${formatNumber(point.t)} s`;

  if (activeMode === "mechanical") {
    document.querySelector("#readout-primary").textContent =
      `${formatNumber(point.y)} m`;
    document.querySelector("#readout-secondary").textContent =
      `${formatNumber(point.derivative)} m/s`;
    setSpringPosition(point.y);
  } else {
    document.querySelector("#readout-primary").textContent =
      `${formatNumber(point.y)} C`;
    document.querySelector("#readout-secondary").textContent =
      `${formatNumber(point.derivative)} A`;
    setCircuitElectrons(point.derivative, deltaSeconds);
  }

  if (plotMarker && plotX && plotY) {
    plotMarker.setAttribute("cx", plotX(point.t));
    plotMarker.setAttribute("cy", plotY(point.y));
  }
}

function stopAnimation() {
  if (animationFrame !== null) cancelAnimationFrame(animationFrame);
  animationFrame = null;
  playToggle.textContent = "▶";
  playToggle.setAttribute("aria-label", "Play response animation");
}

function animationTick(now) {
  const elapsed = now - animationStartTime;
  const nextProgress = Math.min(
    1,
    animationStartProgress + elapsed / animationDuration,
  );
  const deltaSeconds = Math.max(0, Math.min(0.05, elapsed / 1000));
  updatePlaybackAt(nextProgress, deltaSeconds);

  if (nextProgress >= 1) {
    animationFrame = null;
    playToggle.textContent = "↻";
    playToggle.setAttribute("aria-label", "Replay response animation");
    visualStatus.textContent = "Complete";
    visualStatus.classList.remove("is-running");
    return;
  }

  animationStartTime = now;
  animationStartProgress = nextProgress;
  animationFrame = requestAnimationFrame(animationTick);
}

function startAnimation() {
  if (!responsePoints.length) return;
  if (animationProgress >= 1) animationProgress = 0;
  animationStartProgress = animationProgress;
  animationStartTime = performance.now();
  animationFrame = requestAnimationFrame(animationTick);
  playToggle.textContent = "Ⅱ";
  playToggle.setAttribute("aria-label", "Pause response animation");
  visualStatus.textContent = "In motion";
  visualStatus.classList.add("is-running");
}

function updateSolutionSummary(steps) {
  const availableSteps = Array.isArray(steps) ? steps : [];
  const classificationStep = availableSteps.find(
    (step) =>
      step?.title === "Damping Classification" ||
      step?.title === "Response Classification",
  );
  const particularSolutionStep = availableSteps.find(
    (step) => step?.title === "Particular Solution",
  );
  const classificationResult = classificationStep?.result;
  const particularSolution = particularSolutionStep?.result;
  const separatorIndex =
    typeof classificationResult === "string"
      ? classificationResult.lastIndexOf(",")
      : -1;
  const caseName =
    separatorIndex < 0
      ? ""
      : classificationResult.slice(separatorIndex + 1).trim();

  if (
    !caseName ||
    typeof particularSolution !== "string" ||
    !particularSolution.trim()
  ) {
    solutionSummary.textContent = "";
    solutionSummary.hidden = true;
    return;
  }

  const capitalizedCase = `${caseName[0].toUpperCase()}${caseName.slice(1)}`;
  solutionSummary.textContent = `${capitalizedCase}: ${particularSolution}`;
  solutionSummary.hidden = false;
}

function prepareResponse(data, payload) {
  stopAnimation();
  responsePoints = data.plot.points;
  animationProgress = 0;
  electronPhase = 0;
  electronTrackLength = 0;
  playToggle.disabled = false;
  animationTime.disabled = false;
  animationTime.value = "0";
  visualStatus.textContent = "Ready";
  visualStatus.classList.remove("is-running");
  document.querySelector("#timeline-start").textContent = `${formatNumber(payload.start)} s`;
  document.querySelector("#timeline-end").textContent = `${formatNumber(payload.end)} s`;
  resultSummary.textContent =
    `${responsePoints.length} samples from ${formatNumber(payload.start)} to ${formatNumber(payload.end)} s`;

  updateSolutionSummary(data.steps);
  renderSteps(data.steps);
  renderPlot(responsePoints);
  resultsSection.hidden = false;
  updatePlaybackAt(0, 0);
  resultsSection.scrollIntoView({ behavior: "smooth", block: "start" });

  if (!reducedMotion.matches) startAnimation();
}

modeInputs.forEach((input) => {
  input.addEventListener("change", () => {
    if (input.checked) setMode(input.value);
  });
});

connectRangeControls();
connectExampleButtons();
setMode(activeMode);

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearError();

  const formData = new FormData(form);
  const payload = {
    mode: activeMode,
    m: Number(formData.get("m")),
    c: Number(formData.get("c")),
    k: Number(formData.get("k")),
    y0: Number(formData.get("y0")),
    v0: Number(formData.get("v0")),
    start: Number(formData.get("start")),
    end: Number(formData.get("end")),
    samples: Number(formData.get("samples")),
  };

  if (activeMode === "rlc" && payload.k <= 0) {
    showError("Reciprocal capacitance 1/C must be greater than zero in RLC mode.");
    return;
  }
  if (payload.end <= payload.start) {
    showError("End time must be greater than start time.");
    return;
  }

  solutionSummary.textContent = "";
  solutionSummary.hidden = true;
  submitButton.disabled = true;
  for (const button of exampleButtons) button.disabled = true;
  submitLabel.textContent = "Solving…";

  try {
    const response = await fetch("/api/solve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.error || "The solver could not process these inputs.");
    }

    prepareResponse(result, payload);
  } catch (error) {
    showError(error instanceof Error ? error.message : "An unexpected error occurred.");
  } finally {
    submitButton.disabled = false;
    for (const button of exampleButtons) button.disabled = false;
    submitLabel.textContent = "Solve";
  }
});

playToggle.addEventListener("click", () => {
  if (animationFrame !== null) {
    stopAnimation();
    visualStatus.textContent = "Paused";
    visualStatus.classList.remove("is-running");
  } else {
    startAnimation();
  }
});

animationTime.addEventListener("input", () => {
  stopAnimation();
  visualStatus.textContent = "Paused";
  visualStatus.classList.remove("is-running");
  updatePlaybackAt(Number(animationTime.value) / 1000, 0);
});
