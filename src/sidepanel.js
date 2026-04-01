const DEFAULT_STATE = {
  activeTab: "control",
  mode: "text_to_image",
  delayMin: 60,
  delayMax: 90,
  promptInput: "",
  outputsPerPrompt: "x1",
  downloadFolder: "FlowAutomation",
  queue: [],
  queueStatus: "대기 중",
  defaultMode: "text_to_image",
  defaultAspectRatio: "16:9",
  retryCount: 1,
  videoQuality: "1080P",
  imageQuality: "1K",
  downloadWaitSeconds: 20,
  refreshEveryCount: 2,
  refreshWaitMin: 3,
  refreshWaitMax: 5
};

const state = structuredClone(DEFAULT_STATE);
const runtime = {
  tabId: null,
  queue: [],
  queueStatus: "",
  isRunning: false
};

const els = {
  flowPageState: document.querySelector("#flow-page-state"),
  tabButtons: Array.from(document.querySelectorAll(".tab-button")),
  panels: Array.from(document.querySelectorAll(".tab-panel")),
  modeButtons: Array.from(document.querySelectorAll(".mode-button")),
  delayMin: document.querySelector("#delayMin"),
  delayMax: document.querySelector("#delayMax"),
  promptInput: document.querySelector("#promptInput"),
  outputsPerPrompt: document.querySelector("#outputsPerPrompt"),
  downloadFolder: document.querySelector("#downloadFolder"),
  queueList: document.querySelector("#queueList"),
  queueSummary: document.querySelector("#queueSummary"),
  queueStatus: document.querySelector("#queueStatus"),
  clearQueueButton: document.querySelector("#clearQueueButton"),
  stopButton: document.querySelector("#stopButton"),
  runButton: document.querySelector("#runButton"),
  defaultMode: document.querySelector("#defaultMode"),
  defaultAspectRatio: document.querySelector("#defaultAspectRatio"),
  retryCount: document.querySelector("#retryCount"),
  videoQuality: document.querySelector("#videoQuality"),
  imageQuality: document.querySelector("#imageQuality"),
  downloadWaitSeconds: document.querySelector("#downloadWaitSeconds"),
  refreshEveryCount: document.querySelector("#refreshEveryCount"),
  refreshWaitMin: document.querySelector("#refreshWaitMin"),
  refreshWaitMax: document.querySelector("#refreshWaitMax"),
  resetSettingsButton: document.querySelector("#resetSettingsButton"),
  saveSettingsButton: document.querySelector("#saveSettingsButton")
};

async function loadState() {
  const saved = await chrome.storage.local.get([
    "flowAutomationState",
    "flowAutomationRuntimeByTab"
  ]);
  Object.assign(state, DEFAULT_STATE, saved.flowAutomationState || {});
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  runtime.tabId = tab?.id ?? null;
  const runtimeByTab = saved.flowAutomationRuntimeByTab || {};
  if (runtime.tabId !== null && runtimeByTab[String(runtime.tabId)]) {
    Object.assign(runtime, runtimeByTab[String(runtime.tabId)]);
  }
}

async function saveState() {
  await chrome.storage.local.set({ flowAutomationState: state });
}

function splitPrompts(raw) {
  const text = String(raw || "").replace(/\|\|\|/g, "\n");
  return text
    .split(/\r?\n/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function buildQueueItems() {
  return splitPrompts(state.promptInput).map((prompt, index) => ({
    id: `prompt-${index + 1}`,
    title: prompt,
    status: "보류중"
  }));
}

function activeQueueItems() {
  if (Array.isArray(runtime.queue) && runtime.queue.length) {
    return runtime.queue;
  }
  return buildQueueItems();
}

function syncTabs() {
  els.tabButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.tab === state.activeTab);
  });
  els.panels.forEach((panel) => {
    panel.classList.toggle("is-active", panel.dataset.panel === state.activeTab);
  });
}

function syncModes() {
  els.modeButtons.forEach((button) => {
    button.classList.toggle("is-selected", button.dataset.mode === state.mode);
  });
}

