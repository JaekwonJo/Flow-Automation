(function () {
  const selectors = window.FlowAutomationSelectors || {};
  const humanize = window.FlowAutomationHumanize || {};

  let stopRequested = false;
  let isRunning = false;

  function isVisible(element) {
    if (!element) return false;
    const style = window.getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return (
      style.display !== "none" &&
      style.visibility !== "hidden" &&
      rect.width > 0 &&
      rect.height > 0
    );
  }

  function normalizeText(value) {
    return String(value || "").replace(/\s+/g, " ").trim().toLowerCase();
  }

  function findFirstVisible(selectorList) {
    for (const selector of selectorList || []) {
      const found = Array.from(document.querySelectorAll(selector)).find(isVisible);
      if (found) {
        return found;
      }
    }
    return null;
  }

  function findClickableByText(textCandidates) {
    const wanted = (textCandidates || []).map(normalizeText).filter(Boolean);
    if (!wanted.length) return null;

    const candidates = Array.from(
      document.querySelectorAll("button, [role='button'], div[tabindex], a")
    ).filter(isVisible);

    return (
      candidates.find((element) => {
        const text = normalizeText(
          element.innerText ||
            element.textContent ||
            element.getAttribute("aria-label") ||
            element.getAttribute("title")
        );
        return wanted.some((keyword) => text.includes(keyword));
      }) || null
    );
  }

  function clickElement(element) {
    if (!element) return false;
    element.scrollIntoView({ block: "center", behavior: "smooth" });
    if (typeof humanize.wait === "function") {
      return humanize.wait(180).then(() => {
        element.click();
        return true;
      });
    }
    element.click();
    return Promise.resolve(true);
  }

  function buildQueue(prompts) {
    return prompts.map((prompt, index) => ({
      id: `prompt-${index + 1}`,
      title: prompt,
      status: "보류중"
    }));
  }

  async function pushRuntimeUpdate(payload) {
    try {
      await chrome.runtime.sendMessage({
        type: "flow-automation:queue-update",
        payload
      });
    } catch (_error) {
      // 무시
    }
  }

  async function updateQueueStatus(queue, queueStatus, extra = {}) {
    await pushRuntimeUpdate({
      queue,
      queueStatus,
      isRunning,
      updatedAt: Date.now(),
      ...extra
    });
  }

  async function activateMode(mode) {
    const textCandidates = selectors.modeButtons?.[mode] || [];
    const button = findClickableByText(textCandidates);
    if (!button) {
      return false;
    }
    await clickElement(button);
    if (typeof humanize.wait === "function") {
      await humanize.wait(420);
    }
    return true;
  }

  function resolvePromptElement() {
    return findFirstVisible(selectors.promptInput || []);
  }

  function resolveSubmitButton() {
    return (
      findFirstVisible(selectors.submitButton || []) ||
      findClickableByText(selectors.submitButtonTexts || [])
    );
  }

  async function submitPrompt(promptElement, submitButton) {
    if (submitButton) {
      await clickElement(submitButton);
      return true;
    }

    if (typeof humanize.dispatchKeyboardEvent === "function") {
      humanize.dispatchKeyboardEvent(promptElement, "keydown", "Enter");
      humanize.dispatchKeyboardEvent(promptElement, "keyup", "Enter");
      return true;
    }

    return false;
  }

  async function typePrompt(promptElement, prompt) {
    if (typeof humanize.typeLikeHuman === "function") {
      await humanize.typeLikeHuman(promptElement, prompt, {
        minKeyDelayMs: 42,
        maxKeyDelayMs: 116,
        typoChance: 0.08,
        pauseChance: 0.14,
        minPauseMs: 180,
        maxPauseMs: 740
      });
      return;
    }

    promptElement.focus();
    promptElement.value = prompt;
    promptElement.dispatchEvent(new Event("input", { bubbles: true }));
  }

  async function waitBetweenPrompts(minSeconds, maxSeconds) {
    if (typeof humanize.randomBetween !== "function" || typeof humanize.wait !== "function") {
      return;
    }
    const waitMs = Math.round(humanize.randomBetween(minSeconds, maxSeconds) * 1000);
    await humanize.wait(waitMs);
  }

  async function runInputAutomation(payload) {
    stopRequested = false;
    isRunning = true;

    const prompts = Array.isArray(payload?.prompts) ? payload.prompts : [];
    const queue = buildQueue(prompts);
    await updateQueueStatus(queue, "작업 준비 중", { mode: payload?.mode || "" });

    if (!prompts.length) {
      isRunning = false;
      await updateQueueStatus([], "프롬프트가 비어 있습니다.");
      return { ok: false, error: "프롬프트가 없습니다." };
    }

    await activateMode(payload?.mode);

    for (let index = 0; index < prompts.length; index += 1) {
      if (stopRequested) {
        queue[index].status = "중지";
        isRunning = false;
        await updateQueueStatus(queue, "사용자 중지");
        return { ok: false, stopped: true };
      }

      const promptElement = resolvePromptElement();
      const submitButton = resolveSubmitButton();

      if (!promptElement) {
        queue[index].status = "실패";
        isRunning = false;
        await updateQueueStatus(queue, "입력창을 찾지 못했습니다.");
        return { ok: false, error: "입력창을 찾지 못했습니다." };
      }

      queue[index].status = "실행중";
      await updateQueueStatus(queue, `${index + 1}/${queue.length} 입력 중`);

      await typePrompt(promptElement, prompts[index]);

      if (stopRequested) {
        queue[index].status = "중지";
        isRunning = false;
        await updateQueueStatus(queue, "사용자 중지");
        return { ok: false, stopped: true };
      }

      const submitted = await submitPrompt(promptElement, submitButton);
      if (!submitted) {
        queue[index].status = "실패";
        isRunning = false;
        await updateQueueStatus(queue, "실행 버튼을 찾지 못했습니다.");
        return { ok: false, error: "실행 버튼을 찾지 못했습니다." };
      }

      queue[index].status = "완료";
      await updateQueueStatus(queue, `${index + 1}/${queue.length} 제출 완료`);

      if (index < prompts.length - 1) {
        await waitBetweenPrompts(payload?.delayMin, payload?.delayMax);
      }
    }

    isRunning = false;
    await updateQueueStatus(queue, "모든 프롬프트 제출 완료");
    return { ok: true, processed: prompts.length };
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === "flow-automation:start") {
      runInputAutomation(message.payload)
        .then((result) => {
          sendResponse({
            ok: result?.ok !== false,
            phase: "input-submit",
            result
          });
        })
        .catch((error) => {
          isRunning = false;
          updateQueueStatus([], error?.message || "알 수 없는 오류").finally(() => {
            sendResponse({
              ok: false,
              error: error?.message || "알 수 없는 오류"
            });
          });
        });
      return true;
    }

    if (message?.type === "flow-automation:stop") {
      stopRequested = true;
      sendResponse({ ok: true });
      return false;
    }

    return false;
  });
})();
