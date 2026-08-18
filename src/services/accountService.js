const { Op } = require("sequelize");
const { Account, Card, Transaction, sequelize } = require("../models");
const { rulesFor } = require("../domain/AccountRules");
const { atmCashDispenser } = require("../domain/CashDispenser");
const bcrypt = require("bcryptjs");
const {
  InvalidAmountError,
  AccountInactiveError,
  InsufficientBalanceError,
  InsufficientATMFundsError,
  DailyLimitExceededError,
  DenominationError,
  InvalidAccountError,
  InvalidPINError,
  InvalidPINFormatError,
} = require("../domain/exceptions");

const WITHDRAWAL_FEE = 50;
const TRANSFER_FEE = 100;
const MIN_WITHDRAWAL = 500;
const MAX_WITHDRAWAL_PER_TXN = 50000;
const DAILY_WITHDRAWAL_LIMIT = 100000;
const DAILY_TRANSFER_LIMIT = 200000;

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

async function resetDailyLimitsIfNewDay(card) {
  const today = todayISO();
  if (card.lastResetDate !== today) {
    card.dailyWithdrawalUsed = 0;
    card.dailyTransferUsed = 0;
    card.lastResetDate = today;
    await card.save();
  }
}

async function nextTransactionId() {
  const count = await Transaction.count();
  return `TXN-${1001 + count}`;
}

/** Ensures the account belongs to the logged-in customer before any op. */
async function resolveOwnedAccount(customerId, accountNumber) {
  const account = await Account.findOne({ where: { accountNumber, customerId } });
  if (!account) throw new InvalidAccountError("This account does not belong to you.");
  return account;
}

async function checkBalance(customerId, accountNumber) {
  const account = await resolveOwnedAccount(customerId, accountNumber);
  if (account.status !== "ACTIVE") throw new AccountInactiveError();
  return account.balance;
}

async function deposit(customerId, accountNumber, amount) {
  const account = await resolveOwnedAccount(customerId, accountNumber);
  if (account.status !== "ACTIVE") throw new AccountInactiveError();
  if (amount <= 0) throw new InvalidAmountError("Deposit amount must be positive.");

  account.balance += amount;
  await account.save();

  const txn = await Transaction.create({
    transactionId: await nextTransactionId(),
    accountId: account.id,
    type: "DEPOSIT",
    amount,
    fee: 0,
  });

  return { transaction: txn, newBalance: account.balance };
}

async function withdraw(cardId, customerId, accountNumber, amount) {
  const card = await Card.findByPk(cardId);
  await resetDailyLimitsIfNewDay(card);

  const account = await resolveOwnedAccount(customerId, accountNumber);
  const rules = rulesFor(account.type);

  // 1. Is the account active?
  if (account.status !== "ACTIVE") throw new AccountInactiveError();

  // 2. Is the amount valid?
  if (amount <= 0) throw new InvalidAmountError("Withdrawal amount must be positive.");
  if (amount % 100 !== 0) throw new InvalidAmountError("Amount must be in multiples of 100.");
  if (amount < MIN_WITHDRAWAL)
    throw new InvalidAmountError(`Minimum withdrawal is Rs. ${MIN_WITHDRAWAL}.`);
  if (amount > MAX_WITHDRAWAL_PER_TXN)
    throw new InvalidAmountError(`Maximum per-transaction withdrawal is Rs. ${MAX_WITHDRAWAL_PER_TXN}.`);
  if (amount > rules.calculateWithdrawalLimit())
    throw new InvalidAmountError(
      `Amount exceeds this account's withdrawal limit of Rs. ${rules.calculateWithdrawalLimit()}.`
    );

  // 3. Does the account have enough balance (incl. fee)?
  const resultingBalance = account.balance - (amount + WITHDRAWAL_FEE);
  if (resultingBalance < rules.lowestAllowedBalance())
    throw new InsufficientBalanceError();

  // 4. Has the daily limit been exceeded?
  if (card.dailyWithdrawalUsed + amount > DAILY_WITHDRAWAL_LIMIT)
    throw new DailyLimitExceededError("Daily withdrawal limit exceeded.");

  // 5. Does the ATM have enough cash?
  if (amount + WITHDRAWAL_FEE > atmCashDispenser.totalCash())
    throw new InsufficientATMFundsError();

  // 6. Can the requested amount be dispensed with available notes?
  const combo = atmCashDispenser.findCombo(amount);
  if (!combo) throw new DenominationError();

  // All checks passed -> commit
  account.balance = resultingBalance;
  await account.save();
  atmCashDispenser.dispense(combo);

  card.dailyWithdrawalUsed += amount;
  await card.save();

  const txn = await Transaction.create({
    transactionId: await nextTransactionId(),
    accountId: account.id,
    type: "WITHDRAWAL",
    amount,
    fee: WITHDRAWAL_FEE,
  });

  return { transaction: txn, newBalance: account.balance, dispensed: combo };
}

