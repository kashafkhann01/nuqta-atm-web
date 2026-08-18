// exceptions.js
// Custom error hierarchy -- every failure case has its own error type
// (instead of generic Error), so the API can return the right HTTP status
// and message for each situation.

class ATMSystemError extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
  }
}

class InvalidPINError extends ATMSystemError {
  constructor(message = "Incorrect PIN.") {
    super(message, 401);
  }
}

class CardBlockedError extends ATMSystemError {
  constructor(message = "Card is blocked. Please contact your bank.") {
    super(message, 403);
  }
}

class InsufficientBalanceError extends ATMSystemError {
  constructor(message = "Insufficient balance for this transaction.") {
    super(message, 400);
  }
}

class InsufficientATMFundsError extends ATMSystemError {
  constructor(message = "ATM has insufficient cash. Please try another amount.") {
    super(message, 400);
  }
}

class InvalidAmountError extends ATMSystemError {
  constructor(message = "Invalid amount.") {
    super(message, 400);
  }
}

class AccountInactiveError extends ATMSystemError {
  constructor(message = "This account is blocked/inactive.") {
    super(message, 403);
  }
}

class DailyLimitExceededError extends ATMSystemError {
  constructor(message = "Daily limit exceeded.") {
    super(message, 400);
  }
}

class InvalidAccountError extends ATMSystemError {
  constructor(message = "Account not found.") {
    super(message, 404);
  }
}

class DenominationError extends ATMSystemError {
  constructor(message = "ATM cannot dispense this exact amount with available denominations.") {
    super(message, 400);
  }
}

class InvalidPINFormatError extends ATMSystemError {
  constructor(message = "PIN must be exactly 4 digits.") {
    super(message, 400);
  }
}

module.exports = {
  ATMSystemError,
  InvalidPINError,
  CardBlockedError,
  InsufficientBalanceError,
  InsufficientATMFundsError,
  InvalidAmountError,
  AccountInactiveError,
  DailyLimitExceededError,
  InvalidAccountError,
  DenominationError,
  InvalidPINFormatError,
};
