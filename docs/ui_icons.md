# Icon convention (ENV-02-T05)

Use `lucide-react` as the desktop UI's sole interface icon family, as specified in SDD §2. The desktop package owns this dependency; removing it requires replacing its icon imports. `apps/desktop/components.json` selects Lucide for future shadcn generation.

- Use explicit named imports (`import { Inbox } from 'lucide-react'`). Avoid importing the entire icon catalog or looking up icons by string at runtime. Named imports allow unused icons to be removed from the build. See the [Lucide React guide](https://lucide.dev/guide/react).
- Default to 16px icons and a 2px stroke for dense navigation and status rows. Use `shrink-0` in flex layouts. Larger contexts may explicitly use 20px or 24px.
- Let icons inherit `currentColor` from their surrounding semantic text color. Use semantic tokens for status, and always accompany meaning with text rather than relying on color or shape alone.
- Icons beside visible text are decorative: set `aria-hidden="true"` and `focusable="false"`. Keep the text as the accessible name. For an icon-only action, use the shared Button with an accessible action label (`aria-label` or `sr-only` text); do not make the SVG itself interactive. Tooltips supplement that label. See [Lucide accessibility guidance](https://lucide.dev/guide/accessibility).
- Review generated shadcn components for Lucide imports and these same size, color, and labeling conventions. Do not add another icon package.

```tsx
import { Inbox } from 'lucide-react';
import { Button } from '@/components/ui/button';

<Button variant="outline">
  <Inbox size={16} strokeWidth={2} className="shrink-0" aria-hidden="true" focusable="false" />
  Inbox
</Button>;
```

The current shell demonstrates seven navigation icons and an informational Preview icon. These icons do not enable navigation or imply a loaded campaign.

To check them, run `corepack pnpm dev` for the Tauri shell, or `corepack pnpm dev:ui` and open `http://127.0.0.1:5173/`. Verify the icons render beside their labels, inherit their text color, and add no focus targets. The disabled navigation and Advance Day controls retain their existing behavior.
