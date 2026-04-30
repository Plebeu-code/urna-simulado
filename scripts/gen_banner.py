"""
Banner Urna Simulado — 1200x628px  dark-tech / blockchain aesthetic
"""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os, math

W, H = 1200, 628
OUT  = os.path.join(os.path.dirname(__file__), "..", "public", "banner.png")

# ── colour palette ────────────────────────────────────────────────────────────
BG      = (10,  10,  15)
BLUE    = (59,  130, 246)
PURPLE  = (168, 85,  247)
VIOLET  = (109, 40,  217)
GREEN   = (52,  211, 153)
DIM     = (255, 255, 255, 22)
WHITE   = (255, 255, 255)

def h2r(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i+2], 16) for i in (0, 2, 4))

def lc(a, b, t):
    return tuple(int(a[i] + (b[i]-a[i])*t) for i in range(3))

def try_font(paths, size):
    for p in paths:
        try: return ImageFont.truetype(p, size)
        except: pass
    return ImageFont.load_default()

BOLD  = ["C:/Windows/Fonts/arialbd.ttf","C:/Windows/Fonts/calibrib.ttf"]
REG   = ["C:/Windows/Fonts/arial.ttf",  "C:/Windows/Fonts/calibri.ttf"]
MONO  = ["C:/Windows/Fonts/consola.ttf","C:/Windows/Fonts/cour.ttf"]

f80  = try_font(BOLD,  80)
f26  = try_font(REG,   26)
f18  = try_font(REG,   18)
f15  = try_font(MONO,  15)
f13  = try_font(MONO,  13)
f11  = try_font(MONO,  11)

# ── base image ────────────────────────────────────────────────────────────────
base = Image.new("RGBA", (W, H), (*BG, 255))
d    = ImageDraw.Draw(base)

# subtle vertical gradient bg
for y in range(H):
    t = y / H
    c = lc(BG, (14, 12, 24), t)
    d.line([(0, y), (W, y)], fill=(*c, 255))

# ── grid (faint) ──────────────────────────────────────────────────────────────
G = 60
for x in range(0, W + G, G):
    d.line([(x, 0), (x, H)], fill=(255, 255, 255, 7))
for y in range(0, H + G, G):
    d.line([(0, y), (W, y)], fill=(255, 255, 255, 7))

# ── glow blob (behind title) — separate layer, blurred ───────────────────────
glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd   = ImageDraw.Draw(glow)
cx, cy = 500, 280
for r in range(300, 0, -3):
    a = int(50 * (1 - r/300) ** 2.5)
    gd.ellipse([(cx-r, cy-r), (cx+r, cy+r)], fill=(90, 30, 180, a))
glow = glow.filter(ImageFilter.GaussianBlur(radius=40))
base = Image.alpha_composite(base, glow)

# second glow (blue, right side)
glow2 = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd2   = ImageDraw.Draw(glow2)
for r in range(200, 0, -3):
    a = int(30 * (1 - r/200) ** 2.5)
    gd2.ellipse([(750-r, 280-r), (750+r, 280+r)], fill=(30, 80, 220, a))
glow2 = glow2.filter(ImageFilter.GaussianBlur(radius=30))
base  = Image.alpha_composite(base, glow2)

d = ImageDraw.Draw(base)

# ── top accent bar ────────────────────────────────────────────────────────────
for i in range(4):
    t = i / 3
    c = lc(VIOLET, BLUE, t)
    d.line([(0, i), (W, i)], fill=(*c, 200 - i*40))

# ── background code fragments ─────────────────────────────────────────────────
frags = [
    ((36,  14), "0x5FbDB2315678afecb367f032d93F642f64180aa3"),
    ((36,  30), "keccak256(abi.encodePacked(electionId, candidateId))"),
    ((620, 14), "VotingSystem.sol  ·  castVote()  ·  createElection()"),
    ((620, 30), "bytes32 voterHash  ·  event VoteCast(uint256 indexed)"),
    ((36, H-50), "tx.origin · msg.sender · block.number · block.timestamp"),
    ((36, H-34), "pragma solidity ^0.8.24;  ·  SPDX-License-Identifier: MIT"),
    ((620,H-34), "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266"),
]
for (x, y), txt in frags:
    d.text((x, y), txt, font=f11, fill=(255, 255, 255, 20))

# ── Ethereum diamond (top-right) ──────────────────────────────────────────────
ex, ey = 1082, 36
pts_top = [(ex, ey), (ex-30, ey+36), (ex+30, ey+36)]
pts_bot = [(ex-30, ey+36), (ex, ey+60), (ex+30, ey+36)]
d.polygon(pts_top, fill=(109, 40, 217, 120), outline=(160, 100, 255, 200))
d.polygon(pts_bot, fill=(80,  20, 180, 80),  outline=(160, 100, 255, 200))
d.text((ex-12, ey+68), "ETH", font=f13, fill=(160, 100, 255, 180))

# ── title with per-character gradient ────────────────────────────────────────
TITLE = "URNA + BLOCKCHAIN"
bbox  = d.textbbox((0, 0), TITLE, font=f80)
tw    = bbox[2] - bbox[0]
tx    = (W - tw) // 2 - 50   # shift left a bit for urna icon
ty    = 175

# shadow first
d.text((tx+2, ty+3), TITLE, font=f80, fill=(0, 0, 0, 100))

