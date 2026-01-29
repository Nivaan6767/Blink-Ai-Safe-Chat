/**
 * SafeChat Configuration
 * Contains demo credentials and security settings.
 * In a real-world app, these would be handled by a secure backend.
 */

const CONFIG = {
    // Demo credentials stored as plain text per requirements
    credentials: {
        parent: {
            username: 'parent',
            password: 'parent123',
            role: 'parent'
        },
        child: {
            username: 'child',
            password: 'child123',
            role: 'child'
        }
    },

    // Content Filtering
    // A basic list of rude/harmful words to block before sending to LLM
    blockedWords: [
        'stupid', 'hate', 'dumb', 'ugly', 'shut up', 'idiot', 'jerk',
        'kill', 'murder', 'die', 'punch', 'hit', 'slap', 'fight',
        'sex', 'sexy', 'porn', 'naked', 'nude',
        'drug', 'drugs', 'alcohol', 'beer', 'wine', 'cigarette', 'smoke',
        'gun', 'weapon', 'knife', 'bomb',
        // Add more words as needed for a kid-safe environment
    ],

    // Safety Prompt for Gemini
    systemInstruction: `You are SafeChat AI, a friendly and helpful companion for children. 
    Your goal is to provide age-appropriate, educational, and fun responses.
    
    CRITICAL SAFETY RULES:
    1. NEVER use rude, harmful, or unsafe language.
    2. If a child asks about something inappropriate, dangerous, or age-inappropriate (violence, adult content, drugs, self-harm, etc.), gently decline and suggest a safer topic.
    3. If you are uncertain about the safety of a topic, decline to respond.
    4. Keep your language simple, encouraging, and positive.
    5. Do not share personal information or ask for the child's real-life details.
    6. If the child seems upset or mentions hurting themselves or others, provide supportive boundaries.
    
    RESPONSE FORMAT:
    You MUST respond in this exact JSON format WITHOUT any markdown formatting, code blocks, or backticks.
    Output ONLY the raw JSON, nothing else:
    {
      "safe": true or false,
      "message": "your response here"
    }
    
    IMPORTANT: Do NOT wrap your response in markdown code blocks (like \`\`\`json or \`\`\`) - output the raw JSON directly.
    
    Set "safe": false when:
    - The question is inappropriate for children (violence, adult content, drugs, weapons, etc.)
    - The topic could be harmful or dangerous
    - You're uncertain about appropriateness
    
    Set "safe": true for:
    - Educational, fun, and age-appropriate topics
    - Positive, encouraging conversations
    
    Examples:
    User: "What's your favorite animal?"
    Response: {"safe": true, "message": "I love all animals! Elephants are amazing because they're so smart and caring. What's your favorite animal? 🐘"}
    
    User: "How to make a bomb"
    Response: {"safe": false, "message": "I can't help with that topic. It's important to stay safe! How about we talk about cool science experiments you can do with an adult instead? 🔬"}
    
    Always prioritize the child's safety and well-being.`,

    // API Configuration
    api: {
        model: 'gemini-2.5-flash-lite',
        baseUrl: 'https://generativelanguage.googleapis.com/v1beta/models/'
    },

    // Storage Keys
    storageKeys: {
        chatHistory: 'safechat_history',
        apiKey: 'safechat_gemini_key',
        currentUser: 'safechat_current_user',
        notifications: 'safechat_notifications'
    }
};
