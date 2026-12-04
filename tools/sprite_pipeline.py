#!/usr/bin/env python3
"""
Crypt Extractor: GlitchBorn — Automated 2D Sprite & Texture Processing Pipeline

Takes raw generated characters, UI icons, tiles, or multi-frame exports and:
  1. Strips solid or noisy backgrounds into clean alpha transparency (`rembg` AI matte,
     border flood-fill white keying, or dark luminance keying).
  2. Optionally quantizes colors to a cohesive N-color palette or snaps pixels to an
     explicit hex palette while preserving alpha.
  3. Resamples with nearest-neighbor (`--mode pixel`) or LANCZOS (`--mode hd`).
  4. Auto-trims empty transparent padding and packs frames into a uniform sprite sheet
     with anchor alignment (`bottom` for characters, `center` for icons/VFX).
  5. Emits a universal JSON metadata file compatible with Three.js, Phaser, Godot
     (`SpriteFrames` hframes/vframes), and Unity (`Sprite Editor` rect coordinates).
"""

from __future__ import annotations

import argparse
import glob
import json
import math
import os
import sys
from pathlib import Path
from typing import Iterable, List, Optional, Tuple

import numpy as np
from PIL import Image


def collect_inputs(patterns: List[str]) -> List[Path]:
    exts = {".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tga"}
    files: List[Path] = []
    for raw in patterns:
        p = Path(raw)
        if p.is_dir():
            for child in sorted(p.iterdir()):
                if child.is_file() and child.suffix.lower() in exts:
                    files.append(child)
        elif p.is_file():
            files.append(p)
        else:
            matches = [Path(m) for m in sorted(glob.glob(raw)) if Path(m).is_file()]
            files.extend(m for m in matches if m.suffix.lower() in exts)
    # Deduplicate preserving order
    seen = set()
    unique: List[Path] = []
    for f in files:
        res = str(f.resolve())
        if res not in seen:
            seen.add(res)
            unique.append(f)
    return unique


def key_white_border_flood(img: Image.Image, threshold: int = 228) -> Image.Image:
    rgba = np.array(img.convert("RGBA"), dtype=np.uint8)
    h, w, _ = rgba.shape
    r = rgba[:, :, 0].astype(np.int16)
    g = rgba[:, :, 1].astype(np.int16)
    b = rgba[:, :, 2].astype(np.int16)
    bg_mask = (
        (r >= threshold)
        & (g >= threshold)
        & (b >= threshold)
        & ((np.maximum(np.maximum(r, g), b) - np.minimum(np.minimum(r, g), b)) <= 24)
    )

    visited = np.zeros((h, w), dtype=bool)
    queue: List[Tuple[int, int]] = []
    for x in range(w):
        if bg_mask[0, x]:
            visited[0, x] = True
            queue.append((0, x))
        if bg_mask[h - 1, x]:
            visited[h - 1, x] = True
            queue.append((h - 1, x))
    for y in range(1, h - 1):
        if bg_mask[y, 0]:
            visited[y, 0] = True
            queue.append((y, 0))
        if bg_mask[y, w - 1]:
            visited[y, w - 1] = True
            queue.append((y, w - 1))

    idx = 0
    while idx < len(queue):
        cy, cx = queue[idx]
        idx += 1
        for ny, nx in ((cy - 1, cx), (cy + 1, cx), (cy, cx - 1), (cy, cx + 1)):
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx] and bg_mask[ny, nx]:
                visited[ny, nx] = True
                queue.append((ny, nx))

    rgba[visited, 3] = 0
    return Image.fromarray(rgba, mode="RGBA")


def key_black_luma(img: Image.Image, cutoff: int = 16, ramp: int = 42) -> Image.Image:
    rgba = np.array(img.convert("RGBA"), dtype=np.uint8)
    lum = np.max(rgba[:, :, :3], axis=2).astype(np.float32)
    alpha = np.clip((lum - cutoff) / float(max(1, ramp)), 0.0, 1.0) * 255.0
    rgba[:, :, 3] = np.minimum(rgba[:, :, 3], alpha.astype(np.uint8))
    return Image.fromarray(rgba, mode="RGBA")


def detect_bg_mode(img: Image.Image) -> str:
    rgb = np.array(img.convert("RGB"), dtype=np.uint8)
    corners = np.array([rgb[0, 0], rgb[0, -1], rgb[-1, 0], rgb[-1, -1]], dtype=np.int16)
    if np.all(corners >= 230):
        return "white"
    if np.all(corners <= 18):
        return "black"
    return "rembg"


