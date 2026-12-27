# Portfolio App - AI Agent Instructions

## Architecture Overview

This is a **Next.js 16 App Router** portfolio showcasing landscape photography and programming projects with heavy 3D/WebGL features. The architecture splits between:
- **Static content**: Photography gallery, project showcase, roadmap (pages in `app/`)
- **Interactive 3D components**: Three.js-based visualizations (in `components/`)
- **Client-heavy design**: Most components use `'use client'` due to WebGL/animation dependencies

### Key Design Decisions
- **All interactive components are client components** (`'use client'`) - this includes anything using Three.js, Framer Motion, or browser APIs like `matchMedia`
- **Centralized data model**: All content lives in `data/` (photos, projects, roadmap, site) with strict zod contracts in `data/schemas/` and generated data in `data/generated/`
- **Component isolation**: The one 3D feature, the Home terrain canvas in `components/home/terrain/`, is a separate, lazily loaded component
- **Path aliases**: Use `@/` for all imports (configured in `tsconfig.json`)

## Development Workflow

### Running Locally
```bash
npm run dev          # Start the dev server (webpack, http://localhost:3000)
npm test             # Run Jest unit/integration tests (61 tests)
npm run test:watch   # Watch mode for TDD
npm run test:e2e -- --project=chromium  # Run Playwright end-to-end tests in Chromium
npm run test:e2e:ui  # Run e2e tests with UI mode
npm run lint         # ESLint check
npm run build        # Production build
```

### Testing Strategy
**Unit/Integration Tests (Jest + Testing Library)**
- Tests live in `components/__tests__/`, `app/api/__tests__/`, `lib/__tests__/`
- Pattern: `ComponentName.test.tsx` or `route.test.ts`
- Mock `fetch` globally for API tests (see `app/api/__tests__/feedback.test.ts`)
- Mock Next.js Image component and Three.js canvas for rendering tests
- API tests use `/** @jest-environment node */` directive
- Coverage focuses on form validation, user interactions, API error handling, and rate limiting

**End-to-End Tests (Playwright)**
- Tests live in `e2e/` directory with `*.spec.ts` pattern
- Test critical user flows: navigation, gallery interactions, form submissions, project browsing
- Run locally with `npm run test:e2e -- --project=chromium` (auto-starts dev server)
- On every pull request and every push to `main`, CI runs only the smoke suite: the tests tagged `{ tag: '@smoke' }`, in Chromium
- The whole suite in Chromium, Firefox and WebKit runs by hand, in the workflow "Full suite" (`.github/workflows/full-suite.yml`); `scripts/README.md` says when
- Smoke suite against the dev server: `npx playwright test --project=smoke`
- Smoke suite as in CI: `npm run build`, then `CI=1 PW_PREBUILT=1 npx playwright test --project=smoke --fail-on-flaky-tests` with port 3000 free, then `git restore public/service-worker.js`

**When to Run Tests**
- After editing forms, API routes, or validation logic
- Before committing: `npm run type-check && npm test`
- Run e2e tests before major releases or after UI changes

### Key Commands
- **Type checking**: `npm run type-check` (tsc --noEmit) - run before committing
- **Linting**: `npm run lint` (ESLint 9 flat config in `eslint.config.mjs`, then the guards in `scripts/guards/` and `npm run data:check`)
- **Format code**: `npm run format` (Prettier)
- **Run all tests**: `npm test && npm run test:e2e -- --project=chromium`
- **Test coverage**: `npm run test:coverage`

**Note on ESLint**: This project uses ESLint 9 with the flat config in `eslint.config.mjs`.

**Note on TypeScript**: Test files (*.test.ts, *.test.tsx) may show TypeScript errors about missing Jest types when running `tsc --noEmit` or in your editor. This is expected and does not affect the build - Next.js excludes test files during compilation. Tests run correctly with Jest.

## Component Patterns

### Client Component Structure
Every component with WebGL, animations, or browser APIs starts with `'use client'`:
```tsx
'use client';

import { useRef } from 'react';
import { Canvas } from '@react-three/fiber';
// ... Three.js components
```

### Accessibility Pattern
The codebase prioritizes accessibility:
- Use `useReducedMotion()` hook (in `lib/useReducedMotion.ts`) for animation-heavy components
- Check `prefersReducedMotion` and disable/reduce animations accordingly
- Example: `components/projects/DemoTerminal.tsx` stops typing and shows every command complete under reduced motion

