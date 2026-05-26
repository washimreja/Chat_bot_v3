# 🚀 Premium ChatGPT Clone

A beautiful, full-stack, fully-responsive ChatGPT clone built using **Node.js/Express** on the backend and **Vanilla HTML, CSS, and JavaScript** on the frontend. It features real-time word-by-word streaming responses and supports both **Google Gemini** (default, free) and **OpenAI** APIs.

![ChatGPT Clone Screenshot](https://raw.githubusercontent.com/washimreja/Chat_bot_v3/main/public/index.html) *Note: Once deployed, your project runs locally or in the cloud.*

---

## ✨ Features

- 💬 **Real-time Streaming**: Words stream in character-by-character just like the real ChatGPT.
- 🎨 **Premium Glassmorphic UI**: High-fidelity dark mode with clean styling, responsive sidebar, auto-growing textareas, and smooth animations.
- 🛠️ **Dual AI Support**: Switch between **Google Gemini** (e.g. Gemini 1.5/2.5 Flash) and **OpenAI** (e.g. GPT-4o Mini, GPT-4o) on the fly.
- ⚙️ **Browser Settings**: Input and store API keys securely in the browser's `localStorage` (server never saves your keys permanently).
- 📜 **Chat History**: Creates, saves, and deletes conversations directly in the sidebar, persisting even if you refresh the browser.
- 💻 **Smart Code Blocks**: Auto syntax highlighting for code blocks (JavaScript, HTML, Python, etc.) with a built-in one-click **"Copy code"** button.
- 💡 **Demo / Mock Mode**: Runs out of the box with helpful instructions even if you don't have an API key yet!
- 📱 **Mobile Responsive**: Smooth drawer navigation menu for mobile screens.

---

## 🛠️ How to Run Locally

If you want to run this chatbot on your own computer:

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed.

### Step 1: Install Dependencies
Open your terminal (Command Prompt, PowerShell, or Git Bash) in this project folder and run:
```bash
npm install
```

### Step 2: Start the Server
Run the following command to start the server:
```bash
npm start
```

For development (which auto-restarts the server when code changes):
```bash
npm run dev
```

### Step 3: Open in Browser
Open your browser and navigate to:
```text
http://localhost:3000
```

---

## 🔑 How to Get a Free API Key

This clone can run using your own API keys. 

### 1. Google Gemini Key (Recommended - Free Tier)
1. Go to [Google AI Studio](https://aistudio.google.com/).
2. Log in with your standard Google Account.
3. Click the **"Create API Key"** button at the top left.
4. Copy the generated key.
5. In your running Chatbot, click **Settings (⚙️)** in the bottom-left corner, set the provider to **Google Gemini**, paste your key, and click **Save**.

### 2. OpenAI Key (Paid)
1. Go to the [OpenAI Developer Platform](https://platform.openai.com/).
2. Create an account and add billing credits.
3. Navigate to **API Keys** and click **"Create new secret key"**.
4. In your Chatbot, open **Settings (⚙️)**, select **OpenAI**, paste your key, select your preferred model, and click **Save**.

---

## ☁️ How to Deploy to Cloud Hosting (Free)

You can host this project online so that anyone can access it via a URL. The easiest way to host this for free is using **Render.com**.

### Step 1: Push to GitHub
Your code is already connected to your GitHub repository:
`https://github.com/washimreja/Chat_bot_v3.git`
(We will push the files there shortly!).

### Step 2: Deploy on Render
1. Create a free account at [Render.com](https://render.com/).
2. Click **New +** in the top right and select **Web Service**.
3. Connect your GitHub account and select your repository: `Chat_bot_v3`.
4. Render will read the `render.yaml` file automatically and configure everything!
5. **(Optional)** If you want to configure default API keys on the server:
   - In Render, go to the **Environment** tab of your service.
   - Add `GEMINI_API_KEY` or `OPENAI_API_KEY` as variables.
6. Click **Deploy Web Service**. Render will build and host your site. Once complete, they will give you a public URL (like `https://chatgpt-clone-bot.onrender.com`) that you can use!
