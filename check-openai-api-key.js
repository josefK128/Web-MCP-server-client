import fetch from 'node-fetch';
import dotenv from 'dotenv';


const apiKey = process.env.OPENAI_API_KEY;

fetch('https://api.openai.com/v1/models', {
  headers: {
    'Authorization': `Bearer ${apiKey}`,
  }
})
  .then(res => res.json())
  .then(data => {
    if (data.error) {
      console.error("API Key invalid or access error:", data.error.message);
    } else {
      console.log("API Key valid. Models:", data);
    }
  });
