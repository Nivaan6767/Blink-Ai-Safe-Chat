# SafeChat - Age-Restricted AI Messenger

SafeChat is a simple, secure web application designed for families. It provides a protected environment for children to interact with AI while giving parents full oversight.

## Features

- **Dual-Login System**: Dedicated interfaces for Parent and Child accounts.
- **AI-Powered Chat**: Uses Google Gemini API to provide friendly, age-appropriate responses.
- **Content Filtering**: 
    - **Local Blocklist**: Automatically detects and blocks rude or harmful words before they reach the AI.
    - **AI Guardrails**: Uses system instructions and Gemini safety settings to ensure safe interactions.
- **Parental Oversight**: 
    - Full chat history viewing.
    - Flagged message detection and categorization.
    - Real-time notifications for unsafe interaction attempts.
- **Private & Local**: No external database; credentials and history are stored securely in your browser's local storage.

## Demo Credentials

- **Parent Account**:
    - **Username**: `parent`
    - **Password**: `parent123`
- **Child Account**:
    - **Username**: `child`
    - **Password**: `child123`

## Getting Started

1. Open `index.html` in any modern web browser.
2. Log in as a Parent or Child using the credentials above.
3. If logged in as a Child, you will be prompted to enter your **Gemini API Key**.
    - Get a free key at [Google AI Studio](https://aistudio.google.com/app/apikey).
4. Start chatting!

## Technical Notes

- Built with Vanilla HTML5, CSS3 (Glassmorphism), and Javascript.
- Utilizes `localStorage` for persistence.
- Implements the Gemini 2.5 Flash Lite model for fast, efficient AI responses.
