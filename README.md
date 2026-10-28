# Applied Assembly

Current release status, verification evidence, and prioritized follow-ups are in [RELEASE_STATUS.md](docs/RELEASE_STATUS.md).

Infrastructure for technical communities, formerly Brie. Code identifiers (storage keys, the `brie-app` class, `brie.*` schema names, the MCP server name) keep `brie` so saved state and assistant connections keep working. The public landing page is at `/`. The private organizing app lives at `/app`.

Read [PRODUCT.md](PRODUCT.md), [MVP.md](MVP.md), and [DESIGN.md](DESIGN.md) for scope. Local setup is in [docs/SETUP.md](docs/SETUP.md). The [deployment plan and manual runbook](docs/DEPLOYMENT.md) covers hosting, Auth, SMTP, and release steps. Operator backup, restore, and erasure notes are in [docs/OPERATIONS.md](docs/OPERATIONS.md).

The [post-MVP roadmap](docs/POST_MVP_ROADMAP.md) is the community record: what an event produced, then the mentors, speakers, and sponsors to ask again. Attendance, venues, and assistant drafts are the finished sequence in that same file.

```bash
cp .env.example .env.local
npm install
npm run dev
```

Application commands require a local Supabase stack. Unit tests do not:

```bash
npm test
npm run lint
npm run build
```

Assistant connections support browser sign-in for cloud clients and manual keys for terminals. With the local stack and Edge Functions running, `npm run test:mcp` checks the server with the official MCP SDK and a real OAuth exchange. Use the function environment file in [SETUP.md](docs/SETUP.md#assistant-browser-sign-in) so discovery advertises the public endpoint.
