chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "flow-automation:queue-update") {
    chrome.storage.local.set({ flowAutomationRuntime: message.payload || {} }).then(() => {
      sendResponse({ ok: true });
    });
    return true;
  }

  if (message?.type === "flow-automation:download") {
    const payload = message.payload || {};
    chrome.downloads.download(
      {
        url: payload.url,
        filename: payload.filename,
        saveAs: false
      },
      (downloadId) => {
        const ok = typeof downloadId === "number";
        sendResponse({ ok, downloadId: downloadId || null, error: chrome.runtime.lastError?.message || "" });
      }
    );
    return true;
  }
});
