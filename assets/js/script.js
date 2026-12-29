const tickMs = 100;
const maxAngleDeg = 1.8;

const defaultDelayMs = 1000;
const delaysMs = { 1: 1600, 2: 1600, 20: 1600, 21: 1600, 22: 2500 };
const defaultStackSize = 4;
const stackSizes = {
  1: 1,
  2: 1,
  3: 2,
  4: 3,
  16: 3,
  17: 3,
  18: 2,
  19: 2,
  20: 1,
  21: 1,
  22: 1,
};

const dragThresholdPx = 5;

const canHover = matchMedia("(hover: hover)").matches;
const playingHint = canHover
  ? "hover to pause · click to zoom, drag to pan"
  : "tap to zoom, drag to pan";
const pausedHint = canHover
  ? "paused · click to zoom, drag to pan, move cursor away to resume"
  : "paused · drag to pan, tap to resume";

const stage = document.getElementById("stage");
const hint = document.getElementById("hint");
const pages = [...stage.querySelectorAll(".page")];

let currentPage = 0;
let remainingMs = 0;
let zoomedPage = null;
let hasDragged = false;
let panX = 0;
let panY = 0;
let startX = 0;
let startY = 0;

function showNextPage() {
  const nextPage = (currentPage % pages.length) + 1;
  const img = pages[nextPage - 1];
  if (!img.complete) return;

  currentPage = nextPage;
  remainingMs = delaysMs[currentPage] ?? defaultDelayMs;

  const angle = currentPage >= 21 ? 0 : (Math.random() * 2 - 1) * maxAngleDeg;
  img.style.setProperty("--angle", `${angle}deg`);

  const firstVisible =
    currentPage - (stackSizes[currentPage] ?? defaultStackSize);
  pages.forEach((page, i) => {
    page.style.display =
      i >= firstVisible && i < currentPage ? "block" : "none";
  });
}

function pan(x, y) {
  panX = x;
  panY = y;
  zoomedPage.style.setProperty("--pan-x", `${x}px`);
  zoomedPage.style.setProperty("--pan-y", `${y}px`);
}

function zoomOut() {
  if (!zoomedPage) return;
  pan(0, 0);
  zoomedPage.classList.remove("is-zoomed");
  zoomedPage = null;
}

stage.addEventListener("click", ({ target }) => {
  if (hasDragged) return;
  const wasZoomed = target === zoomedPage;
  zoomOut();
  if (wasZoomed || target === stage) return;
  zoomedPage = target;
  target.classList.add("is-zoomed");
});

stage.addEventListener("pointerdown", (e) => {
  if (!e.isPrimary) return;
  hasDragged = false;
  if (e.target !== zoomedPage) return;
  startX = e.clientX - panX;
  startY = e.clientY - panY;
  zoomedPage.setPointerCapture(e.pointerId);
});

stage.addEventListener("pointermove", (e) => {
  if (!e.isPrimary || !zoomedPage?.hasPointerCapture(e.pointerId)) return;
  const x = e.clientX - startX;
  const y = e.clientY - startY;

  if (!hasDragged && Math.hypot(x - panX, y - panY) < dragThresholdPx) return;
  hasDragged = true;
  zoomedPage.classList.add("is-dragging");
  pan(x, y);
});

stage.addEventListener("lostpointercapture", ({ target }) => {
  target.classList.remove("is-dragging");
});

stage.addEventListener("pointerout", ({ target, pointerType }) => {
  if (pointerType !== "touch" && target === zoomedPage) zoomOut();
});

setInterval(() => {
  const isHovered = canHover && stage.querySelector(".page:hover") !== null;
  const isPaused = isHovered || zoomedPage !== null;
  hint.textContent = isPaused ? pausedHint : playingHint;
  if (isPaused || document.hidden) return;

  remainingMs -= tickMs;
  if (remainingMs <= 0) showNextPage();
}, tickMs);
