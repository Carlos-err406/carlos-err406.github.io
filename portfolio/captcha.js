import { generateImageSync } from "./vendor/vanilla-captcha/dom.js";
import { validate } from "./vendor/vanilla-captcha/utils.js";

const demo = document.querySelector(".captcha-demo");
const form = demo.querySelector("form");
const image = demo.querySelector("img");
const input = form.querySelector("input");
const status = form.querySelector('[role="status"]');
const alphabet = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ".replace(/[o0OiIlL]/g, "");
let answer;

function newChallenge() {
  answer = "";
  for (let i = 0; i < 4; i++) {
    answer += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  image.src = generateImageSync(answer);
  form.reset();
  input.removeAttribute("aria-invalid");
}

newChallenge();
form.hidden = false;

form.querySelector(".captcha-refresh").addEventListener("click", () => {
  newChallenge();
  status.textContent = "New challenge ready.";
  input.focus();
});

input.addEventListener("input", () => {
  status.textContent = "";
  input.removeAttribute("aria-invalid");
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const correct = validate(input.value.trim(), answer, { caseSensitive: false });
  input.setAttribute("aria-invalid", String(!correct));
  status.textContent = correct ? "Correct!" : "That doesn’t match. Try again.";
  if (!correct) input.select();
});
