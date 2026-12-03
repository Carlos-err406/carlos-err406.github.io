import { generateSync } from "./vendor/vanilla-captcha/dom.js";
import { validate } from "./vendor/vanilla-captcha/utils.js";

const demo = document.querySelector(".captcha-demo");
const form = demo.querySelector("form");
const image = demo.querySelector("img");
const input = form.querySelector("input");
const status = form.querySelector('[role="status"]');
let answer;

function newChallenge() {
  const challenge = generateSync(4);
  answer = challenge.answer;
  image.src = challenge.captcha;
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
