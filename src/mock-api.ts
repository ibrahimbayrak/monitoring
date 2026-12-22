// Answers the app's api/ calls while the mockup is on, from session.ts.
// Covers creating a project, connecting Excel or Kobo and its stories; everything
// else reports itself as unavailable. No request leaves the page.
import { buildDataset, resolveLinks, type FormSetup } from '../../server/api/autoSync.ts';
import type { User } from '../../src/auth/api.ts';
import { FORM_ROLES, PICKABLE_TYPES, type FormRole } from '../../src/data/autoTypes.ts';
import { questionList } from '../../src/data/schema.ts';
import type { TableSetup, UploadTable } from '../../src/excel/types.ts';
import type { KoboAccount } from '../../src/integrations/api.ts';
import { slugify } from '../../src/projects/rules.ts';
import type { NarrativeDetail, NarrativeInput } from '../../src/meal/api.ts';
import type { MasterItem, ProfileInput, ProjectProfile } from '../../src/projects/store.ts';
import { SAMPLE_FORMS } from './sample-data.ts';
import { editNarrative, newNarrative, SAMPLE_IMAGE, SAMPLE_IMAGE_ID, languageNarratives, sampleNarratives } from './sample-narratives.ts';
import { getState, mockOn, projectData, saveState, stopMockup, type MockForm } from './session.ts';

class Problem extends Error {
  status: number;
  constructor(status: number, code: string) {
    super(code);
    this.status = status;
  }
}
const SERVER = 'https://eu.kobotoolbox.org';
const now = () => new Date().toISOString();
const today = () => now().slice(0, 10);
const newId = () => getState().nextId++;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const user = (id: number, email: string, name: string, role: User['role']): User => ({ id, email, name, role, active: true, projects: [], allProjects: true, createdAt: '2026-01-01T00:00:00.000Z', lastLoginAt: null });
const ADMIN = user(1, 'admin@example.org', 'Örnek Admin', 'admin');
const USERS = [ADMIN, user(2, 'koordinator@example.org', 'Örnek Koordinatör', 'manager')];

// ------------------------------------------------------------- projects
function find(slug: string): ProjectProfile {
  const p = getState().projects.find((x) => x.slug === slug);
  if (!p) throw new Problem(404, 'not_found');
  const d = projectData(slug);
  const lastNarrativeAt = d.narratives.map((n) => n.narrative.updatedAt).sort().at(-1) ?? null;
  return Object.assign(p, { forms: d.forms.length, uploads: d.uploads.length, lastNarrativeAt });
}

function fill(p: ProjectProfile, i: ProfileInput): ProjectProfile {
  const items = getState().master;
  const one = (kind: MasterItem['kind'], id: number | null) => {
    const m = items.find((x) => x.kind === kind && x.id === id);
    return m ? { id: m.id, name: m.name } : null;
  };
  const many = (kind: MasterItem['kind'], ids: number[]) => items.filter((x) => x.kind === kind && ids.includes(x.id));
  const person = (id: number | null) => {
    const u = USERS.find((x) => x.id === id);
    return u ? { id: u.id, name: u.name ?? u.email } : null;
  };
  return Object.assign(p, {
    name: i.name.trim(),
    code: i.code.trim() || null,
    status: i.status || null,
    startDate: i.startDate || null,
    endDate: i.endDate || null,
    entity: one('entity', i.entityId),
    implementation: i.implementation || null,
    partner: one('partner', i.partnerId),
    sector: one('sector', i.sectorId),
    donors: many('donor', i.donorIds).map((m) => ({ id: m.id, name: m.name })),
    countries: many('country', i.countryIds).map((m) => ({ id: m.id, name: m.name, code: m.code })),
    regions: many('region', i.regionIds).map((m) => ({ id: m.id, name: m.name, countryId: m.parentId! })),
    targetGroups: i.targetGroups.trim() || null,
    budget: i.budget,
    currency: i.currency || null,
    pm: person(i.pmId),
    meal: person(i.mealId),
    dataSource: i.dataSource || p.dataSource,
    updatedAt: now(),
  } satisfies Partial<ProjectProfile>);
}

