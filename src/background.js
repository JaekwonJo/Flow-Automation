chrome.runtime.onInstalled.addListener(() => {
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
});

async function loadRuntimeStore() {
  const saved = await chrome.storage.local.get("flowAutomationRuntimeByTab");
  return saved.flowAutomationRuntimeByTab || {};
}

async function saveRuntimeStore(runtimeByTab) {
  await chrome.storage.local.set({ flowAutomationRuntimeByTab: runtimeByTab });
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "flow-automation:queue-update") {
    loadRuntimeStore()
      .then((runtimeByTab) => {
        const tabId = sender?.tab?.id;
        if (!tabId) {
          sendResponse({ ok: false, error: "탭 정보를 찾지 못했습니다." });
          return null;
        }
        runtimeByTab[String(tabId)] = {
          ...(message.payload || {}),
          tabId
        };
        return saveRuntimeStore(runtimeByTab).then(() => {
          sendResponse({ ok: true });
        });
      })
      .catch((error) => {
        sendResponse({ ok: false, error: error?.message || "저장 실패" });
      });
    return true;
  }

  if (message?.type === "flow-automation:clear-runtime") {
    loadRuntimeStore()
      .then((runtimeByTab) => {
        const tabId = message?.payload?.tabId ?? sender?.tab?.id;
        if (tabId !== undefined && tabId !== null) {
          delete runtimeByTab[String(tabId)];
        }
        return saveRuntimeStore(runtimeByTab).then(() => {
          sendResponse({ ok: true });
        });
      })
      .catch((error) => {
        sendResponse({ ok: false, error: error?.message || "초기화 실패" });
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
