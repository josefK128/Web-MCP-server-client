// client.js
import OpenAI from "openai"
import dotenv from "dotenv"


dotenv.config()

const OPENAI_API_KEY = process.env.OPENAI_API_KEY
console.log(`client: OPENAI_API_KEY = ${OPENAI_API_KEY}`);
if (!OPENAI_API_KEY) {
  throw new Error("OPENAI_API_KEY is not set")
}


async function listModels() {
  const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  const models = await openai.models.list();
  console.log("Available models:");
  models.data.forEach(model => console.log(model.id));
}

listModels().catch(console.error);

