# Next-Generation CLM Platform — Full Implementation Plan

## Strategic Vision (from your blueprint)
Build a **"Category King"** CLM that leapfrogs Ironclad (workflow complexity), Juro (frictionless negotiation), and LinkSquares (analytics) by combining:
- **Agentic AI** — auto-extract obligations, generate tasks, validate clauses
- **Magic Link Negotiation** — zero-login external collaboration
- **Hybrid Intelligence** — Gemini for internal context + Perplexity for external validation
- **Enterprise-Grade** — SOC2, GDPR, multi-tenant, SSO, audit trails

---

## CRITICAL UPDATE: Model Corrections

> **Gemini 1.5 Pro is RETIRED** (all 1.x and 2.0 models retired Jan 2026).
> Must use **Gemini 2.5 Pro** (deep reasoning, 1M+ context) and **Gemini 2.5 Flash** (speed/cost, multimodal).
> Context caching discount: **90%** on Gemini 2.5 (was 75% on 2.0).
> JSON Schema support: Full `$ref`, `anyOf`, `prefixItems`, strict output enforcement.

---

## 1. Technology Stack (Verified January 2026)

| Layer | Technology | Version | Notes |
|-------|-----------|---------|-------|
| **Framework** | Angular | **21.x** | Zoneless by default, Signal Forms (experimental), Vitest |
| **State** | @ngrx/signals | **21.0.1** | Mature SignalStore, withEntities, scoped events (stable) |
| **Styling** | Tailwind CSS | 4.x | Design tokens, utility-first |
| **PDF Viewer** | ngx-extended-pdf-viewer | **25.6+** | Text layer, annotation editing, search API |
| **Rich Text** | TipTap (ProseMirror) | 2.x | Collaborative editing, Angular wrapper |
| **CRDT** | Yjs | 13.x | Real-time collaboration via Firestore provider |
| **Backend** | Firebase | Latest | Firestore, Auth, Storage, Cloud Functions 2nd Gen |
| **AI Primary** | Gemini 2.5 Pro | Latest | 1M+ context, structured output, context caching (90% discount) |
| **AI Fast** | Gemini 2.5 Flash | Latest | Multimodal, task extraction, speed-optimized |
| **AI Research** | Perplexity Sonar Pro | Latest | $3/$15 per 1M tokens, citations, 4000 RPM |
| **E-Signature** | DocuSign + Adobe Sign | REST API v2.1 | OAuth 2.0, webhooks |
| **Email** | SendGrid (Firebase Ext) | — | Transactional emails, Magic Link delivery |
| **Payments** | Stripe | — | Subscriptions, usage metering, customer portal |
| **Deployment** | Vercel | — | Angular SSR for marketing; Firebase Hosting for app |
| **Testing** | Vitest + Playwright | — | Unit (Vitest, Angular 21 default) + E2E (Playwright) |

---

## 2. Project Structure

