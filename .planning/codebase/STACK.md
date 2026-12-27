# Technology Stack

**Analysis Date:** 2026-02-16
**Versions corrected:** 2026-12-27 (Phase 20)

## Languages

**Primary:**
- TypeScript 6.0.3 - All application code (components, API routes, utilities)
- JavaScript - Build scripts (`.mjs`) and config files

**Secondary:**
- CSS - Tailwind utility classes and the design tokens in `app/globals.css`
- JSX/TSX - React component syntax

## Runtime

**Environment:**
- Node.js 24 (specified in `.node-version` and in `engines`)
- Next.js 16.5.3 App Router; `npm run build` uses Turbopack, `npm run dev` uses webpack

**Package Manager:**
- npm; `npm ci` installs without extra flags
- Lockfile: `package-lock.json` present

## Frameworks

**Core:**
- Next.js 16.5.3 - React framework with App Router, server components, API routes
- React 19.3.1 - UI library
- React DOM 19.3.1 - React renderer

**Styling:**
- Tailwind CSS 4.3.5 - Utility-first CSS framework, set up in CSS (`@theme` in `app/globals.css`)
- PostCSS 8.5.35 - CSS processing with `@tailwindcss/postcss` 4.3.5 and Autoprefixer 10.7.1
- `motion` 15.0.3 - Animation library, imported from `motion/react`; ESLint bans its old package name
- @phosphor-icons/react 2.1.10 - Icons, imported from `dist/ssr`

**3D & Graphics:**
- Three.js 0.187.0 - WebGL-based 3D library
- @react-three/fiber 9.8.2 - React renderer for Three.js
- fast-png 8.0.0 - Decodes the terrain heightmap in the browser
- @react-spring/three 10.1.2 - In `package.json`, but no file imports it

**Validation:**
- Zod 4.6.7 - Runtime type validation and schema definition

**Content:**
- react-markdown 10.1.0 - In `package.json`, but no file imports it

**Email:**
- Resend 6.48.0 - Transactional email service SDK

**Rate Limiting:**
- @upstash/ratelimit 2.2.4 with @upstash/redis 1.41.1 - Limit for the contact form

**Testing:**
- Jest 30.5.2 - Test runner
- @testing-library/react 16.3.3 - React component testing utilities
- @testing-library/jest-dom 8.0.0 - Custom Jest matchers
- @testing-library/user-event 14.6.15 - User interaction simulation
- jest-environment-jsdom 30.5.2 - Browser-like test environment
- Playwright 1.66.1 (`@playwright/test`) - End-to-end, visual regression and performance tests; in CI they run in the container `mcr.microsoft.com/playwright:v1.66.1-noble`
- @axe-core/playwright 4.14.1 - Accessibility checks in the end-to-end tests

**Build/Dev:**
- TypeScript 6.0.3 - Type checking
- ESLint 9.39.4 - Code linting with the Next.js, TypeScript and jsx-a11y rules
- Prettier 3.10.3 - Code formatting
- Sharp 0.35.6 - Image processing in the build scripts
- geotiff 3.0.5, proj4 2.23.0, d3-contour 4.0.3, simplify-js 1.2.4, exif-reader 2.0.3 - Terrain and photo generators under `scripts/`; ESLint bans them elsewhere
- cross-env 10.1.0 - In `package.json`, but no script uses it

## Key Dependencies

**Critical:**
- `next` 16.5.3 - Core framework powering routing, SSR and API routes
- `react` + `react-dom` 19.3.1 - UI rendering foundation
- `typescript` 6.0.3 - Type safety throughout codebase
- `three` 0.187.0 - The 3D terrain on Home
- `zod` 4.6.7 - Input validation for contact form API

**Infrastructure:**
- `@vercel/analytics` 2.0.1 - Analytics tracking for Vercel deployments
- `@vercel/speed-insights` 2.1.1 - Performance monitoring for Vercel
- `resend` 6.48.0 - Email sending service for feedback form
- `sharp` 0.35.6 - Image processing at build time, only under `scripts/`

