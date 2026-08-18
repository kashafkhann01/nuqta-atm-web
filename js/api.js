// api.js -- thin wrapper around fetch() for the ATM backend.

const API_BASE = "/api";

function getToken() {
  return sessionStorage.getItem("atm_token");
}

function setSession(token, customer) {
  sessionStorage.setItem("atm_token", token);
  sessionStorage.setItem("atm_customer", JSON.stringify(customer));
}

function getCustomer() {
  const raw = sessionStorage.getItem("atm_customer");
  return raw ? JSON.parse(raw) : null;
}

function clearSession() {
  sessionStorage.removeItem("atm_token");
  sessionStorage.removeItem("atm_customer");
}

async function apiRequest(path, { method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || "Something went wrong. Please try again.");
  }
  return data;
}

const api = {
  login: (cardNumber, pin) => apiRequest("/auth/login", { method: "POST", body: { cardNumber, pin } }),
  register: (payload) => apiRequest("/auth/register", { method: "POST", body: payload }),
  balance: (accountNumber) => apiRequest(`/account/balance/${accountNumber}`),
  deposit: (accountNumber, amount) =>
    apiRequest("/account/deposit", { method: "POST", body: { accountNumber, amount } }),
  withdraw: (accountNumber, amount) =>
    apiRequest("/account/withdraw", { method: "POST", body: { accountNumber, amount } }),
  transfer: (senderAccountNumber, receiverAccountNumber, amount) =>
    apiRequest("/account/transfer", {
      method: "POST",
      body: { senderAccountNumber, receiverAccountNumber, amount },
    }),
  changePin: (oldPin, newPin) =>
    apiRequest("/account/change-pin", { method: "POST", body: { oldPin, newPin } }),
  miniStatement: (accountNumber) => apiRequest(`/account/mini-statement/${accountNumber}`),
};
