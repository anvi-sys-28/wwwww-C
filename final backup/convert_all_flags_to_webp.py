import os
import shutil
from PIL import Image

workspace_root = r"c:/Users/jashw/Downloads/wwww"
png_dir = os.path.join(workspace_root, "livestream-platform/xy-cricket/scripts/temp_flags_png")

target_dirs = [
    os.path.join(workspace_root, "flags"),
    os.path.join(workspace_root, "livestream-platform/flags"),
    os.path.join(workspace_root, "livestream-platform/xy-cricket/public/flags")
]

for d in target_dirs:
    os.makedirs(d, exist_ok=True)

aliases = {
    'sri-lanka': ['sl', 'srilanka'],
    'pakistan': ['pak'],
    'india': ['ind'],
    'australia': ['aus'],
    'england': ['eng'],
    'new-zealand': ['nz'],
    'south-africa': ['sa', 'rsa'],
    'bangladesh': ['ban'],
    'afghanistan': ['afg'],
    'west-indies': ['wi'],
    'uganda': ['ugn', 'ugn-w', 'uga'],
    'rwanda': ['rwa', 'rwa-w'],
    'zimbabwe': ['zim'],
    'ireland': ['ire'],
    'scotland': ['sco'],
    'netherlands': ['ned'],
    'nepal': ['nep'],
    'usa': ['us', 'united-states'],
    'canada': ['can'],
    'namibia': ['nam'],
    'uae': ['uae'],
    'oman': ['omn'],
    'kenya': ['ken'],
    'papua-new-guinea': ['png']
}

count = 0
for filename in os.listdir(png_dir):
    if filename.endswith(".png"):
        name = os.path.splitext(filename)[0]
        png_path = os.path.join(png_dir, filename)
        with Image.open(png_path) as img:
            # Resize smoothly to clean small dimensions 120x80
            img_small = img.resize((120, 80), Image.Resampling.LANCZOS)
            
            for tdir in target_dirs:
                out_path = os.path.join(tdir, f"{name}.webp")
                img_small.save(out_path, "WEBP", quality=90, method=6)
                count += 1
                
                # Aliases for instant matching by shortName
                if name in aliases:
                    for alias in aliases[name]:
                        alias_path = os.path.join(tdir, f"{alias}.webp")
                        img_small.save(alias_path, "WEBP", quality=90, method=6)

print(f"Successfully generated WebP flags in all target directories! Total files saved: {count}")
