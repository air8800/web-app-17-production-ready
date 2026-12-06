import os
import cv2
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter, ImageDraw

ART_DIR = r'C:\Users\pro35\.gemini\antigravity\brain\3f5a4a02-8832-4b8b-9bc5-932b75bd78d6'
HI_DIR = os.path.join(ART_DIR, 'scratch', 'hi_res')
OUT_DIR = os.path.join('public', 'ecom', 'products')
RAW_DIR = os.path.join('public', 'ecom', 'raw_products')


def save_webp(pil_img, name, size=1000):
    if pil_img.size != (size, size):
        pil_img = pil_img.resize((size, size), Image.Resampling.LANCZOS)
    out = os.path.join(OUT_DIR, f'{name}.webp')
    pil_img.convert('RGB').save(out, 'WEBP', quality=92, method=6)
    print(f'[OK] Updated {out}')


def build_clean_architectural_studio(size=1000, tone='warm_stone'):
    """Clean, non-tiling natural minimalist sunlit plaster/stone sweep with subtle architectural depth."""
    rng = np.random.default_rng(108)
    if tone == 'warm_stone':
        base_top = np.array([247.0, 244.0, 238.0])
        base_bot = np.array([232.0, 226.0, 216.0])
    else:
        base_top = np.array([245.0, 245.0, 247.0])
        base_bot = np.array([228.0, 228.0, 232.0])

    y = np.linspace(0, 1, size)[:, None, None]
    x = np.linspace(0, 1, size)[None, :, None]

    # Soft studio sweep gradient
    bg = base_top * (1 - y) + base_bot * y

    # Subtle diagonal sunlit beam from top-left + gentle natural leaf/window gobo shadow
    diag = x * 0.65 + y * 0.35
    sunbeam = np.exp(-((diag - 0.38) ** 2) / (2 * 0.22 ** 2)) * 9.0
    gobo1 = np.exp(-((diag - 0.14) ** 2) / (2 * 0.08 ** 2)) * (-7.0)
    gobo2 = np.exp(-((diag - 0.85) ** 2) / (2 * 0.14 ** 2)) * (-8.0)

    # Very fine micro tactile paper/plaster grain (no patterns, pure organic micro-noise)
    grain = rng.normal(0, 1.8, (size, size, 1))
    bg = np.clip(bg + sunbeam + gobo1 + gobo2 + grain, 0, 255).astype(np.uint8)
    bg_pil = Image.fromarray(bg, 'RGB')

    # Add crisp subtle architectural travertine desk podium card rotated subtly
    slab_w, slab_h = 840, 840
    slab_arr = np.zeros((slab_h, slab_w, 4), dtype=np.uint8)
    s_base = np.array([240.0, 234.0, 224.0]) if tone == 'warm_stone' else np.array([242.0, 241.0, 243.0])
    sy = np.linspace(0, 1, slab_h)[:, None, None]
    s_rgb = s_base - sy * 6.0 + rng.normal(0, 2.2, (slab_h, slab_w, 1))
    slab_arr[:, :, :3] = np.clip(s_rgb, 0, 255).astype(np.uint8)
    slab_arr[:, :, 3] = 255
    slab = Image.fromarray(slab_arr, 'RGBA')

    mask = Image.new('L', (slab_w, slab_h), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, slab_w, slab_h], radius=28, fill=255)
    slab.putalpha(mask)

    slab_rot = slab.rotate(-8, resample=Image.Resampling.BICUBIC, expand=True)
    sh = Image.new('RGBA', slab_rot.size, (40, 34, 28, 0))
    sh.putalpha(slab_rot.split()[3].point(lambda p: int(p * 0.14)))
    sh = sh.filter(ImageFilter.GaussianBlur(18))

    px = (size - slab_rot.width) // 2 + 12
    py = (size - slab_rot.height) // 2 + 8
    out_rgba = bg_pil.convert('RGBA')
    out_rgba.paste(sh, (px + 12, py + 18), sh)
    out_rgba.paste(slab_rot, (px, py), slab_rot)
    return out_rgba.convert('RGB')


