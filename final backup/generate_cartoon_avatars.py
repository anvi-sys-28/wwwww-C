import os
import math
from PIL import Image, ImageDraw

output_dir = r"c:/Users/jashw/Downloads/wwww/livestream-platform/xy-cricket/public/avatars"
os.makedirs(output_dir, exist_ok=True)

# Helper to draw smooth antialiased caricatures at 4x and downscale
SCALE = 4
CANVAS_SIZE = 180 * SCALE  # 720x720

def create_base_canvas():
    return Image.new("RGBA", (CANVAS_SIZE, CANVAS_SIZE), (0, 0, 0, 0))

def draw_head_and_neck(draw, skin_tone, neck_y=420, head_y=280, head_w=200, head_h=230):
    cx = CANVAS_SIZE // 2
    # Neck
    draw.rectangle([cx - 50, neck_y - 20, cx + 50, neck_y + 120], fill=skin_tone)
    # Neck shadow
    draw.ellipse([cx - 50, neck_y + 80, cx + 50, neck_y + 130], fill=(0, 0, 0, 40))
    # Ears
    draw.ellipse([cx - head_w//2 - 25, head_y - 20, cx - head_w//2 + 20, head_y + 50], fill=skin_tone)
    draw.ellipse([cx + head_w//2 - 20, head_y - 20, cx + head_w//2 + 25, head_y + 50], fill=skin_tone)
    # Inner ear details
    ear_inner = (int(skin_tone[0]*0.88), int(skin_tone[1]*0.88), int(skin_tone[2]*0.88), 255)
    draw.arc([cx - head_w//2 - 15, head_y - 10, cx - head_w//2 + 10, head_y + 35], 90, 270, fill=ear_inner, width=4*SCALE)
    draw.arc([cx + head_w//2 - 10, head_y - 10, cx + head_w//2 + 15, head_y + 35], 270, 90, fill=ear_inner, width=4*SCALE)
    # Head
    draw.ellipse([cx - head_w//2, head_y - head_h//2, cx + head_w//2, head_y + head_h//2], fill=skin_tone)

def draw_eyes(draw, eye_y=270, spacing=70, eye_color=(50, 35, 25)):
    cx = CANVAS_SIZE // 2
    for offset in [-spacing, spacing]:
        ex = cx + offset
        # Eye white
        draw.ellipse([ex - 28, eye_y - 18, ex + 28, eye_y + 18], fill=(255, 255, 255, 255))
        # Eyelid shadow
        draw.arc([ex - 28, eye_y - 20, ex + 28, eye_y + 18], 190, 350, fill=(70, 40, 30, 160), width=3*SCALE)
        # Iris
        draw.ellipse([ex - 15, eye_y - 15, ex + 15, eye_y + 15], fill=eye_color)
        # Pupil
        draw.ellipse([ex - 8, eye_y - 8, ex + 8, eye_y + 8], fill=(15, 10, 10, 255))
        # Specular glint
        draw.ellipse([ex + 2, eye_y - 10, ex + 9, eye_y - 3], fill=(255, 255, 255, 230))
        draw.ellipse([ex - 7, eye_y + 2, ex - 4, eye_y + 5], fill=(255, 255, 255, 180))

def draw_eyebrows(draw, brow_y=235, spacing=70, hair_color=(45, 30, 20)):
    cx = CANVAS_SIZE // 2
    # Left brow
    draw.line([cx - spacing - 35, brow_y + 8, cx - spacing + 25, brow_y - 8], fill=hair_color, width=7*SCALE)
    # Right brow
    draw.line([cx + spacing - 25, brow_y - 8, cx + spacing + 35, brow_y + 8], fill=hair_color, width=7*SCALE)

def draw_nose(draw, nose_y=320, skin_tone=(240, 195, 165)):
    cx = CANVAS_SIZE // 2
    shadow = (int(skin_tone[0]*0.80), int(skin_tone[1]*0.75), int(skin_tone[2]*0.70), 200)
    # Nose ridge & tip
    draw.line([cx - 4, nose_y - 35, cx - 2, nose_y], fill=shadow, width=3*SCALE)
    draw.ellipse([cx - 16, nose_y - 4, cx + 16, nose_y + 16], fill=shadow)
    draw.ellipse([cx - 14, nose_y - 2, cx + 14, nose_y + 14], fill=skin_tone)
    # Nostrils
    draw.ellipse([cx - 18, nose_y + 4, cx - 10, nose_y + 11], fill=(100, 50, 40, 180))
    draw.ellipse([cx + 10, nose_y + 4, cx + 18, nose_y + 11], fill=(100, 50, 40, 180))

def draw_smile(draw, mouth_y=375, width_mouth=70, has_teeth=True):
    cx = CANVAS_SIZE // 2
    # Smile line
    draw.arc([cx - width_mouth//2, mouth_y - 25, cx + width_mouth//2, mouth_y + 25], 15, 165, fill=(130, 45, 45, 255), width=4*SCALE)
    if has_teeth:
        # Subtle teeth highlight inside smile
        draw.chord([cx - width_mouth//3, mouth_y - 5, cx + width_mouth//3, mouth_y + 15], 0, 180, fill=(255, 255, 255, 230), outline=(130, 45, 45, 200), width=2*SCALE)
    # Lip corners
    draw.arc([cx - width_mouth//2 - 5, mouth_y - 8, cx - width_mouth//2 + 5, mouth_y + 5], 10, 170, fill=(140, 50, 50, 180), width=3*SCALE)
    draw.arc([cx + width_mouth//2 - 5, mouth_y - 8, cx + width_mouth//2 + 5, mouth_y + 5], 10, 170, fill=(140, 50, 50, 180), width=3*SCALE)

def draw_jersey(draw, primary_color, collar_color, secondary_stripes=None, has_crane=False):
    cx = CANVAS_SIZE // 2
    # Torso base
    torso_pts = [
        (cx - 240, CANVAS_SIZE),
        (cx - 220, 510),
        (cx - 95, 475),
        (cx + 95, 475),
        (cx + 220, 510),
        (cx + 240, CANVAS_SIZE)
    ]
    draw.polygon(torso_pts, fill=primary_color)
    
    # Secondary stripes / details
    if secondary_stripes:
        for stripe_color, sx in secondary_stripes:
            draw.line([cx + sx, 485, cx + sx, CANVAS_SIZE], fill=stripe_color, width=4*SCALE)
    
    # Collar V-neck
    draw.polygon([(cx - 75, 475), (cx + 75, 475), (cx, 550)], fill=(30, 20, 15, 60))
    # Left collar flap
    draw.polygon([(cx - 85, 470), (cx - 15, 535), (cx - 70, 530)], fill=collar_color)
    # Right collar flap
    draw.polygon([(cx + 85, 470), (cx + 15, 535), (cx + 70, 530)], fill=collar_color)
    
    # Center placket & button
    draw.line([cx, 535, cx, 610], fill=(255, 255, 255, 70), width=2*SCALE)
    draw.circle((cx, 565), 5, fill=(255, 255, 255, 200))
    draw.circle((cx, 595), 5, fill=(255, 255, 255, 200))

# ----------------- 1. W YOUNG (New Zealand Batsman) -----------------
def generate_w_young():
    img = create_base_canvas()
    draw = ImageDraw.Draw(img)
    skin = (252, 215, 188, 255)
    hair = (75, 45, 28, 255)
    cx = CANVAS_SIZE // 2
    
    # Hair back
    draw.ellipse([cx - 130, 140, cx + 130, 380], fill=hair)
    draw_head_and_neck(draw, skin, neck_y=425, head_y=285, head_w=195, head_h=235)
    # NZ Black Jersey
    draw_jersey(draw, primary_color=(20, 24, 28, 255), collar_color=(12, 14, 18, 255))
    draw_eyes(draw, eye_y=280, spacing=66, eye_color=(45, 30, 20))
    draw_eyebrows(draw, brow_y=245, spacing=66, hair_color=hair)
    draw_nose(draw, nose_y=325, skin_tone=skin)
    draw_smile(draw, mouth_y=380, width_mouth=68, has_teeth=True)
    # Hair front: neat parted brown hair swept to sides
    hair_front = [
        (cx - 125, 250), (cx - 110, 160), (cx - 50, 130), (cx, 150),
        (cx + 50, 130), (cx + 110, 160), (cx + 125, 250),
        (cx + 90, 190), (cx + 15, 195), (cx - 15, 195), (cx - 90, 190)
    ]
    draw.polygon(hair_front, fill=hair)
    return img

# ----------------- 2. M BRACEWELL (New Zealand Batsman) -----------------
def generate_m_bracewell():
    img = create_base_canvas()
    draw = ImageDraw.Draw(img)
    skin = (248, 208, 182, 255)
    hair = (65, 40, 25, 255)
    cx = CANVAS_SIZE // 2
    
    # Hair back
    draw.ellipse([cx - 125, 130, cx + 125, 360], fill=hair)
    draw_head_and_neck(draw, skin, neck_y=425, head_y=285, head_w=200, head_h=240)
    # NZ Black Jersey
    draw_jersey(draw, primary_color=(20, 24, 28, 255), collar_color=(12, 14, 18, 255))
    # Stubble on jaw
    for sx in range(cx - 80, cx + 80, 8):
        for sy in range(355, 410, 8):
            if math.hypot(sx - cx, (sy - 370)*1.3) < 70 and sy > 360:
                draw.circle((sx, sy), 2, fill=(80, 50, 35, 70))
    draw_eyes(draw, eye_y=280, spacing=68, eye_color=(55, 38, 26))
    draw_eyebrows(draw, brow_y=245, spacing=68, hair_color=hair)
    draw_nose(draw, nose_y=325, skin_tone=skin)
    draw_smile(draw, mouth_y=382, width_mouth=74, has_teeth=True)
    # Spiky textured hair front
    spikes = [
        (cx - 120, 240), (cx - 100, 140), (cx - 65, 110), (cx - 50, 130),
        (cx - 20, 105), (cx, 125), (cx + 25, 105), (cx + 55, 128),
        (cx + 80, 115), (cx + 105, 145), (cx + 120, 240),
        (cx + 85, 185), (cx, 190), (cx - 85, 185)
    ]
    draw.polygon(spikes, fill=hair)
    return img

# ----------------- 3. N DHIR (India Bowler) -----------------
def generate_n_dhir():
    img = create_base_canvas()
    draw = ImageDraw.Draw(img)
    skin = (228, 172, 134, 255)
    hair = (25, 20, 20, 255)
    cx = CANVAS_SIZE // 2
    
    # Hair back
    draw.ellipse([cx - 125, 120, cx + 125, 350], fill=hair)
    draw_head_and_neck(draw, skin, neck_y=425, head_y=285, head_w=195, head_h=235)
    
    # India Sky/Cyan Blue Jersey with pinstripes
    stripes = [
        ((255, 255, 255, 120), -60),
        ((255, 255, 255, 120), -20),
        ((255, 255, 255, 120), 20),
        ((255, 255, 255, 120), 60),
    ]
    draw_jersey(draw, primary_color=(0, 130, 205, 255), collar_color=(255, 153, 51, 255), secondary_stripes=stripes)
    
    # Full groomed dark beard and mustache
    beard_poly = [
        (cx - 82, 330),
        (cx - 75, 410),
        (cx - 45, 445),
        (cx, 455),
        (cx + 45, 445),
        (cx + 75, 410),
        (cx + 82, 330),
        (cx + 60, 360),
        (cx + 35, 385),
        (cx, 395),
        (cx - 35, 385),
        (cx - 60, 360)
    ]
    draw.polygon(beard_poly, fill=hair)
    # Mustache
    draw.polygon([(cx - 48, 355), (cx, 345), (cx + 48, 355), (cx + 30, 375), (cx, 365), (cx - 30, 375)], fill=hair)
    
    draw_eyes(draw, eye_y=278, spacing=64, eye_color=(20, 15, 15))
    draw_eyebrows(draw, brow_y=242, spacing=64, hair_color=hair)
    draw_nose(draw, nose_y=320, skin_tone=skin)
    draw_smile(draw, mouth_y=375, width_mouth=58, has_teeth=False)
    
    # Styled pompadour dark hair front
    pompadour = [
        (cx - 110, 240), (cx - 95, 140), (cx - 50, 100), (cx, 90),
        (cx + 50, 100), (cx + 95, 140), (cx + 110, 240),
        (cx + 80, 185), (cx, 185), (cx - 80, 185)
    ]
    draw.polygon(pompadour, fill=hair)
    return img

# ----------------- 4. VIRAT KOHLI (India Batsman) -----------------
def generate_virat_kohli():
    img = create_base_canvas()
    draw = ImageDraw.Draw(img)
    skin = (235, 180, 145, 255)
    hair = (20, 15, 15, 255)
    cx = CANVAS_SIZE // 2
    draw.ellipse([cx - 120, 125, cx + 120, 345], fill=hair)
    draw_head_and_neck(draw, skin, neck_y=425, head_y=285, head_w=195, head_h=235)
    draw_jersey(draw, primary_color=(0, 120, 200, 255), collar_color=(255, 153, 51, 255))
    # Signature Kohli beard
    beard_poly = [(cx - 78, 335), (cx - 70, 410), (cx, 450), (cx + 70, 410), (cx + 78, 335), (cx + 30, 390), (cx, 400), (cx - 30, 390)]
    draw.polygon(beard_poly, fill=hair)
    draw.polygon([(cx - 45, 355), (cx, 348), (cx + 45, 355), (cx, 366)], fill=hair)
    draw_eyes(draw, eye_y=278, spacing=64, eye_color=(20, 15, 15))
    draw_eyebrows(draw, brow_y=242, spacing=64, hair_color=hair)
    draw_nose(draw, nose_y=320, skin_tone=skin)
    draw_smile(draw, mouth_y=376, width_mouth=60, has_teeth=True)
    # Undercut hair
    hair_poly = [(cx - 105, 230), (cx - 85, 130), (cx, 95), (cx + 85, 130), (cx + 105, 230), (cx, 185)]
    draw.polygon(hair_poly, fill=hair)
    return img

# ----------------- 5. BABAR AZAM / PAKISTAN BATTER -----------------
def generate_pakistan_batter():
    img = create_base_canvas()
    draw = ImageDraw.Draw(img)
    skin = (232, 178, 140, 255)
    hair = (25, 20, 18, 255)
    cx = CANVAS_SIZE // 2
    draw.ellipse([cx - 120, 130, cx + 120, 350], fill=hair)
    draw_head_and_neck(draw, skin, neck_y=425, head_y=285, head_w=195, head_h=235)
    # Pakistan Deep Green Jersey
    draw_jersey(draw, primary_color=(1, 65, 28, 255), collar_color=(255, 255, 255, 255))
    # Stubble / trim beard
    for sx in range(cx - 70, cx + 70, 7):
        for sy in range(355, 420, 7):
            if math.hypot(sx - cx, (sy - 370)*1.3) < 65 and sy > 360:
                draw.circle((sx, sy), 2, fill=(35, 25, 20, 80))
    draw_eyes(draw, eye_y=278, spacing=65, eye_color=(30, 20, 18))
    draw_eyebrows(draw, brow_y=242, spacing=65, hair_color=hair)
    draw_nose(draw, nose_y=320, skin_tone=skin)
    draw_smile(draw, mouth_y=378, width_mouth=66, has_teeth=True)
    hair_poly = [(cx - 110, 240), (cx - 90, 135), (cx, 110), (cx + 90, 135), (cx + 110, 240), (cx, 185)]
    draw.polygon(hair_poly, fill=hair)
    return img

# ----------------- 6. SRI LANKA BATTER / BOWLER -----------------
def generate_sri_lanka_player():
    img = create_base_canvas()
    draw = ImageDraw.Draw(img)
    skin = (215, 155, 115, 255)
    hair = (20, 18, 18, 255)
    cx = CANVAS_SIZE // 2
    draw.ellipse([cx - 120, 130, cx + 120, 350], fill=hair)
    draw_head_and_neck(draw, skin, neck_y=425, head_y=285, head_w=195, head_h=235)
    # Sri Lanka Dark Navy & Gold Jersey
    draw_jersey(draw, primary_color=(15, 28, 77, 255), collar_color=(255, 190, 41, 255))
    draw_eyes(draw, eye_y=278, spacing=64, eye_color=(25, 18, 15))
    draw_eyebrows(draw, brow_y=242, spacing=64, hair_color=hair)
    draw_nose(draw, nose_y=320, skin_tone=skin)
    draw_smile(draw, mouth_y=378, width_mouth=66, has_teeth=True)
    hair_poly = [(cx - 110, 240), (cx - 90, 135), (cx, 110), (cx + 90, 135), (cx + 110, 240), (cx, 185)]
    draw.polygon(hair_poly, fill=hair)
    return img

# ----------------- 7. AUSTRALIA / BLOND PLAYER -----------------
def generate_australia_player():
    img = create_base_canvas()
    draw = ImageDraw.Draw(img)
    skin = (255, 222, 195, 255)
    hair = (190, 150, 75, 255)
    cx = CANVAS_SIZE // 2
    draw.ellipse([cx - 120, 130, cx + 120, 350], fill=hair)
    draw_head_and_neck(draw, skin, neck_y=425, head_y=285, head_w=195, head_h=235)
    # Australia Gold & Green Jersey
    draw_jersey(draw, primary_color=(250, 190, 0, 255), collar_color=(0, 65, 30, 255))
    draw_eyes(draw, eye_y=278, spacing=64, eye_color=(40, 80, 110))
    draw_eyebrows(draw, brow_y=242, spacing=64, hair_color=hair)
    draw_nose(draw, nose_y=320, skin_tone=skin)
    draw_smile(draw, mouth_y=378, width_mouth=68, has_teeth=True)
    hair_poly = [(cx - 115, 240), (cx - 95, 135), (cx, 110), (cx + 95, 135), (cx + 115, 240), (cx, 185)]
    draw.polygon(hair_poly, fill=hair)
    return img

# Save all avatars
generators = {
    'w-young': generate_w_young,
    'm-bracewell': generate_m_bracewell,
    'n-dhir': generate_n_dhir,
    'virat-kohli': generate_virat_kohli,
    'babar-azam': generate_pakistan_batter,
    'shaheen-afridi': generate_pakistan_batter,
    'sri-lanka-player': generate_sri_lanka_player,
    'pat-cummins': generate_australia_player,
    'default-batter': generate_w_young,
    'default-bowler': generate_n_dhir
}

for name, gen_fn in generators.items():
    high_res = gen_fn()
    # Downscale smoothly to 180x180
    final_img = high_res.resize((180, 180), Image.Resampling.LANCZOS)
    file_path = os.path.join(output_dir, f"{name}.webp")
    final_img.save(file_path, "WEBP", quality=92, method=6)
    print(f"Saved: {file_path}")

print("All CREX cartoon player avatars generated successfully!")
