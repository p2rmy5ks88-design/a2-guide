# Online Features Implementation Plan

**Goal:** Deliver ranked Duel, weekend competition and private friends/crews in three PRs.
**Architecture:** Extend competition service and protected skylineV2 ETag transactions; reuse authoritative lc-engine and live browser rendering.
**Spec:** ../specs/2026-12-11-online-features-design.md
**Constraints:** purchases off; no wallet/Apple/skylinePlayer/native changes; no rules weakening; source hash repinned after game.html changes; squash only after Stability gate.

- [ ] Ranked: production-adapter tests for skill pairing, conflicting transactions, reconnect/cancel, draw, idempotent settlement. Implement ranked-duel.cjs and wire living-city-service/client. Add ranked browser test to stability workflow. Verify existing online/gameplay/save tests, build, prepare, PR and CI.
- [ ] Tournament: test UTC boundaries, replay/rematch/daily limits, immutable winners and cosmetic claim. Add tournament server module/routes and browser view. Wire only authoritative result settlement. Browser check and second PR.
- [ ] Friends/crews: test private codes, reciprocal requests, blocks, invitation expiry, capacity races, weekly score and membership. Add protected server routes and browser view. Browser tests and third PR.
- [ ] For each: inspect diff for prohibited paths and credentials; regenerate web; source hash check; prepare exact package; run relevant tests; push without force; wait for green Stability gate; squash. Provide deployment commands and acceptance checks.
