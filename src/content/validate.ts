import { COLOUR_TONES } from '../design/colours';
import { AMBIENT_PROFILES, DIFFICULTIES } from '../engine/contract';
import type { Category, SimulationMetadata } from './types';

export interface CategoryInput {
  /** File name without .ts, for example chaos. */
  slug: string;
  category: Category;
}

export interface SimulationInput {
  /** Folder name, for example chaos. */
  category: string;
  /** Folder name, for example lorenz. */
  slug: string;
  definition: SimulationMetadata;
}

const TONES: ReadonlySet<string> = new Set(COLOUR_TONES);
const AMBIENTS: ReadonlySet<string> = new Set(AMBIENT_PROFILES);
const LEVELS: ReadonlySet<string> = new Set(DIFFICULTIES);
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isBlank(value: string): boolean {
  return value.trim().length === 0;
}

export function categoryProblems(entries: readonly CategoryInput[]): string[] {
  const problems: string[] = [];
  const seen = new Set<string>();

  for (const { slug, category } of entries) {
    const where = `categories/${slug}.ts`;

    if (category.slug !== slug) {
      problems.push(`${where}: slug "${category.slug}" must match the file name "${slug}"`);
    }
    if (!SLUG.test(category.slug)) {
      problems.push(`${where}: slug "${category.slug}" is not lowercase kebab-case`);
    }
    if (seen.has(category.slug)) {
      problems.push(`${where}: duplicate category slug "${category.slug}"`);
    }
    seen.add(category.slug);

    for (const field of ['title', 'tagline', 'description'] as const) {
      if (isBlank(category[field])) {
        problems.push(`${where}: ${field} must not be empty`);
      }
    }
    if (!TONES.has(category.accent)) {
      problems.push(`${where}: accent "${category.accent}" is not a colour tone`);
    }
    if (!AMBIENTS.has(category.ambient)) {
      problems.push(`${where}: ambient "${category.ambient}" is not an ambient profile`);
    }
  }

  return problems;
}

export function simulationProblems(
  entries: readonly SimulationInput[],
  categories: readonly Category[],
): string[] {
  const problems: string[] = [];
  const knownCategories = new Set(categories.map(({ slug }) => slug));
  const seen = new Set<string>();

  for (const { category, slug, definition } of entries) {
    const where = `${category}/${slug}`;
    const { meta, controls } = definition;

    if (meta.slug !== slug) {
      problems.push(`${where}: meta.slug "${meta.slug}" must match the folder name "${slug}"`);
    }
    if (!SLUG.test(slug)) {
      problems.push(`${where}: folder "${slug}" is not lowercase kebab-case`);
    }
    if (meta.category !== category) {
      problems.push(
        `${where}: meta.category "${meta.category}" must match the folder "${category}"`,
      );
    }
    if (!knownCategories.has(category)) {
      problems.push(`${where}: unknown category "${category}"`);
    }
    if (seen.has(slug)) {
      problems.push(`${where}: duplicate simulation slug "${slug}"`);
    }
    seen.add(slug);

    if (isBlank(meta.title)) {
      problems.push(`${where}: meta.title must not be empty`);
    }
    if (isBlank(meta.summary)) {
      problems.push(`${where}: meta.summary must not be empty`);
    }
    if (!LEVELS.has(meta.difficulty)) {
      problems.push(
        `${where}: difficulty "${meta.difficulty}" is not beginner, intermediate or advanced`,
      );
    }
    if (definition.ambient !== undefined && !AMBIENTS.has(definition.ambient)) {
      problems.push(`${where}: ambient "${definition.ambient}" is not an ambient profile`);
    }

    if (Array.isArray(controls)) {
      problems.push(...controlProblems(controls, where));
    } else {
      problems.push(`${where}: controls must be a list`);
    }
  }

  return problems;
}

function controlProblems(controls: SimulationMetadata['controls'], where: string): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();

  controls.forEach((control, index) => {
    const at = control.id ? `control "${control.id}"` : `controls[${index}]`;

    if (isBlank(control.id)) {
      problems.push(`${where}: ${at}: id must not be empty`);
    }
    if (ids.has(control.id)) {
      problems.push(`${where}: ${at}: duplicate control id "${control.id}"`);
    }
    ids.add(control.id);

    if (isBlank(control.label)) {
      problems.push(`${where}: ${at}: label must not be empty`);
    }

    switch (control.kind) {
      case 'range': {
        const values = [control.min, control.max, control.step, control.default];
        if (!values.every(Number.isFinite)) {
          problems.push(`${where}: ${at}: range values must be finite`);
          break;
        }
        if (control.min >= control.max) {
          problems.push(
            `${where}: ${at}: range min ${control.min} must be below max ${control.max}`,
          );
        }
        if (control.step <= 0) {
          problems.push(`${where}: ${at}: step ${control.step} must be positive`);
        }
        if (control.default < control.min || control.default > control.max) {
          problems.push(
            `${where}: ${at}: default ${control.default} is outside ${control.min} to ${control.max}`,
          );
        }
        break;
      }
      case 'choice': {
        if (!Array.isArray(control.options) || control.options.length === 0) {
          problems.push(`${where}: ${at}: options must be a non-empty list`);
          break;
        }
        const values = new Set<string>();
        for (const option of control.options) {
          if (values.has(option.value)) {
            problems.push(`${where}: ${at}: option value "${option.value}" appears more than once`);
          }
          values.add(option.value);
          if (isBlank(option.label)) {
            problems.push(`${where}: ${at}: option label must not be empty`);
          }
        }
        if (!values.has(control.default)) {
          problems.push(`${where}: ${at}: default "${control.default}" is not one of the options`);
        }
        break;
      }
      case 'toggle': {
        if (typeof control.default !== 'boolean') {
          problems.push(`${where}: ${at}: default must be true or false`);
        }
        break;
      }
      default: {
        const unknown = control as unknown as { kind?: string };
        problems.push(`${where}: ${at}: unknown control kind "${String(unknown.kind)}"`);
      }
    }
  });

  return problems;
}
