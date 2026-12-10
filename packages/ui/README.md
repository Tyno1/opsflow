# @repo/ui

Shared React component library, styled with Tailwind v4 and built on [shadcn](https://ui.shadcn.com) (style `base-nova`, using Base UI).

## Layers

| Folder | What it is | Edit it? |
|---|---|---|
| `src/components/primitives/` | shadcn components, as generated | No. Re-add them with the shadcn CLI. |
| `src/components/atoms/` | Small `M*` components wrapping one primitive or element | Yes |
| `src/components/molecules/` | `M*` components composed from primitives | Yes |
| `src/components/organisms/` | Larger compositions (empty for now) | Yes |
| `src/lib/` | `cn()` (`utils.ts`) and the shared `Size` scale (`size.ts`) | Yes |

Customise behaviour and sizing in the `M*` wrappers, not in the primitives.

## Components

| Component | Summary |
|---|---|
| `MButton` | Button with `loading`, `startIcon`, `endIcon` |
| `MIconButton` | Icon-only button; `label` is required for accessibility |
| `MHeading` | `as` h1–h6, with a size scale per `context` (`"page"` or `"card"`), plus weight, font, tone and align |
| `MFlex` | Flex layout: `direction`, `gap`, `align`, `justify`, `wrap`, `inline` |
| `MCard` | Card with `title`, `description`, `action`, `footer`; `size` (padding) and `width` (max width) |
| `MAccordion` | Accordion built from an `items` array |
| `MDropdownMenu` | Dropdown built from an `items` array (item, separator, label, checkbox, radio, submenu) |

Sizes use one shared scale: `xs | sm | md | lg | xl` (`src/lib/size.ts`).

## Usage

Import by path. There is no barrel file:

```tsx
import { MCard } from "@repo/ui/components/molecules/MCard/MCard";
import { MHeading } from "@repo/ui/components/atoms/MHeading/MHeading";
import { cn } from "@repo/ui/lib/utils";

<MCard width="sm" size="lg">
	<MHeading as="h1" context="card">Sign in</MHeading>
</MCard>
```

The consuming app's Tailwind setup must scan this package, e.g. `@source "../../../packages/ui/src";` in `globals.css`. Theme tokens (colours, fonts) are defined there too.

## Conventions

- One component per folder: `atoms/MButton/MButton.tsx`.
- Relative imports have no file extension (the package uses `moduleResolution: Bundler`).
- Variants are written with `cva`; class names are merged with `cn()`.

## Adding a shadcn primitive

```sh
npx shadcn@latest add <component>   # run from packages/ui
```

Then wrap it in an `M*` atom or molecule.
