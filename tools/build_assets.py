#!/usr/bin/env python3
"""Cut the game's sprites, layers and backgrounds out of the original art sheets.

Usage:  python3 tools/build_assets.py "/path/to/My Berry Best Friends"
Needs:  pip install numpy scipy pillow

Every character image is written onto the same 640x480 canvas, at the same scale,
with the figure's feet on the ground line (y=462) and centred at x=320, so the game
can stack and swap them without per-image offsets.
"""
import os
import sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'art'))
from seg import load, remove_bg, components  # noqa: E402
from face import face_info  # noqa: E402
from heads import SK, head_cut, blank, features, paste_features, is_hair, is_dark  # noqa: E402

SRC = sys.argv[1] if len(sys.argv) > 1 else '.'
OUT = os.path.join(os.path.dirname(__file__), '..', 'assets')
CW, CH, AX, GROUND = 640, 480, 320, 462      # shared sprite canvas
DOLL = 0.8                                    # doll is composed at 1/0.8 size, then scaled
MAIN = 0.916 * DOLL                           # scale of the character sheets relative to the doll

sheets = {}
def sheet(name, **kw):
    if name not in sheets:
        a = load(os.path.join(SRC, name))
        if name.startswith('teeth'):
            # the teeth sheet has a faint dark glow baked into its alpha: drop it
            al = a[..., 3]
            a[..., 3] = np.where(al < 90, 0, np.clip((al - 90) / (230 - 90), 0, 1) * 255)
        else:
            a, _ = remove_bg(a, **kw)
        sheets[name] = a
    return sheets[name]

def to_img(a):
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')

def put(img, scale, ax, ay, tx=AX, ty=GROUND, sy=None, size=(CW, CH)):
    im = img if isinstance(img, Image.Image) else to_img(img)
    sx = scale; sy = scale if sy is None else sy
    im = im.resize((max(1, round(im.width * sx)), max(1, round(im.height * sy))), Image.LANCZOS)
    can = Image.new('RGBA', size, (0, 0, 0, 0))
    can.paste(im, (round(tx - ax * sx), round(ty - ay * sy)), im)
    return can

def save(im, *path):
    p = os.path.join(OUT, *path)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    if p.endswith('.png'):  # transparent sprites ship as WebP (about a third of the size)
        p = p[:-4] + '.webp'
        im.save(p, quality=90, method=6, alpha_quality=100)
    elif p.endswith('.jpg'):
        im.convert('RGB').save(p, quality=84, optimize=True, progressive=True)
    print('wrote', os.path.relpath(p, OUT))

def largest_parts(a, keep_ratio=0.02):
    """Drop small stray islands (left-over outline bits)."""
    m = a[..., 3] > 30
    lab, n = ndi.label(ndi.binary_dilation(m, iterations=2))
    if n <= 1:
        return a
    sizes = ndi.sum(m, lab, range(1, n + 1))
    good = [i + 1 for i, s in enumerate(sizes) if s >= sizes.max() * keep_ratio]
    a = a.copy(); a[..., 3] *= np.isin(lab, good)
    return a

def foot_anchor(a, box):
    """x centre of the lowest quarter of the figure, and its lowest row."""
    x0, y0, x1, y1 = box
    m = a[y0:y1, x0:x1, 3] > 60
    ys, xs = np.nonzero(m)
    bot = ys.max(); top = ys.min()
    low = ys > bot - (bot - top) * 0.22
    return xs[low].mean() + x0, bot + y0

# ---------------------------------------------------------------- backgrounds
def backgrounds():
    for src, dst in [('base garden scene.png', 'garden'), ('ending picnic.png', 'picnic'),
                     ('hair spa .png', 'spa'), ('closet.png', 'closet')]:
        im = Image.open(os.path.join(SRC, src)).convert('RGB')
        save(im, 'bg', dst + '.jpg')
        t = im.copy(); t.thumbnail((240, 135)); save(t, 'bg', dst + '-thumb.jpg')
    # snack picture cards, cut from the picnic painting
    pic = Image.open(os.path.join(SRC, 'ending picnic.png')).convert('RGB')
    for key, box in SNACKS.items():
        t = pic.crop(box).resize((220, 220), Image.LANCZOS)
        save(t, 'snacks', key + '.jpg')

