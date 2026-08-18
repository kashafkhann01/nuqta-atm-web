require("dotenv").config();
const bcrypt = require("bcryptjs");
const { sequelize, Customer, Account, Card } = require("./models");

async function seed() {
  await sequelize.sync({ force: true }); // wipes and recreates tables for a clean demo

  const customer = await Customer.create({
    customerCode: "CUST001",
    name: "Kashaf Khan",
    contact: "kashaf@example.com",
  });

  const savings = await Account.create({
    accountNumber: "10002345",
    type: "savings",
    holderName: "Kashaf Khan",
    balance: 75000,
    customerId: customer.id,
  });

  const current = await Account.create({
    accountNumber: "10002999",
    type: "current",
    holderName: "Kashaf Khan",
    balance: 20000,
    customerId: customer.id,
  });

  const pinHash = await bcrypt.hash("1234", 10);

  await Card.create({
    cardNumber: "CARD-0001",
    pinHash,
    customerId: customer.id,
    accountId: savings.id,
  });

  await Card.create({
    cardNumber: "CARD-0002",
    pinHash,
    customerId: customer.id,
    accountId: current.id,
  });

  console.log("Seed complete!");
  console.log("Login with Card: CARD-0001   PIN: 1234");
  console.log("(Savings a/c 10002345 - Rs. 75,000, Current a/c 10002999 - Rs. 20,000)");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
