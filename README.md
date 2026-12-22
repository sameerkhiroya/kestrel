# Welcome to your Lovable project

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS

## GitHub Pages

The workflow in `.github/workflows/deploy.yml` builds and deploys on every push to `main`. In your GitHub repository, select **Settings → Pages → Source → GitHub Actions**.

### One-time image export

The original hotel illustrations live in Lovable asset storage, not this repository. GitHub Pages cannot serve Lovable's `__l5e` asset paths. Extract the supplied **kestrel-pages-images.zip** into the repository root and commit its `public/hotel-images/` folder to GitHub. These are the same eight original illustrations, with no visual changes. The Pages build checks every image and fails clearly if one is missing, rather than deploying a broken gallery. Lovable continues using its existing asset pointers.

### Build locally

```sh
bun install --frozen-lockfile
VITE_BASE=/your-repository-name/ bun run build:pages
cp dist/index.html dist/404.html
```

This produces a static `dist/` folder. Vite prefixes generated assets with `VITE_BASE`, the router uses `import.meta.env.BASE_URL` as its basepath, and the favicon and exported hotel images use the same prefix. `404.html` allows direct links and reloads to load the client router, although GitHub Pages initially returns HTTP 404 for ungenerated inner pages.

### Kes on a static host

The static build has no server and no server-side rendering. Kes's AI key stays in the `/api/chat` route on the Lovable-hosted copy, and the static app calls that route from the browser (`kesEndpoint()` in `src/lib/hosting.ts`; override with `VITE_KES_API_URL` at build time). The route answers cross-origin requests from `*.github.io` and from origins listed in the `KES_ALLOWED_ORIGINS` secret. Never put `LOVABLE_API_KEY` in a static build or a `VITE_` variable.

The published Lovable site must be publicly reachable for this call to succeed; while it is private, the route answers 401 to outside callers and Kes shows its retry message on the static copy.
