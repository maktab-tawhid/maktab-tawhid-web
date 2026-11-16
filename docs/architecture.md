# Application architecture

The application is a single TanStack Start package organized by feature. A monorepo is intentionally deferred until there is more than one independently deployable application or package.

## Dependency direction

```text
routes -> modules -> server/db adapters
            |
            -> shared lib and UI primitives
```

- `src/routes` owns URLs, route loaders, metadata, and page composition.
- `src/modules` owns domain types, validation, policies, server functions, and feature UI.
- `src/components/ui` owns generated shadcn/ui primitives.
- `src/db` owns PostgreSQL schemas, database clients, and migration integration.
- `src/server` owns environment validation and server-only infrastructure adapters.
- `src/lib` contains dependency-free helpers.

Routes may import modules. Modules must not import routes. Cross-module behavior is exposed through explicit exports rather than internal file imports.

## Server boundaries

Files ending in `.server.ts` are server-only. Browser-facing components must import server functions rather than server implementations. Every server function must use a Zod validator at its network boundary.

Database and object-storage clients are created lazily. This keeps secrets out of browser bundles and allows builds and UI-only tests to run without live infrastructure.

## Deferred decisions

Authentication, session storage, CMS entities, publication state machines, and media metadata tables will be designed with their feature requirements. The access module deliberately exposes provider-neutral roles and permissions so a future authentication adapter can be added without rewriting authorization policy.
