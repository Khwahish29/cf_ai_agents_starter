# AI-Powered Chat Agent on Cloudflare

A complete AI-powered application built on Cloudflare's platform, featuring Llama 3.3 LLM integration, real-time chat, persistent state management, and workflow coordination.

## 🚀 Live Deployment

**Try it now:** https://agents-starter.khwahishpatel29.workers.dev

## ✅ Assignment Requirements Coverage

This application fully satisfies all assignment requirements:

### 1. ✅ LLM (Llama 3.3 on Workers AI)
- **Model**: `@cf/meta/llama-3.3-70b-instruct-fp8-fast`
- **Provider**: Cloudflare Workers AI
- **Location**: `agents-starter/src/server.ts` line 102
- **Features**: Conversation context, system prompts, configurable temperature and max tokens

### 2. ✅ Workflow / Coordination (Durable Objects + Workers)
- **Durable Objects**: `Chat` class extends `AIChatAgent` using Durable Objects
- **Workers**: Main worker entry point handling HTTP and WebSocket requests
- **Scheduled Tasks**: Support for task scheduling via `schedule()` method
- **Configuration**: `agents-starter/wrangler.jsonc` lines 20-34

### 3. ✅ User Input via Chat (Realtime)
- **Real-time Communication**: WebSocket-based chat interface
- **Frontend**: React-based UI deployed via Cloudflare Pages
- **Features**: Real-time message streaming, typing indicators, automatic reconnection
- **Implementation**: Uses Cloudflare Agents SDK's real-time capabilities

### 4. ✅ Memory or State
- **Persistent State**: Durable Objects with SQLite storage
- **Conversation History**: Messages stored and retrieved across sessions
- **State Management**: Automatic state persistence via `AIChatAgent`
- **Configuration**: SQLite migrations in `wrangler.jsonc` lines 28-34

## 📋 Quick Start

### Option 1: Use Deployed Application (Recommended)

Simply visit: **https://agents-starter.khwahishpatel29.workers.dev**

No setup required - the application is live and ready to use!

### Option 2: Run Locally

1. **Navigate to the project:**
   ```bash
   cd agents-starter
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Authenticate with Cloudflare:**
   ```bash
   npx wrangler login
   ```

4. **Run locally:**
   ```bash
   npm run dev
   ```

5. **Deploy:**
   ```bash
   npm run deploy
   ```

## 🏗️ Project Structure

```
cf_ai_/
├── agents-starter/              # Main application (deployed)
│   ├── src/
│   │   ├── server.ts           # Chat agent with Llama 3.3 integration
│   │   ├── app.tsx             # React chat UI
│   │   ├── tools.ts            # Tool definitions
│   │   └── utils.ts            # Helper functions
│   ├── wrangler.jsonc          # Cloudflare configuration
│   ├── package.json            # Dependencies
│   └── README.md              # Template README
├── src/                        # Original project structure
│   ├── agent.ts               # Original agent implementation
│   ├── index.ts               # Original worker entry
│   └── types.ts               # Type definitions
├── README.md                  # This file
├── PROMPTS.md                 # AI prompts used during development
└── ASSIGNMENT_CHECKLIST.md    # Detailed requirement verification
```

## 🔧 Key Components Explained

### LLM Integration (`agents-starter/src/server.ts`)

```typescript
// Uses Llama 3.3 70B via Workers AI
const aiResponse = await this.env.AI.run(
  "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
  {
    messages: aiMessages,
    max_tokens: 256,
    temperature: 0.7,
  }
);
```

### Durable Objects (`agents-starter/src/server.ts`)

```typescript
export class Chat extends AIChatAgent<Env> {
  // Automatically uses Durable Objects for state management
  // Conversation history persisted in SQLite
}
```

### Real-time Chat (`agents-starter/src/app.tsx`)

- WebSocket connections handled by Agents SDK
- Real-time message streaming
- Automatic reconnection

### State Management (`agents-starter/wrangler.jsonc`)

```jsonc
"durable_objects": {
  "bindings": [
    {
      "name": "Chat",
      "class_name": "Chat"
    }
  ]
},
"migrations": [
  {
    "tag": "v1",
    "new_sqlite_classes": ["Chat"]
  }
]
```

## 🧪 Testing the Application

### Test Components:

1. **LLM Integration:**
   - Send a message: "Hello, how are you?"
   - Verify AI responds using Llama 3.3

2. **Real-time Chat:**
   - Send multiple messages
   - Verify instant delivery and responses
   - Check typing indicators appear

3. **State/Memory:**
   - Send: "My name is John"
   - Send: "What's my name?"
   - Verify the AI remembers your name

4. **Durable Objects:**
   - Refresh the page
   - Verify conversation history persists
   - Check that state survives page reloads

## 📊 Architecture Diagram

```
User Browser
    ↓ (WebSocket)
Cloudflare Worker
    ↓ (routeAgentRequest)
Durable Object (Chat Agent)
    ↓ (env.AI.run)
Workers AI (Llama 3.3)
    ↓ (Response)
Durable Object (State Storage)
    ↓ (SQLite)
Persistent Conversation History
```

## 🛠️ Technologies Used

- **Cloudflare Workers**: Serverless compute
- **Cloudflare Durable Objects**: Stateful, persistent storage
- **Cloudflare Workers AI**: Llama 3.3 70B model
- **Cloudflare Agents SDK**: Agent framework
- **React**: Frontend UI
- **TypeScript**: Type-safe development
- **WebSocket**: Real-time communication

## 📝 Configuration

### Workers AI Binding
Configured in `agents-starter/wrangler.jsonc`:
```jsonc
"ai": {
  "binding": "AI",
  "remote": true
}
```

### Durable Objects
Configured in `agents-starter/wrangler.jsonc`:
```jsonc
"durable_objects": {
  "bindings": [
    {
      "name": "Chat",
      "class_name": "Chat"
    }
  ]
}
```

## 🐛 Troubleshooting

### Application not responding?
- Check worker logs: `npx wrangler tail`
- Verify Workers AI is enabled in your Cloudflare account
- Ensure Durable Objects are properly configured

### Slow responses?
- Llama 3.3 70B is a large model (30-90 seconds expected)
- First request may be slower due to cold starts
- Check logs for actual AI call duration

### Blank screen?
- Check browser console for errors
- Verify deployment was successful
- Check `/health` endpoint: `https://agents-starter.khwahishpatel29.workers.dev/health`

## 📚 Documentation

- **Detailed Requirements**: See `agents-starter/ASSIGNMENT_CHECKLIST.md`
- **AI Prompts Used**: See `PROMPTS.md`
- **Performance Notes**: See `agents-starter/SPEED_OPTIMIZATION.md`
- **Deployment Guide**: See `agents-starter/DEPLOY_FIX.md`

## 🔗 Resources

- [Cloudflare Agents Documentation](https://developers.cloudflare.com/agents/)
- [Cloudflare Workers AI](https://developers.cloudflare.com/workers-ai/)
- [Cloudflare Durable Objects](https://developers.cloudflare.com/durable-objects/)
- [Agents Platform](https://agents.cloudflare.com/)

## 📄 License

MIT

## ✨ Features Beyond Requirements

- Modern, responsive UI with dark/light mode
- Error handling and timeouts
- Health check endpoint
- Production-ready deployment
- Comprehensive logging
- Type-safe TypeScript implementation

---

**Repository**: `cf_ai_` (prefixed as required)  
**Deployed URL**: https://agents-starter.khwahishpatel29.workers.dev  
**Status**: ✅ All assignment requirements met
