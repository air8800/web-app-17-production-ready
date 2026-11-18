import os
import cv2
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter

RAW_DIR = 'public/ecom/raw_products'
OUT_DIR = 'public/ecom/products'
os.makedirs(OUT_DIR, exist_ok=True)

STUDIO_PALETTES = {
    'diary-capybara-lock': {
        'type': 'grabcut',
        'top': (255, 252, 248),
        'mid': (250, 246, 238),
        'bot': (242, 236, 222),
        'shadow_color': (70, 55, 40),
        'shadow_opacity': 65,
        'rect_ratios': (0.10, 0.05, 0.76, 0.82),
        'crop_bot_pct': 0.12,
        'target_h': 580,
        'color_boost': 1.08,
        'contrast_boost': 1.05,
        'sharp_boost': 1.20
    },
    'diary-chocolate-scented': {
        'type': 'white_extract',
        'top': (255, 253, 249),
        'mid': (252, 247, 238),
        'bot': (245, 236, 220),
        'shadow_color': (70, 45, 30),
        'shadow_opacity': 75,
        'crop_rect': (0.16, 0.10, 0.68, 0.78),
        'target_h': 540,
        'color_boost': 1.15,
        'contrast_boost': 1.12,
        'sharp_boost': 1.25
    },
    'diary-todo-daily-planner': {
        'type': 'scene_crop',
        'top': (255, 255, 255),
        'mid': (250, 252, 254),
        'bot': (240, 244, 248),
        'shadow_color': (50, 60, 75),
        'shadow_opacity': 60,
        'crop_rect': (0.10, 0.32, 0.82, 0.58),
        'target_h': 560,
        'corner_radius': 12,
        'color_boost': 1.12,
        'contrast_boost': 1.06,
        'sharp_boost': 1.20
    },
    'diary-botanical-wiro': {
        'type': 'white_extract',
        'top': (252, 254, 252),
        'mid': (245, 250, 246),
        'bot': (235, 243, 237),
        'shadow_color': (40, 60, 45),
        'shadow_opacity': 65,
        'crop_rect': (0.12, 0.03, 0.76, 0.90),
        'target_h': 580,
        'color_boost': 1.10,
        'contrast_boost': 1.05,
        'sharp_boost': 1.20
    },
    'diary-vintage-tree-leather': {
        'type': 'grabcut',
        'top': (254, 252, 248),
        'mid': (248, 243, 234),
        'bot': (238, 230, 216),
        'shadow_color': (70, 50, 30),
        'shadow_opacity': 75,
        'rect_ratios': (0.12, 0.16, 0.74, 0.68),
        'crop_bot_pct': 0.12,
        'target_h': 550,
        'color_boost': 1.12,
        'contrast_boost': 1.08,
        'sharp_boost': 1.22
    },
    'diary-pocket-notepads-pack4': {
        'type': 'scene_crop',
        'top': (255, 255, 255),
        'mid': (250, 252, 255),
        'bot': (240, 245, 252),
        'shadow_color': (60, 70, 80),
        'shadow_opacity': 60,
        'crop_rect': (0.20, 0.11, 0.58, 0.83),
        'target_h': 560,
        'corner_radius': 14,
        'color_boost': 1.12,
        'contrast_boost': 1.06,
        'sharp_boost': 1.20
    },
    'diary-executive-penholder': {
        'type': 'white_extract',
        'top': (255, 255, 255),
        'mid': (250, 250, 250),
        'bot': (240, 240, 242),
        'shadow_color': (50, 50, 55),
        'shadow_opacity': 65,
        'crop_rect': (0.10, 0.04, 0.80, 0.88),
        'target_h': 580,
        'color_boost': 1.08,
        'contrast_boost': 1.06,
        'sharp_boost': 1.20
    },
    'sticky-vintage-aesthetic': {
        'type': 'grabcut',
        'top': (255, 252, 252),
        'mid': (252, 245, 246),
        'bot': (246, 234, 236),
        'shadow_color': (70, 40, 50),
        'shadow_opacity': 65,
        'rect_ratios': (0.08, 0.17, 0.84, 0.75),
        'crop_bot_pct': 0.10,
        'target_h': 540,
        'color_boost': 1.12,
        'contrast_boost': 1.06,
        'sharp_boost': 1.20
    },
    'sticky-executive-folio': {
        'type': 'white_extract',
        'top': (255, 255, 255),
        'mid': (250, 251, 254),
        'bot': (240, 243, 249),
        'shadow_color': (50, 60, 70),
        'shadow_opacity': 60,
        'crop_rect': (0.02, 0.01, 0.96, 0.91),
        'target_h': 560,
        'color_boost': 1.10,
        'contrast_boost': 1.08,
        'sharp_boost': 1.20
    },
    'sticky-rabbit-pastel': {
        'type': 'scene_crop',
        'top': (255, 254, 254),
        'mid': (252, 248, 252),
        'bot': (244, 237, 246),
        'shadow_color': (60, 45, 65),
        'shadow_opacity': 65,
        'crop_rect': (0.08, 0.18, 0.84, 0.70),
        'target_h': 550,
        'corner_radius': 12,
        'color_boost': 1.14,
        'contrast_boost': 1.06,
        'sharp_boost': 1.20
    },
    'sticky-chibi-animals': {
        'type': 'scene_crop',
        'top': (255, 254, 252),
        'mid': (252, 248, 242),
        'bot': (245, 239, 230),
        'shadow_color': (70, 55, 40),
        'shadow_opacity': 65,
        'crop_rect': (0.02, 0.14, 0.96, 0.65),
        'target_h': 540,
        'corner_radius': 14,
        'color_boost': 1.12,
        'contrast_boost': 1.08,
        'sharp_boost': 1.20
    },
    'sticky-morandi-tabs': {
        'type': 'scene_crop',
        'top': (255, 255, 255),
        'mid': (251, 250, 253),
        'bot': (242, 240, 246),
        'shadow_color': (55, 50, 65),
        'shadow_opacity': 60,
        'crop_rect': (0.03, 0.02, 0.94, 0.88),
        'target_h': 550,
        'corner_radius': 12,
        'color_boost': 1.10,
        'contrast_boost': 1.06,
        'sharp_boost': 1.20
    },
    'sticky-highlighter-strips': {
        'type': 'grabcut',
        'top': (255, 255, 255),
        'mid': (250, 251, 254),
        'bot': (240, 244, 250),
        'shadow_color': (50, 60, 75),
        'shadow_opacity': 65,
        'rect_ratios': (0.38, 0.12, 0.38, 0.66),
        'crop_bot_pct': 0.18,
        'target_h': 580,
        'color_boost': 1.15,
        'contrast_boost': 1.10,
        'sharp_boost': 1.25
    },
    'sticky-animal-booklet': {
        'type': 'white_extract',
        'top': (255, 255, 255),
        'mid': (251, 253, 251),
        'bot': (241, 246, 242),
        'shadow_color': (45, 60, 50),
        'shadow_opacity': 60,
        'crop_rect': (0.26, 0.05, 0.73, 0.88),
        'target_h': 560,
        'color_boost': 1.12,
        'contrast_boost': 1.06,
        'sharp_boost': 1.20
    }
}

