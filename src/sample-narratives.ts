// Invented stories, one per case type, for the mockup's sample projects and
// for Lie Language (whose real ones are in the database). No
// person, place or event in them is real.
import type { NarrativeDetail, NarrativeEvent, NarrativeInput, NarrativeVersion } from '../../src/meal/api.ts';

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 240"><rect width="360" height="240" fill="#fff4d6"/><rect y="170" width="360" height="70" fill="#f0a500"/><rect x="105" y="35" width="150" height="80" rx="6" fill="#1f2630"/><path d="M125 60h80M125 78h110M125 96h60" stroke="#fff" stroke-width="5" stroke-linecap="round"/><g fill="#2b7a78"><circle cx="80" cy="150" r="17"/><path d="M52 205a28 32 0 0 1 56 0z"/><circle cx="280" cy="150" r="17"/><path d="M252 205a28 32 0 0 1 56 0z"/></g><g fill="#c8553d"><circle cx="147" cy="155" r="17"/><path d="M119 210a28 32 0 0 1 56 0z"/><circle cx="213" cy="155" r="17"/><path d="M185 210a28 32 0 0 1 56 0z"/></g><text x="180" y="230" text-anchor="middle" font-family="sans-serif" font-size="14" font-weight="700" fill="#1f2630">Örnek görsel</text></svg>`;
export const SAMPLE_IMAGE_ID = 1;
export const SAMPLE_IMAGE = `data:image/svg+xml,${encodeURIComponent(svg)}`;

const AUTHOR = 'Örnek Koordinatör';
type Text = Omit<NarrativeInput, 'submit'>;

const version = (n: number, c: Text, at: string, by: string): NarrativeVersion => ({
  version: n,
  title: c.title.trim(),
  date: c.date,
  period: c.date.slice(0, 7),
  section: c.section,
  label: c.label.trim() || null,
  body: c.body.trim(),
  imageId: c.imageId,
  consent: c.imageId !== null && c.consent,
  donorUsable: c.imageId !== null && c.donorUsable,
  createdAt: at,
  createdBy: by,
  updatedAt: at,
  updatedBy: by,
  submittedAt: null,
});
const event = (at: string, action: NarrativeEvent['action'], v: number, actor: string): NarrativeEvent => ({ at, action, version: v, comment: null, selfApproved: false, actor });

// The list entry always follows the latest version.
function summarise(d: NarrativeDetail): NarrativeDetail {
  const v = d.versions[d.versions.length - 1];
  Object.assign(d.narrative, { version: v.version, title: v.title, date: v.date, period: v.period, section: v.section, label: v.label, hasImage: v.imageId !== null, updatedAt: v.updatedAt });
  return d;
}

export function newNarrative(id: number, project: string, c: Text, author: { id: number; name: string }, at: string): NarrativeDetail {
  const narrative = { id, project, status: 'draft', approvedVersion: null, author, createdAt: at, submittedAt: null, everSubmitted: false, lastComment: null } as unknown as NarrativeDetail['narrative'];
  return summarise({ narrative, versions: [version(1, c, at, author.name)], events: [event(at, 'created', 1, author.name)] });
}

// As on the server while approval is off: an edit replaces the latest version.
export function editNarrative(d: NarrativeDetail, c: Text, by: string, at: string): NarrativeDetail {
  const last = d.versions[d.versions.length - 1];
  d.versions[d.versions.length - 1] = { ...version(last.version, c, at, by), createdAt: last.createdAt, createdBy: last.createdBy };
  d.events.push(event(at, 'edited', last.version, by));
  return summarise(d);
}

const text = (title: string, date: string, section: Text['section'], label: string, body: string, image = false): Text => ({ title, date, section, label, body, imageId: image ? SAMPLE_IMAGE_ID : null, consent: image, donorUsable: image });

