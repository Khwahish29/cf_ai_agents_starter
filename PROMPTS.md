# AI Prompts Used

This document contains all the AI prompts used during the development of this Cloudflare AI-powered application.

**Prompt:**
```
it is showing this - This site can't provide a secure connection
agents-starter.khwahishpatel29.workers.dev uses an unsupported protocol.
ERR_SSL_VERSION_OR_CIPHER_MISMATCH
```

**Prompt:**
```
http://agents-starter.khwahishpatel29.workers.dev 
this is giving me blank screen
```

**Prompt:**
```
it is taking alot of time
```

**Prompt:**
```
it doesnt answer after first hi
```

**Context:** Various debugging prompts to fix SSL issues, blank screens, performance problems, and response errors.

## Final Verification

**Prompt:**
```
Assignment Instructions: We plan to fast track review of candidates who complete an assignment to build a type of AI-powered application on Cloudflare. An AI-powered application should include the following components:
LLM (recommend using Llama 3.3 on Workers AI), or an external LLM of your choice
Workflow / coordination (recommend using Workflows, Workers or Durable Objects)
User input via chat or voice (recommend using Pages or Realtime)
Memory or state
Find additional documentation here.

does it cover everything required in this assignment?
```

**Prompt:**
```
works. but does it satisfy everything
```

**Context:** Verification prompts to ensure all assignment requirements are met.

## Development Approach

All development was done iteratively with AI assistance:
1. Initial project structure creation
2. Integration with Cloudflare Agents SDK
3. Debugging and fixing deployment issues
4. Performance optimization
5. Error handling improvements
6. Final verification and documentation

## Key Decisions Made

1. **LLM Choice**: Started with Llama 3.3 70B, switched to Llama 3.1 8B for speed, then back to Llama 3.3 70B to meet assignment requirements
2. **Architecture**: Used Cloudflare Agents SDK with Durable Objects for state management
3. **Frontend**: Used the official Agents starter template for UI
4. **Error Handling**: Removed tool processing to avoid jsonSchema errors when using Workers AI directly

