const express = require('express');
const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:5000";
const cors = require('cors');
const dotenv = require('dotenv');
const Groq = require('groq-sdk');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

app.post('/api/chat', async (req, res) => {
    const { messages } = req.body;

    // 1. Define your AI's personality here
    const systemPrompt = {
        role: "system",
        content: "You are 'Omkar's Personal Jarvis', a brilliant, helpful, and concise AI. You use markdown to format your answers. If you write code, always specify the language."
    };

    try {
        const chatCompletion = await groq.chat.completions.create({
            // 2. We put the systemPrompt at the START of the conversation
            messages: [systemPrompt, ...messages], 
            model: "llama-3.3-70b-versatile",
        });

        const answer = chatCompletion.choices[0]?.message?.content || "";
        res.json({ answer: answer });
    } catch (error) {
        console.error("Groq Error:", error);
        res.status(500).json({ error: "Brain freeze!" });
    }
});
app.get('/', (req, res) => res.send("Groq Backend with Memory is Live!"));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));