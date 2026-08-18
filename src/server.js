require("dotenv").config();
const app = require("./app");
const { sequelize } = require("./models");

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await sequelize.authenticate();
    await sequelize.sync(); // creates tables if they don't exist yet
    console.log("Database connected & synced (SQLite).");

    app.listen(PORT, () => {
      console.log(`ATM server running at http://localhost:${PORT}`);
      console.log("If this is your first time running the project, open a");
      console.log("second terminal in the backend folder and run: npm run seed");
    });
  } catch (err) {
    console.error("Failed to start server:", err);
  }
}

start();
