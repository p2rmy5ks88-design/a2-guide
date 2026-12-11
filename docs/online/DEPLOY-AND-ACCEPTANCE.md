# Skyline online rollout — owner-run commands

Three ordered PRs: ranked Duel #304, Weekend Cup #306, friends/crews #307. Merge each by squash only after its current Stability gate is green. Do not dispatch native workflows or upload an app. Automatic PR validation does not publish to TestFlight.

## Incident resolved

On 11 December 2026 Cloud Run reported billing disabled for eko-estates. After the owner restored billing, `gcloud billing projects describe eko-estates --format='value(billingEnabled)'` returned True and competition capabilities returned HTTP 200. No application patch or IAM change was needed for that incident.

## Deploy only skylineCompetition after all three PRs are merged

Run in the owner's already-authorized Google Cloud Shell. These commands create a fresh temporary checkout, print no credentials, and never deploy skylinePlayer, database rules, hosting, wallet or native code. Existing runtime identity/permissions are reused. Do not run cloudshell-setup.sh: it also changes IAM.

```bash
set -euo pipefail
gcloud billing projects describe eko-estates --format='value(billingEnabled)'
node --version  # use Node 22
skyline_deploy_dir=$(mktemp -d "$HOME/skyline-online-deploy.XXXXXX")
git clone --depth 1 --filter=blob:none --sparse https://github.com/p2rmy5ks88-design/a2-guide.git "$skyline_deploy_dir/repo"
cd "$skyline_deploy_dir/repo"
git sparse-checkout set skyline-estates
cd skyline-estates
python3 build.py --check
node security/service/ruleset.test.cjs
node tests/competition-transactions.cjs
node tests/competition-service.cjs
node tests/duel-finish-atomic.cjs
node tests/lc-concurrency.cjs
node tests/ranked-duel.cjs
node tests/weekend-tournament.cjs
node tests/friends-crews.cjs
node tests/online-features-security.cjs
node competition-functions/prepare.cjs
node competition-functions/prepare.cjs --check
cd competition-functions
npm install --omit=dev --ignore-scripts --no-audit --no-fund
npx --yes firebase-tools@15.34.2 deploy --non-interactive --project eko-estates --config firebase.json --only functions:skyline-competition
curl --fail-with-body --max-time 40 https://europe-west1-eko-estates.cloudfunctions.net/skylineCompetition/v1/competition/capabilities
```

Expected: all tests pass, only skylineCompetition deploys successfully, final request returns JSON/HTTP 200. If it returns 500/503, stop activation and read recent errors:

```bash
gcloud logging read 'resource.type="cloud_run_revision" AND resource.labels.service_name="skylinecompetition" AND severity>=ERROR' --project=eko-estates --freshness=1h --limit=10 --format='value(timestamp,textPayload,jsonPayload.message)'
```

## Activation (Firebase console, not rules)

Open project eko-estates → Realtime Database → Data → skylineV2 → flags. Preserve every existing key. Set the following Boolean children individually only after deployment and the web update are verified:

- lcOnline: true (existing authoritative casual rooms)
- duelRanked: true (ranked matching/results)
- weekendTournament: true (new match eligibility for Friday–Sunday UTC)
- social: true (friends/crews)

Do not replace the flags object. Do not change database rules. The checked-in rules deny unspecified skylineV2 client access already; all new data is server-only. No paste or rules deployment is needed. The legacy `livingCity.ranked` capability remains false for compatibility; the updated client reads `livingCity.rankedOnline` instead. Allow 15 seconds for server flag cache and up to 60 seconds for browser capability cache.

## Owner acceptance on two signed-in web accounts

1. Play online → Living City → Find a match: both players enter the same 15-round Duel. Reopen/reconnect and confirm the same match is recovered. Verify a completed result appears once in the separate Duel ladder; replay/refresh cannot add another rating result. No client score submission exists.
2. Test an out-of-turn move/altered result in the automated tests; it must fail. Confirm existing casual rooms and an older app still have access. Local match saves/coins must survive online play.
3. Weekend Cup: Fri 00:00–Mon 00:00 UTC only. A match must start and finish inside that window. Results: win 10, draw 4, loss 2; ten eligible games/account/UTC day; third same-rival game does not score. After Monday, opening the event finalizes its hall of fame. Three scored games are required for an earned cosmetic badge; collection is repeat-safe and awards no coins.
4. Friends & crews: share private 16-character friend codes; send/accept a request; verify online/offline status (90-second expiry). Create a casual Living City lobby, invite the friend, accept and join. Verify expired invitations and blocked users cannot interact. No text messaging is available.
5. Create/join a crew with its private code. Maximum 20 members. Complete ranked matches: weekly crew points and 20-player-match goal update once, with ten scoring results/member/day and repeat-rival limits. Membership is pinned at match start; leaving before finish gives no contribution. A contributing member can collect the cosmetic City Builders badge. Monday UTC starts a fresh crew week. Leaving captain transfers ownership to the longest-serving remaining member.
6. Check phone landscape and portrait, dark and Daylight: forms, dialogs, Close buttons and scrolling. Keep the existing public iOS build unchanged.

## Rollback and limits

Set only the relevant feature flag false to stop new activity; do not erase results, friends or saved data. Started ranked matches keep their pinned ranking/event eligibility. Existing rooms remain playable. Protected state currently uses root ETag transactions; this is appropriate for a limited launch, not an unmeasured high-volume launch. Hall-of-fame finalization is lazy on the next authenticated read, not a scheduled job. Cosmetic event and crew badges appear in their respective panels; they do not alter gameplay. Live two-account production acceptance and physical-device performance remain owner checks after deployment. No real-money rewards or purchase settings are involved.

## Local verification evidence

Chromium (installed Chrome) and Playwright WebKit 26.5 both passed ranked two-player, Weekend Cup and friends/crew browser flows. The event/social dialogs were checked in an 844×390 CSS-pixel landscape viewport at DPR 2 (screenshots 1688×780). These are desktop browser-engine checks with fixture accounts, not physical iPhone or production account tests. Existing stability: 175 simulated games / 56 checks; save recovery: 41; competition service: 34; currency/SC regressions and ruleset checks passed. Required GitHub Stability gates remain the merge authority. No screenshots contain live participants or seeded production scores.

The final deployment also includes server-only hardening: source-pinned nickname filtering, cryptographic match seeds, private test/live crew separation, persistent request limits, and serialized shared-rules VM operations. The concurrent-room test must pass before deployment. Do not deploy the ranked-only intermediate snapshot; deploy main after all three PRs are merged.

Final match completion, both rating records, and event/crew projections are committed in one protected root transaction. A simulated persistence interruption proves that the final move can be retried without leaving an unscored finished room.
