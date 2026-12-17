// Bursluluk ve Akademik Keşif Günleri — 2 adımlı başvuru formu, seans seçimi, bekleme listesi, "sınav bilgilerim"
(() => {
  const YEREL = ['localhost', '127.0.0.1'].includes(location.hostname);
  // Yerelde ?servis=test ile Cloudflare'deki test Worker'ı denenir
  const SERVIS = YEREL ? (new URLSearchParams(location.search).get('servis') === 'test' ? 'https://sk-whatsapp-asistan-test.skfenbilimleri.workers.dev' : 'http://localhost:8787') : 'https://sk-whatsapp-asistan.skfenbilimleri.workers.dev';
  const KVKK_SURUM = 'burs-aydinlatma-taslak-2026-12';   // aydınlatma metni onaylanınca güncellenecek
  const IZIN_SURUM = 'burs-ticari-izin-taslak-2026-12';
  const $ = s => document.querySelector(s);
  const esc = v => String(v == null ? '' : v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ga = (ad, p) => { try { if (typeof gtag === 'function') gtag('event', ad, p || {}); } catch {} }; // kişisel veri göndermeyin
  const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  const tarihYaz = (t, gunlu = true) => { const [y, a, g] = String(t || '').split('-').map(Number); if (!y) return ''; const d = new Date(Date.UTC(y, a - 1, g)); return `${g} ${AYLAR[a - 1]} ${y}${gunlu ? ' ' + GUNLER[d.getUTCDay()] : ''}`; };
  const saatYaz = s => String(s || '').replace(':', '.');
  const sinifYaz = s => s + '. sınıf';
  const seansSinifYaz = s => s === 'karma' ? 'Tüm sınıflar' : sinifYaz(s) + ' seansı';

  // ---- Kaynak (UTM / QR): yalnız pazarlama parametreleri, kişisel veri yok ----
  const ALAN = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'qr'];
  const q = new URLSearchParams(location.search);
  const simdikiKaynak = {}; ALAN.forEach(k => { if (q.get(k)) simdikiKaynak[k] = q.get(k).slice(0, 100); });
  try { if (document.referrer && new URL(document.referrer).host !== location.host) simdikiKaynak.ref = new URL(document.referrer).host; } catch {}
  let ilkKaynak = {};
  try { ilkKaynak = JSON.parse(localStorage.getItem('sk_burs_ilk') || 'null') || {}; if (!ilkKaynak.at) { ilkKaynak = { ...simdikiKaynak, at: new Date().toISOString().slice(0, 10) }; localStorage.setItem('sk_burs_ilk', JSON.stringify(ilkKaynak)); } } catch {}

  // ---- Mobilde sabit buton: form görünürken gizle ----
  const sticky = $('#sticky');
  if (sticky && 'IntersectionObserver' in window) new IntersectionObserver(es => es.forEach(e => sticky.classList.toggle('gizli', e.isIntersecting)), { threshold: 0.05 }).observe($('#basvur'));

  const form = $('#bform'), sonuc = $('#sonuc'), not = $('#not');
  const alanHata = (el, var_) => { const f = el.closest('.field'); if (f) f.classList.toggle('bad', !!var_); };

  // ---- Seanslar ----
  let SEANSLAR = [];
  async function seansCek() {
    try { const r = await fetch(SERVIS + '/bursluluk/seanslar', { cache: 'no-store' }); const j = await r.json(); SEANSLAR = j.seanslar || []; }
    catch { SEANSLAR = null; }
    // Hero'daki tarih özeti
    if (SEANSLAR && SEANSLAR.length) {
      const t = [...new Set(SEANSLAR.map(s => s.tarih))].sort();
      const [y1, a1, g1] = t[0].split('-').map(Number), [y2, a2, g2] = t[t.length - 1].split('-').map(Number);
      $('#tarihOzet').innerHTML = '<b>' + (t.length === 1 ? tarihYaz(t[0], false) : (a1 === a2 && y1 === y2 ? `${g1}–${g2} ${AYLAR[a1 - 1]} ${y1}` : `${tarihYaz(t[0], false)} – ${tarihYaz(t[t.length - 1], false)}`)) + '</b>· sınırlı kontenjan';
    }
    seansCiz();
  }
  function seansCiz(secili) {
    const box = $('#seansList'), sinif = (form.querySelector('[name=sinif]:checked') || {}).value;
    if (SEANSLAR === null) { box.innerHTML = '<p class="hint">Seanslar şu an yüklenemedi. Sayfayı yenileyin ya da WhatsApp’tan bize yazın.</p>'; return; }
    const l = SEANSLAR.filter(s => s.sinif === sinif || s.sinif === 'karma');
    if (!l.length) { box.innerHTML = '<p class="hint">Bu sınıf için açık seans bulunmuyor. WhatsApp’tan bize yazabilirsiniz.</p>'; return; }
    box.innerHTML = l.map(s => `<label class="seans ${s.acik ? '' : 'dolu'}"><input type="radio" name="seans_id" value="${esc(s.id)}" data-dolu="${s.acik ? '' : '1'}"${secili === s.id || l.length === 1 && s.acik ? ' checked' : ''}><span class="rd"></span><span><b>${esc(tarihYaz(s.tarih))} · ${esc(saatYaz(s.saat))}</b><small>${esc(seansSinifYaz(s.sinif))}</small></span><span class="tag ${s.acik && s.kalan != null ? 'az' : ''}">${s.acik ? (s.kalan != null ? 'Son ' + s.kalan + ' yer' : 'Yer var') : 'Dolu · bekleme listesi'}</span></label>`).join('');
    beklemeGuncelle();
  }
  const seciliSeans = () => form.querySelector('[name=seans_id]:checked');
  function beklemeGuncelle() {
    const s = seciliSeans(), bek = !!(s && s.dataset.dolu);
    $('#beklemeNot').classList.toggle('on', bek);
    $('#gonder').textContent = bek ? 'Bekleme listesine katıl' : 'Başvuruyu tamamla';
  }
  $('#seansList').addEventListener('change', () => { alanHata($('#seansList'), false); beklemeGuncelle(); });

  // ---- Adımlar ----
  let basladi = false;
  form.addEventListener('focusin', () => { if (!basladi) { basladi = true; ga('form_start', { form: 'bursluluk' }); } });
  form.addEventListener('input', e => alanHata(e.target, false));
  form.addEventListener('change', e => { if (e.target.name === 'sinif') { alanHata(e.target, false); seansCiz(); } });

  function adim1Gecerli() {
    let ok = true; const ilk = [];
    const ogr = $('#f-ogr'), okul = $('#f-okul'), sinif = form.querySelector('[name=sinif]:checked');
    if (ogr.value.trim().length < 3 || !/\s/.test(ogr.value.trim())) { alanHata(ogr, 1); ok = false; ilk.push(ogr); }
    if (!sinif) { alanHata($('#sinifAlan .seg'), 1); ok = false; ilk.push(form.querySelector('[name=sinif]')); }
    if (okul.value.trim().length < 2) { alanHata(okul, 1); ok = false; ilk.push(okul); }
    if (ilk[0]) ilk[0].focus();
    return ok;
  }
  function adimGoster(n) {
    $('#adim1').hidden = n !== 1; $('#adim2').hidden = n !== 2;
    $('#ind1').className = n === 1 ? 'on' : 'ok'; $('#ind2').className = n === 2 ? 'on' : '';
    $('#ind1 i').textContent = n === 1 ? '1' : '✓';
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  $('#devam').onclick = () => {
    if (!adim1Gecerli()) return;
    const sinif = form.querySelector('[name=sinif]:checked').value;
    $('#ogrOzet').textContent = `${$('#f-ogr').value.trim()} · ${sinifYaz(sinif)} · ${$('#f-okul').value.trim()}`;
    adimGoster(2); ga('step_complete', { form: 'bursluluk', step: 1, sinif });
    setTimeout(() => $('#f-veli').focus({ preventScroll: true }), 300);
  };
  $('#f-okul').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#devam').click(); } });
  $('#f-ogr').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#devam').click(); } });
  $('#geri').onclick = $('#duzenle').onclick = () => adimGoster(1);

  const telTemiz = v => { let d = String(v).replace(/\D/g, ''); if (d.startsWith('90') && d.length === 12) d = d.slice(2); if (d.length === 10 && d.startsWith('5')) d = '0' + d; return d; };

  // ---- Gönderim (yavaş bağlantıda veri kaybolmaz: alanlar silinmez, tekrar denenebilir) ----
  let gonderiliyor = false;
  form.addEventListener('submit', async e => {
    e.preventDefault(); if (gonderiliyor) return;
    if (!adim1Gecerli()) { adimGoster(1); return; }
    const veli = $('#f-veli'), tel = $('#f-tel'), kvkk = $('#f-kvkk'), s = seciliSeans(); const ilk = [];
    if (veli.value.trim().length < 3 || !/\s/.test(veli.value.trim())) { alanHata(veli, 1); ilk.push(veli); }
    if (!/^05\d{9}$/.test(telTemiz(tel.value))) { alanHata(tel, 1); ilk.push(tel); }
    if (!s) { alanHata($('#seansList'), 1); ilk.push($('#seansList')); }
    if (!kvkk.checked) { alanHata(kvkk, 1); ilk.push(kvkk); }
    if (ilk.length) { (ilk[0].focus ? ilk[0] : veli).focus(); return; }
    const fd = new FormData(form), bekleme = !!s.dataset.dolu;
    const veri = { ogrenci_adi: fd.get('ogrenci_adi').trim(), sinif: fd.get('sinif'), okul: fd.get('okul').trim(), veli_adi: fd.get('veli_adi').trim(), telefon: telTemiz(fd.get('telefon')), seans_id: s.value, bekleme, donem: fd.get('donem') || '', kvkk: true, kvkk_surum: KVKK_SURUM, ticari: !!fd.get('ticari'), izin_surum: IZIN_SURUM, web: fd.get('web') || '', ilk_kaynak: ilkKaynak, son_kaynak: simdikiKaynak };
    const btn = $('#gonder'), eskiMetin = btn.textContent; gonderiliyor = true; btn.disabled = true; btn.textContent = 'Gönderiliyor…';
    not.className = 'form-note'; not.textContent = '';
    try {
      let r, j;
      for (let deneme = 0; deneme < 3; deneme++) { // ağ hatasında iki kez daha dene
        try { r = await fetch(SERVIS + '/bursluluk/basvuru', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(veri) }); break; }
        catch (err) { if (deneme === 2) throw new Error('Bağlantı kurulamadı. İnternet bağlantınızı kontrol edip tekrar deneyin; bilgileriniz silinmedi.'); await new Promise(x => setTimeout(x, 1500 * (deneme + 1))); }
      }
      j = await r.json().catch(() => ({}));
      if (r.status === 409 && j.dolu) { // son koltuk başkasına gitti: seansları tazele, bekleme listesini öner
        await seansCek(); seansCiz(veri.seans_id);
        throw new Error('Seçtiğiniz seansın kontenjanı az önce doldu. İsterseniz “Bekleme listesine katıl” ile devam edebilirsiniz.');
      }
      if (r.status === 409 && j.mevcut) throw new Error(j.hata);
      if (!r.ok || !j.no) throw new Error(j.hata || 'Başvuru gönderilemedi, lütfen tekrar deneyin.');
      ga(j.bekleme ? 'waitlist_joined' : 'application_complete', { form: 'bursluluk', sinif: veri.sinif, event_id: j.no });
      basariGoster(j, veri);
    } catch (err) {
      not.className = 'form-note on err'; not.textContent = err.message;
      btn.disabled = false; btn.textContent = eskiMetin; beklemeGuncelle();
    } finally { gonderiliyor = false; }
  });

  // ---- Başarı ekranı ve "sınav bilgilerim" ----
  const BILGI_LINK = token => location.origin + location.pathname + '#b=' + encodeURIComponent(token);
  const WA_TEL = '905398569980'; // bursluluk destek hattı
  const wa = '<a class="ghost-btn" href="#" data-wa data-wa-msg="Merhaba, Bursluluk ve Akademik Keşif Günleri başvurum hakkında yardım almak istiyorum.">WhatsApp destek</a>';
  function waBagla() { sonuc.querySelectorAll('[data-wa]').forEach(x => { x.href = `https://wa.me/${WA_TEL}?text=${encodeURIComponent(x.dataset.waMsg)}`; x.target = '_blank'; x.rel = 'noopener'; }); }
  function sonucAc(html, cls) {
    form.hidden = true; sonuc.className = 'form sonuc ' + (cls || ''); sonuc.innerHTML = html; sonuc.hidden = false; waBagla();
    $('#basvur').scrollIntoView({ behavior: 'smooth', block: 'start' }); setTimeout(() => sonuc.focus({ preventScroll: true }), 400);
  }
  const tik = '<div class="ic"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#1F6B45" stroke-width="2.4"><path d="M5 12l5 5 9-10"/></svg></div>';
  const saat = '<div class="ic"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#8A5A00" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></div>';
  function basariGoster(j, v) {
    const seansMetni = `${tarihYaz(j.seans.tarih)} · ${saatYaz(j.seans.saat)}`;
    const bilgi = j.token ? `<a class="cta" href="${esc(BILGI_LINK(j.token))}" id="bilgiLink">Sınav bilgilerimi görüntüle</a>` : '';
    if (j.bekleme) {
      sonucAc(`${saat}<h2>Talebiniz alındı</h2><div class="no">${esc(j.no)}</div>
        <p>Kontenjan açıldığında sizinle iletişime geçeceğiz. <b>Bu mesaj kesin seans onayı değildir.</b></p>
        <dl><dt>Sınıf</dt><dd>${esc(sinifYaz(j.sinif))}</dd><dt>Bekleme listesi</dt><dd>${esc(seansMetni)}</dd></dl>
        <div class="acts">${bilgi}${wa}</div>`, 'bekle');
    } else {
      sonucAc(`${tik}<h2>Başvurunuz tamamlandı!</h2><div class="no">${esc(j.no)}</div>
        <dl><dt>Sınıf</dt><dd>${esc(sinifYaz(j.sinif))}</dd><dt>Sınav seansı</dt><dd>${esc(seansMetni)}</dd></dl>
        <p>Sınav günü <b>20 dakika önce</b> kampüsümüzde olmanızı rica ederiz. Seans bilgilerinizi saklayın.</p>
        <div class="acts">${bilgi}${wa}</div>`);
    }
    const bl = $('#bilgiLink'); if (bl) bl.addEventListener('click', e => { e.preventDefault(); location.hash = 'b=' + encodeURIComponent(j.token); bilgiGoster(j.token); });
  }

  async function bilgiGoster(token) {
    sonucAc('<p class="muted">Başvuru bilgileri yükleniyor…</p>');
    try {
      const r = await fetch(SERVIS + '/bursluluk/bilgi?t=' + encodeURIComponent(token)); const j = await r.json();
      if (!r.ok) throw new Error(j.hata || 'Bilgiler alınamadı.');
      const iptal = j.durum === 'İptal';
      sonucAc(`${iptal ? '' : j.bekleme ? saat : tik}<h2>${iptal ? 'Başvuru iptal edildi' : 'Sınav bilgileriniz'}</h2><div class="no">${esc(j.no)}</div>
        <dl><dt>Öğrenci</dt><dd>${esc(j.ogrenci_adi)}</dd><dt>Sınıf</dt><dd>${esc(sinifYaz(j.sinif))}</dd><dt>Okul</dt><dd>${esc(j.okul)}</dd><dt>${j.bekleme ? 'Bekleme listesi' : 'Sınav seansı'}</dt><dd>${esc(tarihYaz(j.seans.tarih))} · ${esc(saatYaz(j.seans.saat))}</dd><dt>Durum</dt><dd>${esc(j.durum)}</dd></dl>
        ${iptal ? '' : j.bekleme ? '<p>Kontenjan açıldığında sizinle iletişime geçeceğiz. Bu kesin seans onayı değildir.</p>' : '<p>Sınav günü <b>20 dakika önce</b> kampüsümüzde olmanızı rica ederiz.</p>'}
        <p class="small muted" style="font-size:13px">Bu sayfanın bağlantısını saklayın; başvuru bilgilerinize buradan ulaşabilirsiniz. Bağlantıyı başkalarıyla paylaşmayın.</p>
        <div class="acts">${wa}${iptal ? '<a class="ghost-btn" href="bursluluk.html#basvur">Yeni başvuru yap</a>' : ''}</div>
        ${j.iptal_edilebilir ? '<button class="iptal" type="button" id="iptalBtn">Başvurumu iptal et</button><div class="form-note" id="iptalNot"></div>' : ''}`, j.bekleme ? 'bekle' : '');
      const ib = $('#iptalBtn');
      if (ib) ib.onclick = async () => {
        if (ib.dataset.onay !== '1') { ib.dataset.onay = '1'; ib.textContent = 'Emin misiniz? İptal etmek için tekrar dokunun'; return; }
        ib.disabled = true;
        try { const r2 = await fetch(SERVIS + '/bursluluk/iptal', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ t: token }) }); const j2 = await r2.json(); if (!r2.ok) throw new Error(j2.hata || 'İptal edilemedi.'); bilgiGoster(token); }
        catch (e) { const n = $('#iptalNot'); n.className = 'form-note on err'; n.textContent = e.message; ib.disabled = false; }
      };
    } catch (e) {
      sonucAc(`<h2>Bilgiler gösterilemedi</h2><p>${esc(e.message)}</p><div class="acts">${wa}<a class="ghost-btn" href="bursluluk.html#basvur">Başvuru formuna dön</a></div>`);
    }
  }

  // Açılışta: #b=… varsa "sınav bilgilerim", yoksa form
  const h = location.hash.match(/^#b=([\w%-]+)/);
  seansCek();
  if (h) bilgiGoster(decodeURIComponent(h[1]));
  addEventListener('hashchange', () => {
    const m = location.hash.match(/^#b=([\w%-]+)/);
    if (m) bilgiGoster(decodeURIComponent(m[1]));
    else if (location.hash === '#basvur' && form.hidden) { // "Yeni başvuru yap": temiz form
      form.reset(); sonuc.hidden = true; form.hidden = false; adimGoster(1); not.className = 'form-note'; seansCiz();
    }
  });
})();