function create(input: ProfileInput & { claudeKey?: string }) {
  const s = getState();
  if (input.claudeKey) throw new Problem(502, 'claude_unreachable');
  const code = input.code.trim().toLowerCase();
  if (code && s.projects.some((p) => p.code?.toLowerCase() === code)) throw new Problem(409, 'code_taken');
  const base = slugify(input.code || input.name);
  let slug = base;
  for (let n = 2; s.projects.some((p) => p.slug === slug); n++) slug = `${base}-${n}`;
  const p = { id: newId(), slug, lastNarrativeAt: null, forms: 0, uploads: 0, dataSource: null, assistant: false } as unknown as ProjectProfile;
  s.projects.push(fill(p, input));
  projectData(slug).narratives = sampleNarratives(slug, newId);
  return find(slug);
}

// ----------------------------------------------------------------- Kobo
const formOf = (uid: string) => {
  const f = SAMPLE_FORMS.find((x) => x.uid === uid);
  if (!f) throw new Problem(502, 'kobo_not_found');
  return f;
};
const formList = () => ({ forms: SAMPLE_FORMS.map((f) => ({ uid: f.uid, name: f.name, submissions: f.rows.length, deployed: true })), ms: 640 });
const account = (id: number) => {
  const a = getState().accounts.find((x) => x.id === id);
  if (!a) throw new Problem(404, 'not_found');
  a.linkedForms = Object.values(getState().data).reduce((n, d) => n + d.forms.filter((f) => f.accountId === id).length, 0);
  return a;
};
const tested = (role: FormRole, uid: string) => {
  const f = formOf(uid);
  return { role, ok: true, uid, name: f.name, submissions: f.rows.length, fields: questionList(f.content).map((q) => ({ path: q.path, type: q.type })), ms: 420 };
};
const projectForms = (slug: string) =>
  projectData(slug).forms.map((f) => {
    const s = formOf(f.uid);
    return {
      role: f.role,
      account: { id: f.accountId, name: account(f.accountId).name },
      assetUid: f.uid,
      formName: s.name,
      addedAt: f.addedAt,
      lastTestAt: f.addedAt,
      lastTestOk: true,
      lastTestError: null,
      submissions: s.rows.length,
      fieldCount: questionList(s.content).length,
      dashboardFields: f.fields.length,
    };
  });
const overview = () => {
  const s = getState();
  return {
    accounts: s.accounts.map((a) => account(a.id)),
    links: s.projects.flatMap((p) => projectForms(p.slug).map(({ account: a, ...f }) => ({ ...f, project: { slug: p.slug, name: p.name }, accountId: a.id }))),
    allowedServers: [SERVER],
    keyReady: true,
  };
};

const questionsFor = (forms: MockForm[]) => Object.fromEntries(forms.map((f) => [f.role, questionList(formOf(f.uid).content)])) as Partial<Record<FormRole, ReturnType<typeof questionList>>>;
const setupsFor = (forms: MockForm[]) =>
  Object.fromEntries(forms.map((f) => [f.role, { role: f.role, name: formOf(f.uid).name, fields: f.fields, dateField: f.dateField, linkField: f.linkField }])) as Partial<Record<FormRole, FormSetup>>;
const pickable = new Set<string>(PICKABLE_TYPES);

function readFields(slug: string, role: FormRole) {
  const { forms } = projectData(slug);
  const form = forms.find((f) => f.role === role);
  if (!form) throw new Problem(404, 'not_found');
  const questions = questionsFor(forms);
  const links = resolveLinks(questions, setupsFor(forms));
  const qs = questions[role]!;
  const options = role === 'registration' ? links.personOptions : role === 'activity' ? links.activityOptions : [];
  return {
    formName: formOf(form.uid).name,
    questions: qs.filter((q) => pickable.has(q.type)).map((q) => ({ path: q.path, type: q.type, label: q.label, choices: q.choices.length })),
    hiddenCount: qs.filter((q) => !pickable.has(q.type)).length,
    dateOptions: qs.filter((q) => q.type === 'date').map((q) => ({ path: q.path, label: q.label })),
    linkOptions: options.map((path) => ({ path, label: qs.find((q) => q.path === path)?.label ?? path })),
    link: role === 'registration' ? links.person : role === 'activity' ? links.activity : null,
    fields: form.fields.map((f) => f.path),
    dateField: form.dateField,
    linkField: form.linkField,
  };
}

