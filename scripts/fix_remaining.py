import cv2
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter, ImageDraw
import os

OUT_DIR = 'public/ecom/products'
RAW_DIR = 'public/ecom/raw_products'

def create_studio_bg(w, h, top_rgb, mid_rgb, bot_rgb):
    bg_arr = np.zeros((h, w, 4), dtype=np.uint8)
    for y in range(h):
        t = y / (h - 1)
        if t < 0.5:
            frac = t / 0.5
            r = int(top_rgb[0] * (1 - frac) + mid_rgb[0] * frac)
            g = int(top_rgb[1] * (1 - frac) + mid_rgb[1] * frac)
            b = int(top_rgb[2] * (1 - frac) + mid_rgb[2] * frac)
        else:
            frac = (t - 0.5) / 0.5
            r = int(mid_rgb[0] * (1 - frac) + bot_rgb[0] * frac)
            g = int(mid_rgb[1] * (1 - frac) + bot_rgb[1] * frac)
            b = int(mid_rgb[2] * (1 - frac) + bot_rgb[2] * frac)
        bg_arr[y, :, 0] = r
        bg_arr[y, :, 1] = g
        bg_arr[y, :, 2] = b
        bg_arr[y, :, 3] = 255

    Y, X = np.ogrid[:h, :w]
    cx, cy = w / 2, h / 2.3
    dist = np.sqrt((X - cx)**2 + (Y - cy)**2)
    max_dist = np.sqrt((w/2)**2 + (h/2)**2)
    glow = np.clip(1.0 - (dist / (max_dist * 0.85)), 0, 1)

    for c in range(3):
        bg_arr[:, :, c] = np.clip(bg_arr[:, :, c].astype(np.int32) + (glow * 10).astype(np.int32), 0, 255).astype(np.uint8)
    return Image.fromarray(bg_arr)

