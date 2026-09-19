import source from './catalog.json';
import { FORMATION_KINDS, type Formation, type FormationKind } from './formation';
import { validateFormationHierarchy } from './hierarchy';

export const MILITARY_TYPES = ['infantry'] as const;
export type MilitaryType = (typeof MILITARY_TYPES)[number];
export type BilletRole =
  | 'team_leader'
  | 'squad_leader'
  | 'platoon_leader'
  | 'company_commander'
  | 'battalion_commander'
  | 'automatic_rifleman'
  | 'grenadier'
  | 'rifleman'
  | 'recruit';
export type BilletSpecification = Readonly<{
  role: BilletRole;
  count: number;
  eligibility: 'recruit' | 'enlisted' | 'nco' | 'officer';
  certificates: readonly string[];
  equipment: readonly string[];
}>;
export type FormationTemplate = Readonly<{
  id: string;
  revision: number;
  name: string;
  kind: FormationKind;
  militaryType: MilitaryType;
  purpose: 'operational' | 'training';
  children: readonly Readonly<{ templateId: string; revision: number; count: number }>[];
  compatibleChildren: readonly Readonly<{ templateId: string; revision: number }>[];
  billets: readonly BilletSpecification[];
}>;
export type FormationBillet = Readonly<{
  id: string;
  formationId: string;
  campaignId: string;
  specification: Omit<BilletSpecification, 'count'>;
}>;
export type TemplateFormation = Formation &
  Readonly<{ militaryType: MilitaryType; template: FormationTemplate }>;
export type InstantiatedFormation = Readonly<{
  formations: readonly TemplateFormation[];
  billets: readonly FormationBillet[];
}>;

const roles = [
  'team_leader',
  'squad_leader',
  'platoon_leader',
  'company_commander',
  'battalion_commander',
  'automatic_rifleman',
  'grenadier',
  'rifleman',
  'recruit'
];
const equipment = [
  'rifle',
  'automatic_weapon',
  'grenade_launcher',
  'helmet',
  'body_armor',
  'clothing'
];
const key = (id: string, revision: number): string => `${id}@${revision}`;
function record(value: unknown, fields: readonly string[]): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Expected catalog object');
  const result = value as Record<string, unknown>;
  if (
    Object.keys(result).some((field) => !fields.includes(field)) ||
    fields.some((field) => !(field in result))
  )
    throw new Error('Unknown or missing catalog field');
  return result;
}
function text(value: unknown): asserts value is string {
  if (typeof value !== 'string' || !value.trim() || value.includes('\0'))
    throw new Error('Expected nonblank text');
}
function count(value: unknown): void {
  if (!Number.isSafeInteger(value) || (value as number) < 1 || (value as number) > 10000)
    throw new Error('Catalog count/revision must be between 1 and 10000');
}
function member(value: unknown, values: readonly string[]): void {
  if (typeof value !== 'string' || !values.includes(value))
    throw new Error('Unknown catalog value');
}
function list(value: unknown, allowed: readonly string[]): void {
  if (!Array.isArray(value) || new Set(value).size !== value.length)
    throw new Error('Expected unique catalog list');
  value.forEach((item) => member(item, allowed));
}
function validateTemplate(value: unknown): void {
  const t = record(value, [
    'id',
    'revision',
    'name',
    'kind',
    'militaryType',
    'purpose',
    'children',
    'compatibleChildren',
    'billets'
  ]);
  text(t.id);
  text(t.name);
  count(t.revision);
  member(t.kind, FORMATION_KINDS);
  member(t.militaryType, MILITARY_TYPES);
  member(t.purpose, ['training', 'operational']);
  if (!Array.isArray(t.children) || !Array.isArray(t.billets))
    throw new Error('Expected template lists');
  if (!Array.isArray(t.compatibleChildren)) throw new Error('Expected compatibility list');
  for (const entry of t.compatibleChildren) {
    const c = record(entry, ['templateId', 'revision']);
    text(c.templateId);
    count(c.revision);
  }
  for (const child of t.children) {
    const c = record(child, ['templateId', 'revision', 'count']);
    text(c.templateId);
    count(c.revision);
    count(c.count);
  }
  for (const billet of t.billets) {
    const b = record(billet, ['role', 'count', 'eligibility', 'certificates', 'equipment']);
    member(b.role, roles);
    count(b.count);
    member(b.eligibility, ['recruit', 'enlisted', 'nco', 'officer']);
    const requirements: Record<string, string> = {
      team_leader: 'nco',
      squad_leader: 'nco',
      platoon_leader: 'officer',
      company_commander: 'officer',
      battalion_commander: 'officer',
      recruit: 'recruit'
    };
    if (b.eligibility !== (requirements[b.role as string] ?? 'enlisted'))
      throw new Error('Billet eligibility does not match its role');
    list(b.certificates, ['basic_training']);
    list(b.equipment, equipment);
    if (t.purpose === 'operational' && !(b.certificates as string[]).includes('basic_training'))
      throw new Error('Operational billets require Basic Training');
    if (
      b.role === 'recruit' &&
      (t.purpose !== 'training' ||
        b.eligibility !== 'recruit' ||
        (b.certificates as string[]).length)
    )
      throw new Error('Invalid recruit requirements');
  }
}
function freezeTemplate(t: FormationTemplate): FormationTemplate {
  return Object.freeze({
    ...t,
    children: Object.freeze(t.children.map((c) => Object.freeze({ ...c }))),
    compatibleChildren: Object.freeze(t.compatibleChildren.map((c) => Object.freeze({ ...c }))),
    billets: Object.freeze(
      t.billets.map((b) =>
        Object.freeze({
          ...b,
          certificates: Object.freeze([...b.certificates]),
          equipment: Object.freeze([...b.equipment])
        })
      )
    )
  });
}
/** Validate untrusted content before either preview or instantiation. No mutable source escapes. */
export function parseFormationCatalog(value: unknown): readonly FormationTemplate[] {
  if (!Array.isArray(value) || value.length === 0) throw new Error('Expected nonempty catalog');
  value.forEach(validateTemplate);
  const catalog = value as FormationTemplate[];
  const indexed = new Map(catalog.map((t) => [key(t.id, t.revision), t]));
  if (indexed.size !== catalog.length) throw new Error('Duplicate template revision');
  for (const template of catalog) {
    const seen = new Set<string>();
    for (const child of template.compatibleChildren) {
      const childKey = key(child.templateId, child.revision);
      const target = indexed.get(childKey);
      if (!target || seen.has(childKey)) throw new Error('Missing or duplicate child reference');
      seen.add(childKey);
      if (
        target.purpose !== template.purpose ||
        target.militaryType !== template.militaryType ||
        FORMATION_KINDS.indexOf(template.kind) !== FORMATION_KINDS.indexOf(target.kind) + 1
      )
        throw new Error('Incompatible or recursive template hierarchy');
    }
    const defaults = new Set<string>();
    for (const child of template.children) {
      const childKey = key(child.templateId, child.revision);
      if (!seen.has(childKey) || defaults.has(childKey))
        throw new Error('Default children must be unique and compatible');
      defaults.add(childKey);
    }
    if (template.kind === 'team' && template.purpose !== 'operational')
      throw new Error('Training templates do not create combat teams');
  }
  return Object.freeze(catalog.map(freezeTemplate));
}
export const FORMATION_CATALOG = parseFormationCatalog(source);