function syncStatus(slug: string) {
  const d = projectData(slug).dataset;
  return { status: { asOf: d?.asOf ?? null, syncedAt: d?.syncedAt ?? null, warnings: d?.warnings ?? [], lastTryAt: d?.syncedAt ?? null, lastTryOk: d ? true : null, problems: null } };
}

function sync(slug: string) {
  const d = projectData(slug);
  const questions = questionsFor(d.forms);
  const setups = setupsFor(d.forms);
  const { person, activity } = resolveLinks(questions, setups);
  const built = buildDataset({
    setups,
    questions,
    raw: Object.fromEntries(d.forms.map((f) => [f.role, formOf(f.uid).rows])),
    links: { person, activity },
    hashPerson: (v) => v,
    hashActivity: (v) => v,
  });
  d.dataset = { ...built, links: { person, activity }, asOf: today(), syncedAt: now() };
  return syncStatus(slug);
}

// ---------------------------------------------------------------- Excel
function saveTables(slug: string, setups: TableSetup[]) {
  const d = projectData(slug);
  for (const s of setups) {
    const old = d.tables.find((t) => t.signature === s.signature);
    if (old) Object.assign(old, s, { id: old.id });
    else d.tables.push({ ...s, id: newId() });
  }
  return { tables: d.tables };
}

function upload(slug: string, fileName: string, tables: UploadTable[]) {
  const d = projectData(slug);
  const data = tables.map((t) => ({ table: d.tables.find((x) => x.signature === t.signature)!.id, rows: t.rows, notes: t.notes }));
  const replaced = d.uploads.some((u) => u.fileName === fileName);
  const info = { id: newId(), fileName, uploadedAt: now(), rowCount: data.reduce((n, t) => n + t.rows.length, 0), by: ADMIN.name, tables: data.map((t) => ({ table: t.table, rows: t.rows.length, notes: t.notes })) };
  d.uploads = [...d.uploads.filter((u) => u.fileName !== fileName), { ...info, data: data.map(({ table, rows }) => ({ table, rows })) }];
  return { upload: { ...info, replaced } };
}

// As loadExcelDataset in server/api/excel.ts.
function excelData(slug: string) {
  const d = projectData(slug);
  const tables = d.tables
    .filter((t) => !t.ignored)
    .map((t) => {
      const keep = new Set([...t.picked, ...t.measure]);
      const parts = d.uploads.flatMap((u) => u.data.filter((x) => x.table === t.id));
      return {
        ...t,
        columns: t.columns.filter((c) => keep.has(c.key) || c.key === t.dateCol),
        files: parts.length,
        rows: parts.flatMap((p) => p.rows.map((r) => ({ d: r.d, v: Object.fromEntries(Object.entries(r.v).filter(([k]) => keep.has(k))) }))),
      };
    })
    .filter((t) => t.files > 0);
  return { dataset: tables.length ? { tables, asOf: today() } : null };
}

// -------------------------------------------------------------- stories
export const mockImage = (id: number) => (id === SAMPLE_IMAGE_ID ? SAMPLE_IMAGE : (getState().images[id] ?? ''));

const listOf = (all: NarrativeDetail[]) => ({ narratives: all.map((n) => n.narrative).sort((x, y) => y.date.localeCompare(x.date)) });

