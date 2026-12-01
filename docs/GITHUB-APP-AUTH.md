# Repository-scoped GitHub authentication decision

Reviewed 2026-12-01 against [GitHub App user tokens](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-user-access-token-for-a-github-app) and [App versus OAuth authentication](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/differences-between-github-apps-and-oauth-apps).

The implemented option remains an optional fine-grained personal access token restricted to the selected repository, with Contents read/write and optional Pull requests read/write. Metadata is read-only. Storage is trusted session memory; browser exit/disconnect clears GitCat's copy. GitHub 401 clears an invalid session credential; reconnecting revokes pending approval and requires fresh material review. Local tracking requires no token. No Administration permission is requested.

A GitHub App installation token is repository-scoped and time-limited, but minting it uses a private key/JWT. Bundling that private key or a client secret in an extension is unacceptable. A server-side installation-token broker would introduce a backend, operational secrets and a different privacy boundary; it has not been added to this backend-free evaluation build.

GitHub documents a device authorization flow for App user tokens, with device flow enabled on an actual registered App. This is a possible public-client investigation, not an implemented login button. It needs an owner-controlled App registration/client ID, repository installation, current browser/public-client eligibility review, rate/expiry/refresh tests, revocation semantics and an independently verified exact-write flow. User token access is constrained by both installation and user access; it must not be advertised as an installation token.

Decision: retain the working least-privilege optional PAT flow. No fake OAuth consent screen, embedded secret, unregistered client ID or placeholder exchange endpoint is shipped. New authentication will not silently preserve old approvals for a different token/account/repository.