def composite_shadow(bg_rgb, obj_rgba, pos_x, pos_y, blur_r=18, offset=(16, 22), opacity=0.36):
    bg_rgba = bg_rgb.convert('RGBA')
    alpha = obj_rgba.split()[3]
    sh = Image.new('RGBA', obj_rgba.size, (26, 22, 18, 0))
    sh.putalpha(alpha.point(lambda p: int(p * opacity)))
    sh = sh.filter(ImageFilter.GaussianBlur(blur_r))

    sh_tight = Image.new('RGBA', obj_rgba.size, (18, 14, 12, 0))
    sh_tight.putalpha(alpha.point(lambda p: int(p * opacity * 0.7)))
    sh_tight = sh_tight.filter(ImageFilter.GaussianBlur(5))

    bg_rgba.paste(sh, (pos_x + offset[0], pos_y + offset[1]), sh)
    bg_rgba.paste(sh_tight, (pos_x + 4, pos_y + 6), sh_tight)
    bg_rgba.paste(obj_rgba, (pos_x, pos_y), obj_rgba)
    return bg_rgba.convert('RGB')


def fix_executive_folio():
    src = os.path.join(RAW_DIR, 'sticky-executive-folio.webp')
    img = cv2.imread(src)
    h, w = img.shape[:2]
    # Remove bottom watermark row cleanly before matting
    img_clean = img[:int(h * 0.905), :]
    # Upscale cleanly first
    img_up = cv2.resize(img_clean, (0, 0), fx=2.4, fy=2.4, interpolation=cv2.INTER_LANCZOS4)

    # Fixed-range flood fill from pure white padded borders!
    pad = 16
    padded = cv2.copyMakeBorder(img_up, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=(255, 255, 255))
    ph, pw = padded.shape[:2]
    ff_mask = np.zeros((ph + 2, pw + 2), np.uint8)
    flags = 4 | cv2.FLOODFILL_MASK_ONLY | cv2.FLOODFILL_FIXED_RANGE | (255 << 8)
    cv2.floodFill(padded, ff_mask, (0, 0), (0, 0, 0), (24, 24, 24), (24, 24, 24), flags)

    bg_mask = ff_mask[1 + pad:-1 - pad, 1 + pad:-1 - pad]
    fg_mask = (bg_mask == 0).astype(np.uint8) * 255

    # Also remove pure white inside the 6 binder holes on left edge ONLY (left 40% x, dark perimeter enclosed holes)
    hsv = cv2.cvtColor(img_up, cv2.COLOR_BGR2HSV)
    ih, iw = img_up.shape[:2]
    xs = np.arange(iw)[None, :]
    hole_white = (fg_mask > 0) & (hsv[:, :, 2] > 235) & (hsv[:, :, 1] < 22) & (xs < iw * 0.44)
    fg_mask[hole_white] = 0

    # Smooth feather + 1px anti-fringe erosion
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    fg_mask = cv2.morphologyEx(fg_mask, cv2.MORPH_OPEN, kernel)
    fg_mask = cv2.erode(fg_mask, kernel, iterations=1)
    alpha = cv2.GaussianBlur(fg_mask, (3, 3), 0)

    b, g, r = cv2.split(img_up)
    rgba = cv2.merge([r, g, b, alpha])
    obj = Image.fromarray(rgba)
    bbox = obj.getbbox()
    if bbox:
        obj = obj.crop(bbox)

    obj = ImageEnhance.Color(obj).enhance(1.06)
    obj = ImageEnhance.Contrast(obj).enhance(1.05)
    obj = ImageEnhance.Sharpness(obj).enhance(1.15)

    # Fit cleanly onto travertine slab
    bg = build_clean_architectural_studio(1000, tone='warm_stone')
    target_w = 780
    target_h = int(obj.height * (target_w / obj.width))
    if target_h > 780:
        target_h = 780
        target_w = int(obj.width * (target_h / obj.height))
    obj = obj.resize((target_w, target_h), Image.Resampling.LANCZOS)

    px = (1000 - target_w) // 2
    py = (1000 - target_h) // 2
    final = composite_shadow(bg, obj, px, py, blur_r=18, offset=(14, 20), opacity=0.38)
    save_webp(final, 'sticky-executive-folio', 1000)


