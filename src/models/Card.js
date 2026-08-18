const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Card = sequelize.define("Card", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  cardNumber: { type: DataTypes.STRING, unique: true, allowNull: false },
  pinHash: { type: DataTypes.STRING, allowNull: false },
  status: {
    type: DataTypes.ENUM("ACTIVE", "BLOCKED"),
    allowNull: false,
    defaultValue: "ACTIVE",
  },
  failedAttempts: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  dailyWithdrawalUsed: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 },
  dailyTransferUsed: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 },
  lastResetDate: { type: DataTypes.DATEONLY, allowNull: false, defaultValue: DataTypes.NOW },
});

module.exports = Card;
