---
name: mixamo-motions
description: Picks the right Mixamo motions for every action in a cartoon-short prompt or script and drives our Toon2D characters with them. Use whenever a new episode/scene is planned or animated in the Animated project (together with cartoon-shorts-complete), or when the user describes what a character does (walks, sits, laughs, falls, waves...).
---

# Mixamo motions for Toon2D characters

The whole Mixamo library (FBX, without skin, 30 fps) lives in `~/MixamoAll/` (download it with `scripts/download_animations.cjs`), with the motion list in `_list.json` (a copy ships next to this file).
Scripts live in this skill folder under `scripts/`.

## 0. Library (once)
- `node scripts/download_animations.cjs` opens Brave/Chrome/Edge on mixamo.com. The user logs in themselves (never ask for or type their password). The script then downloads every motion, can resume, and writes failures to `_failed.json`. Run it again until nothing fails. `--limit N` for a test.
- Use the clips only inside our videos. Never redistribute the raw FBX files.

## 1. Find the actions in the prompt
Read the user's prompt / script / `cook/BRIEF.md` beat by beat. For every character in every beat, write down each physical action: locomotion (walk, run, sneak), posture changes (sit down, stand up, kneel, lie), gestures (wave, point, shrug, nod), emotion body language (laugh, cry, scared, angry, celebrate), contact with objects (pick up, carry, push, open door, phone), and falls/hits.
Also include the implied ones: someone who "comes in" walks; someone who "gets scared" in a chair grips and recoils; an idle listener needs an idle/listening loop, never a frozen pose.

## 2. Pick a clip per action
- `node scripts/find_animation.cjs "<action in Turkish or English>" [--n 8]` ranks motions by name and description (English, or Turkish via a built-in word map). If a Turkish query misses, retry in English Mixamo wording ("sitting laughing", "standing up", "texting").
- Prefer: matching posture (seated clips for seated characters), a length close to the beat, and the calmer/cleaner variant. Prefer in-place clips when our own path drives the root.
- Write a table into `cook/BRIEF.md`: beat | character | action | chosen clip file | trim (start–end s) | speed | contacts (feet planted, hand on X, seat). **Show the table to the user before animating.**
- If no clip fits, say so and fall back to our hand-made pose for that action.

## 3. Use it in the scene
- The retarget module (`scripts/mixamo.js`, copy it into your project `src/`) loads the FBX with `vendor/jsm/loaders/FBXLoader.js` and an AnimationMixer. It samples the bone world positions at frame time t (Hips, Spine, Head, the arm chain, the leg chain), scales them to `BODY` lengths and outputs a Toon2D pose (root/yaw/crouch/bend/feet/hand/lookAt/kneePoles). Frames are a pure function of t: use `mixer.setTime(t)`, never deltas.
- Our scene wins over the clip. Override with the contact locks: planted feet stay on their spot, hands grip the real prop points (`hand.pos`, `armAt`), seated hips sit on the seat, the root follows our path, and the facial emotion still comes from our face system.
- Blend between clips over 0.2–0.4 s by lerping the sampled poses. Never pop.
- Still apply every rule in `toon-animation-lessons`: `farArmBack: true` with `armsFront`, furniture clearance, seated `lift`/`legDrop`/`shoes`/`cardOff`, no prop over the face.

## 4. Check
- Capture test frames across every clip and every blend. Check feet sliding, arms coming out of one side, hands through props, and bodies inside furniture. **Show the frames to the user (Start-Process) before going on.**
