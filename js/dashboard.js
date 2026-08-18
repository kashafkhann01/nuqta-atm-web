// dashboard.js

const customer = getCustomer();
if (!getToken() || !customer) {
  window.location.href = "index.html";
}

let activeAccount = customer.accounts[0];

const custNameEl = document.getElementById("custName");
const accountSwitchEl = document.getElementById("accountSwitch");
const activeBalanceEl = document.getElementById("activeBalance");
const viewMenu = document.getElementById("view-menu");
const viewOp = document.getElementById("view-op");
const screenTitleText = document.getElementById("screenTitleText");
const logoutBtn = document.getElementById("logoutBtn");
const sideLeft = document.getElementById("sideLeft");
const sideRight = document.getElementById("sideRight");
const toastHost = document.getElementById("toastHost");

const MENU_ACTIONS = ["balance", "deposit", "withdraw", "transfer", "pin", "statement", "switch", "exit"];

function fmt(n) {
  return `Rs. ${Number(n).toLocaleString("en-PK")}`;
}

function toast(message) {
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = message;
  toastHost.appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

function renderHeader() {
  custNameEl.textContent = customer.name;
  activeBalanceEl.textContent = fmt(activeAccount.balance);

  accountSwitchEl.innerHTML = "";
  customer.accounts.forEach((acc) => {
    const pill = document.createElement("span");
    pill.className = "acc-pill" + (acc.accountNumber === activeAccount.accountNumber ? " active" : "");
    pill.textContent = `${acc.type === "savings" ? "Savings" : "Current"} \u00b7 ${acc.accountNumber}`;
    accountSwitchEl.appendChild(pill);
  });
}

function buildSideButtons() {
  sideLeft.innerHTML = "";
  sideRight.innerHTML = "";
  MENU_ACTIONS.slice(0, 4).forEach((action, i) => {
    const b = document.createElement("button");
    b.className = "side-btn";
    b.textContent = i + 1;
    b.addEventListener("click", () => showOp(action));
    sideLeft.appendChild(b);
  });
  MENU_ACTIONS.slice(4, 8).forEach((action, i) => {
    const b = document.createElement("button");
    b.className = "side-btn right";
    b.textContent = i + 5;
    b.addEventListener("click", () => showOp(action));
    sideRight.appendChild(b);
  });
}

document.querySelectorAll("#view-menu .menu-row button").forEach((btn) => {
  btn.addEventListener("click", () => showOp(btn.dataset.action));
});

logoutBtn.addEventListener("click", doExit);

function showMenu() {
  viewOp.classList.add("hidden");
  viewOp.innerHTML = "";
  viewMenu.classList.remove("hidden");
  screenTitleText.textContent = "ATM Menu";
  renderHeader();
}

function showOp(action) {
  viewMenu.classList.add("hidden");
  viewOp.classList.remove("hidden");
  viewOp.innerHTML = "";

  const renderers = {
    balance: renderBalance,
    deposit: renderDeposit,
    withdraw: renderWithdraw,
    transfer: renderTransfer,
    pin: renderChangePin,
    statement: renderStatement,
    switch: renderSwitch,
    exit: doExit,
  };

  const titles = {
    balance: "Check Balance",
    deposit: "Deposit",
    withdraw: "Withdraw",
    transfer: "Transfer Money",
    pin: "Change PIN",
    statement: "Mini Statement",
    switch: "Switch Account",
    exit: "Exit",
  };
  screenTitleText.textContent = titles[action];

  (renderers[action] || showMenu)();
}

function backButton() {
  const b = document.createElement("button");
  b.className = "ghost-btn";
  b.textContent = "Back to Menu";
  b.addEventListener("click", showMenu);
  return b;
}

/* ---------------- 1. Check Balance ---------------- */
async function renderBalance() {
  viewOp.innerHTML = `<h3>Check Balance</h3><p class="screen-hint">Fetching balance...</p>`;
  try {
    const data = await api.balance(activeAccount.accountNumber);
    activeAccount.balance = data.balance;
    persistAccounts();
    viewOp.innerHTML =
      '<h3>Check Balance</h3><div class="receipt">Account: ' +
      activeAccount.accountNumber +
      "\nCurrent Balance: " +
      fmt(data.balance) +
      "</div>";
  } catch (err) {
    viewOp.innerHTML = '<h3>Check Balance</h3><div class="error-line">' + err.message + "</div>";
  }
  viewOp.appendChild(backButton());
}

/* ---------------- 2. Deposit ---------------- */
function renderDeposit() {
  viewOp.innerHTML =
    '<h3>Deposit</h3>' +
    '<div class="field"><label>Amount (Rs.)</label><input type="number" id="depAmount" placeholder="e.g. 20000" /></div>' +
    '<div class="error-line" id="depError"></div>' +
    '<div class="row-btns"><button class="primary-btn" id="depSubmit">Deposit</button></div>';

  document.getElementById("depSubmit").addEventListener("click", async () => {
    const amount = Number(document.getElementById("depAmount").value);
    const errEl = document.getElementById("depError");
    errEl.textContent = "";
    try {
      const result = await api.deposit(activeAccount.accountNumber, amount);
      activeAccount.balance = result.newBalance;
      persistAccounts();
      viewOp.innerHTML =
        "<h3>Deposit</h3>" +
        '<div class="receipt">Deposit\n--------------------------------\nAmount: ' +
        fmt(amount) +
        "\nTransaction ID: " +
        result.transactionId +
        "\nNew Balance: " +
        fmt(result.newBalance) +
        "</div>";
      viewOp.appendChild(backButton());
      toast("Deposit successful");
    } catch (err) {
      errEl.textContent = err.message;
    }
  });
  viewOp.appendChild(backButton());
}

/* ---------------- 3. Withdraw ---------------- */
function renderWithdraw() {
  viewOp.innerHTML =
    "<h3>Withdraw</h3>" +
    '<p class="screen-hint" style="margin:0;">Min Rs. 500 &middot; Multiples of 100</p>' +
    '<div class="field"><label>Amount (Rs.)</label><input type="number" id="wdAmount" placeholder="e.g. 7500" /></div>' +
    '<div class="error-line" id="wdError"></div>' +
    '<div class="row-btns"><button class="primary-btn" id="wdSubmit">Withdraw</button></div>';

  document.getElementById("wdSubmit").addEventListener("click", async () => {
    const amount = Number(document.getElementById("wdAmount").value);
    const errEl = document.getElementById("wdError");
    errEl.textContent = "";
    try {
      const result = await api.withdraw(activeAccount.accountNumber, amount);
      activeAccount.balance = result.newBalance;
      persistAccounts();
      const notes = Object.entries(result.dispensed)
        .sort((a, b) => b[0] - a[0])
        .map(([note, count]) => "  " + count + " x Rs." + note)
        .join("\n");
      viewOp.innerHTML =
        "<h3>Withdraw</h3>" +
        '<div class="receipt">Withdrawal\n--------------------------------\nAmount: ' +
        fmt(amount) +
        "\nDispensing:\n" +
        notes +
        "\nTransaction ID: " +
        result.transactionId +
        "\nNew Balance: " +
        fmt(result.newBalance) +
        "</div>";
      viewOp.appendChild(backButton());
      toast("Withdrawal successful");
    } catch (err) {
      errEl.textContent = err.message;
    }
  });
  viewOp.appendChild(backButton());
}

/* ---------------- 4. Transfer ---------------- */
function renderTransfer() {
  viewOp.innerHTML =
    "<h3>Transfer Money</h3>" +
    '<div class="field"><label>From</label><input type="text" value="' +
    activeAccount.accountNumber +
    '" disabled /></div>' +
    '<div class="field"><label>Receiver Account Number</label><input type="text" id="trReceiver" placeholder="e.g. 10002999" /></div>' +
    '<div class="field"><label>Amount (Rs.)</label><input type="number" id="trAmount" placeholder="e.g. 15000" /></div>' +
    '<p class="screen-hint" style="margin:0;">A Rs. 100 transfer fee applies.</p>' +
    '<div class="error-line" id="trError"></div>' +
    '<div class="row-btns"><button class="primary-btn" id="trSubmit">Transfer</button></div>';

  document.getElementById("trSubmit").addEventListener("click", async () => {
    const receiver = document.getElementById("trReceiver").value.trim();
    const amount = Number(document.getElementById("trAmount").value);
    const errEl = document.getElementById("trError");
    errEl.textContent = "";
    try {
      const result = await api.transfer(activeAccount.accountNumber, receiver, amount);
      activeAccount.balance = result.newBalance;
      persistAccounts();
      viewOp.innerHTML =
        "<h3>Transfer Money</h3>" +
        '<div class="receipt">Transfer\n--------------------------------\nTo: ' +
        receiver +
        "\nAmount: " +
        fmt(amount) +
        "\nTransaction ID: " +
        result.transactionId +
        "\nNew Balance: " +
        fmt(result.newBalance) +
        "</div>";
      viewOp.appendChild(backButton());
      toast("Transfer successful");
    } catch (err) {
      errEl.textContent = err.message;
    }
  });
  viewOp.appendChild(backButton());
}

/* ---------------- 5. Change PIN ---------------- */
function renderChangePin() {
  viewOp.innerHTML =
    "<h3>Change PIN</h3>" +
    '<div class="field"><label>Current PIN</label><input type="password" maxlength="4" id="oldPin" /></div>' +
    '<div class="field"><label>New PIN (4 digits)</label><input type="password" maxlength="4" id="newPin" /></div>' +
    '<div class="error-line" id="pinChangeError"></div>' +
    '<div class="row-btns"><button class="primary-btn" id="pinSubmit">Update PIN</button></div>';

  document.getElementById("pinSubmit").addEventListener("click", async () => {
    const oldPin = document.getElementById("oldPin").value.trim();
    const newPin = document.getElementById("newPin").value.trim();
    const errEl = document.getElementById("pinChangeError");
    errEl.textContent = "";
    try {
      await api.changePin(oldPin, newPin);
      viewOp.innerHTML = '<h3>Change PIN</h3><div class="success-line">PIN changed successfully.</div>';
      viewOp.appendChild(backButton());
      toast("PIN updated");
    } catch (err) {
      errEl.textContent = err.message;
    }
  });
  viewOp.appendChild(backButton());
}

/* ---------------- 6. Mini Statement ---------------- */
async function renderStatement() {
  viewOp.innerHTML = '<h3>Mini Statement</h3><p class="screen-hint">Loading last 5 transactions...</p>';
  try {
    const data = await api.miniStatement(activeAccount.accountNumber);
    const rows = data.transactions
      .map((t) => {
        const isCredit = t.type === "DEPOSIT" || t.type === "TRANSFER_CREDIT";
        const sign = isCredit ? "+" : "-";
        const cls = isCredit ? "amt-pos" : "amt-neg";
        const date = new Date(t.createdAt);
        const dateStr = date.toLocaleDateString("en-GB", { day: "2-digit", month: "short" });
        return (
          '<div class="statement-row"><span>' +
          t.transactionId +
          " \u00b7 " +
          t.type.replace("_", " ") +
          " \u00b7 " +
          dateStr +
          '</span><span class="' +
          cls +
          '">' +
          sign +
          fmt(t.amount) +
          "</span></div>"
        );
      })
      .join("");
    viewOp.innerHTML =
      "<h3>Mini Statement</h3>" +
      '<p class="screen-hint" style="margin:0;">Account: ' +
      activeAccount.accountNumber +
      "</p>" +
      "<div>" +
      (rows || '<p class="screen-hint">No transactions yet.</p>') +
      "</div>" +
      '<div class="balance-card" style="margin-top:8px;"><div class="label">Current Balance</div><div class="amount" style="font-size:20px;">' +
      fmt(activeAccount.balance) +
      "</div></div>";
  } catch (err) {
    viewOp.innerHTML = '<h3>Mini Statement</h3><div class="error-line">' + err.message + "</div>";
  }
  viewOp.appendChild(backButton());
}

/* ---------------- 7. Switch Account ---------------- */
function renderSwitch() {
  viewOp.innerHTML = "<h3>Switch Account</h3>";
  customer.accounts.forEach((acc) => {
    const row = document.createElement("div");
    row.className = "menu-row";
    row.innerHTML =
      "<button>" +
      (acc.type === "savings" ? "Savings" : "Current") +
      " \u00b7 " +
      acc.accountNumber +
      " \u2014 " +
      fmt(acc.balance) +
      "</button>";
    row.querySelector("button").addEventListener("click", () => {
      activeAccount = acc;
      showMenu();
    });
    viewOp.appendChild(row);
  });
  viewOp.appendChild(backButton());
}

/* ---------------- 8. Exit ---------------- */
function doExit() {
  clearSession();
  window.location.href = "index.html";
}

function persistAccounts() {
  // keep sessionStorage's copy of the customer object in sync with any
  // balance changes so a page refresh still shows correct figures.
  const idx = customer.accounts.findIndex((a) => a.accountNumber === activeAccount.accountNumber);
  if (idx !== -1) customer.accounts[idx] = activeAccount;
  sessionStorage.setItem("atm_customer", JSON.stringify(customer));
}

buildSideButtons();
showMenu();