def fix_morandi_tabs():
    src = os.path.join(HI_DIR, 'sticky-morandi-tabs', 'gal_0.webp')
    img = cv2.imread(src)

    # 1. Extract TOP frosted strip WITHOUT the bright pink background bleed around it:
    # Let's segment the clear frosted plastic ruler card strictly:
    # Notice top frosted card corners in 832x832: (228, 16), (822, 198), (754, 418), (144, 224)
    poly_top = np.array([(228, 16), (822, 198), (754, 418), (144, 224)], dtype=np.int32)
    mask_top = np.zeros(img.shape[:2], dtype=np.uint8)
    cv2.fillPoly(mask_top, [poly_top], 255)
    # Neutralize ONLY the light pink translucent plastic carrier background (where pink hue/high value/low blue-vs-red) while keeping blue/violet tabs crisp!
    b, g, r = cv2.split(img)
    # In BGR, the pink carrier has r > b + 15 and g < r - 10, whereas ALL 10 Morandi tabs have b >= r or dark navy/indigo/lavender tones!
    is_pink_plastic = (mask_top > 0) & (r.astype(np.int16) - b.astype(np.int16) > 8) & (r.astype(np.int16) > 180)
    # Neutralize that translucent acrylic rim to a clean translucent-white frost tone instead of harsh bubble-gum pink!
    img_clean = img.copy()
    gray_val = np.clip((r.astype(np.float32) * 0.35 + g.astype(np.float32) * 0.45 + b.astype(np.float32) * 0.20) + 12, 0, 255)
    for ch_idx, weight in enumerate([0.98, 0.99, 1.00]):
        ch = img_clean[:, :, ch_idx].astype(np.float32)
        ch[is_pink_plastic] = ch[is_pink_plastic] * 0.25 + gray_val[is_pink_plastic] * 0.75 * weight
        img_clean[:, :, ch_idx] = np.clip(ch, 0, 255).astype(np.uint8)

    # Re-create tight slightly rounded card mask for the frosted strip
    mask_top = cv2.GaussianBlur(mask_top, (5, 5), 0)
    b, g, r = cv2.split(img_clean)
    top_rgba = Image.fromarray(cv2.merge([r, g, b, mask_top]))
    top_bbox = top_rgba.getbbox()
    top_obj = top_rgba.crop(top_bbox)

    # 2. Extract Grid Pad with 4 Morandi Tabs cleanly (strictly inside grid edges to zero out any pink edge line)
    poly_grid = np.array([(504, 421), (818, 514), (717, 818), (414, 725)], dtype=np.int32)
    mask_grid = np.zeros(img.shape[:2], dtype=np.uint8)
    cv2.fillPoly(mask_grid, [poly_grid], 255)
    mask_grid = cv2.GaussianBlur(mask_grid, (3, 3), 0)
    bo, go, ro = cv2.split(img)
    grid_rgba = Image.fromarray(cv2.merge([ro, go, bo, mask_grid]))
    grid_obj = grid_rgba.crop(grid_rgba.getbbox())

    # 3. Clean warm architectural travertine studio background (NO kaleidoscope patterns!)
    bg = build_clean_architectural_studio(1000, tone='warm_stone')

    scale = 1.15
    ts_res = top_obj.resize((int(top_obj.width * scale), int(top_obj.height * scale)), Image.Resampling.LANCZOS)
    gp_res = grid_obj.resize((int(grid_obj.width * scale), int(grid_obj.height * scale)), Image.Resampling.LANCZOS)

    ts_res = ImageEnhance.Color(ts_res).enhance(1.10)
    ts_res = ImageEnhance.Contrast(ts_res).enhance(1.06)
    ts_res = ImageEnhance.Sharpness(ts_res).enhance(1.16)

    gp_res = ImageEnhance.Color(gp_res).enhance(1.08)
    gp_res = ImageEnhance.Contrast(gp_res).enhance(1.06)
    gp_res = ImageEnhance.Sharpness(gp_res).enhance(1.16)

    final = composite_shadow(bg, ts_res, (1000 - ts_res.width) // 2, 110, blur_r=14, offset=(10, 14), opacity=0.28)
    final = composite_shadow(final, gp_res, (1000 - gp_res.width) // 2 + 30, 445, blur_r=18, offset=(14, 18), opacity=0.38)
    save_webp(final, 'sticky-morandi-tabs', 1000)


def fix_rabbit_pastel():
    """Patch bottom-right marble area seamlessly using mirrored clean marble texture rather than smeared blur."""
    src = os.path.join(HI_DIR, 'sticky-rabbit-pastel', 'gal_0.webp')
    img = cv2.imread(src)
    h, w = img.shape[:2]  # 1024x1024

    # 1. Clean bottom-left s-923080487 via small tight Telea inpaint (works great for small watermark)
    mask_bl = np.zeros((h, w), dtype=np.uint8)
    cv2.rectangle(mask_bl, (0, int(h * 0.94)), (int(w * 0.25), h), 255, -1)
    img = cv2.inpaint(img, mask_bl, 5, cv2.INPAINT_TELEA)

    # 2. For bottom-right diagonal "Premium Stationery Set | 80 Sheets Per Pad":
    # Sample genuine crisp textured marble patches from clean marble regions just left/bottom of pink pad
    # (Notice x: 0..220, y: 550..880 has pure high-res marble veining! Let's clone cleanly with seamless Poisson clone or smooth alpha feathering!)
    # Check safe marble donor patch: x: 20..220, y: 650..880 -> pure marble desk!
    donor = img[660:880, 15:215].copy()
    donor_resized = cv2.resize(donor, (520, 310), interpolation=cv2.INTER_CUBIC)
    # Target mask strictly covering bottom-right promo text & star sparkle (below pink pad edge!)
    mask_br = np.zeros((h, w), dtype=np.uint8)
    poly_br = np.array([
        [510, 905],
        [980, 725],
        [1024, 725],
        [1024, 1024],
        [510, 1024]
    ], dtype=np.int32)
    cv2.fillPoly(mask_br, [poly_br], 255)
    # Feather mask smoothly 28px so zero seam!
    alpha_br = cv2.GaussianBlur(mask_br, (45, 45), 0).astype(np.float32) / 255.0
    target_roi = img[714:1024, 504:1024].astype(np.float32)
    # Color-match donor luminance to target corner luminance
    donor_f = donor_resized.astype(np.float32)
    donor_f += (target_roi.mean(axis=(0, 1)) - donor_f.mean(axis=(0, 1))) * 0.75
    a_roi = alpha_br[714:1024, 504:1024, None]
    blended = np.clip(donor_f * a_roi + target_roi * (1 - a_roi), 0, 255).astype(np.uint8)
    img[714:1024, 504:1024] = blended

    pil = Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
    pil = ImageEnhance.Color(pil).enhance(1.08)
    pil = ImageEnhance.Contrast(pil).enhance(1.05)
    pil = ImageEnhance.Sharpness(pil).enhance(1.12)
    save_webp(pil, 'sticky-rabbit-pastel', 1000)


def restore_clean_vintage_aesthetic():
    """Keep crisp clean original AI output without blurry patch smears."""
    vin_path = os.path.join(ART_DIR, 'hero_sticky_vintage_aesthetic_1795542195753.jpg')
    im = Image.open(vin_path).convert('RGB')
    im = ImageEnhance.Contrast(im).enhance(1.03)
    im = ImageEnhance.Sharpness(im).enhance(1.05)
    save_webp(im, 'sticky-vintage-aesthetic', 1000)


if __name__ == '__main__':
    fix_executive_folio()
    fix_morandi_tabs()
    fix_rabbit_pastel()
    restore_clean_vintage_aesthetic()
