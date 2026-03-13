# External API Token - Safe Storage Instructions

> This document documents the Example Features external-data demo at `/dashboard/example-features/external-data`. Run `npm run remove:examples` to delete this note (and the demo) if you do not need it once you build your own integrations.

This document explains how to safely store and use API tokens when fetching data from external REST APIs.

## Overview

The external data feature uses `EXTERNAL_API_TOKEN` for APIs that require Bearer token authentication. The token is **never** exposed to the client and is only used in server-side code.

## Storage

### Development

1. Create a `.env` file in the project root (if it does not exist)
2. Add the token:
   ```
   EXTERNAL_API_TOKEN=your_secret_token_here
   EXTERNAL_API_URL=https://api.example.com/endpoint
   ```
3. **Never commit `.env`** - it is listed in `.gitignore`

### Production (Render.com)

1. Go to your Render dashboard
2. Select your service
3. Navigate to **Environment** tab
4. Add environment variables:
   - `EXTERNAL_API_TOKEN` - your API token (mark as **Secret**)
   - `EXTERNAL_API_URL` - the API endpoint URL

## Security Rules

- **Never** put the token in client-side code
- **Never** commit `.env` or any file containing the token
- Use server-side only: `src/lib/server/external-api.ts` reads from `process.env.EXTERNAL_API_TOKEN`
- For production, use your platform's secrets manager (e.g. Render env vars, Vercel env vars)

## Optional Configuration

- `EXTERNAL_API_URL` - Override the default API URL (default: JSONPlaceholder)
- `EXTERNAL_API_TOKEN` - Bearer token for authenticated APIs (optional for public APIs)