```
pactly-clm/
├── angular.json
├── package.json
├── tailwind.config.ts
├── vercel.json
├── firebase.json
├── firestore.rules
├── firestore.indexes.json
├── storage.rules
├── .firebaserc
│
├── src/
│   ├── main.ts
│   ├── main.server.ts                     # SSR entry
│   ├── app/
│   │   ├── app.component.ts
│   │   ├── app.config.ts                  # provideZonelessChangeDetection() — default in v21
│   │   ├── app.routes.ts
│   │   │
│   │   ├── core/                          # Singleton services, guards, interceptors
│   │   │   ├── auth/
│   │   │   │   ├── auth.service.ts        # Firebase Auth wrapper
│   │   │   │   ├── auth.guard.ts          # Route guard (internal users)
│   │   │   │   ├── guest.guard.ts         # Route guard (Magic Link guests)
│   │   │   │   ├── role.guard.ts          # RBAC enforcement
│   │   │   │   └── auth.interceptor.ts    # Attach Firebase ID token to API calls
│   │   │   ├── tenant/
│   │   │   │   ├── tenant.service.ts      # Current org context
│   │   │   │   ├── tenant.resolver.ts     # Pre-fetch org data on route
│   │   │   │   └── plan-limit.service.ts  # Enforce plan quotas (AI reviews, e-signs)
│   │   │   ├── realtime/
│   │   │   │   ├── presence.service.ts    # Firebase RTDB presence (onDisconnect)
│   │   │   │   └── yjs-firestore.provider.ts  # Yjs CRDT ↔ Firestore sync
│   │   │   ├── notifications/
│   │   │   │   └── notification.service.ts
│   │   │   └── layout/
│   │   │       ├── shell.component.ts     # App shell (sidebar + topbar + router-outlet)
│   │   │       ├── sidebar.component.ts
│   │   │       └── topbar.component.ts
│   │   │
│   │   ├── features/                      # Lazy-loaded feature routes
│   │   │   │
│   │   │   ├── dashboard/
│   │   │   │   ├── dashboard.routes.ts
│   │   │   │   ├── dashboard.component.ts
│   │   │   │   ├── widgets/
│   │   │   │   │   ├── contracts-summary.component.ts
│   │   │   │   │   ├── deal-velocity.component.ts    # Time-in-stage chart
│   │   │   │   │   ├── risk-heatmap.component.ts     # Org-wide risk matrix
│   │   │   │   │   ├── pending-tasks.component.ts
│   │   │   │   │   └── renewal-alerts.component.ts
│   │   │   │   └── stores/
│   │   │   │       └── dashboard.store.ts             # NgRx Signal Store
│   │   │   │
│   │   │   ├── projects/                  # Legal matters / deals
│   │   │   │   ├── projects.routes.ts
│   │   │   │   ├── project-list.component.ts
│   │   │   │   ├── project-detail.component.ts
│   │   │   │   └── stores/
│   │   │   │       └── projects.store.ts              # withEntities<Project>
│   │   │   │
│   │   │   ├── contracts/
│   │   │   │   ├── contracts.routes.ts
│   │   │   │   ├── contract-list/
│   │   │   │   │   ├── contract-list.component.ts
│   │   │   │   │   └── contract-filters.component.ts
│   │   │   │   ├── contract-detail/
│   │   │   │   │   ├── contract-detail.component.ts
│   │   │   │   │   ├── contract-timeline.component.ts # Status history
│   │   │   │   │   ├── contract-versions.component.ts
│   │   │   │   │   └── contract-chat.component.ts     # "Chat with Contract" via Gemini cache
│   │   │   │   ├── contract-editor/
│   │   │   │   │   ├── contract-editor.component.ts   # TipTap + Yjs collaborative editor
│   │   │   │   │   ├── clause-inserter.component.ts
│   │   │   │   │   ├── suggestion-mode.component.ts   # Accept/Reject guest suggestions
│   │   │   │   │   └── redline-viewer.component.ts    # Diff visualization
│   │   │   │   ├── pdf-viewer/
│   │   │   │   │   ├── pdf-viewer.component.ts        # ngx-extended-pdf-viewer wrapper
│   │   │   │   │   ├── pdf-annotation-layer.component.ts
│   │   │   │   │   └── pdf-text-selector.component.ts
│   │   │   │   └── stores/
│   │   │   │       └── contracts.store.ts             # withEntities<Contract>
│   │   │   │
│   │   │   ├── review/                    # AI-assisted review
│   │   │   │   ├── review.routes.ts
│   │   │   │   ├── review-upload.component.ts
│   │   │   │   ├── review-results/
│   │   │   │   │   ├── review-results.component.ts    # Split view: PDF left, results right
│   │   │   │   │   ├── clause-card.component.ts       # Individual clause analysis
│   │   │   │   │   ├── risk-badge.component.ts
│   │   │   │   │   ├── suggestion-panel.component.ts
│   │   │   │   │   └── source-anchor.component.ts     # Click → PDF scrolls to clause
│   │   │   │   ├── playbooks/
│   │   │   │   │   ├── playbook-list.component.ts
│   │   │   │   │   └── playbook-editor.component.ts   # Rules: clause type → positions → red flags
│   │   │   │   ├── research/
│   │   │   │   │   ├── research-panel.component.ts    # Perplexity "Validate Enforceability"
│   │   │   │   │   └── citation-card.component.ts     # Linked source citations
│   │   │   │   └── stores/
│   │   │   │       └── review.store.ts
│   │   │   │
│   │   │   ├── tasks/                     # Agentic task extraction
│   │   │   │   ├── tasks.routes.ts
│   │   │   │   ├── task-queue.component.ts            # Review Queue: approve AI-generated tasks
│   │   │   │   ├── task-list.component.ts             # "My Tasks" across all projects
│   │   │   │   ├── task-detail.component.ts
│   │   │   │   └── stores/
│   │   │   │       └── tasks.store.ts                 # withEntities<Task>
│   │   │   │
│   │   │   ├── negotiate/                 # Magic Link Negotiation Room
│   │   │   │   ├── negotiate.routes.ts
│   │   │   │   ├── negotiate-room.component.ts        # Full negotiation experience
│   │   │   │   ├── negotiate-sidebar.component.ts     # Comments, suggestions, presence
│   │   │   │   ├── negotiate-toolbar.component.ts
│   │   │   │   └── stores/
│   │   │   │       └── negotiate.store.ts
│   │   │   │
│   │   │   ├── templates/
│   │   │   │   ├── templates.routes.ts
│   │   │   │   ├── template-list.component.ts
│   │   │   │   ├── template-builder/
│   │   │   │   │   ├── template-builder.component.ts  # WYSIWYG + variable placeholders
│   │   │   │   │   ├── variable-editor.component.ts
│   │   │   │   │   └── form-designer.component.ts     # Questionnaire builder
│   │   │   │   ├── clause-library/
│   │   │   │   │   ├── clause-library.component.ts
│   │   │   │   │   └── clause-editor.component.ts     # Standard / aggressive / fallback positions
│   │   │   │   └── stores/
│   │   │   │       └── templates.store.ts
│   │   │   │
│   │   │   ├── workflows/
│   │   │   │   ├── workflows.routes.ts
│   │   │   │   ├── workflow-builder.component.ts      # Visual JSON rules engine builder
│   │   │   │   ├── workflow-canvas.component.ts       # Drag-and-drop step editor
│   │   │   │   ├── approval-queue.component.ts
│   │   │   │   ├── intake-forms/
│   │   │   │   │   ├── intake-form-list.component.ts
│   │   │   │   │   ├── intake-form-builder.component.ts
│   │   │   │   │   └── intake-form-public.component.ts  # Public submission (no login)
│   │   │   │   └── stores/
│   │   │   │       └── workflows.store.ts
│   │   │   │
│   │   │   ├── signatures/
│   │   │   │   ├── signatures.routes.ts
│   │   │   │   ├── signature-request.component.ts     # Send for signing (DocuSign/Adobe)
│   │   │   │   ├── signature-tracker.component.ts     # Track signer status
│   │   │   │   └── stores/
│   │   │   │       └── signatures.store.ts
│   │   │   │
│   │   │   ├── analytics/
│   │   │   │   ├── analytics.routes.ts
│   │   │   │   ├── analytics-dashboard.component.ts   # Deal velocity, bottlenecks
│   │   │   │   ├── risk-heatmap-full.component.ts     # Counterparty × risk matrix
│   │   │   │   ├── report-builder.component.ts
│   │   │   │   └── stores/
│   │   │   │       └── analytics.store.ts
│   │   │   │
│   │   │   ├── settings/
│   │   │   │   ├── settings.routes.ts
│   │   │   │   ├── org-settings.component.ts
│   │   │   │   ├── user-management.component.ts
│   │   │   │   ├── billing.component.ts               # Stripe Customer Portal embed
│   │   │   │   ├── integrations.component.ts          # Slack, Teams, Salesforce, HubSpot
│   │   │   │   ├── api-keys.component.ts
│   │   │   │   ├── sso-config.component.ts            # SAML/OIDC configuration
│   │   │   │   ├── branding.component.ts              # White-label: logo, colors
│   │   │   │   └── data-residency.component.ts        # GDPR region selection
│   │   │   │
│   │   │   └── marketing/                # Public pages (SSR via Vercel)
│   │   │       ├── marketing.routes.ts
│   │   │       ├── landing/
│   │   │       │   ├── landing.component.ts
│   │   │       │   ├── hero.component.ts
│   │   │       │   ├── features-grid.component.ts
│   │   │       │   ├── competitive-comparison.component.ts
│   │   │       │   ├── testimonials.component.ts
│   │   │       │   └── cta-section.component.ts
│   │   │       ├── pricing/
│   │   │       │   └── pricing.component.ts
│   │   │       └── demo-request/
│   │   │           └── demo-request.component.ts
│   │   │
│   │   └── shared/
│   │       ├── components/
│   │       │   ├── data-table.component.ts
│   │       │   ├── file-upload.component.ts
│   │       │   ├── modal.component.ts
│   │       │   ├── toast.service.ts
│   │       │   ├── confirm-dialog.component.ts
│   │       │   ├── search-input.component.ts
│   │       │   ├── status-badge.component.ts
│   │       │   ├── empty-state.component.ts
│   │       │   ├── ai-badge.component.ts              # "Generated by AI" indicator
│   │       │   └── presence-avatars.component.ts      # Online collaborators
│   │       ├── pipes/
│   │       │   ├── relative-time.pipe.ts
│   │       │   └── truncate.pipe.ts
│   │       ├── directives/
│   │       │   ├── click-outside.directive.ts
│   │       │   └── role-visible.directive.ts          # Show/hide by RBAC role
│   │       └── models/
│   │           ├── contract.model.ts
│   │           ├── project.model.ts
│   │           ├── template.model.ts
│   │           ├── clause.model.ts
│   │           ├── user.model.ts
│   │           ├── organization.model.ts
│   │           ├── workflow.model.ts
│   │           ├── playbook.model.ts
│   │           ├── review.model.ts
│   │           ├── task.model.ts
│   │           ├── negotiation.model.ts
│   │           └── signature.model.ts
│   │
│   ├── environments/
│   │   ├── environment.ts
│   │   └── environment.prod.ts
│   ├── styles/
│   │   └── styles.css                     # @tailwind base/components/utilities
│   └── assets/
│
├── functions/                             # Firebase Cloud Functions (2nd Gen, TypeScript)
│   ├── package.json
│   ├── tsconfig.json
│   ├── src/
│   │   ├── index.ts                       # All function exports
│   │   │
│   │   ├── ai/                            # AI Orchestration Layer
│   │   │   ├── gemini.client.ts           # Vertex AI SDK — Gemini 2.5 Pro + Flash
│   │   │   ├── perplexity.client.ts       # Sonar Pro API client
│   │   │   ├── context-cache.ts           # Vertex AI explicit context caching (90% discount)
│   │   │   ├── prompts/
│   │   │   │   ├── review.prompt.ts       # Full contract review system prompt
│   │   │   │   ├── clause-extract.prompt.ts
│   │   │   │   ├── risk-assess.prompt.ts
│   │   │   │   ├── task-extract.prompt.ts # Obligation extraction (JSON Schema constrained)
│   │   │   │   ├── conflict-detect.prompt.ts  # MSA vs SOW conflict detection
│   │   │   │   ├── chat.prompt.ts         # "Chat with Contract" system prompt
│   │   │   │   └── research.prompt.ts     # Perplexity legal research prompt
│   │   │   └── schemas/
│   │   │       ├── review-result.schema.ts    # Zod schema → JSON Schema for Gemini
│   │   │       ├── task-extraction.schema.ts  # Obligation extraction output schema
│   │   │       └── clause-analysis.schema.ts
│   │   │
│   │   ├── documents/                     # Document Processing
│   │   │   ├── parser.ts                  # PDF (pdf-parse) + DOCX (mammoth) → text
│   │   │   ├── generator.ts              # Template → DOCX generation (docx lib)
│   │   │   ├── diff.ts                   # Version diff / redline (diff-match-patch)
│   │   │   └── ocr.ts                    # Google Cloud Vision API for scanned PDFs
│   │   │
│   │   ├── negotiate/                     # Magic Link System
│   │   │   ├── generate-link.ts          # Create hashed negotiation tokens
│   │   │   ├── validate-token.ts         # Validate + exchange for Firebase Custom Token
│   │   │   └── revoke-link.ts            # Invalidate tokens
│   │   │
│   │   ├── workflows/                     # Workflow / Rules Engine
│   │   │   ├── engine.ts                 # JSON rules evaluator
│   │   │   ├── state-machine.ts          # Contract status transitions
│   │   │   ├── triggers.ts              # Firestore triggers for workflow steps
│   │   │   └── notifications.ts         # Email (SendGrid) + Slack + Teams dispatch
│   │   │
│   │   ├── integrations/
│   │   │   ├── docusign/
│   │   │   │   ├── auth.ts              # OAuth 2.0 JWT flow
│   │   │   │   ├── envelopes.ts         # Create/send envelopes
│   │   │   │   └── webhooks.ts          # Connect webhook handler
│   │   │   ├── adobe-sign/
│   │   │   │   └── client.ts
│   │   │   ├── slack/
│   │   │   │   └── notifications.ts     # Incoming webhooks + OAuth app
│   │   │   ├── teams/
│   │   │   │   └── notifications.ts
│   │   │   ├── salesforce/
│   │   │   │   └── sync.ts             # Contract ↔ Opportunity sync
│   │   │   └── hubspot/
│   │   │       └── sync.ts             # Contract ↔ Deal sync
│   │   │
│   │   ├── api/                          # Public REST API
│   │   │   ├── middleware.ts            # API key validation, rate limiting
│   │   │   ├── contracts.api.ts
│   │   │   ├── templates.api.ts
│   │   │   └── webhooks-outgoing.ts     # Dispatch events to customer webhooks
│   │   │
│   │   ├── billing/                      # Stripe Integration
│   │   │   ├── checkout.ts              # Create Checkout Session
│   │   │   ├── portal.ts               # Customer Portal session
│   │   │   ├── webhooks.ts             # invoice.paid, subscription.updated, etc.
│   │   │   └── metering.ts             # Usage tracking: AI reviews, e-signs
│   │   │
│   │   ├── scheduled/                    # Cron Jobs (Cloud Scheduler)
│   │   │   ├── renewal-reminders.ts     # Daily: check approaching renewals
│   │   │   ├── usage-reset.ts          # Monthly: reset AI/e-sign quotas
│   │   │   ├── cache-cleanup.ts        # Expire stale Gemini context caches
│   │   │   └── audit-archive.ts        # Monthly: archive old audit logs to Storage
│   │   │
│   │   ├── auth/                         # Auth Triggers
│   │   │   ├── on-create.ts            # Set custom claims {orgId, role} on user creation
│   │   │   └── on-delete.ts            # Cleanup user data
│   │   │
│   │   └── audit/
│   │       └── logger.ts               # Firestore onWrite trigger → immutable audit_logs
│   │
│   └── test/
│       ├── ai/
│       ├── negotiate/
│       ├── workflows/
│       └── billing/
│
└── e2e/
    ├── playwright.config.ts
    └── specs/
        ├── auth.spec.ts
        ├── contract-crud.spec.ts
        ├── ai-review.spec.ts
        ├── magic-link.spec.ts
        └── workflow.spec.ts
```

