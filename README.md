## Project Info

## Project Directory

```
├── README.md # Documentation
├── components.json # Component library configuration
├── eslint.config.js # ESLint configuration
├── index.html # Entry file
├── package.json # Package management
├── postcss.config.js # PostCSS configuration
├── public # Static resources directory
│   ├── favicon.png # Icon
│   └── images # Image resources
├── src # Source code directory
│   ├── App.tsx # Entry file
│   ├── components # Components directory
│   ├── context # Context directory
```

1. Clone the repository: `git clone <repo-url>`
2. Enter the project folder: `cd <your-folder>` (replace with your local path).
3. Install dependencies:

```
npm install
```

## Development commands

| Command | Purpose |
| ------- | ------- |
| `npm run dev -- --host 127.0.0.1` | Start the Vite dev server bound to localhost. |
| `npx vite --host 127.0.0.1` | Alternative dev server command if the npm script fails. |

Run these commands from the project root.

## Hugging Face configuration (required for code analysis)

- `HF_API_URL` – the inference endpoint for your chosen Hugging Face chat model (e.g., `https://api-inference.huggingface.co/models/meta-llama/Llama-3-7b-chat-hf`).  
- `HF_API_TOKEN` – your Hugging Face access token (`hf_...`).  

Add those to your local `.env` (or `.env.local`) and the Supabase secret configuration so the edge function can fetch the model response.

## Project structure highlights

```
src/
├── App.tsx          # Main React entry
├── main.tsx         # Vite entry
├── routes.tsx       # Route definitions
├── db/              # Supabase utils and API helpers
├── pages/           # Page components
├── components/      # Reusable UI pieces
├── lib/              # Helpers (aliases configured via tsconfig)
```

Other files:

- `package.json` – npm scripts and dependencies.  
- `tsconfig*.json` – TypeScript configuration layers.  
- `vite.config.ts` – Vite build settings.  
- `components.json` – @shadcn UI aliases and theming.

## Notes for contributors

- Keep environment variables (Supabase keys, API endpoints) out of git—use `.env.local`.  
- Run `npm run lint` or your preferred static analysis before submitting changes.
"# Code-reviewer-Project-Unthinkable-" 
"# Code-reviewer-Project-Unthinkable-" 
"# Code-reviewer-Project-Unthinkable-" 
