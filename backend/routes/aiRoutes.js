const express = require("express");
const router = express.Router();
const { processAI } = require("../controllers/aiController");
const { protect } = require("../middleware/auth");

router.post("/process", protect, processAI);

module.exports = router;