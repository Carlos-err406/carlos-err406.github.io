(() => {
  const list = document.querySelector("#slip-list");
  const count = document.querySelector("#slip-count");
  const shell = document.querySelector(".slip-reveal");
  const run = document.querySelector("#run-slips");
  const output = document.querySelector("#shell-output");
  const scriptPrompt = output.textContent;
  const reset = document.querySelector("#reset-slips");
  const form = document.querySelector("#slip-rename");
  const prefix = document.querySelector("#slip-prefix");
  const suffix = document.querySelector("#slip-suffix");
  const months = ["January", "February", "March", "April", "May", "June"];
  const slips = months.map((month, index) => {
    const number = index + 1;
    const filename = `2025-${String(number).padStart(2, "0")} (${String(number).padStart(5, "0")}).pdf`;
    const row = document.createElement("li");
    row.className = "slip-row";
    const label = document.createElement("span");
    const action = document.createElement("button");
    action.type = "button";
    action.textContent = "Name PDF";
    action.setAttribute("aria-label", "Name PDF for " + month);
    const status = document.createElement("small");
    status.textContent = "✓ Saved";
    row.append(label, action, status);
    list.append(row);
    return { month, filename, row, label, action, status };
  });
  const saved = new Set();
  let editing = null;
  let running = false;

  function render() {
    for (const slip of slips) {
      const isSaved = saved.has(slip);
      slip.row.classList.toggle("is-saved", isSaved);
      slip.label.textContent = isSaved ? slip.filename : slip.month + " 2025";
      slip.action.hidden = isSaved || slip === editing;
      slip.action.disabled = running;
      slip.status.hidden = !isSaved;
    }
    const done = saved.size === slips.length;
    count.textContent = `${saved.size} of ${slips.length} PDFs saved`;
    shell.inert = saved.size < 2;
    run.disabled = running;
    run.textContent = running ? "Running…" : done ? "Run again ↵" : "Run ↵";
    reset.hidden = !done || running;
  }

  for (const slip of slips) {
    slip.action.addEventListener("click", () => {
      editing = slip;
      slip.row.append(form);
      suffix.textContent = slip.filename.slice(7);
      prefix.value = "";
      prefix.setCustomValidity("");
      form.hidden = false;
      render();
      prefix.focus();
    });
  }

  function closeEditor() {
    editing = null;
    form.hidden = true;
  }

  prefix.addEventListener("input", () => prefix.setCustomValidity(""));
  form.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !editing) return;
    const trigger = editing.action;
    closeEditor();
    render();
    trigger.focus();
  });
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (!editing || running) return;
    const date = editing.filename.slice(0, 7);
    if (prefix.value.trim() !== date) {
      prefix.setCustomValidity("Use " + date + " for " + editing.month + ".");
      prefix.reportValidity();
      return;
    }
    saved.add(editing);
    closeEditor();
    render();
    const next = saved.size >= 2 ? run : slips.find(item => !saved.has(item)).action;
    next.focus({ preventScroll: true });
  });

  run.addEventListener("click", async () => {
    if (running) return;
    running = true;
    closeEditor();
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
