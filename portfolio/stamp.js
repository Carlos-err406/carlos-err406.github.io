(() => {
  const desk = document.querySelector(".stamp-desk");
  const stamp = desk.querySelector("#stamp");
  const automate = desk.querySelector("#automate");
  const restart = desk.querySelector("#new-stack");
  const count = desk.querySelector("#file-count");
  const number = desk.querySelector("#file-number");
  const ink = desk.querySelector(".ink-mark");
  const hint = desk.querySelector("#desk-hint");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const stackSize = 8;
  let filed = 0;
  let timer = null;

  function render() {
    const finished = filed === stackSize;
    const running = timer !== null;
    count.textContent = `${filed} / ${stackSize} filed`;
    number.textContent = String(Math.max(1, filed)).padStart(2, "0");
    ink.hidden = filed === 0;
    stamp.disabled = running || finished;
    automate.hidden = filed < 2 || finished;
    automate.setAttribute("aria-pressed", String(running));
    restart.hidden = !finished;
    hint.textContent = finished ? "All files stamped." : running ? "Auto-filing…" : "Press the stamp.";
  }

  function stopAutomation() {
    clearInterval(timer);
    timer = null;
  }

  function stampFile() {
    if (filed === stackSize) return;
    const controlHadFocus = desk.contains(document.activeElement);
    filed++;
    if (filed === stackSize) stopAutomation();
    render();

    if (!reducedMotion.matches) {
      stamp.getAnimations().forEach(animation => animation.cancel());
      stamp.animate([
        { transform: "rotate(10deg)" },
        { transform: "translate(-12%, 36%) rotate(3deg)", offset: .43 },
        { transform: "rotate(10deg)" }
      ], { duration: 320, easing: "ease-in-out" });
      ink.getAnimations().forEach(animation => animation.cancel());
      ink.animate([{ opacity: 0 }, { opacity: 0, offset: .42 }, { opacity: 1 }], 320);
    }
    if (filed === stackSize && controlHadFocus) restart.focus({ preventScroll: true });
  }

  stamp.addEventListener("click", stampFile);
  automate.addEventListener("click", () => {
    if (timer !== null) stopAutomation();
    else timer = setInterval(stampFile, 650);
    render();
  });
  restart.addEventListener("click", () => {
    filed = 0;
    render();
    stamp.focus({ preventScroll: true });
  });
  render();
})();