### Data Flow
1. Content defined in `data/*.ts` files (projects, roadmap, site, home) and `data/photos/`
2. zod schemas in `data/schemas/` enforce structure; `data/types.ts` holds the types inferred from them
3. Pages import data directly: `import { projects } from '@/data/projects'`
4. No CMS, no database - all content is compile-time static

## Styling Conventions

- **Tailwind CSS 4.1** with dark mode support (`dark:` prefix)
- **Color scheme**: design tokens in the `@theme` block of `app/globals.css`; the palette and contrast guards (`npm run lint`) reject raw Tailwind colours
- **Site shell**: `components/site/SiteChrome.tsx` mounts `SkipLink`, `SiteNav` (desktop nav from 768 px, mobile menu below) and `SiteFooter` for every page under `app/(site)/`; the 404, error and offline pages use `EdgeLayout` and `EdgeArt`
- **Responsive**: Mobile-first with `sm:`, `md:`, `lg:` breakpoints
- **Animations**: Motion (`motion/react`) for UI transitions, react-spring for physics-based 3D animations

## API Routes & Validation

### Form Validation Pattern
All forms use **Zod** for both client and server validation:
```typescript
const schema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  email: z.string().email('Invalid email address'),
  message: z.string().min(10, 'Message must be at least 10 characters').max(2000),
});
```

### Rate Limiting
- API route at `app/api/feedback/route.ts` implements in-memory rate limiting
- 5 requests per hour per IP (for production, migrate to Redis or Vercel KV)
- Check IP from `x-forwarded-for` or `x-real-ip` headers

### Email Integration
When adding email service (e.g., Resend, SendGrid):
1. Install package: `npm install resend` or `npm install @sendgrid/mail`
2. Add environment variable to Vercel dashboard (not `.env.local`)
3. Update `app/api/feedback/route.ts` to call email service after validation
4. Keep console.log for debugging in development mode
5. Example pattern in route.ts comments shows integration point (line 58-63)

## 3D/WebGL Integration

### Three.js Stack
- **react-three-fiber**: React renderer for Three.js (import from `@react-three/fiber`)
- **@react-spring/three**: Spring animations for 3D objects

### Performance Considerations
- 3D components lazy-load when possible
- Use `<Canvas>` with `frameloop="demand"` for static scenes
- The Home terrain is a heightmap mesh built from the DEM (see `components/home/terrain/TerrainMesh.tsx`); the canvas loads lazily and falls back to a static poster

## Content Management

### Editing Projects
1. Projects live in `data/projects.ts`, checked by the strict zod union in `data/schemas/project.ts` (`box` or `coin-flip`)
2. Case-study blocks are optional; a block without data does not render, and the section order is fixed in `components/projects/CaseStudy.tsx`
3. Case-study pages are generated at `/projects/[slug]`

### Adding New Photos
1. Follow "After adding or editing a photo" in `scripts/README.md` (`photos:exif`, `photos:derive`, `photos:build`)
2. Titles, places and stories go in `data/photos/editorial.ts`; hand-placed positions in `data/photos/corrections.json`

## Testing New Features

When adding components:
1. Create unit test in `components/__tests__/ComponentName.test.tsx`
2. Mock external dependencies (fetch, Three.js canvas, Next.js Image)
3. Test user interactions with `@testing-library/user-event`
4. Verify accessibility (ARIA roles, keyboard nav)
5. For client components, mock browser APIs like `matchMedia`
6. Run `npm run test:coverage` and aim for >80% coverage

When adding pages or critical flows:
1. Create e2e test in `e2e/feature-name.spec.ts`
2. Test full user journeys (navigation → interaction → outcome)
3. Verify visual elements with `expect().toBeVisible()`
4. Test form submissions end-to-end
5. Run `npm run test:e2e:headed` to debug visually

## Continuous Integration

