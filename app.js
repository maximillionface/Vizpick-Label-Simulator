"use strict";

const MAX_VALUE = 1023975;
const INITIAL_VALUE = 916757;
const SVG_NS = "http://www.w3.org/2000/svg";
const numberInput = document.getElementById("numberInput");
const inputMessage = document.getElementById("inputMessage");
const outputState = document.getElementById("outputState");
const markerGrid = document.getElementById("markerGrid");
const copyButton = document.getElementById("copyButton");
const downloadButton = document.getElementById("downloadButton");
const actionFeedback = document.getElementById("actionFeedback");
const labelId = document.getElementById("labelId");

const lastOutput = { value: INITIAL_VALUE, highId: 895, lowId: 277 };

function pairFor(value) {
  const bits = value.toString(2).padStart(20, "0");
  const highBits = bits.slice(0, 10);
  const lowBits = bits.slice(10);
  return {
    highBits,
    lowBits,
    highId: Number.parseInt(highBits, 2),
    lowId: Number.parseInt(lowBits, 2)
  };
}

function formatId(value) {
  return String(value);
}

function drawMarker(svgId, groupId, markerId, label, bits) {
  const svg = document.getElementById(svgId);
  const group = document.getElementById(groupId);
  const payload = OPENCV_5X5_1000_MARKERS[markerId];
  group.replaceChildren();

  for (let index = 0; index < payload.length; index += 1) {
    if (payload[index] !== "1") continue;
    const cell = document.createElementNS(SVG_NS, "rect");
    cell.setAttribute("x", String((index % 5) + 1));
    cell.setAttribute("y", String(Math.floor(index / 5) + 1));
    cell.setAttribute("width", "1");
    cell.setAttribute("height", "1");
    group.appendChild(cell);
  }

  svg.setAttribute("aria-label", `Label marker ${label}, dictionary ID ${markerId}, ${bits}.`);
  svg.dataset.markerId = String(markerId);
}

function setOutput(value) {
  const parts = pairFor(value);
  lastOutput.value = value;
  lastOutput.highId = parts.highId;
  lastOutput.lowId = parts.lowId;
  labelId.textContent = String(value);

  drawMarker("markerA", "markerACells", parts.highId, "A", parts.highBits);
  drawMarker("markerB", "markerBCells", parts.lowId, "B", parts.lowBits);
  numberInput.removeAttribute("aria-invalid");
  inputMessage.classList.remove("is-error");
  inputMessage.textContent = "";
  outputState.textContent = "";
  markerGrid.closest(".markers-section").classList.remove("is-invalid");
  copyButton.disabled = false;
  downloadButton.disabled = false;
}

function setInvalid(message) {
  numberInput.setAttribute("aria-invalid", "true");
  inputMessage.classList.add("is-error");
  inputMessage.textContent = message;
  outputState.textContent = "Enter a supported ID to update the label.";
  markerGrid.closest(".markers-section").classList.add("is-invalid");
  copyButton.disabled = true;
  downloadButton.disabled = true;
}

function updateFromInput() {
  const raw = numberInput.value.trim();
  if (raw === "") {
    setInvalid("Enter a whole-number ID.");
    return;
  }

  const value = Number(raw);
  if (!Number.isInteger(value)) {
    setInvalid("Use a whole number.");
    return;
  }
  if (value < 0 || value > MAX_VALUE) {
    setInvalid("Enter an ID from 0 to 1023975.");
    return;
  }

  const parts = pairFor(value);
  if (parts.highId > 999 || parts.lowId > 999) {
    setInvalid("This ID can't be represented by the available marker pair.");
    return;
  }

  setOutput(value);
  actionFeedback.textContent = "";
}

async function copyId() {
  const text = String(lastOutput.value);
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
    } else {
      const helper = document.createElement("textarea");
      helper.value = text;
      helper.setAttribute("readonly", "");
      helper.style.position = "fixed";
      helper.style.opacity = "0";
      document.body.appendChild(helper);
      helper.select();
      const copied = document.execCommand("copy");
      helper.remove();
      if (!copied) throw new Error("Clipboard copy was blocked");
    }
    actionFeedback.textContent = `Copied ID ${text}.`;
  } catch (_error) {
    actionFeedback.textContent = `Copy was blocked · ID: ${text}`;
  }
}

function paintMarker(context, markerId, x, y, cellSize) {
  const payload = OPENCV_5X5_1000_MARKERS[markerId];
  const markerPixels = cellSize * 7;
  context.fillStyle = "#111715";
  context.fillRect(x, y, markerPixels, markerPixels);
  context.fillStyle = "#ffffff";

  for (let index = 0; index < payload.length; index += 1) {
    if (payload[index] !== "1") continue;
    const column = index % 5;
    const row = Math.floor(index / 5);
    context.fillRect(x + (column + 1) * cellSize, y + (row + 1) * cellSize, cellSize, cellSize);
  }
}

function downloadPng() {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) {
    actionFeedback.textContent = "PNG export is not supported by this browser.";
    return;
  }

  const padding = 18;
  const cellSize = 56;
  const markerSize = 7 * cellSize;
  const gap = 12;
  const titleArea = 70;
  const bottomPadding = 20;
  canvas.width = (padding * 2) + (markerSize * 2) + gap;
  canvas.height = titleArea + markerSize + bottomPadding;

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#161a18";
  context.textAlign = "left";
  context.font = "700 25px system-ui, sans-serif";
  context.fillText(`ID: ${lastOutput.value}`, padding, 43);

  const markerY = titleArea;
  const markerAX = padding;
  const markerBX = padding + markerSize + gap;
  paintMarker(context, lastOutput.highId, markerAX, markerY, cellSize);
  paintMarker(context, lastOutput.lowId, markerBX, markerY, cellSize);

  canvas.toBlob((blob) => {
    if (!blob) {
      actionFeedback.textContent = "The PNG could not be created. Please try again.";
      return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `id-${lastOutput.value}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    actionFeedback.textContent = `Downloaded label for ID ${formatId(lastOutput.value)}.`;
  }, "image/png");
}

numberInput.addEventListener("input", updateFromInput);
copyButton.addEventListener("click", copyId);
downloadButton.addEventListener("click", downloadPng);

setOutput(INITIAL_VALUE);