def remove_background(img: Image.Image, bg_mode: str) -> Image.Image:
    mode = detect_bg_mode(img) if bg_mode == "auto" else bg_mode
    if mode == "white":
        return key_white_border_flood(img)
    if mode == "black":
        return key_black_luma(img)
    if mode == "rembg":
        from rembg import remove  # lazy import so non-AI keying runs instantaneously

        return remove(img.convert("RGBA"))
    return img.convert("RGBA")


def parse_hex_palette(palette_csv: str) -> np.ndarray:
    colors = []
    for token in palette_csv.split(","):
        h = token.strip().lstrip("#")
        if len(h) == 6:
            colors.append([int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)])
    if not colors:
        raise ValueError("Palette must contain comma-separated #RRGGBB hex colors.")
    return np.array(colors, dtype=np.int32)


def quantize_image(
    img: Image.Image,
    colors: Optional[int],
    palette_csv: Optional[str],
) -> Image.Image:
    rgba = img.convert("RGBA")
    if palette_csv:
        pal = parse_hex_palette(palette_csv)
        arr = np.array(rgba, dtype=np.uint8)
        rgb = arr[:, :, :3].astype(np.int32)
        diff = rgb[:, :, None, :] - pal[None, None, :, :]
        dist2 = np.sum(diff * diff, axis=3)
        nearest = np.argmin(dist2, axis=2)
        mapped = pal[nearest].astype(np.uint8)
        out = np.dstack([mapped, arr[:, :, 3]])
        return Image.fromarray(out, mode="RGBA")

    if colors and colors > 1:
        alpha = rgba.getchannel("A")
        quant = rgba.convert("RGB").quantize(colors=colors, method=Image.Quantize.MEDIANCUT)
        res = quant.convert("RGBA")
        res.putalpha(alpha)
        return res

    return rgba


def process_frame(
    path: Path,
    remove_bg: bool,
    bg_mode: str,
    trim: bool,
    cell_w: int,
    cell_h: int,
    padding: int,
    mode: str,
    anchor: str,
    colors: Optional[int],
    palette_csv: Optional[str],
) -> Image.Image:
    img = Image.open(path).convert("RGBA")
    if remove_bg:
        img = remove_background(img, bg_mode)
    if trim:
        bbox = img.getbbox()
        if bbox:
            img = img.crop(bbox)

    if colors or palette_csv:
        img = quantize_image(img, colors, palette_csv)

    target_w = max(1, cell_w - padding * 2)
    target_h = max(1, cell_h - padding * 2)
    scale = min(target_w / max(1, img.width), target_h / max(1, img.height))
    new_w = max(1, int(round(img.width * scale)))
    new_h = max(1, int(round(img.height * scale)))

    resample = Image.Resampling.NEAREST if mode == "pixel" else Image.Resampling.LANCZOS
    resized = img.resize((new_w, new_h), resample=resample)

    cell = Image.new("RGBA", (cell_w, cell_h), (0, 0, 0, 0))
    paste_x = (cell_w - new_w) // 2
    if anchor == "bottom":
        paste_y = max(padding, cell_h - padding - new_h)
    else:
        paste_y = (cell_h - new_h) // 2
    cell.alpha_composite(resized, (paste_x, paste_y))
    return cell


