# Product architecture proposal

- **Status:** Proposed; no provider has been selected and no accounts, admin portal, backend, or consent system have been implemented.
- **Goal:** Grow the existing one-video search into a reliable product while demonstrating model training and sound engineering.
- **Constraints:** One builder; free training resources; Google and email sign-in are desired; hosting choice remains open.

## What exists today

The static website performs keyword search on user-supplied captions in the browser. The unpacked Chrome extension sends the current video URL to the configured site. There is no backend, saved user data, login, admin portal, analytics, or fine-tuned model.

## Proposed architecture

```text
Mobile/desktop browser                    Desktop Chrome extension
  Search, account, privacy controls       Send current video URL
          |                                       |
          +---------------- website --------------+
                            |
            +---------------+-----------------+
            |                                 |
    Local search (current)          Optional authenticated features
                                              |
                               Auth provider + application data store
                                              |
                               Server-enforced access policies
                                              |
                                   Restricted admin operations

Offline training workflow: permitted data -> video-disjoint splits ->
baseline evaluation -> fine-tuning -> held-out evaluation -> model decision
```

This is a target, not a deployed system. The first release should preserve local keyword search without requiring login. Do not send captions to a server, persist them, or use them for training by default; any change needs an explicit product decision, user disclosure, permissions, and a privacy review.

## Infrastructure options

| Option | Benefits | Tradeoffs |
| --- | --- | --- |
| **Managed auth and database, e.g. Supabase** | Google/email auth and PostgreSQL can reduce setup for a solo project; offers a free tier. | Vendor dependency, service quotas, data-processor review, and eventual costs. [Free projects may be paused after inactivity](https://supabase.com/pricing). Provider configuration and Google OAuth credentials still require setup. |
| **Self-hosted backend and database** | More control and experience operating infrastructure. | More work for authentication, updates, backups, monitoring, availability, and security; free hosting is not guaranteed. |

**Recommendation to evaluate:** Start by comparing a managed auth/database prototype with self-hosting before choosing. Do not create a provider account, connect production data, or enable paid services without the owner's decision. Check current provider terms, quotas, email delivery limits, availability, and costs before launch; free tiers are not production reliability guarantees.

Static hosting alone cannot provide trusted server-side admin operations or keep privileged credentials secret. If a hosted provider enforces access through verified tokens and database policies, assess that design carefully; add trusted server-side functions where privileged operations require them.

## Accounts and authorization

- Plan **Google sign-in and email sign-in**. Choose email/password versus passwordless after reviewing provider capabilities, usability, recovery, and delivery limits; do not build a custom identity system.
- Separate development and production settings, users, and credentials. Configure approved OAuth redirect URLs and verify email ownership and account-linking behavior rather than linking accounts just because email strings match.
- Enforce user data ownership on the backend or database, not just in the interface. Deny by default and test unauthenticated, regular-user, and admin access.
- Use a documented, provider-supported session design appropriate to the final deployment. Evaluate token exposure, expiration, logout, CSRF, XSS, and cookie settings before implementation. Never put privileged provider keys in browser code or the repository.
- Add account deletion and export/retention decisions before collecting persistent user content. Define treatment of derived search indexes, logs, backups, and support requests.

## Admin portal

Admin access is a separate, least-privilege role enforced by trusted server-side authorization or equivalent database policies. The first candidate features are operational health and limited account-support actions—not unrestricted access to user transcripts.

Before any admin feature ships, define who can grant/revoke access, protect privileged accounts with appropriate MFA, require server-side authorization for every action, audit sensitive operations without logging secrets or captions, and test that ordinary users cannot invoke them. Admin UI visibility is not an authorization control.

## Cookies and privacy

Inventory actual cookies and browser storage after the auth design is chosen: purpose, duration, provider, and whether each is necessary. Provide clear privacy information and controls appropriate to the product and applicable jurisdictions. Do not enable optional analytics or marketing storage before the appropriate consent mechanism and legal requirements are determined. A banner alone does not establish compliance; obtain qualified advice when needed.

## Reliability and operating practices

- Keep development and production configurations separate; define secrets management, environment setup, and safe rollback.
- Set up automated tests and checks before expanding access. Plan monitoring and alerts without storing raw transcripts or sensitive account data.
- Document backup and restore limitations, operational costs, abuse/rate-limit controls, and an incident response process before promising production reliability.
- Use short-lived branches and pull requests per the [contribution workflow](../../CONTRIBUTING.md#branch-and-pull-request-workflow).

## Decisions required before implementation

1. Select the auth/database approach and confirm acceptable hosting/data-processing terms and budget.
2. Choose email authentication flow, account recovery, and account-linking behavior.
3. Decide exactly what user data is stored, for how long, and how deletion and consent work.
4. Define the first admin actions and role-granting procedure.
5. Decide how semantic inference will run after the [training experiment](training-plan.md) has results and device/cost measurements.