def fix_highlighter_strips():
    raw = cv2.imread(f'{RAW_DIR}/sticky-highlighter-strips.webp')
    h, w = raw.shape[:2]
    x1, y1 = int(w * 0.38), int(h * 0.12)
    x2, y2 = int(w * 0.77), int(h * 0.78)
    crop = raw[y1:y2, x1:x2]
    ch_h, ch_w = crop.shape[:2]

    clean_mask = np.zeros((ch_h, ch_w), dtype=np.uint8)
    # Arched semi-circle strictly within black header
    cv2.circle(clean_mask, (int(ch_w*0.62), int(ch_h*0.18)), int(ch_w*0.17), 255, -1)
    # Body polygon cleanly inside black edges (avoiding white text/paper)
    poly = np.array([
        [int(ch_w*0.50), int(ch_h*0.18)],
        [int(ch_w*0.80), int(ch_h*0.18)],
        [int(ch_w*0.55), int(ch_h*0.96)],
        [int(ch_w*0.06), int(ch_h*0.96)]
    ], dtype=np.int32)
    cv2.fillPoly(clean_mask, [poly], 255)
    clean_mask = cv2.GaussianBlur(clean_mask, (5, 5), 0)

    b, g, r = cv2.split(crop)
    rgba = cv2.merge([r, g, b, clean_mask])
    obj = Image.fromarray(rgba)
    bbox = obj.getbbox()
    if bbox: obj = obj.crop(bbox)

    obj = ImageEnhance.Color(obj).enhance(1.18)
    obj = ImageEnhance.Contrast(obj).enhance(1.10)
    obj = ImageEnhance.Sharpness(obj).enhance(1.25)

    bg = create_studio_bg(800, 800, (255, 255, 255), (250, 251, 254), (240, 244, 250))
    target_h = 580
    target_w = int(obj.width * (target_h / obj.height))
    obj = obj.resize((target_w, target_h), Image.Resampling.LANCZOS)

    shadow_w = int(target_w * 0.90)
    shadow_h = 42
    shadow = Image.new('RGBA', (shadow_w, shadow_h), (0, 0, 0, 0))
    s_arr = np.array(shadow)
    sy, sx = np.ogrid[:shadow_h, :shadow_w]
    s_mask = np.clip(1.0 - ((sx - shadow_w/2)/(shadow_w/2))**2 - ((sy - shadow_h/2)/(shadow_h/2))**2, 0, 1)
    s_arr[:, :, 0], s_arr[:, :, 1], s_arr[:, :, 2] = 50, 60, 75
    s_arr[:, :, 3] = (s_mask * 65).astype(np.uint8)
    shadow = Image.fromarray(s_arr).filter(ImageFilter.GaussianBlur(16))

    pos_x = (800 - target_w) // 2
    pos_y = 100
    bg.paste(shadow, (pos_x + (target_w - shadow_w)//2, pos_y + target_h - 20), shadow)
    bg.paste(obj, (pos_x, pos_y), obj)
    bg.convert('RGB').save(f'{OUT_DIR}/sticky-highlighter-strips.webp', 'WEBP', quality=95)
    print('Cleaned sticky-highlighter-strips.webp')

def fix_pocket_notepads():
    raw = cv2.imread(f'{RAW_DIR}/diary-pocket-notepads-pack4.webp')
    h, w = raw.shape[:2]
    # Precise per-notepad bounding
    pads_coords = [
        # Pink Peace (top-left): w*0.228 to w*0.475, h*0.19 to h*0.515
        (int(w*0.228), int(h*0.19), int(w*0.475), int(h*0.515)),
        # Mint Bloom (top-right): w*0.512 to w*0.760, h*0.13 to h*0.455
        (int(w*0.512), int(h*0.13), int(w*0.760), int(h*0.455)),
        # Blue Hug Me (bot-left): w*0.232 to w*0.482, h*0.575 to h*0.895
        (int(w*0.232), int(h*0.575), int(w*0.482), int(h*0.895)),
        # Yellow Grow (bot-right): w*0.518 to w*0.768, h*0.515 to h*0.835
        (int(w*0.518), int(h*0.515), int(w*0.768), int(h*0.835))
    ]

    bg = create_studio_bg(800, 800, (255, 255, 255), (250, 252, 255), (240, 245, 252))
    pad_images = []
    for x1, y1, x2, y2 in pads_coords:
        crop = raw[y1:y2, x1:x2]
        ch_h, ch_w = crop.shape[:2]
        mask = Image.new('L', (ch_w, ch_h), 0)
        draw = ImageDraw.Draw(mask)
        draw.rounded_rectangle([0, 0, ch_w, ch_h], radius=16, fill=255)
        b, g, r = cv2.split(crop)
        rgba = cv2.merge([r, g, b, np.array(mask)])
        pad_pil = Image.fromarray(rgba)
        pad_pil = ImageEnhance.Color(pad_pil).enhance(1.12)
        pad_pil = ImageEnhance.Contrast(pad_pil).enhance(1.06)
        pad_pil = ImageEnhance.Sharpness(pad_pil).enhance(1.20)
        pad_pil = pad_pil.resize((245, 330), Image.Resampling.LANCZOS)
        pad_images.append(pad_pil)

    grid_positions = [
        (130, 85),   # Pink
        (425, 85),   # Mint
        (130, 445),  # Blue
        (425, 445)   # Yellow
    ]

    for (px, py), pad in zip(grid_positions, pad_images):
        sw, sh = 230, 28
        shadow = Image.new('RGBA', (sw, sh), (0, 0, 0, 0))
        s_arr = np.array(shadow)
        sy, sx = np.ogrid[:sh, :sw]
        s_mask = np.clip(1.0 - ((sx - sw/2)/(sw/2))**2 - ((sy - sh/2)/(sh/2))**2, 0, 1)
        s_mask = np.clip(1.0 - ((sx - sw/2)/(sw/2))**2 - ((sy - sh/2)/(sh/2))**2, 0, 1)
        s_arr[:, :, 0], s_arr[:, :, 1], s_arr[:, :, 2] = 60, 70, 80
        s_arr[:, :, 3] = (s_mask * 55).astype(np.uint8)
        shadow = Image.fromarray(s_arr).filter(ImageFilter.GaussianBlur(10))
        bg.paste(shadow, (px + (pad.width - sw)//2, py + pad.height - 12), shadow)
        bg.paste(pad, (px, py), pad)

    bg.convert('RGB').save(f'{OUT_DIR}/diary-pocket-notepads-pack4.webp', 'WEBP', quality=95)
    print('Cleaned diary-pocket-notepads-pack4.webp')

def fix_rabbit_pastel():
    raw = cv2.imread(f'{RAW_DIR}/sticky-rabbit-pastel.webp')
    h, w = raw.shape[:2]
    # Crop inside table, excluding top plants/clips and bottom text
    x1, y1 = int(w * 0.08), int(h * 0.14)
    x2, y2 = int(w * 0.93), int(h * 0.77)
    crop = raw[y1:y2, x1:x2]
    ch_h, ch_w = crop.shape[:2]

    mask = Image.new('L', (ch_w, ch_h), 0)
    draw = ImageDraw.Draw(mask)
    draw.rounded_rectangle([0, 0, ch_w, ch_h], radius=24, fill=255)

    b, g, r = cv2.split(crop)
    rgba = cv2.merge([r, g, b, np.array(mask)])
    obj = Image.fromarray(rgba)
    obj = ImageEnhance.Color(obj).enhance(1.14)
    obj = ImageEnhance.Contrast(obj).enhance(1.06)
    obj = ImageEnhance.Sharpness(obj).enhance(1.22)

    bg = create_studio_bg(800, 800, (255, 254, 254), (252, 248, 252), (244, 237, 246))
    target_h = 580
    target_w = int(obj.width * (target_h / obj.height))
    if target_w > 720:
        target_w = 720
        target_h = int(obj.height * (target_w / obj.width))
    obj = obj.resize((target_w, target_h), Image.Resampling.LANCZOS)

    shadow_w = int(target_w * 0.94)
    shadow_h = 44
    shadow = Image.new('RGBA', (shadow_w, shadow_h), (0, 0, 0, 0))
    s_arr = np.array(shadow)
    sy, sx = np.ogrid[:shadow_h, :shadow_w]
    s_mask = np.clip(1.0 - ((sx - shadow_w/2)/(shadow_w/2))**2 - ((sy - shadow_h/2)/(shadow_h/2))**2, 0, 1)
    s_arr[:, :, 0], s_arr[:, :, 1], s_arr[:, :, 2] = 60, 45, 65
    s_arr[:, :, 3] = (s_mask * 65).astype(np.uint8)
    shadow = Image.fromarray(s_arr).filter(ImageFilter.GaussianBlur(16))

    pos_x = (800 - target_w) // 2
    pos_y = (800 - target_h) // 2 - 10
    bg.paste(shadow, (pos_x + (target_w - shadow_w)//2, pos_y + target_h - 22), shadow)
    bg.paste(obj, (pos_x, pos_y), obj)
    bg.convert('RGB').save(f'{OUT_DIR}/sticky-rabbit-pastel.webp', 'WEBP', quality=95)
    print('Cleaned sticky-rabbit-pastel.webp')

if __name__ == '__main__':
    fix_highlighter_strips()
    fix_pocket_notepads()
    fix_rabbit_pastel()
