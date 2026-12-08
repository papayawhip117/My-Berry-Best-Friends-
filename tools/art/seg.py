import numpy as np
from PIL import Image
from scipy import ndimage as ndi

def load(path):
    im = Image.open(path).convert('RGBA')
    return np.array(im).astype(np.float32)

def bg_color(a):
    b = np.concatenate([a[:6].reshape(-1,4), a[-6:].reshape(-1,4), a[:, :6].reshape(-1,4), a[:, -6:].reshape(-1,4)])
    return np.median(b[:, :3], axis=0)

def remove_bg(a, tol=22, soft=14, enclosed_tol=None, enclosed_min=400):
    """Flood-remove the flat sheet background connected to the border.
    Optionally also remove enclosed pockets that closely match the bg colour."""
    rgb = a[..., :3]
    bg = bg_color(a)
    d = np.sqrt(((rgb - bg) ** 2).sum(-1))
    near = d < tol
    lab, n = ndi.label(near)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    rm = np.isin(lab, list(border))
    if enclosed_tol is not None:
        tight = d < enclosed_tol
        lab2, n2 = ndi.label(tight)
        sizes = ndi.sum(np.ones_like(d), lab2, range(1, n2 + 1))
        big = [i + 1 for i, s in enumerate(sizes) if s >= enclosed_min]
        rm |= np.isin(lab2, big)
    # soft edge band: pixels next to removed area get alpha from colour distance
    band = ndi.binary_dilation(rm, iterations=2) & ~rm
    alpha = np.where(rm, 0.0, 255.0)
    ramp = np.clip((d - tol) / soft, 0, 1) * 255
    alpha = np.where(band, np.minimum(alpha, ramp), alpha)
    out = a.copy()
    out[..., 3] = np.minimum(a[..., 3], alpha)
    return out, bg

def components(a, min_area=3000, merge=12):
    fg = a[..., 3] > 40
    fgm = ndi.binary_dilation(fg, iterations=merge)
    lab, n = ndi.label(fgm)
    boxes = []
    for sl in ndi.find_objects(lab):
        h = sl[0].stop - sl[0].start; w = sl[1].stop - sl[1].start
        if h * w >= min_area:
            boxes.append((sl[1].start + merge, sl[0].start + merge, sl[1].stop - merge, sl[0].stop - merge))
    boxes.sort(key=lambda b: (round(b[1] / 200), b[0]))
    return boxes

def save(a, path, box=None):
    im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
    if box: im = im.crop(box)
    im.save(path, optimize=True)
    return im
