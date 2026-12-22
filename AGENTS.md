<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Project rules

- Demo data is generated in code (`src/lib/data`) and changes are kept in the browser via `src/lib/store.ts`; there is no database. Why: the brief asks for hard-coded fake data and no backend.
- Seeded data must be deterministic and dated relative to today (UTC), and pages that read the store show a skeleton until hydrated. Why: server and browser must render the same thing.
- Policy and pricing rules live in `src/lib/policy.ts` and are covered by `src/test/policy.test.ts`; UI never re-implements them.
- Kes calls the AI Gateway only from the `/api/chat` server route, which streams newline-delimited JSON events. Why: keeps the key and prompt on the server.
- `react-is` is overridden to React 19 in package.json. Why: recharts 2 draws no bars without it.
- Pages render client-only (`defaultSsr: false`); the static build (`build:pages`) has no server, and there is no custom server entry (`src/server.ts` is removed, do not re-add it), and Lovable serves only the shell and the `/api/chat` route. Why: the app must run as static files, but Kes's key needs a server.
- The static build serves exported original illustrations and calls Kes through `kesEndpoint()` in `src/lib/hosting.ts`; `/api/chat` allows cross-origin reads only from allowlisted static hosts. Why: keep AI credentials server-only.
