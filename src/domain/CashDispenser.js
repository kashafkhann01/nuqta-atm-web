// CashDispenser.js
// Encapsulates the ATM's physical note inventory and figures out whether a
// requested amount can be dispensed with the notes currently available.
// This state lives in-memory (an ATM's cash tray isn't part of the bank's
// accounting ledger) and resets when the server restarts.

class CashDispenser {
  constructor(initialCash = { 5000: 10, 1000: 20, 500: 10 }) {
    this.cash = { ...initialCash };
  }

  totalCash() {
    return Object.entries(this.cash).reduce(
      (sum, [note, count]) => sum + Number(note) * count,
      0
    );
  }

  report() {
    return Object.entries(this.cash)
      .sort((a, b) => b[0] - a[0])
      .map(([note, count]) => ({ note: Number(note), count }));
  }

  /** Backtracking search (largest note first) for a note combination that
   * sums exactly to `amount`. Returns {note: count} or null if impossible. */
  findCombo(amount) {
    const denominations = Object.keys(this.cash)
      .map(Number)
      .sort((a, b) => b - a);

    const solve = (remaining, index) => {
      if (remaining === 0) return {};
      if (index >= denominations.length) return null;
      const note = denominations[index];
      const maxCount = Math.min(this.cash[note], Math.floor(remaining / note));
      for (let count = maxCount; count >= 0; count--) {
        const result = solve(remaining - count * note, index + 1);
        if (result !== null) {
          if (count) result[note] = count;
          return result;
        }
      }
      return null;
    };

    return solve(amount, 0);
  }

  dispense(combo) {
    for (const [note, count] of Object.entries(combo)) {
      this.cash[note] -= count;
    }
  }
}

// Singleton -- one physical ATM machine for this server instance.
const atmCashDispenser = new CashDispenser({ 5000: 10, 1000: 20, 500: 10 });

module.exports = { CashDispenser, atmCashDispenser };
