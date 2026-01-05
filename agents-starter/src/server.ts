import { routeAgentRequest, type Schedule } from "agents";

import { getSchedulePrompt } from "agents/schedule";

import { AIChatAgent } from "@cloudflare/ai-chat";
import {
  generateId,
  type StreamTextOnFinishCallback,
  createUIMessageStream,
  convertToModelMessages,
  createUIMessageStreamResponse,
  type ToolSet
} from "ai";
import { cleanupMessages } from "./utils";

/**
 * Chat Agent implementation that uses Llama 3.3 on Workers AI
 */
export class Chat extends AIChatAgent<Env> {
  /**
   * Handles incoming chat messages and manages the response stream
   * Uses Llama 3.3 via Cloudflare Workers AI instead of OpenAI
   */
  async onChatMessage(
    onFinish: StreamTextOnFinishCallback<ToolSet>,
    _options?: { abortSignal?: AbortSignal }
  ) {
    const stream = createUIMessageStream({
      execute: async ({ writer }) => {
        // Clean up incomplete tool calls to prevent API errors
        const cleanedMessages = cleanupMessages(this.messages);

        // Process messages - Workers AI doesn't support tools, so skip tool processing
        // This avoids jsonSchema initialization errors
        // For basic chat, we just need the cleaned messages
        const processedMessages = cleanedMessages;

        // Convert messages to format expected by Workers AI
        const modelMessages = await convertToModelMessages(processedMessages);
        
        // Convert to Workers AI format (simple messages array)
        const workersAIMessages: Array<{ role: "user" | "assistant" | "system"; content: string }> = [];
        
        for (const msg of modelMessages) {
          let content = "";
          if (typeof msg.content === "string") {
            content = msg.content;
          } else if (Array.isArray(msg.content)) {
            content = msg.content
              .map(c => (c.type === "text" ? c.text : ""))
              .join("");
          }
          
          if (msg.role === "system") {
            workersAIMessages.push({ role: "system", content });
          } else {
            workersAIMessages.push({
              role: msg.role === "user" ? "user" : "assistant",
              content
            });
          }
        }

        // Add system prompt
        const systemPrompt = `You are a helpful, friendly, and knowledgeable AI assistant. 
You provide clear, concise, and accurate responses. 
You can help with a wide variety of tasks including answering questions, 
providing explanations, helping with problem-solving, and engaging in conversation.
Be conversational and natural in your responses.

${getSchedulePrompt({ date: new Date() })}

If the user asks to schedule a task, use the schedule tool to schedule the task.`;

        // Prepare messages for Workers AI (filter out empty messages)
        const aiMessages = [
          { role: "system" as const, content: systemPrompt },
          ...workersAIMessages.filter(m => m.content.trim().length > 0)
        ];

        // Call Llama 3.3 via Workers AI
        // Using @cf/meta/llama-3.3-70b-instruct-fp8-fast as required by assignment
        let responseText: string;
        try {
          console.log("Calling Workers AI with", aiMessages.length, "messages");
          const startTime = Date.now();
          
          // Add timeout and reduce tokens for faster responses
          const aiCallPromise = this.env.AI.run(
            "@cf/meta/llama-3.3-70b-instruct-fp8-fast" as any,
            {
              messages: aiMessages,
              max_tokens: 256, // Reduced from 512 for faster responses
              temperature: 0.7,
            }
          );
          
          // 20 second timeout to prevent hanging
          const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error("AI call timeout after 20 seconds")), 20000)
          );
          
          const aiResponse = await Promise.race([aiCallPromise, timeoutPromise]);
          
          const duration = Date.now() - startTime;
          console.log(`AI call completed in ${duration}ms`);

          // Workers AI returns either a string or an object with response property
          if (typeof aiResponse === "string") {
            responseText = aiResponse;
          } else if (aiResponse && typeof aiResponse === "object") {
            // Check various possible response formats
            responseText = (aiResponse as any).response 
              || (aiResponse as any).text
              || (aiResponse as any).content
              || JSON.stringify(aiResponse);
          } else {
            responseText = "I apologize, but I couldn't generate a response.";
          }
          
          // Ensure we have a valid response
          if (!responseText || responseText.trim().length === 0) {
            console.warn("Empty response from AI, using fallback");
            responseText = "I apologize, but I couldn't generate a response. Please try again.";
          }
        } catch (error) {
          console.error("AI Error:", error);
          const errorMsg = error instanceof Error ? error.message : String(error);
          responseText = errorMsg.includes("timeout") 
            ? "The AI response is taking too long. Please try a shorter message or try again in a moment."
            : `I encountered an error: ${errorMsg}. Please try again.`;
        }

        // Stream the response text using the protocol expected by @cloudflare/ai-chat:
        // text-start -> text-delta* -> text-end, all sharing the same id.
        const streamId = generateId();

        // Signal start of a new assistant message
        writer.write({
          type: "text-start",
          id: streamId
        });

        // Stream the response text word by word (simulated streaming)
        const words = responseText.split(" ");
        for (let i = 0; i < words.length; i++) {
          const chunk = i === 0 ? words[i] : " " + words[i];
          writer.write({
            type: "text-delta",
            delta: chunk,
            id: streamId
          });
          // Small delay to avoid flooding the UI
          if (i < words.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 5));
          }
        }

        // Signal end of the assistant message
        writer.write({
          type: "text-end",
          id: streamId
        });

        // Call onFinish if provided (wrap in try-catch to prevent jsonSchema errors)
        if (onFinish) {
          try {
            await onFinish({
              finishReason: "stop",
              usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 },
              response: { text: responseText }
            } as any);
          } catch (finishError) {
            console.error("Error in onFinish callback:", finishError);
            // Don't throw - the response was already sent
          }
        }
      }
    });

    return createUIMessageStreamResponse({ stream });
  }

  async executeTask(description: string, _task: Schedule<string>) {
    await this.saveMessages([
      ...this.messages,
      {
        id: generateId(),
        role: "user",
        parts: [
          {
            type: "text",
            text: `Running scheduled task: ${description}`
          }
        ],
        metadata: {
          createdAt: new Date()
        }
      }
    ]);
  }
}

/**
 * Worker entry point that routes incoming requests to the appropriate handler
 */
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext) {
    const url = new URL(request.url);

    // Health check endpoint
    if (url.pathname === "/health") {
      return Response.json({
        status: "ok",
        model: "Llama 3.3 70B via Workers AI"
      });
    }

    // Check OpenAI key endpoint (frontend expects this)
    // Since we're using Workers AI, we always return success
    if (url.pathname === "/check-open-ai-key") {
      return Response.json({
        success: true,
        message: "Using Workers AI (Llama 3.3)"
      });
    }

    // Try to route agent requests first (this also handles static assets)
    const agentResponse = await routeAgentRequest(request, env);
    if (agentResponse) {
      return agentResponse;
    }

    // If no agent response, return 404
    return new Response("Not found", { status: 404 });
  }
} satisfies ExportedHandler<Env>;
