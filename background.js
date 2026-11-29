// background.js - Manifest V3 Service Worker for CORS-free ChessDB Cloud Pikafish API requests
// In Chrome MV3, content scripts inherit the host page's CORS rules; only the Service Worker
// can perform cross-origin fetches granted by host_permissions (*://*.chessdb.cn/*).

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || message.type !== "ZIGA_CHESSDB_FETCH_BG" || !message.url) {
    return false;
  }

  const url = String(message.url);
  // Strict allowlist: only permit official ChessDB API endpoints
  if (!/^https:\/\/(www\.)?chessdb\.cn\/chessdb\.php/i.test(url)) {
    sendResponse({ success: false, error: "Blocked non-ChessDB URL" });
    return false;
  }

  const controller = new AbortController();
  const timeoutMs = Math.max(1500, Math.min(8000, Number(message.timeoutMs) || 4500));
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  fetch(url, {
    method: "GET",
    cache: "no-store",
    signal: controller.signal,
  })
    .then(async (res) => {
      clearTimeout(timer);
      if (!res.ok) {
        sendResponse({
          success: false,
          error: `HTTP ${res.status}`,
        });
        return;
      }
      const text = await res.text();
      sendResponse({ success: true, text });
    })
    .catch((err) => {
      clearTimeout(timer);
      sendResponse({
        success: false,
        error: err && err.name === "AbortError" ? "ChessDB timeout" : err?.message || "Fetch failed",
      });
    });

  // Keep message channel open for async sendResponse
  return true;
});
