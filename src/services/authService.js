const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { Card, Customer, Account } = require("../models");
const {
  InvalidPINError,
  CardBlockedError,
  InvalidAccountError,
} = require("../domain/exceptions");

const MAX_PIN_ATTEMPTS = 3;

async function login(cardNumber, pin) {
  const card = await Card.findOne({ where: { cardNumber } });
  if (!card) throw new InvalidAccountError("Card not found.");

  if (card.status === "BLOCKED") {
    throw new CardBlockedError("This card is blocked. Please contact your bank.");
  }

  const isMatch = await bcrypt.compare(pin, card.pinHash);

  if (!isMatch) {
    card.failedAttempts += 1;
    if (card.failedAttempts >= MAX_PIN_ATTEMPTS) {
      card.status = "BLOCKED";
      await card.save();
      throw new CardBlockedError("3 incorrect attempts. Card is now BLOCKED.");
    }
    await card.save();
    const remaining = MAX_PIN_ATTEMPTS - card.failedAttempts;
    throw new InvalidPINError(`Incorrect PIN. ${remaining} attempt(s) remaining.`);
  }

  card.failedAttempts = 0;
  await card.save();

  const customer = await Customer.findByPk(card.customerId, {
    include: [{ model: Account }],
  });

  const token = jwt.sign(
    { cardId: card.id, customerId: customer.id },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "30m" }
  );

  return {
    token,
    customer: {
      id: customer.id,
      name: customer.name,
      accounts: customer.Accounts.map((a) => ({
        accountNumber: a.accountNumber,
        type: a.type,
        balance: a.balance,
        status: a.status,
      })),
    },
  };
}

module.exports = { login, MAX_PIN_ATTEMPTS };
