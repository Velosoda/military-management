# UI primitive convention (ENV-02-T04)

This directory owns our customized [shadcn/ui Base UI](https://ui.shadcn.com/docs/components/base/button) components. Button, Dialog, Tabs, and Tooltip were adapted from the official `base-nova` registry on 2026-09-05. The upstream MIT license is retained in `LICENSE`.

Use these components from `@/components/ui/*`. Base UI owns keyboard behavior, focus management, accessibility attributes, and portal positioning. Use its `render={<Button />}` composition API for triggers; do not use Radix `asChild`. Button forwards refs for our React 18 runtime. Every dialog needs a title and description; every tab list needs an accessible label. Wrap tooltip consumers with `TooltipProvider`, and keep essential information visible without a tooltip.

## Adding or updating a component

Run the pinned CLI from the repository root, using the app's `components.json`:

```powershell
corepack pnpm dlx shadcn@4.21.0 add --cwd apps/desktop <component> --dry-run
corepack pnpm dlx shadcn@4.21.0 add --cwd apps/desktop <component>
```

Review the dry run first. Use only the Base UI registry (`base-nova`); add only components and dependencies required by the active ticket. Keep the generated source here and review local changes before any overwrite. A CLI is a source generator, not a runtime dependency. The manual copy-and-adapt method from the same registry is also supported and was used for this initial set.

The verified Button dry run proposes the upstream `cn` package. Map that import to our existing `@/lib/utils` helper instead of adding another class utility. Apply the same dependency review to every generated component.

Our palette belongs in `src/tokens.css`. Adapt generated styles to these semantic names: surface `bg-panel` / `bg-panel-raised`, body `text-foreground`, secondary text `text-muted`, selection `bg-selected`, danger `text-danger`, and focus `ring-primary-highlight`. Upstream `bg-muted` means a surface, while our `--muted` means secondary text: translate it to `bg-panel-raised`. Do not overwrite tokens with the generated default theme. These primitives omit upstream animation and icon dependencies; the close control uses visible text. Keep React 18 ref forwarding and explicitly pass Tabs orientation to Base UI when updating source.

`@base-ui/react` supplies the approved primitives. `class-variance-authority` defines Button variants, `clsx` composes conditional classes, and `tailwind-merge` resolves utility overrides in `cn`. These dependencies belong to the desktop UI; removing them requires updating these wrappers. Game-specific presentation belongs in the later `components/game` layer.

## Component smoke

Run `corepack pnpm dev:ui`, then open `http://127.0.0.1:5173/?preview=ui`. This fixture is development-only and is removed from the production JavaScript build.

1. Activate Count click with mouse and keyboard; the count increases. Disabled does nothing.
2. Switch Overview/Details with clicks and arrow keys. The disabled tab can receive arrow-key focus for discoverability but cannot activate or change the panel. Check Arrow Up/Down in the vertical tab list.
3. Open the dialog. Check its title and description, focus inside it, Tab/Shift+Tab containment, Escape dismissal, focus return to the trigger, and the Close button.
4. Hover and keyboard-focus Tooltip example; its text appears. Escape dismisses it.
5. Check visible focus rings, token colors, and the layout at desktop and narrow widths.
6. Run `corepack pnpm check` and `corepack pnpm build:ui`. The normal shell still renders with a disabled Advance Day button.
