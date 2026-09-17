# Military icon asset pack

## Ticket

- Standalone asset preparation requested by the user; no gameplay backlog status changes.

## Summary

Store the supplied icon sheets and prepare 50 transparent PNGs plus 50 traced SVGs
for later game UI work. No application screens or dependencies change.

## What I changed

- Preserve both original sheets under `assets/source/`.
- Group named PNGs under `assets/icons/military/v1/`, retaining source pixels and
  eight pixels of transparent padding.
- Add matching path-based SVGs under `assets/icons/military/v1/svg/`.
- Include manifests, contact-sheet previews, README instructions and reproducible
  extraction/tracing utilities under `assets/tools/`.

## How to use / API examples

- PNG example: `assets/icons/military/v1/personnel/soldier.png`.
- SVG example: `assets/icons/military/v1/svg/personnel/soldier.svg`.
- Preserve aspect ratio when sizing icons. Black silhouettes need suitable contrast.
- See each pack's README for regeneration commands. VTracer is installed only in
  an optional local asset-build environment, not the application's dependencies.
- SVGs are automatic traces; tiny details may differ from the PNGs. They contain
  real paths with transparent backgrounds, not embedded bitmap images.

## How to test / QA

1. Open `assets/icons/military/v1/preview.png` to inspect the PNG set.
2. Open `assets/icons/military/v1/svg/preview.svg` in a browser or vector editor.
3. Compare a detailed icon such as the medic or tank against its PNG. Zooming the
   SVG should show vector edges; tiny source markings may be simplified.
4. Individual files have transparent backgrounds; the contact sheets use white
   only for inspection. No in-game integration is included yet.

## Validation performed

- Checked all 50 PNGs for exact cropped source pixels, dimensions and transparent padding.
- Checked all 50 SVGs for viewBoxes, vector paths and absence of embedded images
  or external references.
- Inspected the PNG and rendered SVG contact sheets.
- Application tests are not applicable: this is asset preparation only.

## Artifacts

- `assets/icons/military/v1/preview.png`
- `assets/icons/military/v1/svg/preview.svg`
- `assets/icons/military/v1/svg/preview.png`

## Checklist

- [x] Assets checked
- [x] Documentation and reproduction instructions included
- [x] Manual inspection steps provided
- [ ] Build verified on clean environment (not applicable to asset-only preparation)

## Related Tickets

- No downstream UI or gameplay ticket implemented.
