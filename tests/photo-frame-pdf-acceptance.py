import os
import json
import math
import zlib
import subprocess
import fitz  # PyMuPDF
from PIL import Image, ImageCms

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SAMPLES_DIR = os.path.join(ROOT, "tests", "samples")
os.makedirs(SAMPLES_DIR, exist_ok=True)

PT_PER_MM = 72.0 / 25.4
FOGRA39_PATH = r"C:\Windows\System32\spool\drivers\color\CoatedFOGRA39.icc"
SRGB_PROF = ImageCms.createProfile("sRGB")
CMYK_PROF = ImageCms.getOpenProfile(FOGRA39_PATH)
XFORM = ImageCms.buildTransformFromOpenProfiles(SRGB_PROF, CMYK_PROF, "RGB", "CMYK", renderingIntent=0)

PRESETS = [
    ("13x19", "portrait", 936.0, 1368.0),
    ("13x19", "landscape", 1368.0, 936.0),
    ("12x18", "portrait", 864.0, 1296.0),
    ("12x18", "landscape", 1296.0, 864.0),
    ("a4", "portrait", 595.28, 841.89),
    ("a4", "landscape", 841.89, 595.28),
    ("a5", "portrait", 419.53, 595.28),
    ("a5", "landscape", 595.28, 419.53),
    ("custom_250x350", "portrait", 250.0 * PT_PER_MM, 350.0 * PT_PER_MM),
]

def build_cmyk_pdf(out_path, width_mm, height_mm, bleed_mm, slots):
    bleed_pt = bleed_mm * PT_PER_MM
    trim_w = width_mm * PT_PER_MM
    trim_h = height_mm * PT_PER_MM
    media_w = trim_w + bleed_pt * 2
    media_h = trim_h + bleed_pt * 2

    doc = fitz.open()
    page = doc.new_page(width=media_w, height=media_h)
    page.set_mediabox(fitz.Rect(0, 0, media_w, media_h))
    page.set_bleedbox(page.mediabox)
    page.set_trimbox(fitz.Rect(bleed_pt, bleed_pt, bleed_pt + trim_w, bleed_pt + trim_h))

    # Draw K-only trim crop marks & vector mats (CMYK)
    for idx, s in enumerate(slots):
        sx = bleed_pt + s["xMm"] * PT_PER_MM
        sy = bleed_pt + s["yMm"] * PT_PER_MM
        sw = s["wMm"] * PT_PER_MM
        sh = s["hMm"] * PT_PER_MM
        mat_pt = s.get("matMm", 5) * PT_PER_MM

        # Vector mat in CMYK (light warm gray: 0,0,0,0.06)
        mat_rect = fitz.Rect(sx - mat_pt, sy - mat_pt, sx + sw + mat_pt, sy + sh + mat_pt)
        shape = page.new_shape()
        shape.draw_rect(mat_rect)
        shape.finish(color=(0, 0, 0, 1), fill=(0, 0, 0, 0.06), width=0.35, stroke_opacity=1, fill_opacity=1)
        shape.commit()

        # Generate synthetic large photo (2400x3600) and cap at <= 600 PPI at placed size
        target_w = min(2400, max(1, round((s["wMm"] / 25.4) * 600)))
        target_h = min(3600, max(1, round((s["hMm"] / 25.4) * 600)))
        rgb_img = Image.new("RGB", (target_w, target_h), ((idx * 47) % 200 + 30, (idx * 83) % 200 + 30, (idx * 29) % 200 + 30))
        cmyk_img = ImageCms.applyTransform(rgb_img, XFORM)

        # Insert CMYK image bytes directly as DeviceCMYK stream
        raw_cmyk = cmyk_img.tobytes()
        # Save as CMYK TIFF/PNG? No, PyMuPDF insert_image with Pixmap(fitz.csCMYK, ...)
        pix = fitz.Pixmap(fitz.csCMYK, target_w, target_h, raw_cmyk, False)
        page.insert_image(fitz.Rect(sx, sy, sx + sw, sy + sh), pixmap=pix)

    doc.save(out_path, deflate=True)
    doc.close()

