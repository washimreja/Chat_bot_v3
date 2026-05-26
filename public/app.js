// Global marked and prism initialization
if (typeof marked !== 'undefined') {
  // Customize marked renderer to wrap code blocks in premium custom layouts with copy buttons
  const renderer = new marked.Renderer();
  
  // Custom code renderer
  renderer.code = function(code, lang) {
    const language = lang || 'javascript';
    const escapedCode = code
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
      
    return `
      <div class="code-block-container">
        <div class="code-block-header">
          <span class="lang-label">${language}</span>
          <button class="copy-code-btn" onclick="copyCodeToClipboard(this)">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
            Copy code
          </button>
        </div>
        <pre><code class="language-${language}">${escapedCode}</code></pre>
      </div>
    `;
  };
  
  marked.use({ renderer });
}

// Global copy button handler
window.copyCodeToClipboard = function(button) {
  const container = button.closest('.code-block-container');
  const codeText = container.querySelector('code').textContent;
  
  navigator.clipboard.writeText(codeText).then(() => {
    button.innerHTML = `
      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
      Copied!
    `;
    button.style.color = '#10b981';
    
    setTimeout(() => {
      button.innerHTML = `
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
        Copy code
      `;
      button.style.color = '';
    }, 2000);
  }).catch(err => {
    console.error('Failed to copy code: ', err);
  });
};

// Application State
const state = {
  chats: JSON.parse(localStorage.getItem('chats')) || [],
  activeChatId: localStorage.getItem('activeChatId') || null,
  settings: JSON.parse(localStorage.getItem('settings')) || {
    provider: 'gemini',
    model: 'gemini-1.5-flash',
    apiKey: ''
  },
  abortController: null,
  isGenerating: false
};

// Model Lists by Provider
const modelsByProvider = {
  gemini: [
    { name: 'Gemini 1.5 Flash (Fast)', value: 'gemini-1.5-flash' },
    { name: 'Gemini 1.5 Pro (Advanced)', value: 'gemini-1.5-pro' },
    { name: 'Gemini 2.5 Flash', value: 'gemini-2.5-flash' }
  ],
  openai: [
    { name: 'GPT-4o Mini (Light)', value: 'gpt-4o-mini' },
    { name: 'GPT-4o (Smart)', value: 'gpt-4o' },
    { name: 'GPT-3.5 Turbo', value: 'gpt-3.5-turbo' }
  ]
};

// DOM Query Selectors
const DOM = {
  sidebar: document.getElementById('sidebar'),
  closeSidebarBtn: document.getElementById('close-sidebar-btn'),
  toggleSidebarBtn: document.getElementById('toggle-sidebar-btn'),
  sidebarOverlay: document.getElementById('sidebar-overlay'),
  chatList: document.getElementById('chat-list'),
  newChatBtn: document.getElementById('new-chat-btn'),
  clearChatsBtn: document.getElementById('clear-chats-btn'),
  settingsBtn: document.getElementById('settings-btn'),
  settingsModal: document.getElementById('settings-modal'),
  closeSettingsBtn: document.getElementById('close-settings-modal'),
  cancelSettingsBtn: document.getElementById('cancel-settings-btn'),
  settingsForm: document.getElementById('settings-form'),
  providerSelect: document.getElementById('provider-select'),
  modelSelect: document.getElementById('model-select'),
  apiKeyInput: document.getElementById('api-key-input'),
  chatScreen: document.getElementById('chat-screen'),
  welcomeContainer: document.getElementById('welcome-container'),
  messagesContainer: document.getElementById('messages-container'),
  chatForm: document.getElementById('chat-form'),
  userInput: document.getElementById('user-input'),
  sendBtn: document.getElementById('send-btn'),
  stopBtn: document.getElementById('stop-btn'),
  activeModelDisplay: document.getElementById('active-model-display')
};

// Helper: Auto-grow Textarea
DOM.userInput.addEventListener('input', function() {
  this.style.height = 'auto';
  this.style.height = (this.scrollHeight - 4) + 'px';
});

// Helper: Submit on Enter key press without shift
DOM.userInput.addEventListener('keydown', function(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    DOM.chatForm.dispatchEvent(new Event('submit'));
  }
});

// App Initialization
function init() {
  registerEventListeners();
  populateModelSelect(state.settings.provider);
  
  // Set saved settings values in fields
  DOM.providerSelect.value = state.settings.provider;
  DOM.modelSelect.value = state.settings.model;
  DOM.apiKeyInput.value = state.settings.apiKey;
  
  updateHeaderDisplay();
  renderChatList();
  
  // Load active chat or create a new one if empty
  if (state.activeChatId) {
    loadChat(state.activeChatId);
  } else {
    showWelcomeScreen();
  }
}

