import numpy as np
from scipy import ndimage as ndi

def skin_mask(a, skin, tol=26):
    d = np.sqrt(((a[..., :3] - np.array(skin)) ** 2).sum(-1))
    return (d < tol) & (a[..., 3] > 200)

def face_info(a, box, skin, tol=26):
    x0, y0, x1, y1 = box
    sub = a[y0:y1, x0:x1]
    m = skin_mask(sub, skin, tol)
    db = np.sqrt(((sub[..., :3] - np.array([250, 196, 172])) ** 2).sum(-1))
    m |= (db < 34) & (sub[..., 3] > 200)
    m = ndi.binary_opening(m, iterations=1)
    lab, n = ndi.label(m)
    sizes = ndi.sum(m, lab, range(1, n + 1))
    # the face: largest component in upper 75% of the box
    k = int(np.argmax(sizes)) + 1
    comp = lab == k
    filled = ndi.binary_fill_holes(comp)
    # cut the neck off: below the widest row, stop where the shape narrows sharply
    w = filled.sum(1); r = int(np.argmax(w))
    narrow = np.nonzero(w[r:] < 0.25 * w.max())[0]
    if len(narrow):  # the face may run on into the neck: cut where it gets narrow
        filled[r + narrow[0]:] = False; comp = comp & filled
    ys, xs = np.nonzero(filled)
    return dict(comp=comp, filled=filled, x0=x0, y0=y0, bbox=(xs.min() + x0, ys.min() + y0, xs.max() + x0, ys.max() + y0),
                cx=xs.mean() + x0, cy=ys.mean() + y0, chin=ys.max() + y0)