const STORIES: Text[] = [
  text(
    'Örnek: İlk iş görüşmesine giden yol',
    '2026-11-18',
    'success_story',
    'Yaşam becerileri · Kilis',
    `24 yaşındaki bir katılımcı, programa başladığında kalabalık önünde konuşmaktan çekiniyordu. Yaşam becerileri oturumlarına sekiz hafta boyunca düzenli katıldı; özgeçmiş hazırlama ve görüşme provası çalışmalarında öne çıktı.

Program sonunda ilk iş görüşmesine gitti ve yarı zamanlı bir işe kabul edildi. “Artık ne söyleyeceğimi biliyorum” diyor. Şimdi yeni başlayan gruplara gönüllü olarak destek veriyor.

(Bu hikâye mockup için yazılmıştır, gerçek bir kişiyi anlatmaz.)`,
    true,
  ),
  text(
    'Örnek: Farkındalık oturumlarına ilgi arttı',
    '2026-10-22',
    'highlights',
    'Farkındalık oturumu · Mardin',
    `Ekim ayında farkındalık oturumlarına ilgi belirgin biçimde arttı. Oturum saatlerinin öğleden sonraya alınması ve duyuruların mahalle temsilcileriyle birlikte yapılması katılımı kolaylaştırdı.

Katılımcılar en çok soru-cevap bölümünü yararlı bulduklarını söyledi. Kasım ayında aynı düzenle iki ek oturum planlanıyor.

(Mockup için yazılmış örnek metindir.)`,
  ),
  text(
    'Örnek: Ulaşım güçlüğü katılımı düşürdü',
    '2026-09-15',
    'challenges',
    'Psikososyal destek · Mardin',
    `Merkeze uzak mahallelerde oturan katılımcılar, ulaşım maliyeti nedeniyle oturumlara düzenli gelemedi. Özellikle küçük çocuğu olan kadınlar ikinci haftadan sonra ara verdi.

Ekip, oturumların bir bölümünü mahalledeki toplum merkezine taşımayı ve oturum sırasında çocuklar için bir oyun köşesi açmayı önerdi.

(Mockup için yazılmış örnek metindir.)`,
  ),
  text(
    'Örnek: Küçük gruplar daha verimli',
    '2026-08-27',
    'lessons_learned',
    'Eğitim · Kilis',
    `Yirmi beş kişilik gruplarda söz alan katılımcı sayısı sınırlı kaldı. Aynı içerik on iki kişilik gruplarla uygulandığında hem devam hem de memnuniyet yükseldi.

Yeni dönemde grup üst sınırının on beş kişi olması ve her gruba bir kolaylaştırıcı yardımcısı verilmesi öneriliyor.

(Mockup için yazılmış örnek metindir.)`,
  ),
];

const NOTE = '(Örnek metindir; gerçek bir kişiyi, kursu ya da sonucu anlatmaz.)';
const LANGUAGE_STORIES: Text[] = [
  text('Örnek: Eczanede ilk Türkçe konuşma', '2026-06-12', 'success_story', 'Türkçe Dil Kursu', `Bir katılımcı kursa başladığında eczaneye her gidişinde yanında çeviri yapacak birini götürüyordu. Derslerdeki günlük konuşma çalışmaları ona cesaret verdi.

Kursun sonuna doğru ilk kez tek başına gitti ve ilacın nasıl kullanılacağını kendisi sordu. “Kimseyi beklemeden konuşabildim” diyor. Şimdi konuşma kulübüne devam etmek istiyor.

${NOTE}`, true),
  text('Örnek: Konuşma kulübünde ortak masa', '2026-05-20', 'highlights', 'Türkçe Konuşma Kulübü', `Katılımcılar konuşma konularını kendileri seçmeye başladı. Yemek tarifleri ve mahalle hayatı en çok ilgi gören konular oldu.

Eğitmenler, daha önce az konuşan katılımcıların küçük masalarda daha rahat söz aldığını belirtti.

${NOTE}`),
  text('Örnek: Ders saatleri iş saatleriyle çakışıyor', '2026-04-15', 'challenges', 'İngilizce Dil Kursu', `Çalışan katılımcılar hafta içi gündüz derslerine düzenli gelmekte zorlanıyor. Bazıları vardiya değişince derslere ara vermek zorunda kalıyor.

Ekip, bir grubu akşam saatine almayı ve kaçırılan dersler için kısa tekrar oturumları açmayı önerdi.

${NOTE}`),
  text('Örnek: Okuryazarlıkta görselle başlamak', '2026-03-18', 'lessons_learned', 'Okuryazarlık (Alpha)', `İlk derslerde harflerden önce günlük hayattan tabela ve etiketlerle çalışmak, katılımcıların derse daha kolay ısınmasını sağladı.

Yeni gruplarda ilk haftanın görsel materyallerle başlaması ve bu materyallerin eğitmenler arasında paylaşılması öneriliyor.

${NOTE}`),
];

export function languageNarratives(): NarrativeDetail[] {
  return LANGUAGE_STORIES.map((s, i) => newNarrative(i + 1, 'lie-language', s, { id: 2, name: AUTHOR }, `${s.date}T08:30:00.000Z`));
}

export function sampleNarratives(project: string, newId: () => number): NarrativeDetail[] {
  const author = { id: 2, name: AUTHOR };
  const list = STORIES.map((s) => newNarrative(newId(), project, s, author, `${s.date}T08:30:00.000Z`));
  // The first has an earlier version, so the comparison can be shown too.
  const story = list[0];
  const first = story.versions[0];
  const at = '2026-11-20T13:10:00.000Z';
  story.versions = [
    { ...first, body: first.body.replace(' ve yarı zamanlı bir işe kabul edildi', '').replace(' Şimdi yeni başlayan gruplara gönüllü olarak destek veriyor.', '') },
    { ...first, version: 2, createdAt: at, updatedAt: at, updatedBy: 'Örnek Admin', createdBy: 'Örnek Admin' },
  ];
  story.events.push(event(at, 'edited', 2, 'Örnek Admin'));
  summarise(story);
  return list;
}
