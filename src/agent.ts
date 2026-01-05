import { Agent, callable } from "agents";
import type { Env, ChatState, Message } from "./types";

export class ChatAgent extends Agent<Env, ChatState> {
  onStart() {
    // Initialize state if it doesn't exist
    if (!this.state.conversationHistory) {
      this.setState({
        conversationHistory: [],
        createdAt: Date.now(),
        lastActivity: Date.now(),
      });
    }

    // Schedule periodic cleanup of old conversations (optional)
    this.schedule("daily at 2am", "cleanupOldMessages");
  }

  /**
   * Handle incoming WebSocket messages
   */
  async onWebSocketMessage(message: string) {
    try {
      const data = JSON.parse(message);
      
      if (data.type === "chat") {
        await this.handleChatMessage(data.message, data.userId, data.userName);
      } else if (data.type === "get_history") {
        this.sendToWebSocket(JSON.stringify({
          type: "history",
          messages: this.state.conversationHistory || []
        }));
      } else if (data.type === "clear_history") {
        await this.clearHistory();
        this.sendToWebSocket(JSON.stringify({
          type: "history_cleared"
        }));
      }
    } catch (error) {
      console.error("Error handling WebSocket message:", error);
      this.sendToWebSocket(JSON.stringify({
        type: "error",
        message: "Failed to process message"
      }));
    }
  }

  /**
   * Handle chat messages from users
   */
  async handleChatMessage(
    userMessage: string,
    userId?: string,
    userName?: string
  ) {
    // Update user info if provided
    if (userId) {
      this.setState({
        ...this.state,
        userId,
        userName,
        lastActivity: Date.now(),
      });
    }

    // Add user message to conversation history
    const userMsg: Message = {
      role: "user",
      content: userMessage,
      timestamp: Date.now(),
    };

    const history = this.state.conversationHistory || [];
    history.push(userMsg);

    // Update state
    this.setState({
      ...this.state,
      conversationHistory: history,
      lastActivity: Date.now(),
    });

    // Send typing indicator
    this.sendToWebSocket(JSON.stringify({
      type: "typing",
      isTyping: true
    }));

    // Generate AI response using Llama 3.3
    try {
      const response = await this.generateAIResponse(userMessage, history);
      
      const assistantMsg: Message = {
        role: "assistant",
        content: response,
        timestamp: Date.now(),
      };

      // Add assistant response to history
      const updatedHistory = [...history, assistantMsg];
      this.setState({
        ...this.state,
        conversationHistory: updatedHistory,
        lastActivity: Date.now(),
      });

      // Send response to WebSocket
      this.sendToWebSocket(JSON.stringify({
        type: "message",
        role: "assistant",
        content: response,
        timestamp: assistantMsg.timestamp
      }));

    } catch (error) {
      console.error("Error generating AI response:", error);
      this.sendToWebSocket(JSON.stringify({
        type: "error",
        message: "Failed to generate response. Please try again."
      }));
    } finally {
      // Stop typing indicator
      this.sendToWebSocket(JSON.stringify({
        type: "typing",
        isTyping: false
      }));
    }
  }

  /**
   * Generate AI response using Llama 3.3 on Workers AI
   */
  async generateAIResponse(userMessage: string, history: Message[]): Promise<string> {
    // Build conversation context from history (last 10 messages for context)
    const recentHistory = history.slice(-10);
    const messages = recentHistory.map(msg => ({
      role: msg.role === "user" ? "user" : "assistant",
      content: msg.content
    }));

    // Add system prompt
    const systemPrompt = {
      role: "system" as const,
      content: `You are a helpful, friendly, and knowledgeable AI assistant. 
You provide clear, concise, and accurate responses. 
You can help with a wide variety of tasks including answering questions, 
providing explanations, helping with problem-solving, and engaging in conversation.
Be conversational and natural in your responses.`
    };

    // Call Llama 3.3 model
    const response = await this.env.AI.run(
      "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
      {
        messages: [systemPrompt, ...messages],
        max_tokens: 512,
        temperature: 0.7,
      }
    );

    return response.response || "I apologize, but I couldn't generate a response.";
  }

  /**
   * Callable method to get conversation history
   */
  @callable()
  async getHistory(): Promise<Message[]> {
    return this.state.conversationHistory || [];
  }

  /**
   * Callable method to clear conversation history
   */
  @callable()
  async clearHistory(): Promise<void> {
    this.setState({
      ...this.state,
      conversationHistory: [],
      lastActivity: Date.now(),
    });
  }

  /**
   * Scheduled task to cleanup old messages (keep last 50)
   */
  async cleanupOldMessages() {
    const history = this.state.conversationHistory || [];
    if (history.length > 50) {
      this.setState({
        ...this.state,
        conversationHistory: history.slice(-50),
      });
    }
  }

  /**
   * Handle WebSocket connection
   */
  async onWebSocketConnect() {
    // Send current history to newly connected client
    this.sendToWebSocket(JSON.stringify({
      type: "history",
      messages: this.state.conversationHistory || []
    }));
  }
}

