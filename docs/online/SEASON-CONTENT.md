# Seasons from the server (no app update)

## What happens automatically

- Seasons are 45 days long, counted from 3 Nov 2026. Season 1 ends **18 Dec 2026, 00:00 UTC** (01:00 Stockholm), and Season 2 starts on its own. Every later season follows the same clock.
- At each rollover the app resets the Season track, keeps half of any trophies above 800, and starts fresh weekly challenges.
- The Skyline Duel ranked ladder runs on the same clock. Ratings get a soft reset (halfway back to 1500), and the Leagues rankings list starts again.
- With no server content, a Season uses the app's built-in name (Season 2 is "Skyline Gala") and the built-in reward track.

## Publishing from the repository (preferred)

Edit `skyline-estates/seasons/seasons.json` (one entry per Season, `s2`, `s3`, …, same fields as below), merge it, then run the **Deploy isolated Skyline competition service** workflow. The file ships with the service, so the apps get it within about 30 minutes without an app update. Keep the next Season in the file before the current one ends. An entry for the same Season in the Firebase console (below) replaces the one from the file.

## Changing a Season's name, tagline, colour or rewards

Open Firebase console → project **eko-estates** → Realtime Database → Data → **skylineV2**. Add a child **seasons** if it doesn't exist yet. Under it, add one entry per Season, named `s` plus the Season number players see (`s2`, `s3`, …):

```json
{
  "name": "Winter Lights",
  "tagline": "Snow falls on the skyline",
  "accent": "#7fd3ff",
  "free": { "1": { "coins": 1500 }, "10": { "dice": "candy" }, "40": { "coins": 25000, "boost": 5 } },
  "prem": { "5": { "fin": "crystal" }, "40": { "surr": "ice", "coins": 40000 } }
}
```

- **name** is required and can be up to 24 characters. **tagline** is optional, up to 80 characters. **accent** is a `#rrggbb` colour.
- **free** and **prem** set rewards for tiers 1–40. Any tier you leave out keeps its built-in reward. Coins are paid exactly as written (1–100,000). Boosters can be 1–10, and Forge Cores (`cores`) 1–5.
- Items must already exist in the app:
  - dice: midnight, gold, mint, candy, marble
  - fin: gold, chrome, ruby, obsidian, neon, crystal
  - surr: marble, neon, skydeck, lava, ice, garden, lagoon, sapphire, emerald, confetti

  An unknown id is ignored, and that tier falls back to its built-in reward.
- Text containing `<` or `>` is rejected. If the whole entry is invalid, the built-in Season is used.
- Set `"enabled": false` to switch an entry off.
- The server sends the current and the next Season. Players pick up changes within about 30 minutes, or the next time they open the app. The last good copy stays on the device for offline play.
- **Set a Season up before it starts.** Changing rewards mid-season only affects tiers that haven't been claimed yet.

These are content changes only (text, colour and rewards from the existing catalogue). They are not code. New item artwork or new game features still need an app update.

## Seeing who plays

- Leagues → rankings show every player in ranked Skyline Duels this season, plus how many have played at least one.
- Firebase console → Authentication → Users lists every player who has connected online, with "Created" and "Signed in" dates.

## Inbox messages (news, updates, events)

In the same place (Realtime Database → skylineV2), add a child **inbox**, then one entry per message with a short id of your choice (letters, digits, `-` or `_`), for example `season2-launch`:

```json
{
  "title": "Season 2 starts Friday",
  "body": "New name, new rewards and Forge Cores on the Season track.",
  "kind": "event",
  "at": 1797552000000,
  "until": 1798416000000,
  "pinned": false
}
```

- **title** can be up to 60 characters and **body** up to 600. A line break in the body shows as a new line. Text containing `<` or `>` is rejected.
- **kind** is `news` (the default), `update`, `event` or `maintenance`, and sets the icon.
- **at** and **until** are times in milliseconds (epochconverter.com converts dates). **at** is when the message appears; leave it out to show it now. **until** is optional; after it, the message disappears.
- `"pinned": true` keeps a message at the top. `"enabled": false` hides it without deleting it.
- Players see up to 20 messages: pinned first, then newest. A red number on the Home inbox icon counts unread ones. The app checks every 10 minutes and whenever it's opened, and it keeps the messages for offline reading.
- Messages are text only: no links and no rewards. To gift something, publish a promo code (see below) and mention it in the message.

## Promo codes (coins, XP, SC, Forge Cores)

A code can grant any mix of `coins`, `xp`, `sc` (earned SC, in the same units the wallet shows) and `cores` (Forge Cores). Each account can redeem a code once, before its `until` time. To add one, give Claude the code, the rewards and the end date. The app stores only a hash of the code, so it can't be read from the game. Coins and XP are also added to the cloud profile's promo table.
