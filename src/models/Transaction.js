const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Transaction = sequelize.define("Transaction", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  transactionId: { type: DataTypes.STRING, unique: true, allowNull: false },
  type: {
    type: DataTypes.ENUM("DEPOSIT", "WITHDRAWAL", "TRANSFER_DEBIT", "TRANSFER_CREDIT"),
    allowNull: false,
  },
  amount: { type: DataTypes.FLOAT, allowNull: false },
  fee: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 },
  counterpartAccount: { type: DataTypes.STRING, allowNull: true },
  status: { type: DataTypes.STRING, allowNull: false, defaultValue: "SUCCESS" },
});

module.exports = Transaction;
