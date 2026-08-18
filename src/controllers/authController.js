const authService = require("../services/authService");
const registerService = require("../services/registerService");

async function login(req, res, next) {
  try {
    const { cardNumber, pin } = req.body;
    if (!cardNumber || !pin) {
      return res.status(400).json({ error: "Card number and PIN are required." });
    }
    const result = await authService.login(cardNumber, pin);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

async function register(req, res, next) {
  try {
    const { name, contact, accountType, openingBalance, cardNumber, pin } = req.body;
    const result = await registerService.register({
      name,
      contact,
      accountType,
      openingBalance,
      cardNumber,
      pin,
    });
    res.status(201).json({
      message: "Account created successfully. You can now log in.",
      accountNumber: result.account.accountNumber,
      cardNumber: result.card.cardNumber,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { login, register };