SNACKS = {
    'berries': (1176, 470, 1416, 710),
    'apples': (1276, 553, 1476, 753),
    'sandwich': (120, 700, 340, 920),
    'water': (330, 590, 490, 750),
}

# ---------------------------------------------------------------- the dress-up doll
HEADS = {
    'messy': ('base outfit.png', (160, 15, 560, 345)),
    'bob': ('hairstyles .png', (239, 22, 665, 469)),
    'bow': ('hairstyles .png', (851, 21, 1299, 469)),
    'pony': ('hairstyles .png', (207, 519, 706, 970)),
    'buns': ('hairstyles .png', (850, 518, 1300, 970)),
}
FACES = {
    'sleepy': ('main character.png', (38, 633, 384, 1010)),
    'unsure': ('main character.png', (403, 633, 749, 1010)),
    'curious': ('base outfit.png', (160, 15, 560, 345)),
    'smile': ('main character.png', (768, 633, 1114, 1010)),
    'happy': ('main character.png', (1133, 633, 1478, 1010)),
}
DW, DH, DCX, DCHIN = 800, 600, 400, 300        # doll composing canvas (scaled by DOLL after)
FACE_W = 180.0

def doll_out(can):
    """Scale the composed doll into the shared sprite canvas."""
    # composing canvas (800x600, ground at 573) -> shared canvas (640x480, ground at 462)
    return put(can, DOLL, DCX, 573, AX, GROUND)

def head_layer(style, expr):
    n, b = HEADS[style]; a = sheet(n); f = face_info(a, b, SK)
    bl, _ = blank(head_cut(a, b, f), f, b)
    n2, b2 = FACES[expr]; a2 = sheet(n2); f2 = face_info(a2, b2, SK)
    out = paste_features(bl, f, b, features(a2, b2, f2), f2, b2)
    s = FACE_W / f['filled'].sum(1).max()
    ax = (f['bbox'][0] + f['bbox'][2]) / 2 - b[0]; ay = f['chin'] - b[1]
    return put(out, s, ax, ay, DCX, DCHIN, size=(DW, DH))

def body_layer(kind):
    if kind == 'base':
        n, b, scale = 'base outfit.png', (160, 15, 560, 600), 1.0
    else:
        n, b, scale = 'main character.png', (1028, 15, 1392, 602), 0.916
    a = sheet(n); f = face_info(a, (b[0], b[1], b[2], b[1] + 330), SK)
    sub = a[b[1]:b[3], b[0]:b[2]].copy()
    chin = f['chin'] - b[1]
    remove = np.zeros(sub.shape[:2], bool); remove[:chin + 4] = True
    hair = is_hair(sub); hair[chin + 60:] = False
    rows = np.arange(sub.shape[0])[:, None] < chin + 40
    remove |= hair | (ndi.binary_dilation(hair, iterations=9) & is_dark(sub) & rows)
    # keep a short neck stub that tucks up under the head layer, so no gap shows below the chin
    cx = int(round((f['bbox'][0] + f['bbox'][2]) / 2 - b[0]))
    row = sub[chin + 16, :, 3] > 60
    if row[cx]:
        x0 = cx
        while x0 > 0 and row[x0 - 1]: x0 -= 1
        x1 = cx
        while x1 < row.size - 1 and row[x1 + 1]: x1 += 1
        remove[chin - 16:chin + 6, x0 + 2:x1 - 1] = False
    sub[..., 3] = np.where(remove, 0, sub[..., 3])
    # thin left-over hair strokes around the shoulders: open them away
    solid = ndi.binary_opening(sub[..., 3] > 60, iterations=4)
    solid = ndi.binary_dilation(solid, iterations=4)
    top = np.zeros_like(solid); top[:chin + 50] = True
    sub[..., 3] = np.where(top & ~solid, 0, sub[..., 3])
    sub = largest_parts(sub, 0.05)
    ax = (f['bbox'][0] + f['bbox'][2]) / 2 - b[0]
    can = put(sub, scale, ax, chin, DCX, DCHIN, size=(DW, DH))
    # the sheets draw the body a little off from the face: centre the neck under the head
    a = np.array(can)[..., 3] > 60
    mids = [np.nonzero(a[y])[0] for y in range(DCHIN + 14, DCHIN + 24)]
    neck = np.median([(c.min() + c.max()) / 2 for c in mids if c.size])
    out = Image.new('RGBA', can.size, (0, 0, 0, 0))
    out.paste(can, (int(round(DCX - neck)), 0))
    return out