function renderQueue() {
  state.queue = buildQueueItems();
  els.queueList.innerHTML = "";
  const queueItems = activeQueueItems();

  if (!queueItems.length) {
    const empty = document.createElement("div");
    empty.className = "queue-item";
    empty.innerHTML = `
      <div class="queue-title">아직 준비된 프롬프트가 없습니다.</div>
      <div class="queue-meta">프롬프트 칸에 줄바꿈으로 여러 줄을 넣어주세요.</div>
    `;
    els.queueList.append(empty);
    els.queueSummary.textContent = "0개 준비됨";
    return;
  }

  queueItems.forEach((item, index) => {
    const row = document.createElement("article");
    row.className = "queue-item";
    if (item.status === "실행중") row.classList.add("is-running");
    if (item.status === "완료") row.classList.add("is-done");
    if (item.status === "실패") row.classList.add("is-failed");
    row.innerHTML = `
      <div class="queue-row">
        <div class="queue-title">${index + 1}. ${escapeHtml(item.title)}</div>
        <div class="queue-badge ${queueBadgeClass(item.status)}">${item.status}</div>
      </div>
    `;
    els.queueList.append(row);
  });

  els.queueSummary.textContent = `${queueItems.length}개 준비됨`;
}

function queueBadgeClass(status) {
  if (status === "실행중") return "running";
  if (status === "완료") return "done";
  if (status === "실패") return "failed";
  return "";
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function syncInputs() {
  els.delayMin.value = state.delayMin;
  els.delayMax.value = state.delayMax;
  els.promptInput.value = state.promptInput;
  els.outputsPerPrompt.value = state.outputsPerPrompt;
  els.downloadFolder.value = state.downloadFolder;
  els.queueStatus.textContent = runtime.queueStatus || state.queueStatus;
  els.defaultMode.value = state.defaultMode;
  els.defaultAspectRatio.value = state.defaultAspectRatio;
  els.retryCount.value = state.retryCount;
  els.videoQuality.value = state.videoQuality;
  els.imageQuality.value = state.imageQuality;
  els.downloadWaitSeconds.value = state.downloadWaitSeconds;
  els.refreshEveryCount.value = state.refreshEveryCount;
  els.refreshWaitMin.value = state.refreshWaitMin;
  els.refreshWaitMax.value = state.refreshWaitMax;
}

async function detectFlowTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  runtime.tabId = tab?.id ?? null;
  const isFlowPage = Boolean(tab?.url?.startsWith("https://labs.google/"));
  els.flowPageState.textContent = isFlowPage ? "Flow 페이지 연결됨" : "Flow 페이지 아님";
  els.flowPageState.style.opacity = isFlowPage ? "1" : "0.72";
  return { tab, isFlowPage };
}

async function runAutomation() {
  const { tab, isFlowPage } = await detectFlowTab();
  if (!tab?.id || !isFlowPage) {
    els.queueStatus.textContent = "Flow 페이지를 먼저 열어주세요";
    await saveState();
    return;
  }

  state.queue = buildQueueItems().map((item, index) => ({
    ...item,
    status: index === 0 ? "실행중" : "보류중"
  }));
  state.queueStatus = "실행 요청 전송";
  runtime.queue = state.queue;
  runtime.queueStatus = state.queueStatus;
  runtime.isRunning = true;
  renderQueue();
  syncInputs();
  await saveState();

  const payload = {
    mode: state.mode,
    prompts: splitPrompts(state.promptInput),
    delayMin: Number(state.delayMin),
    delayMax: Number(state.delayMax),
    outputsPerPrompt: state.outputsPerPrompt,
    downloadFolder: state.downloadFolder,
    settings: {
      videoQuality: state.videoQuality,
      imageQuality: state.imageQuality,
      downloadWaitSeconds: Number(state.downloadWaitSeconds),
      refreshEveryCount: Number(state.refreshEveryCount),
      refreshWaitMin: Number(state.refreshWaitMin),
      refreshWaitMax: Number(state.refreshWaitMax)
    }
  };

  try {
    const response = await chrome.tabs.sendMessage(tab.id, {
      type: "flow-automation:start",
      payload
    });
    state.queueStatus = response?.ok ? "실행 요청 완료" : "실행 요청 실패";
    runtime.queueStatus = state.queueStatus;
  } catch (_error) {
    state.queueStatus = "현재 탭과 연결 실패";
    runtime.queueStatus = state.queueStatus;
  }
  syncInputs();
  await saveState();
}

