# Traced SVG military icons

50 SVG counterparts to the PNG pack, in matching category folders. Each icon
contains actual vector paths, a viewBox and a title; none embeds a raster image.
The individual files have transparent backgrounds. `preview.svg` and `preview.png`
are white-background contact sheets for review, not game icons.

These are automatic traces, not recovered original vector artwork. Curves and
very small details are approximations. In particular, the tiny marks on the
ammunition crate and machine gun are not fully reproduced. The original PNGs
remain the reference. Black and white fills preserve the source's visual intent;
check contrast before using them on a dark background.

## Example

The soldier is `personnel/soldier.svg`, and the tank is
`armored-vehicles/main-battle-tank.svg`. Use these as image assets at the desired
size with aspect ratio preserved, or inline the SVG when editing individual fills.
They have not been wired into application screens.

## Reproduce

The optional asset-build environment is separate from application dependencies.
On Windows, from the repository root:

```powershell
python -m venv .cache/icon-vector-tools
.cache/icon-vector-tools/Scripts/python.exe -m pip install --only-binary=:all: vtracer==1.0.0a4
powershell -NoProfile -ExecutionPolicy Bypass -File assets/tools/Trace-MilitaryIcons.ps1
```

The script enlarges the PNGs fourfold with bicubic interpolation before applying
an alpha cutoff of 128 and a black/white palette. This avoids tracing faint alpha
noise and gives the curve fitter subpixel information. It then uses
[VTracer](https://github.com/visioncortex/vtracer/blob/master/crates/vtracer-py/README.md)
spline paths. Output dimensions match the PNGs; viewBoxes use the larger tracing
coordinate system. `manifest.json` records the generator version and asset paths.

Rerunning overwrites generated SVGs, their manifest and `preview.svg`. Keep
hand-edited variants separately. To also render the PNG contact sheet with Inkscape:

```powershell
& 'C:/Program Files/Inkscape/bin/inkscape.exe' assets/icons/military/v1/svg/preview.svg --export-type=png --export-filename=assets/icons/military/v1/svg/preview.png
```
