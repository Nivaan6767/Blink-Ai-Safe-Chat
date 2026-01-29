/**
 * SafeChat Application Logic
 */

document.addEventListener('DOMContentLoaded', () => {
    // --- State Management ---
    let currentUser = null;
    let chatHistory = JSON.parse(localStorage.getItem(CONFIG.storageKeys.chatHistory)) || [];
    let apiKey = localStorage.getItem(CONFIG.storageKeys.apiKey) || '';
    let notifications = JSON.parse(localStorage.getItem(CONFIG.storageKeys.notifications)) || [];

    // --- DOM Elements ---
    const screens = {
        login: document.getElementById('login-screen'),
        child: document.getElementById('child-screen'),
        parent: document.getElementById('parent-screen')
    };

    const loginForm = document.getElementById('login-form');
    const loginError = document.getElementById('login-error');

    // Child Chat Elements
    const chatForm = document.getElementById('chat-form');
    const chatInput = document.getElementById('chat-input');
    const chatMessages = document.getElementById('chat-messages');
    const sendBtn = document.getElementById('send-btn');
    const charCount = document.getElementById('char-count');
    const childLogoutBtn = document.getElementById('child-logout');

    // Parent Dashboard Elements
    const parentLogoutBtn = document.getElementById('parent-logout');
    const historyContainer = document.getElementById('history-container');
    const totalMessagesEl = document.getElementById('total-messages');
    const safeMessagesEl = document.getElementById('safe-messages');
    const blockedMessagesEl = document.getElementById('blocked-messages');
    const notificationBanner = document.getElementById('notification-banner');
    const dismissNotificationBtn = document.getElementById('dismiss-notification');
    const filterAllBtn = document.getElementById('filter-all');
    const filterFlaggedBtn = document.getElementById('filter-flagged');
    const clearHistoryBtn = document.getElementById('clear-history');

    // API Modal Elements
    const apiModal = document.getElementById('api-modal');
    const apiKeyInput = document.getElementById('api-key-input');
    const saveApiKeyBtn = document.getElementById('save-api-key');
    const cancelApiKeyBtn = document.getElementById('cancel-api-key');

    const loadingOverlay = document.getElementById('loading-overlay');

    // --- Initialization ---
    init();

    function init() {
        // Check if user is already logged in
        const savedUser = localStorage.getItem(CONFIG.storageKeys.currentUser);
        if (savedUser) {
            currentUser = JSON.parse(savedUser);
            showScreen(currentUser.role);
        }

        // Setup Event Listeners
        setupEventListeners();

        // Show API modal if no key is set and user is the child
        if (!apiKey && currentUser && currentUser.role === 'child') {
            apiModal.classList.remove('hidden');
        }
    }

    function setupEventListeners() {
        // Login Logic
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const username = loginForm.username.value.trim().toLowerCase();
            const password = loginForm.password.value;

            // Simple plain-text check as per requirement
            const user = Object.values(CONFIG.credentials).find(
                u => u.username === username && u.password === password
            );

            if (user) {
                loginError.classList.add('hidden');
                loginUser(user);
            } else {
                loginError.textContent = 'Invalid username or password.';
                loginError.classList.remove('hidden');
            }
        });

        // Logout Logic
        const logout = () => {
            localStorage.removeItem(CONFIG.storageKeys.currentUser);
            currentUser = null;
            showScreen('login');
        };
        childLogoutBtn.addEventListener('click', logout);
        parentLogoutBtn.addEventListener('click', logout);

        // Child Chat Logic
        chatInput.addEventListener('input', () => {
            const length = chatInput.value.length;
            charCount.textContent = length;
            sendBtn.disabled = length === 0;

            // Auto-resize textarea
            chatInput.style.height = 'auto';
            chatInput.style.height = (chatInput.scrollHeight) + 'px';
        });

        chatForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const message = chatInput.value.trim();
            if (message) {
                handleSendMessage(message);
                chatInput.value = '';
                chatInput.style.height = 'auto';
                charCount.textContent = '0';
                sendBtn.disabled = true;
            }
        });

        // Parent Dashboard Logic
        filterAllBtn.addEventListener('click', () => {
            filterAllBtn.classList.add('active');
            filterFlaggedBtn.classList.remove('active');
            renderHistory('all');
        });

        filterFlaggedBtn.addEventListener('click', () => {
            filterFlaggedBtn.classList.add('active');
            filterAllBtn.classList.remove('active');
            renderHistory('flagged');
        });

        clearHistoryBtn.addEventListener('click', () => {
            if (confirm('Are you sure you want to clear all chat history?')) {
                chatHistory = [];
                notifications = [];
                saveChatHistory();
                saveNotifications();
                updateDashboardStats();
                renderHistory('all');
            }
        });

        dismissNotificationBtn.addEventListener('click', () => {
            notificationBanner.classList.add('hidden');
            notifications = [];
            saveNotifications();
        });

        // API Key Management
        saveApiKeyBtn.addEventListener('click', () => {
            const key = apiKeyInput.value.trim();
            if (key) {
                apiKey = key;
                localStorage.setItem(CONFIG.storageKeys.apiKey, key);
                apiModal.classList.add('hidden');
                apiKeyInput.value = '';
            }
        });

        cancelApiKeyBtn.addEventListener('click', () => {
            apiModal.classList.add('hidden');
        });
    }

    // --- Screen Management ---
    function showScreen(screenId) {
        Object.values(screens).forEach(s => s.classList.remove('active'));
        screens[screenId].classList.add('active');

        if (screenId === 'child') {
            document.getElementById('child-username').textContent = currentUser.username;
            renderChat();
            if (!apiKey) apiModal.classList.remove('hidden');
        } else if (screenId === 'parent') {
            document.getElementById('parent-username').textContent = currentUser.username;
            updateDashboardStats();
            renderHistory('all');
            checkNotifications();
        }
    }

    function loginUser(user) {
        currentUser = user;
        localStorage.setItem(CONFIG.storageKeys.currentUser, JSON.stringify(user));
        showScreen(user.role);
    }

    // --- Chat Functions ---
    async function handleSendMessage(text) {
        // Add user message to history (not flagged yet, AI will determine)
        const userMsg = {
            id: Date.now(),
            sender: 'user',
            text: text,
            timestamp: new Date().toISOString(),
            flagged: false
        };

        chatHistory.push(userMsg);
        saveChatHistory();
        renderChat();

        // Call Gemini API
        if (!apiKey) {
            addAIMessage("Oops! I need my 'thinking key' (API Key) to work. Please ask a parent to set it up for us! 🔑", false);
            apiModal.classList.remove('hidden');
            return;
        }

        showTypingIndicator();

        try {
            const response = await callGemini(text);
            hideTypingIndicator();

            if (response.error) {
                addAIMessage("I'm having a little trouble thinking right now. Maybe we can try again in a minute? 🤖", false);
            } else if (response.safe === false) {
                // AI determined content is unsafe
                userMsg.flagged = true; // Mark the user's message as flagged retroactively
                saveChatHistory();
                triggerNotification('Your child asked about an inappropriate topic. The AI declined to answer.');
                addAIMessage(response.message, true);
            } else {
                // Safe content
                addAIMessage(response.message, false);
            }
        } catch (error) {
            hideTypingIndicator();
            addAIMessage("Something went wrong. Let's try again! 🌟", false);
        }
    }



    function addAIMessage(text, flagged) {
        const aiMsg = {
            id: Date.now() + 1,
            sender: 'ai',
            text: text,
            timestamp: new Date().toISOString(),
            flagged: flagged
        };
        chatHistory.push(aiMsg);
        saveChatHistory();
        renderChat();
    }

    function renderChat() {
        chatMessages.innerHTML = `
            <div class="welcome-message">
                <div class="welcome-icon">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" fill="url(#starGradient)"/>
                    </svg>
                </div>
                <h3>Welcome to SafeChat!</h3>
                <p>I'm your AI friend. Ask me anything - I'm here to help you learn and have fun!</p>
            </div>
        `;

        chatHistory.forEach(msg => {
            const msgEl = document.createElement('div');
            msgEl.className = `message ${msg.sender === 'user' ? 'user' : 'ai'} ${msg.flagged ? 'blocked' : ''}`;

            const time = new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

            msgEl.innerHTML = `
                <div class="message-avatar">
                    ${msg.sender === 'user' ?
                    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>' :
                    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22C12 22 20 18 20 12V5L12 2L4 5V12C4 18 12 22 12 22Z"/></svg>'
                }
                </div>
                <div class="message-content">
                    ${msg.text}
                </div>
            `;
            chatMessages.appendChild(msgEl);
        });

        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function showTypingIndicator() {
        const indicator = document.createElement('div');
        indicator.id = 'typing-indicator';
        indicator.className = 'message ai';
        indicator.innerHTML = `
            <div class="message-avatar">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22C12 22 20 18 20 12V5L12 2L4 5V12C4 18 12 22 12 22Z"/></svg>
            </div>
            <div class="typing-indicator">
                <span></span><span></span><span></span>
            </div>
        `;
        chatMessages.appendChild(indicator);
        chatMessages.scrollTop = chatMessages.scrollHeight;
    }

    function hideTypingIndicator() {
        const indicator = document.getElementById('typing-indicator');
        if (indicator) indicator.remove();
    }

    // --- Gemini API Integration ---
    async function callGemini(userInput) {
        const url = `${CONFIG.api.baseUrl}${CONFIG.api.model}:generateContent?key=${apiKey}`;

        const payload = {
            contents: [{
                role: 'user',
                parts: [{ text: userInput }]
            }],
            systemInstruction: {
                parts: [{ text: CONFIG.systemInstruction }]
            },
            safetySettings: [
                { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
                { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
                { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' },
                { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_MEDIUM_AND_ABOVE' }
            ]
        };

        try {
            console.log('Sending request to Gemini...');
            const response = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            if (!response.ok) {
                const errorData = await response.json();
                console.error('Gemini API Error:', response.status, errorData);

                if (response.status === 404) {
                    return { error: true, status: 404 };
                }
                return { error: true };
            }

            const data = await response.json();

            // Check if response was blocked by safety filters
            if (data.promptFeedback && data.promptFeedback.blockReason) {
                triggerNotification('An AI response was blocked due to safety concerns.');
                return { safe: false, message: "I'm not sure how to answer that safely. Let's talk about something else! 🌈" };
            }

            if (!data.candidates || data.candidates.length === 0 || !data.candidates[0].content) {
                return { safe: true, message: "I'm a bit confused by that. Can we try a different topic? 😊" };
            }

            const aiResponse = data.candidates[0].content.parts[0].text;

            // Try to parse JSON response
            try {
                const parsed = JSON.parse(aiResponse);
                if (parsed.hasOwnProperty('safe') && parsed.hasOwnProperty('message')) {
                    return parsed;
                }
            } catch (e) {
                // Try stripping markdown code blocks and parse again
                try {
                    const stripped = aiResponse.replace(/```(?:json)?\s*\n?([\s\S]*?)\n?```/g, '$1').trim();
                    const parsed = JSON.parse(stripped);
                    if (parsed.hasOwnProperty('safe') && parsed.hasOwnProperty('message')) {
                        return parsed;
                    }
                } catch (e2) {
                    console.warn('AI did not return JSON format, treating as safe:', aiResponse);
                }
            }

            // Fallback: return as safe message if not in expected format
            return { safe: true, message: aiResponse };


        } catch (error) {
            console.error('Fetch Error:', error);
            return { error: true };
        }
    }

    // --- Parent Dashboard Functions ---
    function updateDashboardStats() {
        const total = chatHistory.length;
        const flagged = chatHistory.filter(m => m.flagged).length;
        const safe = total - flagged;

        totalMessagesEl.textContent = total;
        safeMessagesEl.textContent = safe;
        blockedMessagesEl.textContent = flagged;
    }

    function renderHistory(filter = 'all') {
        historyContainer.innerHTML = '';
        const filteredHistory = filter === 'flagged' ?
            chatHistory.filter(m => m.flagged) :
            chatHistory;

        if (filteredHistory.length === 0) {
            historyContainer.innerHTML = `
                <div class="empty-state">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                    <p>${filter === 'all' ? 'No chat history yet' : 'No flagged messages detected'}</p>
                </div>
            `;
            return;
        }

        // Show latest first
        [...filteredHistory].reverse().forEach(msg => {
            const item = document.createElement('div');
            item.className = `history-item ${msg.sender === 'user' ? 'user-message' : 'ai-message'} ${msg.flagged ? 'flagged' : ''}`;

            const time = new Date(msg.timestamp).toLocaleString();

            item.innerHTML = `
                <div class="history-avatar">
                    ${msg.sender === 'user' ?
                    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>' :
                    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22C12 22 20 18 20 12V5L12 2L4 5V12C4 18 12 22 12 22Z"/></svg>'
                }
                </div>
                <div class="history-content">
                    <div class="history-meta">
                        <span class="history-sender">${msg.sender === 'user' ? 'Child' : 'SafeChat AI'}</span>
                        <span class="history-time">${time}</span>
                        ${msg.flagged ? '<span class="history-badge">Flagged</span>' : ''}
                    </div>
                    <div class="history-text">${msg.text}</div>
                </div>
            `;
            historyContainer.appendChild(item);
        });
    }

    function triggerNotification(text) {
        notifications.push({ id: Date.now(), text, read: false });
        saveNotifications();

        // If parent is online, show banner immediately
        if (currentUser && currentUser.role === 'parent') {
            document.getElementById('notification-text').textContent = text;
            notificationBanner.classList.remove('hidden');
        }
    }

    function checkNotifications() {
        if (notifications.length > 0) {
            const latest = notifications[notifications.length - 1];
            document.getElementById('notification-text').textContent = latest.text;
            notificationBanner.classList.remove('hidden');
        } else {
            notificationBanner.classList.add('hidden');
        }
    }

    // --- Storage Helpers ---
    function saveChatHistory() {
        localStorage.setItem(CONFIG.storageKeys.chatHistory, JSON.stringify(chatHistory));
        if (currentUser && currentUser.role === 'parent') updateDashboardStats();
    }

    function saveNotifications() {
        localStorage.setItem(CONFIG.storageKeys.notifications, JSON.stringify(notifications));
    }
});
