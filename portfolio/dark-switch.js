(() => {
  const box = document.querySelector(".switch-box");
  const button = box.querySelector("button");
  const approach = box.querySelector(".switch-approach");
  const track = button.querySelector(".switch-track");
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  let stage = "sleepy";
  let busy = false;

  async function scratchPanel() {
    if (stage !== "armed") return;
    stage = "scratching";
    button.setAttribute("aria-disabled", "true");
    if (!reducedMotion.matches) {
      box.classList.add("is-open");
      await wait(200);
      box.classList.add("is-extended", "claws-out");
      await wait(540);
      box.classList.add("is-planted");
      await wait(300);
      box.classList.add("is-raking");
      const rake = box.getAnimations().find(animation => animation.animationName === "rake-panel");
      if (rake) await rake.finished.catch(() => {}); // Reduced motion can cancel the animation mid-drag.
    }
    box.classList.add("is-broken");
    box.querySelector(".switch-label").textContent = "Broken";
    button.setAttribute("aria-label", "Dark mode (switch broken)");
    stage = "broken";
    if (box.classList.contains("is-open")) {
      box.classList.remove("is-raking", "is-planted", "is-extended", "claws-out");
      await wait(200);
      box.classList.remove("is-open");
    }
  }

  function setDark(dark) {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    button.setAttribute("aria-checked", String(dark));
    themeColor.content = getComputedStyle(document.documentElement).getPropertyValue("--paper").trim();
  }

  function peek() {
    if (stage === "quick" && !busy) box.classList.add("is-alert");
  }
  function creep(proximity) {
    box.style.setProperty("--proximity", proximity.toFixed(2));
    box.classList.add("is-creeping");
  }
  function followPointer(event) {
    if (stage !== "watchful" || busy) return;
    const rect = track.getBoundingClientRect();
    const distance = Math.hypot(event.clientX - (rect.right - rect.height / 2), event.clientY - (rect.top + rect.height / 2));
    creep(Math.max(0, 1 - distance / 90));
  }
  function onApproach(event) {
    if (stage === "armed") return scratchPanel();
    followPointer(event);
  }
  approach.addEventListener("pointerenter", event => {
    if (event.pointerType !== "touch") onApproach(event);
  });
  approach.addEventListener("pointermove", event => {
    if (event.pointerType !== "touch") followPointer(event);
  });
  button.addEventListener("pointerdown", event => {
    if (event.pointerType === "touch") followPointer(event);
  });
  button.addEventListener("pointercancel", () => box.classList.remove("is-creeping"));
  approach.addEventListener("pointerleave", () => box.classList.remove("is-creeping"));
  button.addEventListener("pointerenter", peek);
  button.addEventListener("focus", () => {
    peek();
    if (button.matches(":focus-visible")) {
      if (stage === "armed") scratchPanel();
      if (stage === "watchful" && !busy) creep(1);
    }
  });
  for (const event of ["pointerleave", "blur"]) {
    button.addEventListener(event, () => box.classList.remove("is-alert"));
  }
  button.addEventListener("blur", () => box.classList.remove("is-creeping"));

  button.addEventListener("click", async () => {
    if (stage === "armed") return scratchPanel();
    if (busy || stage === "scratching" || stage === "broken") return;
    busy = true;
    button.setAttribute("aria-disabled", "true");
    box.classList.remove("is-alert", "is-creeping");
    const quick = stage === "quick";
    const watchful = stage === "watchful";
    const reachTime = watchful ? 100 : quick ? 170 : 340;
    box.style.setProperty("--reach-time", reachTime + "ms");
    setDark(false);

    if (reducedMotion.matches) {
      await wait(450);
      setDark(true);
    } else {
      if (stage === "sleepy") {
        await wait(540);
        box.classList.add("is-alert");
        await wait(310);
      }

      box.classList.remove("is-alert");
      box.classList.add("is-open");
      await wait(watchful ? 80 : 200);
      box.classList.add("is-reaching");
      await wait(reachTime);
      box.classList.add("has-contact");
      await wait(watchful ? 35 : quick ? 55 : 125);
      box.classList.add("is-pushing");
      await wait(120);
      setDark(true);
      await wait(quick ? 850 : 200);
      box.classList.remove("is-reaching", "is-pushing", "has-contact");
      await wait(reachTime);
      box.classList.remove("is-open");
      await wait(200);
    }

    stage = watchful ? "armed" : quick ? "watchful" : "quick";
    busy = false;
    button.removeAttribute("aria-disabled");
  });
  box.hidden = false;
})();
