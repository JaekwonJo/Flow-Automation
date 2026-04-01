(function () {
  let stopRequested = false;

  function randomDelay(minSeconds, maxSeconds) {
    const min = Math.max(1, Number(minSeconds || 1));
    const max = Math.max(min, Number(maxSeconds || min));
    const ms = (Math.random() * (max - min) + min) * 1000;
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  async function runPlaceholderAutomation(payload) {
    stopRequested = false;
    const prompts = Array.isArray(payload?.prompts) ? payload.prompts : [];
    for (let index = 0; index < prompts.length; index += 1) {
      if (stopRequested) {
        return { ok: false, stopped: true };
      }
      await randomDelay(payload.delayMin, payload.delayMax);
    }
    return { ok: true, processed: prompts.length };
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type === "flow-automation:start") {
      runPlaceholderAutomation(message.payload)
        .then((result) => {
          sendResponse({
            ok: true,
            phase: "placeholder",
            result
          });
        })
        .catch((error) => {
          sendResponse({
            ok: false,
            error: error?.message || "알 수 없는 오류"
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
