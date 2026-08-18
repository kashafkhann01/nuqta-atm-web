// register.js

const regSubmit = document.getElementById("regSubmit");
const regError = document.getElementById("regError");
const regSuccess = document.getElementById("regSuccess");

regSubmit.addEventListener("click", async () => {
  regError.textContent = "";
  regSuccess.textContent = "";

  const payload = {
    name: document.getElementById("regName").value.trim(),
    contact: document.getElementById("regContact").value.trim(),
    accountType: document.getElementById("regType").value,
    openingBalance: Number(document.getElementById("regBalance").value) || 0,
    cardNumber: document.getElementById("regCardNumber").value.trim(),
    pin: document.getElementById("regPin").value.trim(),
  };

  if (!payload.name || !payload.cardNumber || !/^\d{4}$/.test(payload.pin)) {
    regError.textContent = "Please fill in your name, a card number, and a 4-digit PIN.";
    return;
  }

  regSubmit.disabled = true;
  regSubmit.textContent = "Creating...";

  try {
    const result = await api.register(payload);
    regSuccess.textContent =
      `Account created! Account No: ${result.accountNumber} — Card: ${result.cardNumber}. Redirecting to login...`;
    setTimeout(() => (window.location.href = "index.html"), 2200);
  } catch (err) {
    regError.textContent = err.message;
    regSubmit.disabled = false;
    regSubmit.textContent = "Open Account";
  }
});
