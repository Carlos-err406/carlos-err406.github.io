for (const gallery of document.querySelectorAll(".project-gallery")) {
  const track = gallery.querySelector(".gallery-track");
  const total = track.children.length;
  const controls = document.querySelector("#gallery-controls").content.firstElementChild.cloneNode(true);
  const counter = controls.querySelector("span");
  const [previous, next] = controls.querySelectorAll("button");

  function currentIndex() {
    return Math.round(track.scrollLeft / track.clientWidth);
  }

  function move(step) {
    const index = (currentIndex() + step + total) % total;
    track.scrollLeft = index * track.clientWidth;
  }

  function updateCounter() {
    counter.textContent = (currentIndex() + 1) + " / " + total;
  }

  previous.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  track.addEventListener("scroll", updateCounter, { passive: true });
  gallery.append(controls);
  updateCounter();
}
