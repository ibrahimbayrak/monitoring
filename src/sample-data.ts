// Invented records for the mockup: an Excel file and three Kobo forms.
// Nothing here comes from a real project.

// Fixed pseudo-random numbers: the same sample on every visit.
function random(start: number) {
  let s = start;
  const next = (n: number) => {
    s = (s * 48271) % 2147483647;
    return s % n;
  };
  // Earlier items come up more often, so the charts are not flat.
  const pick = <T,>(items: T[]) => items[Math.min(next(items.length), next(items.length + 1))];
  return { next, pick };
}
const day = (n: number) => new Date(Date.UTC(2026, 0, 5 + n));
const iso = (n: number) => day(n).toISOString().slice(0, 10);

// ---------------------------------------------------------------- Excel
export async function sampleWorkbook(): Promise<File> {
  const mod = await import('exceljs');
  const ExcelJS = (mod as unknown as { default?: typeof mod }).default ?? mod;
  const wb = new ExcelJS.Workbook();
  const { next, pick } = random(11);
  const a = wb.addWorksheet('Faaliyetler');
  a.addRow(['Tarih', 'İl', 'Faaliyet türü', 'Cinsiyet', 'Yaş grubu', 'Uyruk', 'Oturum sayısı', 'Dağıtılan kit', 'Ad Soyad']);
  for (let i = 0; i < 240; i++)
    a.addRow([
      day(Math.floor(i * 1.4)),
      pick(['Kilis', 'Mardin', 'Şanlıurfa', 'Samsun']),
      pick(['Farkındalık oturumu', 'Yaşam becerileri', 'Psikososyal destek', 'Hukuki bilgilendirme']),
      pick(['Kadın', 'Erkek']),
      pick(['18-25', '12-17', '26-55', '56+']),
      pick(['Suriyeli', 'Türk', 'Diğer']),
      1 + next(6),
      next(4),
      `Örnek Kişi ${i + 1}`,
    ]);
  const b = wb.addWorksheet('Eğitimler');
  b.addRow(['Başlangıç tarihi', 'Eğitim konusu', 'Eğitim yeri', 'Durum', 'Süre (saat)', 'Katılan']);
  for (let i = 0; i < 40; i++)
    b.addRow([day(i * 8), pick(['Türkçe', 'Bilgisayar', 'Girişimcilik']), pick(['Toplum merkezi', 'Okul', 'Belediye salonu']), pick(['Tamamlandı', 'Devam ediyor', 'İptal']), 8 + next(30), 10 + next(20)]);
  for (const ws of [a, b]) {
    ws.getColumn(1).numFmt = 'dd.mm.yyyy';
    ws.columns.forEach((c) => (c.width = 20));
  }
  return new File([await wb.xlsx.writeBuffer()], 'ornek-proje-verisi.xlsx');
}

// ----------------------------------------------------------------- Kobo
type Choice = [code: string, label: string];
const GENDER: Choice[] = [['female', 'Kadın'], ['male', 'Erkek']];
const NATION: Choice[] = [['syrian', 'Suriyeli'], ['turkish', 'Türk'], ['other', 'Diğer']];
const CITY: Choice[] = [['kilis', 'Kilis'], ['mardin', 'Mardin'], ['sanliurfa', 'Şanlıurfa']];
const LANGS: Choice[] = [['ar', 'Arapça'], ['tr', 'Türkçe'], ['ku', 'Kürtçe']];
const THEME: Choice[] = [['awareness', 'Farkındalık oturumu'], ['skills', 'Yaşam becerileri'], ['pss', 'Psikososyal destek']];
const VIEW: Choice[] = [['good', 'Memnun'], ['ok', 'Kararsız'], ['bad', 'Memnun değil']];

export interface SampleForm {
  uid: string;
  name: string;
  content: { survey: never[]; choices: never[] };
  rows: Record<string, unknown>[];
}

const form = (uid: string, name: string, questions: [type: string, path: string, label: string, choices?: Choice[]][], rows: Record<string, unknown>[]): SampleForm => ({
  uid,
  name,
  content: {
    survey: questions.map(([type, path, label, c]) => ({ type, name: path, label: [label], ...(c ? { select_from_list_name: path } : {}) })) as never[],
    choices: questions.flatMap(([, path, , c]) => (c ?? []).map(([code, label]) => ({ list_name: path, name: code, label: [label] }))) as never[],
  },
  rows,
});

export const SAMPLE_FORMS: SampleForm[] = (() => {
  const { next, pick } = random(7);
  const code = (c: Choice[]) => pick(c)[0];
  const at = (n: number) => `${iso(n)}T09:00:00`;
  const people = Array.from({ length: 160 }, (_, i) => ({
    _id: 1000 + i,
    _submission_time: at(i * 2),
    RET_ID: `ORNEK-${i + 1}`,
    Registration_Date: iso(i * 2),
    Gender: code(GENDER),
    Age: 12 + next(48),
    Nationality: code(NATION),
    City: code(CITY),
    Languages: i % 3 ? code(LANGS) : 'ar tr',
  }));
  const sessions = Array.from({ length: 30 }, (_, i) => ({ _id: 2000 + i, _submission_time: at(8 + i * 11), Activity_ID: `ORNEK-A${i + 1}`, Activity_Date: iso(8 + i * 11), Theme: code(THEME), Activity_City: code(CITY), Hours: 1 + next(6) }));
  const joined = Array.from({ length: 420 }, (_, i) => {
    const s = sessions[next(sessions.length)];
    return { _id: 3000 + i, _submission_time: s._submission_time, RET_ID: people[next(people.length)].RET_ID, Activity_ID: s.Activity_ID, Participation_Date: s.Activity_Date, Satisfaction: code(VIEW) };
  });
  return [
    form(
      'ornekKayit',
      'Örnek Kayıt Formu',
      [
        ['text', 'RET_ID', 'RET ID'],
        ['text', 'Full_Name', 'Ad soyad'],
        ['text', 'Phone', 'Telefon'],
        ['date', 'Registration_Date', 'Kayıt tarihi'],
        ['select_one', 'Gender', 'Cinsiyet', GENDER],
        ['integer', 'Age', 'Yaş'],
        ['select_one', 'Nationality', 'Uyruk', NATION],
        ['select_one', 'City', 'İl', CITY],
        ['select_multiple', 'Languages', 'Konuşulan diller', LANGS],
      ],
      people,
    ),
    form(
      'ornekAktivite',
      'Örnek Aktivite Formu',
      [
        ['text', 'Activity_ID', 'Aktivite ID'],
        ['date', 'Activity_Date', 'Aktivite tarihi'],
        ['select_one', 'Theme', 'Faaliyet türü', THEME],
        ['select_one', 'Activity_City', 'Aktivite ili', CITY],
        ['integer', 'Hours', 'Süre (saat)'],
      ],
      sessions,
    ),
    form(
      'ornekKatilim',
      'Örnek Katılım Formu',
      [
        ['text', 'RET_ID', 'RET ID'],
        ['text', 'Activity_ID', 'Aktivite ID'],
        ['date', 'Participation_Date', 'Katılım tarihi'],
        ['select_one', 'Satisfaction', 'Memnuniyet', VIEW],
      ],
      joined,
    ),
  ];
})();