---

## 3. Firestore Schema (Hierarchical Multi-Tenant)

```
organizations/{orgId}
  ├── name: string
  ├── plan: 'essentials' | 'growth' | 'ultimate' | 'enterprise'
  ├── billingEmail: string
  ├── stripeCustomerId: string
  ├── stripeSubscriptionId: string
  ├── settings: {
  │     branding: { logo: string, primaryColor: string, companyName: string }
  │     sso: { enabled: boolean, provider: 'saml' | 'oidc', entityId: string, cert: string }
  │     dataRegion: 'us-central1' | 'europe-west3' | 'asia-east1'
  │     defaultAiModel: 'gemini-2.5-pro' | 'gemini-2.5-flash'
  │   }
  ├── limits: {
  │     smartTemplates: number          // 3 / 12 / 30 / unlimited
  │     aiReviewsPerMonth: number       // 10 / 50 / 100 / unlimited
  │     eSignPerMonth: number           // 10 / 50 / 100 / unlimited
  │     researchCredits: number         // Perplexity token bucket
  │   }
  ├── usage: {
  │     aiReviewsUsed: number
  │     eSignUsed: number
  │     researchCreditsUsed: number
  │     currentPeriodStart: timestamp
  │   }
  ├── createdAt: timestamp
  └── updatedAt: timestamp

organizations/{orgId}/members/{userId}
  ├── email: string
  ├── displayName: string
  ├── photoURL: string
  ├── role: 'owner' | 'admin' | 'legal' | 'business' | 'viewer'
  ├── department: string
  ├── status: 'active' | 'invited' | 'disabled'
  ├── lastLogin: timestamp
  └── joinedAt: timestamp

organizations/{orgId}/projects/{projectId}
  ├── name: string
  ├── status: 'active' | 'closed' | 'archived'
  ├── counterpartyName: string
  ├── dealValue: { amount: number, currency: string }
  ├── type: string                     // M&A, Vendor, Employment, NDA, etc.
  ├── tags: string[]
  ├── ownerId: string
  ├── lastActivity: timestamp
  └── createdAt: timestamp

organizations/{orgId}/projects/{projectId}/contracts/{contractId}
  ├── title: string
  ├── status: 'draft' | 'internal_review' | 'negotiation' | 'approval' | 'signing' | 'active' | 'expired' | 'terminated'
  ├── statusHistory: [{ status: string, changedBy: string, at: timestamp }]
  ├── type: string
  ├── parties: [{ name: string, email: string, role: 'party' | 'counterparty' }]
  ├── currentVersionId: string
  ├── lockStatus: 'unlocked' | 'locked_by_guest' | 'locked_by_internal'
  ├── lockedBy: string | null
  ├── templateId: string | null
  ├── workflowId: string | null
  ├── riskScore: number                // 0-100, set by Gemini
  ├── geminiCacheId: string | null     // Vertex AI context cache reference
  ├── dates: {
  │     effectiveDate: timestamp
  │     expirationDate: timestamp
  │     renewalDate: timestamp
  │     signedDate: timestamp
  │   }
  ├── renewal: {
  │     autoRenew: boolean
  │     noticePeriodDays: number
  │     reminderSent: boolean
  │   }
  ├── signerStatus: Record<string, 'pending' | 'sent' | 'viewed' | 'signed' | 'declined'>
  ├── assignedTo: string
  ├── createdBy: string
  ├── createdAt: timestamp
  └── updatedAt: timestamp

organizations/{orgId}/projects/{projectId}/contracts/{contractId}/versions/{versionId}
  ├── versionNumber: number
  ├── fileUrl: string                  // Cloud Storage path
  ├── fileName: string
  ├── fileType: 'pdf' | 'docx' | 'html'
  ├── fileSize: number
  ├── extractedText: string            // Parsed text (for AI context)
  ├── uploadedBy: string
  ├── changes: string
  ├── diffHtml: string | null          // Diff from previous version
  └── createdAt: timestamp

organizations/{orgId}/projects/{projectId}/contracts/{contractId}/annotations/{annotationId}
  ├── type: 'comment' | 'suggestion' | 'highlight' | 'redline'
  ├── content: string
  ├── authorId: string
  ├── authorEmail: string
  ├── authorRole: 'internal' | 'guest'
  ├── status: 'open' | 'resolved' | 'accepted' | 'rejected'
  ├── pageNumber: number               // For PDF annotations
  ├── coordinates: {                   // Normalized 0.0-1.0
  │     x: number, y: number, width: number, height: number
  │   }
  ├── textRange: { start: number, end: number }  // For text editor annotations
  └── createdAt: timestamp

organizations/{orgId}/projects/{projectId}/contracts/{contractId}/reviews/{reviewId}
  ├── versionId: string
  ├── aiModel: string                  // 'gemini-2.5-pro' | 'gemini-2.5-flash'
  ├── status: 'processing' | 'completed' | 'failed'
  ├── playbookId: string | null
  ├── results: {
  │     overallRisk: 'low' | 'medium' | 'high' | 'critical'
  │     riskScore: number              // 0-100
  │     clauses: [{
  │       text: string
  │       verbatimClause: string
  │       type: string
  │       risk: 'low' | 'medium' | 'high' | 'critical'
  │       issues: string[]
  │       suggestions: string[]
  │       playbookPosition: string | null
  │       pageNumber: number
  │       textSnippet: string          // For PDF anchoring
  │     }]
  │     summary: string
  │     keyTerms: [{ term: string, value: string }]
  │     missingClauses: string[]
  │     conflicts: [{ clause: string, conflictsWith: string, details: string }]
  │   }
  ├── tokenUsage: { input: number, output: number, cached: number }
  ├── costUsd: number
  ├── requestedBy: string
  └── createdAt: timestamp

organizations/{orgId}/tasks/{taskId}
  NOTE: Tasks at org level (not nested in projects) for global "My Tasks" query
  ├── projectId: string
  ├── contractId: string
  ├── source: 'manual' | 'ai_extracted' | 'workflow'
  ├── status: 'draft' | 'pending' | 'in_progress' | 'completed' | 'overdue'
  ├── summary: string
  ├── verbatimClause: string           // Source text from contract
  ├── obligationType: 'deliverable' | 'payment' | 'renewal' | 'notice' | 'compliance' | 'custom'
  ├── dueDateLogic: string             // e.g. "30 days after Effective Date"
  ├── dueDate: timestamp | null        // Calculated absolute date
  ├── assigneeRole: string
  ├── assigneeId: string | null
  ├── riskLevel: 'low' | 'medium' | 'high'
  ├── approvedBy: string | null        // Human-in-the-loop approval
  ├── approvedAt: timestamp | null
  ├── createdBy: string
  └── createdAt: timestamp

organizations/{orgId}/templates/{templateId}
  ├── name: string
  ├── description: string
  ├── category: string
  ├── content: string                  # Rich text (TipTap JSON or HTML)
  ├── variables: [{
  │     key: string
  │     label: string
  │     type: 'text' | 'date' | 'number' | 'select' | 'party' | 'currency'
  │     required: boolean
  │     options: string[]
  │     defaultValue: any
  │   }]
  ├── formConfig: {
  │     pages: [{ title: string, description: string, fields: string[] }]
  │   }
  ├── clauseIds: string[]
  ├── isActive: boolean
  ├── createdBy: string
  └── createdAt: timestamp

organizations/{orgId}/clauses/{clauseId}
  ├── title: string
  ├── category: string
  ├── positions: [{
  │     label: 'standard' | 'aggressive' | 'fallback'
  │     content: string
  │   }]
  ├── tags: string[]
  ├── usageCount: number
  ├── createdBy: string
  └── createdAt: timestamp

organizations/{orgId}/playbooks/{playbookId}
  ├── name: string
  ├── description: string
  ├── contractType: string
  ├── rules: [{
  │     clauseType: string
  │     standardPosition: string
  │     fallbackPositions: string[]
  │     redFlags: string[]
  │     riskLevel: 'low' | 'medium' | 'high' | 'critical'
  │     guidance: string
  │   }]
  ├── createdBy: string
  └── createdAt: timestamp

organizations/{orgId}/workflows/{workflowId}
  NOTE: JSON-based rules engine (Ironclad-style configurability)
  ├── name: string
  ├── triggerType: 'manual' | 'intake' | 'status_change' | 'condition'
  ├── conditions: [{                   # Conditional routing
  │     field: string                  # e.g. 'contract.value.amount'
  │     operator: 'gt' | 'lt' | 'eq' | 'contains' | 'in'
  │     value: any
  │   }]
  ├── steps: [{
  │     order: number
  │     type: 'approval' | 'review' | 'notification' | 'signature' | 'ai_review'
  │     assigneeRole: string | null
  │     assigneeId: string | null
  │     conditions: object | null      # Step-level conditions
  │     escalateAfterDays: number | null
  │   }]
  ├── isActive: boolean
  └── createdAt: timestamp

organizations/{orgId}/intakeForms/{formId}
  ├── name: string
  ├── fields: [{ key, label, type, required, options }]
  ├── targetWorkflowId: string | null
  ├── targetTemplateId: string | null
  ├── isPublic: boolean
  └── createdAt: timestamp

organizations/{orgId}/intakeSubmissions/{submissionId}
  ├── formId: string
  ├── data: Record<string, any>
  ├── submittedBy: string
  ├── status: 'pending' | 'in_progress' | 'completed' | 'rejected'
  ├── contractId: string | null
  └── createdAt: timestamp

organizations/{orgId}/signatures/{signatureId}
  ├── contractId: string
  ├── provider: 'docusign' | 'adobesign'
  ├── externalId: string
  ├── status: 'sent' | 'viewed' | 'signed' | 'declined' | 'voided'
  ├── signers: [{ email, name, status, signedAt }]
  ├── requestedBy: string
  └── createdAt: timestamp

organizations/{orgId}/integrations/{integrationId}
  ├── type: 'slack' | 'teams' | 'salesforce' | 'hubspot' | 'docusign' | 'adobesign'
  ├── status: 'active' | 'disconnected'
  ├── config: Record<string, any>      # Encrypted OAuth tokens, channel IDs
  └── connectedAt: timestamp

organizations/{orgId}/apiKeys/{keyId}
  ├── name: string
  ├── hashedKey: string                # bcrypt hash
  ├── prefix: string                   # First 8 chars for display
  ├── permissions: string[]
  ├── lastUsedAt: timestamp
  ├── expiresAt: timestamp | null
  └── createdAt: timestamp

organizations/{orgId}/webhooks/{webhookId}
  ├── url: string
  ├── events: string[]
  ├── secret: string                   # HMAC signing secret
  ├── isActive: boolean
  └── createdAt: timestamp

organizations/{orgId}/auditLog/{logId}
  NOTE: Immutable — no update/delete rules
  ├── action: string                   # 'contract.created', 'review.completed', etc.
  ├── entityType: string
  ├── entityId: string
  ├── userId: string
  ├── userEmail: string
  ├── details: Record<string, any>
  ├── ip: string
  └── createdAt: timestamp

--- Top-level collections ---

negotiation_tokens/{tokenHash}
  NOTE: SHA-256 hash of raw token as document ID
  ├── contractId: string
  ├── orgId: string
  ├── projectId: string
  ├── guestEmail: string
  ├── permissions: ('comment' | 'suggest' | 'view')[]
  ├── expiry: timestamp
  ├── createdBy: string
  ├── revoked: boolean
  └── createdAt: timestamp

research_cache/{cacheKey}
  NOTE: Cache Perplexity results for common clause validations
  ├── query: string
  ├── jurisdiction: string
  ├── result: { finding: string, citations: [{title, url}], risk: string }
  ├── expiresAt: timestamp
  └── createdAt: timestamp
```

