(() => {
  const list = document.querySelector("#slip-list");
  const count = document.querySelector("#slip-count");
  const shell = document.querySelector(".slip-reveal");
  const run = document.querySelector("#run-slips");
  const output = document.querySelector("#shell-output");
  const scriptPrompt = output.textContent;
  const reset = document.querySelector("#reset-slips");
  const folder = document.querySelector("#slip-folder");
  const localFiles = folder.querySelector(".local-pdfs");
  const stage = document.querySelector(".slip-body");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const slips = Array.from({ length: 6 }, (_, index) => {
    const filename = `slip-${String(index + 1).padStart(2, "0")}.pdf`;
    const row = document.createElement("li");
    row.className = "slip-row";
    const action = document.createElement("button");
    action.type = "button";
    action.textContent = filename;
    row.append(action);
    list.append(row);
    const copy = document.createElement("span");
    copy.textContent = filename;
    localFiles.append(copy);
    return { filename, action, copy };
  });
  const saved = new Set();
  let selected = null;
  let dragged = null;
  let running = false;
  let copying = false;

  function render() {
    for (const slip of slips) {
      const isSaved = saved.has(slip);
      slip.copy.classList.toggle("downloaded", isSaved);
      slip.action.setAttribute("aria-label", slip.filename + (isSaved ? ", downloaded" : ""));
      slip.action.setAttribute("aria-pressed", String(slip === selected));
      slip.action.disabled = running || copying || isSaved;
      slip.action.draggable = !slip.action.disabled;
    }
    folder.disabled = !selected || running || copying;
    folder.querySelector(".empty-folder").hidden = saved.size > 0 || copying;
    const done = saved.size === slips.length;
    count.textContent = `${saved.size} of ${slips.length} PDFs saved`;
    shell.inert = saved.size < 2;
    run.disabled = running || copying;
    run.textContent = running ? "Running…" : done ? "Run again ↵" : "Run ↵";
    reset.hidden = !done || running;
  }

  async function downloadCopy(slip) {
    copying = true;
    render();
    if (!reducedMotion.matches) {
      const from = slip.action.getBoundingClientRect();
      const to = slip.copy.getBoundingClientRect();
      const origin = stage.getBoundingClientRect();
      const flyer = document.createElement("span");
      flyer.className = "slip-flight";
      flyer.textContent = slip.filename;
      flyer.setAttribute("aria-hidden", "true");
      flyer.style.left = from.left + from.width / 2 - origin.left + "px";
      flyer.style.top = from.top + from.height / 2 - origin.top + "px";
      stage.append(flyer);
      const dx = to.left + to.width / 2 - from.left - from.width / 2;
      const dy = to.top + to.height / 2 - from.top - from.height / 2;
      const flight = flyer.animate([
        { transform: "translate(-50%, -50%)" },
        { transform: `translate(-50%, -50%) translate(${dx}px, ${dy}px) scale(.88)` }
      ], { duration: 550, easing: "ease-in-out", fill: "forwards" });
      await flight.finished;
      flyer.remove();
    }
    saved.add(slip);
    copying = false;
    render();
  }

  async function fileSelected() {
    if (!selected || running || copying) return;
    const slip = selected;
    selected = null;
    dragged = null;
    await downloadCopy(slip);
    const next = saved.size >= 2 ? run : slips.find(slip => !saved.has(slip)).action;
    next.focus({ preventScroll: true });
  }

  for (const slip of slips) {
    slip.action.addEventListener("click", () => {
      selected = slip;
      render();
      folder.focus({ preventScroll: true });
    });
    slip.action.addEventListener("dragstart", event => {
      dragged = selected = slip;
      event.dataTransfer.setData("text/plain", slip.filename);
      event.dataTransfer.effectAllowed = "copy";
      render();
    });
    slip.action.addEventListener("dragend", () => {
      if (!dragged) return;
      dragged = selected = null;
      render();
    });
  }

  folder.addEventListener("click", fileSelected);
  folder.addEventListener("dragover", event => {
    if (dragged) {
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
    }
  });
  folder.addEventListener("drop", event => {
    event.preventDefault();
    if (dragged) fileSelected();
  });

  run.addEventListener("click", async () => {
    if (running) return;
    running = true;
    selected = null;
    const skipped = saved.size;
    render();
    for (const slip of slips) {
      const exists = saved.has(slip);
      output.textContent = (exists ? "Already saved · " : "Downloading · ") + slip.filename;
      if (exists) await new Promise(resolve => setTimeout(resolve, 160));
      else await downloadCopy(slip);
    }
    running = false;
    output.textContent = `${slips.length - skipped} downloaded · ${skipped} already saved`;
    render();
  });

  reset.addEventListener("click", () => {
    saved.clear();
    output.textContent = scriptPrompt;
    render();
    slips[0].action.focus({ preventScroll: true });
  });
  render();
})();
