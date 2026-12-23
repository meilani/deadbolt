# Working on Deadbolt

## Start here

Deadbolt is a five-night, top-down zombie survival game. Read README.md for controls and current rules. CONTRIBUTING.md is the human onboarding guide. Assume a contributor may be new to Codex and Git. Explain unfamiliar terms briefly and distinguish a local preview, a pushed branch, and a live release.

Check the current branch and working tree before editing. Preserve unrelated work. When both contributors are active, prefer a short-lived branch from current main for each feature. Avoid whole-file reformatting. If another change touches the same code, reconcile both edits and retest. Never overwrite a teammate's version to resolve a conflict.

## Game and code

- Edit the repository's index.html. It contains HTML, CSS, Canvas drawing, JavaScript and synthesized Web Audio. Cabin.png is a README preview. A standalone exported copy may be stale.
- Keep the game playable by opening index.html directly in a desktop browser. No build step or server is currently required. Prefer the existing browser APIs for small changes.
- Preserve the overhead view, original gothic artwork and readable threats. Keep entrance states, enemy silhouettes, the Warden's warning ring and the player visible in dark rooms.
- Keep the existing rules and balance unless the request changes them. A visual or audio change should leave hitboxes, timing and enemy selection intact. Use a separate random stream for new cosmetic effects.
- Follow the state transitions in reset, prepareNight and step. Purchases persist across nights and reset on a new run. The Warden must die before the final victory.
- For map changes, check layout, clear, chase and the scenery together. Keep mouse aiming, collisions and drawing in the correct coordinate space as maps grow.
- Reuse the audio context and mix controls. New sounds should respect pause, mute and focus loss.

## Check the change

Open index.html, start with Enter and inspect the browser console for errors. Exercise the affected features. There is no committed automated test suite. Report what you actually checked and what remains untested.

- Boarding and combat: release E early without spending a board, finish one barricade, then check damage, break-in and weapon switching. Try mouse aim and Space.
- Progression: buy an upgrade, start the next night and verify cash, equipment and new boards. For late-game changes, check runners, Brutes, the Warden and retry.
- Layout and presentation: verify reachable entrances, blocked shots, enemy routes, legible prompts and the shop. Check music, effects and pause if audio changed.

Keep test shortcuts out of the shipped game. Update README.md when player-facing rules or controls change. Summarize the diff and give the contributor a quick way to try it. Respect the requested publishing scope. Changes merged to main can go live via GitHub Pages.