---

## 4. AI Architecture

### 4.1 Dual-Model Orchestration

```
┌─────────────────────────────────────────────────────────────────┐
│                    Angular Frontend                              │
│  Upload → callable fn  |  "Chat" → callable fn  |  Research →   │
└────────┬───────────────┴────────────┬────────────┴──────┬───────┘
         │                            │                    │
         ▼                            ▼                    ▼
┌──────────────────┐  ┌────────────────────┐  ┌───────────────────┐
│  reviewContract  │  │  chatWithContract  │  │ validateClause    │
│  (Cloud Fn)      │  │  (Cloud Fn)        │  │ (Cloud Fn)        │
│                  │  │                    │  │                   │
│ 1. Check quota   │  │ 1. Load cache_id   │  │ 1. Check research │
│ 2. Download file │  │ 2. Send user query │  │    cache          │
│ 3. Parse → text  │  │    + cache_id      │  │ 2. If miss: call  │
│ 4. Create cache  │  │ 3. Return answer   │  │    Perplexity     │
│ 5. Send to       │  │                    │  │    Sonar Pro      │
│    Gemini 2.5    │  │ Cost: ~10% of full │  │ 3. Cache result   │
│    Pro           │  │ context (cached)   │  │ 4. Return with    │
│ 6. Structured    │  │                    │  │    citations      │
│    JSON output   │  └────────────────────┘  └───────────────────┘
│ 7. Store results │
│ 8. Update quota  │
└──────────────────┘

┌─────────────────────────────────────────────────────────────────┐
│              onFileUpload (Storage Trigger)                      │
│                                                                  │
│  1. google.storage.object.finalize                              │
│  2. Parse PDF/DOCX → text                                       │
│  3. Send to Gemini 2.5 Flash (fast, multimodal)                 │
│  4. JSON Schema constrained output:                              │
│     { summary, verbatimClause, obligationType,                   │
│       dueDateLogic, assigneeRole, riskLevel }[]                  │
│  5. Write draft tasks to organizations/{orgId}/tasks            │
│  6. Calculate absolute dates from contract metadata              │
│  7. Notify assignees                                             │
└─────────────────────────────────────────────────────────────────┘
```

