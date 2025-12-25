const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// protected route
router.get("/dashboard", authMiddleware, (req, res) => {
  res.json({
    message: "Welcome to protected dashboard",
    user: req.user,
  });
});

module.exports = router;
