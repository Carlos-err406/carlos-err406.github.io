(() => {
  const board = document.querySelector("#board");
  const count = document.querySelector("#count");
  const hint = document.querySelector("#hint");
  const reset = document.querySelector("#reset");
  const size = 5;
  const start = 12;
  const visited = new Set();
  let knight = start;

  function coordinate(index) {
    const file = String.fromCharCode(97 + index % size);
    return file + (size - Math.floor(index / size));
  }

  function canMove(index) {
    const dx = Math.abs(index % size - knight % size);
    const dy = Math.abs(Math.floor(index / size) - Math.floor(knight / size));
    return dx * dy === 2 && !visited.has(index);
  }

  const squares = Array.from({ length: size * size }, (_, index) => {
    const square = document.createElement("button");
    square.type = "button";
    square.className = "square";
    square.addEventListener("click", (event) => {
      knight = index;
      visited.add(index);
      render();
      if (event.detail === 0) {
        (squares.find((cell) => !cell.disabled) || reset).focus();
      }
    });
    return square;
  });

  function render() {
    let moves = 0;
    squares.forEach((square, index) => {
      square.disabled = !canMove(index);
      if (!square.disabled) moves++;
      const current = index === knight;
      square.classList.toggle("visited", visited.has(index) && !current);
      square.textContent = current ? "♞︎" : "";
      const state = current ? "Knight on" : visited.has(index) ? "Visited" : "Square";
      square.setAttribute("aria-label", state + " " + coordinate(index));
    });
    count.textContent = visited.size + " / " + squares.length;
    reset.disabled = visited.size === 1;
    if (visited.size === squares.length) {
      hint.textContent = "Tour complete. All 25 squares visited!";
    } else if (moves === 0) {
      hint.textContent = "No moves left. You reached " + visited.size + " of 25.";
    } else if (visited.size === 1) {
      hint.textContent = "Pick a ring. Visit each square once.";
    } else {
      hint.textContent = "Knight on " + coordinate(knight) + " · " + moves + (moves === 1 ? " move" : " moves") + " available.";
    }
  }

  function restart() {
    visited.clear();
    visited.add(start);
    knight = start;
    render();
  }

  board.replaceChildren(...squares);
  count.hidden = false;
  reset.hidden = false;
  reset.addEventListener("click", (event) => {
    restart();
    if (event.detail === 0) squares.find((cell) => !cell.disabled).focus();
  });
  restart();
})();
