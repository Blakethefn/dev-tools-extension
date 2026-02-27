const statusEl = document.getElementById("status");
const toggleBtn = document.getElementById("toggle");
const resetBtn = document.getElementById("reset");
const domainEl = document.getElementById("domain");

chrome.tabs.query({ active: true, currentWindow: true }, ([tab]) => {
  if (tab.url) {
    try {
      domainEl.textContent = new URL(tab.url).hostname || tab.url;
    } catch (_) {
      domainEl.textContent = tab.url;
    }
  }

  chrome.storage.local.get("panelVisible", ({ panelVisible = true }) => {
    setUI(panelVisible);
  });

  resetBtn.addEventListener("click", () => {
    chrome.tabs.sendMessage(tab.id, { type: "RESET_METRICS" });
  });

  toggleBtn.addEventListener("click", () => {
    chrome.storage.local.get("panelVisible", ({ panelVisible = true }) => {
      const next = !panelVisible;
      chrome.storage.local.set({ panelVisible: next });
      chrome.tabs.sendMessage(tab.id, { type: "SET_VISIBLE", visible: next });
      setUI(next);
    });
  });
});

function setUI(visible) {
  statusEl.textContent = visible ? "ON" : "OFF";
  statusEl.className = visible ? "status" : "status off";
  toggleBtn.textContent = visible ? "Hide Panel" : "Show Panel";
  toggleBtn.className = visible ? "toggle" : "toggle off";
}
