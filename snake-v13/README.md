# Google Snake v13 mirror

Playable static mirror of `https://googlesnakemods.com/v/13/`, hosted on GitHub Pages.

## Play

Open <https://usernam69.github.io/snake-v13/v/13/>.

Use the in-game mod picker, or append `?mod=<key>` to the URL. For example: <https://usernam69.github.io/snake-v13/v/13/?mod=moreMenu>. The chosen mod is stored in `localStorage.snakeChosenMod`, so it persists between reloads.

Use `?mod=none` for the unmodified game. Click **Play**, then steer with the arrow keys or WASD. On-screen controls work as in the original.

Select **Apple Music** in the mod picker, or append `?mod=appleMusic` to the URL, for a looping four-chord song. The game starts silent; the first apple starts a steady beat that keeps playing while you are not eating apples. The 16-step pattern moves through Am–F–C–G, Kick, hi-hat and snare play one interlocking drum groove from the start, and bass, lead and chords each join every five apples. Eating an apple re-times the beat without skipping or doubling a step. Golden apples add a short flourish. Sound starts after your first click or key press, as browsers require. Music is off under `?mod=none` and the other mods.

## Mods

| Key | Mod |
| --- | --- |
| `appleMusic` | Apple Music |
| `moreMenu` | More Menu Mod |
| `levelEditorMod` | Level Editor Mod |
| `mouseMode` | Mouse Mode |
| `SpeedrunMod` | Speedrun Mod |
| `PuddingMod` | Pudding Mod |
| `MultiplayerMod` | Multiplayer Mod |
| `MorePudding` | More Pudding |
| `RemixMod` | Remix Mod |
| `RemixUltraMod` | Remix Ultra Mod |
| `HamiltonMod` | Hamilton Mod |
| `VisibilityMod` | Visibility Mod |
| `ConwayMod` | Conway's Game of Snake |

## Notes

- `ConwayMod` preloads, but its published patch does not match the v13 bundle. The other 11 mods apply cleanly.
- Images, fonts, favicon, and some Google framework chunks are still fetched from Google over HTTPS, so full visual fidelity needs internet access.
- `snake-web-initial.js` still reports `webLatestVersion = 14`; `url-rules.js` pins version detection to `13` so mod lookups target the files present here.
- This deployment is scoped to `/snake-v13/` so the existing root Pages site is untouched.

## Provenance

Built from the HTML, JavaScript, and mod files served by the live site. Remote bundle and mod-catalog URLs were rewritten to relative paths inside this folder.
