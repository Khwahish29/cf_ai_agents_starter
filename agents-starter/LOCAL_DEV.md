# Local Development Setup

## Quick Start

1. **Run in local mode:**
   ```bash
   npm run dev
   ```

2. **If you still get the subdomain error**, you have two options:

### Option A: Register workers.dev subdomain (Recommended for full features)

1. Go to: https://dash.cloudflare.com/
2. Navigate to **Workers & Pages**
3. This will automatically create your workers.dev subdomain
4. Then run `npm run dev` again

### Option B: Use local mode only

The configuration has been set to `"remote": false` in `wrangler.jsonc`.

**Note:** Workers AI may have limited functionality in local mode. For full AI capabilities, you'll need to:
- Register the workers.dev subdomain (Option A)
- Or deploy to production: `npm run deploy`

## Testing

Once the dev server starts:
- Open the URL shown in the terminal (usually `http://localhost:5173`)
- You should see the chat interface
- Start chatting with the Llama 3.3 agent!

## Troubleshooting

- **AI not working locally?** - Workers AI requires remote mode or deployment
- **Port already in use?** - Change the port in `vite.config.ts` or kill the process using that port
- **Type errors?** - Run `npm run type-check` to verify

