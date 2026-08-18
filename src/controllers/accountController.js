const accountService = require("../services/accountService");
const { atmCashDispenser } = require("../domain/CashDispenser");

async function balance(req, res, next) {
  try {
    const bal = await accountService.checkBalance(req.user.customerId, req.params.accountNumber);
    res.json({ balance: bal });
  } catch (err) {
    next(err);
  }
}

async function deposit(req, res, next) {
  try {
    const { accountNumber, amount } = req.body;
    const result = await accountService.deposit(req.user.customerId, accountNumber, Number(amount));
    res.json({
      message: "Deposit successful.",
      transactionId: result.transaction.transactionId,
      newBalance: result.newBalance,
    });
  } catch (err) {
    next(err);
  }
}

async function withdraw(req, res, next) {
  try {
    const { accountNumber, amount } = req.body;
    const result = await accountService.withdraw(
      req.user.cardId,
      req.user.customerId,
      accountNumber,
      Number(amount)
    );
    res.json({
      message: "Withdrawal successful.",
      transactionId: result.transaction.transactionId,
      newBalance: result.newBalance,
      dispensed: result.dispensed,
    });
  } catch (err) {
    next(err);
  }
}

async function transfer(req, res, next) {
  try {
    const { senderAccountNumber, receiverAccountNumber, amount } = req.body;
    const result = await accountService.transfer(
      req.user.cardId,
      req.user.customerId,
      senderAccountNumber,
      receiverAccountNumber,
      Number(amount)
    );
    res.json({
      message: "Transfer successful.",
      transactionId: result.debitTxn.transactionId,
      newBalance: result.newBalance,
    });
  } catch (err) {
    next(err);
  }
}

async function changePin(req, res, next) {
  try {
    const { oldPin, newPin } = req.body;
    await accountService.changePin(req.user.cardId, oldPin, newPin);
    res.json({ message: "PIN changed successfully." });
  } catch (err) {
    next(err);
  }
}

async function miniStatement(req, res, next) {
  try {
    const transactions = await accountService.miniStatement(
      req.user.customerId,
      req.params.accountNumber
    );
    res.json({ transactions });
  } catch (err) {
    next(err);
  }
}

async function cashReport(req, res, next) {
  try {
    res.json({ notes: atmCashDispenser.report(), total: atmCashDispenser.totalCash() });
  } catch (err) {
    next(err);
  }
}

module.exports = { balance, deposit, withdraw, transfer, changePin, miniStatement, cashReport };
