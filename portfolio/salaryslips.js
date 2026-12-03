(() => {
  const list = document.querySelector("#slip-list");
  const count = document.querySelector("#slip-count");
  const shell = document.querySelector(".slip-reveal");
  const run = document.querySelector("#run-slips");
  const output = document.querySelector("#shell-output");
  const scriptPrompt = output.textContent;
  const reset = document.querySelector("#reset-slips");
  const folder = document.querySelector("#slip-folder");
  const months = ["January", "February", "March", "April", "May", "June"];
  const slips = months.map((month, index) => {
    const number = index + 1;
    const filename = `2025-${String(number).padStart(2, "0")} (${String(number).padStart(5, "0")}).pdf`;
    const row = document.createElement("li");
    row.className = "slip-row";
    const action = document.createElement("button");
    action.type = "button";
    row.append(action);
    list.append(row);
    return { month, filename, action };
  });
  const saved = new Set();
  let selected = null;
  let dragged = null;
  let running = false;

  function render() {
    for (const slip of slips) {
      const isSaved = saved.has(slip);
      slip.action.textContent = isSaved ? "✓ " + slip.month : slip.month;
      slip.action.setAttribute("aria-label", slip.month + (isSaved ? " slip saved" : " sample slip"));
      slip.action.setAttribute("aria-pressed", String(slip === selected));
      slip.action.disabled = running || isSaved;
      slip.action.draggable = !slip.action.disabled;
    }
    folder.disabled = !selected || running;
    const done = saved.size === slips.length;
    count.textContent = `${saved.size} of ${slips.length} PDFs saved`;
    shell.inert = saved.size < 2;
    run.disabled = running;
    run.textContent = running ? "Running…" : done ? "Run again ↵" : "Run ↵";
    reset.hidden = !done || running;
  }

  function fileSelected() {
    if (!selected || running) return;
    saved.add(selected);
    selected = null;
    dragged = null;
    render();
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
      event.dataTransfer.effectAllowed = "move";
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
    if (dragged) event.preventDefault();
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
      await new Promise(resolve => setTimeout(resolve, 340));
      saved.add(slip);
      render();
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
