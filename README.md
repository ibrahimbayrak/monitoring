# GitHub Pages sürümü

Bu klasör, uygulamanın sunucusuz ve veritabanısız tek dosyalık sürümüdür. Ana uygulamanın kodunu değiştirmez.

- `index.html`: yayınlanacak dosya. Üretilir ve repoya girmez, çünkü anonim kişi satırları içerir.
- `src/`: sayfanın girişi, "yeni proje" mockup'ı ve örnek veriler.
- `vite.config.ts`: hepsini tek HTML'e toplayan derleme ayarı.

Yeniden üretmek için bu klasör `monitoring/github-pages` olarak projenin içindeyken, proje kökünde (`.env` içinde Kobo token'ı gerekir):

    npm run build:static

Yayınlamak için yalnızca `index.html` dosyasını public bir repoya yükleyin.

## Mockup

Sayfanın üstündeki sarı şeritten açılır. Yeni proje, Excel sihirbazı, Kobo bağlantısı ve pano gerçek ekranlardır; yanıtları `src/mock-api.ts`, verileri `src/sample-data.ts`, örnek narrative'leri `src/sample-narratives.ts` üretir. Hiçbir istek dışarı gitmez; değişiklikler yalnızca o sekmede kalır.
