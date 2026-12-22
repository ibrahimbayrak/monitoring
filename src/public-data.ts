// The page is public, so real RetIDs are not in it: each person gets a
// running number instead. The same person keeps one number everywhere, so
// every count, match and duplicate stays as it is.
interface Row {
  RetID: string;
  Training_ID?: string;
}
interface Published {
  registrations: Row[];
  activities: { Training_ID: string }[];
  participations: Row[];
}

const COURSE_ID = /^[A-Za-zÇĞİÖŞÜçğıöşü]{2}[0-9]+$/;

export function publicDataset<T extends Published>(raw: T): T {
  const numbers = new Map<string, string>();
  const alias = (id: string) => {
    if (id === null || id === undefined || id === '') return id;
    if (!numbers.has(id)) numbers.set(id, `K-${String(numbers.size + 1).padStart(5, '0')}`);
    return numbers.get(id)!;
  };
  // A participant's RetID was once typed as a course ID (CLAUDE.md 3.5).
  // Malformed IDs are replaced too and stay malformed.
  const course = (id: string) => (typeof id === 'string' && id !== '' && !COURSE_ID.test(id) ? '?' : id);
  return {
    ...raw,
    registrations: raw.registrations.map((r) => ({ ...r, RetID: alias(r.RetID) })),
    activities: raw.activities.map((a) => ({ ...a, Training_ID: course(a.Training_ID) })),
    participations: raw.participations.map((p) => ({ ...p, RetID: alias(p.RetID), Training_ID: course(p.Training_ID!) })),
  };
}
