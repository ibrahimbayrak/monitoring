// The mockup's own few texts: Turkish, and English for the other languages.
import { getLang } from '../../src/i18n/index.ts';

const TEXTS = {
  title: ['Mockup', 'Mockup'],
  intro: ['Yeni proje ekleme sürecini örnek verilerle deneyin. Gerçek veri, dosya ya da token gerekmez.', 'Try adding a project with sample data. No real data, file or token is needed.'],
  note: ['Her şey örnektir ve yalnızca bu sekmede kalır.', 'Everything is a sample and stays in this tab only.'],
  excel: ['Excel ile dene', 'Try with Excel'],
  kobo: ['Kobo API ile dene', 'Try with Kobo API'],
  exit: ['Mockup’tan çık', 'Leave the mockup'],
  hide: ['Adımları gizle', 'Hide steps'],
  show: ['Adımları göster', 'Show steps'],
  hint: ['Mockup: “Veriler” adımında her tablo için “Önerilenleri seç”e basın ya da sütunları tek tek işaretleyin; “Grafikler” adımında her biri için görünüm seçin.', 'Mockup: in the data step, use the suggested columns for each table or tick them one by one; in the charts step, choose a look for each.'],
  storyNote: ['Bu, örnek bir narrative’dir. Kendiniz yazmayı denemek için üstteki şeritten mockup’ı başlatın.', 'This is a sample narrative. To try writing one, start the mockup from the strip above.'],
  sampleExcel: ['Örnek Excel ile dene', 'Try a sample Excel file'],
  excelSteps: [
    'Hazır doldurulmuş künyeyi inceleyin, “Projeyi oluştur”a basın.|Setup sekmesinde “Örnek Excel ile dene”ye basın.|“Veriler”: “Önerilenleri seç”e basın ya da sütunları işaretleyin. İsim sütunu kilitlidir.|“Grafikler”: her veri için çubuk, sütun, pasta, halka ya da çizgi seçin.|“Kaydet ve yükle” deyin, sonra Dashboard sekmesini açın.|Stories sekmesinde örnek narrative’leri okuyun, yenisini ekleyin.',
    'Review the pre-filled profile and create the project.|On the Setup tab, press “Try a sample Excel file”.|Data step: use the suggested columns or tick them yourself. The name column is locked.|Charts step: choose bar, column, pie, donut or line for each one.|Save and upload, then open the Dashboard tab.|On the Stories tab, read the sample narratives and add your own.',
  ],
  koboSteps: [
    'Hazır doldurulmuş künyeyi inceleyin, “Projeyi oluştur”a basın.|Setup sekmesinden Integrations’a geçin; örnek bağlantıyı test edip kaydedin.|“Form eşleştirme”de projeyi ve bir örnek formu seçip eşleştirin (ör. Registration → Örnek Kayıt Formu).|Projenin Setup sekmesinde “Pano alanlarını seç” ile soruları işaretleyin; her soru bir grafik olur.|Kaydedin, sonra Dashboard sekmesini açın.|Stories sekmesinde örnek narrative’leri okuyun, yenisini ekleyin.',
    'Review the pre-filled profile and create the project.|From the Setup tab go to Integrations; test and save the sample connection.|Under form matching, choose the project and a sample form (e.g. Registration → Örnek Kayıt Formu).|On the project’s Setup tab, tick the questions for the dashboard; each becomes a chart.|Save, then open the Dashboard tab.|On the Stories tab, read the sample narratives and add your own.',
  ],
} satisfies Record<string, [string, string]>;

export const say = (key: keyof typeof TEXTS) => TEXTS[key][getLang() === 'tr' ? 0 : 1];
