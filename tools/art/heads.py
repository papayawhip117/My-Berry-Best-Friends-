import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from face import face_info, skin_mask

SK = (254, 226, 202)

def is_hair(a):
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    return (r > 140) & (b > 110) & (g < np.minimum(r, b) - 20) & (a[..., 3] > 60) & (b > g + 25) & (r - b < 65)

def is_dark(a):
    return (a[..., :3].sum(-1) < 400) & (a[..., 3] > 40)

def head_cut(a, box, f, neck_pad=10):
    """Return RGBA crop of the head: everything above the chin, plus hair locks below it."""
    x0, y0, x1, y1 = box
    sub = a[y0:y1, x0:x1].copy()
    chin = f['chin'] - y0
    fx0, _, fx1, _ = f['bbox']; fx0 -= x0; fx1 -= x0
    hair = is_hair(sub)
    near_hair = ndi.binary_dilation(hair, iterations=9)
    keep = np.zeros(sub.shape[:2], bool)
    keep[:chin + 1] = True
    # chin outline thickness under the face
    filled = f['filled']
    chin_outline = ndi.binary_dilation(filled, iterations=neck_pad) & ~filled
    keep |= chin_outline & is_dark(sub)
    below = np.zeros_like(keep); below[chin + 1:] = True
    keep |= below & (hair | (near_hair & is_dark(sub)))
    # never keep body/collar pixels straight under the face
    neck = np.zeros_like(keep)
    neck[chin + neck_pad + 1:, fx0 + 6:fx1 - 6] = True
    keep &= ~(neck & ~hair)
    # drop small islands
    lab, n = ndi.label(keep & (sub[..., 3] > 20))
    if n:
        sizes = ndi.sum(np.ones(keep.shape), lab, range(1, n + 1))
        big = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > 150])
        keep &= big
    out = sub.copy()
    out[..., 3] = np.where(keep, out[..., 3], 0)
    return out

def features(a, box, f, erode=5, tol=26):
    """Facial features (eyes, mouth, blush, brows) as an RGBA patch over transparent skin."""
    x0, y0, x1, y1 = box
    sub = a[y0:y1, x0:x1]
    inner = ndi.binary_erosion(f['filled'], iterations=erode)
    d = np.sqrt(((sub[..., :3] - np.array(SK)) ** 2).sum(-1))
    alpha = np.clip((d - 8) / 34, 0, 1) * inner
    s = np.array(SK, np.float32)
    al = np.maximum(alpha, 1e-3)[..., None]
    col = (sub[..., :3] - (1 - al) * s) / al
    out = np.zeros_like(sub)
    out[..., :3] = np.clip(col, 0, 255)
    out[..., 3] = alpha * 255
    return out

def blank(head, f, box, erode=4):
    """Paint over the face interior with skin so new features can go on top."""
    x0, y0 = box[0], box[1]
    inner = ndi.binary_erosion(f['filled'], iterations=erode)
    out = head.copy()
    # soft inpaint: blur of skin pixels
    sk = skin_mask(head, SK, 26) & f['filled']
    col = np.zeros_like(head[..., :3]); w = np.zeros(head.shape[:2])
    col[sk] = head[..., :3][sk]; w[sk] = 1
    cb = np.stack([ndi.gaussian_filter(col[..., i], 12) for i in range(3)], -1)
    wb = ndi.gaussian_filter(w, 12)[..., None]
    fillc = np.where(wb > 1e-3, cb / np.maximum(wb, 1e-3), np.array(SK))
    repl = inner & ~sk
    out[..., :3][repl] = fillc[repl]
    out[..., 3][inner] = 255
    return out, inner

def paste_features(head, f_t, box_t, feat, f_s, box_s, scale_adj=1.0, dy=0):
    """Scale source features so the source face maps onto the target face; clip to target interior."""
    ws = f_s['filled'].sum(1).max(); wt = f_t['filled'].sum(1).max()
    s = wt / ws * scale_adj
    im = Image.fromarray(feat.astype(np.uint8), 'RGBA')
    im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    # anchor: face centre-x and chin of source
    sx = ((f_s['bbox'][0] + f_s['bbox'][2]) / 2 - box_s[0]) * s
    sy = (f_s['chin'] - box_s[1]) * s
    tx = (f_t['bbox'][0] + f_t['bbox'][2]) / 2 - box_t[0]
    ty = f_t['chin'] - box_t[1] + dy
    layer = Image.new('RGBA', (head.shape[1], head.shape[0]), (0, 0, 0, 0))
    layer.paste(im, (round(tx - sx), round(ty - sy)))
    L = np.array(layer).astype(np.float32)
    clip = ndi.binary_erosion(f_t['filled'], iterations=3)
    L[..., 3] *= clip
    base = Image.fromarray(head.astype(np.uint8), 'RGBA')
    base.alpha_composite(Image.fromarray(L.astype(np.uint8), 'RGBA'))
    return np.array(base).astype(np.float32)
