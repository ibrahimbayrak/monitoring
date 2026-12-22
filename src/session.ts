// The mockup's state: made-up accounts, projects and uploads, kept in this
// browser tab only. Closing the tab forgets everything.
import type { AutoDataset, FieldPick, FormRole, SyncNote } from '../../src/data/autoTypes.ts';
import { STATIC_PROJECTS } from '../../src/data/projects.ts';
import type { StoredTable, UploadInfo } from '../../src/excel/api.ts';
import type { UploadRow } from '../../src/excel/types.ts';
import { languageNarratives } from './sample-narratives.ts';
import type { NarrativeDetail } from '../../src/meal/api.ts';
import type { KoboAccount } from '../../src/integrations/api.ts';
import type { MasterItem, ProfileInput, ProjectProfile } from '../../src/projects/store.ts';

export interface MockForm {
  role: FormRole;
  accountId: number;
  uid: string;
  addedAt: string;
  fields: FieldPick[];
  dateField: string | null;
  linkField: string | null;
}

export interface MockProject {
  forms: MockForm[];
  dataset: AutoDataset | null;
  warnings: SyncNote[];
  tables: StoredTable[];
  narratives: NarrativeDetail[];
  uploads: (UploadInfo & { data: { table: number; rows: UploadRow[] }[] })[];
}

export interface MockState {
  nextId: number;
  projects: ProjectProfile[];
  master: MasterItem[];
  tags: Record<string, string[]>;
  accounts: KoboAccount[];
  data: Record<string, MockProject>;
  // Photos added to stories, as data URLs.
  images: Record<number, string>;
}

const ON = 'retina-mockup';
const STATE = 'retina-mockup-state-3';
const SOURCE = 'retina-mockup-source';

const item = (id: number, kind: MasterItem['kind'], name: string, code: string | null = null, parentId: number | null = null): MasterItem => ({ id, kind, name, code, parentId, active: true });

const emptyProject = (): MockProject => ({ forms: [], dataset: null, warnings: [], tables: [], uploads: [], narratives: [] });

function fresh(): MockState {
  return {
    nextId: 1000,
    projects: STATIC_PROJECTS.map((p) => ({ ...p, id: Math.abs(p.id), updatedAt: '2026-01-01T00:00:00.000Z' })),
    // Countries, regions, entity and sectors keep the ids of STATIC_PROJECTS.
    master: [
      item(1, 'country', 'Türkiye', 'TR'),
      item(2, 'country', 'Suriye', 'SY'),
      item(3, 'country', 'Lübnan', 'LB'),
      item(4, 'country', 'Moritanya', 'MR'),
      ...['Kilis', 'Mardin', 'Samsun', 'Şanlıurfa'].map((n, i) => item(10 + i, 'region', n, null, 1)),
      item(14, 'region', 'Halep', null, 2),
      item(1, 'entity', 'EMEA'),
      item(21, 'entity', 'INTERNATIONAL'),
      item(22, 'entity', 'AMERICAS'),
      item(1, 'sector', 'Dil eğitimi'),
      item(2, 'sector', 'Koruma & PSS'),
      item(31, 'donor', 'Örnek Donör'),
      item(41, 'partner', 'Örnek Ortak Kuruluş'),
    ],
    tags: {},
    accounts: [],
    data: { 'lie-language': { ...emptyProject(), narratives: languageNarratives() } },
    images: {},
  };
}

export const mockOn = () => sessionStorage.getItem(ON) === '1';

let state: MockState | null = null;
export function getState(): MockState {
  if (state) return state;
  try {
    state = JSON.parse(sessionStorage.getItem(STATE) ?? 'null') as MockState | null;
  } catch {
    // Unreadable: start again.
  }
  return (state ??= fresh());
}
export function saveState() {
  try {
    sessionStorage.setItem(STATE, JSON.stringify(state));
  } catch {
    // Too large for the tab's storage: kept in memory until a reload.
  }
}
export const projectData = (slug: string): MockProject => (getState().data[slug] ??= emptyProject());

const go = (hash: string) => {
  location.hash = hash;
  location.reload();
};
export function startMockup(source: 'excel' | 'api') {
  sessionStorage.setItem(ON, '1');
  sessionStorage.setItem(SOURCE, source);
  go('#/admin/yeni-proje');
}
export function stopMockup() {
  state = null;
  for (const k of [ON, STATE, SOURCE]) sessionStorage.removeItem(k);
  go('#/genel-bakis');
}

// New Project opens filled in, so nobody has to type to see the process.
export function sampleProfile(empty: ProfileInput): ProfileInput {
  if (!mockOn()) return empty;
  const n = getState().projects.filter((p) => p.id >= 1000).length + 1;
  return {
    ...empty,
    name: `Örnek Proje ${n}`,
    code: `Ornek_Proje_${n}`,
    status: 'active',
    startDate: '2026-01-01',
    endDate: '2026-12-31',
    entityId: 1,
    implementation: 'direct',
    sectorId: 2,
    donorIds: [31],
    countryIds: [1],
    regionIds: [10, 11],
    targetGroups: 'Gençler, kadınlar',
    budget: 250000,
    currency: 'EUR',
    dataSource: (sessionStorage.getItem(SOURCE) as 'excel' | 'api' | null) ?? 'excel',
  };
}
