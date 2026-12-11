# Online features design — 11 December 2026

The owner delegated remaining choices to best fit. Extend the existing server-authoritative 15-round Duel and Glicko-2 ladder, rather than adding a second rules engine. Casual rooms and legacy saves remain unchanged.

Ranked: server-rated, nearest compatible skill first; initial ±150 rating, widening by 75 per 15 seconds to ±600. Queue heartbeat expires after 60 seconds. Pairing and room creation are atomic and reconnect returns the same active room. Both ratings and result receipt commit together. Equal non-bankrupt worth is a draw. Existing 28-day seasons, five placements and repeat-opponent limits remain.

Weekend tournament: Fri 00:00–Mon 00:00 UTC, matchmade ranked games only; both start and finish inside that window. 10 win / 4 draw / 2 loss points, first ten eligible games daily, no third same-opponent result daily. Hall of fame finalizes after the weekend on the next authenticated read. Cosmetic badges only, no wallet involvement.

Friends and crews: private friend codes, reciprocal request acceptance, remove/block, online heartbeat, expiring room invitations restricted to friends. No chat or arbitrary messages. Existing cleaned nicknames only. Crews use generated names and invite codes, maximum 20, owner transfer on leave. Weekly crew points and 20-match cosmetic goal come only from authoritative eligible match results, never a submitted score.

All features use protected skylineV2 server data. Database rules remain unchanged. Apple, skylinePlayer, wallet, IAP, native builds and releases are out of scope. Each feature has its own PR, server tests, browser tests and Stability gate. Deploy only the competition function through owner-run Cloud Shell commands. Root transactions suit the current small release; production scale will need bounded projections/retention.
