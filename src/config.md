### Anki Wrapped settings

Most settings can also be changed from **Tools → Anki Wrapped → Profile & settings…**.

- `language`: `"auto"` follows Anki's interface language (Indonesian or English). Use `"en"` or `"id"` to force one.
- `display_name`: name shown in the story and on the share card. Empty = your Anki profile name.
- `avatar`: `"initials"` or `"photo"`. The photo lives in `user_files/avatar.png` (kept when the add-on updates).
- `avatar_color`: 0 to 4, background color for initials.
- `music`: `"lofi"`, `"upbeat"`, `"dream"`, `"off"`, or a custom track. Custom tracks: put `.mp3` / `.ogg` / `.wav` / `.m4a` files in `user_files/music/`.
- `music_volume`: 0.0 to 1.0.
- `sound_effects`: card flip and reveal sounds on the share card screen.
- `theme`: look of the story and the share card: `"classic"`, `"pop"` (bright color blocks and shapes) or `"aura"` (dark with glowing gradients). Also set from the launcher or the share card screen.
- `league_opt_in`: show your Anki Leaderboard league (needs the Leaderboard add-on; sends your username once to its server, cached for 24 hours). The "Top %" is an estimate.
- `hide_deck_names`: show "Deck 1, Deck 2…" on the share card.
- `deck_group_depth`: how deck names are grouped in "Top decks". 1 = top-level deck only, 2 = `Parent::Child`.
- `shortcut`: shortcut for the yearly recap. Empty = none.
- `monthly_banner`: show "your recap is ready" on the Decks screen during the first 3 days of a month. It hides itself for the rest of the month once you open a recap or click ×.
- `banner_dismissed`: the month (`YYYY-MM`) the banner was last hidden. Managed by the add-on; clear it to see the banner again.

Notes
- Reviews are counted from the review log. Deck ranking uses each card's current deck, so cards you moved count under their new deck. Reviews of deleted cards count in totals but not in Top decks.
- A day starts at your "Next day starts at" hour, like Anki's own statistics.