async function clearRuntimeForCurrentTab() {
  runtime.queue = [];
  runtime.queueStatus = "";
  runtime.isRunning = false;
  if (runtime.tabId !== null) {
    try {
      await chrome.runtime.sendMessage({
        type: "flow-automation:clear-runtime",
        payload: { tabId: runtime.tabId }
      });
    } catch (_error) {
      // 무시
    }
  }
}

function bindStorageSync() {
  chrome.storage.onChanged.addListener(async (changes, areaName) => {
    if (areaName !== "local" || !changes.flowAutomationRuntimeByTab) {
      return;
    }
    const nextRuntimeByTab = changes.flowAutomationRuntimeByTab.newValue || {};
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const tabId = tab?.id ?? runtime.tabId;
    runtime.tabId = tabId ?? null;
    const nextRuntime = tabId !== null ? nextRuntimeByTab[String(tabId)] : null;
    runtime.queue = nextRuntime?.queue || [];
    runtime.queueStatus = nextRuntime?.queueStatus || "";
    runtime.isRunning = Boolean(nextRuntime?.isRunning);
    renderQueue();
    syncInputs();
  });
}

function bindEvents() {
  els.tabButtons.forEach((button) => {
    button.addEventListener("click", async () => {
      state.activeTab = button.dataset.tab;
      syncTabs();
      await saveState();
    });
  });

  els.modeButtons.forEach((button) => {
    button.addEventListener("click", async () => {
      state.mode = button.dataset.mode;
      syncModes();
      await saveState();
    });
  });

  els.promptInput.addEventListener("input", async (event) => {
    state.promptInput = event.target.value;
    if (!runtime.isRunning) {
      runtime.queue = [];
      runtime.queueStatus = "";
    }
    renderQueue();
    await saveState();
  });

  [
    "delayMin",
    "delayMax",
    "outputsPerPrompt",
    "downloadFolder",
    "defaultMode",
    "defaultAspectRatio",
    "retryCount",
    "videoQuality",
    "imageQuality",
    "downloadWaitSeconds",
    "refreshEveryCount",
    "refreshWaitMin",
    "refreshWaitMax"
  ].forEach((key) => {
    els[key].addEventListener("input", async (event) => {
      state[key] = event.target.value;
      await saveState();
    });
    els[key].addEventListener("change", async (event) => {
      state[key] = event.target.value;
      await saveState();
    });
  });

  els.clearQueueButton.addEventListener("click", async () => {
    state.promptInput = "";
    state.queue = [];
    state.queueStatus = "대기 중";
    await clearRuntimeForCurrentTab();
    syncInputs();
    renderQueue();
    await saveState();
  });

  els.stopButton.addEventListener("click", async () => {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (tab?.id) {
      try {
        await chrome.tabs.sendMessage(tab.id, { type: "flow-automation:stop" });
      } catch (_error) {
        // 현재 단계에서는 조용히 무시
      }
    }
    state.queueStatus = "중지 요청 전송";
    runtime.queueStatus = state.queueStatus;
    syncInputs();
    await saveState();
  });

  els.runButton.addEventListener("click", runAutomation);

  els.saveSettingsButton.addEventListener("click", async () => {
    state.queueStatus = "설정 저장 완료";
    syncInputs();
    await saveState();
  });

  els.resetSettingsButton.addEventListener("click", async () => {
    Object.assign(state, DEFAULT_STATE, {
      activeTab: "settings",
      promptInput: state.promptInput
    });
    syncTabs();
    syncModes();
    syncInputs();
    renderQueue();
    await saveState();
  });
}

async function init() {
  await loadState();
  syncTabs();
  syncModes();
  syncInputs();
  renderQueue();
  bindEvents();
  bindStorageSync();
  await detectFlowTab();
}

init();