# Bottoms: box on clothing sheet, x-scale, y-scale, top edge below the chin (composing px).
CLOTHES = {
    'shorts': ((105, 636, 469, 875), 0.40, 0.32, 86),
    'skirt': ((565, 635, 969, 884), 0.42, 0.35, 84),
    'gingham': ((1062, 636, 1431, 874), 0.41, 0.34, 85),
}
# Tops are fitted to the body: each sleeve is bent down at the shoulder so it follows the
# doll's arms (the sheet draws them sticking out flat), then the top is scaled evenly
# (no stretching) so its body matches the doll's torso, with the hem over the waistband.
TOPS = {  # box on clothing sheet, torso width, hem y (composing px), sleeve bend (deg),
          # rows used to find the torso edges (fraction of height), shoulder joint row
    'cardigan': ((93, 170, 483, 481), 128, 425, 40, 0.62, None),
    'blouse': ((581, 169, 955, 478), 128, 425, 40, 0.62, None),
    'hoodie': ((1026, 147, 1467, 482), 138, 432, 5, 0.9, 110),  # long sleeves already droop
}
BODY_CX = DCX      # body layers are centred under the face, so clothes share that line

def bend_sleeves(sub, theta, frac, joint=None, ramp=70, pad=200):
    """Swing both sleeves down by theta degrees about the shoulder joint. The turn grows
    smoothly with distance from the torso edge, so the shoulder seam stays joined."""
    a = np.pad(sub, ((pad, pad), (pad, pad), (0, 0))).astype(float)
    m = a[..., 3] > 60
    ys = np.nonzero(m.any(1))[0]; lo = ys.min() + int((ys.max() - ys.min()) * frac)
    cols = [np.nonzero(m[y])[0] for y in range(lo, ys.max() - 12) if m[y].any()]
    tl = int(np.median([c.min() for c in cols])); tr = int(np.median([c.max() for c in cols]))
    pre = a.copy(); pre[..., :3] *= pre[..., 3:4] / 255
    H, W = m.shape; yy, xx = np.mgrid[0:H, 0:W].astype(float)
    SX, SY = xx.copy(), yy.copy()
    for side, px in ((-1, tl), (1, tr)):
        col = m[:, px + 6 * side]; y0 = np.nonzero(col)[0].min(); y = y0
        while col[y + 1]: y += 1
        py = float(joint + pad if joint is not None else (y0 + y) / 2)
        dx, dy = xx - px, yy - py
        sx = xx.copy()
        for _ in range(8):  # find the source point (the turn depends on where it came from)
            d = np.clip((sx - px) * side / ramp, 0, 1); t = d * d * (3 - 2 * d)
            ang = side * np.radians(theta) * t
            c, s = np.cos(ang), np.sin(ang)
            sx = px + c * dx - s * dy
            sy = py + s * dx + c * dy
        sel = (xx - px) * side > 0
        SX = np.where(sel, sx, SX); SY = np.where(sel, sy, SY)
    out = np.stack([ndi.map_coordinates(pre[..., k], [SY, SX], order=1) for k in range(4)], -1)
    al = out[..., 3:4]; out[..., :3] = np.where(al > 0.5, out[..., :3] * 255 / np.maximum(al, 1e-3), 0)
    return out, tl, tr

def top_layer(key):
    b, tw, hem, theta, frac, joint = TOPS[key]
    sub = sheet('clothing.png')[b[1]:b[3], b[0]:b[2]]
    out, tl, tr = bend_sleeves(sub, theta, frac, joint)
    ys = np.nonzero((out[..., 3] > 60).any(1))[0]
    s = tw / (tr - tl)
    return put(out, s, (tl + tr) / 2, ys.max(), BODY_CX, hem, size=(DW, DH))

def clothing_layer(key):
    if key in TOPS:
        return top_layer(key)
    b, sx, sy, dy = CLOTHES[key]
    sub = sheet('clothing.png')[b[1]:b[3], b[0]:b[2]]
    return put(sub, sx, sub.shape[1] / 2, 0, BODY_CX, DCHIN + dy, sy=sy, size=(DW, DH))

