const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const { OpenAI } = require('openai');
const path = require('path');

// Load environment variables from .env file
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Serve static files from the "public" directory
app.use(express.static(path.join(__dirname, 'public')));

// Fallback to serve index.html for single page application behavior
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) {
    return next();
  }
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Chat stream API endpoint
app.post('/api/stream', async (req, res) => {
  const { messages, provider, model, apiKey: clientApiKey } = req.body;

  if (!messages || !Array.isArray(messages) || messages.length === 0) {
    return res.status(400).json({ error: 'Messages array is required' });
  }

  // Set up headers for Server-Sent Events (SSE)
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  // Resolve API Key: prioritize client-supplied key, then fallback to environment variables
  let apiKey = clientApiKey;
  const isGemini = provider === 'gemini';
  
  if (!apiKey) {
    apiKey = isGemini ? process.env.GEMINI_API_KEY : process.env.OPENAI_API_KEY;
  }

  // If no API key is available, run in Demo/Mock mode with helpful instructions
  if (!apiKey) {
    return runDemoMode(res, messages);
  }

  let activeStream = null;
  let isAborted = false;

  req.on('close', () => {
    isAborted = true;
    console.log('Client closed the connection. Aborting stream.');
  });

  try {
    if (isGemini) {
      // Setup Google Gemini
      const genAI = new GoogleGenerativeAI(apiKey);
      
      // Parse system messages and format history for Gemini API
      let systemInstruction = '';
      const contents = [];

      for (const msg of messages) {
        if (msg.role === 'system') {
          systemInstruction += (systemInstruction ? '\n' : '') + msg.content;
        } else if (msg.role === 'user') {
          contents.push({ role: 'user', parts: [{ text: msg.content }] });
        } else if (msg.role === 'assistant') {
          contents.push({ role: 'model', parts: [{ text: msg.content }] });
        }
      }

      // Default model if none specified
      const selectedModelName = model || 'gemini-1.5-flash';
      
      const modelOptions = { model: selectedModelName };
      if (systemInstruction) {
        modelOptions.systemInstruction = systemInstruction;
      }

      const modelInstance = genAI.getGenerativeModel(modelOptions);
      
      // Generate streaming content
      const result = await modelInstance.generateContentStream({
        contents: contents
      });

      activeStream = result.stream;

      for await (const chunk of activeStream) {
        if (isAborted) break;
        const text = chunk.text();
        if (text) {
          res.write(`data: ${JSON.stringify({ text })}\n\n`);
        }
      }
    } else {
      // Setup OpenAI
      const openai = new OpenAI({ apiKey });
      const selectedModelName = model || 'gpt-4o-mini';

      const stream = await openai.chat.completions.create({
        model: selectedModelName,
        messages: messages,
        stream: true,
      });

      activeStream = stream;

      for await (const chunk of activeStream) {
        if (isAborted) break;
        const text = chunk.choices[0]?.delta?.content || '';
        if (text) {
          res.write(`data: ${JSON.stringify({ text })}\n\n`);
        }
      }
    }

    // Indicate end of stream
    if (!isAborted) {
      res.write('data: [DONE]\n\n');
    }
  } catch (error) {
    console.error('Error during AI streaming:', error);
    if (!isAborted) {
      res.write(`data: ${JSON.stringify({ error: error.message || 'An error occurred during AI processing.' })}\n\n`);
    }
  } finally {
    res.end();
  }
});

// A nice interactive demo mode that answers users if they haven't configured an API key yet
function runDemoMode(res, messages) {
  const lastMessage = messages[messages.length - 1]?.content?.toLowerCase() || '';
  let reply = '';

  if (lastMessage.includes('hello') || lastMessage.includes('hi')) {
    reply = "👋 **Hello! Welcome to your ChatGPT Clone!**\n\nI am currently running in **Demo Mode** because no API key has been configured. \n\nTo make me a real working AI assistant: \n1. Click the **Settings (⚙️)** button in the bottom left.\n2. Select your provider (**Gemini** or **OpenAI**).\n3. Enter your API key and click **Save**.\n\nAlternatively, you can add `GEMINI_API_KEY` or `OPENAI_API_KEY` to the `.env` file in the project folder! Let me know if you have any questions about how to get a key!";
  } else if (lastMessage.includes('key') || lastMessage.includes('apikey') || lastMessage.includes('settings')) {
    reply = "🔑 **How to get an API Key:**\n\n* **Google Gemini Key (Free)**: Go to [Google AI Studio](https://aistudio.google.com/), log in with a Google account, and click **Create API Key**. It takes less than a minute and has a generous free tier!\n* **OpenAI Key (Paid)**: Go to the [OpenAI Developer Platform](https://platform.openai.com/), sign up, add credits to your billing, and create a key under API Keys.\n\nOnce you have your key, click the **Settings (⚙️)** gear icon in the sidebar to paste it in, or add it to the server's `.env` file.";
  } else {
    reply = `📝 **ChatGPT Clone (Demo Mode)**\n\nYou sent: "${messages[messages.length - 1]?.content}"\n\nSince no API key was found in your browser settings or server environment variables, I'm simulating this response. \n\n💡 *Tip: Go to Settings (⚙️) and enter your API Key to unlock real AI responses using Gemini or OpenAI models. If you need help getting a key, ask me: "How do I get an API key?"*`;
  }

  // Stream the response back dynamically to simulate real typing
  let index = 0;
  const words = reply.split(' ');
  
  const interval = setInterval(() => {
    if (index < words.length) {
      const chunk = (index === 0 ? '' : ' ') + words[index];
      res.write(`data: ${JSON.stringify({ text: chunk })}\n\n`);
      index++;
    } else {
      res.write('data: [DONE]\n\n');
      res.end();
      clearInterval(interval);
    }
  }, 40); // 40ms interval for typing speed simulation
}

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
});
