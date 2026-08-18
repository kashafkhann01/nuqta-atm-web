const { DataTypes } = require("sequelize");
const sequelize = require("../config/database");

const Account = sequelize.define("Account", {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  accountNumber: { type: DataTypes.STRING, unique: true, allowNull: false },
  type: { type: DataTypes.ENUM("savings", "current"), allowNull: false },
  holderName: { type: DataTypes.STRING, allowNull: false },
  balance: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 },
  status: {
    type: DataTypes.ENUM("ACTIVE", "BLOCKED"),
    allowNull: false,
    defaultValue: "ACTIVE",
  },
});

module.exports = Account;
