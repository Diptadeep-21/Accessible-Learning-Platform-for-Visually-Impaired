const { generateAIResponse } = require("../services/aiService");

const VALID_ACTIONS = new Set(["summarize", "simple", "example", "ask"]);

const processAI = async (req, res) => {
  try {
    const { content, action, question } = req.body;

    if (!content || typeof content !== "string" || !action) {
      return res.status(400).json({
        success: false,
        message: "Content and action are required",
      });
    }

    if (!VALID_ACTIONS.has(action)) {
      return res.status(400).json({
        success: false,
        message: "Invalid action. Supported actions: summarize, simple, example, ask",
      });
    }

    let prompt = "";

    if (action === "summarize") {
      prompt = `Summarize this module in short, clear spoken sentences suitable for a screen reader:\n${content}`;
    } else if (action === "simple") {
      prompt = `Explain this in very simple terms for a beginner using clear spoken language:\n${content}`;
    } else if (action === "example") {
      prompt = `Give a concrete real-world example for this concept in clear spoken language:\n${content}`;
    } else if (action === "ask") {
      if (!question || typeof question !== "string" || !question.trim()) {
        return res.status(400).json({
          success: false,
          message: "A question is required for the ask action",
        });
      }
      prompt =
        `Based on the following learning module, answer the student's question concisely in clear spoken sentences (no markdown bullets or special symbols).\n\n` +
        `Module:\n${content}\n\nQuestion:\n${question.trim()}`;
    }

    const aiResponse = await generateAIResponse(prompt);

    res.json({
      success: true,
      data: aiResponse,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "AI processing failed",
    });
  }
};

module.exports = { processAI };
