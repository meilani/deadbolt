# Deadbolt

Survive five nights of zombie attacks in a hand-drawn cabin. On night one you have 16 seconds to barricade five of eight entrances. When time runs out, survive for 30 seconds. The first zombie through each exposed entrance breaks the glass or splinters the door.

![The cabin during a zombie attack](Cabin.png)

## Night progression

After each 30-second attack, shop at your own pace. Press Enter or click the gold button to start rebuilding. Every entrance resets, health and ammo refill, and you keep your selected weapon, upgrades, cash and kills. Losing all five health points ends the run. Survive night five to win.

| Map | Entrances | Prep |
| --- | --- | --- |
| The Cabin | 8 | 16s |
| West Wing | 10 | 20s |
| Twin Halls | 12 | 24s |
| The Lodge | 14 | 28s |
| The Manor | 16 | 32s |

Each night adds 15% of the original width and height. Walls block movement, shots and bat swings. Zombies route around them. Use doorways to funnel groups toward the shotgun.

## Supply shop

Earn $5 per regular zombie and $15 per orange runner. Click an item or use its number key. Each additional tier costs $60 more. Purchases last until the run ends.

| Key | Upgrade | Starting price | Benefit per tier |
| --- | --- | --- | --- |
| 1 | Pistol | $120 | Four extra rounds and faster firing |
| 2 | Baseball bat | $150 | 12 more pixels of reach and faster swings |
| 3 | Shotgun | $160 | One extra shell and two more pellets per shot |
| 4 | Boards | $100 | One extra board every night |

Weapons have three upgrades each. Buy up to four extra boards for a total of nine.

## Difficulty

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