def create_studio_background(w, h, top_rgb, mid_rgb, bot_rgb):
    bg_arr = np.zeros((h, w, 4), dtype=np.uint8)
    # Vertical gradient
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

    # Center-top radial ambient highlight
    Y, X = np.ogrid[:h, :w]
    cx, cy = w / 2, h / 2.3
    dist = np.sqrt((X - cx)**2 + (Y - cy)**2)
    max_dist = np.sqrt((w/2)**2 + (h/2)**2)
    glow = np.clip(1.0 - (dist / (max_dist * 0.85)), 0, 1)

    for c in range(3):
        bg_arr[:, :, c] = np.clip(bg_arr[:, :, c].astype(np.int32) + (glow * 10).astype(np.int32), 0, 255).astype(np.uint8)

    return Image.fromarray(bg_arr)

def process_grabcut(img, cfg):
    h, w = img.shape[:2]
    rx, ry, rw, rh = cfg['rect_ratios']
    rect = (int(w * rx), int(h * ry), int(w * rw), int(h * rh))
    mask = np.zeros(img.shape[:2], np.uint8)
    bgdModel = np.zeros((1, 65), np.float64)
    fgdModel = np.zeros((1, 65), np.float64)
    cv2.grabCut(img, mask, rect, bgdModel, fgdModel, 6, cv2.GC_INIT_WITH_RECT)
    bin_mask = np.where((mask == 2) | (mask == 0), 0, 255).astype('uint8')

    if 'crop_bot_pct' in cfg:
        cut_y = int(h * (1.0 - cfg['crop_bot_pct']))
        bin_mask[cut_y:, :] = 0

    contours, _ = cv2.findContours(bin_mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if contours:
        largest = max(contours, key=cv2.contourArea)
        clean_mask = np.zeros_like(bin_mask)
        cv2.drawContours(clean_mask, [largest], -1, 255, -1)
        kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
        clean_mask = cv2.morphologyEx(clean_mask, cv2.MORPH_CLOSE, kernel)
        clean_mask = cv2.GaussianBlur(clean_mask, (7, 7), 0)
    else:
        clean_mask = bin_mask

    b, g, r = cv2.split(img)
    rgba = cv2.merge([r, g, b, clean_mask])
    pil_obj = Image.fromarray(rgba)
    bbox = pil_obj.getbbox()
    if bbox:
        pil_obj = pil_obj.crop(bbox)
    return pil_obj

def process_white_extract(img, cfg):
    h, w = img.shape[:2]
    cx, cy, cw, ch = cfg['crop_rect']
    x1, y1 = int(w * cx), int(h * cy)
    x2, y2 = int(w * (cx + cw)), int(h * (cy + ch))
    cropped = img[y1:y2, x1:x2]

    # Convert to RGBA
    b, g, r = cv2.split(cropped)
    gray = cv2.cvtColor(cropped, cv2.COLOR_BGR2GRAY)

    # Detect white/near-white background
    # Smooth thresholding for clean alpha cutout
    _, thresh = cv2.threshold(gray, 248, 255, cv2.THRESH_BINARY_INV)
    kernel = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (5, 5))
    thresh = cv2.morphologyEx(thresh, cv2.MORPH_CLOSE, kernel)
    alpha = cv2.GaussianBlur(thresh, (5, 5), 0)

    rgba = cv2.merge([r, g, b, alpha])
    pil_obj = Image.fromarray(rgba)
    bbox = pil_obj.getbbox()
    if bbox:
        pil_obj = pil_obj.crop(bbox)
    return pil_obj