def build_sheet(
    frames: List[Image.Image],
    names: List[str],
    cols: Optional[int],
    cell_w: int,
    cell_h: int,
    output_path: Path,
    meta_path: Path,
    mode: str,
) -> None:
    count = len(frames)
    grid_cols = cols if cols and cols > 0 else math.ceil(math.sqrt(count))
    grid_rows = math.ceil(count / grid_cols)
    sheet_w = grid_cols * cell_w
    sheet_h = grid_rows * cell_h

    sheet = Image.new("RGBA", (sheet_w, sheet_h), (0, 0, 0, 0))
    frame_entries = []
    unity_slices = []

    for i, (frame, name) in enumerate(zip(frames, names)):
        col = i % grid_cols
        row = i // grid_cols
        x = col * cell_w
        y = row * cell_h
        sheet.alpha_composite(frame, (x, y))

        frame_entries.append(
            {
                "index": i,
                "name": name,
                "col": col,
                "row": row,
                "x": x,
                "y": y,
                "w": cell_w,
                "h": cell_h,
                "uv": {
                    "u0": round(x / sheet_w, 6),
                    "v0": round(y / sheet_h, 6),
                    "u1": round((x + cell_w) / sheet_w, 6),
                    "v1": round((y + cell_h) / sheet_h, 6),
                },
            }
        )
        unity_slices.append(
            {
                "name": name,
                "x": x,
                "y": sheet_h - y - cell_h,
                "width": cell_w,
                "height": cell_h,
                "pivot": {"x": 0.5, "y": 0.0 if mode == "pixel" else 0.5},
            }
        )

    output_path.parent.mkdir(parents=True, exist_ok=True)
    meta_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(output_path, format="PNG")

    payload = {
        "image": output_path.name,
        "sheetWidth": sheet_w,
        "sheetHeight": sheet_h,
        "cols": grid_cols,
        "rows": grid_rows,
        "cellWidth": cell_w,
        "cellHeight": cell_h,
        "filterMode": "nearest" if mode == "pixel" else "linear",
        "godot_spriteframes": {
            "hframes": grid_cols,
            "vframes": grid_rows,
            "frameCount": count,
        },
        "unity_sprite_editor": unity_slices,
        "frames": frame_entries,
    }
    meta_path.write_text(json.dumps(payload, indent=2), encoding="utf-8")


def main(argv: Optional[Iterable[str]] = None) -> int:
    parser = argparse.ArgumentParser(
        description="Automated 2D sprite background removal, palette quantization, trimming, and sheet packing."
    )
    parser.add_argument(
        "--inputs",
        nargs="+",
        required=True,
        help="Input file paths, directories, or glob patterns.",
    )
    parser.add_argument("--output", required=True, help="Output PNG sprite sheet path.")
    parser.add_argument("--meta", default=None, help="Output JSON metadata path.")
    parser.add_argument(
        "--remove-bg",
        action="store_true",
        default=True,
        help="Strip background into transparent alpha (default: enabled).",
    )
    parser.add_argument(
        "--no-remove-bg",
        dest="remove_bg",
        action="store_false",
        help="Disable background removal.",
    )
    parser.add_argument(
        "--bg-mode",
        choices=["auto", "rembg", "white", "black"],
        default="auto",
        help="Background keying method (default: auto).",
    )
    parser.add_argument(
        "--trim",
        action="store_true",
        default=True,
        help="Auto-trim empty transparent margins before packing (default: enabled).",
    )
    parser.add_argument(
        "--no-trim",
        dest="trim",
        action="store_false",
        help="Keep original uncropped canvas bounds.",
    )
    parser.add_argument("--cell-width", type=int, default=256, help="Cell width in pixels.")
    parser.add_argument("--cell-height", type=int, default=256, help="Cell height in pixels.")
    parser.add_argument("--padding", type=int, default=8, help="Inner transparent cell padding.")
    parser.add_argument("--cols", type=int, default=None, help="Optional fixed grid columns.")
    parser.add_argument(
        "--mode",
        choices=["pixel", "hd"],
        default="hd",
        help="Resampling filter: pixel (NEAREST) or hd (LANCZOS).",
    )
    parser.add_argument(
        "--anchor",
        choices=["bottom", "center"],
        default="bottom",
        help="Cell alignment anchor (default: bottom).",
    )
    parser.add_argument("--colors", type=int, default=None, help="Optional max palette color count.")
    parser.add_argument(
        "--palette",
        default=None,
        help="Optional comma-separated #RRGGBB hex palette to snap colors to.",
    )

    args = parser.parse_args(list(argv) if argv is not None else None)
    paths = collect_inputs(args.inputs)
    if not paths:
        print("Error: no matching input images found.", file=sys.stderr)
        return 1

    frames = [
        process_frame(
            p,
            remove_bg=args.remove_bg,
            bg_mode=args.bg_mode,
            trim=args.trim,
            cell_w=args.cell_width,
            cell_h=args.cell_height,
            padding=args.padding,
            mode=args.mode,
            anchor=args.anchor,
            colors=args.colors,
            palette_csv=args.palette,
        )
        for p in paths
    ]
    names = [p.stem for p in paths]
    out_path = Path(args.output)
    meta_path = Path(args.meta) if args.meta else out_path.with_suffix(".json")
    build_sheet(frames, names, args.cols, args.cell_width, args.cell_height, out_path, meta_path, args.mode)
    print(f"Packed {len(frames)} frame(s) -> {out_path} ({meta_path})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
