(() => {
  const list = document.querySelector("#slip-list");
  const hint = document.querySelector("#slip-hint");
  const count = document.querySelector("#slip-count");
  const shell = document.querySelector(".slip-shell");
  const run = document.querySelector("#run-slips");
  const output = document.querySelector("#shell-output");
  const scriptPrompt = output.textContent;
  const reset = document.querySelector("#reset-slips");
  const months = ["January", "February", "March", "April", "May", "June"];
  const slips = months.map((month, index) => {
    const number = index + 1;
    const filename = `2025-${String(number).padStart(2, "0")} (${String(number).padStart(5, "0")}).pdf`;
    const row = document.createElement("li");
    row.className = "slip-row";
    const label = document.createElement("span");
    const action = document.createElement("button");
    action.type = "button";
    const status = document.createElement("small");
    status.textContent = "✓ Saved";
    row.append(label, action, status);
    list.append(row);
    return { month, filename, row, label, action, status };
  });
  const saved = new Set();
  let opened = null;
  let running = false;

  function render() {
    for (const slip of slips) {
      const isSaved = saved.has(slip);
      const isOpen = slip === opened;
      slip.row.classList.toggle("is-open", isOpen);
      slip.row.classList.toggle("is-saved", isSaved);
      slip.label.textContent = isOpen || isSaved ? slip.filename : slip.month + " 2025";
      slip.action.textContent = isOpen ? "Save PDF ↓" : "Open →";
      slip.action.setAttribute("aria-label", (isOpen ? "Save PDF for " : "Open slip for ") + slip.month);
      slip.action.hidden = isSaved;
      slip.action.disabled = running;
      slip.status.hidden = !isSaved;
    }
    const done = saved.size === slips.length;
    count.textContent = `${saved.size} of ${slips.length} PDFs saved`;
    hint.textContent = done ? "Saved to ~/Documents/Salary Slips" : "Open a sample slip, then save its PDF.";
    shell.inert = saved.size < 2;
    run.disabled = running;
    run.textContent = running ? "Running…" : done ? "Run again ↵" : "Run ↵";
    reset.hidden = !done || running;
  }

  for (const slip of slips) {
    slip.action.addEventListener("click", () => {
      if (opened !== slip) {
        opened = slip;
        render();
        return;
      }
      saved.add(slip);
      opened = null;
      render();
      const next = saved.size >= 2 ? run : slips.find(item => !saved.has(item)).action;
      next.focus({ preventScroll: true });
    });
  }

  run.addEventListener("click", async () => {
    if (running) return;
    running = true;
    opened = null;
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
    opened = null;
    output.textContent = scriptPrompt;
    render();
    slips[0].action.focus({ preventScroll: true });
  });
  render();
})();
