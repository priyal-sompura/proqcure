# ProQcure Frontend (Angular 17)

Single-page application for the **ProQcure** procurement and project material management platform, built with Angular 17, TypeScript, Bootstrap 5, Angular Material, and ApexCharts.

For full project documentation, architecture, and backend setup, see the root [README.md](../README.md).

## Scripts

Run all commands from `frontend/`:

```bash
npm install        # Install dependencies
npm start          # Start dev server at http://localhost:4200
npm run build      # Production/default build (outputs to dist/)
npm run build:dev  # Development build
npm run build:prod # Production build
npm test           # Run unit tests via Karma/Jasmine
npm run lint       # Run ESLint via Angular CLI
```

## Configuration

API endpoints and domain settings are configured in:

- `src/environments/environment.ts` (default: `http://localhost:8000/api`)
- `src/environments/environment.dev.ts`
- `src/environments/environment.prod.ts`
