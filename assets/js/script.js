document.addEventListener("DOMContentLoaded", () => {
  const images = [
    "assets/images/File 1.webp",
    "assets/images/File 2.webp",
    "assets/images/File 3.webp",
    "assets/images/File 4.webp",
    "assets/images/File 5.webp",
    "assets/images/File 6.webp",
    "assets/images/File 7.webp",
    "assets/images/File 8.webp",
    "assets/images/File 9.webp",
    "assets/images/File 10.webp",
    "assets/images/File 11.webp",
    "assets/images/File 12.webp",
    "assets/images/File 13.webp",
    "assets/images/File 14.webp",
    "assets/images/File 15.webp",
    "assets/images/File 16.webp",
    "assets/images/File 17.webp",
    "assets/images/File 18.webp",
    "assets/images/File 19.webp",
    "assets/images/File 20.webp",
    "assets/images/File 21.webp",
    "assets/images/File 22.webp",
  ];

  const intervalMs = 1000;
  const edgePauseMs = 1600;
  const voidPauseMs = 2500;
  const maxAngleDeg = 1.8;
  const zoomLevel = 2.2;

  const playingHint = "hover to pause · click to zoom, drag to pan";
  const pausedHint =
    "paused · click to zoom, drag to pan, move cursor away to resume";

  const stage = document.getElementById("stage");
  const hint = document.getElementById("hint");
  let index = 0;
  let hoveredPages = 0;
  let activeZoomedPage = null;
  let loopTimer = null;
  let isRendering = false;
  let lastShownNumber = 1;

  function preloadImages() {
    for (const src of images) {
      const pre = new Image();
      pre.decoding = "async";
      pre.src = encodeURI(src);
    }
  }

  function isPausedByUser() {
    return hoveredPages > 0 || activeZoomedPage !== null;
  }

  function updateHintText(paused) {
    hint.textContent = paused ? pausedHint : playingHint;
  }

  function randomAngle() {
    return (Math.random() * maxAngleDeg * 2 - maxAngleDeg).toFixed(2) + "deg";
  }

  function getStackLimit(fileNumber) {
    if (fileNumber === 2) return 1;
    if (fileNumber >= 20) return 1;
    if (fileNumber >= 18) return 2;
    if (fileNumber >= 16) return 3;
    return 4;
  }

  function getDelayForShownFile(fileNumber) {
    if (
      fileNumber === 1 ||
      fileNumber === 2 ||
      fileNumber === 20 ||
      fileNumber === 21
    ) {
      return edgePauseMs;
    }
    if (fileNumber === 22) {
      return voidPauseMs;
    }
    return intervalMs;
  }

  function resetZoom(img) {
    if (!img) return;
    img.classList.remove("is-zoomed");
    img.style.setProperty("--scale", "1");
    img.style.setProperty("--pan-x", "0px");
    img.style.setProperty("--pan-y", "0px");
    img.style.zIndex = "";
    if (activeZoomedPage === img) activeZoomedPage = null;
  }

  function attachInteractions(img) {
    let zoomed = false;
    let dragging = false;
    let moved = false;
    let startX = 0;
    let startY = 0;
    let panX = 0;
    let panY = 0;
    let isHovered = false;

    img.draggable = false;
    img.addEventListener("dragstart", (e) => e.preventDefault());

    img.addEventListener("pointerenter", () => {
      if (isHovered) return;
      isHovered = true;
      hoveredPages += 1;
      syncPauseState();
    });

    img.addEventListener("pointerleave", () => {
      if (!isHovered) return;
      isHovered = false;
      dragging = false;
      hoveredPages = Math.max(0, hoveredPages - 1);

      if (zoomed) {
        zoomed = false;
        panX = 0;
        panY = 0;
        resetZoom(img);
      }

      syncPauseState();
    });

    img.addEventListener("pointerdown", (e) => {
      if (!zoomed) return;
      e.preventDefault();
      dragging = true;
      moved = false;
      startX = e.clientX - panX;
      startY = e.clientY - panY;
      img.setPointerCapture(e.pointerId);
    });

    img.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      moved = true;
      panX = e.clientX - startX;
      panY = e.clientY - startY;
      img.style.setProperty("--pan-x", `${panX}px`);
      img.style.setProperty("--pan-y", `${panY}px`);
    });

    img.addEventListener("pointerup", () => {
      dragging = false;
    });

    img.addEventListener("click", (e) => {
      e.stopPropagation();
      if (moved) {
        moved = false;
        return;
      }

      if (!zoomed) {
        if (activeZoomedPage && activeZoomedPage !== img) {
          activeZoomedPage.dispatchEvent(new Event("force-reset"));
        }
        zoomed = true;
        activeZoomedPage = img;
        img.classList.add("is-zoomed");
        img.style.setProperty("--scale", String(zoomLevel));
        img.style.zIndex = "9999";
        syncPauseState();
      } else {
        zoomed = false;
        panX = 0;
        panY = 0;
        resetZoom(img);
        syncPauseState();
      }
    });

    img.addEventListener("force-reset", () => {
      zoomed = false;
      dragging = false;
      panX = 0;
      panY = 0;
      resetZoom(img);
    });
  }

  function trimBackPages(targetKeepCount) {
    while (stage.children.length > targetKeepCount) {
      const oldest = stage.firstChild;
      if (oldest === activeZoomedPage) {
        if (stage.children.length === 1) break;
        stage.removeChild(stage.children[1]);
      } else {
        stage.removeChild(oldest);
      }
    }
  }

  function stopLoop() {
    if (loopTimer !== null) {
      clearTimeout(loopTimer);
      loopTimer = null;
    }
  }

  async function showNextPage() {
    if (isPausedByUser() || isRendering) return null;
    isRendering = true;

    const currentNumber = index + 1;
    const isFlat = currentNumber === 21 || currentNumber === 22;
    const src = images[index];

    const img = document.createElement("img");
    img.src = encodeURI(src);
    img.alt = "";
    img.decoding = "async";
    img.draggable = false;
    img.className = "page";
    img.style.setProperty("--angle", isFlat ? "0deg" : randomAngle());

    const loaded = await new Promise((resolve) => {
      if (img.complete && img.naturalWidth > 0) {
        resolve(true);
        return;
      }
      img.onload = async () => {
        if (img.decode) {
          try {
            await img.decode();
          } catch (_) {}
        }
        resolve(true);
      };
      img.onerror = () => resolve(false);
    });

    isRendering = false;

    if (isPausedByUser()) return null;

    if (loaded) {
      attachInteractions(img);
      stage.appendChild(img);
      trimBackPages(getStackLimit(currentNumber));
    } else if (currentNumber === 22) {
      stage.innerHTML = "";
      hoveredPages = 0;
      activeZoomedPage = null;
      document.body.classList.remove("is-paused");
      updateHintText(false);
    }

    index = (index + 1) % images.length;
    lastShownNumber = currentNumber;
    return currentNumber;
  }

  function scheduleStep(delayMs) {
    stopLoop();
    if (isPausedByUser()) return;

    loopTimer = setTimeout(async () => {
      const shownNumber = await showNextPage();
      if (shownNumber === null) {
        if (!isPausedByUser()) scheduleStep(intervalMs);
        return;
      }
      scheduleStep(getDelayForShownFile(shownNumber));
    }, delayMs);
  }

  function syncPauseState() {
    const paused = isPausedByUser();
    document.body.classList.toggle("is-paused", paused);
    updateHintText(paused);

    if (paused) {
      stopLoop();
      return;
    }

    scheduleStep(getDelayForShownFile(lastShownNumber));
  }

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      hoveredPages = 0;
      stopLoop();
    } else if (!isPausedByUser()) {
      scheduleStep(intervalMs);
    }
  });

  updateHintText(false);
  preloadImages();

  (async () => {
    const firstShown = await showNextPage();
    if (firstShown !== null) {
      scheduleStep(getDelayForShownFile(firstShown));
    } else {
      scheduleStep(intervalMs);
    }
  })();
});
