const OpenAI = require("openai");
require("dotenv").config();

const DEFAULT_MODELS = [
  process.env.GROQ_MODEL || "openai/gpt-oss-120b",
  "openai/gpt-oss-20b",
];

const getClient = () => {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY is not configured");
  }
  return new OpenAI({
    apiKey: process.env.GROQ_API_KEY,
    baseURL: "https://api.groq.com/openai/v1",
  });
};

const generateAIResponse = async (prompt) => {
  const client = getClient();
  let lastError;

  for (const model of DEFAULT_MODELS) {
    try {
      const completion = await client.chat.completions.create({
        model,
        messages: [
          {
            role: "system",
            content: "You are an AI tutor that explains concepts clearly for students in concise spoken sentences.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.7,
        max_tokens: 800,
      });

      return completion.choices[0].message.content;
    } catch (error) {
      lastError = error;
      console.error(`Groq Error (${model}):`, error?.status, error?.message);
      if (error?.status !== 404 && error?.code !== "model_not_found") {
        break;
      }
    }
  }

  throw new Error(lastError?.message || "AI generation failed");
};

module.exports = { generateAIResponse };