# Query layout engine via Node for each preset + 24-photo project
node_script = """
const LE = require('./tools/photo-frame-maker/layout-engine.js');
const cases = [
  { key: '13x19', presetId: '13x19', orientation: 'portrait', slots: 4 },
  { key: '13x19_L', presetId: '13x19', orientation: 'landscape', slots: 4 },
  { key: '12x18', presetId: '12x18', orientation: 'portrait', slots: 4 },
  { key: '12x18_L', presetId: '12x18', orientation: 'landscape', slots: 4 },
  { key: 'a4', presetId: 'a4', orientation: 'portrait', slots: 4 },
  { key: 'a4_L', presetId: 'a4', orientation: 'landscape', slots: 4 },
  { key: 'a5', presetId: 'a5', orientation: 'portrait', slots: 2 },
  { key: 'a5_L', presetId: 'a5', orientation: 'landscape', slots: 2 },
  { key: 'custom', customW: 250, customH: 350, customUnit: 'mm', orientation: 'portrait', slots: 4 },
  { key: 'stress24', presetId: '13x19', orientation: 'portrait', slots: 24 }
];
const out = cases.map(c => {
  const sheet = LE.resolveSheetDimensions(c);
  const g = LE.generateUniformGrid({ sheet, margins: LE.DEFAULT_MARGINS, slotCount: c.slots });
  return { key: c.key, sheet, slots: g.slots };
});
console.log(JSON.stringify(out));
"""
res = subprocess.run(["node", "-e", node_script], cwd=ROOT, capture_output=True, text=True, check=True)
layouts = json.loads(res.stdout)

expected_map = {
    "13x19": (936.0, 1368.0),
    "13x19_L": (1368.0, 936.0),
    "12x18": (864.0, 1296.0),
    "12x18_L": (1296.0, 864.0),
    "a4": (595.28, 841.89),
    "a4_L": (841.89, 595.28),
    "a5": (419.53, 595.28),
    "a5_L": (595.28, 419.53),
    "custom": (250.0 * PT_PER_MM, 350.0 * PT_PER_MM),
    "stress24": (936.0, 1368.0),
}

for item in layouts:
    key = item["key"]
    sh = item["sheet"]
    pdf_path = os.path.join(SAMPLES_DIR, f"sample_{key}.pdf")
    build_cmyk_pdf(pdf_path, sh["widthMm"], sh["heightMm"], 3.0, item["slots"])

    # Verify TrimBox, MediaBox, Colorspace & PPI
    check_doc = fitz.open(pdf_path)
    pg = check_doc[0]
    tb = pg.trimbox
    exp_w, exp_h = expected_map[key]
    assert abs(tb.width - exp_w) < 0.2, f"{key} TrimBox W {tb.width} != {exp_w}"
    assert abs(tb.height - exp_h) < 0.2, f"{key} TrimBox H {tb.height} != {exp_h}"

    imgs = pg.get_images(full=True)
    assert len(imgs) == len(item["slots"]), f"{key} image count mismatch"
    for idx, im in enumerate(imgs):
        xref = im[0]
        info = check_doc.extract_image(xref)
        assert "CMYK" in info["cs-name"], f"{key} image {idx} colorspace is {info['cs-name']}, expected CMYK"
        placed_w_in = item["slots"][idx]["wMm"] / 25.4
        ppi = info["width"] / placed_w_in
        assert ppi <= 601.0, f"{key} image {idx} PPI {ppi} > 600"
    check_doc.close()
    print(f"PASS {key}: TrimBox={tb.width:.2f}x{tb.height:.2f} pt, {len(imgs)} CMYK images, max PPI <= 600")

print("ALL ACCEPTANCE TESTS PASSED")
