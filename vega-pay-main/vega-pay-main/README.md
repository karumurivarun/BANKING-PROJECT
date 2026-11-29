# Vega Pay

TASK: Refactor the uploaded single-file code for V Banking Services (VegaPay) into clean, modular React + TypeScript files inside this project.

CRITICAL CONSTRAINT — ZERO VISUAL OR FUNCTIONAL CHANGES:

Treat this strictly as a 1-to-1 structural file split. Do NOT alter, "improve," or rewrite ANY logic, UI layout, Tailwind classes, custom CSS, hex colors, fonts, icons, animations, state management, or text from the uploaded file. Every pixel, color, interaction, and feature (Dual-Ledger Architecture, Note Breaker engine, Vega PIN, etc.) must work and look 100% identical to the uploaded file.

STRICT RULES TO SAVE CREDITS:

1. Plan First, Split Once: Before generating or editing any code, list the exact folder/file structure you will split the uploaded code into (e.g., types, data/mock state, engine logic, UI components, main page) and wait for my "Proceed" confirmation.

2. Exact Code Extraction: Copy the exact JSX, TypeScript logic, and styling directly into the separated files—do not summarize, truncate, or replace sections with placeholders or `// TODO` comments.

3. Dependency Check Only: Only install missing npm packages (like `lucide-react` if used in the file) and ensure `App.tsx` / `index.css` cleanly imports the split modules so there are zero build errors.

4. No Unrequested Additions: Do NOT add new pages, extra backend connections, or unrequested refactoring outside splitting this single file cleanly.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://vega-pay.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/839a81eb-0dcb-4775-bed0-190214a11672).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