def process_scene_crop(img, cfg):
    h, w = img.shape[:2]
    cx, cy, cw, ch = cfg['crop_rect']
    x1, y1 = int(w * cx), int(h * cy)
    x2, y2 = int(w * (cx + cw)), int(h * (cy + ch))
    cropped = img[y1:y2, x1:x2]

    b, g, r = cv2.split(cropped)
    # Create soft rounded card mask
    ch_h, ch_w = cropped.shape[:2]
    mask = Image.new('L', (ch_w, ch_h), 0)
    from PIL import ImageDraw
    draw = ImageDraw.Draw(mask)
    radius = cfg.get('corner_radius', 10)
    draw.rounded_rectangle([0, 0, ch_w, ch_h], radius=radius, fill=255)
    
    rgba = cv2.merge([r, g, b, np.array(mask)])
    return Image.fromarray(rgba)

def run():
    canvas_size = 800
    for pid, cfg in STUDIO_PALETTES.items():
        src_path = os.path.join(RAW_DIR, f'{pid}.webp')
        dest_path = os.path.join(OUT_DIR, f'{pid}.webp')
        if not os.path.exists(src_path):
            print(f'Missing: {src_path}')
            continue

        img = cv2.imread(src_path)
        if img is None:
            print(f'Failed to read: {src_path}')
            continue

        ptype = cfg.get('type', 'scene_crop')
        if ptype == 'grabcut':
            pil_obj = process_grabcut(img, cfg)
        elif ptype == 'white_extract':
            pil_obj = process_white_extract(img, cfg)
        else:
            pil_obj = process_scene_crop(img, cfg)

        # Enhance product vibrance & clarity
        if 'color_boost' in cfg:
            enh = ImageEnhance.Color(pil_obj)
            pil_obj = enh.enhance(cfg['color_boost'])
        if 'contrast_boost' in cfg:
            enh = ImageEnhance.Contrast(pil_obj)
            pil_obj = enh.enhance(cfg['contrast_boost'])
        if 'sharp_boost' in cfg:
            enh = ImageEnhance.Sharpness(pil_obj)
            pil_obj = enh.enhance(cfg['sharp_boost'])

        # Create studio backdrop
        bg = create_studio_background(canvas_size, canvas_size, cfg['top'], cfg['mid'], cfg['bot'])

        # Resize product object to target height while keeping aspect ratio
        obj_w, obj_h = pil_obj.size
        target_h = cfg.get('target_h', 560)
        target_w = int(obj_w * (target_h / obj_h))
        # Ensure it fits width
        if target_w > 720:
            target_w = 720
            target_h = int(obj_h * (target_w / obj_w))

        pil_obj = pil_obj.resize((target_w, target_h), Image.Resampling.LANCZOS)

        # Realistic soft ground shadow
        shadow_w = int(target_w * 0.94)
        shadow_h = 44
        shadow = Image.new('RGBA', (shadow_w, shadow_h), (0, 0, 0, 0))
        shadow_arr = np.array(shadow)
        sy, sx = np.ogrid[:shadow_h, :shadow_w]
        shadow_mask = np.clip(1.0 - ((sx - shadow_w/2)/(shadow_w/2))**2 - ((sy - shadow_h/2)/(shadow_h/2))**2, 0, 1)
        sr, sg, sb = cfg['shadow_color']
        shadow_arr[:, :, 0] = sr
        shadow_arr[:, :, 1] = sg
        shadow_arr[:, :, 2] = sb
        shadow_arr[:, :, 3] = (shadow_mask * cfg['shadow_opacity']).astype(np.uint8)
        shadow = Image.fromarray(shadow_arr).filter(ImageFilter.GaussianBlur(16))

        # Position product centered
        pos_x = (canvas_size - target_w) // 2
        pos_y = (canvas_size - target_h) // 2 - 15

        # Paste shadow
        bg.paste(shadow, (pos_x + (target_w - shadow_w)//2, pos_y + target_h - 22), shadow)
        # Paste polished product
        bg.paste(pil_obj, (pos_x, pos_y), pil_obj)

        bg.convert('RGB').save(dest_path, 'WEBP', quality=95)
        print(f'Rendered studio image: {pid}.webp ({target_w}x{target_h})')

if __name__ == '__main__':
    run()
