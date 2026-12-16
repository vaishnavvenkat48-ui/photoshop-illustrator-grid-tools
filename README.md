<p align="center">
  <img src="assets/banner.svg" alt="GridMaker: layout grids, isometric drawing and effect presets for Photoshop and Illustrator" width="100%">
</p>

<p align="center">
  <a href="../../releases/latest"><img src="https://img.shields.io/github/v/release/vaishnavvenkat48-ui/photoshop-illustrator-grid-tools?style=flat-square&color=4C9BFF&label=release" alt="Latest release"></a>
  <img src="https://img.shields.io/badge/Photoshop-CC%202020%2B-31A8FF?style=flat-square&logo=adobephotoshop&logoColor=white" alt="Photoshop CC 2020+">
  <img src="https://img.shields.io/badge/Illustrator-CC%202020%2B-FF9A00?style=flat-square&logo=adobeillustrator&logoColor=white" alt="Illustrator CC 2020+">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-2BB5A0?style=flat-square" alt="MIT license"></a>
</p>

<p align="center">
  <b>Two scripts. Both apps. No install wizard.</b><br>
  Build any layout grid in one click, draw isometric art on it, and copy any effect onto anything.
</p>

<p align="center">
  <a href="../../releases/latest"><b>⬇ Download</b></a> &nbsp;·&nbsp;
  <a href="#-the-grids">Grids</a> &nbsp;·&nbsp;
  <a href="#-isometric-drawing">Isometric</a> &nbsp;·&nbsp;
  <a href="#-effect-presets">Effect presets</a> &nbsp;·&nbsp;
  <a href="#-install">Install</a>
</p>

---

## ▦ The grids

`GridMaker.jsx` builds 12 grid systems on the active canvas, as **guides** or as a **lines layer**. Every picture below was drawn by the script's own geometry code.

<table>
  <tr>
    <td width="33%" align="center"><img src="assets/grids/column-grid.svg" alt="Column grid"><br><b>Column</b><br><sub>Web, magazines, posters</sub></td>
    <td width="33%" align="center"><img src="assets/grids/row-grid.svg" alt="Row grid"><br><b>Row</b><br><sub>Bands, slides, timelines</sub></td>
    <td width="33%" align="center"><img src="assets/grids/modular-grid.svg" alt="Modular grid"><br><b>Modular</b><br><sub>Dashboards, catalogues</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="assets/grids/manuscript.svg" alt="Manuscript grid"><br><b>Manuscript</b><br><sub>Books, long-form text</sub></td>
    <td align="center"><img src="assets/grids/baseline-grid.svg" alt="Baseline grid"><br><b>Baseline</b><br><sub>Typographic rhythm</sub></td>
    <td align="center"><img src="assets/grids/square-grid.svg" alt="Square grid"><br><b>Square</b><br><sub>8-pt UI, icons, pixels</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="assets/grids/rule-of-thirds.svg" alt="Rule of thirds"><br><b>Rule of thirds</b><br><sub>Photo composition</sub></td>
    <td align="center"><img src="assets/grids/golden-ratio.svg" alt="Golden ratio grid"><br><b>Golden ratio</b><br><sub>0.382 / 0.618 split</sub></td>
    <td align="center"><img src="assets/grids/harmonic-armature.svg" alt="Harmonic armature"><br><b>Harmonic armature</b><br><sub>Dynamic diagonals</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="assets/grids/isometric.svg" alt="Isometric grid"><br><b>Isometric 30°</b><br><sub>Isometric illustration</sub></td>
    <td align="center"><img src="assets/grids/dimetric-2-1.svg" alt="Dimetric 2:1 grid"><br><b>Dimetric 2:1</b><br><sub>Pixel-art tiles</sub></td>
    <td align="center"><img src="assets/grids/custom-axonometric.svg" alt="Custom axonometric grid"><br><b>Custom axonometric</b><br><sub>Any angle you like</sub></td>
  </tr>
