# SK Fen Bilimleri — Web Sitesi

SK Fen Bilimleri (Küçükyalı, Maltepe) web sitesi: **https://skfenmaltepe.com**

Çok sayfalı, statik HTML/CSS/JS sitesi; derleme adımı yoktur. Form, içerik paneli ve kayıt paneli bir Cloudflare Worker servisine (`sk-whatsapp-asistan.skfenbilimleri.workers.dev`) bağlıdır; Worker'ın kodu bu depoda değildir.

## Çalıştırma

Klasörde basit bir sunucu başlatıp tarayıcıda açın (`icerik.json` `fetch` ile okunduğu için dosyayı doğrudan açmak yerine sunucu gerekir):

```bash
python3 -m http.server 8000
```

Ardından http://localhost:8000 adresine gidin.

## Sayfalar

| Dosya | İçerik |
|---|---|
| `index.html` | Ana sayfa (duyuru şeridi, hero, Farkımız ne?, örnek sistem görünümü, programlar, başarı hikayeleri, destek, Deneme Kulübü & VIP Kütüphane, Atomica, yorumlar, kampüs, SSS, iletişim formu). Sayfaya özel CSS ve JS dosyanın içindedir. |
| `egitim-programlari.html` | Tüm programlar; sınıf / ihtiyaç / tür filtreli katalog (`?sinif=` parametresiyle ön seçim yapılabilir). |
| `akademik-yasam-kulubu.html`, `atomica.html`, `ingilizce-dil-kulubu.html`, `akil-ve-zeka-oyunlari.html`, `ortaokul.html`, `lgs.html`, `lise.html`, `yks.html`, `ogrenci-koclugu.html`, `ozel-ders.html`, `deneme-kulubu.html`, `vip-kutuphane.html`, `atolye-kati.html` | Program / mekân detay sayfaları (ortak şablon). |
| `basvuru.html` | Ön görüşme formu (`?program=<slug>` ile program ön seçili gelir). |
| `tesekkurler.html` | Form sonrası teşekkür sayfası (`?no=` başvuru numarası). |
| `kvkk.html` | KVKK aydınlatma metni. |
| `panel.html` | Site içerik paneli (şifreli, arama motorlarına kapalı). |
| `kayit.html` | Kayıt / CRM paneli (kullanıcı adı + şifre, arama motorlarına kapalı). |

## Dosya yapısı

- `site.css` — alt sayfaların ortak stilleri.
- `site.js` — tüm sayfalarda ortak: WhatsApp bağlantıları, `icerik.json`'dan içerik doldurma, duyuru şeridi, katalog filtreleri, mobil menü, GA4 olayları.
- `basvuru.js` — ön görüşme formu: telefon doğrulama, Worker'a gönderim (`/basvuru`), teşekkür sayfasına yönlendirme.
- `icerik.json` — ana sayfanın düzenlenebilir içeriği (duyurular, iletişim, hero, fark kutuları, başarı videoları, destek kartları, yorumlar, SSS). Normalde `panel.html` üzerinden düzenlenir.
- `programlar.json` — program listesi (slug, ad, sınıf, düzen, form seçenekleri).
- `gorseller/` — sitedeki görseller (WebP). Kullanım yerleri `gorseller/BENIOKU.txt` içinde.
- `video/` — başarı hikayesi videoları (MP4) ve kapakları.
- `assets/brand/` — logo (SVG/PNG) ve paylaşım görseli `og.jpg`.
- `mail/otomatik-cevap.html` — başvuru sonrası veliye giden otomatik e-posta şablonu.
- `sitemap.xml`, `robots.txt`, `CNAME` — SEO ve alan adı ayarları.

## Ayarlar

- **WhatsApp numarası:** `icerik.json` → `iletisim.whatsapp` (panelden de değişir). Yedek değer ve hazır mesaj `site.js` başındaki `WHATSAPP_NUMARA` ve `WHATSAPP_MESAJ`.
- **Sabit hat, adres, harita:** `icerik.json` → `iletisim`.
- **Form seçenekleri:** program listesi `index.html` / `basvuru.html` içindeki `<select>`; programa özel seçenekler (Etüt 3/5, Atomica 6/9 kişi…) `basvuru.html` içindeki `window.SK_SECENEKLER`. Bir program eklenince `programlar.json` ile birlikte bunlar da güncellenmeli.
- **Servis adresi:** `basvuru.js`, `panel.html` ve `kayit.html` içindeki `SERVIS` sabiti.
- **Google Analytics 4:** `G-HCCFZBCJ3K` (her sayfanın `<head>` kısmında). Olaylar: `whatsapp_click`, `telefon_click`, `eposta_click`, `basvuru_cta`, `form_submit_success`.
- **Arama motorları:** Site `index, follow`. `panel.html`, `kayit.html` ve `tesekkurler.html` `robots.txt` ile kapalı. Yeni sayfa eklenince `sitemap.xml` güncellenmeli.

## Notlar

- Görsellerin bir kısmı temsilidir; gerçek SK fotoğraflarıyla aynı dosya adıyla değiştirilebilir (WebP, dosya başına 150 KB altı önerilir).
- Atomica görselleri ve logosu Atomica'ya aittir; kullanım onayı alınmış olmalıdır.
- Yorumlar bölümüne yalnızca izin alınmış gerçek yorumlar eklenmelidir.
