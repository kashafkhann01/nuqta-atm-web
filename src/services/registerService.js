const bcrypt = require("bcryptjs");
const { Customer, Account, Card } = require("../models");
const { InvalidAmountError, InvalidPINFormatError } = require("../domain/exceptions");

async function register({ name, contact, accountType, openingBalance, cardNumber, pin }) {
  if (!name || !name.trim()) throw new InvalidAmountError("Name is required.");
  if (!["savings", "current"].includes(accountType))
    throw new InvalidAmountError("Account type must be savings or current.");
  if (!/^\d{4}$/.test(pin)) throw new InvalidPINFormatError();
  if (!cardNumber || !cardNumber.trim()) throw new InvalidAmountError("Card number is required.");

  const balance = Number(openingBalance) || 0;
  if (balance < 0) throw new InvalidAmountError("Opening balance cannot be negative.");
  if (accountType === "savings" && balance < 5000) {
    throw new InvalidAmountError("Savings accounts need a minimum opening balance of Rs. 5,000.");
  }

  const existingCard = await Card.findOne({ where: { cardNumber: cardNumber.trim() } });
  if (existingCard) throw new InvalidAmountError("This card number is already taken. Choose another.");

  // Auto-generate a unique-looking account number (8 digits)
  const accountNumber = String(Date.now()).slice(-8);

  const customer = await Customer.create({
    customerCode: `CUST${Date.now()}`,
    name: name.trim(),
    contact: contact ? contact.trim() : "N/A",
  });

  const account = await Account.create({
    accountNumber,
    type: accountType,
    holderName: name.trim(),
    balance,
    customerId: customer.id,
  });

  const pinHash = await bcrypt.hash(pin, 10);
  const card = await Card.create({
    cardNumber: cardNumber.trim(),
    pinHash,
    customerId: customer.id,
    accountId: account.id,
  });

  return { customer, account, card };
}

module.exports = { register };