def doll():
    for k in ('dress', 'base'):
        save(doll_out(body_layer(k)), 'doll', 'body-' + k + '.png')
    for k in list(TOPS) + list(CLOTHES):
        kind = 'top' if k in TOPS else 'bottom'
        save(doll_out(clothing_layer(k)), 'doll', kind + '-' + k + '.png')
        # small picker icon
        b = (TOPS.get(k) or CLOTHES[k])[0]; t = to_img(sheet('clothing.png')[b[1]:b[3], b[0]:b[2]]); t.thumbnail((150, 150))
        save(t, 'ui', 'cloth-' + k + '.png')
    for s in HEADS:
        for e in FACES:
            save(doll_out(head_layer(s, e)), 'doll', 'head-%s-%s.png' % (s, e))

# ---------------------------------------------------------------- animations and poses
def frames(name, prefix, cells, height=565 * DOLL):
    a = sheet(name)
    boxes = [c for c in components(a) if (c[2] - c[0]) * (c[3] - c[1]) > 40000]
    boxes.sort(key=lambda c: (c[1] > a.shape[0] / 2, c[0]))
    scale = None
    for i, (x0, y0, x1, y1) in enumerate(boxes[:cells]):
        x0 -= 20; y0 = max(0, y0 - 20); x1 += 20; y1 += 4
        f = face_info(a, (x0, y0, x1, y1), SK)
        bot = y0 + np.nonzero((a[y0:y1, x0:x1, 3] > 60).any(1))[0].max()
        if scale is None:  # frame 1 sets the sheet's scale: hair top to feet
            top = y0 + np.nonzero((a[y0:y1, x0:x1, 3] > 60).any(1))[0].min()
            scale = height / (bot - top)
        cx = (f['bbox'][0] + f['bbox'][2]) / 2
        sub = a[y0:y1, x0:x1]
        save(put(sub, scale, cx - x0, bot - y0), 'anim', '%s-%d.png' % (prefix, i + 1))

def poses():
    mc = sheet('main character.png')
    box = (548, 60, 980, 600)  # sitting, hugging knees
    cx, bot = foot_anchor(mc, box)
    save(put(mc[box[1]:box[3], box[0]:box[2]], MAIN, cx - box[0], bot - box[1]), 'sprites', 'player-sit.png')
    for fname, key in [('berry friend.png', 'berry'), ('bunny friend.png', 'bunny'),
                       ('kitty friend.png', 'kitty'), ('squirrel friend.png', 'squirrel')]:
        a = sheet(fname)
        boxes = components(a)
        top = sorted([c for c in boxes if c[3] < a.shape[0] * 0.62 and (c[2] - c[0]) > 150], key=lambda c: c[0])
        for pose, b in zip(['stand', 'wave'], top[:2]):
            b = (b[0] - 12, max(0, b[1] - 12), b[2] + 12, b[3] + 6)
            cx, bot = foot_anchor(a, b)
            if pose == 'wave':  # the waving arm shifts the bbox; reuse the standing pose's centre logic
                pass
            save(put(largest_parts(a[b[1]:b[3], b[0]:b[2]], 0.002), MAIN, cx - b[0], bot - b[1]), 'friends', '%s-%s.png' % (key, pose))
    # portraits for the dialogue bubble: the four busts on the bottom row of each friend sheet
    for fname, key in [('berry friend.png', 'berry'), ('bunny friend.png', 'bunny'),
                       ('kitty friend.png', 'kitty'), ('squirrel friend.png', 'squirrel')]:
        a = sheet(fname)
        busts = sorted([c for c in components(a) if c[1] > a.shape[0] * 0.5 and (c[2] - c[0]) > 150], key=lambda c: c[0])
        # which bust (left to right) reads as each mood differs per sheet
        order = {'berry': 'calm think smile joy', 'bunny': 'calm smile think joy',
                 'kitty': 'calm joy think smile', 'squirrel': 'calm smile think joy'}[key].split()
        for mood, b in zip(order, busts[:4]):
            t = to_img(a[b[1]:b[3], b[0]:b[2]]); t.thumbnail((180, 180), Image.LANCZOS)
            save(t, 'friends', '%s-face-%s.png' % (key, mood))

if __name__ == '__main__':
    backgrounds()
    doll()
    frames('teeth brushing sheet.png', 'teeth', 6)
    frames('hair wash sheet.png', 'wash', 6)
    poses()
