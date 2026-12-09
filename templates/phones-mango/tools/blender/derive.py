"""
Pixel work that needs no Blender: what turns a rendered master into a shipped picture.

Used inside Blender by render_site.py (for the turntable previews) and outside it by
export_webp.py, so the two cannot drift apart. Arrays are H x W x C floats, display-encoded
colour, straight alpha, row 0 at the BOTTOM of the picture (as Blender hands pixels over).
"""

import numpy as np

PAPER = np.array([244, 241, 234]) / 255.0      # the page, #F4F1EA


def srgb_to_linear(a):
    a = np.asarray(a, dtype=np.float64)
    return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)


def linear_to_srgb(a):
    a = np.clip(np.asarray(a, dtype=np.float64), 0.0, None)
    return np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055)


def area_resize(px, out_w, out_h):
    """Box-filter downscale in linear light; alpha is carried premultiplied."""
    h, w, c = px.shape
    data = srgb_to_linear(np.clip(px[..., :3], 0.0, 1.0))
    if c == 4:
        a = px[..., 3:4].astype(np.float64)
        data = np.concatenate([data * a, a], axis=2)

    def squeeze(arr, n_out, axis):
        n_in = arr.shape[axis]
        if n_in == n_out:
            return arr
        edges = np.linspace(0, n_in, n_out + 1)
        lo = np.floor(edges).astype(int)
        hi = np.minimum(lo + 1, n_in)
        shape = [1, 1, 1]
        shape[axis] = -1
        csum = np.concatenate([np.zeros_like(np.take(arr, [0], axis)), np.cumsum(arr, axis)], axis)
        at = np.take(csum, lo, axis) + (np.take(csum, hi, axis) - np.take(csum, lo, axis)) * (edges - lo).reshape(shape)
        return np.diff(at, axis=axis) / (n_in / n_out)

    data = squeeze(squeeze(data, out_h, 0), out_w, 1)
    if c == 4:
        a = np.clip(data[..., 3:4], 0.0, 1.0)
        rgb = np.where(a > 1e-6, data[..., :3] / np.maximum(a, 1e-6), 0.0)
        return np.concatenate([linear_to_srgb(rgb), a], axis=2)
    return linear_to_srgb(data)


# --------------------------------------------------------------------------------------
# Turntable frames: nothing but the phone and its shadow
# --------------------------------------------------------------------------------------

TURN_NOISE = (4.0 / 255.0, 14.0 / 255.0)   # catcher alpha fainter than this is not shadow
TURN_BODY_END = 0.906                      # the phone stands above this (fraction of the height, from the top)
TURN_FLOOR = (0.835, 0.855, 0.925, 0.95)   # the shadow may lie between these: in over the first pair, out over the second
TURN_SIDES = (0.05, 0.12)                  # and no nearer the left and right edges than this
TURN_SHADOW = 0.8                          # how dark the shadow is let through
TURN_GRAIN = 0.004                         # dither on the phone, the same pattern in every frame


def ramp(v, lo, hi):
    t = np.clip((v - lo) / (hi - lo), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def dilate(mask, radius):
    out = mask
    for axis in (0, 1):
        grown = out.copy()
        for k in range(1, radius + 1):
            grown |= np.roll(out, k, axis) | np.roll(out, -k, axis)
        out = grown
    return out


def clean_alpha(px):
    """The frames are drawn on the page over other things, so nothing may be left in them
    but the phone and its shadow. Sampling noise leaves a breath of alpha, under one percent,
    over the whole catcher: everything fainter than a real shadow goes. The shadow itself is
    kept only on the floor under the phone and fades to nothing well inside the left, right
    and bottom edges; above the floor only the phone and its antialiased rim remain. The
    catcher's pixels are pure black, which is how the shadow is told from the phone."""
    h, w = px.shape[:2]
    a = px[..., 3].astype(np.float64)
    down = 1.0 - (np.arange(h) + 0.5) / h          # 0 at the top of the picture, 1 at the bottom
    across = (np.arange(w) + 0.5) / w
    solid = (a > 0.995) | ((a > 0.5) & (px[..., :3].max(axis=2) > 0.01))
    body = dilate(solid & (down[:, None] <= TURN_BODY_END), 3)
    floor = ramp(down, *TURN_FLOOR[:2]) * (1.0 - ramp(down, *TURN_FLOOR[2:]))
    sides = ramp(np.minimum(across, 1.0 - across), *TURN_SIDES)
    shadow = a * ramp(a, *TURN_NOISE) * floor[:, None] * sides[None, :] * TURN_SHADOW
    out = px.copy()
    out[..., 3] = np.where(body, a, shadow)
    out[..., :3] = np.where(out[..., 3:4] > 0.0, out[..., :3], 0.0)
    return out


def turn_grain(px, seed=20):
    """A film-grain level of noise on the phone, so its long gradients do not band in eight
    bits. One fixed pattern for every frame: nothing shimmers as the frames change."""
    rng = np.random.default_rng(seed)
    noise = rng.normal(0.0, TURN_GRAIN, px.shape[:2])[..., None]
    phone = px[..., :3].max(axis=2, keepdims=True) > 0.01
    out = px.copy()
    out[..., :3] = np.clip(px[..., :3] + noise * phone, 0.0, 1.0)
    return out


def turn_report(raw, px):
    """What the clean-up took off one frame and what is left outside the phone."""
    h, w = px.shape[:2]
    a = px[..., 3]
    rows = np.where((a > 0.5).any(axis=1))[0]
    cols = np.where((a > 0.5).any(axis=0))[0]
    lit = np.where((a > 0).any(axis=1))[0]
    edge = max(float(a[:, : int(w * 0.05)].max()), float(a[:, -int(w * 0.05):].max()), float(a[: int(h * 0.05)].max()))
    return (f"solid from {1 - (rows.max() + 1) / h:.3f} to {1 - rows.min() / h:.3f} of the height, "
            f"{cols.min() / w:.3f} to {(cols.max() + 1) / w:.3f} of the width; any alpha down to {1 - lit.min() / h:.3f}; "
            f"alpha in the outer 5% left, right and bottom {edge:.4f}; removed at most {float((raw[..., 3] - a).max()):.3f}")