# gradient character by character
cx2 = tx
for i, ch in enumerate(TITLE):
    t  = i / max(len(TITLE)-1, 1)
    fg = lc(BLUE, PURPLE, t)
    d.text((cx2, ty), ch, font=f80, fill=(*fg, 255))
    cb  = d.textbbox((cx2, ty), ch, font=f80)
    cx2 += cb[2] - cb[0]

# ── subtitle ─────────────────────────────────────────────────────────────────
SUB  = "Cada voto. Imutável. Público. On-chain."
sb   = d.textbbox((0, 0), SUB, font=f26)
sw   = sb[2] - sb[0]
sx   = (W - sw) // 2 - 50
sy   = ty + 94
d.text((sx, sy), SUB, font=f26, fill=(210, 205, 230, 235))

# thin rule
ry = sy + 46
d.line([(tx, ry), (tx+tw, ry)], fill=(100, 60, 200, 100), width=1)

# ── tech badge pills ──────────────────────────────────────────────────────────
badges = [
    ("Solidity 0.8.24", (40, 40, 40),   (180, 180, 180)),
    ("Next.js 14",      (10, 10, 10),   (240, 240, 240)),
    ("Hardhat",         (25, 20,  5),   (230, 180,  30)),
    ("Ethereum",        (18, 10, 35),   (160, 100, 255)),
    ("MIT License",     (8,  18, 38),   (80,  150, 255)),
]
bpx = tx
bpy = ry + 14
for label, bg, fg in badges:
    lb  = d.textbbox((0, 0), label, font=f18)
    lw  = lb[2] - lb[0] + 22
    lh  = lb[3] - lb[1] + 12
    d.rounded_rectangle([(bpx, bpy), (bpx+lw, bpy+lh)],
                         radius=5, fill=(*bg, 210),
                         outline=(*fg, 130), width=1)
    d.text((bpx+11, bpy+6), label, font=f18, fill=(*fg, 240))
    bpx += lw + 8

# ── urna eletrônica icon (bottom-right) ──────────────────────────────────────
UX, UY  = 1020, 370
UBW, UBH = 136, 180

# body outer
d.rounded_rectangle([(UX, UY), (UX+UBW, UY+UBH)],
                     radius=9, fill=(14, 10, 32, 240),
                     outline=(90, 55, 210, 220), width=2)
# inner highlight
d.rounded_rectangle([(UX+2, UY+2), (UX+UBW-2, UY+UBH-2)],
                     radius=8, fill=None,
                     outline=(130, 80, 255, 40), width=1)

# screen
SX2, SY2 = UX+10, UY+10
SW2, SH2 = UBW-20, 46
d.rectangle([(SX2, SY2), (SX2+SW2, SY2+SH2)], fill=(6, 6, 18))
d.rectangle([(SX2, SY2), (SX2+SW2, SY2+SH2)], outline=(50, 90, 200, 150), width=1)
d.text((SX2+6,  SY2+5),  "VOTO",       font=f13, fill=(80, 160, 255, 230))
d.text((SX2+6,  SY2+22), "CONFIRMADO", font=f13, fill=(*GREEN, 210))

# blink cursor
d.rectangle([(SX2+SW2-12, SY2+22), (SX2+SW2-6, SY2+34)],
             fill=(80, 200, 120, 120))

# numeric keypad
KX2, KY2 = UX+10, UY+66
KEYS = ["1","2","3","4","5","6","7","8","9","*","0","#"]
for i, k in enumerate(KEYS):
    col = i % 3
    row = i // 3
    bx2 = KX2 + col*40
    by2 = KY2 + row*24
    is_special = k in ("*","#")
    d.rounded_rectangle([(bx2, by2), (bx2+32, by2+18)],
                         radius=3,
                         fill=(20, 14, 50) if not is_special else (8, 30, 16),
                         outline=(80, 55, 190, 160) if not is_special else (30, 130, 60, 160),
                         width=1)
    d.text((bx2+10, by2+3), k, font=f13,
           fill=(190, 160, 255, 230) if not is_special else (80, 210, 100, 230))

# CONFIRMA button
d.rounded_rectangle([(UX+10, UY+162), (UX+UBW-10, UY+178)],
                     radius=4, fill=(20, 80, 25),
                     outline=(50, 200, 60, 200), width=1)
d.text((UX+18, UY+165), "CONFIRMA", font=f13, fill=(80, 240, 90, 240))

# label below
d.text((UX+8, UY+UBH+6), "urna eletrônica", font=f13,
       fill=(150, 115, 255, 120))

# ── bottom-left repo link ─────────────────────────────────────────────────────
d.text((42, H-44), "github.com/Plebeu-code/urna-simulado",
       font=f15, fill=(255, 255, 255, 100))
d.text((42, H-26), "open source  ·  MIT License",
       font=f13, fill=(255, 255, 255, 55))

# ── bottom accent bar ─────────────────────────────────────────────────────────
for i in range(4):
    t = i / 3
    c = lc(PURPLE, BLUE, t)
    d.line([(0, H-4+i), (W, H-4+i)], fill=(*c, 200-i*40))

# ── save ──────────────────────────────────────────────────────────────────────
os.makedirs(os.path.dirname(OUT), exist_ok=True)
base.convert("RGB").save(OUT, "PNG", optimize=True)
print(f"Salvo: {os.path.abspath(OUT)}")
