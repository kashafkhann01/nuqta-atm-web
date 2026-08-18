// database.js
// Uses a cloud Postgres database (e.g. Neon) when DATABASE_URL is set --
// this is required for serverless hosts like Vercel, where the filesystem
// isn't persistent so SQLite can't be used. Falls back to local SQLite
// (zero setup) for running on your own machine / Render.

const { Sequelize } = require("sequelize");
const path = require("path");

const sequelize = process.env.DATABASE_URL
  ? new Sequelize(process.env.DATABASE_URL, {
      dialect: "postgres",
      protocol: "postgres",
      dialectOptions: {
        ssl: { require: true, rejectUnauthorized: false },
      },
      logging: false,
    })
  : new Sequelize({
      dialect: "sqlite",
      storage: path.join(__dirname, "..", "..", "database.sqlite"),
      logging: false,
    });

module.exports = sequelize;
