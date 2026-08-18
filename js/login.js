// login.js

let pin = "";

const stepInsert = document.getElementById("step-insert");
const stepPin = document.getElementById("step-pin");
const screenTitleText = document.getElementById("screenTitleText");
const cardNumberInput = document.getElementById("cardNumberInput");
const insertBtn = document.getElementById("insertBtn");
const insertError = document.getElementById("insertError");
const cardGraphic = document.getElementById("cardGraphic");
const cardNumOnGraphic = document.getElementById("cardNumOnGraphic");
const cardNumberLabel = document.getElementById("cardNumberLabel");
const pinDots = document.querySelectorAll("#pinDots span");
const keypad = document.getElementById("keypad");
const submitPinBtn = document.getElementById("submitPinBtn");
const pinError = document.getElementById("pinError");
const attemptsNote = document.getElementById("attemptsNote");
const cancelBtn = document.getElementById("cancelBtn");

// If already logged in this session, skip straight to the dashboard.
if (getToken() && getCustomer()) {
  window.location.href = "dashboard.html";
}

insertBtn.addEventListener("click", () => {
  const cardNumber = cardNumberInput.value.trim();
  insertError.textContent = "";

  if (!cardNumber) {
    insertError.textContent = "Please enter a card number.";
    return;
  }

  cardNumOnGraphic.textContent = cardNumber.toUpperCase();
  cardGraphic.classList.add("inserting");
  insertBtn.disabled = true;

  setTimeout(() => {
    stepInsert.classList.add("hidden");
    stepPin.classList.remove("hidden");
    screenTitleText.textContent = "Enter PIN";
    cardNumberLabel.textContent = cardNumber.toUpperCase();
    window._currentCardNumber = cardNumber;
    pin = "";
    renderPinDots();
  }, 650);
});

function renderPinDots() {
  pinDots.forEach((dot, i) => dot.classList.toggle("filled", i < pin.length));
}

keypad.addEventListener("click", (e) => {
  const btn = e.target.closest("button");
  if (!btn) return;
  const key = btn.dataset.key;

  if (key === "clear") {
    pin = "";
  } else if (key === "back") {
    pin = pin.slice(0, -1);
  } else if (pin.length < 4) {
    pin += key;
  }
  renderPinDots();
});

async function submitPin() {
  pinError.textContent = "";
  if (pin.length !== 4) {
    pinError.textContent = "PIN must be 4 digits.";
    return;
  }

  submitPinBtn.disabled = true;
  submitPinBtn.textContent = "Verifying...";

  try {
    const result = await api.login(window._currentCardNumber, pin);
    setSession(result.token, result.customer);
    window.location.href = "dashboard.html";
  } catch (err) {
    pinError.textContent = err.message;
    pin = "";
    renderPinDots();
    if (err.message.toLowerCase().includes("blocked")) {
      attemptsNote.textContent = "";
      submitPinBtn.disabled = true;
    } else {
      submitPinBtn.disabled = false;
    }
    submitPinBtn.textContent = "Enter";
  }
}

submitPinBtn.addEventListener("click", submitPin);

document.addEventListener("keydown", (e) => {
  if (!stepPin.classList.contains("hidden")) {
    if (e.key >= "0" && e.key <= "9" && pin.length < 4) {
      pin += e.key;
      renderPinDots();
    } else if (e.key === "Backspace") {
      pin = pin.slice(0, -1);
      renderPinDots();
    } else if (e.key === "Enter") {
      submitPin();
    }
  }
});

cancelBtn.addEventListener("click", () => {
  pin = "";
  renderPinDots();
  cardGraphic.classList.remove("inserting");
  cardNumberInput.value = "";
  insertBtn.disabled = false;
  stepPin.classList.add("hidden");
  stepInsert.classList.remove("hidden");
  screenTitleText.textContent = "Insert Card";
  pinError.textContent = "";
});
