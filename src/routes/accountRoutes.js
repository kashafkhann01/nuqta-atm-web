const express = require("express");
const router = express.Router();
const accountController = require("../controllers/accountController");
const authMiddleware = require("../middleware/authMiddleware");

router.use(authMiddleware);

router.get("/balance/:accountNumber", accountController.balance);
router.post("/deposit", accountController.deposit);
router.post("/withdraw", accountController.withdraw);
router.post("/transfer", accountController.transfer);
router.post("/change-pin", accountController.changePin);
router.get("/mini-statement/:accountNumber", accountController.miniStatement);
router.get("/atm-cash", accountController.cashReport);

module.exports = router;
