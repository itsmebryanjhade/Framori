# Framori logo: the design system it implies

Source: `assets/favicon.svg`. The same mark is drawn inline as `.brand-mark` on all pages. Date: 2026-12-05.

Every page design should start from this mark, so the site and the logo look like one brand.

## 1. What the mark is

![logo](../../assets/favicon.svg)

| Layer | SVG | Shape | Colour | Meaning |
|---|---|---|---|---|
| Tile | `rect 64×64 rx16` | Rounded square, corner = 25% of side | Navy `#172033` | The screen, the ground |
| Back | `path M14 17…` | Filled 33×29 rect | Violet `#7c5cff` | **The photo** |
| Front | `path M23 12…` | Outlined 33×29 rect, 5px stroke, round joins | Coral `#f76f52` | **The frame** |
| Dot | `circle 43,19 r3` | Small circle inside the frame's top-right corner | Mint `#7ce3c5` | A highlight: the sun in the photo, or "ready" |

In short, the mark is **a frame laid over a photo, slightly offset**, which is exactly what the product does.

## 2. Geometry rules

1. **Two layers, same size, offset.**
   - The photo and the frame are both 33×29, about 8:7, a little wider than square.
   - The frame sits **+3 right, −5 up** from the photo, so the stack leans up and to the right.
2. **Diagonal corners.** Each layer rounds only one diagonal pair of corners (radius 6, about 18% of its width) and keeps the other pair square.
   - Photo: rounded top-right and bottom-left.
   - Frame: rounded top-left and bottom-right.
   - The two layers mirror each other, which gives the mark its leaf or tab feel.
   - The CSS tile echoes this with `border-radius: 11px 11px 11px 4px`: one sharp corner.
3. **Filled versus outlined.** Content (the photo) is a solid mass. The frame is a line. Use this rule everywhere: **frames, borders and selection are lines; photos and content are fills.**
4. **One small point.** The dot is the only circle, and it's tiny: 3/64 of the tile. A single accent point, never a pattern.
5. **Stroke weight.** 5/64 ≈ 8% of the tile, with round joins. Lines are confident, never hairlines.
6. **Tile corners.** 25% radius (16/64). The tile is friendly, not sharp and not a pill.

## 3. Colour

| Token | Hex | Role in the mark | Role on the site |
|---|---|---|---|
| `--ink` | `#172033` | Tile (the ground) | Text, dark bands, primary dark surface |
| `--coral` | `#f76f52` | The frame (line) | The **action** colour: buttons, frame outlines, key highlights |
| `--violet` | `#7c5cff` | The photo (mass) | Content and photo areas, secondary fills, "in progress" |
| `--mint` | `#7ce3c5` | The dot (point) | Small success and "ready" signals only, on dark |
| `--canvas` | `#f7f3ed` | (not in the mark) | Page background, the warm paper the logo sits on |

**Proportion, from the mark:** roughly **navy 55% · violet 25% · coral 15% · mint 5%**. Navy leads. Coral is a line, not a flood. Mint is a dot.

### Measured contrast (WCAG)

| Pair | Ratio | Use |
|---|---|---|
| canvas ↔ ink | 14.72 | ✅ body text both ways |
| coral on ink | 5.69 | ✅ coral text or lines on navy |
| ink on coral | 5.69 | ✅ **button text: navy on a coral button** |
| white on coral | 2.86 | ❌ never white text on coral |
| coral on canvas | 2.58 | ❌ only for large shapes and lines; use `--coral-dark` for text |
| `--coral-dark` `#b9432b` on canvas | 4.87 | ✅ coral text on paper |
| violet on ink | 3.74 | ⚠️ large text and shapes only |
| violet on canvas | 3.93 | ⚠️ large only; text uses `--violet-dark` |
| `--violet-dark` `#7053e5` on canvas | 4.68 | ✅ (white on it 5.18) |
| mint on ink | 10.58 | ✅ |
| mint on canvas | 1.39 | ❌ never on paper; text uses `--mint-dark` |
| `--mint-dark` `#1b7a5e` on canvas | 4.76 | ✅ (white on it 5.26) |
| coral on violet | 1.52 | ❌ never put coral text on violet. The logo can do it because the frame is a shape, not text. |

New tokens to add when the redesign starts: `--violet-dark: #7053e5; --mint-dark: #1b7a5e;`.
The existing `--mint: #22a884` (2.71 on canvas) fails for text; replace its text uses with `--mint-dark`.

## 4. Type

- The wordmark "Framori" is set in the **system sans** (Segoe UI Variable, then Aptos, then system-ui). It's **weight 800, tracking −0.03em**, beside the mark.
- The old hero (`assets/og-image.png`) used the same voice: **heavy, tight sans headlines** with the key phrase in coral.
- So the logo's type voice is bold, compact, friendly and sans. A serif display face, such as the Instrument Serif in the current hero, is **not** from the logo. Keep it only as a deliberate second voice, if at all.

## 5. Motifs a page can borrow

- **Offset stack:** a photo card with an outlined frame card offset +x/−y behind or over it. This is the logo, built at page scale.
- **Diagonal corners:** `border-radius: 4px 18px 4px 18px` (or its mirror) on cards, photo tiles and buttons.
- **Line = frame:** coral outlines and coral selection rings around photos.
- **One dot:** a single mint dot for "ready", "processed" or "saved". Never more than one per view.
- **Navy tile:** dark navy panels with a 25%-radius feel for the strongest blocks, as the logo's own tile does.

## 6. What breaks the link to the logo

- An accent colour that isn't coral, such as the vermilion `#c2341a` in the current Print studio hero.
- A brown-black ink (`#1b1916`) instead of navy `#172033`.
- A serif as the main voice, or a purely square, sharp-cornered system with no diagonal corners.
- Gradients between coral and violet. The mark keeps them as separate flat layers.

## 7. Feeding it to the taste skill

The taste skill supports a client's own colours through `start.mjs brand`, which takes the place of a dealt palette. Use the logo's colours:

```
node ~/.claude/skills/design-taste-frontend/scripts/start.mjs brand --page software --bg "#f7f3ed" --ink "#172033" --accent "#f76f52" --muted "#667085" --type <id> --radius soft
```

The skill's "never violet" rule is for palettes it deals itself. Here violet is the client's own colour, from the logo, so it stays, in its photo or content role.
