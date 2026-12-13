# Adding a category

A category is one small file. It does nothing on its own, so add it together with its first simulation in the same pull request.

## Create the file

`src/categories/<slug>.ts`:

```ts
import type { Category } from '../content/types';

export const category: Category = {
  slug: 'fluids-and-particles',
  title: 'Fluids and particles',
  tagline: 'Smoke, sand and water, one grain at a time.',
  description: 'Two or three sentences that say what this group is about and why it is fun.',
  accent: 'info',
  ambient: 'wind',
};
```

- `accent` is one of `accent`, `success`, `warning`, `danger` or `info`.
- `ambient` is one of `space`, `water`, `wind`, `electric`, `swarm` or `none`. It is the sound this group suggests; each simulation still declares its own profile in its `meta.ts`.

The registry reads every file in `src/categories/` eagerly and expects the export to be named `category`. Folder names are not involved: the file name is the category slug, so it must match `category.slug`.

Slugs are lowercase words joined by hyphens. `pnpm check` verifies the file: slug matches the file name, title, tagline and description are not empty, the accent and ambient are known values, and no two categories share a slug.

## Good categories

- are about one idea a visitor can name in a few words;
- have room for at least three simulations over time;
- do not overlap an existing category.

If you are unsure, open an issue first using the "Propose a category" template.
