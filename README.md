# Anki Wrapped

Anki Wrapped turns your review history into a short story-style recap of a year or a month, then gives you a card you can share. It runs inside Anki desktop and reads everything from your own collection.

AnkiWeb code: **807151191** ([add-on page](https://ankiweb.net/shared/info/807151191))

![Four story screens: the year intro, active days, answer buttons and top decks](docs/screenshots/story.png)

![The share card in 9:16, 1:1 and 16:9](docs/screenshots/card.png)

![The Pop and Aura themes for the share card](docs/screenshots/themes.png)

Screenshots use sample data.

## What's in the recap

The story is about 15 screens. A screen only shows up when there is enough data for it, so a quiet month gives a shorter story.

- The days you studied, as a heatmap (or a calendar for a single month)
- Your longest streak in the period and your current streak
- Total reviews, compared with the same stretch of the previous year or month
- Time spent reviewing, and seconds per card
- How often you pressed Again, Hard, Good and Easy, with true retention for young and mature cards
- Your best month (or best week), your biggest day and the hour you study most
- Your top decks
- New cards learned, cards that matured past 21 days, and notes added
- Your nemesis: the card you pressed Again on most often
- A study persona, such as Night Owl, Early Bird or Unbreakable Monk
- Your Anki Leaderboard league, if you use that add-on and turn the option on
- A share card in 9:16, 1:1 or 16:9 that you can save as a PNG or copy to the clipboard

The story and the card come in three looks that share the same layout. Classic is the tiled card above. Pop adds bright color blocks, big shapes and a grain texture. Aura is dark with glowing gradients and glass tiles. Pick one in the launcher or switch on the share card screen; each has four color variants.

There is background music. The three built-in tracks (Lo-fi Study, Upbeat Recap and Dreamy) are generated live by the web view, so the add-on ships no audio files. You can add your own tracks too.

The interface is available in English and Indonesian.

## Install

From AnkiWeb: in Anki, open Tools > Add-ons > Get Add-ons, paste the code `807151191` and restart Anki. The add-on page is [ankiweb.net/shared/info/807151191](https://ankiweb.net/shared/info/807151191).

From GitHub: download `anki_wrapped.ankiaddon` from the [Releases](https://github.com/rikunz/anki_wrapped_modern/releases) page, double-click it (or use Tools > Add-ons > Install from file) and restart Anki.

You need Anki 2.1.66 or newer.

## How to use it

Open Tools > Anki Wrapped.

- Yearly Wrapped plays the current year so far. During the first two weeks of January it plays the previous year. The default shortcut is Ctrl+Shift+W.
- Monthly Wrapped plays the last full month.
- Profile & settings opens the launcher. There you can pick any year or month that has reviews, choose which decks to count, set your display name and profile picture, and pick the music.

Inside the story, click the right side of the screen to go forward and the left side to go back. Hold to pause. Arrow keys and Space work as well. The note button switches the music and the gear button takes you back to the launcher. The last screen is the share card. It arrives face down, flips over with a small burst and a sound effect, then fills in.

During the first three days of each month a small banner on the Decks screen tells you the new recap is ready. It goes away once you open a recap or click the ×, and stays hidden until the next month.

## Settings

Most of these can be changed from the launcher. The rest are in Tools > Add-ons > Anki Wrapped > Config.

| Key | Default | What it does |
|---|---|---|
| `language` | `"auto"` | `"auto"` follows Anki's interface language. `"en"` or `"id"` forces one. |
| `display_name` | `""` | Name on the story and the card. Empty means your Anki profile name. |
| `avatar` | `"initials"` | `"initials"` or `"photo"`. The photo is stored in `user_files/avatar.png`. |
| `avatar_color` | `0` | Background color for initials, 0 to 4. |
| `music` | `"lofi"` | `"lofi"`, `"upbeat"`, `"dream"`, `"off"` or one of your own tracks. |
| `music_volume` | `0.55` | 0.0 to 1.0. |
| `sound_effects` | `true` | Card flip and reveal sounds on the share card screen. |
| `theme` | `"classic"` | Look of the story and the share card: `"classic"`, `"pop"` or `"aura"`. |
| `league_opt_in` | `false` | Show your Anki Leaderboard league. See below. |
| `hide_deck_names` | `false` | Write "Deck 1, Deck 2..." on the share card instead of real deck names. |
| `deck_group_depth` | `2` | How deck names are grouped in Top decks. 1 groups by top-level deck. |
| `shortcut` | `"Ctrl+Shift+W"` | Shortcut for the yearly recap. Empty for none. |
| `monthly_banner` | `true` | The "recap is ready" banner on the Decks screen. |

## How the numbers are counted

Everything comes from the review log.

- Entries from manual rescheduling (Set Due Date, Forget, FSRS rescheduling) are ignored.
- A day starts at your "Next day starts at" hour, the same way Anki's statistics count days.
- Top decks use each card's current deck. A card in a filtered deck counts toward its home deck. Reviews of cards you have since deleted count in the totals but not in Top decks.
- True retention is the share of review-type answers that were not Again. It needs at least 50 such reviews. Mature means the previous interval was 21 days or more.
- A new card is a card whose first ever review falls inside the period.
- The comparison uses the same stretch of the previous period. On 2 December 2026, the 2026 recap is compared with 1 January to 2 December 2025.
- The persona is picked by simple rules, in this order: studied on 95% of days or more (Unbreakable Monk), true retention of 93% or more (Sniper), most reviews late in the evening (Night Owl), most reviews between 5 and 9 in the morning (Early Bird), 45% or more of reviews on weekends (Weekend Warrior). Anyone else is a Steady Learner.

## Anki Leaderboard

This part is optional and off by default. It needs the [Anki Leaderboard (Fix by Shige)](https://ankiweb.net/shared/info/175794613) add-on, AnkiWeb code `175794613`, with an account you have signed in to. The league is worked out by the Leaderboard server from the reviews that add-on syncs, so Anki Wrapped cannot show it on its own.

When you tick "Show my Leaderboard league", Anki Wrapped first asks the Leaderboard add-on itself. Shige's version shares the result of its last sync with other add-ons (`mw.shigeAPI_leaderboard_data`), and it syncs on its own when Anki starts. From that data Anki Wrapped works out your exact rank in your league the same way the Leaderboard window does, without any network request of its own. The rank shows next to your name on the share card ("#3 GAMMA") and on the league screen ("#3 of 41 in the Gamma league, Top 8%").

If that data is not there yet, for example because the Leaderboard has not synced since Anki started, Anki Wrapped reads the board the Leaderboard last showed on your Decks screen. The Leaderboard keeps that table in its own settings, so it survives a restart. On the Global, Country, Friends and Group boards your rank is worked out from reviews in the last 31 days, whatever column the board is sorted by, for example "#661 of 10,990 on the global board, last 31 days". On the League board it is your league position.

Only when neither is available does Anki Wrapped read your username from the add-on's config and sends one request to the server that add-on uses (`shigeyuki.pythonanywhere.com/api/v2/getUserinfo/`) to get your league name. The server address is read from the installed Leaderboard add-on, so the older original version (`41708974`) keeps working with its own server. The answer is cached for 24 hours.

That server has no endpoint for a single user's rank, so in this fallback the "Top %" is an estimate. Your XP is computed locally with the Leaderboard formula over the last 14 days, then compared with a reference curve for your league. The curve values are in `estimateTop` in `web/slides.js`. Treat it as a rough guide; open the Leaderboard once before Anki Wrapped to get the exact rank.

## Privacy

The add-on reads your collection locally and does not upload it anywhere. The only network request is the optional Leaderboard lookup described above. Share cards are saved only where you choose.

## Your own music

Put `.mp3`, `.ogg`, `.wav` or `.m4a` files in `addons21/<add-on folder>/user_files/music/`. They appear in the music menu next to the built-in tracks. Anki keeps the `user_files` folder when the add-on updates.

## Known limitations

- The saved PNG has the resolution of the Anki Wrapped window on your screen, usually 500 to 900 pixels wide. A bigger window gives a bigger image.
- Desktop only. AnkiDroid and AnkiMobile are not supported.
- The bundled fonts cover Latin scripts. Japanese, Chinese and other scripts use your system font.

## Building from source

| Path | Contents |
|---|---|
| `src/` | The add-on itself (this folder is what goes into the `.ankiaddon`) |
| `mockup/` | Clickable mockup, slide spec and build plan |
| `tests/test_stats.py` | Tests for the stats code on a synthetic collection. Anki is not needed. |
| `tools/build_ankiaddon.py` | Builds `dist/anki_wrapped.ankiaddon` |

`slides.js`, `story.css` and `music.js` are shared by the mockup and the add-on. Edit them in `mockup/`. The build script copies them into `src/web/`.

```
python tests/test_stats.py
python tools/build_ankiaddon.py
```

For development on Windows you can link the folder into Anki instead of reinstalling after every change, then restart Anki to load your edits:

```
mklink /J "%APPDATA%\Anki2\addons21\anki_wrapped" "C:\path\to\repo\src"
```

## Releasing

Push a tag that starts with `v`:

```
git tag v0.1.1
git push origin v0.1.1
```

The Release workflow in `.github/workflows/release.yml` runs the tests, builds the add-on with the tag as its version and attaches `anki_wrapped-0.1.1.ankiaddon` (plus a copy named `anki_wrapped.ankiaddon`) to a GitHub release. You can also start it by hand from the Actions tab and type the tag there. Uploading to AnkiWeb is still done by hand.

## Credits

Made by [rikunz](https://github.com/rikunz).

Fonts: Unbounded, Bricolage Grotesque and JetBrains Mono, all under the SIL Open Font License 1.1 (see `src/web/fonts/OFL.txt`).

League names come from the Anki Leaderboard server run by the maintainers of that add-on. This project is not affiliated with Anki Leaderboard, with Ankitects or with Spotify.

Bugs and ideas: [GitHub issues](https://github.com/rikunz/anki_wrapped_modern/issues).
