const sketch = document.querySelector("#sketch");
const openingWidthInput = document.querySelector("#openingWidthInput");
const openingDepthInput = document.querySelector("#openingDepthInput");
const countertopWidthInput = document.querySelector("#countertopWidthInput");
const countertopDepthInput = document.querySelector("#countertopDepthInput");
const pen = sketch.getContext("2d");
const frontSketch = document.querySelector("#frontSketch");
const frontPen = frontSketch.getContext("2d");
const millimetersPerPixel = 2;
const openingPositionMode = document.querySelector("#openingPositionMode");
const openingOffsetInput = document.querySelector("#openingFromLeftInput");
const example1200Button = document.querySelector("#example1200Button");
example1200Button.addEventListener("click", () => applyPreset(example1200));
const openingFromFrontInput = document.querySelector("#openingFromFrontInput");
function getOffsetFromLeft(countertopWidth, openingWidth) {
  if (openingPositionMode.value === "custom") {
    return openingOffsetInput.valueAsNumber;
  }
  return (countertopWidth - openingWidth) / 2;
}

function drawSketch() {
  document.getElementById("openingError").textContent = "";
  sketch.width = countertopWidthInput.valueAsNumber / millimetersPerPixel + 2;
  sketch.height = countertopDepthInput.valueAsNumber / millimetersPerPixel + 2;
  const countertopWidth = countertopWidthInput.valueAsNumber;
  const countertopDepth = countertopDepthInput.valueAsNumber;
  const openingWidth = openingWidthInput.valueAsNumber;
  const openingDepth = openingDepthInput.valueAsNumber;
  openingOffsetInput.disabled = openingPositionMode.value !== "custom";
  const offsetFromLeft = getOffsetFromLeft(countertopWidth, openingWidth);
  const offsetFromFront = getOffsetFromFront(countertopDepth, openingDepth);
  const offsetFromRight = countertopWidth - openingWidth - offsetFromLeft;
  const offsetFromBack = countertopDepth - openingDepth - offsetFromFront;
  const openingX = offsetFromLeft / millimetersPerPixel;
  const openingY = offsetFromFront / millimetersPerPixel;
  const tapHoleDiameter = document.getElementById(
    "tapHoleDiameterInput",
  ).valueAsNumber;
  const tapHoleFromLeft = document.getElementById(
    "tapHoleFromLeftInput",
  ).valueAsNumber;
  const tapHoleFromFront = document.getElementById(
    "tapHoleFromFrontInput",
  ).valueAsNumber;
  const tapHoleX = tapHoleFromLeft / millimetersPerPixel;
  const tapHoleY = tapHoleFromFront / millimetersPerPixel;

  pen.translate(0.5, 0.5);
  if (!(countertopWidth > 0 && countertopDepth > 0)) {
    pen.clearRect(0, 0, sketch.width, sketch.height);
    document.getElementById("openingError").textContent =
      "Enter a positive width and depth for the countertop.";
    return;
  }
  document.getElementById("openingError").textContent = "";
  pen.strokeRect(
    0,
    0,
    countertopWidth / millimetersPerPixel,
    countertopDepth / millimetersPerPixel,
  );
  if (
    openingWidth < countertopWidth &&
    openingWidth > 0 &&
    openingDepth < countertopDepth &&
    openingDepth > 0 &&
    offsetFromLeft > 0 &&
    offsetFromFront > 0
  ) {
    pen.strokeRect(
      openingX,
      openingY,
      openingWidth / millimetersPerPixel,
      openingDepth / millimetersPerPixel,
    );
    document.getElementById("openingError").textContent = "";
    document.getElementById("openingLeft").textContent = offsetFromLeft;
    document.getElementById("openingRight").textContent = offsetFromRight;
    document.getElementById("openingFront").textContent = offsetFromFront;
    document.getElementById("openingBack").textContent = offsetFromBack;
  } else {
    document.getElementById("openingError").textContent =
      "Enter a positive width and depth for the opening. Both must be smaller than the corresponding countertop dimensions.";
    document.getElementById("openingLeft").textContent = "-";
    document.getElementById("openingRight").textContent = "-";
    document.getElementById("openingFront").textContent = "-";
    document.getElementById("openingBack").textContent = "-";
  }
  const radiusMm = tapHoleDiameter / 2;
  const nearestX = Math.max(
    offsetFromLeft,
    Math.min(tapHoleFromLeft, offsetFromLeft + openingWidth),
  );
  const nearestY = Math.max(
    offsetFromFront,
    Math.min(tapHoleFromFront, offsetFromFront + openingDepth),
  );
  const distanceToOpening = Math.hypot(
    tapHoleFromLeft - nearestX,
    tapHoleFromFront - nearestY,
  );
  const tapHoleFits =
    tapHoleFromLeft >= radiusMm &&
    tapHoleFromLeft <= countertopWidth - radiusMm &&
    tapHoleFromFront >= radiusMm &&
    tapHoleFromFront <= countertopDepth - radiusMm &&
    distanceToOpening > radiusMm;
  if (tapHoleFits) {
    pen.beginPath();
    pen.arc(tapHoleX, tapHoleY, radiusMm / millimetersPerPixel, 0, 2 * Math.PI);
    pen.stroke();
    document.getElementById("openingError").textContent = "";
    document.getElementById("tapLeft").textContent = tapHoleFromLeft;
    document.getElementById("tapRight").textContent =
      countertopWidth - tapHoleFromLeft;
    document.getElementById("tapFront").textContent = tapHoleFromFront;
    document.getElementById("tapBack").textContent =
      countertopDepth - tapHoleFromFront;
  } else {
    document.getElementById("openingError").textContent =
      "The entire tap hole must fit within the countertop.";
  }

  drawFrontView(countertopWidth, example1200.outerHeight);
}
const example1200 = {
  countertopWidth: 1200,
  countertopDepth: 500,
  openingWidth: 580,
  openingDepth: 280,
  tapHoleDiameter: 30,
  tapHoleFromLeft: 600,
  tapHoleFromFront: 80,
  outerHeight: 150
};
function applyPreset(preset) {
  countertopWidthInput.value = preset.countertopWidth;
  countertopDepthInput.value = preset.countertopDepth;
  openingWidthInput.value = preset.openingWidth;
  openingDepthInput.value = preset.openingDepth;
  document.getElementById("tapHoleDiameterInput").value =
    preset.tapHoleDiameter;
  document.getElementById("tapHoleFromLeftInput").value =
    preset.tapHoleFromLeft;
  document.getElementById("tapHoleFromFrontInput").value =
    preset.tapHoleFromFront;
  openingPositionMode.value = "centered";
  openingFromFrontInput.value = "";
  drawSketch();
}
function getOffsetFromFront(countertopDepth, openingDepth) {
  if (openingFromFrontInput.value === "") {
    return (countertopDepth - openingDepth) / 2;
  } else {
    return openingFromFrontInput.valueAsNumber;
  }
}

function drawFrontView(countertopWidth, outerHeight) {
    const widthPx = countertopWidth / millimetersPerPixel;
    const heightPx = outerHeight / millimetersPerPixel;

    frontSketch.width = Math.ceil(widthPx) + 2;
    frontSketch.height = Math.ceil(heightPx) + 2;

    frontPen.translate(0.5, 0.5);
    frontPen.strokeRect(0, 0, widthPx, heightPx);
}

openingWidthInput.addEventListener("input", drawSketch);
openingDepthInput.addEventListener("input", drawSketch);
countertopWidthInput.addEventListener("input", drawSketch);
countertopDepthInput.addEventListener("input", drawSketch);
tapHoleFromFrontInput.addEventListener("input", drawSketch);
tapHoleFromLeftInput.addEventListener("input", drawSketch);
openingPositionMode.addEventListener("change", drawSketch);
openingOffsetInput.addEventListener("input", drawSketch);
openingFromFrontInput.addEventListener("input", drawSketch);
drawSketch();
