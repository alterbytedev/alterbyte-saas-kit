# Architecture Overview

## Request Flow

```mermaid
flowchart TB
    subgraph client [Client]
        Browser[Browser]
    end

    subgraph next [Next.js]
        MW[Middleware]
        RH[Route Handler]
        SA[Server Action]
        Layout[Layout]
        Page[Page]
    end

    subgraph server [Server Layer]
        Service[Service]
        Auth[Auth]
        Prisma[Prisma]
    end

    subgraph external [External]
        DB[(PostgreSQL)]
    end

    Browser --> MW
    MW --> Layout
    Layout --> Page
    Page --> RH
    Page --> SA
    RH --> Auth
    SA --> Auth
    Auth --> Service
    RH --> Service
    Service --> Prisma
    Prisma --> DB
```

> The Product Service node represents the demo CRUD service behind the Example Features bundle at `/dashboard/example-features`. Run `npm run remove:examples` to delete it along with the associated APIs and pages once you build your own features.

## Component Hierarchy

```mermaid
flowchart TB
    RootLayout[Root Layout]
    QueryProvider[QueryProvider]
    Toaster[Toaster]

    RootLayout --> QueryProvider
    RootLayout --> Toaster

    subgraph dashboard [Dashboard]
        DashLayout[Dashboard Layout]
        Sidebar[Sidebar]
        Navbar[Navbar]
        Content[Page Content]
    end

    QueryProvider --> DashLayout
    DashLayout --> Sidebar
    DashLayout --> Navbar
    DashLayout --> Content
```

## Auth Flow

```mermaid
sequenceDiagram
    participant User
    participant LoginForm
    participant AuthAction
    participant Lucia
    participant DB

    User->>LoginForm: Submit credentials
    LoginForm->>AuthAction: login(formData)
    AuthAction->>AuthAction: Rate limit check
    AuthAction->>AuthAction: Zod validate
    AuthAction->>DB: Find user by email
    AuthAction->>AuthAction: Argon2 verify
    AuthAction->>Lucia: createSession(userId)
    Lucia->>DB: Create session
    AuthAction->>LoginForm: Set session cookie
    AuthAction->>LoginForm: redirect /dashboard
```

## Data Flow (CRUD)

```mermaid
flowchart LR
    subgraph client [Client]
        ListPage[List Page]
        Form[Form]
        useCrudList[useCrudList]
        useCrudCreate[useCrudCreate]
    end

    subgraph api [API]
        Route[Route Handler]
        withAuth[withAuthAndRateLimit]
    end

    subgraph server [Server]
        Service[Example Product Service]
        Prisma[Prisma]
    end

    ListPage --> useCrudList
    Form --> useCrudCreate
    useCrudList --> Route
    useCrudCreate --> Route
    Route --> withAuth
    withAuth --> Service
    Service --> Prisma
```

## Folder Structure

```
src/
├── app/                 # Routes (App Router)
│   ├── api/             # API route handlers
│   ├── dashboard/       # Protected dashboard pages
│   ├── login/           # Auth pages
│   └── home/            # Landing
├── components/          # React components
│   ├── ui/              # Primitives (shadcn)
│   ├── layout/          # Sidebar, Navbar
│   └── dashboard/       # Domain components
├── lib/
│   ├── server/          # Server-only (auth, prisma, r2, services)
│   ├── validation/      # Zod schemas
│   └── types/           # Shared types
├── hooks/               # React hooks (CRUD, etc.)
└── config/              # Nav, site config
```
