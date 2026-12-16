# GridMaker + Effect Presets for Photoshop & Illustrator

Two scripts. Each file runs in **both** Photoshop and Illustrator and detects which app it is in.

| File | What it does |
|---|---|
| `GridMaker.jsx` | 12 grid types, saved grid presets, isometric drawing tools |
| `EffectPresets.jsx` | Save a layer's or object's effects as a named preset, then apply them to any number of other layers or objects |

## Install (once)

Download `GridMaker.jsx` and `EffectPresets.jsx` from the [latest release](../../releases/latest). Copy them into each app's Scripts folder, then restart the app. If the app is installed under `C:\Program Files`, you need administrator rights to copy there.

| App | Scripts folder (Windows) | Scripts folder (macOS) |
|---|---|---|
| Photoshop | `<install folder>\Presets\Scripts` | `/Applications/Adobe Photoshop <version>/Presets/Scripts` |
| Illustrator | `<install folder>\Presets\<locale, e.g. en_US>\Scripts` | `/Applications/Adobe Illustrator <version>/Presets.localized/<locale>/Scripts` |

Requires Photoshop or Illustrator CC 2020 or newer. Tested with Photoshop 2026 and Illustrator 2024.

They then appear under **File > Scripts**. To try them without installing, use **File > Scripts > Browse…** (Photoshop) or **File > Scripts > Other Script…** (Illustrator).

**Keyboard shortcut:**
- **Photoshop:** Edit > Keyboard Shortcuts > Application Menus > File > Scripts.
- **Illustrator:** record an Action and use *Insert Menu Item* to add the script, then give the Action an F-key.

## GridMaker: grid types

Units are pixels in Photoshop and points in Illustrator.

| Grid | Use it for | Settings |
|---|---|---|
| Column grid | Web, magazines, posters | columns, gutter, margin |
| Row grid | Horizontal bands, slides | rows, gutter, margin |
| Modular grid | Dashboards, catalogues, complex layouts | columns, rows, gutter, margin |
| Manuscript (single column) | Books, long text, ebooks | margin |
| Baseline grid | Lining up lines of text | line spacing, top offset |
| Square grid | UI 8-pt systems, icons, pixel layouts | cell size |
| Rule of thirds | Photo and poster composition | none |
| Golden ratio (phi grid) | Classic composition (0.382 / 0.618) | none |
| Harmonic armature | Dynamic diagonal composition | none |
| Isometric (30°) | Isometric illustration | vertical step |
| Dimetric 2:1 | Pixel-art isometric (step 16 gives 32×16 tiles) | vertical step |
| Custom axonometric | Any other angle | step, angle |

- **Output: Guides.** Snappable guides. In Illustrator even angled lines become real guides; turn on View > Smart Guides to snap to their crossings. Photoshop guides can only be straight, so angled grids are always drawn as lines.
- **Output: Lines.** Draws the grid on its own layer ("Grid – …"). In Illustrator that layer is locked.
- **Presets:** *Save as…* stores your current settings, so you can pick them again in any document. They are kept in `%APPDATA%\GridMaker\presets.txt`. Seven ready-made presets are built in.

## GridMaker: isometric drawing (Isometric drawing tab)

1. Choose **Isometric 30°** or **Dimetric 2:1** so it matches your grid.
2. **Top / Left / Right** lays flat, front-view artwork onto that face of a cube. Draw a window, a logo or text flat, then project it onto a wall.
   - **Illustrator:** works on the selection, and several objects keep their spacing.
   - **Photoshop:** works on the active layer. The layer is turned into a Smart Object first, so quality is kept and you can still edit the content.
3. **Draw box:** enter width, depth, height and a colour. It draws a cube or box with a light top face, a base-colour left face and a dark right face. Use it as a building block for isometric scenes.

## EffectPresets: put the same effect on other things

1. Select **one** layer or object that already has the look:
   - **Photoshop:** drop shadow, stroke, gradient overlay and other layer effects, plus blending options.
   - **Illustrator:** fills, strokes and live effects from the Appearance panel.
2. Run **EffectPresets** and choose **Save selection as preset…**.
3. Select any number of other layers or objects, run it again, pick the preset and choose **Apply to selection**.
   - **Illustrator only:** the *Add on top* option layers the preset over the object's existing look instead of replacing it.

Where the presets live:
- **Photoshop:** presets are Layer Styles. They also appear in the Styles panel and work in every document.
- **Illustrator:** presets are Graphic Styles stored in the current document. To use them in other files, use the Graphic Styles panel menu > *Save Graphic Style Library…*.

## Notes

- These are ExtendScript scripts, not CEP or UXP panels. A panel would need a signed package or debug-mode registry changes, while scripts install by copying two files. The trade-off is that the dialog closes after each action, so run the script again, or use a shortcut, for the next step.
- Everything can be undone. Photoshop grid and isometric actions are one History step each.

## License

MIT. See [LICENSE](LICENSE).