### 4.2 Context Caching Strategy (Gemini 2.5)

```
Upload contract → Cloud Function:
  1. Parse document → text (50K+ tokens typical)
  2. Create explicit cache:
     vertexai.cacheManager.create({
       model: 'gemini-2.5-pro',
       contents: [{ role: 'user', parts: [{ text: fullContractText }] }],
       ttl: '3600s'  // 1 hour default, extend on activity
     })
  3. Store cache.name in contract document (geminiCacheId field)
  4. Subsequent queries reference cache → 90% input token discount

Cost example (100-page MSA ≈ 200K tokens):
  - First query:  $2.50 (full input) + $10.00 (output) = $12.50
  - Cached query: $0.25 (90% off) + $10.00 (output) = $10.25
  - Storage:      ~$1/hour for 200K cached tokens
```

### 4.3 Perplexity Research Agent

```
User highlights clause → clicks "Validate Enforceability"
  → Cloud Function:
    1. Check research_cache for matching query + jurisdiction
    2. If cache hit (< 24h old) → return cached result
    3. If cache miss → call Perplexity Sonar Pro:
       POST https://api.perplexity.ai/chat/completions
       {
         model: "sonar-pro",
         messages: [{
           role: "system",
           content: "You are a legal research assistant. Provide recent case law and statutes..."
         }, {
           role: "user",
           content: "Analyze enforceability of this clause in [jurisdiction]: [clause text]"
         }],
         search_context_size: "high",
         return_citations: true
       }
    4. Parse response with inline citations
    5. Cache result in research_cache
    6. Return structured { finding, citations[], riskAssessment }
```

