# mixamo-motions — Claude Code skill

A **Claude Code** skill that picks the right **Mixamo** animation for every action in your script (walk, sit, laugh, fall, wave...) and applies it to 2D cartoon characters — plus a script that downloads the entire Mixamo library in one go.

## Quick setup
1. Click the green **Code → Download ZIP** button above and unzip it.
2. Copy the `mixamo-motions` folder into your animation project (the folder with your characters and scenes):
   `<your-project>/.claude/skills/` — Claude Code then uses it whenever you work in that project.
   To have it in every project instead: `~/.claude/skills/` (Windows: `%USERPROFILE%\.claude\skills\`).
3. Download the animations with your own Mixamo account (requires Node.js 18+):
   ```
   cd mixamo-motions/scripts
   npm i playwright
   node download_animations.cjs
   ```
   Log in to mixamo.com in the browser window that opens; the script handles the rest (~2,090 clips, ~1.1 GB, saved to `~/MixamoAll`).

Full details: [mixamo-motions/README.md](mixamo-motions/README.md)

> Raw Mixamo FBX files are not in this repo: Adobe's terms don't allow redistributing them. Everyone downloads them with their own free account.
