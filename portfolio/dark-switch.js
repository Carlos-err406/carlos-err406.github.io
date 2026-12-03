(() => {
  const box = document.querySelector(".switch-box");
  const button = box.querySelector("button");
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  let attempts = 0;
  let busy = false;

  function setDark(dark) {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    button.setAttribute("aria-checked", String(dark));
    themeColor.content = getComputedStyle(document.documentElement).backgroundColor;
  }

  function peek() {
    if (attempts && !busy) box.classList.add("is-alert");
  }
  button.addEventListener("pointerenter", peek);
  button.addEventListener("focus", peek);
  for (const event of ["pointerleave", "blur"]) {
    button.addEventListener(event, () => box.classList.remove("is-alert"));
  }
  button.addEventListener("click", async () => {
    if (busy) return;
    busy = true;
    attempts++;
    box.classList.remove("is-alert");
    setDark(false);
    await wait(attempts === 1 ? 950 : 450);
    box.classList.add("is-open");
    await wait(180);
    box.classList.add("is-reaching");
    await wait(390);
    box.classList.add("is-pushing");
    setDark(true);
    await wait(180);
    box.classList.remove("is-reaching", "is-pushing");
    await wait(350);
    box.classList.remove("is-open");
    busy = false;
  });
  box.hidden = false;
})();
