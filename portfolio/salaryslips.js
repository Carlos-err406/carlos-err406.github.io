(() => {
  const list = document.querySelector("#slip-list");
  const count = document.querySelector("#slip-count");
  const hint = document.querySelector("#slip-hint");
  const openingHint = hint.textContent;
  const shell = document.querySelector(".slip-reveal");
  const run = document.querySelector("#run-slips");
  const output = document.querySelector("#shell-output");
  const scriptPrompt = output.textContent;
  const reset = document.querySelector("#reset-slips");
  const folder = document.querySelector("#slip-folder");
  const computer = document.querySelector(".slip-computer");
  const localFiles = computer.querySelector(".local-pdfs");
  const removeTemplate = document.querySelector("#remove-local-pdf");
  const stage = document.querySelector(".slip-body");
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const slips = Array.from({ length: 6 }, (_, index) => {
    const period = `2025-${String(index + 1).padStart(2, "0")}`;
    const serial = String(index + 1).padStart(5, "0");
    const filename = `Salary Slip - Demo Employee - ${period} - ${serial}.pdf`;
    const localName = `${period} (${serial}).pdf`;
    const row = document.createElement("li");
    row.className = "slip-row";
    const action = document.createElement("button");
    action.type = "button";
    action.title = filename;
    action.textContent = filename;
    row.append(action);
    list.append(row);
    const copy = document.createElement("li");
    const name = document.createElement("span");
    const rename = document.createElement("button");
    rename.type = "button";
    rename.textContent = "Rename";
    rename.setAttribute("aria-label", "Rename " + filename);
    const remove = removeTemplate.content.firstElementChild.cloneNode(true);
    copy.append(name, rename, remove);
    localFiles.append(copy);
    return { filename, localName, action, copy, name, rename, remove };
  });
  const saved = new Set();
  const renamed = new Set();
  let manualDownloads = 0;
  let selected = null;
  let dragged = null;
  let running = false;
  let copying = null;

  function render() {
    const nextSlip = slips.find(slip => !saved.has(slip));
    const guide = manualDownloads < 2 && !selected && !copying && saved.size === renamed.size;
    for (const slip of slips) {
      const isSaved = saved.has(slip);
      slip.copy.hidden = !isSaved && copying !== slip;
      slip.copy.classList.toggle("incoming", copying === slip);
      slip.name.textContent = renamed.has(slip) ? slip.localName : slip.filename;
      slip.name.title = slip.name.textContent;
      slip.rename.hidden = renamed.has(slip) || !isSaved;
      slip.rename.disabled = running || Boolean(copying);
      slip.remove.title = "Remove local copy of " + slip.name.textContent;
      slip.remove.setAttribute("aria-label", slip.remove.title);
      slip.remove.disabled = !isSaved || running || Boolean(copying);
      slip.action.setAttribute("aria-label", slip.filename + (isSaved ? ", downloaded" : ""));
      slip.action.setAttribute("aria-pressed", String(slip === selected));
      slip.action.disabled = running || copying || isSaved;
      slip.action.draggable = !slip.action.disabled;
      slip.action.classList.toggle("suggested", guide && slip === nextSlip);
    }
    folder.disabled = !selected || running || copying;
    computer.querySelector(".empty-folder").hidden = saved.size > 0 || Boolean(copying);
    const done = renamed.size === slips.length;
    let prompt = openingHint;
    if (running) prompt = "The script has it from here.";
    else if (copying) prompt = "Copying to this computer…";
    else if (selected) prompt = "Choose This computer to copy it.";
    else if (done) prompt = "All filed away.";
    else if (manualDownloads >= 2) prompt = "You could keep doing this by hand.";
    else if (saved.size > renamed.size) prompt = "Give the local copy a shorter name.";
    else if (saved.size) prompt = nextSlip === slips[0] ? "Now January." : "Now February.";
    if (hint.textContent !== prompt) hint.textContent = prompt;
    count.textContent = `${saved.size} of ${slips.length} PDFs saved`;
    shell.inert = manualDownloads < 2;
    run.disabled = running || copying;
    run.textContent = running ? "Running…" : done ? "Run again ↵" : "Run ↵";
    reset.hidden = !done || running;
  }

  async function downloadCopy(slip) {
    copying = slip;
    render();
    if (!reducedMotion.matches) {
      const from = slip.action.getBoundingClientRect();
      const to = slip.copy.getBoundingClientRect();
      const origin = stage.getBoundingClientRect();
      const flyer = document.createElement("span");
      flyer.className = "slip-flight";
      flyer.textContent = slip.filename;
      flyer.setAttribute("aria-hidden", "true");
      flyer.style.width = from.width + "px";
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
    if (!running) manualDownloads++;
    copying = null;
    render();
  }

  async function fileSelected() {
    if (!selected || running || copying) return;
    const slip = selected;
    selected = null;
    dragged = null;
    await downloadCopy(slip);
    slip.rename.focus({ preventScroll: true });
  }

  for (const slip of slips) {
    slip.remove.addEventListener("click", () => {
      saved.delete(slip);
      renamed.delete(slip);
      output.textContent = scriptPrompt;
      render();
      const next = shell.inert ? slip.action : run;
      next.focus({ preventScroll: true });
    });
    slip.rename.addEventListener("click", () => {
      renamed.add(slip);
      render();
      const next = shell.inert ? slips.find(item => !saved.has(item)).action : run;
      next.focus({ preventScroll: true });
    });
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
  computer.addEventListener("dragover", event => {
    if (dragged) {
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
    }
  });
  computer.addEventListener("drop", event => {
    event.preventDefault();
    if (dragged) fileSelected();
  });

  run.addEventListener("click", async () => {
    if (running) return;
    running = true;
    selected = null;
    const downloadedBefore = saved.size;
    const renamedBefore = renamed.size;
    render();
    for (const slip of slips) {
      if (renamed.has(slip)) continue;
      if (!saved.has(slip)) {
        output.textContent = "Downloading · " + slip.filename;
        await downloadCopy(slip);
      }
      output.textContent = "Renaming to " + slip.localName;
      await new Promise(resolve => setTimeout(resolve, 220));
      renamed.add(slip);
      render();
    }
    running = false;
    output.textContent = renamedBefore === slips.length ? "All six local copies are up to date." :
      `${saved.size - downloadedBefore} downloaded · ${renamed.size - renamedBefore} renamed`;
    render();
  });

  reset.addEventListener("click", () => {
    manualDownloads = 0;
    saved.clear();
    renamed.clear();
    output.textContent = scriptPrompt;
    render();
    slips[0].action.focus({ preventScroll: true });
  });
  render();
})();