</table>

- **💾 Saved presets:** keep any setup under a name and reuse it in every document. Seven ready-made presets are built in, among them *12-column web*, *Baseline 8*, *Isometric 20* and *Pixel art 2:1*.
- **🧲 Snap-ready guides:** Illustrator gets real guides even for angled grids; turn on Smart Guides to snap to their crossings. Photoshop guides can only be straight, so angled grids are drawn as lines on their own layer.
- **↩ One undo:** each grid is a single History step in Photoshop.

## ◆ Isometric drawing

<p align="center"><img src="assets/isometric.svg" alt="Flat artwork projected onto the top, left and right faces of an isometric cube" width="100%"></p>

The **Isometric drawing** tab of `GridMaker.jsx` has two tools:

| Tool | What it does |
|---|---|
| **Top · Left · Right** | Lays flat, front-view artwork onto that face of a cube: windows, logos, text, textures. In Illustrator it works on the selection, and several objects keep their spacing. In Photoshop it works on the active layer, which becomes a Smart Object first so you lose no quality and can still edit it. |
| **Draw box** | Draws a box from width × depth × height with ready-made shading: light top, base-colour left, dark right. Use it as a building block for isometric scenes. |

Both tools work in **Isometric 30°** or **Dimetric 2:1**, so they line up with the matching grid.

## ✦ Effect presets

<p align="center"><img src="assets/presets.svg" alt="One styled shape's look applied to a circle, a triangle and a heart" width="100%"></p>

`EffectPresets.jsx` copies a look onto as many layers or objects as you like:

1. Select **one** layer or object that already has the look.
2. **Save selection as preset…** and give it a name.
3. Select any number of other layers or objects, pick the preset and choose **Apply to selection**.

| | Photoshop | Illustrator |
|---|---|---|
| What it saves | Layer effects and blending options | Fills, strokes and live effects (the Appearance panel) |
| Where it lives | Layer Styles: in the Styles panel, works in every document | Graphic Styles in the current document (share them with *Save Graphic Style Library…*) |
| Extra | Applies to every selected layer at once | **Add on top** layers the look over the existing one instead of replacing it |

## ⬇ Install

1. Download `GridMaker.jsx` and `EffectPresets.jsx` from the **[latest release](../../releases/latest)**.
2. Copy both files into each app's Scripts folder:

   | App | Windows | macOS |
   |---|---|---|
   | Photoshop | `<install folder>\Presets\Scripts` | `/Applications/Adobe Photoshop <version>/Presets/Scripts` |
   | Illustrator | `<install folder>\Presets\<locale>\Scripts` | `/Applications/Adobe Illustrator <version>/Presets.localized/<locale>/Scripts` |

3. Restart the app and open the scripts from **File › Scripts**.

> [!TIP]
> To try a script without installing it, use **File › Scripts › Browse…** in Photoshop or **Other Script…** in Illustrator.
>
> To run one from a shortcut:
> - **Photoshop:** *Edit › Keyboard Shortcuts › File › Scripts*.
> - **Illustrator:** record an Action, use *Insert Menu Item* to add the script, then give the Action an F-key.

> [!NOTE]
> These are ExtendScript scripts rather than CEP/UXP panels, which is why installing is just copying two files. The dialog closes after each action; run the script again (or use your shortcut) for the next one. If the app is under `C:\Program Files`, you need administrator rights to copy there.

## 🛠 For contributors

```text
GridMaker.jsx                  grids, presets, isometric tools (Photoshop + Illustrator)
EffectPresets.jsx              effect presets (Photoshop + Illustrator)
tests/geometry.test.js         node tests/geometry.test.js: checks the grid and projection math
tools/make-readme-art.js       node tools/make-readme-art.js: redraws every image in assets/
```

The geometry in `GridMaker.jsx` uses no Adobe calls, so the tests and the README artwork both run on plain Node.js.

## License

[MIT](LICENSE). Use it, change it, ship it.
