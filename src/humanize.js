window.FlowAutomationHumanize = (() => {
  const TYPO_PAIRS = [
    ["a", "s"],
    ["e", "r"],
    ["i", "o"],
    ["k", "l"],
    ["m", "n"],
    ["u", "y"]
  ];

  function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function randomBetween(min, max) {
    const low = Number.isFinite(Number(min)) ? Number(min) : 0;
    const high = Number.isFinite(Number(max)) ? Number(max) : low;
    const start = Math.min(low, high);
    const end = Math.max(low, high);
    return Math.random() * (end - start) + start;
  }

  function randomInt(min, max) {
    return Math.round(randomBetween(min, max));
  }

  function maybeTypo(char) {
    const lower = String(char || "").toLowerCase();
    const pair = TYPO_PAIRS.find(([a, b]) => a === lower || b === lower);
    if (!pair) return null;
    return pair[0] === lower ? pair[1] : pair[0];
  }

  function focusElement(element) {
    element.focus();
    if (typeof element.click === "function") {
      element.click();
    }
  }

  function getElementText(element) {
    if ("value" in element) {
      return element.value || "";
    }
    return element.textContent || "";
  }

  function setElementText(element, value) {
    if ("value" in element) {
      const nativeSetter = Object.getOwnPropertyDescriptor(
        Object.getPrototypeOf(element),
        "value"
      )?.set;
      if (nativeSetter) {
        nativeSetter.call(element, value);
      } else {
        element.value = value;
      }
    } else {
      element.textContent = value;
    }
  }

  function dispatchTypingEvents(element) {
    element.dispatchEvent(new Event("input", { bubbles: true }));
    element.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function dispatchKeyboardEvent(element, type, key) {
    element.dispatchEvent(
      new KeyboardEvent(type, {
        key,
        bubbles: true,
        cancelable: true
      })
    );
  }

  async function typeLikeHuman(element, text, options = {}) {
    const {
      minKeyDelayMs = 48,
      maxKeyDelayMs = 128,
      typoChance = 0.06,
      pauseChance = 0.12,
      minPauseMs = 220,
      maxPauseMs = 720
    } = options;

    focusElement(element);
    setElementText(element, "");
    dispatchTypingEvents(element);

    for (const char of String(text || "")) {
      const current = getElementText(element);

      if (char.trim() && Math.random() < typoChance) {
        const typo = maybeTypo(char);
        if (typo) {
          dispatchKeyboardEvent(element, "keydown", typo);
          setElementText(element, `${current}${typo}`);
          dispatchTypingEvents(element);
          dispatchKeyboardEvent(element, "keyup", typo);
          await wait(randomInt(minKeyDelayMs, maxKeyDelayMs));
          dispatchKeyboardEvent(element, "keydown", "Backspace");
          setElementText(element, getElementText(element).slice(0, -1));
          dispatchTypingEvents(element);
          dispatchKeyboardEvent(element, "keyup", "Backspace");
          await wait(randomInt(minKeyDelayMs, maxKeyDelayMs));
        }
      }

      dispatchKeyboardEvent(element, "keydown", char);
      setElementText(element, `${getElementText(element)}${char}`);
      dispatchTypingEvents(element);
      dispatchKeyboardEvent(element, "keyup", char);

      if (Math.random() < pauseChance && char.trim()) {
        await wait(randomInt(minPauseMs, maxPauseMs));
      }

      await wait(randomInt(minKeyDelayMs, maxKeyDelayMs));
    }
  }

  return {
    wait,
    randomBetween,
    randomInt,
    typeLikeHuman,
    focusElement,
    setElementText,
    getElementText,
    dispatchTypingEvents,
    dispatchKeyboardEvent
  };
})();