---

## 5. Magic Link Negotiation System

### 5.1 Token Flow

```
Internal User clicks "Invite to Negotiate"
  → Cloud Function generateNegotiationLink:
    1. Generate 32-byte crypto random token
    2. Hash with SHA-256
    3. Store hash in negotiation_tokens/{hash}
    4. Send raw token in URL via SendGrid email
    5. URL: https://app.domain.ai/negotiate?token=<raw_token>

Guest clicks link
  → Angular route detects ?token param
  → Cloud Function validateNegotiationToken:
    1. SHA-256 hash the incoming token
    2. Lookup negotiation_tokens/{hash}
    3. Verify: not expired, not revoked
    4. Generate deterministic UID: `guest_${SHA256(guestEmail)}`
    5. Create Firebase Custom Auth Token:
       admin.auth().createCustomToken(uid, {
         role: 'guest',
         orgId: doc.orgId,
         allowedContractId: doc.contractId,
         permissions: doc.permissions
       })
    6. Return customToken to client
  → Angular: signInWithCustomToken(customToken)
  → Guest sees Negotiation Room (contract + sidebar)
```

### 5.2 Firestore Security Rules

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // Helper: Internal user belongs to org
    function isOrgMember(orgId) {
      return request.auth != null
          && request.auth.token.orgId == orgId
          && request.auth.token.role != 'guest';
    }

    // Helper: User has minimum role
    function hasRole(orgId, minRole) {
      let roles = ['viewer', 'business', 'legal', 'admin', 'owner'];
      return isOrgMember(orgId)
          && roles.indexOf(request.auth.token.role) >= roles.indexOf(minRole);
    }

    // Helper: Authorized guest for specific contract
    function isAuthorizedGuest(contractId) {
      return request.auth != null
          && request.auth.token.role == 'guest'
          && request.auth.token.allowedContractId == contractId;
    }

    // Organizations
    match /organizations/{orgId} {
      allow read: if isOrgMember(orgId);
      allow write: if hasRole(orgId, 'admin');

      // Members
      match /members/{userId} {
        allow read: if isOrgMember(orgId);
        allow write: if hasRole(orgId, 'admin');
      }

      // Projects
      match /projects/{projectId} {
        allow read: if isOrgMember(orgId);
        allow create: if hasRole(orgId, 'legal');
        allow update, delete: if hasRole(orgId, 'admin');

        // Contracts
        match /contracts/{contractId} {
          allow read: if isOrgMember(orgId) || isAuthorizedGuest(contractId);
          allow create: if hasRole(orgId, 'legal');
          allow update: if hasRole(orgId, 'legal');
          // Guests cannot modify contract directly

          // Versions (immutable after create)
          match /versions/{versionId} {
            allow read: if isOrgMember(orgId) || isAuthorizedGuest(contractId);
            allow create: if hasRole(orgId, 'legal');
          }

          // Annotations (guests can comment/suggest)
          match /annotations/{annotationId} {
            allow read: if isOrgMember(orgId) || isAuthorizedGuest(contractId);
            allow create: if isOrgMember(orgId)
                          || (isAuthorizedGuest(contractId)
                              && request.resource.data.authorEmail == request.auth.token.email
                              && request.resource.data.type in ['comment', 'suggestion']);
            allow update: if request.auth.uid == resource.data.authorId;
          }

          // Reviews (internal only)
          match /reviews/{reviewId} {
            allow read: if isOrgMember(orgId);
            allow create: if hasRole(orgId, 'legal');
          }
        }
      }

      // Tasks (org-level for global queries)
      match /tasks/{taskId} {
        allow read: if isOrgMember(orgId);
        allow create: if isOrgMember(orgId);
        allow update: if isOrgMember(orgId);
      }

      // Templates, Clauses, Playbooks, Workflows
      match /{collection}/{docId} {
        allow read: if isOrgMember(orgId)
                    && collection in ['templates', 'clauses', 'playbooks', 'workflows',
                                      'intakeForms', 'signatures', 'integrations'];
        allow write: if hasRole(orgId, 'legal')
                     && collection in ['templates', 'clauses', 'playbooks', 'workflows',
                                       'intakeForms', 'signatures', 'integrations'];
      }

      // Audit Log (immutable — no update, no delete)
      match /auditLog/{logId} {
        allow read: if hasRole(orgId, 'admin');
        allow create: if false; // Only Cloud Functions write audit logs
      }

      // API Keys, Webhooks (admin only)
      match /apiKeys/{keyId} {
        allow read, write: if hasRole(orgId, 'admin');
      }
      match /webhooks/{webhookId} {
        allow read, write: if hasRole(orgId, 'admin');
      }
    }

    // Negotiation tokens (Cloud Functions only)
    match /negotiation_tokens/{tokenHash} {
      allow read, write: if false; // Server-side only
    }

    // Research cache (Cloud Functions only)
    match /research_cache/{cacheKey} {
      allow read, write: if false;
    }
  }
}
```

---

## 6. Real-Time Collaboration Architecture

### Approach: Yjs CRDT + Firestore

```
TipTap Editor (Angular)
    ↕ Yjs (CRDT)
    ↕ y-firestore provider
    ↕ Firestore document (sub-collection for CRDT updates)

