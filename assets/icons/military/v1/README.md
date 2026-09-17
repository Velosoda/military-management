# Military icon pack

50 transparent PNG icons extracted from the supplied `Transparent-icons.png`.
The white-background sheet was used as a naming reference; its layout differs
slightly, so crop coordinates come from the transparent sheet itself.

- Icons are grouped into personnel, ranks, infantry equipment, armored vehicles,
  aircraft, naval, logistics, formations, operations and miscellaneous folders.
- Original pixel colors, partial transparency and interior white details are
  preserved. Each image has eight pixels of transparent padding around its bounds.
- Icons retain their original resolution and aspect ratio. They are raster PNGs,
  not SVGs or actual 24-by-24 vector icons despite the source sheet's heading.
- `preview.png` shows all icons on white for inspection; it is not an icon asset.
- `manifest.json` lists filenames, dimensions and original crop coordinates.
  Source rectangles use `[left, top, right, bottom]`, with right/bottom exclusive.
- No application screens have been changed to use these assets yet.

For example, the soldier icon is `personnel/soldier.png`; the tank is
`armored-vehicles/main-battle-tank.png`. When integrating into the UI, preserve
aspect ratio with `object-fit: contain`. These are black silhouettes, so check
contrast before using them against the game's dark background.

## Reproduce the extraction

From the repository root on Windows:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File assets/tools/Split-MilitaryIcons.ps1
```

This copies pixels from the original sheet and regenerates the PNGs, preview and
manifest in this folder. It overwrites generated files; keep any hand-edited
variants elsewhere. Both source sheets remain unchanged under `assets/source/`.

## SVG versions

[The SVG pack](svg/README.md) contains traced vector counterparts in the same
category structure. Use the PNGs when exact source pixels matter; SVGs scale
independently of resolution but approximate the original shapes.