/** IDs are supplied explicitly. Creating a tree neither assigns people nor issues equipment. */
export function instantiateFormationTemplate(input: {
  campaignId: string;
  countryId: string;
  templateId: string;
  revision: number;
  name: string;
  nextId: () => string;
  catalog?: readonly FormationTemplate[];
}): InstantiatedFormation {
  text(input.campaignId);
  text(input.countryId);
  text(input.name);
  const catalog = parseFormationCatalog(input.catalog ?? FORMATION_CATALOG);
  const indexed = new Map(catalog.map((t) => [key(t.id, t.revision), t]));
  const root = indexed.get(key(input.templateId, input.revision));
  if (!root || root.kind === 'team')
    throw new Error('Root template must exist and be player-commandable');
  const formations: TemplateFormation[] = [];
  const billets: FormationBillet[] = [];
  const ids = new Set<string>();
  const nextId = (): string => {
    if (ids.size >= 10000) throw new Error('Formation creation exceeds 10000 records');
    const id = input.nextId();
    text(id);
    if (ids.has(id)) throw new Error('Duplicate generated ID');
    ids.add(id);
    return id;
  };
  const create = (template: FormationTemplate, parentId: string | null, name: string): void => {
    const id = nextId();
    formations.push(
      Object.freeze({
        id,
        campaignId: input.campaignId,
        countryId: input.countryId,
        name,
        kind: template.kind,
        militaryType: template.militaryType,
        purpose: template.purpose,
        parentId,
        leaderId: null,
        locationCellId: null,
        template,
        targets: Object.freeze({
          personnel: template.billets.reduce((n, b) => n + b.count, 0),
          children: template.children.reduce((n, c) => n + c.count, 0)
        })
      })
    );
    for (const { count: quantity, ...specification } of template.billets) {
      for (let i = 0; i < quantity; i++)
        billets.push(
          Object.freeze({
            id: nextId(),
            formationId: id,
            campaignId: input.campaignId,
            specification: Object.freeze(specification)
          })
        );
    }
    for (const child of template.children) {
      const childTemplate = indexed.get(key(child.templateId, child.revision))!;
      for (let i = 0; i < child.count; i++)
        create(childTemplate, id, `${i + 1} ${childTemplate.name}`);
    }
  };
  create(root, null, input.name);
  validateFormationHierarchy({
    campaignId: input.campaignId,
    countryId: input.countryId,
    formations
  });
  return Object.freeze({ formations: Object.freeze(formations), billets: Object.freeze(billets) });
}
