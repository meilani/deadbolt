# Deadbolt

Survive a zombie attack in a hand-drawn cabin. You have 16 seconds to barricade five of eight entrances. When time runs out, survive for 30 seconds. The first zombie through each exposed entrance breaks the glass or splinters the door.

![The cabin during a zombie attack](Cabin.png)

## Play locally

Download or clone this repository, then open index.html in a desktop browser. No installation or build step is needed.

| Control | Action |
| --- | --- |
| Enter | Start or retry |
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
