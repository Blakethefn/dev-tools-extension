(function () {
  const panel = document.createElement("aside");
  panel.id = "dev-tools-panel";
  panel.setAttribute("aria-live", "polite");
  panel.setAttribute("aria-label", "Developer performance tools");
  panel.innerHTML = `
    <div class="dev-tools-header">
      <div class="dev-tools-title">Dev Tools</div>
      <button class="dev-tools-reset" id="dev-reset">Reset</button>
    </div>
    <dl class="dev-tools-grid">
      <dt>FPS</dt>      <dd id="dev-fps">--</dd>
      <dt>Frame</dt>    <dd id="dev-frame-ms">-- ms</dd>
      <dt>DCL</dt>      <dd id="dev-dcl">-- ms</dd>
      <dt>Load</dt>     <dd id="dev-load">-- ms</dd>
      <dt>FCP</dt>      <dd id="dev-fcp">-- ms</dd>
      <dt>LCP</dt>      <dd id="dev-lcp">-- ms</dd>
      <dt>CLS</dt>      <dd id="dev-cls">--</dd>
      <dt>TTFB</dt>     <dd id="dev-ttfb">-- ms</dd>
      <dt>INP</dt>      <dd id="dev-inp">-- ms</dd>
      <dt>Long Tasks</dt><dd id="dev-long-tasks">--</dd>
      <dt>DOM Nodes</dt><dd id="dev-dom-nodes">--</dd>
      <dt>Resources</dt><dd id="dev-resources">--</dd>
      <dt>Heap</dt>     <dd id="dev-heap">n/a</dd>
    </dl>
  `;
  document.body.appendChild(panel);

  // Apply saved visibility state
  chrome.storage.local.get("panelVisible", ({ panelVisible = true }) => {
    panel.style.display = panelVisible ? "" : "none";
  });

  // Listen for toggle messages from popup
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === "SET_VISIBLE") {
      panel.style.display = msg.visible ? "" : "none";
    }
    if (msg.type === "RESET_METRICS") {
      clsValue = 0;         clsEl.textContent = "0.000";
      inpMax = 0;           inpEl.textContent = "-- ms";
      longTaskCount = 0;
      maxLongTask = 0;
      totalBlockingTime = 0;
      longTaskEl.textContent = "0 (0ms TBT, 0ms max)";
    }
  });

  const resetEl = document.getElementById("dev-reset");
  resetEl.addEventListener("click", () => {
    clsValue = 0;         clsEl.textContent = "0.000";
    inpMax = 0;           inpEl.textContent = "-- ms";
    longTaskCount = 0;
    maxLongTask = 0;
    totalBlockingTime = 0;
    longTaskEl.textContent = "0 (0ms TBT, 0ms max)";
  });

  const fpsEl = document.getElementById("dev-fps");
  const frameEl = document.getElementById("dev-frame-ms");
  const dclEl = document.getElementById("dev-dcl");
  const loadEl = document.getElementById("dev-load");
  const fcpEl = document.getElementById("dev-fcp");
  const lcpEl = document.getElementById("dev-lcp");
  const clsEl = document.getElementById("dev-cls");
  const ttfbEl = document.getElementById("dev-ttfb");
  const inpEl = document.getElementById("dev-inp");
  const longTaskEl = document.getElementById("dev-long-tasks");
  const domNodesEl = document.getElementById("dev-dom-nodes");
  const resourcesEl = document.getElementById("dev-resources");
  const heapEl = document.getElementById("dev-heap");

  const formatMs = (value) => `${Math.round(value)} ms`;

  const updateNavTimings = () => {
    const nav = performance.getEntriesByType("navigation")[0];
    if (!nav) return;
    if (nav.domContentLoadedEventEnd > 0) dclEl.textContent = formatMs(nav.domContentLoadedEventEnd);
    if (nav.loadEventEnd > 0) loadEl.textContent = formatMs(nav.loadEventEnd);
    if (nav.responseStart > 0) ttfbEl.textContent = formatMs(nav.responseStart);
  };

  updateNavTimings();
  window.addEventListener("load", updateNavTimings, { once: true });

  const paintEntries = performance.getEntriesByType("paint");
  const fcp = paintEntries.find((e) => e.name === "first-contentful-paint");
  if (fcp) fcpEl.textContent = formatMs(fcp.startTime);

  let clsValue = 0;
  let longTaskCount = 0;
  let maxLongTask = 0;
  let totalBlockingTime = 0;
  let inpMax = 0;

  if ("PerformanceObserver" in window) {
    try {
      const lcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const latest = entries[entries.length - 1];
        if (latest) lcpEl.textContent = formatMs(latest.startTime);
      });
      lcpObserver.observe({ type: "largest-contentful-paint", buffered: true });
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "hidden") lcpObserver.disconnect();
      });
    } catch (_) {}

    try {
      const clsObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) clsValue += entry.value;
        }
        clsEl.textContent = clsValue.toFixed(3);
      });
      clsObserver.observe({ type: "layout-shift", buffered: true });
    } catch (_) {}

    try {
      const inpObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.interactionId) {
            const duration = entry.processingEnd - entry.startTime;
            if (duration > inpMax) {
              inpMax = duration;
              inpEl.textContent = formatMs(inpMax);
            }
          }
        }
      });
      inpObserver.observe({ type: "event", buffered: true, durationThreshold: 16 });
    } catch (_) {}

    try {
      const longTaskObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          longTaskCount += 1;
          maxLongTask = Math.max(maxLongTask, entry.duration);
          totalBlockingTime += Math.max(0, entry.duration - 50);
        }
        longTaskEl.textContent = `${longTaskCount} (${Math.round(totalBlockingTime)}ms TBT, ${Math.round(maxLongTask)}ms max)`;
      });
      longTaskObserver.observe({ type: "longtask", buffered: true });
    } catch (_) {}
  }

  let frameCount = 0;
  let fpsStart = performance.now();
  let lastFrame = fpsStart;
  let avgFrameMs = 0;

  const tick = (now) => {
    frameCount += 1;
    const delta = now - lastFrame;
    lastFrame = now;
    avgFrameMs = avgFrameMs === 0 ? delta : avgFrameMs * 0.9 + delta * 0.1;

    if (now - fpsStart >= 1000) {
      const fps = Math.round(frameCount / ((now - fpsStart) / 1000));
      fpsEl.textContent = String(fps);
      frameEl.textContent = `${avgFrameMs.toFixed(1)} ms`;

      if (performance.memory && performance.memory.usedJSHeapSize) {
        heapEl.textContent = `${(performance.memory.usedJSHeapSize / (1024 * 1024)).toFixed(1)} MB`;
      }

      domNodesEl.textContent = document.querySelectorAll("*").length;
      resourcesEl.textContent = performance.getEntriesByType("resource").length;

      frameCount = 0;
      fpsStart = now;
    }

    window.requestAnimationFrame(tick);
  };

  window.requestAnimationFrame(tick);
})();