// Event Listeners
function registerEventListeners() {
  // Sidebar Toggles
  DOM.toggleSidebarBtn.addEventListener('click', toggleSidebar);
  DOM.closeSidebarBtn.addEventListener('click', toggleSidebar);
  DOM.sidebarOverlay.addEventListener('click', toggleSidebar);
  
  // New Chat
  DOM.newChatBtn.addEventListener('click', () => {
    createNewChat();
    if (window.innerWidth <= 768) {
      toggleSidebar();
    }
  });
  
  // Settings Modal Open/Close
  DOM.settingsBtn.addEventListener('click', () => openModal(DOM.settingsModal));
  DOM.closeSettingsBtn.addEventListener('click', () => closeModal(DOM.settingsModal));
  DOM.cancelSettingsBtn.addEventListener('click', () => closeModal(DOM.settingsModal));
  DOM.settingsModal.addEventListener('click', (e) => {
    if (e.target === DOM.settingsModal) closeModal(DOM.settingsModal);
  });
  
  // Provider Select Change
  DOM.providerSelect.addEventListener('change', (e) => {
    populateModelSelect(e.target.value);
  });
  
  // Save Settings Form
  DOM.settingsForm.addEventListener('submit', handleSettingsSubmit);
  
  // Chat form submit
  DOM.chatForm.addEventListener('submit', handleChatSubmit);
  
  // Stop Generating
  DOM.stopBtn.addEventListener('click', stopGenerating);
  
  // Clear Chats
  DOM.clearChatsBtn.addEventListener('click', handleClearAllChats);
}

// Sidebar logic
function toggleSidebar() {
  DOM.sidebar.classList.toggle('active');
  DOM.sidebarOverlay.classList.toggle('active');
}

// Modal functions
function openModal(modal) {
  modal.classList.add('active');
}

function closeModal(modal) {
  modal.classList.remove('active');
}

// Populate model select based on provider
function populateModelSelect(provider) {
  DOM.modelSelect.innerHTML = '';
  const models = modelsByProvider[provider] || [];
  models.forEach(model => {
    const opt = document.createElement('option');
    opt.value = model.value;
    opt.textContent = model.name;
    DOM.modelSelect.appendChild(opt);
  });
}

// Handle Settings Submit
function handleSettingsSubmit(e) {
  e.preventDefault();
  
  state.settings.provider = DOM.providerSelect.value;
  state.settings.model = DOM.modelSelect.value;
  state.settings.apiKey = DOM.apiKeyInput.value.trim();
  
  localStorage.setItem('settings', JSON.stringify(state.settings));
  closeModal(DOM.settingsModal);
  
  updateHeaderDisplay();
  alert('Settings saved successfully!');
}

// Updates active model label in header
function updateHeaderDisplay() {
  const providerLabel = state.settings.provider === 'gemini' ? 'Gemini' : 'OpenAI';
  const modelObj = modelsByProvider[state.settings.provider].find(m => m.value === state.settings.model);
  const modelName = modelObj ? modelObj.name.split(' (')[0] : state.settings.model;
  const isDemo = !state.settings.apiKey;
  
  DOM.activeModelDisplay.textContent = `${providerLabel} - ${modelName} ${isDemo ? '(Demo Mode)' : ''}`;
}

// Create new chat session
function createNewChat() {
  const newChatId = 'chat_' + Date.now();
  const newChat = {
    id: newChatId,
    title: 'New conversation',
    messages: []
  };
  
  state.chats.unshift(newChat);
  state.activeChatId = newChatId;
  saveChatsToLocalStorage();
  
  renderChatList();
  loadChat(newChatId);
}

// Load selected chat session
function loadChat(chatId) {
  state.activeChatId = chatId;
  localStorage.setItem('activeChatId', chatId);
  
  const activeChat = state.chats.find(c => c.id === chatId);
  if (!activeChat) {
    showWelcomeScreen();
    return;
  }
  
  // Highlight active chat item in sidebar
  document.querySelectorAll('.chat-item').forEach(item => {
    item.classList.toggle('active', item.dataset.id === chatId);
  });
  
  if (activeChat.messages.length === 0) {
    showWelcomeScreen();
  } else {
    showChatScreen();
    renderMessages(activeChat.messages);
  }
}

// Show/Hide screen panels
function showWelcomeScreen() {
  DOM.welcomeContainer.style.display = 'flex';
  DOM.messagesContainer.style.display = 'none';
  DOM.messagesContainer.innerHTML = '';
}