Presence:
    Firebase Realtime Database (RTDB)
    - /presence/{contractId}/{userId}: { name, color, cursor, lastSeen }
    - onDisconnect().remove() for graceful cleanup

Suggestion Mode (Guest):
    - Guest edits → Yjs marks as "provisional" with guest metadata
    - Internal user sees colored suggestions
    - Accept → merge into canonical; Reject → revert
```

---

## 7. Implementation Phases

### Phase 1: Secure Repository + Auth (Foundation)
**Deliverable**: Users can sign up, create an org, upload/view PDFs, organize into projects.

- [ ] Angular 21 project scaffold (`ng new --zoneless --ssr`)
- [ ] Tailwind CSS 4 setup
- [ ] Firebase project setup (Firestore, Auth, Storage, Functions)
- [ ] Core layout (shell, sidebar, topbar) with Tailwind
- [ ] Firebase Auth: email/password + Google sign-in
- [ ] Multi-tenant: org creation, user invitation, custom claims
- [ ] Firestore security rules (tenant isolation)
- [ ] Shared components: data-table, file-upload, modal, toast, confirm-dialog
- [ ] Projects CRUD (list, create, detail)
- [ ] Contracts CRUD (list, create, detail, search/filter)
- [ ] File upload to Cloud Storage + version history
- [ ] PDF viewer integration (ngx-extended-pdf-viewer)
- [ ] Marketing landing page + pricing page (SSR via Vercel)
- [ ] Vercel deployment config

### Phase 2: Collaboration Engine (Magic Link + Real-Time)
**Deliverable**: External guests access contracts via link and collaborate.

- [ ] Magic Link token generation Cloud Function
- [ ] Token validation + Firebase Custom Token exchange
- [ ] Guest authentication flow in Angular (token → signInWithCustomToken)
- [ ] Negotiation Room UI (contract viewer + sidebar)
- [ ] TipTap rich text editor integration
- [ ] Yjs CRDT + Firestore provider for real-time collaboration
- [ ] RTDB presence system (online avatars, cursors)
- [ ] Annotation system (comments, suggestions, highlights)
- [ ] Suggestion mode: provisional edits, accept/reject UI
- [ ] SendGrid email integration for link delivery
- [ ] Guest permission enforcement (Firestore rules)

### Phase 3: Intelligence Layer (AI Core)
**Deliverable**: Upload a PDF → auto-extract obligations → AI review with risk scoring.

- [ ] Vertex AI SDK setup (Gemini 2.5 Pro + Flash)
- [ ] Document parser (PDF via pdf-parse, DOCX via mammoth)
- [ ] Context caching implementation (explicit caching, 90% discount)
- [ ] AI review pipeline: clause extraction → risk assessment → suggestions
- [ ] Structured JSON output via Zod schemas → Gemini JSON Schema mode
- [ ] Review results UI (split view: PDF left, results right)
- [ ] Clause cards with risk badges + source anchoring (click → PDF scroll)
- [ ] Playbook system (create, edit, apply to reviews)
- [ ] Agentic task extraction (onFileUpload trigger → Gemini Flash)
- [ ] Task review queue (approve/reject AI-generated tasks)
- [ ] "Chat with Contract" feature (cached context queries)
- [ ] Perplexity Sonar Pro integration ("Validate Enforceability")
- [ ] Research results caching in Firestore
- [ ] Citation cards with source links
- [ ] Usage tracking + quota enforcement per plan
- [ ] MSA vs SOW conflict detection
- [ ] "Generated by AI" badge on all AI outputs

### Phase 4: Templates, Workflows & Signatures
**Deliverable**: Full contract lifecycle from intake to signature.

- [ ] Template builder (TipTap + variable placeholders)
- [ ] Variable editor (types: text, date, number, select, party, currency)
- [ ] Form designer (multi-page questionnaire)
- [ ] Contract generation from template + form submission
- [ ] Clause library (CRUD, categories, positions: standard/aggressive/fallback)
- [ ] Workflow builder UI (visual step editor, conditional routing)
- [ ] JSON rules engine (evaluate contract metadata against conditions)
- [ ] State machine for contract status transitions
- [ ] Approval queue (pending approvals, approve/reject with comments)
- [ ] Intake form builder + public submission endpoint
- [ ] DocuSign OAuth integration + envelope creation
- [ ] Adobe Sign integration
- [ ] Signature status tracking + webhook handlers
- [ ] Notification engine: email + in-app + Slack + Teams
- [ ] Renewal reminder scheduled function
- [ ] Redline/diff viewer (diff-match-patch between versions)

### Phase 5: Integrations, Analytics & Enterprise Hardening
**Deliverable**: Production-ready platform with integrations and compliance.

- [ ] Salesforce sync (contracts ↔ opportunities)
- [ ] HubSpot sync (contracts ↔ deals)
- [ ] Public REST API (Express on Cloud Functions)
- [ ] API key management (hashed, rotation, rate limiting)
- [ ] Outgoing webhook system (event dispatch to customer URLs)
- [ ] Analytics dashboard (Chart.js / D3)
- [ ] Deal velocity metrics (time-in-stage tracking)
- [ ] Risk heatmap (counterparty × contract type × risk score)
- [ ] Custom report builder
- [ ] Stripe integration (Checkout, Customer Portal, usage metering)
- [ ] SSO/SAML configuration (Firebase Auth SAML provider)
- [ ] Audit log viewer (immutable logs, admin-only)
- [ ] White-label settings (branding: logo, colors, custom domain)
- [ ] Data residency configuration (GDPR region selection)
- [ ] RBAC refinement + role-visible directive
- [ ] Cold start optimization (min instances on Cloud Functions)
- [ ] Firestore compound indexes for analytics queries
- [ ] Firestore Data Bundles for dashboard preloading
- [ ] Playwright E2E test suite
- [ ] Security audit + CSP headers

---

## 8. Pricing Tiers (Matching Pactly + Differentiators)

| Feature | Essentials | Growth | Ultimate | Enterprise |
|---------|-----------|--------|----------|-----------|
| Price | $99/user/mo | $139/user/mo | $179/user/mo | Custom |
| Min Users | 1 | 5 | 10 | Custom |
| Smart Templates | 3 | 12 | 30 | Unlimited |
| AI Reviews/mo | 10 | 50 | 100 | Unlimited |
| E-Sign Requests/mo | 10 | 50 | 100 | Unlimited |
| Perplexity Research | -- | 20/mo | 50/mo | Unlimited |
| Chat with Contract | -- | Yes | Yes | Yes |
| Magic Link Negotiation | Yes | Yes | Yes | Yes |
| Playbooks | -- | Yes | Yes | Yes |
| Workflows | -- | Yes | Yes | Yes |
| Task Auto-Extraction | -- | Yes | Yes | Yes |
| Salesforce/HubSpot | -- | Yes | Yes | Yes |
| SSO/SAML | -- | -- | Yes | Yes |
| Audit Log | -- | Yes | Yes | Yes |
| API Access | -- | -- | Yes | Yes |
| White-Label | -- | -- | -- | Yes |
| Data Residency | -- | -- | Yes | Yes |
| SLA | 99% | 99% | 99.9% | 99.99% |

---

## 9. Verification Plan

1. **Auth flow**: Sign up → create org → invite user → verify custom claims in Firestore
2. **PDF upload**: Upload PDF → verify in Cloud Storage → view in ngx-extended-pdf-viewer
3. **Magic Link**: Send invite → guest clicks link → verify guest sees Negotiation Room
4. **Real-time collab**: Two browser tabs → verify Yjs sync + presence avatars
5. **AI Review**: Upload contract → trigger review → verify structured results in Firestore
6. **Task extraction**: Upload PDF → verify draft tasks in org/tasks collection
7. **Chat with Contract**: Ask question → verify context cache hit (check tokenUsage.cached > 0)
8. **Perplexity research**: Highlight clause → "Validate" → verify citations returned
9. **Workflow**: Create workflow → submit intake → verify approval queue populated
10. **E-Signature**: Send via DocuSign sandbox → verify webhook updates signer status
11. **Analytics**: Create 5+ contracts → verify deal velocity chart renders
12. **Security rules**: Run `firebase emulators:start` → test tenant isolation, guest restrictions
13. **E2E**: Run Playwright suite: auth, CRUD, AI review, Magic Link, workflow
14. **SSR**: Verify marketing pages render server-side on Vercel (view source)
