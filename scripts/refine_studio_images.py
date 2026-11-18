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

# 1. Refine diary-todo-daily-planner
def refine_daily_planner():
    raw = cv2.imread(f'{RAW_DIR}/diary-todo-daily-planner.webp')
    h, w = raw.shape[:2]
    # Grabcut on planner pad
    mask = np.zeros(raw.shape[:2], np.uint8)
    bgdModel = np.zeros((1, 65), np.float64)
    fgdModel = np.zeros((1, 65), np.float64)
    rect = (int(w*0.10), int(h*0.32), int(w*0.84), int(h*0.64))
    cv2.grabCut(raw, mask, rect, bgdModel, fgdModel, 6, cv2.GC_INIT_WITH_RECT)
    mask[:int(h*0.38), int(w*0.62):] = cv2.GC_BGD # cup
    mask[int(h*0.48):, int(w*0.80):] = cv2.GC_BGD # right pens
    mask[int(h*0.62):, :int(w*0.28)] = cv2.GC_BGD # left stickers
    mask[int(h*0.93):, :] = cv2.GC_BGD # watermark
    cv2.grabCut(raw, mask, None, bgdModel, fgdModel, 6, cv2.GC_INIT_WITH_MASK)
    bin_mask = np.where((mask == 2) | (mask == 0), 0, 255).astype('uint8')
    contours, _ = cv2.findContours(bin_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    clean_mask = np.zeros_like(bin_mask)
    if contours:
        largest = max(contours, key=cv2.contourArea)
        cv2.drawContours(clean_mask, [largest], -1, 255, -1)
        clean_mask = cv2.GaussianBlur(clean_mask, (7, 7), 0)

    b, g, r = cv2.split(raw)
    rgba = cv2.merge([r, g, b, clean_mask])
    obj = Image.fromarray(rgba)
    bbox = obj.getbbox()
    if bbox: obj = obj.crop(bbox)

    # Enhance
    obj = ImageEnhance.Color(obj).enhance(1.10)
    obj = ImageEnhance.Contrast(obj).enhance(1.06)
    obj = ImageEnhance.Sharpness(obj).enhance(1.20)

    # Place on 800x800 studio
    bg = create_studio_bg(800, 800, (255, 255, 255), (250, 252, 254), (240, 244, 248))
    target_h = 580
    target_w = int(obj.width * (target_h / obj.height))
    obj = obj.resize((target_w, target_h), Image.Resampling.LANCZOS)

    # Soft shadow
    shadow_w = int(target_w * 0.92)
    shadow_h = 44
    shadow = Image.new('RGBA', (shadow_w, shadow_h), (0, 0, 0, 0))
    s_arr = np.array(shadow)
    sy, sx = np.ogrid[:shadow_h, :shadow_w]
    s_mask = np.clip(1.0 - ((sx - shadow_w/2)/(shadow_w/2))**2 - ((sy - shadow_h/2)/(shadow_h/2))**2, 0, 1)
    s_arr[:, :, 0], s_arr[:, :, 1], s_arr[:, :, 2] = 50, 60, 75
    s_arr[:, :, 3] = (s_mask * 65).astype(np.uint8)
    shadow = Image.fromarray(s_arr).filter(ImageFilter.GaussianBlur(16))

    pos_x = (800 - target_w) // 2
    pos_y = 100
    bg.paste(shadow, (pos_x + (target_w - shadow_w)//2, pos_y + target_h - 22), shadow)
    bg.paste(obj, (pos_x, pos_y), obj)
    bg.convert('RGB').save(f'{OUT_DIR}/diary-todo-daily-planner.webp', 'WEBP', quality=95)
    print('Refined diary-todo-daily-planner.webp')

# 2. Refine sticky-highlighter-strips
def refine_highlighter_strips():
    raw = cv2.imread(f'{RAW_DIR}/sticky-highlighter-strips.webp')
    h, w = raw.shape[:2]
    # Crop to the card holder body
    x1, y1 = int(w * 0.38), int(h * 0.12)
    x2, y2 = int(w * 0.77), int(h * 0.78)
    card_crop = raw[y1:y2, x1:x2]
    ch_h, ch_w = card_crop.shape[:2]

    # Create a clean rounded arch shape mask for the card
    mask = Image.new('L', (ch_w, ch_h), 0)
    draw = ImageDraw.Draw(mask)
    # The card is angled ~22 degrees. Let's create a rotated card mask or polygon
    # Points of card corners in crop:
    # Top-left arch: (ch_w*0.38, 0)
    # Top-right arch: (ch_w*0.82, 0)
    # Bottom-left: (0, ch_h*0.96)
    # Bottom-right: (ch_w*0.50, ch_h*0.96)
    # Use GrabCut with protective rectangular bounding
    mask_cv = np.zeros(card_crop.shape[:2], np.uint8)
    bgdModel = np.zeros((1, 65), np.float64)
    fgdModel = np.zeros((1, 65), np.float64)
    rect = (int(ch_w*0.04), int(ch_h*0.02), int(ch_w*0.92), int(ch_h*0.96))
    cv2.grabCut(card_crop, mask_cv, rect, bgdModel, fgdModel, 6, cv2.GC_INIT_WITH_RECT)
    
    # Fill in the thumb notch so the card is complete!
    # The thumb is on the right side around ch_w*0.6 to 0.9, ch_h*0.2 to 0.4
    card_polygon = np.array([
        [int(ch_w*0.42), int(ch_h*0.02)],
        [int(ch_w*0.78), int(ch_h*0.02)],
        [int(ch_w*0.85), int(ch_h*0.12)],
        [int(ch_w*0.65), int(ch_h*0.95)],
        [int(ch_w*0.02), int(ch_h*0.95)],
        [int(ch_w*0.26), int(ch_h*0.12)]
    ], dtype=np.int32)
    
    clean_mask = np.zeros(card_crop.shape[:2], np.uint8)
    cv2.fillPoly(clean_mask, [card_polygon], 255)
    # Combine with actual strip colors to get perfect strips edge
    clean_mask = cv2.GaussianBlur(clean_mask, (5, 5), 0)

    b, g, r = cv2.split(card_crop)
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
    print('Refined sticky-highlighter-strips.webp')

# 3. Refine diary-pocket-notepads-pack4: clean individual 4 notepads layout
def refine_pocket_notepads():
    raw = cv2.imread(f'{RAW_DIR}/diary-pocket-notepads-pack4.webp')
    h, w = raw.shape[:2]
    # Crop each notepad cleanly
    pads_coords = [
        # Pink Peace (top-left)
        (int(w*0.22), int(h*0.18), int(w*0.48), int(h*0.54)),
        # Mint Bloom (top-right)
        (int(w*0.51), int(h*0.12), int(w*0.77), int(h*0.48)),
        # Blue Hug Me (bot-left)
        (int(w*0.22), int(h*0.53), int(w*0.49), int(h*0.89)),
        # Yellow Grow (bot-right)
        (int(w*0.51), int(h*0.48), int(w*0.77), int(h*0.84))
    ]

    bg = create_studio_bg(800, 800, (255, 255, 255), (250, 252, 255), (240, 245, 252))
    
    pad_images = []
    for x1, y1, x2, y2 in pads_coords:
        crop = raw[y1:y2, x1:x2]
        ch_h, ch_w = crop.shape[:2]
        # Rounded mask for notepad
        mask = Image.new('L', (ch_w, ch_h), 0)
        draw = ImageDraw.Draw(mask)
        draw.rounded_rectangle([0, 0, ch_w, ch_h], radius=16, fill=255)
        b, g, r = cv2.split(crop)
        rgba = cv2.merge([r, g, b, np.array(mask)])
        pad_pil = Image.fromarray(rgba)
        pad_pil = ImageEnhance.Color(pad_pil).enhance(1.12)
        pad_pil = ImageEnhance.Contrast(pad_pil).enhance(1.06)
        pad_pil = ImageEnhance.Sharpness(pad_pil).enhance(1.20)
        pad_pil = pad_pil.resize((245, 340), Image.Resampling.LANCZOS)
        pad_images.append(pad_pil)

    # Layout 2x2 grid centered on canvas
    grid_positions = [
        (130, 80),   # Pink top-left
        (425, 80),   # Mint top-right
        (130, 440),  # Blue bot-left
        (425, 440)   # Yellow bot-right
    ]

    for (px, py), pad in zip(grid_positions, pad_images):
        # Soft shadow for each notepad
        sw, sh = 230, 30
        shadow = Image.new('RGBA', (sw, sh), (0, 0, 0, 0))
        s_arr = np.array(shadow)
        sy, sx = np.ogrid[:sh, :sw]
        s_mask = np.clip(1.0 - ((sx - sw/2)/(sw/2))**2 - ((sy - sh/2)/(sh/2))**2, 0, 1)
        s_arr[:, :, 0], s_arr[:, :, 1], s_arr[:, :, 2] = 60, 70, 80
        s_arr[:, :, 3] = (s_mask * 55).astype(np.uint8)
        shadow = Image.fromarray(s_arr).filter(ImageFilter.GaussianBlur(10))
        bg.paste(shadow, (px + (pad.width - sw)//2, py + pad.height - 12), shadow)
        bg.paste(pad, (px, py), pad)

    bg.convert('RGB').save(f'{OUT_DIR}/diary-pocket-notepads-pack4.webp', 'WEBP', quality=95)
    print('Refined diary-pocket-notepads-pack4.webp')

# 4. Refine sticky-rabbit-pastel: clean individual 4 square pads layout
def refine_rabbit_pastel():
    raw = cv2.imread(f'{RAW_DIR}/sticky-rabbit-pastel.webp')
    h, w = raw.shape[:2]
    # Coordinates of the 4 square pastel bunny pads
    pads_coords = [
        # Lavender Bunny (top-left)
        (int(w*0.09), int(h*0.23), int(w*0.46), int(h*0.57)),
        # Purple Bunny (top-right)
        (int(w*0.40), int(h*0.14), int(w*0.76), int(h*0.48)),
        # Mint Bunny (bot-left)
        (int(w*0.19), int(h*0.51), int(w*0.58), int(h*0.87)),
        # Pink Bunny (bot-right)
        (int(w*0.51), int(h*0.41), int(w*0.91), int(h*0.76))
    ]

    bg = create_studio_bg(800, 800, (255, 254, 254), (252, 248, 252), (244, 237, 246))
    
    pad_images = []
    for x1, y1, x2, y2 in pads_coords:
        crop = raw[y1:y2, x1:x2]
        ch_h, ch_w = crop.shape[:2]
        mask = Image.new('L', (ch_w, ch_h), 0)
        draw = ImageDraw.Draw(mask)
        draw.rounded_rectangle([0, 0, ch_w, ch_h], radius=14, fill=255)
        b, g, r = cv2.split(crop)
        rgba = cv2.merge([r, g, b, np.array(mask)])
        pad_pil = Image.fromarray(rgba)
        pad_pil = ImageEnhance.Color(pad_pil).enhance(1.14)
        pad_pil = ImageEnhance.Contrast(pad_pil).enhance(1.06)
        pad_pil = ImageEnhance.Sharpness(pad_pil).enhance(1.20)
        pad_pil = pad_pil.resize((270, 270), Image.Resampling.LANCZOS)
        pad_images.append(pad_pil)

    grid_positions = [
        (100, 100),  # top-left
        (430, 100),  # top-right
        (100, 420),  # bot-left
        (430, 420)   # bot-right
    ]

    for (px, py), pad in zip(grid_positions, pad_images):
        sw, sh = 250, 28
        shadow = Image.new('RGBA', (sw, sh), (0, 0, 0, 0))
        s_arr = np.array(shadow)
        sy, sx = np.ogrid[:sh, :sw]
        s_mask = np.clip(1.0 - ((sx - sw/2)/(sw/2))**2 - ((sy - sh/2)/(sh/2))**2, 0, 1)
        s_arr[:, :, 0], s_arr[:, :, 1], s_arr[:, :, 2] = 60, 45, 65
        s_arr[:, :, 3] = (s_mask * 60).astype(np.uint8)
        shadow = Image.fromarray(s_arr).filter(ImageFilter.GaussianBlur(10))
        bg.paste(shadow, (px + (pad.width - sw)//2, py + pad.height - 10), shadow)
        bg.paste(pad, (px, py), pad)

    bg.convert('RGB').save(f'{OUT_DIR}/sticky-rabbit-pastel.webp', 'WEBP', quality=95)
    print('Refined sticky-rabbit-pastel.webp')

if __name__ == '__main__':
    refine_daily_planner()
    refine_highlighter_strips()
    refine_pocket_notepads()
    refine_rabbit_pastel()