function showChatScreen() {
  DOM.welcomeContainer.style.display = 'none';
  DOM.messagesContainer.style.display = 'flex';
}

// Render conversations sidebar
function renderChatList() {
  DOM.chatList.innerHTML = '';
  
  if (state.chats.length === 0) {
    DOM.chatList.innerHTML = '<div style="padding: 10px; font-size: 0.8rem; color: var(--text-muted); text-align: center;">No recent chats</div>';
    return;
  }
  
  state.chats.forEach(chat => {
    const chatItem = document.createElement('div');
    chatItem.className = `chat-item ${chat.id === state.activeChatId ? 'active' : ''}`;
    chatItem.dataset.id = chat.id;
    
    chatItem.innerHTML = `
      <div class="chat-title-wrapper">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
        <span class="chat-title">${escapeHTML(chat.title)}</span>
      </div>
      <button class="chat-delete-btn" aria-label="Delete chat">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
      </button>
    `;
    
    // Switch chat event
    chatItem.addEventListener('click', (e) => {
      if (e.target.closest('.chat-delete-btn')) {
        e.stopPropagation();
        deleteChat(chat.id);
      } else {
        loadChat(chat.id);
      }
    });
    
    DOM.chatList.appendChild(chatItem);
  });
}

// Delete Chat session
function deleteChat(chatId) {
  state.chats = state.chats.filter(c => c.id !== chatId);
  
  if (state.activeChatId === chatId) {
    state.activeChatId = state.chats.length > 0 ? state.chats[0].id : null;
  }
  
  saveChatsToLocalStorage();
  renderChatList();
  
  if (state.activeChatId) {
    loadChat(state.activeChatId);
  } else {
    showWelcomeScreen();
  }
}

// Clear all chats
function handleClearAllChats() {
  if (confirm('Are you sure you want to delete all chats? This cannot be undone.')) {
    state.chats = [];
    state.activeChatId = null;
    saveChatsToLocalStorage();
    renderChatList();
    showWelcomeScreen();
  }
}

// Render message history in chat screen
function renderMessages(messages) {
  DOM.messagesContainer.innerHTML = '';
  
  messages.forEach(msg => {
    const msgRow = createMessageRow(msg.role, msg.content);
    DOM.messagesContainer.appendChild(msgRow);
  });
  
  // Highlight code block scripts
  if (typeof Prism !== 'undefined') {
    Prism.highlightAll();
  }
  
  scrollToBottom();
}

// Helper to construct a message HTML row
function createMessageRow(role, content) {
  const row = document.createElement('div');
  row.className = `message-row ${role}`;
  
  const avatar = document.createElement('div');
  avatar.className = 'message-avatar';
  avatar.textContent = role === 'user' ? 'U' : 'AI';
  
  const contentWrapper = document.createElement('div');
  contentWrapper.className = 'message-content';
  
  const bubble = document.createElement('div');
  bubble.className = 'message-bubble';
  
  // Set parsed Markdown HTML or loading spinner
  if (content === null) {
    bubble.innerHTML = `
      <div class="typing-indicator">
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
        <div class="typing-dot"></div>
      </div>
    `;
  } else {
    // If it's Markdown, render via marked.js, otherwise simple text
    if (typeof marked !== 'undefined') {
      bubble.innerHTML = marked.parse(content);
    } else {
      bubble.textContent = content;
    }
  }
  
  contentWrapper.appendChild(bubble);
  row.appendChild(avatar);
  row.appendChild(contentWrapper);
  
  return row;
}