async function addImage(file: Blob) {
  // Kept small: the tab's storage holds about 5 MB in all.
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 640 / Math.max(img.width, img.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
  const url = canvas.toDataURL('image/jpeg', 0.75);
  const { width, height } = img;
  const id = newId();
  getState().images[id] = url;
  return { id, width, height };
}

function story(method: string, id: number, b: Body) {
  const d = Object.values(getState().data).find((x) => x.narratives.some((n) => n.narrative.id === id));
  if (!d) throw new Problem(404, 'not_found');
  const one = d.narratives.find((n) => n.narrative.id === id)!;
  if (method === 'DELETE') {
    d.narratives = d.narratives.filter((n) => n !== one);
    return { ok: true };
  }
  return method === 'PUT' ? editNarrative(one, b as NarrativeInput, ADMIN.name!, now()) : one;
}

// --------------------------------------------------------------- routes
type Body = Record<string, any>;
const tagState = () => ({ tags: [...new Set(Object.values(getState().tags).flat())].sort((a, b) => a.localeCompare(b, 'tr')), projects: getState().tags });

// undefined = this screen is not part of the mockup.
async function answer(method: string, path: string, b: Body): Promise<unknown> {
  const s = getState();
  const key = `${method} ${path}`;
  const [, slug, rest = ''] = /^projects\/([^/]+)\/?(.*)$/.exec(path) ?? [];
  switch (key) {
    case 'GET auth/me':
      return { user: ADMIN };
    case 'POST auth/logout':
      setTimeout(stopMockup);
      return { ok: true };
    case 'GET users':
      return { users: USERS };
    case 'GET projects':
      return { projects: s.projects.map((p) => find(p.slug)) };
    case 'POST projects':
      return { project: create(b as ProfileInput) };
    case 'GET master':
      return { items: s.master };
    case 'POST master': {
      const item: MasterItem = { id: newId(), kind: b.kind, name: b.name, code: b.code ?? null, parentId: b.parentId ?? null, active: true };
      s.master.push(item);
      return { item };
    }
    case 'GET tags':
      return tagState();
    case 'GET reports':
      return { reports: [] };
    case 'GET integrations':
      return overview();
    case 'POST integrations/test':
      await wait(700);
      return formList();
    case 'POST integrations': {
      await wait(700);
      if (s.accounts.some((a) => a.name === b.name)) throw new Problem(409, 'account_exists');
      const a: KoboAccount = { id: newId(), name: b.name, server: SERVER, tokenHint: `…${String(b.token).slice(-4)}`, formsSeen: SAMPLE_FORMS.length, linkedForms: 0, lastTestAt: now(), lastTestOk: true, lastTestError: null, createdAt: now() };
      s.accounts.push(a);
      return { account: a, ...formList() };
    }
  }
  const acc = /^integrations\/(\d+)(\/test|\/forms)?$/.exec(path);
  if (acc) {
    const a = account(Number(acc[1]));
    if (acc[2]) {
      await wait(500);
      return { account: a, ...formList() };
    }
    if (method === 'PATCH') return { account: Object.assign(a, { name: b.name ?? a.name }) };
    if (method === 'DELETE') {
      s.accounts = s.accounts.filter((x) => x !== a);
      return { ok: true };
    }
  }
  const oneStory = /^narratives\/(\d+)$/.exec(path);
  if (oneStory) return story(method, Number(oneStory[1]), b);
  if (!slug) return undefined;
  const p = find(decodeURIComponent(slug));
  const d = projectData(p.slug);
  const formRoute = /^forms\/(registration|activity|participation)(\/fields)?$/.exec(rest);
  if (formRoute) {
    const role = formRoute[1] as FormRole;
    if (formRoute[2] && method === 'GET') {
      await wait(400);
      return readFields(p.slug, role);
    }
    if (formRoute[2]) {
      const types = new Map(questionList(formOf(d.forms.find((f) => f.role === role)!.uid).content).map((q) => [q.path, q.type]));
      Object.assign(d.forms.find((f) => f.role === role)!, { fields: (b.fields as string[]).map((f) => ({ path: f, type: types.get(f)! })), dateField: b.dateField ?? null, linkField: b.linkField ?? null });
      return { ok: true };
    }
    d.forms = d.forms.filter((f) => f.role !== role);
    d.dataset = null;
    if (method === 'PUT') {
      await wait(600);
      const test = tested(role, b.assetUid);
      d.forms.push({ role, accountId: b.accountId, uid: b.assetUid, addedAt: now(), fields: [], dateField: null, linkField: null });
      d.forms.sort((x, y) => FORM_ROLES.indexOf(x.role) - FORM_ROLES.indexOf(y.role));
      return { forms: projectForms(p.slug), test };
    }
    return { forms: projectForms(p.slug) };
  }
  const upId = /^excel\/uploads\/(\d+)$/.exec(rest);
  if (upId && method === 'DELETE') {
    d.uploads = d.uploads.filter((u) => u.id !== Number(upId[1]));
    return { ok: true };
  }
  switch (`${method} ${rest}`) {
    case 'PUT ':
      return { project: fill(p, b as ProfileInput) };
    case 'DELETE ':
      if (b.confirm !== p.name) throw new Problem(400, 'confirm_mismatch');
      s.projects = s.projects.filter((x) => x !== p);
      delete s.data[p.slug];
      return { ok: true };
    case 'GET usage':
      return { usage: { narratives: d.narratives.length, forms: d.forms.length, datasets: d.dataset ? 1 : 0, reports: 0, uploads: d.uploads.length, members: 0 }, deletable: p.slug !== 'lie-language' };
    case 'PUT tags':
      s.tags[p.slug] = b.tags;
      return tagState();
    case 'GET narratives':
      return listOf(d.narratives);
    case 'POST narratives': {
      const n = newNarrative(newId(), p.slug, b as NarrativeInput, { id: ADMIN.id, name: ADMIN.name! }, now());
      d.narratives.push(n);
      return n;
    }
    case 'POST images':
      return addImage(b.file as Blob);
    case 'GET assistant':
      return { configured: false, hint: null, setAt: null, sources: 0 };
    case 'GET forms':
      return { forms: projectForms(p.slug) };
    case 'POST forms/test':
      await wait(600);
      return { results: d.forms.map((f) => tested(f.role, f.uid)), forms: projectForms(p.slug) };
    case 'POST sync':
      await wait(700);
      return sync(p.slug);
    case 'GET sync':
      return syncStatus(p.slug);
    case 'GET dataset':
      return { dataset: d.dataset };
    case 'GET excel':
      return { tables: d.tables, uploads: d.uploads.map(({ data: _, ...u }) => u) };
    case 'PUT excel/tables':
      return saveTables(p.slug, b.tables);
    case 'POST excel/uploads':
      return upload(p.slug, b.fileName, b.tables);
    case 'GET excel/data':
      return excelData(p.slug);
  }
  return undefined;
}

// Without the mockup the page is the plain site: no accounts, no API, only
// Lie Language's sample stories to read.
function plainSite(method: string, path: string): Response {
  const stories = languageNarratives();
  const id = Number(/^narratives\/(\d+)$/.exec(path)?.[1]);
  const out = method !== 'GET' ? undefined : path === 'projects/lie-language/narratives' ? listOf(stories) : stories.find((n) => n.narrative.id === id);
  if (!out) throw new TypeError('no server');
  return new Response(JSON.stringify(out), { headers: { 'content-type': 'application/json' } });
}

export async function mockFetch(path: string, init?: RequestInit): Promise<Response> {
  const method = init?.method ?? 'GET';
  if (!mockOn()) return plainSite(method, path);
  const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
  try {
    const out = await answer(method, path, typeof init?.body === 'string' ? (JSON.parse(init.body) as Body) : init?.body instanceof Blob ? { file: init.body } : {});
    if (out === undefined) throw new TypeError('not in the mockup');
    const res = reply(200, out);
    if (method !== 'GET' && path !== 'auth/logout') saveState();
    return res;
  } catch (e) {
    if (e instanceof Problem) return reply(e.status, { error: e.message });
    throw e;
  }
}
