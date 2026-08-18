require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

const authRoutes = require("./routes/authRoutes");
const accountRoutes = require("./routes/accountRoutes");
const errorHandler = require("./middleware/errorHandler");

const app = express();

app.use(cors());
app.use(express.json());

// Serve the frontend directly from the backend so Kashaf only has to run one server
app.use(express.static(path.join(__dirname, "..", "..", "frontend")));

app.use("/api/auth", authRoutes);
app.use("/api/account", accountRoutes);

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

app.use(errorHandler);

module.exports = app;
