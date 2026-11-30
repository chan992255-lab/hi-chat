# Hi

**Live:** https://chat-hi.vercel.app

A fast, minimal AI chat app. React + TypeScript + Vite + Tailwind, with a small
serverless endpoint that streams answers and a PWA manifest so it installs to the
home screen like a native app.

## Features

- Streaming answers rendered as Markdown — headings, lists, tables, code blocks with a copy button
- Three chat modes with their own prompts: `Hi-4o` (balanced), `Hi-Think` (step-by-step), `Hi-Study` (concept review)
- Conversation history: search, rename, delete, grouped by date, kept in `localStorage`
- Dark and light themes, mobile-first layout with a collapsible desktop sidebar
- Installable PWA (offline shell, app icons, standalone display)

## Development

```bash
npm install
npm run dev      # front end only (the /api route needs a serverless host)
npm run build
```

To exercise `/api/chat` locally, run the app under a host that supports the `api/`
directory (for example a Vercel project linked to this folder).

## Structure

```
api/chat.js        streaming chat endpoint
src/App.tsx        shell, conversation state, streaming loop
src/components/    sidebar, composer, message list, markdown renderer
src/lib/           storage, types, chat client
public/            manifest, icons
```

## Notes

Conversations never leave the browser: they are stored in `localStorage` under the
`hi:v1` key. Only the messages you send are forwarded to the serverless endpoint,
which turns them into an answer and streams it back.