**GitHub Actions Workflows**
- `.github/workflows/ci.yml`: runs on every pull request and on pushes to `main`, `develop` and `ci/**`. Jobs: Classify changes, Lint and Type Check, Unit Tests, Build and Smoke, Security Audit, Dependency Review (pull requests only) and `CI OK`, the only required check
- Build and Smoke (`build-and-smoke`): one production build, the client-JS budget, then the Chromium smoke suite against that build
- `.github/workflows/full-suite.yml` ("Full suite", started by hand): e2e tests in Chromium, Firefox and WebKit, visual regression and the performance budgets. It isn't part of `CI OK`
- `.github/workflows/visual-baselines.yml` (started by hand): takes new screenshot baselines
- CI uploads the Playwright report only when Build and Smoke fails, and keeps it for 14 days. The build itself isn't uploaded
- A diff that touches only `.planning/` and the docs files listed in `scripts/ci/classify-changes.mjs` skips the heavy jobs on a pull request or a `ci/` branch. A push to `main` always runs them

**Dependabot Configuration**
- `.github/dependabot.yml`: version updates for npm and GitHub Actions once a month, on the first. A version has to be out for 7 days first
- npm minor and patch updates come in the groups `development-dependencies` and `production-dependencies`. `tailwindcss` and `@tailwindcss/postcss` share the group `tailwind`, majors included. All GitHub Actions updates share the group `github-actions`
- Security updates come at once, without the schedule or the 7 days, in their own groups `production-security` and `development-security`
- `@playwright/test` is in no group and comes alone: its container tags in the workflow files have to change in the same pull request
- Ignores major version updates for Next.js, React (requires manual review)
- Auto-labels PRs with `dependencies`, `automated`

**Running CI Locally**
```bash
npm run lint && npm run type-check && npm test && npm run build
npm run test:e2e -- --project=chromium  # Separate command for e2e
```

## Deployment (Vercel)

### Pre-deployment Checklist
1. Run `npm run build` locally to verify production build
2. Check `npm run type-check` passes (ignore test file errors - they're expected)
3. Run `npm run lint` - 39 warnings acceptable, 0 errors required
4. Verify all tests pass with `npm test`
5. Ensure `next.config.ts` is properly configured
6. Verify `package-lock.json` is committed to git

### Vercel Configuration
- **Framework preset**: Next.js (auto-detected)
- **Build command**: `npm run build` (default)
- **Output directory**: `.next` (default)
- **Install command**: `npm install` (default)
- **Node version**: 20.x (required - Next.js 16 needs Node >=20.9.0)

### Environment Variables
Set in Vercel dashboard (not in repo):
- Email service API keys (when integrated) - e.g., `RESEND_API_KEY`
- Any third-party API tokens
- **Do not commit**: `.env.local` files are git-ignored for security

### Deployment Process
1. **Push to GitHub**: Code in `main` branch triggers deployment
2. **GitHub Actions CI**: Runs lint, type-check, unit tests, one build and the smoke suite; `CI OK` must pass
3. **Vercel Build**: Starts with the push, but production waits for the `CI OK` of the merge commit
4. **Deploy**: Live at `https://www.tlui.de`. If a release hangs, follow the steps for it in `scripts/README.md`

### Performance Notes
- Three.js/WebGL works on Vercel Edge with client-side rendering
- Static images in `public/images/` are automatically optimized by Next.js Image component
- Rate limiting uses in-memory storage (fine for single instance, upgrade to Vercel KV for multi-region)
- Expected build time: 2-3 minutes
- Expected bundle size: ~500KB initial load (gzipped)

### Post-Deployment Verification
1. Test all pages load correctly
2. Verify 3D visualizations work (check WebGL compatibility)
3. Test contact form submission
4. Check images load and optimize properly
5. Test on mobile devices
6. Run Lighthouse audit (expect 90+ scores)

### Troubleshooting
- **Build fails**: Check Vercel logs, ensure Node 20.x
- **Images 404**: Verify images are in `public/` and paths start with `/`
- **3D not rendering**: Check browser WebGL support, console errors
- **API errors**: Check Vercel Functions logs, verify Zod schemas match client

**Detailed deployment guide**: See `DEPLOYMENT.md` for comprehensive instructions

## Common Gotchas

- **Canvas SSR**: Three.js components will error if rendered server-side - always use `'use client'`
- **Framer Motion + Next.js**: Some motion components need `'use client'` even if they seem static
- **Image optimization**: Use Next.js `<Image>` component with `width`/`height` for all images
- **TypeScript strict mode**: Enabled - all props must be typed, no implicit any
- **Path imports**: Always use `@/` prefix (e.g., `@/components/site/SiteNav`) not relative paths
- **Vercel deployments**: Preview deployments work identically to production, test there first
