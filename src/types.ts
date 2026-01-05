export interface Env {
  ChatAgent: DurableObjectNamespace<ChatAgent>;
  AI: Ai;
}

export interface ChatState {
  conversationHistory: Message[];
  userId?: string;
  userName?: string;
  createdAt: number;
  lastActivity: number;
}

export interface Message {
  role: "user" | "assistant" | "system";
  content: string;
  timestamp: number;
}

