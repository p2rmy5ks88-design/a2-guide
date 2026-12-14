# Seasons from the server (no app update)

## What happens automatically

- Seasons are 45 days long, counted from 3 Nov 2026. Season 1 ends **18 Dec 2026, 00:00 UTC** (01:00 Stockholm), and Season 2 starts on its own. Every later season follows the same clock.
- At each rollover the app resets the Season track, keeps half of any trophies above 800, and starts fresh weekly challenges.
- The Skyline Duel ranked ladder runs on the same clock. Ratings get a soft reset (halfway back to 1500), and the Leagues rankings list starts again.
- With no server content, a Season uses the app's built-in name (Season 2 is "Skyline Gala") and the built-in reward track.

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
- **free** and **prem** set rewards for tiers 1–40. Any tier you leave out keeps its built-in reward. Coins are paid exactly as written (1–100,000). Boosters can be 1–10.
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
