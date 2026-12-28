#!/usr/bin/env bash
# Updates ONLY the Skyline account service (skylinePlayer) from one tested commit. Run in Google Cloud Shell as the owner.
# Prints no keys. Keeps the live settings. If any check fails it stops, and the running service stays as it is.
set -euo pipefail
P=eko-estates; REGION=europe-west1; REPO=https://github.com/p2rmy5ks88-design/a2-guide
SHA=${1:-e8e6fe7cf6e85b697d68694c66f487055229b953}
URL=https://$REGION-$P.cloudfunctions.net/skylinePlayer/v1/profile
G3=63343abfb89a6a03ebb57e9b3f5fa7be7c4f5c756f3017b3a8c488c3653e9179
G2=c2b9b042dd57830e7d117dac55ac8ae19407d38e41d88f3215bc3a890444a050
say(){ printf '\n== %s\n' "$*"; }; stop(){ echo "STOPPED: $*. Nothing was changed."; exit 1; }

say "1/5 Get the tested code"
W=$(mktemp -d); trap 'rm -rf "$W"' EXIT; cd "$W"; export npm_config_cache="$W/npm"
git init -q . && git remote add origin "$REPO" && git config remote.origin.promisor true && git config remote.origin.partialclonefilter blob:none
git sparse-checkout set --no-cone /skyline-estates/functions/ /skyline-estates/security/service/   # only the server files
timeout 180 git fetch -q --depth 1 --filter=blob:none origin "$SHA" </dev/null || stop "the download did not finish"
timeout 180 git checkout -q FETCH_HEAD </dev/null || stop "the download did not finish"
[ "$(git rev-parse HEAD)" = "$SHA" ] || stop "wrong version downloaded"
cd skyline-estates/functions

say "2/5 Keep the live settings"
live(){ gcloud run services describe skylineplayer --project "$P" --region "$REGION" --format=json | python3 -c 'import json,sys
for e in json.load(sys.stdin)["spec"]["template"]["spec"]["containers"][0].get("env",[]):
  if e["name"]==sys.argv[1]: print(e.get("value",""))' "$1"; }
MODE=$(live SKYLINE_ENVIRONMENT); APP=$(live SKYLINE_APP_APPLE_ID)
[ "$MODE" = production ] || [ "$MODE" = sandbox ] || stop "could not read the live settings"
printf 'SKYLINE_ENVIRONMENT=%s\nSKYLINE_APP_APPLE_ID=%s\n' "$MODE" "${APP:-6828220714}" > ".env.$P"; echo "mode: $MODE"

say "3/5 Apple's public certificates (checked against Apple's fingerprints)"
for c in G3 G2; do curl -fsSL -o "apple-roots/AppleRootCA-$c.cer" "https://www.apple.com/certificateauthority/AppleRootCA-$c.cer"
 echo "${!c}  apple-roots/AppleRootCA-$c.cer" | sha256sum -c - || stop "certificate $c does not match"; done

say "4/5 Install and check"
npm install --no-audit --no-fund --silent </dev/null && npm run --silent prepare-service && npm run --silent check || stop "a check failed"

say "5/5 Update the account service"
npx --yes firebase-tools@latest deploy --non-interactive --project "$P" --config firebase.json --only functions:skyline-player </dev/null
CODE=$(curl -s -o /dev/null -w '%{http_code}' "$URL")
[ "$CODE" = 401 ] && echo "DONE: the account service is updated and answering." || { echo "Deployed, but the service answered $CODE instead of 401. Tell Claude."; exit 1; }
