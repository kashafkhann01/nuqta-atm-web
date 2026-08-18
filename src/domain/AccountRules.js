// AccountRules.js
// Plain OOP class hierarchy (kept separate from the Sequelize DB model on
// purpose) so account-type-specific business rules are true inheritance +
// polymorphism, not just if/else branching scattered through the code.
//
//        BaseAccountRules (abstract-ish base)
//              /              \
//   SavingsAccountRules   CurrentAccountRules

class BaseAccountRules {
  // eslint-disable-next-line no-unused-vars
  calculateWithdrawalLimit() {
    throw new Error("calculateWithdrawalLimit() must be implemented by subclass");
  }

  // eslint-disable-next-line no-unused-vars
  lowestAllowedBalance() {
    throw new Error("lowestAllowedBalance() must be implemented by subclass");
  }

  label() {
    throw new Error("label() must be implemented by subclass");
  }
}

class SavingsAccountRules extends BaseAccountRules {
  static MIN_BALANCE = 5000;
  static WITHDRAWAL_LIMIT_PER_TXN = 50000;

  calculateWithdrawalLimit() {
    return SavingsAccountRules.WITHDRAWAL_LIMIT_PER_TXN;
  }

  lowestAllowedBalance() {
    return SavingsAccountRules.MIN_BALANCE;
  }

  label() {
    return "savings";
  }
}

class CurrentAccountRules extends BaseAccountRules {
  static OVERDRAFT_LIMIT = 50000;
  static WITHDRAWAL_LIMIT_PER_TXN = 100000;

  calculateWithdrawalLimit() {
    return CurrentAccountRules.WITHDRAWAL_LIMIT_PER_TXN;
  }

  lowestAllowedBalance() {
    return -CurrentAccountRules.OVERDRAFT_LIMIT;
  }

  label() {
    return "current";
  }
}

/** Factory: polymorphic dispatch based on account.type stored in the DB. */
function rulesFor(accountType) {
  if (accountType === "savings") return new SavingsAccountRules();
  if (accountType === "current") return new CurrentAccountRules();
  throw new Error(`Unknown account type: ${accountType}`);
}

module.exports = { BaseAccountRules, SavingsAccountRules, CurrentAccountRules, rulesFor };
