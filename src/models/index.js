const sequelize = require("../config/database");
const Customer = require("./Customer");
const Account = require("./Account");
const Card = require("./Card");
const Transaction = require("./Transaction");

// A customer can have many accounts and many cards (advanced-challenge requirement)
Customer.hasMany(Account, { foreignKey: "customerId" });
Account.belongsTo(Customer, { foreignKey: "customerId" });

Customer.hasMany(Card, { foreignKey: "customerId" });
Card.belongsTo(Customer, { foreignKey: "customerId" });

// A card is linked to one primary account
Account.hasMany(Card, { foreignKey: "accountId" });
Card.belongsTo(Account, { foreignKey: "accountId" });

// An account has many transactions
Account.hasMany(Transaction, { foreignKey: "accountId" });
Transaction.belongsTo(Account, { foreignKey: "accountId" });

module.exports = { sequelize, Customer, Account, Card, Transaction };