async function transfer(cardId, customerId, senderAccountNumber, receiverAccountNumber, amount) {
  const card = await Card.findByPk(cardId);
  await resetDailyLimitsIfNewDay(card);

  if (senderAccountNumber === receiverAccountNumber)
    throw new InvalidAccountError("Sender and receiver account cannot be the same.");
  if (amount <= 0) throw new InvalidAmountError("Transfer amount must be positive.");

  const sender = await resolveOwnedAccount(customerId, senderAccountNumber);
  const receiver = await Account.findOne({ where: { accountNumber: receiverAccountNumber } });
  if (!receiver) throw new InvalidAccountError("Receiver account not found.");

  if (sender.status !== "ACTIVE") throw new AccountInactiveError("Sender account is not active.");
  if (receiver.status !== "ACTIVE") throw new AccountInactiveError("Receiver account is not active.");

  const rules = rulesFor(sender.type);
  const resultingBalance = sender.balance - (amount + TRANSFER_FEE);
  if (resultingBalance < rules.lowestAllowedBalance())
    throw new InsufficientBalanceError("Insufficient balance for this transfer.");

  if (card.dailyTransferUsed + amount > DAILY_TRANSFER_LIMIT)
    throw new DailyLimitExceededError("Daily transfer limit exceeded.");

  // Reserve both transaction IDs up front -- inside a single DB transaction,
  // count() won't see the first insert yet, so it would return the same ID twice.
  const baseCount = await Transaction.count();
  const debitTransactionId = `TXN-${1001 + baseCount}`;
  const creditTransactionId = `TXN-${1001 + baseCount + 1}`;

  const result = await sequelize.transaction(async (t) => {
    sender.balance = resultingBalance;
    receiver.balance += amount;
    await sender.save({ transaction: t });
    await receiver.save({ transaction: t });

    const debitTxn = await Transaction.create(
      {
        transactionId: debitTransactionId,
        accountId: sender.id,
        type: "TRANSFER_DEBIT",
        amount,
        fee: TRANSFER_FEE,
        counterpartAccount: receiver.accountNumber,
      },
      { transaction: t }
    );
    const creditTxn = await Transaction.create(
      {
        transactionId: creditTransactionId,
        accountId: receiver.id,
        type: "TRANSFER_CREDIT",
        amount,
        fee: 0,
        counterpartAccount: sender.accountNumber,
      },
      { transaction: t }
    );

    return { debitTxn, creditTxn };
  });

  card.dailyTransferUsed += amount;
  await card.save();

  return { ...result, newBalance: sender.balance };
}

async function changePin(cardId, oldPin, newPin) {
  const card = await Card.findByPk(cardId);
  const isMatch = await bcrypt.compare(oldPin, card.pinHash);
  if (!isMatch) throw new InvalidPINError("Old PIN is incorrect.");
  if (!/^\d{4}$/.test(newPin)) throw new InvalidPINFormatError();

  card.pinHash = await bcrypt.hash(newPin, 10);
  await card.save();
}

async function miniStatement(customerId, accountNumber, count = 5) {
  const account = await resolveOwnedAccount(customerId, accountNumber);
  const transactions = await Transaction.findAll({
    where: { accountId: account.id },
    order: [["createdAt", "DESC"]],
    limit: count,
  });
  return transactions;
}

module.exports = {
  checkBalance,
  deposit,
  withdraw,
  transfer,
  changePin,
  miniStatement,
  resolveOwnedAccount,
  WITHDRAWAL_FEE,
  TRANSFER_FEE,
};
