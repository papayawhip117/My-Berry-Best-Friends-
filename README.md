# My Berry Best Friends

A small, cozy kawaii story game about a droopy berry day, a kind berry friend, and a few
gentle acts of self-care. Pick a berry nickname, brush your teeth, wash and style your
hair, choose an outfit, have a snack, then make a keepsake picture with your friends.

There are no scores, timers or fail states. Every activity can be skipped, done in any
order, or replayed before the keepsake.

Built by papaya whip. It is a standalone game for now; it will be added to
Papaya's Corner as a later step.

## Play it locally

It is a plain static site: no build step and no dependencies.

```sh
cd My-Berry-Best-Friends-
python3 -m http.server 8000
# then open http://localhost:8000
```

Opening `index.html` straight from the file system also works, but browsers block saving
the keepsake picture from `file://` pages, so use a local server to test **Download**.

## Where things live

| Path | What it is |
| --- | --- |
| `index.html` | The page: stage, dialogue bubble, pop-up panels, keepsake screen |
| `data/story.js` | **All story text and choices**, plus the step-by-step scripts for each scene. Edit lines here without touching code. |
| `data/config.js` | Site settings. `exitUrl` is where **Exit** goes (empty = back to the title menu). |
| `js/game.js` | Story runner, panels, keepsake screen, restart and exit |
| `js/look.js` | Which image layers make up the player, and where characters stand in each scene |
| `js/keepsake.js` | Draws the keepsake picture and reads/writes share links |
| `css/style.css` | All styling |
| `assets/` | Game-ready art cut from the original sheets (see below) |
| `tools/build_assets.py` | Rebuilds `assets/` from the original art |

## Art pipeline

The original art sheets (in the project's "My Berry Best Friends" folder) are not
committed. `tools/build_assets.py` cuts everything the game uses out of them:

- removes the flat sheet backgrounds (and the dark glow on the teeth-brushing sheet),
- splits the character, friend, teeth-brushing and hair-wash sheets into single frames,
- builds the dress-up doll as separate layers: body (comfy dress or base outfit),
  bottoms, tops, and a head for every hairstyle and expression. Faces are swapped by
  moving the drawn eyes and mouths from the expression sheet onto each hairstyle,
- puts every character on the same 640x480 canvas, at the same scale and ground line,
  so the game can stack layers without per-image offsets,
- saves backgrounds as JPEG, sprites as WebP, and cuts the snack pictures from the
  picnic painting.

```sh
pip install numpy scipy pillow
python3 tools/build_assets.py "/path/to/My Berry Best Friends"
```

## Share links

**Share** uses the browser's share panel when there is one, otherwise it copies a link
and shows "Link copied!". The link stores the choices in the address
(`?keepsake=1&n=1-1&hair=bow&top=hoodie&...`), so opening it redraws the same picture with
no server. Names are stored as positions in the nickname lists, so a link cannot carry
other text.

## Adding it to Papaya's Corner later

Copy the folder into the site, then set `exitUrl` in `data/config.js` to the site's home
page or games menu.
