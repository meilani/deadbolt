# Deadbolt

Survive five nights of zombie attacks in a hand-drawn cabin. You have 16 seconds to barricade five of eight entrances. When time runs out, survive for 30 seconds. The first zombie through each exposed entrance breaks the glass or splinters the door.

![The cabin during a zombie attack](Cabin.png)

## Night progression

After each 30-second attack, press Enter or click when ready for the next night. You get another 16 seconds to choose which entrances to seal. Every entrance resets, health and ammo refill, and you keep your selected weapon and total kills. Losing all five health points ends the run. Survive night five to win.

Orange runners appear every tenth spawn on night three, every seventh on night four and every fifth on night five. Move away or use the shotgun before they get close.

| Night | Regular zombie speed | Spawn rate |
| --- | --- | --- |
| 1 | 100% | 100% |
| 2 | 108% | 116% |
| 3 | 116% | 134% |
| 4 | 124% | 155% |
| 5 | 132% | 180% |

## Play locally

Download or clone this repository, then open index.html in a desktop browser. No installation or build step is needed.

| Control | Action |
| --- | --- |
| Enter | Start, prepare the next night or retry |
| WASD or arrow keys | Move |
| Hold E near a door or window | Barricade |
| 1 / 2 / 3 | Equip pistol / baseball bat / shotgun |
| Mouse and left click | Aim and attack |
| Hold Space | Auto-aim and attack with a gun, or swing the bat repeatedly |
| P | Pause or resume |

## Weapons

- **1 Pistol** fires ten rounds per magazine. Use it for distant targets.
- **2 Baseball bat** knocks out every zombie in a 180° arc within 105 pixels. During combat, tap Space to swing once or hold it to keep swinging. The bat aims toward the nearest zombie or follows the cursor if none are around. No ammo required.
- **3 Shotgun** fires nine pellets per blast with four shells per load. Get close so multiple pellets hit.

Both guns reload automatically when empty, even while another weapon is equipped. Switch to the bat while reloading.

## Development

The HTML, CSS, Canvas graphics, synthesized sounds and game logic are in index.html. Refresh the browser after editing to test changes. Cabin.png is a preview and is optional for gameplay.