// Handle Chat Submission
async function handleChatSubmit(e) {
  e.preventDefault();
  
  const text = DOM.userInput.value.trim();
  if (!text || state.isGenerating) return;
  
  // Reset input field height
  DOM.userInput.value = '';
  DOM.userInput.style.height = 'auto';
  
  // Initialize active chat if none exists
  if (!state.activeChatId) {
    createNewChat();
  }
  
  const activeChat = state.chats.find(c => c.id === state.activeChatId);
  if (!activeChat) return;
  
  showChatScreen();
  
  // Update chat title on the first message
  if (activeChat.messages.length === 0) {
    activeChat.title = text.length > 30 ? text.substring(0, 30) + '...' : text;
    renderChatList();
  }
  
  // Append user message
  activeChat.messages.push({ role: 'user', content: text });
  saveChatsToLocalStorage();
  
  const userMsgRow = createMessageRow('user', text);
  DOM.messagesContainer.appendChild(userMsgRow);
  scrollToBottom();
  
  // Append placeholder AI message
  const aiMsgRow = createMessageRow('assistant', null);
  DOM.messagesContainer.appendChild(aiMsgRow);
  scrollToBottom();
  
  // Enable generator UI states
  state.isGenerating = true;
  DOM.sendBtn.style.display = 'none';
  DOM.stopBtn.style.display = 'flex';
  
  // Setup AbortController
  state.abortController = new AbortController();
  
  try {
    const response = await fetch('/api/stream', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messages: activeChat.messages,
        provider: state.settings.provider,
        model: state.settings.model,
        apiKey: state.settings.apiKey
      }),
      signal: state.abortController.signal
    });
    
    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.error || `HTTP error! Status: ${response.status}`);
    }
    
    // Prepare variables for receiving the text stream
    let accumulatedText = '';
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    
    const aiBubble = aiMsgRow.querySelector('.message-bubble');
    
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      
      const chunk = decoder.decode(value);
      const lines = chunk.split('\n');
      
      for (const line of lines) {
        if (!line.trim() || !line.startsWith('data: ')) continue;
        
        const dataStr = line.replace('data: ', '').trim();
        if (dataStr === '[DONE]') continue;
        
        try {
          const parsed = JSON.parse(dataStr);
          if (parsed.error) {
            throw new Error(parsed.error);
          }
          if (parsed.text) {
            accumulatedText += parsed.text;
            // Render markdown on the fly
            if (typeof marked !== 'undefined') {
              aiBubble.innerHTML = marked.parse(accumulatedText);
            } else {
              aiBubble.textContent = accumulatedText;
            }
            
            // Re-highlight code snippets
            if (typeof Prism !== 'undefined') {
              Prism.highlightAll();
            }
            scrollToBottom();
          }
        } catch (err) {
          console.warn('Could not parse SSE message:', dataStr, err);
          // If a direct parsing error occurs from backend, display it
          if (line.includes('error')) {
            throw new Error(err.message || 'Error occurred in AI response stream.');
          }
        }
      }
    }
    
    // Save AI response to memory
    activeChat.messages.push({ role: 'assistant', content: accumulatedText });
    saveChatsToLocalStorage();
    
  } catch (error) {
    console.error('Fetch streaming failed:', error);
    
    const aiBubble = aiMsgRow.querySelector('.message-bubble');
    if (error.name === 'AbortError') {
      aiBubble.innerHTML += `<p class="helper-text" style="color: var(--text-muted); font-style: italic; margin-top: 8px;">[Generation Stopped by User]</p>`;
      // Save partial text if any
      const partialText = aiBubble.innerText.replace('[Generation Stopped by User]', '').trim();
      activeChat.messages.push({ role: 'assistant', content: partialText || '[Response Interrupted]' });
    } else {
      aiBubble.innerHTML = `
        <div style="color: #ef4444; padding: 10px; border: 1px solid rgba(239,68,68,0.2); border-radius: 8px; background-color: rgba(239,68,68,0.05); font-size: 0.9rem;">
          <strong>Error generating response:</strong> ${error.message}
          ${error.message.includes('API key') || error.message.includes('401') ? 
            `<br><br><span style="color: var(--text-secondary); font-size:0.8rem;">👉 Please check your API key in Settings (⚙️) or confirm your server settings.</span>` : ''}
        </div>
      `;
      activeChat.messages.push({ role: 'assistant', content: `[Error: ${error.message}]` });
    }
    saveChatsToLocalStorage();
  } finally {
    state.isGenerating = false;
    state.abortController = null;
    DOM.sendBtn.style.display = 'flex';
    DOM.stopBtn.style.display = 'none';
  }
}

// Stop response generation
function stopGenerating() {
  if (state.abortController) {
    state.abortController.abort();
  }
}

// Suggestion click behavior
window.useSuggestion = function(text) {
  DOM.userInput.value = text;
  // Trigger auto grow height
  DOM.userInput.dispatchEvent(new Event('input'));
  // Focus input
  DOM.userInput.focus();
};

// Scroll active chat screen to bottom
function scrollToBottom() {
  DOM.chatScreen.scrollTop = DOM.chatScreen.scrollHeight;
}

// Save all chats state to LocalStorage
function saveChatsToLocalStorage() {
  localStorage.setItem('chats', JSON.stringify(state.chats));
}

// Utility: HTML string escape
function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, 
    tag => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[tag] || tag)
  );
}

// Initialize Application when DOM ready
document.addEventListener('DOMContentLoaded', init);
