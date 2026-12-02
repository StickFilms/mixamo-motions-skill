# mixamo-motions — Claude Code skill

Give Claude a script or describe a scene, and this skill picks the best **Mixamo** animation for every action (walk, sit, laugh, fall, wave...) and drives your 2D cartoon characters with it.

## What's inside
| File | Purpose |
|---|---|
| `SKILL.md` | The skill itself (Claude reads this) |
| `scripts/download_animations.cjs` | **Animation downloader**: downloads every Mixamo motion (~2,090 clips, ~1.1 GB FBX) with your own account |
| `scripts/find_animation.cjs` | Motion search: `node find_animation.cjs "walking while texting"` (English or Turkish) |
| `scripts/mixamo.js` | three.js retarget module (FBX → Toon2D pose) |
| `_list.json` | Names and descriptions of every Mixamo motion |

## Setup
1. Copy this `mixamo-motions` folder into your animation project (the folder with your characters and scenes):
   `<your-project>/.claude/skills/` — Claude Code picks it up whenever you work in that project.
   For every project: `~/.claude/skills/` (Windows: `%USERPROFILE%\.claude\skills\`).
2. Install Node.js 18+, then inside `scripts/`: `npm i playwright`
3. Download the animations:
   ```
   node scripts/download_animations.cjs
   ```
   - A Brave / Chrome / Edge window opens: **log in to mixamo.com with your own free Adobe account**. The script does the rest.
   - Files go to `~/MixamoAll`. Different folder: `--out D:/Mixamo`
   - Browser not found? `--browser "C:/.../chrome.exe"`
   - Test first with `--limit 5`. If it stops, just run it again — it resumes where it left off; failed clips are logged in `_failed.json` and retried.
4. In Claude Code, describe a scene or what a character does — the skill kicks in automatically.

## Notes
- Copy `scripts/mixamo.js` into your project's `src/`. It expects three.js (`three/webgpu`), `FBXLoader` and a `toon2d.js` exporting your character's `BODY` lengths. Adapt it to your own rig.
- Raw FBX files are not included: Adobe's Mixamo terms don't allow redistributing them. Everyone downloads them with their own free account; using them in your videos is fine.
