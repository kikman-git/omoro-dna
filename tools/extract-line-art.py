"""Isolate the head line art from the reference roughs embedded in the workbook.

The roughs are flat PNGs with the ウズ baked in. The outline is near-black and
unsaturated while every ウズ is either saturated or mid-grey, so thresholding on
darkness and dropping saturated pixels recovers the drawing on its own — which
lets the app keep the original artwork and still place live ウズ inside it.

Usage: python3 tools/extract-line-art.py <image1.png> <image2.png>
"""
import sys
from PIL import Image
import numpy as np
from scipy import ndimage

INK = (0x23, 0x20, 0x1b)
SCAN_INK = (0x5c, 0x56, 0x4c)


def isolate(path, dark_cut, soft, sat_cut, ink):
    a = np.asarray(Image.open(path).convert('RGB')).astype(np.float32)
    mx, mn = a.max(2), a.min(2)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1), 0)
    lum = 0.299 * a[..., 0] + 0.587 * a[..., 1] + 0.114 * a[..., 2]
    alpha = np.clip((dark_cut - lum) / soft, 0, 1)
    alpha[sat > sat_cut] = 0
    return alpha, ink


def crop_tight(alpha, box, pad=6):
    sub = alpha[box[1]:box[3], box[0]:box[2]]
    ys, xs = np.nonzero(sub > 0.12)
    return sub[max(ys.min() - pad, 0):ys.max() + pad, max(xs.min() - pad, 0):xs.max() + pad]


def save(alpha, ink, path):
    out = np.zeros((*alpha.shape, 4), np.uint8)
    out[..., 0], out[..., 1], out[..., 2] = ink
    out[..., 3] = (alpha * 255).astype(np.uint8)
    Image.fromarray(out, 'RGBA').save(path, optimize=True)
    print(path, alpha.shape[1], 'x', alpha.shape[0])


def main(src1, src2):
    alpha, ink = isolate(src1, 110.0, 70.0, 0.20, INK)
    save(crop_tight(alpha, (90, 240, 840, 960)), ink, 'assets/head.png')

    alpha, ink = isolate(src2, 165.0, 80.0, 0.16, SCAN_INK)
    alpha = crop_tight(alpha, (60, 560, 800, 1330))

    # One ウズ sits close enough to the outline's tone to survive; it is a compact
    # blob distinct from the head and brain arcs, so drop it by connected component.
    lbl, count = ndimage.label(alpha > 0.12, structure=np.ones((3, 3)))
    for i in range(1, count + 1):
        sel = lbl == i
        ys, xs = np.nonzero(sel)
        area = sel.sum()
        compact = (xs.max() - xs.min()) < 90 and (ys.max() - ys.min()) < 60
        if 300 < area < 1500 and compact and alpha[sel].max() < 0.6:
            alpha[sel] = 0
        elif 1000 < area < 1400 and (xs.max() - xs.min()) < 90:
            alpha[sel] = 0

    # The rough's own scan line erased a band across both outlines; a vertical
    # closing restricted to that band reconnects the near-vertical strokes.
    closed = ndimage.grey_closing(alpha, size=(31, 1))
    band = slice(266, 304)
    alpha[band] = np.maximum(alpha[band], closed[band])

    save(alpha, ink, 'assets/head-scan.png')


if __name__ == '__main__':
    main(*sys.argv[1:3])
