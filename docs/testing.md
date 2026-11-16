# Testing strategy

## Unit tests

Vitest covers authorization policy, environment parsing, storage validation and configuration, and stable health/foundation response contracts. Infrastructure clients are tested through pure configuration builders without network access.

## Browser tests

Playwright verifies server rendering, hydration, `fa-AF`/RTL document metadata, typography, logical alignment, keyboard access, and desktop/mobile layouts in Chromium.

The browser fixture layer is prepared for future authenticated actors, database cleanup, object storage, and publishing workflows. Those scenarios will be added with the real CMS features rather than simulated in the foundation.

## Continuous integration

GitHub Actions runs Biome, TypeScript, Vitest, a production build, the baseline migration against PostgreSQL, and Playwright. Reports are uploaded when browser tests fail.
