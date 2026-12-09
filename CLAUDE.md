# CLAUDE.md

Read and strictly follow [AGENTS.md](./AGENTS.md) and [DEVELOPMENT.md](./DEVELOPMENT.md) before making any changes.

**Critical reminder**: After every code modification, you MUST:
1. Run `npm run build` and verify zero errors.
2. Commit and `git push origin main` to GitHub (`CZD-123-hub/ncu-qianhu`).
3. Ensure the live Cloudflare Pages site (`https://ncu-qianhu.pages.dev/`, project `ncu-qianhu`, account `a741f0ec4d2dd12f174703f84974c57c`) is updated via GitHub Actions (`.github/workflows/deploy-pages.yml`), Wrangler CLI, or Cloudflare MCP (`tools/cf-upload-assets.mjs`), and verify `HTTP 200` + new `index-*.js` hash before reporting completion.