**Developer Experience:**
- `@typescript-eslint/parser` + `@typescript-eslint/eslint-plugin` 8.76.0 - TypeScript linting
- `eslint-config-next` 16.5.3 - Next.js-specific linting rules
- `eslint-config-prettier` 10.2.0 - Disable conflicting ESLint rules
- `prettier` 3.10.3 - Consistent code formatting

## Configuration

**Environment:**
- Environment variables configured via `.env` file (see `.env.example`)
- Required for production: `RESEND_API_KEY`, `FEEDBACK_RECIPIENT_EMAIL`, `FEEDBACK_FROM_EMAIL`, and one complete Upstash pair (`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`, or `KV_REST_API_URL` and `KV_REST_API_TOKEN`)
- `.env.example` also lists `NEXT_PUBLIC_VERCEL_ANALYTICS_ID`; no code reads it
- Development/test can use dummy values for email vars

**Build:**
- `next.config.ts` - Next.js configuration with cache and security headers
- `proxy.ts` - Sets the CSP per request, with a nonce
- `tsconfig.json` - TypeScript compiler options (strict mode, ES2020 target, path aliases)
- `app/globals.css` - Tailwind CSS configuration and design tokens (`@theme`); there is no separate config file
- `postcss.config.js` - PostCSS with Tailwind and Autoprefixer plugins
- `eslint.config.mjs` - Flat config with the Next.js, TypeScript and jsx-a11y rules and banned imports
- `.prettierrc.json` - Code formatting rules (single quotes, 2-space tabs, 100 char width)
- `jest.config.js` - Unit test configuration with jsdom environment
- `playwright.config.ts` - Test configuration for Chromium, Firefox and WebKit, visual regression and the on-demand `perf` project
- `vercel.json` - Vercel deployment settings (build commands, framework detection)

**TypeScript:**
- Strict mode enabled
- Path alias: `@/*` maps to project root
- Module resolution: bundler
- Target: ES2020
- JSX: react-jsx (automatic runtime)

**Linting:**
- ESLint flat config: `eslint-config-next` (React and React Hooks rules included), TypeScript and jsx-a11y at error level
- Prettier integration to avoid conflicts
- Warning for unused vars (ignore pattern `^_`)
- React Hooks rules enforced

**Formatting:**
- Single quotes, semicolons, trailing commas (ES5)
- 2-space indentation, 100 char line width
- Configured in `.prettierrc.json`

## Platform Requirements

**Development:**
- Node.js 24.x (specified in `.node-version`)
- npm, installing with `npm ci`
- Modern browser with WebGL support for 3D components

**Production:**
- Vercel (primary deployment target, configured in `vercel.json`)
- Static file serving for the prepared images, terrain and media under `public/`; the Next.js Image component is not used
- Environment variables for the email service (Resend) and the rate limiter (Upstash)

**Build Process:**
- `npm run build` - Production build with Next.js
- `npm run dev` - Development server on localhost:3000
- `npm run start` - Production server
- `npm run photos:derive` - Sharp-based script that writes the image sizes and formats

**CI/CD:**
- GitHub Actions workflow at `.github/workflows/ci.yml`
- Jobs: changes, lint-and-typecheck, unit-tests, build-and-smoke (one build, the client-JS budget and the Chromium smoke suite), dependency-review (pull requests only), security-audit, ci-ok
- Runs on Node 24, Ubuntu latest
- `full-suite.yml` runs by hand: the E2E suite in Chromium, Firefox and WebKit, the visual regression and the `perf` budgets
- `visual-baselines.yml` runs by hand and takes new screenshot baselines; `upstash-keepalive.yml` runs daily
- Codecov integration for coverage reports
- Artifact uploads: the Playwright report when the smoke job fails, the reports and measurements of the full suite, and new baselines

---

*Stack analysis: 2026-02-16*
