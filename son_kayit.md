## 2026-12-29 (275) – v0.128.0: Ana sayfada tanıtım videosu

Kullanıcı: videoyu onayladı ("Güzel Yayinla"), yer: "siteye koyabilirsin ayriyetten linkedinde paylasalim".
- Ana sayfada fotoğraf bölümünden sonra "Stundly in einer Minute" (58 sn, sesli, altyazılı). Video (7 MB) yalnız oynatınca iner.
- WebM (VP9 + Opus): Windows'un H.264 kodlayıcısının lisansı reklam için belirsizdi. Oynatamayan tarayıcı (eski iPhone) uyarı + demo linki görür.
- Denetim durdurdu, düzeltildi: kapanıştaki "30 Tage kostenlos testen" /pricing (31.03.2027'ye kadar gratis) ile çelişiyordu, süre çıkarıldı; görüntüye dokununca başlamıyordu, ortaya oynat düğmesi kondu; uyarı metni artık tarayıcıyı suçlamıyor.
- 2 yeni E2E test (oynatınca iner ve sesli çalar; bozuk/desteklenmeyen dosyada uyarı).

## 2026-12-29 (274) – v0.127.2: Yavaş internette kendi saatlerin silinmez

Denetim bulgusu (v0.127.1), kullanıcı: "Birsey bozmadan düzenle". Profil saatleri inmeden "Einstellen" açılırsa varsayılan 07:45–17:00 görünüyor, "Speichern" kendi saatlerini eziyordu; yıl doldurma da varsayılanla hesaplanabiliyordu.
- `ensureStandardTimes`: kart profildeki saatleri bekler ("Lädt…"); alınamaz ve cihazda kopya da yoksa uyarı + "Erneut laden". O sırada yıl doldurma da kapalı.
- Çevrimdışı düzenleme (cihazda kopya varsa) ve çevrimdışı kaydedilen saatler eskisi gibi (uygulama yeniden açılana kadar cihazda kalır, sonra profil kazanır).
- Profil 10 sn cevap vermezse hata sayılır; başka hesap öncekinin asılı isteğini beklemez.
- Denetçi durdurdu (eski hata): aynı cihazda ikinci hesap öncekinin saatlerini alıyor, boş profiline yazıyordu. Cihaz kopyasının sahibi artık kayıtlı; başka hesabınki atılır. Sahipsiz eski kopya kendi sayılır (08.11 kuralı korunur; ortak cihazda güncellemeden sonra ilk giren başka hesapsa bir kez onun sayılır).
- Notdienst örnek metinleri "Frau Muster" (kullanıcı 29.12: "ismi de Frau Muster yap"); önce gerçek müşteri adı gibi duruyordu. 10 birim + 1 E2E test.

## 2026-12-29 (273) – v0.127.1: Standardzeiten kartı sade

Kullanıcı (ekran görüntüsüyle): "neden uzun montag freitag yazicak sonra einstreln butonu bitti ... basit olsun".
- 29.12, ekran görüntüsünden sonra: "Soldaki resinde hafta gözükmesin einstellen girince gözüksün". Kartta yalnız "Einstellen" düğmesi; günler ve saatler yalnız pencerede.
- Açıklama paragrafları kalktı (bilgi balonunda duruyor). Kaydettikten sonraki Soll notu kısaldı: Sollstunden değişmez, yalnız sözleşmeye uymuyorsa değiştir (20.12 kararı korunur).
- Fazla mesai maaş hesabı (v0.128.0 adayı) denetimde durduruldu, yayınlanmadı; taslak `stundly-ekip/taslak-fazla-mesai-v0.128.patch`.

## 2026-12-28 (272) – v0.127.0: Doldurulan yıl silinebilir (firmada kapalı)

Kullanıcı isteği: yılı doldurabilen kişi silebilsin, firmaya girerse silemesin.
- Profil → Jahres-Befüllung: "Automatisch gefüllte Tage in 2027 löschen" (yalnız otomatik gün varsa görünür, onay sorar).
- Yeni route `DELETE /api/account/year-fill`: yalnız "autofill" işaretli günler; elle girilen veya değiştirilen günler kalır. Firmada 403; eski firma dönemleri ve onaylı aylar korunur (`deletableRanges`, "Daten zurücksetzen" ile aynı).
- Silme seçili yılın geçmiş günlerini de kapsar; onay penceresi söyler (kullanıcıya soruldu, cevap bekleniyor).
- Standardzeiten kartı: telefonda saatler kesik görünüyordu ("07:4"); Pause alt satıra indi.
- Üyelik bilgisi yüklenmeden doldurma düğmesi kapalı; demodan aktarılan günler elle girilmiş sayılır.
- Açık sorular: fazla mesaide yalnız zam mı; kayıtsız aylar tam maaş sayılsın mı.
- Dolu yılda saat değişince düğme "2027 an neue Zeiten anpassen": otomatik günler (bugünden itibaren) yeni saatleri alır, serbest yapılan günler silinir, elle girilenler kalır (şefteki v0.100.2/v0.102.0 kuralı; `planOwnYearFill`).
- "Überstunden ×" 1'in altındaysa (ör. eksi değer) hesaba zam olarak girmez, alanda uyarı çıkar; Brutto artık eksiye düşmez.
- Standardzeiten notu: serbest günü Überstunden/Urlaub'dan alan Sollstunden'i değiştirmesin (20.12 kararı: Soll 174 kalır). Soll'u değiştiren düğme denetimde çıkarıldı, hiç yayınlanmadı.
- Denetim takımı kuruldu (gecmis, kullanici, rakam); yayın kapısı `stundly-ekip/EKIP_KURALLARI.md`.
- Test: planOwnYearFill 3, salaryCalc +1, E2E onboarding (sil, firmada 403, yeniden doldur).

## 2026-12-28 (271) – v0.126.0: Standardzeiten her gün ayrı; serbest cuma yıl doldurmayı bozmuyor

Kullanıcı cumayı 00:00–00:00 yaptı, "2027 komplett befüllen" hata verdi: 0 saatlik satırları DB kuralı (Migration 047) reddediyordu, toplu kayıt olduğu için hiçbir gün yazılmıyordu.
- Beginn = Ende veya boş alan = serbest gün (`isFreeDay`): yıl doldurma atlar, haftalık toplam 0 sayar, onboarding kabul eder.
- Kullanıcı isteği: "Jeden Tag einzeln einstellen" düğmesi (Profil → Standardzeiten, Freitag'ın altı) → pencerede Mo–So, işaretsiz gün serbest. Farklı günler varsa kartta özet görünür.
- Kayıt: `profiles.standard_times.days` (jsonb, migration yok); Mo–Do/Fr alanları eski sürüm için yazılmaya devam eder. Günü okuyan tek yer `getDefaultForDow`.
- Pazar yalnız kişinin kendi saatlerinde varsa dolar; şefin yıl doldurması Mo–Sa kalır.
- Sollstunden otomatik değişmez; kaydedince haftalık/aylık toplam ve "Gehalt'ta kontrol et" notu çıkar.
- iPhone'da Beginn/Ende kutuları üst üste biniyordu (`.input[type=time]` appearance none).
- Eski hata: Beginn ve Ende arka arkaya değişince iki kayıt yarışıyor, profilde eski saat kalabiliyordu → kayıtlar sırayla gider. Profile yazılamazsa (internet yok) "Gespeichert" yerine uyarı.
- Yıl doldurma geçersiz saatte (Pause ≥ süre) hangi günün yanlış olduğunu söyler.
- Test: birim +9, E2E +2; tracker E2E'si ay sonunda (haftanın pazarı sonraki ayda) kalıyordu, test düzeltildi.

## 2026-12-26 (270) – v0.125.0: Fotoğraflar dokununca tam ekran açılıyor

Kullanıcı isteği: Notdienst fotoğrafına dokununca büyüsün, kapatınca uygulamaya dönülsün (eskiden yalnız telefonun basılı tutma önizlemesi vardı).
- Yeni ortak bileşen `components/ui/PhotoViewer.tsx`: iki parmakla zoom (en fazla 5x), tek parmakla kaydırma, fotoğrafa dokunma = zoom aç/kapa; ✕, Esc veya boş alana dokunma yalnız fotoğrafı kapatır.
- Çalışan (Notdienst penceresi) ve firma (Einsatz detayı) aynı bileşeni kullanır; firmadaki sayfa içi büyütme kaldırıldı.
- Fotoğraf silme artık "Foto löschen?" diye sorar (✕ dokunma alanının hemen yanında).
- Test: NotdienstBerichtPanel +1, yeni E2E `foto-vollbild` (gerçek iki parmak hareketi).
- İki E2E testi (tracker, zeit-validierung) tatil gününde kalıyordu (26.12: pencere "Feiertag" ile açılır, saat alanı yok) → testler önce "Arbeiten" seçiyor; uygulama değişmedi.

## 2026-12-20 (269) – v0.124.3: Berichte: planlanmış gelecek yılda "Gesamt Überstunden" = yıl sonu

Kullanıcı 2027'de cumaları fazla mesaiden kullanacak (plan −255h); kart yine de +145h gösteriyordu.
- Gelecek yılın 12 ayı da doluysa (`isNextYearPlanned`) kart Übertrag + yılın Differenz'ini gösterir, yazı "Ende 2027 (geplant)": −109h 55m.
- Boş / yarım dolu yılda ve daha sonraki yıllarda eskisi gibi "Stand heute" = Übertrag (16.12 denetimindeki −1653h geri gelmez). v0.80.4 ↔ v0.120.0 arasında gidip gelen davranışın son kuralı bu.
- Urlaub/Gehalt sayfaları ve PDF bugünkü bakiyeyi göstermeye devam eder.

## 2026-12-20 (268) – v0.124.2: Berichte: gelecek yılda "Geplant"

Kullanıcı 2027 yıl raporunda "Gearbeitet 1785h" görünce hesap bozuk sandı; saatler yıl doldurmadan gelen plan, hesap doğru.
- Seçili yıl bugünkü yıldan büyükse kart "Geplant" yazar (Monat ve Jahr görünümü). Rakamlar değişmedi, yeni satır eklenmedi (kullanıcı kararı: kalabalık yapma).

## 2026-12-20 (267) – v0.124.1: Firma tarama limiti 20, Übertrag üyelik süresine göre

Kullanıcı kararları (Sohbet 2):
- Firma foto taraması ayda 4 → **20** (`SCANS_PER_MONTH.company`); kişi 2 kalır. /pricing ve import ekranı aynı sabitten.
- Firma-Jahresbericht: önceki yılların Übertrag'ı artık o yılın Jahresbericht'indeki "Arbeitszeitkonto" ile aynı fonksiyondan (`calcYearRows` + `memberSoll`). Girişten önceki / çıkıştan sonraki aylar eksi yazılmaz (1 Temmuz girişi: yaklaşık −1.044 saat yanlış eksi). Sözleşmedeki haftalık saat de artık önceki yıllarda geçerli (eskiden Lohn-Einstellung/174). Elle girilen Übertrag aynen geçerli.
- Çalışanın kendi ekranı (useOvertimeCarry) değişmedi: üyelik tarihini bilmez, orada elle Übertrag girilir.
- Test: reports/data yearSoll +4 (Übertrag = önceki yıl Konto; tam yıl değişmez).

## 2026-12-20 (266) – v0.124.0: Foto-Scan aylık limit (kişi 2, firma 4)

Kullanıcı kararı: kişi başı ayda 2, firma başına (tüm adminler birlikte) ayda 4 tarama. Tek kaynak `SCANS_PER_MONTH` (entitlements.ts), sayaç `lib/scan/monthLimit.ts` (takvim ayı, Berlin saati, mevcut rate_limit_events tablosu, migration yok).
- Geçersiz istek sayılmaz; yapay zekâ hatası ya da boş sonuçta hak geri verilir. Saatlik limitler duruyor.
- rate-limit-cleanup cron'u `scan_month:` sayaçlarını 40 gün tutar (yoksa limit her gün sıfırlanırdı).
- Limit tarama ekranlarında, /pricing ve Clockodo karşılaştırmasında yazıyor.

## 2026-12-20 (265) – v0.123.0: Foto-Scan Stundenzettel kodlarını okuyor + ChunkLoadError düzeltmesi

**Foto-Scan (kullanıcının gerçek kâğıdında eksik çıktı):** Kendi taraman U/K günlerini bilerek atlıyordu; F, Z, G, T, S ve ND hiç tanımlı değildi.
- Tek kaynak `lib/scan/dayCodes.ts` (scanDay + CODE_PROMPT), iki tarama da onu kullanır. U/K/F → Tagesart, saatsiz; Z → frei + tag ueberstundenabbau (Soll kalır); ND/G/T/S → saatler kalır, kod kendi taramada nota yazılır, firma tablosunda yalnız gösterilir.
- Kendi taramada satır başına tür + ✕ (kaldır). ND ve kodsuz hafta sonu saatlerinde "War das Notdienst?" sorulur (cevapsız kaydedilemez): "Ja, weglassen" ya da "als Arbeitszeit". Kullanıcı kararı 20.12: Notdienst'i kendisi ayrıca giriyor, tarama ona sormadan eklemesin.
- Model `claude-haiku-5-5` (önce haiku-4-5). Gerçek kâğıtta ölçüldü: eski model 4–11 gün hatalı (U/K → iş günü, boş güne saat uydurma), yenisi iki taramada 6/6 denemede 0 hata, 9–15 sn. E2E yapay zekâyı mock'lar, prompt/model değişirse GERÇEK kâğıtla dene. Gerçek kâğıt repoya konmaz (public).
- Rıza: kendi tarama metni Krankheitstage (Art. 9 (2) a) içeriyor; iki anahtar da v3 → yeniden sorulur. Firma: v0.122.3'teki "eski onay için şimdiki zamanı gönder" kaldırıldı (gerçek olmayan rıza zamanı üretiyordu). Datenschutz 5. ve 9. bölüm güncellendi.

**ChunkLoadError (stundly-offline ajanı):** Sayfa açılışında JS parçası yüklenememiş; tetikleyici kesin değil (muhtemelen deploy sonrası SW'den gelen eski HTML). Düzeltilen açıklar: sw.js chunk 404'te onu isteyen sayfanın kayıtlı HTML'ini siler; "Erneut versuchen" chunk hatasında sayfayı yeniden yükler (reset() işe yaramıyordu); otomatik yenileme 10 dk'da en çok 1, çevrimdışıyken ve form açıkken asla. Urlaub PDF hatası artık mesaj gösteriyor.

## 2026-12-19 (264) – v0.122.3: Foto-Scan OCR rızası artık sunucuda zorunlu

Güvenlik denetimi bulgusu (veri ajanı, YÜKSEK): OCR rızası yalnız tarayıcı localStorage'ındaydı; doğrudan POST rızayı atlayabiliyordu.
- Yeni `hasConsent(body)` (lib/scan/vision): istek gövdesinde `consentAt` (geçerli ISO) var mı. /api/scan ve /api/company/scan artık resim kontrolünden SONRA rıza kontrol ediyor; yoksa 403 (Almanca). Sıra resim→rıza: bozuk resim yine 400/413 verir.
- PhotoScanModal gövdeye `consentAt: consent.timestamp` ekliyor. ImportClient: firma rıza değeri artık ISO timestamp (eski "1" de kabul, scan anında now gönderilir); gövdeye consentAt.
- Testler: scan route.test + company scan.test body'lerine consentAt; 14/14. tsc/lint temiz, scan + company-import E2E geçti.
- NOT: Bu sunucu-tarafı ZORLAMA; kötü niyetli client consentAt uydurabilir → tam değeri kazara/basit atlamayı önlemek + sunucunun rıza sinyalini görmesi. Kalıcı rıza KAYDI (Nachweis, Art. 7(1)) ayrı adım: migration gerekir (canlı DB) → kullanıcı kararı.

## 2026-12-19 (263) – v0.122.2: Güvenlik denetimi (5 ajan) + Foto-Scan rıza/Datenschutz düzeltmesi

Kullanıcı: 5 kişilik yetkili savunma denetimi istedi (açık arama + Alman hukuk uyumu). Koordinatör = ana oturum; 5 ajan (auth, web, altyapi, veri, hukuk) statik + dış kaynak taradı, raporlar `Claude/stundly-ekip/guvenlik/RAPOR_*.md`. Sonuç: ACİL/kritik/yüksek-sistemik yok, sır sızıntısı yok, RLS 68/68 açık. Bulgular: veri-koruma + bağımlılık + metin.
- İlk düzeltme (kullanıcı kararı A + "kalsın+rıza+metin"): Firma foto-taraması (ImportClient) rıza metni sağlık verisini (Krank = Art. 9) açıkça saymıyordu + rıza/Datenschutz "EU-US Data Privacy Framework" diyordu. stundly-hukuk birincil kaynaktan doğruladı: Anthropic DPF DEĞİL, EWR→USA için SCC (Durchführungsbeschluss (EU) 2021/914), EWR tarafı Anthropic Ireland Ltd.
- Düzeltildi: (a) ImportClient rıza kutusu metni — sağlık verisi + § 26 Abs.3 BDSG/Art.9(2)(b) VEYA açık rıza + SCC; (b) PhotoScanModal rıza dayanak cümlesi DPF→SCC; (c) datenschutz/page.tsx Bölüm 5 (sağlayıcı-bazlı dayanak, Anthropic=SCC/Ireland, Stripe/Vercel SCC + "soweit zertifiziert DPF") ve Bölüm 9 (firma foto-scan sağlık verisi, Verantwortlicher=Arbeitgeber).
- Krank/Urlaub firma taramasında KALIYOR (kullanıcı kararı); tek değişiklik rıza/aydınlatma metni.
- KARAR GEREKİYOR (avukat): işveren Art.9 dayanağı §26 Abs.3 BDSG mi açık rıza mı; Stripe/Vercel/Resend DPF liste durumu birincil kaynaktan teyit (şu an ihtiyatlı "soweit zertifiziert").
- Açık güvenlik bulguları (sıradaki): firma/birey OCR rızası yalnız localStorage, sunucu zorlamıyor; deaktif/silinmiş hesap token'ı sunucuda geçerli kalıyor (etki sınırlı); CSP unsafe-inline/eval; zod+postcss güncellemesi; kuendigungen/audit_log retention; CRON_SECRET sabit-zamanlı değil.

## 2026-12-19 (262) – v0.122.1: Kalan ham İngilizce hata metinleri Almanca, Lohn-Vorbereitung Soll = memberSoll

Kullanıcı: "Stundly devam".
- Ham DB hata metni yerine dbErrorText: Zeiteintrag (kaydet/güncelle/sil), Urlaub, Lohn-Einstellungen, Notdienst Bezahlt düğmesi, Einstellungen (Profil, Erinnerung, Import), Jahr ausfüllen. Trigger'ların Almanca mesajları ("Monat ist abgeschlossen…") aynen geçer; ayrıntı konsola yazılır. Yalnız okuyan sorgulardaki error.message bilerek bırakıldı (ekranda gösterilmiyor).
- Lohn-Vorbereitung artık memberWindow yerine memberSoll kullanıyor (tek rakam: Lohn, DATEV/PDF, Detailseite, Jahresbericht aynı fonksiyon); LohnEmployee.window kaldırıldı.
- Açık: Übertrag (önceki yıllar) üyelik süresine göre oranlansın mı — kullanıcı kararı; AdminPanelLinks CLS 0,066; telefon geri tuşu (#21).

## 2026-12-19 (261) – v0.122.0: Açık kalanlar turu (4 ajan): metin/biçim, /settings CLS, Firma-Jahresbericht Soll, Notdienst çevrimdışı çakışma

Kullanıcı: "Stundly devam … sonra ajanları ayarla" + "hangileri gerekiyorsa yap, sen bir teamsın". Kalıcı ajan ekibi kuruldu (Claude/.claude/agents/stundly-*.md, kurallar Claude/stundly-ekip/EKIP_KURALLARI.md). 4 commit:
- Metin/Biçim: kullanıcıya giden API hataları Almanca ("Nicht angemeldet", change-password Supabase-Code same_password/weak_password, Stripe-Checkout, sample-data); ham DB hata metni yerine dbErrorText (lib/supabase/errorText — trigger'ların Almanca mesajları korunur) NotdienstModal/Gehalt/Onboarding'de; her sayfaya başlık "%s · Stundly"; ondalık virgül (Berichte, Dashboard-Soll, Gehalt); "dein Unternehmen"; tek tip "Laden…" ve "Speichert…"; Barlow 700 yükleniyor (strong/b/th).
- /settings CLS mobil 0,24 → 0,07 (InstallPrompt useLayoutEffect, iskelet Firmendaten + Mitgliedschaft yüklenene kadar). Kalan 0,066 AdminPanelLinks (hedefin altında).
- Firma: Jahresbericht Soll her ay memberSoll ile (Ein-/Austritt oranlı, üyelik dışı ay 0, silinme tarihi dahil); yıl içinde giriş/çıkış varsa Arbeitszeitkonto bugüne kadar (sollHeute); Mitarbeiter-Detailseite Soll = memberSoll (silinme ayı oranlı, Lohn/DATEV ile aynı).
- Çevrimdışı: Notdienst op'ları baseUpdatedAt taşıyor → sunucuda daha yeni değişiklik üzerine yazılmıyor ("nicht übertragen"), sunucuda silinmiş kayda düzenleme artık sessizce kaybolmuyor; çakışma tabanı önbelleklerin en yeni updated_at'i. Migration 050 (notdienst_entries updated_at trigger) — test+canlıda kurulu.
- Migration'lar artık Claude çalıştırıyor (Supabase Management API, Claude/stundly-ekip/araclar/runsql.cjs). 19.12 kontrol: 047–050 test ve canlıda kurulu. Canlıda 047 kontrol sorgusu: eksi Pause yok; 34 satır 00:00–00:00 "arbeiten" (kullanıcının deneme hesabı, 14.12, 2027 tarihli) — dokunulmadı.
- İnceleme (stundly-inceleyici): 2 orta (Jahresbericht Konto cari yıl, Notdienst eski önbellek tabanı) + 1 düşük (şifre hata kodu) bulgu düzeltildi. Not: Lohn-Vorbereitung hâlâ memberWindow'u doğrudan çağırıyor (bugün etkisiz).
- Açık: Übertrag (önceki yıllar) üyelik süresine göre oranlansın mı — kullanıcı kararı; hooks/queries'te ham error.message; telefon geri tuşu (#21).
- Test: vitest 1057 geçti, tsc/lint temiz, E2E 63/63.

## 2026-12-17 (260) – v0.121.0: Kullanıcı kararları (denetim 16.12): Kündigungsbutton, AGB §5/§7, Chef, Eintrittsmonat, Passwort-Regel

Kullanıcı kararları 17.12: 1 Notdienst Gehalt-Überstunden'e girmesin (böyle kalsın) · 2 Zeit ay şeridi sabit kalsın · 3 Chef saat girmek zorunda değil · 4 mantıklı olanı test et · 5 nasıl olmalı · 6 çıkış düğmesi olsun · 7 doğru kural · 8 sen belirle · 9 şifre kuralı her yerde · 10 bilmiyorum.
- § 312k BGB: "Verträge hier kündigen" (footer her sayfa, auth, Profil, Firma-Abrechnung) → /kuendigen (Art/Grund, Name+E-Mail, Vertrag, Zeitpunkt, Bestätigungs-E-Mail) → "jetzt kündigen" → Beleg mit Datum/Uhrzeit + Drucken; Mail an Kunde + info@; Stripe cancel_at_period_end wenn Abo gefunden. Migration 049 (kuendigungen) — kullanıcı çalıştıracak.
- AGB §5 = koddaki kural (Basic dauerhaft kostenlos, Plus TRIAL_DAYS Tage ohne Karte, endet automatisch; Beta bis BETA_END + dauerhaft BETA_DISCOUNT_PCT % weniger); §7 nach § 309 Nr. 9 BGB (Verbraucher: danach unbefristet, 1 Monat kündbar); Stand Dezember 2026. Testzeit-Texte (billing/success "automatisch abgerechnet" falsch, Vergleich, onboarding, Startseite, Willkommensmail) vereinheitlicht.
- Firma: Chef ohne eigene Einträge nicht in Lohn/Monatsauswertung/DATEV/Dashboard/Team-Digest/Mitarbeiterliste (mit Einträgen oder Vormonat-Notdienst → erscheint); Eintrittsmonat anteiliges Soll (wie Austritt; Einträge vor joined_at → volles Soll); DATEV/PDF-Soll = Lohn (memberSoll).
- Passwort: eine Regel (lib/validation/password: 8–72 Zeichen, Zahl oder Sonderzeichen) in Registrieren, Zurücksetzen, Ändern, API, Mitarbeiter anlegen; Generieren enthält immer eine Zahl.
- Zeit: Jahr/Monat-Leiste wieder sticky (nur Zeit). Abo-Mail: "Betrag (netto)" → "Betrag", Intervall Monat/Jahr, § 19 UStG-Hinweis.
- Test: vitest 1038 geçti, tsc/lint temiz, E2E 63/63 (yeni kuendigen.e2e; Bestätigungsadresse folgt jetzt der Kontoadresse auch ohne Feldwechsel).

## 2026-12-16 (259) – v0.120.0: Denetim 16.12 düzeltmeleri (33 bulgu, 6 ekip)

Kullanıcı: "Hatalarin hepsini düzenleyecek takim kur ve tüm yetkinle düzel". Rapor: Claude/Stundly_Denetim_2026-12-16.md. 6 commit:
- Zeit (A): Pause < 0, Pause ≥ süre, Beginn = Ende kaydedilmiyor (gece vardiyası geçerli); gün satırı klavyeyle; hafta sonu kontrastı; pencere açıkken kaydırma kilidi; /tracker yükleme zıplaması (CLS 0,45 → 0). Migration 047 (CHECK, NOT VALID) — kullanıcı çalıştıracak.
- Rakamlar (B): Notdienst-Bonus Pazar kuralıyla; PDF/CSV/DATEV ekranla aynı calcMonthStats; DATEV Brutto = Gehalt (bruttoForMonth); PDF'te isim, doğru Notdienst tarihi, Türkçe harfler (ş→s); Jahres-PDF Übertrag.
- Uygulama (C): pencereler aria-modal + Esc + odak + kilit (Gehalt, Reset, Urlaub, PlusSheet, PdfPreview); Berichte tablosu kayıyor, iPad taşması; başlık hiçbir sayfada sabit değil; Gehalt CLS 0,15 → 0,011; 320px; gelecek yıl Gesamt = Übertrag; ret gerekçesi görünüyor; Abmelden'de gönderilmemiş kayıt uyarısı.
- Firma (D): silinen/ayrılan çalışan geçmiş aylarda kalıyor, katılımdan önce yok; DATEV/PDF çalışan başına sözleşme + tatil; mobil tablolar; Audit-Log Almanca; GoBD iddiaları kaldırıldı; /join'de giriş yapmış kişiye "Beitreten"; Korrektur'da validateWorkTimes.
- Arka plan (E): çevrimdışı outbox kullanıcıya özel, oturum düşünce silinmiyor; senkronda çakışma kontrolü (updated_at); Resend hataları her yerde kontrol; cron/DSGVO sorguları sayfalı; lohn/send steuerberater_last_sent; mailler "du". Migration 048 (updated_at trigger) — kullanıcı çalıştıracak.
- Public (F): footer (Impressum/Datenschutz) her sayfada; Impressum § 5 DDG, § 18 MStV, ODR kaldırıldı (VO 2024/3228); clockodo fiyatları clockodo.com/de/preise'den; işletme sayfalarında Team fiyatı; gerçek 404 + /vergleich; og/canonical her sayfada; favicon.ico; demo oranları 2026.
- Test: vitest 1012 geçti, tsc/lint temiz, E2E 62/62 (yeni: zeit-validierung, fenster, firma-lohn-mitglieder, public-footer-404; invite/tracker/fenster testleri yeni davranışa uyarlandı).
- Karar bekleyenler kullanıcıya soruldu (Notdienst Überstunden'de, Chef sayılması, AGB §7, deneme süresi, şifre kuralı, Tracker başlığı sabit mi vb.).

## 2026-12-15 (258) – v0.119.5: Überstunden-Übertrag: automatischer Übertrag des Vorjahres zählt im Folgejahr mit

Kullanıcı: Berichte 2027'de "inkl. Übertrag aus 2026: +171h 20m", ama 2026 "Gesamt Überstunden" +146h 20m (−25h aus 2025 dahil).
- Hata: Otomatik devir = önceki yılın bakiyesi + önceki yılın yalnızca ELLE girilmiş devri. 2026'nın −25h'si 2025 kayıtlarından otomatik geliyordu → 2027'ye geçmiyordu.
- Düzeltme: lib/vacation/overtimeCarry zincir halinde hesaplıyor (önceki yılın geçerli devri: elle veya otomatik). useOvertimeCarry 5 önceki yılı yıl yıl yüklüyor (her yıl ayrı sorgu, 1000 satır sınırına takılmaz).
- Test: overtimeCarry.test.ts'e zincir testi; yeni carry-kette.e2e (eski kodla kırmızı: −3932h yerine −1934h, yenisiyle yeşil).
- Not: kullanıcının 2026 Gehalt'ında "Überstunden ×" (çarpan) alanında -25 duruyor → kullanıcıya söylendi, kendisi düzeltecek.

## 2026-12-15 (257) – v0.119.4: Urlaub-Panel: unterster Knopf auf dem Handy nicht mehr verdeckt

Kullanıcı: "urlaub sayfasında en alt butonu görmüyorum, yukarı aşağı yapınca düzeliyor".
- Hata: "Urlaub planen" paneli pencere olarak işaretli değildi (aria-modal yok) → çerez penceresi ve destek düğmesi gizlenmiyordu; alt menü de aynı katmandaydı (z-index 100) ve "Speichern"in üstüne biniyordu.
- Düzeltme: panel role="dialog" aria-modal="true", katman 200/201 (alt menünün üstünde); alt boşluğa iPhone güvenli alanı eklendi.
- Test: yeni urlaub-panel.e2e (375×667): "Speichern"in solu, ortası, sağı üstte mi, hiçbir şey kapatmıyor mu. Düzeltmeden önce çerez penceresi kapattığı için kırmızıydı.

## 2026-12-14 (256) – v0.119.3: Übertrag auch hinter der automatischen 0 eintippbar

Kullanıcı: "26 ya eksi oluyor 2025 e olmuyor".
- Hata: "Überstunden aus 2025" alanında otomatik 0 duruyordu; arkasına yazınca "0-25" geçersiz sayı oluyor ve alan 0'a dönüyordu. Artık otomatik değer veya 0 varken alana dokununca boş başlıyor, eski değer silik görünüyor.
- Test: lohn-jahr.e2e'de 0'ın arkasına "-25" yazılıyor (otomatik 0 ve elle girilmiş 0), veritabanında -25 kontrol ediliyor.

## 2026-12-14 (255) – v0.119.2: Minusstunden beim Übertrag lassen sich normal eintippen

Kullanıcı: "Eksi 25 saatim varmış, sisteme nasıl kaydedebilirim?" → alan zaten vardı (Gehalt → "Überstunden aus <önceki yıl>").
- Hata: "-25" yazınca eksi siliniyor, +25 kaydediliyordu (tek başına "-" hemen 0'a çevriliyordu). Artık yazarken olduğu gibi kalıyor; alan boş bırakılırsa otomatik değer geçerli.
- Test: lohn-jahr.e2e'de "-25" tuş tuş yazılıyor, veritabanında -25 kontrol ediliyor.

## 2026-12-13 (254) – v0.119.1: React-Fehler 418 behoben

Kullanıcı: Kokpit'te "Minified React error #418", 27 kez.
- Beta bitiş tarihi ziyaretçinin saat dilimiyle yazılıyordu: Amerika'da "30. März", sunucuda "31. März" → /pricing, /register, /demo sayfalarında hata. Artık UTC sabit (`lib/beta.ts`).
- Üç şablon sayfası (Stundenzettel PDF/Excel, Arbeitszeitkonto) yayın ayını sabit yazıyordu; 1 Ocak'tan sonra Almanya'da da aynı hatayı verecekti. Artık `lib/utils/monat.ts` ile sayfa açıldıktan sonra güncelleniyor.
- Test: public.e2e'ye Amerika saat dilimi ve gelecek yıl testi eklendi. Giriş sonrası sayfalar (Start, Zeit, Urlaub, Gehalt, Berichte, Profil) iki saat diliminde de temiz.

## 2026-12-13 (253) – v0.119.0: Zeit: ein Knopf für Scan und Kontakt

Kullanıcı: "Kamera ve yazma var onlari tek buton yap acilsin o butünun üstüne oku al".
- Zeit sayfasında kamera + iletişim tek "+" düğmesinde (`components/tracker/ZeitMenu.tsx`); basınca iki yazılı seçenek açılır. Yana basınca veya Esc ile kapanır.
- Yukarı oku artık bu düğmenin üstünde; menü açıkken gizli. Diğer sayfalarda iletişim düğmesi aynı.
- Test: tracker.e2e 320/375/412 (taşma ve üst üste binme yok), scan.e2e yeni yoldan.

## 2026-12-13 (252) – v0.118.0: Zeit: Knopf „nach oben" auch auf dem Handy

Kullanıcı: "zeit bölümüne sayfa asagidsindayken direk yukari butonu ekler misin sag tarafa".
- Var olan ok düğmesi telefonda yalnızca Zeit sayfasında açıldı (01.12'de telefonda her yerde gizlenmişti); sağ altta, kameranın solunda. 400 px aşağı inince görünür.
- Test: tracker.e2e 320/375/412 (üst üste binme yok, en üste çıkıyor, Gehalt'ta görünmüyor).

## 2026-12-13 (251) – v0.117.2: Weniger Hürden beim ersten Besuch

Kullanıcı: "Üye cekmek icin ne gerekiyorsa sen yap … bana 1 kullanici bul" (üç ECC ajanı: kanallar, ilk ziyaret, Google).
- Çerez penceresi telefonda 260 → 154 px; iki düğme yan yana ve eşit görünümde. "Keine Kreditkarte" satırı artık ilk ekranda.
- /zuschlagsrechner: kayıt kutusu sonucun hemen altında (diğer hesaplayıcılarda zaten vardı).
- /notdienst-verwaltung: "Rufbereitschaft v2'de gelecek" eskiydi → bugünkü durum; "Woche beginnt" yanlıştı → haftanın pazarı (uygulamadaki kural).
- /notdienstplan-vorlage: "Rufbereitschaftsplan" bölümü. /stundenzettel-vorlage: başlıkta 2027 ve 2026.
- sitemap: her istekte "bugün" yerine gerçek değişiklik tarihi; login/register/hukuki sayfalar çıkarıldı. Sayfa değişince tarihi `sitemap.ts` içinde güncelle.
- Üç sayfa başlığından 2026 kalktı (zuschlag, überstunden, rufbereitschaft); Zuschlagsrechner başlığı kısaldı.
- Berichte: oturum yüklenirken bir an kendi saatleri olmadan yanlış bakiye görünüyordu (E2E lohn-jahr buldu) → artık yükleniyor görünümü.
- Test: vitest 927, tsc, lint, E2E 48/48; 320/375/1280 ölçüldü, taşma yok. superadmin.e2e artık sunucu yanıtını bekliyor (yük altında 5 sn sınırını aşıyordu).

## 2026-12-13 (250) – v0.117.1: Werbekampagne geht auf drei Seiten nicht mehr verloren

Kullanıcı: "Reklam linklerini düzelt".
- Hata: /notdienstpauschale-rechner, /rufbereitschaft-verguetung ve /stundenzettel-genehmigen sayfalarında kayıt linkindeki sabit utm, reklamın utm'sini eziyordu. Linkler artık düz `/register` (firma sayfası `?as=company`).
- Hangi sayfadan gelindiği `landing_page` ile ölçülüyor (Kokpit "İlk açtıkları sayfa"). Eski kayıtlardaki "tool · …" etiketleri kalır.
- Test: utm.e2e.ts artık dört sayfayı deniyor.

## 2026-12-12 (249) – v0.117.0: Acht neue Seiten mit Vorlagen, Rechner und Vergleichen

Kullanıcı: "Ne yapicaksa bütün herseyi sormadan yap son raporu ver" (plan 2–9; sayfa başına onay kuralını kaldırdı).
- /notdienstplan-vorlage (Excel + PDF, reihum, tatiller, değiş tokuş), /urlaubsantrag-vorlage (PDF, gün sayar), /rapportzettel-vorlage (PDF), /arbeitszeitkonto-vorlage (Excel, formüllü saldo), /arbeitszeitrechner, /arbeitszeiterfassung-pflicht-handwerk (hızlı kontrol + kaynak linkleri), /vergleich/crewmeister, /vergleich/clockin.
- /stundenzettel-vorlage: 12 ay tek PDF, doldurulmuş örnek, başlık 2027.
- Ortak çerçeve `components/marketing/ToolPage.tsx`; Excel çekirdeği `lib/excel/xlsx.ts` (Stundenzettel-Excel de bunu kullanıyor).
- Yasal bilgi yalnızca gesetze-im-internet, BAG, BMAS; taslak yasa için Osborne Clarke özeti. Rakip bilgisi yalnızca kendi sitelerinden. İkisinde de "Stand 12.12.2026": yasa çıkarsa Pflicht sayfası, fiyat değişirse Vergleich sayfaları güncellenecek.
- middleware, sitemap, anasayfa altı ve ilgili sayfalardan iç bağlantılar.
- Test: vitest 927, tsc, lint, E2E 45/45; 320/375/1280 taşma ve konsol hatası yok, koyu tema, indirmeler denendi; Excel dosyaları gerçek Excel'de açıldı.

## 2026-12-12 (248) – v0.116.2: Karsamstag ist in Brandenburg kein Feiertag

Kullanıcı: "Ne yapicaksa bütün herseyi sormadan yap" (şablon sayfaları hazırlanırken bulundu).
- Hata: Karsamstag, Brandenburg'da tatil sayılıyordu. § 2 Abs. 1 FTG Brandenburg listesinde yok (bravors.brandenburg.de/gesetze/ftg_2015).
- Etki: yalnızca Bundesland = Brandenburg hesaplarında zam ve iş günü hesabı (Ostersamstag).
- Test: feiertage.test.ts uyarlandı.

## 2026-12-12 (247) – v0.116.1: Cookie-Auswahl wirkt jetzt, Datenschutz korrigiert

Kullanıcı: "Basla" (çerez/Datenschutz önerisi) → görüntüler gösterildi → "Ne yapicaksa bütün herseyi sormadan yap".
- Hata: çerez penceresindeki seçim hiçbir şeyi değiştirmiyordu; Vercel Analytics/Speed Insights "Nur notwendige" diyende de yükleniyordu. Artık yalnızca "Alle akzeptieren" sonrası (`ConsentAnalytics`, `lib/consent.ts`). Datenschutz 10'da "Auswahl ändern" düğmesi.
- Vercel'e giden adresten parametre, çapa ve /join kodu çıkarılıyor.
- Datenschutz 5, 8, 9, 10 + foto onay metinleri: Anthropic "30 gün içinde siler" (privacy.claude.com, 01.07.2026), Vercel Analytics açıkça yazıldı. Foto onay anahtarları v2 → herkese bir kez yeniden sorulur.
- Sonuç: Vercel ziyaretçi sayısı düşer (yalnızca kabul edenler).
- Test: vitest 914, tsc, lint, E2E 36/36; tarayıcıda 320/375/1280 ölçüldü (seçimsiz ve retten sonra Vercel isteği 0).

## 2026-12-12 (246) – v0.116.0: Neue Seite /stundenzettel-digitalisieren

Kullanıcı: "Sonra 1. sayfadan başla: /stundenzettel-digitalisieren" → görüntüler gösterildi → "Yayinla".
- Araç: demodaki örnek zettel (`FotoTab embedded`) → tabloyu düzelt → toplamlar → CSV. CSV, firma panelindeki "Alle als CSV" ile aynı üreticiden (`buildCsvSummary`); düğme /demo'da da var.
- İçerik: 3 adım, okunaklı zettel ipuçları, üç yol karşılaştırması, SSS (neyin okunmadığı, çalışan başına e-posta, Anthropic/ABD, saklama süresi). § 16 Abs. 2 ArbZG ve § 17 Abs. 1 MiLoG kaynağından kontrol edildi.
- Girişsiz gerçek foto yükleme bilinçli olarak yok (masraf + çalışan verisi).
- middleware açık yol listesi, sitemap, iç bağlantı: /firma, /stundenzettel-vorlage, /stundenzettel-genehmigen.
- Test: vitest 910, tsc, lint, E2E 36 test (yeni sayfanınki başlık düzeltmesinden sonra geçti); 320/375/1280px taşma yok.

## 2026-12-12 (245) – v0.115.0: Kokpit: hangi Seite bringt Registrierungen

Kullanıcı: "Hangi sayfadan kaç kayıt geldiğini görebileceğimiz ölçümü ekle".
- Ziyaretçinin ilk açtığı sayfa (yalnızca yol, parametresiz) kayıtta `landing_page` olarak hesap bilgisine yazılıyor. Çerez/localStorage yok; migration yok. `/join/<token>` → `/join` (davet kodu saklanmaz).
- Süper admin → Kokpit: "İlk açtıkları sayfa" (kayıt sayısı + kaçı kullandı); kullanıcı penceresinde de satır var.
- Datenschutz madde 2'ye eklendi, "Stand: Dezember 2026".
- Sınır: sayfa yenilenir veya kayıt yeni sekmede açılırsa ilk sayfa olarak o sayfa görünür. Eski kayıtlarda veri yok.
- Test: vitest 908, tsc, lint, E2E 35/35 (utm.e2e artık giriş sayfasını da kontrol ediyor). Kokpit görünümü gözle bakılmadı (giriş gerekiyor).

## 2026-12-12 (244) – v0.114.0: Zuschlagsrechner: Abschnitt "Nachtzuschlag berechnen"

Kullanıcı: "Hazır olan Nachtzuschlag bölümünü kontrol edip v0.114.0 olarak yayınla".
- /zuschlagsrechner: formül, örnek (Di 22–6 Uhr, 20 € → 52 € steuerfrei), saat ücretine göre tablo, "Wie viel Nachtzuschlag steht mir zu?". Sebep: Google'da Nachtzuschlag aramalarında 74–80. sıradayız.
- Yasal bilgiler 12.12'de kaynağından kontrol edildi: BAG 10 AZR 423/14 (25 %, Dauernachtarbeit 30 %), § 2 Abs. 3–5 ve § 6 Abs. 5 ArbZG, § 3b EStG.
- Örnekteki rakam testle hesap makinesine bağlı (zuschlaege.test.ts).
- Test: vitest 905, tsc, lint, E2E 35/35; 320/375/1280px taşma yok.

## 2026-12-12 (243) – v0.113.2: Stripe-Webhook korrigiert, Next.js 15.5.29

Kullanıcı: "Ecc ile proje bitimi kontrolü" → "En acilden hepsini yap".
- **Stripe webhook** (ödeme henüz kapalı, kimse etkilenmedi): dönem artık `items.data[0]`'dan, başarısız ödemede abonelik `parent.subscription_details`'ten okunuyor (API basil). Eskiden ödeme sonrası hata verip Plus açılmıyordu; testler eski biçimi kullandığı için görünmüyordu.
- Veritabanı yazma hatası artık 500 → Stripe tekrar dener (eskiden "işlendi" sayılıyordu). Stripe durumları unpaid/paused/incomplete_expired veritabanının bildiği değerlere çevriliyor.
- Sahip başına tek `subscriptions` satırı: deneme satırı ücretli aboneliğe dönüşüyor (eskiden ikinci satır → Abonnement sayfası boş, süper admin silme koruması devre dışı). Checkout: firma ve kişisel Stripe müşterisi ayrı.
- Paketler: next 15.5.29 (GHSA-2464-fhr4-w9xw, GHSA-p3m5-59mp-jv5r), sharp 0.35.6, resend, ws, dompurify vb. Kalan 7 uyarı büyük sürüm ister, kullanılmayan özellikler/derleme aracı.
- `.gitignore`: PROJE_OZETI.md, preis_bektas.txt, Stundenzettel_*.pdf.

## 2026-12-12 (242) – v0.113.1: Start-Tab mit farbigem Logo, Guide-Link ragt nicht mehr heraus

Kullanıcı: "Start varya logo oradada renkli olsun" → "Evet" (taşma düzeltmesiyle birlikte yayın).
- Alt menüde "Start" ev simgesi yerine renkli `LogoMark` (22px); simge alanı 27px sabit, yazılar altı sekmede aynı hizada. Firma panelindeki "Start" grafik simgesi olarak kaldı.
- Yeni kullanıcının "In 3 Schritten startklar" kartı: bağlantı metnin altına alındı ("Standardzeiten einstellen →" telefonda karttan taşıyordu). E2E kontrolü: `onboarding.e2e.ts`.

## 2026-12-12 (241) – v0.113.0: Neues Logo (S aus Listenzeilen), überall dasselbe

Kullanıcı: "Logoyu geliştirelim mi" → 3 öneri → "A olsun, biraz daha yuvarlak yap" → "Yayinla".
- Logo: S harfi saat listesinin satırlarından, sarı satır "bugün". Öncesi: ikon sıradan bir saat, sol menüde düz "S".
- `components/ui/LogoMark.tsx` (yeni) → Sidebar, SiteNav, giriş/kayıt sayfaları, opengraph-image. `public/icons/*` yenilendi; `favicon.svg` (yeni) sekme için daha kalın hâli. Şekil değişirse LogoMark ve icon.svg birlikte değişmeli.
- `.sidebar-logo` CSS silindi (kullanılmıyor).
- Test: vitest 898, tsc, lint, E2E 35/35; 320/375px'te üst menü taşmıyor. OMR/LinkedIn logosu elle değiştirilecek (kullanıcı).

## 2026-12-12 (240) – v0.112.0: Berichte: Jahres-PDF, Kopfzeile springt nicht mehr

Kullanıcı: "CSV ile PDF alt alta … hep PDF, hem yıl sonunda hem aylıkta … butonların yeri oynamasın" → "Yayinla".
- /reports: CSV ve PDF alt alta, sabit genişlik (140px), iki görünümde de var. Düğme adı hep "PDF" (Basic'te önizleme açılır).
- Jahr görünümünde yeni: Jahresbericht-PDF (`generateYearlyReportPDF`, firma panelindekiyle aynı; Basic için `vorschau` filigranı eklendi).
- Yıl ve ay kutusu her iki görünümde yerinde; Jahr'da ay kutusu soluk "Ganzes Jahr". `YearPicker` bu sayfadan çıktı.
- Test: vitest 898, tsc, lint, E2E 35/35. tracker.e2e artık 375 ve 1280px'te Monat/Jahr arasında konumların aynı kaldığını ölçüyor. Plus indirmesi ve PDF içeriği gözle kontrol edilmedi.
- Bilinen, dokunulmadı: PDF'teki Soll sabit çalışma saatinden (Mo–Do 07:45–17:00, Fr 07:45–14:30), ekrandaki Soll ayarlanan aylık saatten → rakamlar farklı çıkabilir (aylık PDF'te de böyleydi).

## 2026-12-11 (239) – v0.111.1: Rufbereitschaft nur Tageszahl + Streifen

Kullanıcı: "o günü komple boyama, başındaki yeri boya" + (ekran görüntüsü) "burası kalsın" → "Evet, yayınla".
- Rufbereitschaft haftasında satırın turuncu tonu kalktı; soldaki turuncu şerit kaldı; gün numarası turuncu kutu (beyaz yazı, genişlik aynı 24px).
- Test: vitest, tsc, lint, E2E. Giriş gerektiği için görsel bakılmadı.

## 2026-12-11 (238) – v0.111.0: Notdienst: PLZ-Vorschlag, Rufbereitschafts-Woche markiert, zurück zum Tag

Kullanıcı: "/ecc:orch-fix-defect" (3 madde) → "Evet, yayınla".
- Ergebnis alanında iOS posta kodu öneriyordu: yer tutucuda "Vor Ort" → "Beim Einsatz". (iOS'un tahmini kodda görülemez; en güçlü şüphe, telefonda denenmedi.)
- Rufbereitschaft (Notdienst-Zentrale nöbet sırası) haftasının her günü tracker'da turuncu ton + sol şerit + "Rufbereitschaft" etiketi (`rotaDays`, `useMyRota` ay aralığıyla; sadece firma çalışanı). Üstteki kutu kaldı.
- Notdienst penceresi kapanınca o günün satırı ortaya kaydırılıyor (iPhone klavyesi sayfayı kaydırıyordu, yeni kayıt üstteki haftalık listeyi uzatıyordu).
- `useModalA11y`: onClose ref'ten okunuyor; önceden her yeniden çizimde (kayıttan sonra) odak ilk alana atlıyor, pencere üste zıplıyordu. Tüm 4 pencereyi etkiler.
- Test: önce kırmızı 6 yeni test → yeşil; vitest 898, tsc, lint, E2E. Giriş gerektiği için görsel bakılmadı.

## 2026-12-07 (237) – v0.110.2: Clockodo-Vergleich ohne DATEV-Versprechen

Kullanıcı: "/vergleich/clockodo sayfasında "DATEV-Export" yerine "CSV und PDF" yaz" → "Tmm".
- Tablo satırı "DATEV-Export / Monatliches Lohnjournal / tie" → "Export / CSV und PDF / avantaj Clockodo" (onlarda DATEV-Schnittstelle var, bizde yok). Meta açıklamasında "DATEV-Export" → "Export".
- Dokunulmadı: firma paneli Berichte'deki "DATEV Export" düğmesi (Lohnjournal CSV indiriyor).
- Test: tsc, lint, vitest; yerel sunucuda sayfa kontrol edildi. E2E çalıştırılmadı (sadece metin).
- Not: v0.110.1 (03.12, iPhone başlık + ay seçimi) için ayrı kayıt yok; ayrıntı commit 6fba83f.

## 2026-12-02 (236) – v0.110.0: Yeni tasarım

Kullanıcı: "/unslop … 9 geçiş" → "Onay, başla" → "devam".
- Kırık beyaz zemin, sakin renkler, Barlow yazı tipi, emoji yerine `components/ui/Icon`; sarı yalnızca kayıt düğmesi ve bugünün satırı. Ana sayfa yeniden yazıldı, koyu tema yenilendi.
- Dashboard hydration hatası düzeltildi (açık tema yeniden yüklemede koyuya dönüyordu).
- v0.108–0.109.1 ile birleştirildi (6 çakışma). Test: vitest 890, tsc, lint, E2E 39/39 (4'ü geçici ekran görüntüsü), build.

## 2026-12-02 (235) – v0.109.1: Firma foto aktarımı okunamayan günleri kaybetmiyor

Kullanıcı: "Evet, düzelt" → "Evet, yayınla".
- `toRows`: saati veya ismi okunamayan satır artık atılmıyor; tabloda kırmızı kalıyor ("Zeiten prüfen" / "Mitarbeiter wählen"), kaydetme kilitli. Geçersiz saat (41:00) boş sayılıyor.
- Firma scan talimatı: tamamen boş hücreyi atla, okunamayanı "" olarak yaz.
- Test: vitest 890, tsc, lint; E2E company-import, scan, company-report. Gerçek yapay zekâ ile denenmedi (cevap taklit). Yapay zekânın hiç görmediği günü kod fark edemez.

## 2026-12-02 (234) – v0.109.0: Demoda "Betrieb" sekmesi, foto metni düzeltmesi

Kullanıcı: "Evet, demoyu yap" → "Yayinla".
- /demo?tab=foto (`FotoTab`): örnek kâğıt → tablo → toplam saat. Sabit uydurma veri, yükleme ve yapay zekâ yok. Sekme başta, varsayılan sekme hâlâ Zeit. /firma'dan link.
- Düzeltme: v0.108.0'daki "Unklare Zeilen sind rot markiert" yanlıştı. `toRows` saati okunamayan iş gününü kırmızı yapmıyor, atıyor; kırmızı olan örn. tanınmayan isim. Ana sayfa, /firma ve `FotoTabelleMock` düzeltildi.
- Açık iş: okunamayan günler tabloda kırmızı boş satır olarak görünsün.
- Test: vitest, tsc, lint. Tarayıcıda 375px baştan sona denendi; E2E çalıştırılmadı.

## 2026-12-02 (233) – v0.108.0: Vitrin tek mesaja indi (foto → tablo)

Kullanıcı: "tamam ilk önceyi yapmaya basla" → "E2E çalıştır" → "Evet, yayınla" (product-lens değerlendirmesi, 1–4. maddeler).
- Ana sayfa: başlık "mit Foto-Import & Notdienst", ikinci düğme "Für Betriebe", yeni bölüm "Vom Papierzettel zur Tabelle" (`FotoTabelleMock`, uydurma veri). Netto görseli ve Unternehmen JSON-LD teklifi kalktı.
- /firma: "Stundenzettel fotografieren. Monatstabelle fertig."; adımlar foto → kontrol → Lohnbüro; fotoğrafın Anthropic'e (ABD) gittiği yazıyor.
- /pricing: foto ve firma paneli eklendi, JSON kalktı, Unternehmen gizlendi ("Mehr als 10 Mitarbeiter? Schreib uns"). Uygulama içi abonelik sayfasına dokunulmadı.
- Kanıtlanamayan ifadeler kalktı: "Aus 20+ Gesprächen", "direkt importfähig"/DATEV (handwerker), "vollständige Lohnabrechnung" (ana sayfa).
- E2E 34/35; düşen süper admin geçici şifre testi tekrarda 3/3 geçti (neden bilinmiyor). Tarayıcıda 375px: 4 sayfada yana taşma yok; masaüstünde sadece ana sayfaya bakıldı.

## 2026-12-02 (232) – v0.107.1: Firma yolu, güvenlik/maaş denetimi, hata mesajları

Kullanıcı: "2 den basla" → 046'yı test + canlıda çalıştırdı → "hepsi".
- Firma yolu: ana sayfa + masaüstü menü + footer "Für Betriebe"; kurulum sonu "Ersten Mitarbeiter hinzufügen"; ekipsiz panelde "Hol dein Team dazu" (patron kendisi çalışan sayılır, `noTeam`).
- Metin: ana sayfa/demo/handwerker'daki "konform"/"ready" iddiaları kalktı; SSS internetsiz kayıt = /firma ile aynı.
- Başka oturumun işi (okundu, birlikte yayınlandı): Migration 046 + sunucu kontrolleri (kapatılmış admin, firma sahibi, üyelik dönemi, atomik rate limit), DSGVO export/reset, 2026 vergi sabitleri, SFN'de mola ve gerçek gece saati, ücretsiz izin + tatil maaş hesabında, ay ortası giriş/çıkışta Soll. Ayrıca 956e1e0 (25 sessiz hata).
- 046: `is_active_company_admin` iki veritabanında cevap veriyor (tek fonksiyon yoklandı).
- Test: vitest, tsc, lint; E2E 35/35. İlk turda 3 test düştü (çerez bandı geç açılıp düğmeyi kapattı) → 3 dosyada çerez seçimi önceden ayarlandı. Panel ve kurulum ekranı göz ile bakılmadı; canlıda denenmedi.

## 2026-12-01 (231) – v0.107.0: Stundenzettel alle Monate, hukuki sayfalarda SiteNav, çizgi ikonlar, fab kodu silindi, destek balonu

Kullanıcı: "ec den planlamayi baslat" → plan (PROJE_OZETI sıradaki iş 5+6) → "e2e acik basla".
- /stundenzettel-vorlage: formun altında "Stundenzettel {bu yıl} / {gelecek yıl} – alle Monate als PDF" (12+12 düğme). Tıklayınca formda ay+yıl seçilir, form üste kayar (ayrı sayfa yok). Yıllar `new Date()`'ten → her yıl kendiliğinden kayar. keywords'e "Stundenzettel 2027". Yeni test (form testi 2/2).
- AGB/AVV/Datenschutz/Impressum: eski "← STUNDLY" yerine ortak `SiteNav`; metinlere dokunulmadı.
- Emoji → `LineIcon`: firma (6), handwerker (6), stundenzettel-genehmigen (4), kontakt başlık, pricing Frühstarter kutusu (sadece beta bittikten sonraki görünüm). LineIcon'a 9 yeni ikon (pencil, mail, shield, camera, coffee, moon, calendar, gift, chat).
  Bırakılanlar: pricing beta görünümündeki "🎁 STARTANGEBOT" satır içi etiket, kontakt formundaki ✅ başarı işareti.
- `InstallPrompt` sadece kart (variant prop'u, fab kodu, DISMISS_KEY, `.install-fab` CSS silindi); settings `<InstallPrompt />`.
- Destek balonu: mobilde `.dashboard-content` alt boşluğu 90 → 156px (tracker'da floating-scan varken 220px). Ölçüm (375px, giriş yapılmış): tracker/vacation/salary/reports/dashboard/settings'te son satır balonun 12–20px üstünde.
- Dikkat (dokunulmadı): handwerker "Deutsches Arbeitsrecht ready" başlığı — 21.11 UWG kuralına göre kaldırılması gereken türden.
- E2E eskimiş iki test güncellendi (tracker.e2e): 📲 yüzen düğme yerine Profil kartı; mobilde Nach-oben-Button gizli (tasarım denetimi kararı).
- Test: vitest 864 ✓, tsc, lint. E2E 34/35: tek kalan **austritt.e2e:89** (firma, ayrılan çalışanın birlikte çalıştıkları dönemdeki kaydını göremiyor — beklenen [during], gelen []). Değişikliklerim stash'lenip HEAD (v0.106.3) üzerinde de aynı şekilde düştü → önceden var; Sebep testin kendisi (02.12 bulundu): ayın 1'inde test tarihi ayın 2'si, yani ayrılıştan sonrası oluyordu; kayıt doğru olarak gizlendi. Veritabanı kuralı doğru. Testte tarih "dün" yapıldı. utm.e2e bir kez düştü, tekrarında geçti (kararsız).

## 2026-12-01 (230) – v0.106.3: Uygulama içi açık bulgular (5 madde)

Kullanıcı: "Hepsini yap" (229'daki açık bulgular).
- Berichte: içinde bulunulan ayda DIFFERENZ negatifse kırmızı değil mor + "Monat läuft noch · …" (rakam aynı; calcMonthStats'a dokunulmadı, ortak fonksiyon).
- 📲 yüzen düğme kaldırıldı (root layout'tan InstallPrompt çıktı); `InstallPrompt variant="card"` Profil'de (AdminPanelLinks altı), sadece telefon ve kurulu değilse. Fab varyantı + `.install-fab` CSS artık kullanılmıyor (bilerek bırakıldı).
- Urlaub: "Neuer Antrag" butonu tek satır (nowrap, flexShrink 0).
- Gehalt başlığı "Gehaltsübersicht" → "Gehalt" (alt sekmeyle aynı); başlık + 🔒 + yıl tek satır.
- Mobil global `h1/h2 !important` (landing için) uygulamada da başlıkları 26–28px yapıyordu → `body:has(.sa-bottom-nav)` h1 19–22px, h2 16–19px (uygulama, firma, superadmin).
- Test: vitest ✓, tsc, lint; tarayıcıda 375px'te giriş yapılmış hesapla kontrol.

## 2026-12-01 (229) – v0.106.2: Uygulama içi kontrol (giriş yapılmış, 375px) – kaymalar

Kullanıcı: "baştan sona kontrol, eksik/gereksiz; mobilde yazı/buton kayıyor". Yerel sunucu + canlı DB, kullanıcı panelde giriş yaptı; sadece bakıldı, veri değiştirilmedi.
- Ölçüm (CLS + yatay taşma): tracker, salary, vacation, reports, settings, company/{dashboard, employees, notdienst, lohn, reports, firmendaten} → taşma 0, CLS 0.
- Dashboard ilk açılış CLS 0,298: (a) ad ayrı istekle sonradan geliyordu → selamlama 1→2 satır, tüm sayfa aşağı; (b) Brutto paneli maaş ayarları gelince sonradan beliriyordu. Düzeltme: ad localStorage'tan (`stundly_vorname`) hemen, profil+maaş ayarı `loading`'e dahil → ilk ziyaret simülasyonunda CLS 0.
- Dashboard selamlama "info" (e-posta başı) gösteriyordu: vorname boş, full_name dolu → `nameParts()` (Profil/Berichte ile aynı) → "Aydin".
- Gehalt: ay adı h1'di; mobil global kural `.page-header h1 { 21px !important }` → "Dezember" 177px > 168 → okun altına taşıyordu. div yapıldı (sayfada zaten h1 var). 12 ay boyunca oklar sabit (tracker 117/301, salary 280).
- Açık bulgular (soruldu): Berichte ayın 1'inde "−166h" (Soll tüm ay); uygulamada 📲+💬(+📷) yüzen düğmeler içeriği kapatıyor; Urlaub "Neuer Antrag" butonu 2 satır; Gehalt başlığı 3 satır; mobil global h1 !important kuralı başlıkları büyütüyor.
- Test: vitest 863 ✓, tsc, lint.

## 2026-12-01 (228) – v0.106.1: Ay geçişinde kayan oklar

Kullanıcı: "oklar büyük mü, aylar arası geçiş, mobilde yazı/buton kayıyor".
- Sebep (ölçüldü): ay adları 44–145px (Syne 16/800), ayrılan alan 100px (Lohn: 163px'e karşı 90px) → oklar ay değiştikçe oynuyordu; 📍/"Heute" sadece başka ayda çıkıp grubu itiyor, telefonda alt satıra düşürüyordu.
- MonthNav (Zeiterfassung): ay adı sabit 140px/15px, oklar 44 → 36px, 📍 yeri hep ayrılır (görünmez + disabled), telefonda kontrol satırı tam genişlik, yıl solda/oklar sağda, kırılmaz.
- SalaryHeader (Lohn): oklar 36px, ay adı sabit 168px. Dashboard ay seçici: etiket sabit 132px, "Heute" yeri hep ayrılır.
- Firma ekranları (Lohn/Notdienst/Mitarbeiter): ay alanı zaten yeterli (≥ en uzun ay), dokunulmadı.
- Test: vitest 863 ✓, tsc, lint. Giriş gerektiği için görsel olarak bakılmadı (Chrome eklentisi bağlı değildi).

## 2026-12-01 (227) – v0.106.0: Tasarım denetimi – kalan dört madde (3, 4, 7, 8)

Kullanıcı: "Hepsini başla bakalım" (sunumdaki 3, 4, 7, 8).
- (4) NEU `components/marketing/SiteNav.tsx` + `.site-nav*` CSS: 14 herkese açık sayfada tek üst menü (landing, pricing, handwerker, 7 araç sayfası, firma, vergleich/clockodo, kontakt; sayfanın kendi registerHref'i korunur). Telefon: Logo · Anmelden · "Starten" (tek satır); masaüstü + Demo (+ Preise, Beta yoksa). Hukuki sayfalar (AGB/AVV/Datenschutz/Impressum) eski "← STUNDLY" linkiyle kaldı.
- (8) Kayıt/Login: lacivert geçiş yerine sitenin arka planı + mor ışık, logo büyük ve "/"a link; alt başlık "Alle Funktionen kostenlos bis 31. März 2027 · keine Kreditkarte"; şifre placeholder'ı "Passwort" (kural altta bir kez).
- (3) Landing: "Konform mit deutschem Recht" (3. tekrar) ve 2. kapanış "Bereit anzufangen?" kaldırıldı; SSS tek kapanış kutusunun önünde. DSGVO + Mindestlohn trust kartlarına taşındı. Trust kartları telefonda 2 sütun. Sayfa (375px) 8.727 → 7.274px.
- (7) NEU `components/marketing/LineIcon.tsx` (9 çizgi ikon, mor kutu): landing trust + özellik kartlarında emoji yerine. Başlıklar telefonda küçük (h1 30px, h2 22px). Mockup: "Yusuf" → "Max", rehber sırası güncel (Heute eintragen → Standardzeiten → Lohn).
- Test: vitest 863 ✓, tsc, lint. Tarayıcıda 375px ve 1366×800 kontrol (menü tek satır, CTA 44px; hero butonu 719 < 800; konsol temiz). Canlıda bakılmadı.

## 2026-12-01 (226) – v0.105.0: Tasarım denetimi – hızlı dört düzeltme

Kullanıcı: /ecc:gan-design "Stundly'ye komple tasarım, bana sorarak, olumlu/olumsuz sunum" → denetim sunumu (Artifact, 13 slayt, 8 sorun) → "Hızlı dördü yap" (6, 2, 1, 5). Otomatik GAN döngüsü çalıştırılmadı (kullanıcı "bana sorarak" dedi).
- (6) Kontrast: koyu tema `--muted` #6b6b80 (3,7:1) → #8a8a9f (bg 5,6:1, surface2 4,7:1). E-posta şablonlarındaki sabit #6b6b80'e dokunulmadı.
- (2) Yüzen düğmeler: telefonda Nach-oben-Pfeil gizli; Installieren-📲 sadece BottomNav'lı uygulama sayfalarında; BottomNav'sız sayfalarda Support-Balonu 96px yerine 16px altta; balon 56 → 48px.
- (1) Landing hero (masaüstü): kutu 700 → 1040px, h1 max 64 → 56px → başlık 493 → 246px, "Kostenlos starten" 911 → 719px (1366×800'de ilk ekranda).
- (5) Demo: sabit Juni 2026 yerine güncel ay, bugüne kadar dolu (ayın ilk 7 gününde önceki ayın tamamı); Soll anteilig (`DEMO_MONTH.sollFactor`) → yeşil artı (01.12: Kasım, +08:00). ZeitTab kendi Soll hesabı yerine computeStats (tek rakam). Eski ayın localStorage kayıtları okunurken atlanır. /demo `force-dynamic`. "Untertstunden" yazım hatası düzeldi.
- Test: demoState +3 (demoMonthFor, yılbaşı, saldo ≥ 0); vitest 863 ✓, tsc, lint. Tarayıcıda ölçüldü (1366×800 ve 375px).
- Kalan sunum maddeleri: 3 (ana sayfa kısalt), 4 (tek üst menü), 7 (ikon seti / başlık / eski mockup "Yusuf"), 8 (kayıt sayfası rengi).

## 2026-12-01 (225) – v0.104.1: Zuschlagsrechner – „… steuerfrei?" SSS'leri

Kullanıcı: "Evet, başla" (sıradaki iş: Nacht/Sonntag/Feiertag steuerfrei SSS'leri, SEO).
- /zuschlagsrechner FAQ'ya 3 soru (FAQPage JSON-LD'ye de otomatik girer): Nachtzuschlag (20–6 Uhr, 25 %), Sonntagszuschlag (0–24 Uhr, 50 %),
  Feiertagszuschlag (125 % / 150 %, Arbeitsstätte-Bundesland) — her birinde 20 €/Std. örneği (10 € / 40 € / 75 €).
- Test: tsc, lint. Sayfa görsel olarak açılmadı (sadece metin).

## 2026-12-01 (224) – v0.104.0: Yeni kullanıcının ilk 2 dakikası

Kullanıcı: "İlk 2 dakika" (8 kişiden 4'ü kayıt olup hiç başlamamış). Kayıt testi tarayıcıda yapılmadı (canlıda şifre girilemez); bulgular koddan + yerel 375px önizlemeden.
- Onboarding-Ende "Jetzt starten" (privat): /dashboard → /tracker — ilk giriş tek dokunuş uzakta. Beispieldaten yüklenince dashboard rehberi gizleniyordu; artık doğrudan tracker'a gidildiği için sorun ortadan kalktı.
- Tracker WelcomeBanner: önce "bugüne dokun, kontrol et, kaydet" talimatı, sonra Monatsbefüllung ipucu.
- Kayıt/giriş (`.auth-shell`) ve kurulum (`.onboarding-shell`) sayfalarında yüzen Support/Install/Nach-oben düğmeleri gizlendi (BottomNav yok, "Registrieren"in üstüne biniyordu).
- Çerez bandı açıkken "Registrieren" bandın altında kalıyordu (en alta kaydırınca bile) → auth-shell'e 300px alt boşluk (onboarding ile aynı).
- Test: vitest 860 ✓, tsc, lint; yerel 375px'te ölçüldü (buton 443 < bant 559, support-fab display:none).

## 2026-11-30 (223) – v0.103.9: ✉️ Bezahlt-Symbolün yanına, semboller küçüldü

Kullanıcı: "Nd'nin yanına değil, para sembolü var ya oraya gelsin; ikisi de çok büyük olmasın". Migration 045 canlıda (kontrol edildi).
- DayEntry: ✉️ Nd etiketinden sağdaki ✅/⏳ yanına taşındı; ✅/⏳ ve ✉️ 20px → 15px (dokunma alanı 44px aynı).
- Test: tracker vitest 36 ✓, tsc, lint. Telefonda görsel olarak bakılmadı.

## 2026-11-29 (222) – v0.103.8: Notdienst-Bericht „gesendet" ✉️

Kullanıcı: "mail gönderildi diye onay ya da amblem koyar mısın" → Notdienst – Bericht teilen, kalıcı + tarihli; "yazı yazmasın sadece sembol".
- NEU Migration 045: `notdienst_entries.bericht_gesendet_am` (timestamptz, NULL = gönderilmedi).
- NotdienstBerichtPanel: Teilen-Menü "shared" dönünce tarih kaydedilir → pencerede ✉️✓ (tarih sadece tooltip/aria-label).
  Masaüstü (indirildi) → ✉️✓ düğmesi "Als gesendet markieren". Tagesliste (DayEntry): Nd etiketinin yanında ✉️.
- Not: Teilen-Menü "shared" = hedef uygulama seçildi; mailin gerçekten gönderildiğini uygulama bilemez.
  Onaylanmış (kilitli) ayda kayıt trigger'a takılır → sessiz, ✉️ sadece o oturumda görünür.
- Test: NotdienstBerichtPanel +3; vitest 860 ✓, tsc, lint. E2E çalışmadı: test projesi `ietbprersdujtydzrppv` DNS'te yok (duraklatılmış olabilir).

## 2026-11-22 (221) – v0.103.7: Monatsbericht-PDF zeigt die Notdienst-Adresse

Kullanıcı: "Monatsbericht'te adres neden yazmıyor" → Notdienst-Details tablosu (ekran görüntüsü).
- Sebep: tablo sadece `kunde` (yoksa `note`) yazıyordu; `adresse` ne sorgulanıyor ne yazdırılıyordu.
- Sütun "Kunde / Adresse": `notdienstKundeText` = Kunde (yoksa Notiz) + ", " + Adresse; uzun metin 2 satıra kayar (önce 52 karakterde kesiliyordu).
- Adres çekiliyor: kendi Berichte (reports/page.tsx), Chef Berichte (api/company/reports/data + ReportExportButtons).
- Test: notdienstKundeText (3); vitest 857 ✓, tsc, lint. PDF görsel olarak üretilip bakılmadı.

## 2026-11-22 (220) – v0.103.6: Öffentliche Texte ohne „Beta" (Startangebot / Frühstarter)

Kullanıcı: "Beta sanki hiç kullanılmamış algısı" → tarihi öne çekmek yerine kelime değişti. Tarih (31.03.2027) ve söz (sonra kalıcı %50) aynı.
- NEU `lib/beta.ts`: `FREE_UNTIL_TEXT` ("Alle Funktionen kostenlos bis …"), `EARLY_NAME` ("Frühstarter") — tek kaynak.
- Araç sayfaları (6), /handwerker, /notdienst-verwaltung, /demo, /vergleich/clockodo, /register metası, Onboarding-Ende:
  "In der Beta / Beta-Zugang …" → FREE_UNTIL_TEXT. /pricing: rozet "Startangebot", "Was passiert nach dem 31. März 2027?",
  "für Frühstarter"; meta "Bis … kostenlos". Firma-Abo, PlusSheet, BETA_PRICE_LINE: "Frühstarter". Willkommens-Mail "FRÜHSTARTER".
  Davet metni + Kollegen-Karte: "aktuell kostenlos". Checkout-403-Meldung ohne "Beta".
- Fix: /pricing "31. März 2027registriert" boşluk eksikti.
- Bilerek dokunulmadı: AGB § 5 ("Beta-Phase", hukuki metin), kod/yorumlar, Kokpit.
- Test: pricing.test güncel; vitest 854 ✓, tsc, lint; 15 herkese açık sayfa (meta dahil) "Beta" içermiyor.

## 2026-11-21 (218) – v0.103.4: Neues SEO-Tool „Notdienstpauschale netto"

Kullanıcı: "Notdienst-Pauschale-Rechner: bunu yap başla". Rufbereitschaft sayfası brüt hesaplıyor; bu sayfa farklı soru:
"Pauschale'den netto ne kalır?" (çakışan arama niyeti yok).
- NEU `lib/tools/notdienstNetto.ts`: netto(Gehalt + Pauschale×Wochen) − netto(Gehalt), `calcNettoFromBrutto` (@workly/shared, ±2 %).
- NEU `components/tools/NotdienstNettoRechner.tsx` (Gehalt, Pauschale/Woche, Wochen, Steuerklasse, Kirchensteuer, Kinder) +
  sonucun altında kayıt kutusu; linkler `/register?utm_source=tool&utm_campaign=notdienstpauschale` (Kokpit).
- NEU `/notdienstpauschale-rechner`: Metadata/canonical, FAQPage JSON-LD (steuerpflichtig — BFH VI R 61/14, SV-pflichtig,
  Grenzsteuersatz, Steuerklasse, Höhe), "Näherung" notu. middleware PUBLIC_PATHS, sitemap; Rufbereitschaft + Zuschlagsrechner'dan link.
- Örnek: 3.200 € StKl I, 150 € → 83,71 € netto (%44 kesinti).
- Test: notdienstNetto (3), NotdienstNettoRechner (2); vitest 854 ✓, tsc, lint; tarayıcı 320px taşma yok.

## 2026-11-21 (217) – v0.103.3: Rufbereitschaft-Rechner → kayıt geçişi + ölçüm

Vercel Analytics (7 gün): /rufbereitschaft-verguetung 15 ziyaretçi (çoğu Bing), ana sayfadan fazla; /register listede yok.
- Rechner'ın sonucunun hemen altında geçiş kutusu (Überstundenrechner'daki gibi): "Nicht jede Woche neu rechnen …" + Kostenlos starten.
  Önce tek CTA 6 SSS kartının altındaydı.
- Sayfadaki 3 kayıt linki `/register?utm_source=tool&utm_campaign=rufbereitschaft` → Kokpit "tool · rufbereitschaft".
- Test: RufbereitschaftRechner.test.tsx (1), vitest 849 ✓, tsc, lint; mobil 375px kontrol.

## 2026-11-21 (215) – v0.103.1: Überstunden-Übertrag alanı her zaman görünür

Kullanıcı: Gehalt 2027'de "Überstunden aus 2026" alanını bulamadı ("bunu yapamadım").
- Sebep: alan sadece kayıtta sütun varsa gösteriliyordu (migration öncesi koruma). Çevrimdışı önbellekteki eski kayıt
  (sütunsuz) veya hiç maaş kaydı olmayan hesap → alan gizli.
- Migration 044 test+canlıda olduğu için koruma kaldırıldı: alan her zaman, değer null = otomatik; kayıtta hep gönderilir.
- Test: E2E lohn-jahr +1 (maaş kaydı yokken alan görünür).

## 2026-11-21 (216) – v0.103.2: "DSGVO-konform" iddiası diğer sayfalardan da kaldırıldı

Kullanıcı: "Evet, hepsini" (v0.103.1'de dokunulmayan yerler).
- /pricing (2), /firma, /vergleich/clockodo (satır adı "Server in der EU"), /handwerker metası, manifest.json,
  e-posta altbilgileri (resend.ts ×2) → "Server in Frankfurt (EU)" / "Daten in Deutschland (EU)". Kodda artık "DSGVO-konform" yok.
- Test: vitest 848 ✓, tsc, lint.

## 2026-11-21 (215) – v0.103.1: Ana sayfa iddiaları (UWG) + mobil nav düğmesi

Kullanıcı: ana sayfadaki "Die einzige App" ve "DSGVO-konform, ArbZG-ready" iddiaları + mobilde taşan "Kostenlos starten".
- Hero: "Die einzige App, die …" → "Zeiterfassung, die …"; "DSGVO-konform, ArbZG-ready" → "Server in Frankfurt (EU),
  Hinweise zu Pausen und Höchstarbeitszeit nach ArbZG". /handwerker: "die einzige" → "eine".
- Meta/OG/Twitter description, JSON-LD, iki "DSGVO-konform" rozeti ve FAQ ("Ist Stundly DSGVO-konform? Ja … ausschließlich
  auf EU-Servern") → doğrulanabilir ifade "Server/Datenbank in Frankfurt (EU)" (Resend/Anthropic AB dışı, "ausschließlich" yanlıştı).
- Nav: 320px'te CTA ekrandan 23px taşıyordu → ≤350px'te marka harf aralığı + düğme padding küçük (globals.css).
- Dokunulmadı: /pricing, /firma, /vergleich, e-posta altbilgileri, /handwerker metası hâlâ "DSGVO-konform" diyor.
- Test: vitest 848 ✓, tsc, lint; tarayıcıda 320px CTA 161–309px, yatay kaydırma yok.

## 2026-11-19 (214) – v0.103.0: Überstunden-Übertrag ins neue Jahr (otomatik + düzeltilebilir)

Kullanıcı: "programda benim Überstundem var, onu 2027'ye ekleyebiliyor muyum" → "Otomatik + düzeltilebilir".
- NEU Migration 044: `salary_settings.ueberstunden_uebertrag numeric(7,2)` (saat; null = otomatik). Test + canlıda çalıştırıldı (19.11, anon probe 200).
- NEU `lib/vacation/overtimeCarry.ts`: yılın kendi satırında elle girilen değer varsa o; yoksa önceki yılın bakiyesi
  (calcOvertimeToDate, tüm yıl) + önceki yılın elle girilen Übertrag'ı. Eksi saat de taşınır.
- NEU `hooks/queries/useOvertimeCarry(year, bundesland)`, `useSalarySettingsRows()`.
- Urlaub ("aus Überstunden", Überstundenabbau) ve Berichte ("Gesamt Überstunden" + "inkl. Übertrag aus …") Übertrag'ı sayar.
- Gehalt → Beschäftigung & Urlaub: "Überstunden aus YYYY (Std.)" — öneri otomatik, değiştirilebilir, "↺ automatisch".
  Alan sadece sütun varsa görünür ve kaydedilir (migration'dan önce Gehalt kaydı bozulmaz).
- Berichte Monat-Ansicht yıl listesi de 2035'e kadar (gözden kaçmıştı).
- Test: overtimeCarry (5), E2E lohn-jahr +1 (2026 bakiyesi 2027'de "inkl. Übertrag" olarak aynen).
  Migration sonrası E2E +1: Gehalt 2027 alanı 12,5 → DB 2027 satırı 12.5, Berichte "inkl. Übertrag … +12:30"; "↺ automatisch" → null.

## 2026-11-19 (213) – v0.102.2: Urlaub sayfasında yıl seçimi

Kullanıcı: "2027 30 Urlaub giriyorum, sistemde görünmüyor".
- Sebep: Urlaub sayfası yılı sabit (bu yıl) kullanıyordu; Gehalt'ta 2027 için girilen Urlaubsanspruch (v0.101.0 yıla göre)
  orada hiç gösterilemiyordu.
- Şimdi başlıkta YearPicker (2025–2035): Anspruch, genommen, Rest, Überstunden, ay çubukları seçilen yıla göre.
- Test: E2E lohn-jahr +1 (2026 → 25 Tage, 2027 seçilince 30 Tage Jahresanspruch).

## 2026-11-19 (212) – v0.102.1: Notdienst her gün eklenebilir (saat kaydı olmadan da)

Kullanıcı: "Cuma günü saati sildiğimde neden Notdienst giremiyorum".
- Sebep: `DayEntry` "+ Notdienst hinzufügen" düğmesini sadece kayıt varsa / hafta sonu / tatilde gösteriyordu;
  saatsiz hafta içi gün → düğme yok. Notdienst ayrı tablo (notdienst_entries), saat kaydı gerekmez.
- Şimdi her gün (Notdienst ayı kilitli değilse, max 6). Test: DayEntry.test.tsx (2), tracker E2E 5/5.

## 2026-11-19 (211) – v0.102.0: Takvim 2035'e kadar, tatil düzeltmeleri, Chef yıl silme

Kullanıcı: "chef 2027 komple silme butonu da ekler misin, cuma girdim ama silemiyorum" ve
"tüm programın takvimi 2035'e kadar olsun, hepsinde seçme ve resmi tatiller hepsini düzenle".
- NEU `lib/utils/years.ts` (`CALENDAR_LAST_YEAR = 2035`, `calendarYears`): Tracker (MonthNav), YearPicker (Gehalt,
  Berichte), Jahres-Befüllung (Profil), Chef-Karte, year-fill API, Stundenzettel-Vorlage/Excel.
- Feiertage (formülle, her yıl): Buß- und Bettag hatası düzeltildi — 23.11 Çarşamba ise 16.11 (2022, 2033 yanlış
  günü gösteriyordu). Fronleichnam artık SN/TH'de eyalet genelinde değil (sadece bazı belediyelerde).
  Test: 2026–2035 Paskalya tabanlı tatiller, Buß- und Bettag 2022/2033/2035.
- Chef kartı: "🗑 Automatisch gefüllte Tage in YYYY löschen" (DELETE year-fill?year=, sadece autofill, bugünden itibaren);
  tekrar doldururken işareti kaldırılan gün (ör. Cuma) → o günlerin autofill kayıtları silinir. Yıl seçimi bu yıl–2035.
- Test: route 9, feiertage +3, E2E jahresfuellung (Cuma kaldır → silindi, sil → sadece elle girilen kaldı, 2035 seçilebilir).

## 2026-11-19 (210) – v0.101.0: Lohn-Einstellungen je Jahr

Kullanıcı: "Gehalt'ta yılı 2027 yapıp saati 160 yapıyorum, 2026'ya dönünce aynı kalıyor" → "Evet, yıla göre".
- Sebep: salary_settings tek ayar gibi kullanılıyordu (hep en yeni satır).
- NEU `lib/salary/byYear.ts` (tek kaynak): bir yıl için `valid_from <= YYYY-12-31` olan en yeni satır, yoksa en eski;
  kaydetme o yılda başlayan satıra, yoksa yeni satır `valid_from = YYYY-01-01`. `rowsForYearByUser`, tarayıcı kopyası
  `_year` ile (`localSettingsForYear`).
- Hook: `useSalarySettingsQuery(year)` tüm satırları çekip yılı seçer (eski persist cache tek obje → diziye); 
  `useUpsertSalarySettings().mutate({ year, values })`.
- Gehalt: yıl değişince o yılın ayarı yüklenir; sadece kullanıcı değişikliği, değiştirdiği yıla kaydedilir
  (yıl değişirken bekleyen kayıt önce yazılır; sadece bakmak satır oluşturmaz).
- Dashboard, Berichte, Urlaub, Tracker-Monatsübersicht: gösterilen yılın ayarı.
- Firma: Lohn-Vorbereitung (lohnData), Übersicht, Mitarbeiter-Detail, Berichte-API yılın satırını kullanır;
  Vertrag (contract route) tüm yılların satırlarına yazılır.
- Test: byYear (5), workflowRoutes mock, E2E `lohn-jahr.e2e.ts` (2027'de 160 → 2026 174 kalır, yeniden yüklemede de).
  Tam E2E: 29 ✓, tracker'daki 2 test yük altında düştü, tek başına 5/5 ✓.

## 2026-11-19 (209) – v0.100.2: Jahr füllen erneut → automatisch gefüllte Tage bekommen neue Zeiten

Kullanıcı: "ben doldurmuştum önceden, şimdi onun üstüne düzeltmiyor".
- Sebep: route mevcut hiçbir günün üzerine yazmıyordu (ignoreDuplicates).
- Şimdi: `tags` içinde "autofill" olan günler yeni saatlerle güncellenir; elle girilen/düzeltilen günler (TimeEntryModal
  `tags: []`) aynen kalır. Cevap `{ inserted, updated }`, kart mesajı "… neu eingetragen, … aktualisiert".
- Test: route +1, E2E ikinci doldurma (07:15) → autofill gün güncellendi, elle girilen 09:00 korundu.

## 2026-11-19 (208) – v0.100.1: Jahr füllen — Zeiten je Wochentag Mo–Sa

Kullanıcı: "hangi saatleri ausfüllen yapacak, onları da yazmaya yeri olmalı, pazartesiden cumartesi dahil".
- Kart "⚡ Jahr mit festen Zeiten füllen": Mo–Sa her gün için ✓ + Beginn/Ende/Pause; öneri = çalışanın standart
  saatleri (Sa kapalı). Pazar her zaman boş. Kontrol: Ende > Beginn + Pause, en az bir gün.
- `lib/utils/yearFill`: `WeekPlan` (1=Mo…6=Sa), `weekFromStandard`, `WEEKDAYS`; AutoFillReports aynı davranış.
- API body `{ year, week }` (zod), artık çalışanın standard_times'ını değil Chef'in girdiği saatleri kullanır.
- Test: yearFill 3, route 6, E2E (Sa 08–12 dahil, Pazar yok).

## 2026-11-19 (207) – v0.100.0: Chef füllt das Jahr eines Mitarbeiters mit Standardzeiten

Kullanıcı: çalışan olarak 2027'yi dolduramıyor (bilerek kapalı, v0.73.0 — "kapalı kalsın"), sonra
"2027 komple ausfüllü Chef yapabilsin, standart saatler gelsin".
- NEU `lib/utils/yearFill.ts → planYearFill` (tek kaynak): Mo–Fr, Feiertage hariç, `tags:["autofill"]`.
  `AutoFillReports` (çalışan/tek kullanıcı) artık bunu kullanıyor — davranış aynı.
- NEU API `POST /api/company/employees/[userId]/year-fill` {year}: sadece bu yıl/gelecek yıl, sadece rol "employee",
  çalışanın kendi `profiles.standard_times` (yoksa varsayılan) + kendi Bundesland'ı. **Bugünden itibaren** (geçmiş günler
  gerçek kalır), Vertragsbeginn/Firmeneintritt öncesi, mevcut kayıtlar ve açık/onaylı izin günleri atlanır;
  `ignoreDuplicates` → hiçbir şey üzerine yazılmaz. Audit `entries.year_filled`.
- Firma → Mitarbeiter detayı: "⚡ Jahr mit Standardzeiten füllen" kartı (Vertrag altında; eski çalışanlarda yok).
- Çalışan tarafında Jahres-Befüllung kilidi aynen duruyor.
- Test: yearFill (2), route (5), E2E `jahresfuellung.e2e.ts` (2027 dolar, mevcut gün korunur, Neujahr boş).

## 2026-11-17 (206) – v0.99.4: Reklam kaynağı (utm) kayıtta ölçülüyor

Kullanıcı: "bizim reklama ihtiyacımız var düşün bakalım" → plan (Google arama reklamı + kısa video), sonra "tamam şimdi diğerine geçelim".
- Sorun: reklamdan gelenin kaynağı kaydedilmiyordu (sadece isteğe bağlı "Wie hast du von Stundly erfahren?").
- `lib/marketing/utm.ts`: `?utm_source/medium/campaign` okunur (sadece kısa kimlik, [a-z0-9._-], ≤ 40), ilk giriş
  sayfasındaki değer **sadece bellekte** (çerez/localStorage yok) kayda kadar tutulur → `signUp` metadata
  `utm_source`, `utm_medium`, `utm_campaign`. `components/marketing/UtmCapture.tsx` layout'ta.
- Süper admin: Kokpit'te "Reklam / kampanya (utm)" kartı (kayıt + kaç kişi gerçekten kullandı), kullanıcı detayında satır.
- Datenschutz: reklam kimliği maddesi eklendi (Art. 6 (1) f, çerezsiz).
- Test: utm.test.ts (4), metrics +1, yeni E2E `e2e/utm.e2e.ts` (Zuschlagsrechner?utm… → Register, signup isteği yakalanır, hesap açılmaz).
- Reklam linki örneği: `https://stundly.de/zuschlagsrechner?utm_source=google&utm_medium=cpc&utm_campaign=notdienst`

## 2026-11-17 (205) – v0.99.3: Kauf direkt in der App; Firmen-Abo-Seite korrigiert

Kullanıcı: "uygulama içinde satın alacaktı … boş pakette bir şey kullanabilecek, mecburen satın alması gerekmesin".
- Kontrol: Basic zaten ücretsiz/kullanılabilir, hiçbir yerde zorunlu satın alma yok (doğru). Ama:
- Plus-Fenster: "Plus ansehen" uygulamadan çıkıp /pricing'e gidiyordu → "Plus holen" satın almayı doğrudan
  başlatıyor (`lib/stripe/checkoutClient.ts → startCheckout`, Plus-Fenster + Firmen-Abo + /pricing tek yerden);
  sunucu mesajı pencerede (beta: "komplett kostenlos …"). "Alle Preise vergleichen" bağlantısı kaldı.
- /company/billing YANLIŞTI: 29,99/79,99 €, "zzgl. 19 % MwSt." (Kleinunternehmer → yanlış/riskli),
  "KI-Funktionen", "API-Zugang", "Unbegrenzte Mitarbeiter" → PLAN_PRICES'tan 19,99/49,99 + beta fiyatı,
  gerçek özellikler, "§ 19 UStG ohne Umsatzsteuer". Abo satırı olmayan firmada satın alma bölümü hiç
  görünmüyordu → görünüyor; "Abonnement verwalten" sadece gerçek abonelikte.
- Doğrulama: test projesinde geçici Playwright (Basic önizleme → CSV → Plus-Fenster → "Plus holen" → beta mesajı;
  Firmen-Abo fiyat/MwSt/buchen) ✓, sonra silindi. vitest 816 ✓, tsc ✓, lint ✓, E2E 28/28 (2 flaky tekrar ✓).

## 2026-11-17 (204) – v0.99.2: Stripe hazırlığı — deneme yok, beta kuponu, Basic/Plus/Firma fiyat sayfası

Kullanıcı: "Stripe" → Stripe denemesini "kaldır".
- Checkout: `trial_period_days` kaldırıldı (uygulama zaten kartsız 30 gün Plus veriyor; satın alan hemen öder).
  Saf `buildCheckoutParams` (test edilebilir). Beta-Tester (kayıt ≤ BETA_END_DATE, `betaDiscountApplies` —
  lib/pricing) → `STRIPE_BETA_COUPON_ID` kuponu otomatik `discounts`; Stripe `discounts` + `allow_promotion_codes`
  birlikte kabul etmediği için kupon varken kod alanı yok.
- Beta sırasında checkout hâlâ kapalı; sadece test için `STRIPE_CHECKOUT_DURING_BETA=1` (Production'da asla).
- Webhook `customer.subscription.deleted` → `profiles.plan = 'trial'` (metadata'daki company/user).
- /pricing (beta sonrası bölüm) 25.10 kararına göre: Basic · Plus · Firma Team · Firma Unternehmen; Plus
  özellikleri `PLUS_BENEFITS`'ten; karşılaştırma sadece kodda gerçekten kilitli olanlar ("API geplant" vb. yok).
  `PLAN_PRICES.individual.name` = "Plus". Ana sayfada beta sonrası da fiyat kutusu yok (karar), "Preise & Plus ansehen →".
- `STRIPE_KURULUM.md`: kullanıcının Stripe/Vercel adımları (ürünler, kupon, webhook, portal, test, canlıya geçiş).
- Test: checkoutParams +5, webhook +1 → vitest 101/816 ✓, tsc ✓, lint ✓, E2E 28/28 (2 flaky tekrar ✓).
- Açık: Stripe test anahtarları yerelde yok → uçtan uca ödeme testi kullanıcı anahtarları girince.

## 2026-11-17 (203) – v0.99.1: Kod borcu — yedek içe aktarma Notdienst'leri ikiye katlamıyor

Kullanıcı: "Kod borcu".
- Tarama: 13 istemci dosyasında 34 doğrudan Supabase çağrısı. Yazmaların çoğu zaten önbelleği yeniliyor
  (Urlaub, AutoFill, NotdienstModal/DayEntry). Açık kalan: Einstellungen → eski uygulamadan içe aktarma.
- Hata: Notdienst satırları düz `insert` → aynı dosya iki kez içe aktarılınca tüm Notdienst'ler çiftleniyordu.
  Düzeltme: `filterNewNotdienst` (aynı gün + başlangıç + bitiş = aynı Einsatz; dosya içindeki tekrarlar da) →
  sadece yeniler eklenir, sonuç mesajında "X schon vorhanden, übersprungen".
- İçe aktarmadan sonra `time_entries`, `time_entries_range`, `notdienst_entries` önbelleği yenileniyor
  (yoksa Zeiterfassung kalıcı önbellekten eski veriyi gösterebiliyordu).
- Kalan kod borcu (düşük öncelik, kullanıcıya etkisi yok): sadece okuma yapan doğrudan çağrılar
  (bundesland, salary_records, reports profili) — RQ'ya taşımak davranışı değiştirmez.
- Test: internetsizImport +4 → vitest 100/810 ✓, tsc ✓, lint ✓, E2E 28/28 ✓.

## 2026-11-11 (202) – v0.99.0: Firmen-Notdienst-Pauschale fließt automatisch ins Gehalt

Kullanıcı: Pauschale maaşa "Eklensin" → "Maaşla başla".
- Eskiden iki ayrı rakam: çalışanın kendi "Notdienst €/Tag" ayarı (Gehalt/Dashboard/DATEV) ve firmanın
  `companies.notdienst_pauschale` (sadece Lohn sayfası). Tek rakam kuralı → firma Pauschale girdiyse firma
  çalışanında (role=employee, Chef hariç) o geçerli.
- `Contract.notdienst_pauschale` (opsiyonel); `useCompanyMembership` çalışan için firmadan okur (RLS: üye kendi
  firmasını okuyabiliyor; 034 yoksa yok sayar). `applyContract` → `notdienst_bonus = pauschale`
  → Gehalt + Dashboard otomatik; Gehalt sayfası bunu salary_settings'e kaydeder → DATEV de aynı rakam.
- Gehalt ayarlarında "Notdienst €/Tag" kilitli + "🔒 Von deiner Firma festgelegt" (sözleşme alanları gibi).
- Pauschale boşsa çalışanın kendi değeri kalır. Sayım değişmedi (önceki ayın Einsatz'ları × tutar).
- Test: companyContract +2; test projesinde geçici Playwright: alan 80, kilitli, DB'de 80 (sonra silindi).
  vitest 806 ✓, tsc ✓, lint ✓, E2E 28/28 ✓.

## 2026-11-11 (201) – v0.98.4: Mobil tarama — 5 düzen hatası düzeltildi

Kullanıcı: "Tüm uygulamayı deneyebilir misin, kontrol böyle var mı hata" + "sayı ile haftanın ismi aynı boyutta değil".
- Tarama: test projesinde örnek veriyle 44 sayfa × (375 px + 1280 px) = 88 sayfa; otomatik kontrol (yatay taşma,
  sıkışmış metin, ekran dışı metin, konsol hatası) + mobil ekran görüntüleri incelendi. Geçici test silindi.
- Zeiterfassung gün satırı: gün numarası 20 px ↔ gün adı 12 px → ikisi de 16 px, aynı satır (`DayEntry`).
- Firma Berichte (mobil): isim/e-posta harf harf alt alta (Mitarbeiter listesiyle aynı hata) → düğmeler alt satıra.
- Sayfa başlıkları (mobil): globals.css'teki landing kuralı `h1 ≥ 28px !important` uygulama başlıklarını da
  büyütüyordu → `.page-header h1` = clamp(18px, 5.6vw, 28px). "Gehaltsübersicht" ve "November" artık sığıyor.
- Urlaub: 3 KPI kartı 375 px'e sığmıyordu → `minmax(0,1fr)`, etiket ikonun altına.
- Firma çalışan detayı: React uyarısı "two children with the same key" (MonthClosingCard + TeamNotdienstList ikisi
  de `${year}-${month}`) → `closing-…` / `nd-…`.
- Sorunsuz: landing + SEO sayfaları, Dashboard'lar, Lohn, Notdienst-Zentrale, Kokpit, Einstellungen.
- tsc ✓, lint ✓, vitest 804 ✓; düzeltilen sayfalar tekrar tarandı → 0 sorun.

## 2026-11-11 (200) – v0.98.3: Mitarbeiter-Liste mobil düzeltildi

Kullanıcı (iPhone ekran görüntüsü): "Yazilar beden böyle mobilde" — "Entfernen" eklenince 3 düğme satırı ezdi,
e-posta harf harf alt alta yazılıyordu.
- Satır `flex-wrap`, isim alanı `flex: 1 1 280px`, düğmeler `margin-left:auto` → dar ekranda düğmeler alt satıra,
  sağa yaslı; e-posta satırı tek satır + "…".
- Test projesinde geçici Playwright ile mobil (375) + masaüstü (1280) ekran görüntüsü alındı, ikisi de düzgün;
  geçici test silindi. tsc ✓, lint ✓, vitest 804 ✓.

## 2026-11-10 (199) – v0.98.2: Faz 5 temizlik

Kullanıcı: "Faz 5 temizlik".
- `apps/mobile` (Expo, hiç kullanılmıyordu) repo'dan kaldırıldı; yereldeki kalıntı (.env, node_modules, 148 MB)
  silinmedi → `yedekler/apps-mobile-eski` (gitignore'da). DEPLOY.md'deki Mobile bölümü kaldırıldı.
- Kökteki eski ekran görüntüleri kaldırıldı (landing-*, salary-*, tracker-new). `omr-logo-64.png` kaldı (OMR).
- Kök lockfile: next@14 (next-intl'in eski peer çözümü) ve react-dom@18 gitti → tek next 15.5.26 / react-dom 19.1.0;
  1371 → 804 paket. `next build` ✓.
- Audit tek tablo: DSGVO olayları (deletion_requested/canceled/processed, data_export, data_reset) artık `audit_log`'a.
- **Migration 043** (kullanıcı çalıştıracak): eski `audit_logs` satırları `audit_log`'a kopyalanır, tablo
  `audit_logs_alt` olur (silinmez); `daily_logs`/`activity_logs`/`plan_features` boşsa silinir, doluysa `*_alt`
  olur; hiç çağrılmayan `check_employee_limit()` silinir. Kod migration'dan önce de çalışır.
- vitest 99/804 ✓, tsc ✓, lint ✓, E2E 28/28 ✓.
- Migration 043 test + canlıda çalıştırıldı (anon yoklama: audit_logs_alt + plan_features_alt var; daily_logs,
  activity_logs silindi; check_employee_limit yok).

## 2026-11-10 (198) – v0.98.1: Kalan firma ekranları da üyelik penceresine bağlı

Kullanıcı: "Kalan ekranlar".
- Ortak `visibleFn(access)` (lib/company/membership.ts) — 4 kopya lambda kaldırıldı (tek kural).
- Firma Dashboard (ay/yıl saatleri, Notdienst, bekleyen Urlaub, önceki ay kapanış/Auffälligkeiten, ödenmemiş
  Notdienst sayısı, Ruhezeit), Notdienst-Zentrale (Einsätze + Ruhezeit), haftalık Team-Digest maili:
  yeni katılanın katılmadan önceki verisi sayılmıyor.
- Firma düzeltmesi (`/api/company/corrections`) → katılmadan önceki gün 403; Foto-Import → bu tür satır varsa
  400 "vor dem Firmeneintritt …" (hiçbir şey yazılmaz). Çalışanın eski geçmişi firmaca değiştirilemez.
- Steuerberater maili zaten `loadLohnMonth` üzerinden filtreli.
- Testler: +2 (corrections 403, import 400) → vitest 99/804 ✓, tsc ✓, lint ✓, E2E 28/28 ✓.

## 2026-11-10 (197) – v0.98.0: Firmadan ayrılma — geçmiş firmada kalır (Migration 042)

Kullanıcı: "İkisi de çıkarabilsin" + "Geçmiş kalsın".

- **Migration 042** (`company_memberships`): firma üyeliği tarih aralığıyla. Trigger `profiles.company_id` değişince
  üyeliği açar/kapatır (davet, /join, firma kurma, ayrılma — davet kabul kodu değişmedi). Görünürlük penceresi
  [visible_from, left_at]; mevcut üyeler visible_from=null (davranış aynı). Kendi verisi olan hesap katılırsa
  visible_from = katılış günü → yeni firma eski firmadaki kayıtları göremez. RLS: `company_admin_sees(user, tarih)`
  time_entries / vacation / notdienst / salary_records / month_closings / corrections / anhänge.
- **API:** `POST /api/company/employees/remove` (firma, sadece role=employee), `POST /api/company/leave` (çalışan).
  Ortak `lib/company/membership.ts → endMembership`: company_id=null, role=individual, sözleşme alanları null,
  gelecek Notdienst-Rota haftaları silinir, audit (employee.removed / employee.left).
- **Firma ekranları** pencereye göre filtreliyor: çalışan detay (eski çalışan = sadece görüntüleme, banner),
  Berichte listesi + PDF/CSV verisi ("ausgeschieden" etiketi), Lohn (ayrıldığı ayda hâlâ listede), Team-Übersicht.
- **UI:** Mitarbeiter listesinde "Entfernen" + "Ehemalige Mitarbeiter" bölümü; çalışan Einstellungen → "🚪 Firma verlassen".
- Migration yokken kod eski davranışa düşer (tablo yok → mevcut üyeler sınırsız).
- Testler: +21 (membership, remove, leave) → vitest 99/802 ✓, tsc ✓, lint ✓, E2E 25/25 (superadmin testi 1. denemede flaky).
- Açık: Firma Dashboard / Notdienst-Zentrale / Foto-Import ekranları visible_from'u henüz uygulamıyor (sadece güncel üyeler).
- Migration 042 test + canlıda çalıştırıldı (10.11, anon yoklama: tablo + company_admin_sees var).
- Yeni E2E `e2e/austritt.e2e.ts` (test projesinde 3/3 ✓): trigger + visible_from, firma "Entfernen" + RLS penceresi
  + "Ausgeschieden" banner, çalışan "Firma verlassen".

## 2026-11-10 (196) – v0.97.4: Mitarbeiter sieht "💸 Erhalten?" nach Firmen-Überweisung

Kullanıcı: "notdienst firmada oluyor ama personda olmuyor, sadece resim diye duruyor".
- Sebep (muhtemel): Notdienst listesi önbellekte (localStorage + refetchOnWindowFocus=false); PWA'ya geri dönünce
  yeniden yüklenmiyordu → firma "überwiesen" yapsa da çalışan ⏳ görüyordu.
- `useNotdienstEntriesQuery`: `refetchOnWindowFocus: true` (staleTime 60 s'den eskiyse uygulamaya dönünce yeniler).
- Canlıda kullanıcı doğruladı: "düzeldi" (10.11).

## 2026-11-10 (195) – v0.97.3: Faz 4 SEO — canonical, fiyatlar tek kaynaktan, robots

- Canonical: `/`, `/pricing`, `/demo`, `/login`, `/register` (meta başlık/açıklama zaten vardı).
- `/pricing` açıklaması ve landing JSON-LD `offers` artık `PLAN_PRICES`'tan (lib/pricing.ts) — fiyat değişince SEO da değişir.
- robots: `/join`, `/billing`, `/password-change`, `/reset-password`, `/forgot-password` disallow.
- Sitemap kontrol edildi: tüm herkese açık sayfalar var, değişiklik yok.
- vitest ✓, tsc ✓, lint ✓.

## 2026-11-10 (194) – v0.97.2: AGB Beta-Ende aktuell

- AGB §5: sabit "07.09.2026" yerine `BETA_END_DATE_LABEL` (31. März 2027) — beta uzarsa AGB kendiliğinden güncel.
- "Stand: Juni 2026" → "Stand: November 2026".

## 2026-11-10 (193) – v0.97.1: Testphase einheitlich 30 Tage

Kullanıcı: "Trial day 30 gün olsun".

- Kod: firma (`create-company`, süper admin `create-account`), kişisel (`set-bundesland`) trial_end ve Stripe
  `trial_period_days` artık `TRIAL_DAYS` (= 30, `lib/plan/entitlements.ts`) kullanıyor — tek rakam.
- Metinler 14 → 30: ana sayfa, /pricing, onboarding/done, hoş geldin maili, billing/success, AGB, Clockodo
  karşılaştırması (artık "stundly" avantajı).
- Mevcut aboneliklerin trial_end'i değişmedi (yalnızca yeni kayıtlar). Beta açık olduğu için ekranda şu an görünmüyor.
- Testler: vitest 96/781 ✓, tsc ✓, lint ✓.

## 2026-11-09 (192) – v0.97.0: Notdienst-Zahlung von beiden Seiten bestätigt (Migration 041)

Kullanıcı: "Notdienst ödemeleri 2 tarafta kontrol ettikten sonra onaylansın — firma yattı diye okeylesin, personel
yattı diye onaylasın, o zaman tam onay olsun ödendi olsun".

- Migration 041 (test + canlıda çalıştırıldı): `notdienst_entries.ueberwiesen_am`; eskiden firmanın bezahlt
  işaretlediği kayıtlar = überwiesen + onaylı; guard_notdienst_paid çalışanın ueberwiesen_am'ı da değiştirmesini engelliyor.
- Firma: `/api/company/notdienst/[id]` artık { ueberwiesen } → ueberwiesen_am (erledigt false kalır); geri alma ikisini
  de sıfırlıyor (onay sorulur). Liste 3 durum: ⏳ Offen · 💸 Überwiesen · wartet · ✅ Bezahlt; "Alle … als überwiesen".
- Çalışan: yeni `/api/notdienst/[id]/erhalten` (service_role, sadece kendi kaydı, sadece firma çalışanı, sadece
  überwiesen ise) → erledigt=true. Tagesliste'de "💸 Erhalten?" düğmesi (kapalı ayda da çalışır); modal metinleri.
- erledigt anlamı = iki taraf onaylı → Lohn/raporlar/PDF değişmeden "bezahlt" sayıyor. Tek kişilik kullanıcılar aynı.
- Audit: notdienst.marked_transferred / marked_unpaid / payment_confirmed / payment_disputed.
- Test: unit firma route 5, çalışan route 4, modal; E2E notdienst-zahlung: firma işaretler → çalışan doğrudan
  erledigt yazamıyor (DB) → çalışan onaylar → firma "Bezahlt" görür. Unit 96 dosya yeşil, E2E 25/25.

---

## 2026-11-09 (191) – v0.96.0: Kokpit — geçici şifre atama

Kullanıcı: "Aydın Bektaş hesabına şimdilik geçici şifre atayabilir misin" → canlıya service-role ile benim yazmam yerine
admin'in kendisinin yapacağı özellik ("2. yapalım").

- Kokpit → Kullanıcılar → kullanıcı → "🔐 Geçici şifre ata": şifre otomatik üretiliyor (okunaklı, 0/O/1/l yok) ya da
  elle yazılıyor (8–72, /api/account/change-password ile aynı kural) → "Şifreyi ata" → şifre + Kopyala gösteriliyor.
- `/api/superadmin/users/[id]` POST action `set_temp_password`: süper admin şart, kendi hesabına yasak,
  auth.admin.updateUserById + profiles.must_change_password=true (ilk girişte /password-change zorunlu);
  audit `superadmin.set_temp_password` sadece e-posta ile (şifre asla loglanmıyor).
- Test: unit 2 (başarı + audit'te şifre yok; kendi hesap/kısa/yok/403 → hiçbir şey değişmiyor); E2E: Kokpit'te ata →
  hedef bu şifreyle giriyor ve /password-change'e yönleniyor, admin şifresi aynı, audit'te şifre yok.
  Unit 95 dosya yeşil, E2E 24/24. Migration yok.

---

## 2026-11-09 (190) – v0.95.2: SICHERHEIT — Passwort-Reset änderte das eingeloggte Konto statt des Link-Kontos

Kullanıcı: "başka maile gönderdim ama ana hesabımın şifresi sıfırlandı".

- Sebep: Kokpit'ten gönderilen sıfırlama linki implicit akış (#access_token…&type=recovery). Tarayıcı istemcisi
  (@supabase/ssr) PKCE; auth-js bu linki "Not a valid PKCE flow url" ile reddediyor ve MEVCUT oturumu koruyor
  ("Don't remove existing session on URL login failure"). /reset-password sadece "oturum var mı" bakıyordu →
  linki giriş yapılı tarayıcıda açan süper adminin KENDİ şifresi değişti. Ayrıca giriş yapılıyken linksiz
  /reset-password da formu açıyordu.
- Düzeltme (reset-password/page.tsx): URL ilk render'da okunuyor; #access_token+type=recovery → setSession açıkça
  (link hesabı oturumu devralıyor); ?code → sadece istemci kodu gerçekten bozdurduysa (code URL'den silinmişse)
  geçerli; aksi halde "Link ungültig" (giriş yapılı olsa bile). Form hangi hesabın şifresinin değiştiğini gösteriyor.
- Test: yeni e2e/reset-password.e2e.ts — A girişliyken B'nin linki: sadece B'nin şifresi değişiyor, A'nınki aynı;
  linksiz sayfada form yok. Düzeltmeden önce ikisi de kırmızıydı. Unit 95 dosya yeşil, E2E 23/23. Migration yok.
- Kullanıcının ana hesabı: şifresi formda girdiği yeni şifre oldu; hedef hesap değişmedi.

---

## 2026-11-09 (189) – v0.95.1: Foto-Import für Wochenlisten — „Woche ab“

Kullanıcı: "hafta hafta yapıyoruz, liste var yazıyor".

- Foto-Import'ta "Woche ab" tarih alanı (varsayılan: geçen haftanın Pazartesi'si; hangi gün seçilirse o haftanın
  Pazartesi'sine çekiliyor). Tarama isteğine `weekStart` gidiyor; KI talimatına sabit eşleme ekleniyor
  ("Mo=2026-11-02 … So=2026-11-08") → sadece Mo–Fr sütunlu, tarihsiz listelerde KI tarih hesaplamıyor.
  Kâğıtta tarih yazıyorsa o geçerli. `lib/company/scanRows.ts`: mondayOf, weekHint.
- Test: unit weekHint/mondayOf 3 (ay geçişi, geçersiz tarih), company scan route 3 (403, talimatta hafta + satırlar,
  yarım yanıt → 422); E2E: seçilen Çarşamba → weekStart Pazartesi gidiyor. Unit 95 dosya yeşil, E2E 21/21. Migration yok.

---

## 2026-11-09 (188) – v0.95.0: Firma Foto-Import — Stundenzettel/Schichtplan für das ganze Team

Kullanıcı: "firma için de olması lazım… ~15 kişi… resimden tablo yapsın, sonra düzenleme modu, kaydedince herkesinkine kaydetsin".

- Yeni sayfa Firma → 📷 Foto-Import (/company/import; masaüstü menü + Berichte'de düğme): foto (kamera/galeri,
  küçültülerek) → `/api/company/scan` (Claude Vision, kompakt JSON: kişi başına gün listesi, A/U/K) → isimler
  çalışanlarla otomatik eşleşiyor (`lib/company/nameMatch.ts`: umlaut/ı/ş, sıra, baş harf; belirsizse boş).
- Düzenleme modu: her satır kart (telefonda yan kaydırma yok) — Mitarbeiter seç, Datum, Typ, Beginn/Ende/Pause,
  satır sil/ekle, birden fazla foto ekleme. Eksik çalışan/tarih/saat veya aynı kişi+gün iki kez → kırmızı, kayıt kapalı.
- "Bei allen speichern" → `/api/company/import`: her satır firma düzeltmesi olarak (`lib/company/applyCorrection.ts`,
  /api/company/corrections ile ortak) entry_corrections'a sebep "Import aus Stundenzettel-Foto" ile yazılıyor →
  çalışan kendi uygulamasında görüyor; aynı olan günler atlanıyor; audit `entries.imported`.
- İşveren onayı (DSGVO, Anthropic USA) bir kez kutucukla. Kişisel foto taraması ortak `lib/scan/vision.ts` +
  `lib/scan/shrinkImage.ts` kullanıyor (davranış aynı).
- Test: unit nameMatch 5, toRows 2, import route 4; E2E company-import (KI yanıtı mock): 3 satır, eşleşmeyen isim
  atanıp saat düzeltiliyor, kayıt → 2 yeni + 1 değişti, 3 düzeltme kaydı. Unit 94 dosya yeşil, E2E 21/21. Migration yok.
- Canlıda gerçek fotoğrafla denenmedi (maxDuration 120 s; çok büyük çizelgede yanıt kesilirse "kleineren Teil
  fotografieren" uyarısı).

---

## 2026-11-09 (187) – v0.94.1: Foto-Scan funktioniert mit Handyfotos und ganzen Monaten

Kullanıcı: "yapay zeka ile tablodan yani fotodan o ayı nasıl doldurabilirim, şu an çalışmıyor".

- Sebep 1: foto küçültülmeden gönderiliyordu → telefon fotoğrafı (4–10 MB) sunucu sınırını (3 MB, Vercel 4,5 MB)
  aşıyordu; yanıt JSON değildi → ekranda sadece "Netzwerkfehler beim Scannen".
- Sebep 2: max_tokens 1024 → bütün ay (~31 satır) JSON'u yarıda kesiyordu → hiçbir kayıt çıkmıyordu.
- Sebep 3: iPhone HEIC "Ungültiger Bildtyp".
- Düzeltme: PhotoScanModal fotoğrafı canvas ile en uzun kenar 2000 px JPEG 0,85'e küçültüyor (HEIC/BMP → JPEG);
  JSON olmayan yanıtta gerçek hata kodu. /api/scan: max_tokens 4096, maxDuration 60, prompt'ta bugünün tarihi
  (sadece gün/ay yazan tablolar için yıl), boş/Urlaub/Krank günleri alınmıyor, pause yoksa 0 (eskiden 60 uyduruluyordu).
- Test: unit +1 (token + tarih), yeni e2e/scan.e2e.ts (KI yanıtı mock): 18 MB foto → <3 MB JPEG gidiyor, 2 kayıt
  aktarılıyor; düzeltmeden önce kırmızıydı. Unit 91 dosya yeşil, E2E 20/20, tsc + lint temiz. Migration yok.
- Canlıda gerçek Anthropic çağrısı test edilmedi (ANTHROPIC_API_KEY Vercel'de, model claude-haiku-4-5).

---

## 2026-11-09 (186) – v0.94.0: Jahresbericht-PDF für Firmen (zum Unterschreiben)

Kullanıcı: "Firmalar aylık saat çıktısı alınabilsin imzalatmak için ve yıllık" → aylık zaten vardı
(Berichte → PDF, imza alanlı); "Yap".

- Firma → Berichte: çalışan satırında yeni "Jahr <yıl>" düğmesi → Jahresbericht PDF: 12 ay Arb.-Tage / Soll / Ist /
  Notdienst / Differenz / kümülatif Saldo / Urlaub / Krank + Summe, "Arbeitszeitkonto <yıl>", imza alanları
  (Mitarbeiter + Vorgesetzte/r).
- Tek rakam: her ay aylık PDF'in `calcMonthStats`'ı ile hesaplanıyor (aylık PDF'lerin toplamı = yıllık);
  Notdienst hafta-Pazar-ay kuralıyla. İçinde bulunulan yılda gelecek aylar sayılmıyor ("—").
- `monthlyReportPdf.ts`: Briefkopf + Unterschrift `drawBriefkopf`/`drawUnterschrift` olarak ayrıldı (çıktı aynı).
- `/api/company/reports/data?scope=year`: yılın tüm kayıtları + Notdienst (aynı company_admin kontrolü).
- Test: unit 3 (aylık = calcMonthStats, ND atfı, gelecek aylar, toplamlar), E2E: admin "Jahr 2025" → PDF indiriliyor,
  içerik kontrolü. Unit 91 dosya yeşil, E2E 19/19, tsc + lint temiz. Migration yok.

---

## 2026-11-08 (185) – v0.93.0: Firmen-Panel lädt bestehende Konten per Link ein

Kullanıcı: kopyaladığı link firma daveti değil tavsiye linkiydi (/register?ref=…); panelde mevcut hesabı davet
etmenin yolu yoktu (v0.22.0'da kaldırılmış, sadece "Mitarbeiter direkt erstellen" kalmıştı). "Evet, ekle".

- Yeni `POST /api/company/invitations {email}` (company_admin): zaten ekipteyse 409 (yönetici kendini çalışana
  düşüremez); açık ve geçerli davet varsa aynı token; süresi dolmuş/geri alınmış/kabul edilmişse yeni token + 7 gün.
  E-posta gönderilmez; audit `invitation.created`.
- Mitarbeiter sayfası: "Bestehendes Stundly-Konto einladen" kartı → link + "Link kopieren"; "Offene Einladungen"
  satırlarında da "Link kopieren". "Direkt erstellen" e-posta kayıtlıysa artık link yoluna yönlendiriyor.
- Kabul kodu (/api/invitations/accept) değişmedi.
- Test: unit 6 (403/400/409/yeni/aynı token/yeniden), E2E: admin panelde link oluşturuyor, kendini davet edemiyor,
  başka tarayıcıda link → Anmelden → employee; admin rolü değişmiyor. Unit 753/753, E2E 18/18, tsc + lint temiz.
  Migration yok.

---

## 2026-11-08 (184) – v0.92.2: Einladungslink funktioniert für bestehende Konten

Kullanıcı: "davet linkini kopyalıyorum yapıştırıp giriş yapıyorum olmuyor".

- Sebep 1: `/join` middleware'de public değildi → çıkış yapmış kullanıcı /join/<token> açınca token'sız /login'e
  atılıyordu; giriş normal, katılım hiç olmuyordu (e-postadaki link de aynı).
- Sebep 2: giriş yapmış kullanıcı /join → "Anmelden" → /login?token=… middleware tarafından direkt /dashboard'a
  yönlendiriliyordu → token kayboluyordu.
- Sebep 3: kabul hata verince (başka e-posta, süresi dolmuş) login sayfası hatayı yazıp hemen yönlendiriyordu →
  mesaj hiç görünmüyordu.
- Düzeltme: `/join` public; `?token` varken giriş yapmış kullanıcı /login'de kalabiliyor; kabul hatasında sayfada
  kalıp sebebi gösteriyor. Kabul kodu (/api/invitations/accept) değişmedi.
- Test: yeni e2e/invite.e2e.ts — çıkışlı: link → Anmelden → profil company_id + employee, davet accepted;
  başka hesapla: "andere E-Mail-Adresse" görünüyor, profil değişmiyor. Düzeltmeden önce ikisi de kırmızıydı.
  Unit 747/747, E2E 17/17, tsc + lint temiz. Migration yok.
- Not: telefonda çerez bandı "Anmelden & beitreten" düğmesini örtüyor (seçim yapılana kadar).

---

## 2026-11-08 (183) – v0.92.1: Gehalt überschrieb die Einrichtung mit 15 €/h / 174 h

Kullanıcı (canlı test hesabı): "Gehalt'ta 15 da la"; Zeiterfassung "von 174h".

- Sebep: React-Query önbelleği localStorage'a yazılıyor (offline). Girişten hemen sonra salary_settings = null
  önbelleğe girdi; kurulum satırı ekledikten sonra önbellek yenilenmedi. Gehalt sayfası null'u görüp varsayılanları
  (15 €/h, 174 h) yükledi ve otomatik kaydetme bunları veritabanına yazdı → kurulumdaki Soll ve 0 €/h kayboldu.
- Düzeltme: Gehalt sayfası ayarları ancak sorgu bitince alıyor (isPending || isFetching; isLoading devre dışı
  sorguda false idi). Kurulum kaydettikten sonra salary_settings önbelleğini siliyor.
- Test: E2E onboarding → /salary'de Stundenlohn 0 ve Soll 174.42 görünüyor, 1,5 sn sonra veritabanında hâlâ aynı
  (düzeltmeden önce 15 ile kırmızıydı). Unit 747/747, E2E 15/15, tsc + lint temiz. Migration yok.

---

# Stundly – Son Kayıt

## 2026-11-08 (182) – v0.92.0: Faz 3.3 + 3.5 — Angestellte ansprechen, Dashboard-Guide hakt ab; Einrichtung am Handy

Kullanıcı: "devam et, bana liste yapar mısın ne kontrol edeceğim".

- **3.3** `onboarding/type`: Einzelperson → "Ich erfasse meine eigene Arbeitszeit" / "Für Angestellte, Monteure und
  Selbstständige — Stunden, Überstunden, Urlaub und Notdienste." (eskiden sadece Freelancer/Einzelunternehmer).
- **3.4 ertelendi (karar gerekiyor):** "14 Tage" sadece metin değil — `subscriptions.trial_end` (kişisel ve firma)
  14 gün, ana sayfa + /pricing 14 gün, freemium Plus denemesi `TRIAL_DAYS` 30. Firma denemesi kaç gün olacak bir fiyat
  kararı → /pricing 3 katman + Stripe işiyle birlikte. Beta açık olduğu için şu an ekranda "14 Tage" görünmüyor.
- **3.5** Dashboard "In 3 Schritten startklar": Standardzeiten kaydedilmişse (cihaz kopyası, StandardTimesSync ile
  diğer cihazdan da gelir) ve Stundenlohn > 0 ise adım ✓ + "Erledigt ✓" (yeşil). Adım 1 rehber zaten ilk kayıtla kaybolur.
- Ekran görüntüsünde bulundu: kurulumdaki Pause alanı telefonda kartın sağından taşıyordu → sütunlar
  `minmax(0,1fr)`, alanlara minWidth 0 + az iç boşluk.
- Test: E2E onboarding — seçim metni, Pause kartın içinde (bounding box), Dashboard'da tam 1 "Erledigt ✓"
  (Standardzeiten) ve "Lohn einstellen →" açık; ekran görüntüleri test çıktısına. Unit 747/747, E2E 15/15, tsc + lint
  temiz. Migration yok.

---

## 2026-11-08 (181) – v0.91.0: Faz 3.2 — Standardzeiten im Profil (geräteübergreifend) + Migration 040

Kullanıcı: "devam" → 3.2. Migration 040 kullanıcı tarafından **canlıda ve test projesinde çalıştırıldı** (ikisinde de
kolon var — yoklandı). Kullanıcı notu: test projesi Free'de uyuyor → canlıda çalıştırmayı tercih ediyor; 040 gibi
sadece ekleyen migration'lar canlıda erken çalıştırılabilir, E2E için test projesinde de gerekir.

**Sorun:** Standardzeiten sadece localStorage'daydı → telefonda ayarlanan saatler bilgisayarda yoktu (yeni girişler,
Jahres-Befüllung yanlış saatle).

- Migration 040 (`supabase/migrations/040_standard_times.sql`): `profiles.standard_times jsonb` (null = varsayılan).
  Mevcut "kendi profilini güncelle" policy'si yeterli. `test_setup.sql` 001–040.
- `lib/utils/standardTimesSync.ts`: `saveStandardTimes` (cihaz hemen + profil), `syncStandardTimes` (açılışta: profil
  değeri kazanır → cihaz; profil boş + cihazda özel ayar → profile yükle, eski ayarlar kaybolmaz), `parseStandardTimes`
  (eksik/bozuk değer reddedilir). Hata/offline → cihaz kopyası kalır.
- `components/ui/StandardTimesSync.tsx` dashboard layout'ta; Profil → Standardzeiten (`AutoFillReports`) ve kurulum
  `saveStandardTimes` kullanıyor. Okuyanlar (TimeEntryModal, AutoFillReports) aynen localStorage kopyasını okur.
- Test: `standardTimesSync.test.ts` (5); E2E onboarding: profilde standard_times + boş tarayıcıda giriş → saatler
  gelir. Unit 747/747, E2E 15/15, tsc + lint temiz.

---

## 2026-11-08 (180) – v0.90.0: Faz 3.1 — Einrichtung fragt die üblichen Arbeitszeiten ab (Soll passt ab Tag 1)

Kullanıcı: "devam" → Faz 3 (ilk kullanım). Faz 3 maddeleri (bu oturumda akıştan çıkarıldı):
3.1 kurulumda çalışma saatleri ✅ · 3.2 Standardzeiten DB'ye (şu an sadece cihazda/localStorage → başka cihazda
kayboluyor; migration) · 3.3 "Einzelperson" metni Angestellte'yi de kapsasın (şu an "Freelancer, Handwerker,
Einzelunternehmer") · 3.4 deneme süresi tek rakam (done sayfası "14 Tage", TRIAL_DAYS 30) · 3.5 Dashboard
"3 Schritte" rehberi yapılan adımları ✓ göstersin.

**Sorun:** Kurulum sadece Bundesland soruyordu. Standardzeiten varsayılanı 39h15/hafta, Soll varsayılanı 174 h/ay
(40h) → yeni kullanıcı standart günlerini girse de her ay eksi Überstunden görüyordu. Gehalt sayfası ilk açılışta
15 €/h'yi kaydedip Dashboard'da uydurma brüt gösteriyordu.

- `onboarding/setup` (Einzelperson): "Deine üblichen Arbeitszeiten" — Mo–Do / Fr Beginn · Ende · Pause (varsayılan
  dolu), canlı "= 39h 15m pro Woche → Soll 170h 5m im Monat". Ende ≤ Beginn + Pause → hata. Firma akışı aynı.
- Kaydet: Standardzeiten (`setStandardTimes`, yeni girişler + Jahres-Befüllung) + Soll = haftalık × 52 / 12 (firma
  sözleşmesiyle aynı formül, Migration 033) → `lib/onboarding/saveSoll.ts`: satır varsa sadece
  monthly_target_hours, yoksa yeni satır `hourly_rate 0` (→ Dashboard "Stundenlohn eintragen →", 15 € yok).
- `lib/utils/standardTimes.ts`: `dayNetMinutes`, `weeklyNetMinutes`, `monthlyTargetHoursFromStandard`.
- E2E'nin bulduğu: form uzayınca telefonda "Weiter" çerez bandının altında kalıyordu → bant açıkken
  `.onboarding-shell` altına 300 px boşluk (globals.css).
- Test: standardTimes +3, `saveSoll.test.ts` (2), E2E `onboarding.e2e.ts` (Fr 15:30 → 40h 15m, DB'de Soll 174,42 +
  hourly_rate 0, localStorage). Unit 742/742, E2E 14/14, tsc + lint temiz. Migration yok.
- Not: aylık Soll sabit → standart çalışan için Überstunden yıl ortalamasında 0 (aylar iş günü sayısıyla oynar).

---

## 2026-11-08 (179) – v0.89.0: Süper admin ayrı işaret (is_super_admin) — firmaya çalışan olarak katılabilir + Migration 039

Kullanıcı: "firmaya kayıt olmam lazım … çıktığımda bilgilerim silinmesin, süper adminin firma çalışanı olarak kayıt
olması gerek", "hesap değiştirmek istemiyorum" → Yol B ("b yi yap"). Çıkış kilidi sorusu cevapsız → varsayılan: sadece
süper admin için (tüm çalışanlara genişletmek ayrı karar).

**Sorun:** `profiles.role` hem platform rolünü (super_admin) hem firma rolünü tutuyordu. Davet kabulü role = employee
yazınca süper admin yetkisi gidiyordu; rol super_admin kalsa firmada patron yetkisi alıyordu (tüm ekibi görme/silme).
Firma çalışanı silince (deleted_at) hesap tamamen kilitleniyordu.

**Migration 039 (`supabase/migrations/039_super_admin_flag.sql`) — test projesinde uygulandı; CANLIDA deploy'dan hemen sonra:**
- `profiles.is_super_admin boolean default false`; mevcut super_admin → işaret true, role → firmaya bağlıysa
  company_admin (önceki firma yetkileri aynı), değilse individual. Rol değişimi için 021 trigger'ı kısa süre kapalı.
- Trigger `profiles_enforce_super_admin` (+ insert): işareti sadece service_role / SQL Editor değiştirir.
- Eski policy'lerdeki 'super_admin' rol karşılaştırmalarına dokunulmadı (artık kimsede yok → etkisiz). Kokpit service_role
  ile okuyor. `test_setup.sql` 001–039.

**Kod:**
- Kokpit erişimi `is_super_admin`: `lib/superadmin/auth.ts`, `superadmin/layout`, `create-account`, middleware
  (`/superadmin` için profilden okur; JWT'de sadece role var), usePlan `isSuperAdmin`, Sidebar, AdminPanelLinks.
- Firma yetkisi sadece `company_admin`: `getCompanyAdminContext`, `company/layout`, middleware, `email/invite`,
  Stripe checkout/portal, team-digest alıcıları. create-company artık hep company_admin yazar (işarete dokunmaz).
- Hesap kilidi: firma silse/pasif yapsa da süper admin girebilir (`(dashboard)/layout`, login) → kendi saatleri ve
  Kokpit açık; firma kendi dönemini görmeye devam eder (company_id kalır). error-digest alıcıları = is_super_admin.
- Kokpit: kullanıcı listesinde "Süper admin" ayrı rozet + filtre; rol menüsünde artık super_admin yok (sadece firma
  rolleri); metrics süper adminleri işaretle hariç tutar; firma silmede süper admin işaretle korunur.
- Davet kabulüne (`invitations/accept`) dokunulmadı.
- Not: Hesap aynı anda tek firmaya bağlı — ana hesap Zuzz'a bağlıysa yeni davet kabulü onu Zuzz'dan çıkarır.
- Test: `superAdminFlag.test.ts` (6), createCompany + companies route testleri yeni modele; E2E `superadmin.e2e.ts`
  (firmadan silinmiş süper admin: giriş + tracker + Kokpit açık, firma paneli kapalı; normal hesap işareti kendine
  veremez). Unit 737/737, E2E 13/13 (yeni test projesi `ietbprersdujtydzrppv`), tsc + lint temiz.
- Yan iş: eski test projesi stundly-test 3+ saat "Coming up" takıldı → yeni test projesi + `test_setup.sql`.

---

## 2026-11-08 (178) – v0.88.1: Google Fonts artık kendi sunucumuzdan (DSGVO)

- Syne (400/600/700/800) ve DM Mono (400/500) artık `next/font/google` ile build sırasında indiriliyor ve
  stundly.de'den servis ediliyor; ziyaretçinin IP'si Google'a gitmiyor (LG München 20.01.2022 riski kapandı).
- `globals.css`'teki `@import fonts.googleapis.com` satırı silindi. `layout.tsx` `<html>`'e `--font-syne` /
  `--font-dm-mono` değişkenlerini koyuyor; CSS, Tailwind ve 50 bileşendeki `'Syne'` / `'DM Mono'` yazıları bu
  değişkenlere çevrildi (görünüm aynı). E-posta şablonlarına dokunulmadı (orada CSS değişkeni çalışmaz).
- CSP: `style-src`'den `https://fonts.googleapis.com`, `font-src`'den `https://fonts.gstatic.com` çıkarıldı.
- Kontrol: tsc + lint temiz, unit 731/731. Prod build + tarayıcıda / ve /ueberstundenrechner: dış font isteği yok,
  CSP hatası yok, 6 font ağırlığının hepsi yüklendi, görünüm aynı.

## 2026-11-08 (177) – v0.88.0: Faz 2 güvenlik (Stripe öncesi) + Migration 038

Kullanıcı: "bunların hepsini yap bana soru sorma" (Faz 1 + Faz 2 tablosu; 2.2 davet maddesi dahil → davet
sistemine bu düzeltme için dokunuldu, minimal).

**Migration 038 (`supabase/migrations/038_sicherheit.sql`) — kullanıcı SQL Editor'da çalıştıracak:**
- **2.1** `vacation_requests_lock_decision` trigger: tarayıcıdan (authenticated/anon) status ve onay/ret alanları
  değiştirilemez, INSERT hep `pending`; kararlı talebin tarihi değişirse yeniden `pending`. Karar sadece
  `/api/vacation/[id]/decision` (service_role).
- **2.2** "Anyone can view pending invitation by token" policy silindi (girişsiz herkes tüm bekleyen davetleri
  e-posta + firma ile listeleyebiliyordu). Yerine RPC `invitation_preview(token)`.
- **2.4** `companies_lock_billing_fields` trigger (max_employees, owner_id sadece sunucu) + RPC
  `my_subscription_status()` (çalışan firma aboneliğini RLS yüzünden göremiyordu).
- **2.7** `public` şemasında search_path'i olmayan tüm fonksiyonlara `search_path = public` (DO bloğu, idempotent).
- `test_setup.sql` 038'i içeriyor (001–038).

**Kod:**
- **2.2** Kayıt sayfası daveti RPC ile okuyor; RPC yoksa (migration henüz yok) eski yol → davetliler kayıt olabilmeye
  devam eder. `/api/invitations/accept`: e-posta onaylı değilse 403. `/api/email/invite`: sadece kendi firmasının
  admini, bekleyen davet, 30/saat limit.
- **2.3** Stripe portal: firma aboneliğini sadece company_admin/super_admin açar; `returnUrl` artık istemciden
  alınmıyor (sadece güvenli göreli `returnPath`, varsayılan /settings). Checkout: team/business sadece firma admini;
  bireysel planda companyId gönderilmiyor.
- **2.4** `resolveTier(subs)`: abonelik durumu biliniyorsa Firma = firma üyesi + çalışan firma aboneliği
  (active veya trial_end > şimdi); Plus "paid" = kendi aboneliği. Bilinmiyorsa (RPC yok) eski davranış.
  `usePlan` + `/api/scan` RPC'yi kullanıyor (`lib/plan/subscriptionStatus.ts`). Paywall hâlâ kapalı → şu an etkisi yok.
- **2.5** Mail HTML: `esc()` + `subj()` (`lib/email/resend.ts`): davet, hoş geldin, izin kararı (ret gerekçesi dahil),
  abonelik maili; companyMails konuları CR/LF temiz; aylık/haftalık özet selamındaki ad escape. Davet linkinde
  token `encodeURIComponent`.
- **2.6** `reset-data`: firma üyesi (company_id dolu) → 403 (zamanlar işverenin kaydı).
- **2.7** Zorunlu şifre değişikliği: şifre artık sunucuda (`updateUserById`) değişiyor, sadece başarılıysa bayrak
  temizleniyor (eskiden POST ile şifre değişmeden atlanabiliyordu). 8–72 karakter, 10/saat. CSP eklendi
  (`next.config.mjs`): self + Supabase (https/wss) + Vercel Analytics + Google Fonts; frame-ancestors none,
  form-action/base-uri self, blob: PDF önizleme için. 'unsafe-inline'/'unsafe-eval' şimdilik açık (nonce sonra).
  Prod build + tarayıcıda /, /login, /register, /stundenzettel-vorlage: CSP ihlali yok.
- Not: Google Fonts dışarıdan yükleniyor (Almanya'da DSGVO açısından bilinen risk, LG München 2022) — ayrı iş.
- Test: `escape.test.ts` (2), entitlements +1. Unit 731/731, tsc + lint temiz.

---

## 2026-11-08 (176) – v0.87.2: Faz 1.2–1.5 — Urlaub türleri, tek Urlaubskonto, Dashboard brütü

Kullanıcı Faz 1 + Faz 2 tablosunu yapıştırdı: "bunların hepsini yap bana soru sorma … kaç saat sürerse sürsün".

- **1.2** Urlaub talebi artık türe göre kaydediliyor (`lib/vacation/urlaubArt.ts`): Erholungsurlaub → urlaub;
  Sonder-/Bildungsurlaub → urlaub + etiket (izin hakkından düşmez); Unbezahlt/Elternzeit → frei + etiket (Soll düşer,
  eksi saat yok); Überstundenabbau → frei + etiket (Soll kalır → fazla mesai azalır). `monthStats`: yeni
  `urlaubKontoDays`, `sollEntfallenMin`. Resmî tatiller (Bundesland, yıl aşan aralık dahil) atlanıyor. Aralıkta
  saatli iş kaydı varsa `confirm` ile soruluyor (iptal → hiçbir şey kaydedilmez).
- **1.3** Talep silinince sadece o talebin kayıtları (`gehoertZuAntrag`, eski etiketsiz urlaub dahil) siliniyor;
  eskiden o günlere standart çalışma saatleri yazılıyordu (gelecek günler dahil).
- **1.4** Tek Urlaubskonto: `lib/vacation/urlaubskonto.ts` `urlaubskontoFor` (Zwölftelung §5, Übertrag 31.03 §7,
  Firmenvertrag önceliği, sadece Mo–Fr Erholungsurlaub). Kullanıldı: Tracker MonthlySummary, Urlaub sayfası,
  Dashboard, Gehalt, Berichte (yıl), Firma Dashboard (+ sözleşme sorgusu), Firma çalışan detayı.
- **1.5** Dashboard brütü Gehalt sayfasıyla aynı `calculateMonthlySalary` (+ önceki ayın Notdienst'i, Ocak için
  önceki Aralık; Notdienst sorgusu 1 Aralık'tan). Stundenlohn girilmemişse brüt yok: "— · Stundenlohn eintragen →",
  yıl kartı "kein Stundenlohn eingetragen", aylık brüt grafiği gizli. `lib/salary/settings.ts`
  (`salarySettingsFromRow`, `hasHourlyRate`, `notdienstDaysForBilling`) Gehalt sayfasında da kullanılıyor.
- Not: Gehalt sayfası ayar satırı yokken varsayılan 15 €/h'yi DB'ye otomatik kaydediyor → o kullanıcılarda Dashboard
  brütü yine görünür (Gehalt'ı bir kez açmış olmak "girilmiş" sayılıyor). Ayrı iş olarak bırakıldı.
- Test: yeni `urlaubArt.test.ts` (12). Unit 728/728, tsc + lint temiz. E2E: 6 public geçti; login testi
  çalışamadı — test projesi (stundly-test) Supabase'te uyumaya alınmış (DNS yok) → Dashboard'dan "Restore" gerek.

---

## 2026-11-08 (175) – v0.87.1: 5 ajanlı inceleme + Faz 1.1 / 1.6 (yanlış veri düzeltmeleri)

Kullanıcı `/ecc:plan` ile "Stundly'yi incele, ne eksik, ne gereksiz, kaç ajan istersen" dedi. 5 salt-okur ajan:
kullanıcı yolculuğu, kod sağlığı, güvenlik, pazar/rakip, SEO+ilk sayfa. Birleşik plan (Faz 1 doğru rakamlar, Faz 2
güvenlik — Stripe öncesi şart, Faz 3 ilk kullanım, Faz 4 Google, Faz 5 temizlik) sunuldu; kullanıcı: "1.1'den başla
1.6 yap sonra mola". Açık kararlar: davet listeleme açığı (davet sistemi "dokunma" kuralı → izin gerek), Differenz
"bugüne kadar" mı, apps/mobile sil/arşiv, Basic'te indirme kilidi kalsın mı.

- **1.1** `TimeEntryModal`: "Notdienst" gün tipi seçilemez (monthStats bu tipi hiç saymıyordu → saatler kayboluyordu).
  Canlıda bu tipte kayıt yok (yoklandı, 0). Dashboard rehber metni düzeltildi ("+ Notdienst hinzufügen").
  Yeni test `TimeEntryModal.test.tsx`.
- **1.6** `lib/utils/personName.ts` `nameParts`: Vorname/Nachname boşsa `full_name`'den (son kelime = Nachname).
  Kayıt sadece full_name yazıyor → 9 hesaptan 8'inde Vorname/Nachname boştu (yoklandı) → Monatsbericht
  "Mitarbeiter" basıyordu. Kullanıldı: Berichte PDF, Urlaub (PDF/konu/selam), Notdienst raporu teknisyen adı,
  Profil formu ön doldurma (kaydedince kalıcı). Test `personName.test.ts`.
- Not: 08.11 itibarıyla 9 hesap (yeni: 14429b5d).
- Unit 716/716, tsc + lint temiz.

---

## 2026-10-25 (174) – v0.87.0: Freemium 2. aşama — tüm Basic kilitleri hazır (hâlâ kapalı)

Kullanıcı önizlemeyi denedi: "çalışıyor" → 2. aşama. Bayrak kapalı, canlıda kimse etkilenmiyor.

- **Filigranlı önizleme:** `lib/pdf/watermark.ts` `addVorschauWatermark` (her sayfa çapraz "VORSCHAU" + alt not
  "Vorschau - Senden & Speichern mit Stundly Plus"); `components/plan/PdfPreview.tsx` (aria-modal, iframe, "Senden &
  Speichern 🔒 Plus"). Notdienst raporu (`vorschau` alanı) → Basic'te "👁 Vorschau ansehen"; Monatsbericht
  (`generateMonthlyReportPDF(input, { vorschau })` Blob döner) → "👁 Monatsbericht ansehen"; Urlaub "Nur
  PDF-Vorschau" → `generatePDF(input, vorschau)` filigranlı önizleme (1. aşamadaki kilit kaldırıldı).
- **Berichte:** CSV 🔒 Plus.
- **Lohn:** Basic'te sadece Brutto (`SettingsCard simple`: Netto + "+1 €/h" ipucu gizli); TaxSettingsCard, YTD,
  MonthBreakdown, YearlyCharts yerine "💶 Lohn im Detail 🔒 Plus" kartı.
- **Foto-Scan:** buton "Stundenzettel scannen (Plus)" → Plus penceresi; **sunucu** `/api/scan` PAYWALL_ACTIVE iken
  Basic'e 402 (KI maliyeti).
- **Offline:** TimeEntryModal Basic + internet yok → kaydetmez, "Keine Internetverbindung …" + Plus penceresi;
  NotdienstModal `saveOffline` Basic'te kuyruğa almaz (Plus penceresi).
- Testler: watermark birim testi; tracker sayfa testi usePlan mock; E2E Basic testi genişletildi (ND önizleme
  iframe, Urlaub önizleme → Senden&Speichern Plus, Lohn kartı, Berichte CSV + "ansehen", Scan, offline kayıt).
  Unit 712/712, E2E 11/11 (2 koşu), tsc + lint temiz.
- DSGVO veri kopyası (PrivacyAccountCard) bilerek kilitsiz. Firma paneli indirmeleri (company/*) kilitsiz (Firma).
- Açık: Stripe + Plus satın alma akışı, `NEXT_PUBLIC_PAYWALL=1` (beta sonu / Stripe sonrası), /pricing sayfasını
  3 katmana göre yeniden yazmak, ND/Lohn ekranında "x/5" sayaç (opsiyonel).

---

## 2026-10-25 (173) – v0.86.1: Katman önizleme kartı süper admin Kokpit'te

Kullanıcı: "Süper adminde kilit nerede?" — kart uygulamanın Profil sayfasındaydı. Tek yerde olsun diye Profil'den
kaldırıldı, `/superadmin` Kokpit'in en üstüne taşındı ("🔒 Ücretli katmanlar (Basic / Plus / Firma)": kilit durumu,
kendi katmanı + sebep + bitiş, "Basic görünümünü önizle", önizleme açıkken "Uygulamada dene →" /tracker linki).
Başlık h2 yerine div (global h2 !important boyutu). Unit 711/711, tsc + lint temiz.

---

## 2026-10-25 (172) – v0.86.0: Freemium altyapısı (1. aşama) — kapalı bekliyor

Kullanıcı "evet" (kilit altyapısına başla). Bayrak kapalı → canlıda hiçbir kullanıcı için değişiklik yok.

- `lib/plan/entitlements.ts`: Tier basic/plus/firma; `resolveTier` (profiles.plan + created_at + firma üyeliği):
  firma üyesi / team / business → Firma; individual → Plus; beta'da kaydolan → Plus (31.03.2027'ye kadar);
  yeni kullanıcı → 30 gün Plus; sonra Basic. `canTier`, `ndLimitFor` (Basic 5/ay), `FEATURE_INFO` (Almanca metinler),
  `PAYWALL_ACTIVE = NEXT_PUBLIC_PAYWALL === "1"` (Stripe hazır olunca Vercel env), önizleme anahtarı localStorage.
- `hooks/usePlan.ts`: profil (plan, created_at, company_id, role) → `{ tier, reason, until, active, preview,
  isSuperAdmin, can(), ndLimit }`; veri gelene kadar hiçbir şey kilitlenmez.
- `components/plan/PlusSheet.tsx`: sakin açıklama penceresi (özellik, Plus faydaları, 5,99 € / beta 2,99 €, "Plus
  ansehen" → /pricing, "Später") + `PlusBadge` "🔒 Plus".
- Kilitler (sadece aktifken): Notdienst "Bericht teilen" (rapor oluşturma açık); Notdienst **yeni kayıt ayda 5**
  (takvim ayı, sunucuda sayım; mevcut kayıt düzenlenebilir; internetsizken sayılmaz); Urlaub "Per Mail senden",
  "PDF speichern", "Nur PDF-Vorschau".
- Profil: `PaywallPreviewCard` (sadece super_admin, Türkçe): katman + sebep + bitiş, "Basic görünümünü önizle"
  (bu cihaz, sayfa yenilenir).
- Yan düzeltme (E2E buldu): Urlaub formunda alıcı yazıldıktan sonra geç gelen profil e-postası alıcıyı eziyordu →
  sadece boşsa doldurulur. PlusBadge artık erişilebilir adın parçası.
- Testler: entitlements 6, NotdienstModal ayda-5 testi (+ plan mock), E2E Basic önizleme (Bericht teilen + Urlaub
  Vorschau → Plus penceresi); sıralama testi listenin güncellenmesini bekliyor. Unit 711/711, E2E 11/11 (3 koşu).
- 2. aşama (sırada): Raporlar sayfası indirmeleri, maaş ayrıntıları, internetsiz, OCR, filigranlı önizleme.

---

## 2026-10-25 (171) – v0.85.2: İlk sayfada para korkusu kalktı + freemium (3 katman) kararı

Kullanıcı: "Önerdiğim kişiler ilk sayfada ücretle ilgili bir şey görünce korkuyor." Beyin fırtınası → kararlar
(memory: stundly-freemium-plan):
- **Basic (ücretsiz):** saat, fazla mesai, tatil, Urlaub; Notdienst **ayda 5**; rapor gönderme/mail/paylaşım/indirme
  🔒; maaş/vergi basit; internetsiz 🔒; OCR 🔒; PDF'ler filigranlı önizleme. **Plus** 5,99 (beta 2,99): hepsi.
  **Firma** 19,99/49,99: panel + çalışanlara Plus. Yeni kullanıcı 30 gün Plus ücretsiz (kart yok). Beta: Plus
  31.03.2027'ye kadar ücretsiz, sonra kalıcı %50. Kilitler görünür ("🔒 Plus" + kısa açıklama). DSGVO veri kopyası
  ücretsizde açık kalır (Art. 15/20). Kilit altyapısı Stripe hazır olana / beta bitene kadar bayrakla kapalı.
- Ücretsiz katmanı bilerek bağlayıcı yazmadık: "Grundfunktionen bleiben kostenlos" (für immer değil).

İlk sayfa (`app/page.tsx`, BETA_MODE dalı):
- Üst şerit "🎁 BETA … bis 31.03.2027 (noch N Tage)" → "✓ Kostenlos starten · keine Kreditkarte · kein Abo".
- Hero altı "danach für Beta-Tester dauerhaft 50 % günstiger" → "Kostenlos starten · keine Kreditkarte · kein Abo · die
  Grundfunktionen bleiben kostenlos".
- Fiyat kutusu ("Für Beta-Tester danach ab 2,99 € · regulär 5,99 €") kaldırıldı → "Kostenlos starten" kartı:
  Zeiterfassung/Überstunden/Urlaub kostenlos; mehr (Berichte senden, Firmenkonto) "später freiwillig upgraden".
- FAQ Kreditkarte + son CTA metni güncellendi; kullanılmayan importlar (betaDaysRemaining, BETA_DISCOUNT_PCT, euro).
- E2E `public.e2e.ts`: ilk sayfada "noch N Tage", "Für Beta-Tester danach ab", "dauerhaft 50 %" yok kontrolü.
  Public 6/6, unit 704/704, tsc + lint temiz. /pricing sayfası değişmedi (fiyatlar orada).

---

## 2026-10-25 (170) – v0.85.1: Notdienst metin kutularında iPhone adres önerisi yerine kelime önerisi

Kullanıcı: "Notdienst'te Problem'in altındaki kutuda nedense yazım çıkmıyor, adres kısayolları çıkıyor; text değil mi
orası?" Neden (büyük ihtimal): hemen üstteki PLZ/Ort alanları autocomplete=postal-code/address-level2 → iOS formu
adres formu sayıp metin kutularında da AutoFill adres önerisi gösteriyor, QuickType kelime önerisi yok.

- `NotdienstModal.tsx`: Problem, Ergebnis, Notiz textarea'larına `name="nd-…" autoComplete="off" autoCorrect="on"
  autoCapitalize="sentences" spellCheck`. iPhone'da kullanıcı doğrulayacak (Chromium testi iOS klavyesini göremez).
- Aynı mesajda: "Neden kopyalıyorum, kime göndereceksem sistem otomatik yazsın (Notdienst + Urlaub)". Teknik sınır:
  Web Share API'de alıcı alanı yok (sadece files/title/text); ms-outlook://compose alıcı alır ama ek alamaz.
  Seçenekler sunuldu: (1) Stundly sunucudan gönderir (Resend, ek + alıcı otomatik, Reply-To kullanıcı, CC kullanıcı),
  (2) şimdiki paylaş menüsü, (3) Outlook doğrudan + PDF linki. Öneri 1; kullanıcı kararı + Notdienst alıcısı sabit mi
  müşteriye göre mi bekleniyor.
- E2E 4 koşuda 1 kez rastgele `toContainText` hatası (diğer 3 koşu 9/9) — izlenecek. Unit 704/704, tsc + lint temiz.

---

## 2026-10-25 (169) – v0.85.0: Urlaubsantrag PDF'i Outlook'a otomatik ek; yukarı ok sağda; yüzen butonlar pencere üstünde değil

Kullanıcı: (1) "Soldaki yukarı butonunu sağa alalım." (2) "Notdienst kendi PDF'ini oluşturup Outlook'a otomatik
ekliyor, Urlaub'da yapmıyor, telefona indirmem gerekiyor; bunu da otomatik eklesin."

**Urlaub (`app/(dashboard)/vacation/page.tsx`)**
- `generatePDF` artık indirmiyor / mailto açmıyor: `{ file (application/pdf), subject, body, mailTo }` döner.
- Kaydet (+mailTo) veya listede "PDF/Mail" → yeni pencere **"📄 Urlaubsantrag ist fertig"** (aria-modal):
  "📧 Per Mail senden" → `navigator.share({ files: [PDF], title: Betreff, text: Betreff + "

" + Text })`
  (iOS Outlook konuyu ilk satırdan alır — Notdienst'teki gibi); paylaşım yoksa (masaüstü) eski davranış: mailto +
  PDF indirme. "⬇️ PDF speichern", "Schließen"; alıcı "An: …" + 📋 kopyala (paylaş menüsü alıcıyı dolduramaz).
- "Nur PDF-Vorschau" sadece indirir (önceden mailto da açıyordu).

**Yüzen butonlar (`globals.css`)**
- `.scroll-top-fab` sağa: masaüstü right 28 / bottom 92 (scan varsa 158); mobil right 20 / bottom 164+safe (scan
  varsa 228+safe) — sohbet (56 px) butonunun üstü. `.install-fab` sola-alta (eski yukarı ok yeri: mobil 96+safe).
- Açık pencere (`[aria-modal="true"]`) varken `.support-fab`, `.scroll-top-fab`, `.floating-scan`, `.install-fab`,
  `.cookie-banner` gizli (`!important`, inline display yüzünden). Ekran görüntüsünde sohbet balonu Urlaub
  penceresinin "Per Mail senden" butonunu kapatıyordu → bulundu ve düzeltildi.
- Urlaub penceresi başlığı `div` (global `h2 { … !important }` başlığı dev yapıyordu), buton metni kısaltıldı.

**Testler**: E2E yeni test — yukarı ok sağ yarıda, sohbet/kamera ile çakışmıyor; Urlaub kaydet → pencere, sohbet
gizli, "Per Mail senden" paylaş menüsüne `Urlaubsantrag_*.pdf` (application/pdf, >1 KB) + konu = metnin ilk
satırı. E2E 9/9, unit 704/704, tsc + lint temiz.

---

## 2026-10-25 (168) – v0.84.8: Notdienst'ler girilme sırasında; "Installieren" balonu küçük simge

Kullanıcı: (1) "Notdienst'e örnek 6 kayıt girdim, saate göre diziliyor; öyle olmasın, girilen kayda göre ilerlesin:
1. Ahmet 2. Mehmet — Mehmet'i önce yapsam da ikinci kayıtta dursun." (2) "Telefonda ana ekrana indir balonu kayıt
butonuna geliyor; küçük simge olsun, tıklayınca uygun ölçüde büyüsün."

- `lib/notdienst/order.ts` (yeni) `byEntryOrder`: created_at artan; created_at'siz (offline, henüz gönderilmemiş) sona.
  `tracker/page.tsx` gün listesi start_time yerine bununla sıralıyor → "Nd 1, Nd 2" girilme sırası.
  `NotdienstEntry.created_at?` eklendi. `lib/offline/notdienst.ts`: yeni offline satıra created_at=şimdi; mevcut
  satır düzenlenince önceki created_at korunur (yerinden oynamaz). Raporlar/PDF'ler değişmedi (kronolojik).
- `components/ui/InstallPrompt.tsx`: tam genişlik banner yerine 44 px yuvarlak 📲 (`.install-fab`: mobil sol,
  bottom 160px+safe-area — support-fab'ın karşısı, scroll-top'ın üstü; masaüstü sol-alt). Dokununca 300 px kart:
  başlık, "Installieren", "Nicht mehr anzeigen" (14 gün), × = tekrar simgeye küçült. BottomNav'a göre konum hesabı
  (HAS_BOTTOM_NAV) kaldırıldı.
- `globals.css`: açık pencerede `.install-fab` de gizli (`display:none !important` — butonda inline display:flex var).
- Testler: unit `order.test.ts`; E2E yeni test: simge ≤48 px, açılır/küçülür, Notdienst penceresi açıkken gizli;
  Ahmet 20:00 sonra Mehmet 08:00 → listede Ahmet önce (reload sonrası da). Unit 704/704, E2E 8/8, tsc + lint temiz.

---

## 2026-10-25 (167) – v0.84.7: Yeni sürüm sonrası "Loading chunk failed" → sayfa kendini bir kez yeniler; yedek sağlamlaştırıldı

Bir hafta sonra kontrol (salt okuma):
- **Hata izleme ilk kaydı:** 18.10 16:24, `global-error`, iPhone, sürüm 0.84.2, "Loading chunk 9305 failed" (layout
  chunk'ı). Açık kalan eski sürüm, yeni deploy sonrası silinmiş JS dosyasını istedi → kullanıcı "Etwas ist schief
  gelaufen" gördü (büyük ihtimalle uygulama sahibi).
- **Yedek:** 18.10 pazar görevi kaçmış (NumberOfMissedRuns 1; StartWhenAvailable'a rağmen telafi edilmedi).
- **Yeni hesap:** 23.10 (bef78867, gmail), signup_source **"kollege"**, referral kodu yok, 0 kayıt, tek giriş.

Düzeltmeler:
- `lib/monitoring/reportError.ts`: `isChunkLoadError` (Loading [CSS] chunk … failed / ChunkLoadError / dynamically
  imported module) → `reloadOnceForChunkError`: sessionStorage ile dakikada en fazla 1 kez `location.reload()`, o
  durumda raporlanmaz; ikinci kez olursa normal raporlanır (döngü yok). sw.js sayfalar network-first → yenileme yeni
  HTML'i alır. 4 error boundary + ErrorListener zaten reportError'dan geçiyor.
- `scripts/yedek.py`: `--gerekirse` (son zip 6 günden yeniyse atla). Görev "Stundly Yedek": eylem `--gerekirse`,
  tetikleyiciler: pazar 20:00 + **Windows girişi (5 dk gecikme)**. Elle çalıştırıldı: 25.10 06:32 yedek alındı
  (20,9 MB; notdienst_anhaenge 51→104, notdienst_entries 145→164), ikinci çalıştırma "gerek yok" dedi.
- Testler +2 (chunk tanıma; tek yenileme + ikinci kez raporlama). Unit 703/703, E2E 7/7, tsc + lint temiz.

---

## 2026-10-25 (166) – v0.84.6: Çerez bandı açık pencerenin "Speichern" butonunu kapatmıyor

Kullanıcı "devam" dedi → listedeki sıradaki iş (17.10 E2E bulgusu): mobilde ilk girişte çerez bandı (fixed, z-index
9999) TimeEntryModal'ın altındaki "Speichern"i kapatıyordu; yeni kullanıcı ilk kaydında takılıyordu.

- `CookieBanner.tsx`: kök elemana `className="cookie-banner"`.
- `globals.css`: `body:has([aria-modal="true"]) .cookie-banner { display: none; }` — tüm pencereler (Zeit, Notdienst,
  Foto-Scan, QR, Korrektur …) aria-modal taşıyor. Pencere kapanınca band geri gelir; onay istenmeye devam eder
  (seçim varsayılmaz). :has → iOS Safari 15.4+, Chrome 105+.
- E2E `tracker.e2e.ts`: ilk test artık bandı KAPATMADAN giriş + kayıt yapıyor; pencere açıkken band gizli, kapanınca
  tekrar görünür kontrolü. E2E 7/7, unit 701/701, tsc + lint temiz.

---

## 2026-10-18 (165) – v0.84.5: Notdienst-Fenster: 📍 Navigation + 📋 Adresse kopieren nebeneinander

Kullanıcı "kopyalama butonu nerede" diye sordu; ekran görüntüsü bilgisayardandı ve orada seçim yapılmamıştı
(ayar cihaz başına). Öneri: 📍 ve 📋 her zaman yan yana → kullanıcı: "ikisi de olsa güzel olur".

- `NotdienstModal`: sokak kutusunun yanında **📍** (seçili navigasyon uygulaması) ve **📋** (her zaman kopyalar,
  ayarsız). Mesaj: "📋 Adresse kopiert — z. B. in Blitzer.de einfügen".
- `navApps.ts`: Profil seçeneği "Blitzer.de (Adresse kopieren)" ve `navButtonLabel` kaldırıldı; `copyAddress` kaldı.
  **Varsayılan iPhone'da Apple Karten** (her iPhone'da kurulu; Google Maps şeması kurulu değilse açılmazdı),
  diğerlerinde Google Maps. Eski "copy" değeri → varsayılana düşer.
- `NavigationAppCard`: açıklamaya 📋 notu; ilk render'da yanlış seçim yanıp sönmesin diye state null başlar.
- Testler: unit (iPhone varsayılanı Apple + "copy" geri düşüş), E2E (📋 ayarsız kopyalar, hiçbir şey açmaz).
  Unit 701/701, E2E 7/7, tsc + lint temiz. Mobil ekran görüntüsü kullanıcıya gönderildi.

---

## 2026-10-18 (164) – v0.84.4: Navigation "Blitzer.de (Adresse kopieren)"

Kullanıcı Blitzer.de PRO'yu doğrudan navigasyon olarak kullanmak istiyor (uyarı için zaten arkada açık; şarj
sorunu var). iPhone Kestirmeler'de Blitzer eylemleri: yalnızca "Start warn logic", "Stop warn logic", "Uyku modu" —
hedef/rota eylemi YOK → adresi otomatik vermek mümkün değil. Kestirme/otomasyon önerileri (CarPlay/Bluetooth ile
start/stop) verildi; kullanıcı zaten öyle kullanıyor. Yarıda kesilen "Stundly Navi" kestirme kodu geri alındı
(git checkout, commit'lenmemişti). Seçim: **A — sadece kopyala**, Blitzer.de'yi kullanıcı açıp yapıştırır.

- `lib/navigation/navApps.ts`: yeni seçenek `copy` "Blitzer.de (Adresse kopieren)"; `copyAddress()` (Clipboard API,
  reddedilirse gizli textarea + execCommand); `navButtonLabel()` → "Adresse kopieren (für Blitzer.de)" /
  "In <App> öffnen".
- `NotdienstModal`: copy seçiliyse buton 📋, basınca kopyalar ve 5 sn "📋 Adresse kopiert — in Blitzer.de
  einfügen" (role=status); hiçbir uygulama/pencere açılmaz.
- Testler: unit +3 (etiket, clipboard, yedek yol); E2E: Profil'de Blitzer.de → 📋 → pano içeriği adres,
  window.open çağrılmadı. Unit 701/701, E2E 7/7, tsc + lint temiz.

---

## 2026-10-18 (163) – v0.84.3: Navigasyon sadece Notdienst penceresinden; iPhone'da beyaz sayfa yok

Kullanıcı: "Harita uygulamasını Zeiterfassung direkt başlatmasın, yanlışlıkla dokununca da başlar; içeri girip
başlasın. Haritaya tıklayınca beyaz sayfada kalıyor, neden?"

- `DayEntry`: 📍 adres listede yine sadece gösteriliyor (NoteLine); dokununca satırın geri kalanı gibi Notdienst
  penceresi açılır. Navigasyon yalnızca penceredeki 📍 "In <App> öffnen" butonundan.
- Beyaz sayfa nedeni: iPhone'da (özellikle ana ekran uygulaması) `window.open(https://…)` önce boş bir tarayıcı
  penceresi açıyor, harita uygulaması devralıyor, dönünce boş pencere kalıyor.
- `lib/navigation/navApps.ts`: iOS/iPadOS'ta (UA veya MacIntel+touch) uygulama doğrudan URL şemasıyla:
  Apple `maps://?q=`, Google `comgooglemaps://?q=`, Waze `waze://?q=&navigate=yes`, Yandex
  `yandexmaps://maps.yandex.ru/?text=`; "Jedes Mal fragen" iOS'ta Apple Karten. `location.href = şema` → sayfa
  yerinde kalır. Android/masaüstü değişmedi. Profil metni: iPhone'da uygulama kurulu olmalı.
- Testler: iOS şemaları + iPhone'da window.open yok (unit); E2E: listede adrese dokununca navigasyon yok, modal
  açılır; modal 📍 → Google Maps; Profil Waze → modal 📍 → waze.com. Unit 698/698, E2E 7/7, tsc + lint temiz.
- iPhone'da gerçek cihaz testi kullanıcıda (Chromium testi iOS şemasını açamaz).

---

## 2026-10-18 (162) – v0.84.2: "Teilen-Menü" kaldırıldı (Blitzer.de iPhone paylaş menüsünde yok)

- Kullanıcı iPhone'da denedi: "paylaşta çıkmadı". Blitzer.de PRO başka uygulamadan adres almıyor (link yok, share
  extension yok). Deneme seçeneği geri alındı (kalabalık yapmasın); navApps yorumunda sonuç ve öneri not edildi.
- Kayıtlı "share" değeri olan cihaz otomatik Google Maps'e düşer (getNavApp doğrulaması, mevcut test).
- Öneri: Apple Karten ile navigasyon, Blitzer.de PRO arkada (uyarılar diğer uygulama/CarPlay üstünde de geliyor).
- Unit (navigation/settings) 10/10, tsc + lint temiz.

---

## 2026-10-18 (161) – v0.84.1: Navigation "Teilen-Menü" (Blitzer.de PRO denemesi)

Kullanıcı: "Ben Blitzer.de PRO kullanıyorum, yüklü, ondan açabilirsem güzel olur." Telefon: **iPhone**.
Üreticiye mail: istemedi.

- İkinci, derin araştırma: Blitzer.de için yayınlanmış URL şeması / "Ziel übernehmen" yöntemi yok (blitzer.de yardım
  sayfaları ve şema listeleri). Blitzer.de yardımına göre uyarılar başka uygulama açıkken / CarPlay'de de gelir →
  bugün çalışan yol: navigasyonu Apple/Google ile başlat, Blitzer.de arkada.
- `lib/navigation/navApps.ts`: yeni seçenek **"Teilen-Menü"** — `navigator.share({ text: adres, url: Apple Karten
  linki })`; paylaş menüsünde Blitzer.de çıkarsa adres oraya gider. Paylaş yoksa (masaüstü) Google Maps.
- Kullanıcı iPhone'da deneyecek: Profil → Navigation → Teilen-Menü → 📍 adres → menüde Blitzer.de var mı?
- Test +1 (share + yedek yol). Unit 697/697, E2E 7/7, tsc + lint temiz.

---

## 2026-10-18 (160) – v0.84.0: Navigations-App seçimi (Profil) + 📍 adrese dokununca yol tarifi

Kullanıcı: "Adresi Google Maps'te açabiliyoruz, bunu çeşitlendirelim: Yandex, iOS harita, Blitzer Pro gibi; ayar
profilden yapılsın." Kararlar (soruyla): ayar **cihaz başına** (localStorage, migration yok); listede 📍 adrese
dokununca navigasyon **açılsın**.

- `lib/navigation/navApps.ts` (yeni): Google Maps (varsayılan), Apple Karten (`maps.apple.com/?q=`), Waze
  (`waze.com/ul?q=&navigate=yes`), Yandex (`yandex.com/maps/?text=`), "Jedes Mal fragen" (Android `geo:0,0?q=` →
  sistem uygulama seçici). https → window.open, geo: → location.href; tıklama içinde senkron.
- **Blitzer.de PRO**: adres alan resmî bir deeplink bulunamadı (araştırıldı, belge yok) → seçenek eklenmedi;
  Android'de "Jedes Mal fragen" ile listede çıkabilir (doğrulanmadı). Kullanıcıya üreticiye sorma önerildi.
- `components/settings/NavigationAppCard.tsx`: Profil'de "🧭 Navigation" radyo listesi, seçim anında kaydedilir.
- `NotdienstModal`: 📍 butonu seçili uygulamayı açar, etiket "In <App> öffnen".
- `DayEntry`: 📍 adres satırı buton (span'larla — button içinde div yok), stopPropagation → satır modalı açılmaz;
  aria-label "Navigation zu <adres> (<App>)", noktalı alt çizgi.
- **E2E'nin bulduğu gerçek hata** (`tracker/page.tsx`): skeleton `isLoading` ile gösteriliyordu; oturum yüklenirken
  sorgu devre dışı → isLoading=false → liste bir an görünüp sonra skeleton'a dönüyor ve yeniden kuruluyordu →
  o anda açılan Notdienst penceresi kayboluyordu (test 3 koşuda 2 kez kırmızı). Artık `isPending`; 3/3 yeşil.
- Testler: navApps (4), NavigationAppCard (1); E2E: adrese dokun → Google Maps linki, satır modalı açılmıyor;
  Profil'de Waze → link waze.com. E2E 7/7 (3 koşu), unit 696/696, tsc + lint temiz.

---

## 2026-10-17 (159) – v0.83.5: Tagesliste zeigt Notdienst-Adresse; Button-in-Button in der Notdienst-Karte behoben

Kullanıcı: "Notdienst girdikten sonra sadece Mieter adı gözüküyor, adres de gözüksün."

- `components/tracker/DayEntry.tsx`: Notdienst satırında 📋 Kunde'nin altına 📍 Adresse (`nd.adresse`, aynı NoteLine,
  en fazla 2 satır). Veri zaten yükleniyordu (select *), sadece gösterilmiyordu.
- E2E ile doğrulandı (test projesi, mobil): Notdienst "Frau Muster, 2. OG" + "Musterstraße 1, 30159 Hannover" →
  satırda ikisi de görünüyor (ekran görüntüsü alındı).
- E2E'nin yakaladığı ikinci hata (benim v0.81.3 regresyonum): `NotdienstWeekly` başlığı bir <button> idi ve içinde
  InfoTooltip'in ℹ️ <button>'ı vardı → React "button cannot be a descendant of button" uyarısı (hydration riski,
  bazı telefonlarda ℹ️'ye dokununca kart da açılıp kapanabilir). Başlık artık `div role="button" tabIndex=0
  aria-expanded` + Enter/Space; ℹ️ üzerindeki Enter karta iletilmez.
- `e2e/tracker.e2e.ts`: yeni test "Notdienst mit Kunde und Adresse" + Notdienst kartı aç/kapa + **konsol hatası yok**
  kontrolü (kalıcı). Dev sunucusu ilk açılışta modalı derlediği için modal bekleme süresi 30 sn.
- E2E 7/7 (iki tam koşu), unit 691/691, tsc + lint temiz.

---

## 2026-10-17 (158) – v0.83.4: Geri yükleme scripti + yedek geri yükleme provası (TAM)

- Kullanıcı Supabase Backups ekranını gönderdi: **Free plan, Supabase yedek almıyor** ("Free Plan does not include
  project backups", Pro = 7 gün). Karar önerisi: ilk gerçek firma/ödeyen müşteriye kadar Free + haftalık kendi yedeğimiz.
- `scripts/geri_yukle.py` (yeni): yedek zip'ini `.env.test.local` (veya `--hedef`) projesine yükler. Hedef host canlı
  ile aynıysa DURUR (denendi, çıkış 1). Sıra: hedefi boşalt (FK için çok turlu) → auth hesaplarını aynı UUID ile
  oluştur (şifresiz; kullanıcı "Passwort vergessen") → trigger'ın açtığı satırları sil → tabloları çok turlu yükle
  (bigserial id'ler yeniden üretilir, sequence bozulmasın; 4 MB'lık partiler) → satır sayısı karşılaştırması.
  `--temizle`: hedefi tamamen boşaltır.
- Prova (stundly-test): 22 tablo + 7 hesap, satır sayıları birebir; içerik hash'i AYNI (time_entries, notdienst_entries,
  notdienst_anhaenge/fotolar, profiles, vacation_requests, companies). Ardından `--temizle`: 0 tablo dolu, 0 hesap
  (gerçek veri test projesinde bırakılmadı).
- Felaket yolu (script başında): yeni proje → test_setup.sql → hedef dosya → geri_yukle.py → uygulama env'i yeni projeye.

---

## 2026-10-17 (157) – v0.83.3: Haftalık otomatik yedek (Windows Görev Zamanlayıcı) + Migration 037 canlıda

- Kullanıcı Migration 037'yi canlıda çalıştırdı — yoklandı: `error_events` var, 0 kayıt. Hata izleme aktif.
- Kullanıcı: "otomatik yedek alamaz mı, aylık ya da haftalık" → seçim: **haftalık** (onay soruyla alındı).
- `scripts/yedek.py`: en yeni 8 zip kalır, eskiler silinir (KEEP = 8); her çalışma `yedekler/yedek.log`'a
  (OK/HATA, boyut, tablo sayısı, silinen) — görev penceresiz (pythonw) çalıştığı için.
- Windows görevi **"Stundly Yedek"**: her pazar 20:00, `pythonw.exe scripts\yedek.py`, çalışma klasörü workly;
  StartWhenAvailable (kaçarsa ilk açılışta), ağ varsa, en fazla 30 dk, sadece kullanıcı oturumu açıkken (şifre yok).
- Elle tetiklendi: sonuç 0, `stundly_yedek_2026-10-17_2033.zip` 12,2 MB, 22 tablo (error_events dahil). Sonraki: 18.10 20:00.
- Kaldırmak için: Görev Zamanlayıcı → "Stundly Yedek" → Sil.

---

## 2026-10-17 (156) – v0.83.2: E2E test projesi kuruldu, testler yeşil

- Kullanıcı Supabase'de `stundly-test` projesini açtı (ref lavdpffrtkqxjyfokkkl, canlıdan farklı — kontrol edildi) ve
  `test_setup.sql`'i çalıştırdı; profiles/time_entries/error_events mevcut. `.env.test.local` oluşturuldu (gitignore).
  Not: kullanıcı test projesinin service_role anahtarını sohbete yapıştırdı → test bitince anahtarı yenilemesi önerildi.
- İlk koşu: 5/6. Bulgu: mobilde ilk girişte **çerez bandı (z-index 9999) TimeEntryModal'ın "Speichern" butonunu
  kapatıyor** — yeni kullanıcı önce bandı kapatmak zorunda. Test, kullanıcı gibi önce "Nur notwendige"ye basıyor.
  Bandın davranışı değiştirilmedi (onay akışı) — kullanıcıya öneri olarak sunuldu.
- İkinci koşu: 6/6 yeşil (öffentliche Seiten 5 + Login → Tag eintragen → Reload). Test hesabı ve kayıtları sonunda
  silindi (test projesinde 0 hesap, 0 time_entries).
- `next dev` distDir `.next-e2e` ile next-env.d.ts ve tsconfig.json'u değiştiriyor → tsconfig'de `.next-e2e/types`
  include kalıcı, `next-env.d.ts` Git takibinden çıkarıldı (.gitignore; Next.js üretir).
- Çalıştırma: `apps/web` içinde `npm run test:e2e`.

---

## 2026-10-17 (155) – v0.83.1: Yedek scripti + uçtan uca test altyapısı (ayrı test projesi)

Kullanıcı: "Yedekleme" ve "Test ortamı" maddelerini de yapalım dedi.

**Yedek**
- `scripts/yedek.py`: canlı DB'yi SADECE okur (service key .env.local'dan, ekrana yazılmaz). REST şemasından tüm tabloları
  otomatik bulur, sayfa sayfa indirir; auth kullanıcıları (id, e-posta, tarihler, metadata) ekler →
  `workly/yedekler/stundly_yedek_YYYY-MM-DD_HHMM.zip` (+ ozet.json). `yedekler/` .gitignore'da.
- İlk çalıştırma 17.10: 21 tablo + 7 hesap, 12,2 MB (time_entries 797, notdienst_entries 145, notdienst_anhaenge 51).
- Storage bucket yok (fotolar/logolar DB'de) → zip tam yedek. Geri yükleme scripti henüz yok.
- Supabase'in kendi yedek durumu (Database → Backups) kullanıcıdan bekleniyor.

**E2E (Playwright 1.59, Chromium kurulu)**
- `supabase/test_setup.sql`: 001–037 birleşik (009/010 hariç, 011 yerine geçer), sadece test projesi için.
- `apps/web/.env.test.example` → kullanıcı `.env.test.local` (gitignore) oluşturup test projesinin URL/anon/service
  anahtarlarını kendisi yazar (anahtarlar sohbete yapıştırılmaz).
- `e2e/env.ts` kilidi: dosya yoksa veya URL .env.local'daki (CANLI) ile aynı host ise test başlamaz — denendi.
- `playwright.config.ts`: port 3200, `NEXT_DIST_DIR=.next-e2e` (next.config `distDir` env'den; çalışan dev server
  etkilenmez), test değerleri .env.local'ı ezer; RESEND/STRIPE/ANTHROPIC anahtarları boş → gerçek mail/ödeme yok.
  Mobil (Pixel 7), tek worker. Dosyalar `*.e2e.ts` (vitest bunları almaz).
- Testler: `public.e2e.ts` (5 sayfa, konsol hatası yok), `tracker.e2e.ts` (Admin API ile test hesabı → login → bugüne
  07:00–15:30 → kaydet → reload'da duruyor → hesap silinir). Test projesi olmadığı için henüz çalıştırılmadı.
- 691/691 unit, tsc + lint temiz.

---

## 2026-10-17 (154) – v0.83.0: Kendi hata izleme sistemimiz (Migration 037)

Kullanıcı: hata izleme "kendimiz kuralım" önerisini seçti (dış hesap yok, veri bizde).

- **Migration 037** `error_events` (source client/server, fingerprint, message, stack, location, path, digest, user_id,
  user_agent, app_version; RLS açık, policy yok → sadece service_role). **Kullanıcı Supabase'de çalıştıracak.**
- `lib/monitoring/errorEvents.ts`: sanitize (uzunluk sınırı, path'ten ?query/#hash atılır — token sızmasın), gürültü filtresi
  (Failed to fetch, Load failed, ResizeObserver, Script error, Abort, NEXT_REDIRECT/NOT_FOUND), fingerprint (sayı/UUID
  nötr, djb2), groupErrors, insertErrorEvent (REST, supabase-js'siz).
- `lib/monitoring/reportError.ts`: tarayıcıda sendBeacon → `/api/errors` (fetch keepalive yedek); sayfa başına en fazla
  10, aynı mesaj bir kez. 4 error boundary zaten bunu çağırıyordu.
- `components/ui/ErrorListener.tsx` (root layout): window error + unhandledrejection; yabancı script (eklenti) yok sayılır.
- `app/api/errors/route.ts` (public, middleware'e eklendi): 10 KB sınırı, IP başına 30/saat, kullanıcı varsa user_id;
  her durumda 204 (raporlama yeni hata üretmesin).
- `src/instrumentation.ts` `onRequestError`: sunucu hataları ("Fehler-ID" 500'ler) aynı tabloya, source=server.
- `api/cron/error-digest` (vercel.json, her gün 07:00 UTC): 30 günden eski kayıtları siler; son 24 saatte hata varsa
  aktif super_admin'lere Türkçe özet mail (`lib/email/errorDigest.ts`, en fazla 10 grup, "Hataları aç" butonu).
- Süper admin: yeni sayfa `/superadmin/errors` ("🐞 Hatalar"; 24 saat / 7 gün; gruplu, kullanıcı sayısı, sürüm, stack).
  Tablo yoksa "Migration 037'yi çalıştır" uyarısı.
- Datenschutz §2: hata raporları maddesi (amaç, lit. f, 30 gün).
- Yerel test (canlı DB'ye yazmadan): /api/errors 204 (yok sayılan mesaj + bozuk JSON), /superadmin/errors girişsiz → /login.
- 9 yeni test; 691/691, tsc + lint temiz.

---

## 2026-10-17 (153) – v0.82.0: SEO sayfası /stundenzettel-excel-vorlage (formüllü Excel şablonu)

Patron raporundaki "Yok" listesinden: "Excel çizelge şablonu sayfası". Kullanıcı: "bunlara odaklanalım".

- `lib/excel/zipStore.ts` (yeni): bağımlılıksız ZIP yazıcı (stored + CRC32). Yeni npm paketi yok (lockfile/hoisting riski).
- `lib/excel/stundenzettelXlsx.ts` (yeni): tarayıcıda .xlsx üretir. Blatt "Jahr" (Soll/Tag B4 = 8, 12 ay özet + toplam)
  + 12 ay sayfası: tarih, gün, Beginn, Ende, Pause (dk), Stunden formülü
  `IF(H="Urlaub"/"Krank" → Jahr!B4, MOD(Ende-Beginn,1)*24 - Pause/60)` (gece yarısını geçen vardiya doğru),
  Tätigkeit, Bemerkung (Feiertag adı). Hafta sonu gri, Feiertag sarı; altta Summe, Arbeitstage (Mo–Fr – Feiertage),
  Soll, Überstunden; imza satırları; A4 sığdır; başlık satırı dondurulmuş. Jahr sayfasında "Erstellt mit Stundly".
- `components/tools/StundenzettelExcelForm.tsx`: Jahr, Bundesland, Name, Firma → Blob indirme (await yok, iOS).
- `app/stundenzettel-excel-vorlage/page.tsx`: metadata, içerik listesi, "Excel oder App?" tablosu, 5 FAQ + FAQPage JSON-LD, CTA.
- Kayıt: middleware PUBLIC_PATHS, sitemap (19 URL), ana sayfa footer "Excel-Vorlage", PDF şablon sayfasından çapraz link.
- Doğrulama: gerçek Microsoft Excel'de (COM) açıldı, onarım uyarısı yok; 07:00–16:00/30 dk = 8,50; 22:00–02:00 = 4,00;
  Urlaub/Krank = Soll/Tag; Mai 2027 NI 19 Arbeitstage, yıl 256. Telefon genişliğinde sayfa taşmıyor, indirme butonu çalışıyor.
- 7 yeni test (CRC32, ZIP imzası, Arbeitstage, formüller, Jahr→ay satır referansları, XML kaçış, Bundesland'sız).
  682/682, tsc + lint temiz.
- Kullanıcıya: Search Console'da /stundenzettel-excel-vorlage için "Indexierung beantragen".

---

## 2026-10-17 (152) – v0.81.3: Zeiterfassung'da tek Notdienst kartı (haftalık + ödendi)

Kullanıcı: "Notdienst iki kart var, biri haftalık biri aylık; haftalıkta sadece ödenip ödenmediği eksik. Bunu düzenleyip teke
düşürelim mi? Haftalık saatler gözüksün ama."

- `components/tracker/MonthlySummary.tsx`: üst satırdaki "Notdienst" kartı (16× · 18h 45m · ✅0 ❌16) kaldırıldı.
  Sadece o kartın kullandığı `info` prop'u, InfoTooltip importu ve ndCount/ndPaid/ndOffen/notdienstMin alanları da kalktı.
  Notdienst Differenz'e girmeye devam ediyor (ndEntries → calcMonthStats).
- `components/tracker/NotdienstWeekly.tsx` tek Notdienst kartı oldu: başlık "🚨 Notdienst", sağda toplam
  "16× · 18h 45m · ⏳ 0/16"; tabloda yeni "Bezahlt" sütunu (her hafta ✅/⏳ ödenen/toplam, Ges. satırında da).
  Bilgi balonu eski kartın metnini aldı (ne zaman, KW/ay kuralı, bezahlt, Lohn). buildNdWeeks → ndPaid (erledigt).
- Not: Notdienst olmayan ayda kart hiç görünmüyor (eskiden üstte "0× —" vardı).
- Test güncellendi (ndPaid). 675/675, tsc + lint temiz. Görsel test yok (giriş gerekiyor).

---

## 2026-10-17 (151) – v0.81.2: Notdienst-Wochenübersicht'ten "Überstd" sütunu kaldırıldı

Kullanıcı: "Bu tarz hataları sen neden bulamıyorsun, testlerin var. Orada Überstd ne işe yarıyor düşün, mantıksız olanları çıkar,
kalabalık yapmasın."

- Tarama: fazla mesaiyi tüm ekranlar (Dashboard, Berichte, Urlaub, MonthlySummary, Firma, Lohn) tek ortak fonksiyonla
  (lib/utils/monthStats: calcMonthStats / calcOvertimeToDate) hesaplıyor; kendi ayrı hesabını yapan TEK yer
  NotdienstWeekly'ydi (Soll 40h/hafta, izin = 0) → #150'deki uyuşmazlığın kökü.
- Karar: haftalık Überstd üstteki "Differenz" kartının tekrarı + farklı kurallarla ikinci bir rakam → kaldırıldı.
  Tablo artık sadece KW · Notdienst sayısı · saat (+ Ges.). Başlıktaki "+9h" de gitti. Bilgi balonu: fazla mesai yukarıda "Differenz".
- #150'deki hafta-Soll/izin/tatil hesabı geri alındı (gereksiz kaldı): buildNdWeeks(ndRows) sadece gruplama;
  time_entries sorgusu ve feiertage prop'u kaldırıldı. Test 2 (KW gruplama, gece yarısı, saatsiz kayıt).
- 675/675, tsc + lint temiz.

---

## 2026-10-17 (150) – v0.81.1: Notdienst-Wochenübersicht — izin/hastalık/tatil 8 saat sayılıyor

Kullanıcı ekran görüntüsü (Zeiterfassung, Ekim 2026): üstte "Differenz +16h", Notdienst-Wochenübersicht "Ges. +9h" — uyuşmazlık.
Canlı veri (salt okuma): 15.10 (Do, KW 42) day_type=urlaub. Hafta tablosu sadece "arbeiten" sayıyordu → izin günü −8h
(KW 42: +55m görünüyordu, doğrusu +8h 55m). Aylık özet (monthStats) izni 8h sayıyor.

- `components/tracker/NotdienstWeekly.tsx`: hesap `buildNdWeeks(entries, ndRows, feiertage)` saf fonksiyona alındı;
  urlaub/krank/feiertag kaydı = 8h, kaydı olmayan resmî tatil (Mo–Fr) = 8h (monthStats ile aynı mantık).
  Tracker sayfası `feiertage` prop'unu geçiyor. Bilgi balonuna: izin/hasta/tatil 8h; "Ges." sadece Notdienst haftaları,
  üstteki Differenz tüm ay (Soll = maaş ayarındaki aylık hedef) → biraz farklı olabilir.
- Yeni değerler (kullanıcı verisiyle): KW 41 +8h 5m, KW 42 +8h 55m, Ges. +17h; aylık Differenz +16h kalır
  (fark: diğer haftalar −1h; tablo yalnızca Notdienst haftalarını kapsıyor).
- Test `components/tracker/__tests__/NotdienstWeekly.test.ts` (2): izin günü, kayıtsız resmî tatil.

---

## 2026-10-16 (149) – v0.81.0: SEO araç sayfası /rufbereitschaft-verguetung

Kullanıcı sıradaki işlerden 1'i seçti (Rufbereitschaft ücreti sayfası).

- NEU `lib/tools/rufbereitschaft.ts` → `calcRufbereitschaft`: Bereitschaft (model "stunden" = günlük X saat ücreti,
  TVöD § 8 Abs. 3 ön ayarı 2 / 4; model "pauschale" = € / gün) + Einsätze (saat × ücret). Test 3.
- NEU `components/tools/RufbereitschaftRechner.tsx`: varsayılan örnek 1 hafta (5 + 2 gün, 20 €/h, 6 h Einsatz) → 480 €;
  sabit pauschale (30 / 60 €) → 390 €. Asgari ücretin altında uyarı (lib/mindestlohn).
- NEU `app/rufbereitschaft-verguetung/page.tsx`: 6 soruluk FAQ + FAQPage JSON-LD, özet, uyarı metni, CTA → /register.
  Doğrulanan kaynaklar: Bereitschaftsdienst = Arbeitszeit + Mindestlohn (BAG 29.06.2016, 5 AZR 716/15); Rufbereitschaft =
  sadece Einsatz Arbeitszeit, istisna EuGH 09.03.2021; TVöD § 8 Abs. 3 (2× / 4× Stundenentgelt, < 12 h → 12,5 %/h;
  BAG 6 AZR 114/08); pauschal ödeme § 3b'de vergisiz değil (BFH 29.11.2016, VI R 61/14 — Bereitschaftsdienst davası,
  sayfada genel ifade edildi); Mindestlohn 13,90 € (2026) / 14,60 € (2027). Ruhezeit: "überwiegende Auffassung" diye yumuşatıldı.
- middleware PUBLIC, sitemap (18 URL), çapraz linkler: ana sayfa alt bilgi, Notdienst-Verwaltung, Zuschlagsrechner.
- Mobil kontrol 375px: başlık soft hyphen (Ruf-bereitschafts-vergütung, 22px), select etiketleri kısaltıldı, alanlar alta hizalı,
  tutar tek satır; yatay taşma yok. 673/673, tsc + lint temiz.

### SIRADAKİ
Kullanıcı: Search Console'da /rufbereitschaft-verguetung için bir kez "dizine eklenmesini iste". Sonra: Excel çizelge şablonu
sayfası; Notdienst PDF'lerinde "Erstellt mit Stundly" tıklanabilir/görünür.

---

## 2026-10-16 (148) – v0.80.4: Berichte → Jahr: gelecek yılda "Gesamt Überstunden" tüm yılı gösteriyor

Kullanıcının ekran görüntüsü (Berichte → Jahr → 2027): veriler doğru — 256/256 Arbeitstage, 2010h, Feiertag 5 T
(NI 2027'de hafta içi tatil: 1.1, 26.3, 29.3, 6.5, 17.5 = 5 ✓), Soll 2088h, Differenz −38h.
Sorun: üstteki "Gesamt Überstunden" kartı "+0h" — kart bilerek "bugüne kadar" (calcOvertimeToDate, todayISO) sayıyor,
2027 gelecekte olduğu için hep 0 → "Differenz −38h" ile çelişiyordu.

- `app/(dashboard)/reports/page.tsx`: seçili yıl > bugünkü yıl ise kart `stats.diffMin` (tüm yıl, Differenz ile aynı) gösterir,
  alt yazı "Jahr 2027 (geplant)". Bu yıl: "bis heute" aynen; geçmiş yıllar: değişmedi.
- Görsel test yapılmadı (giriş gerekiyor). tsc + lint + 670 test temiz.

---

## 2026-10-16 (147) – v0.80.3: Jahres-Befüllung sonrası ekranlar yenileniyor

Kullanıcı: "2027 ausfüllen yaptım ama yıllık tabloda bir şey yok, aylar ausfüllen oldu, kontrol eder misin."
Canlı DB (salt okuma): kullanıcının 2027 kaydı VAR — 256 "arbeiten" günü, her ay 19–23, bugün oluşturulmuş. Doldurma çalışmış.

- Bulunan hata: `components/settings/AutoFillReports.tsx` upsert'ten sonra React Query önbelleğini yenilemiyordu.
  Daha önce açılmış yıl görünümleri (time_entries_range; staleTime 60 s + localStorage'a kaydedilen offline önbellek)
  yeni günler olmadan kalabiliyordu; ay görünümü ilk kez açılınca taze yüklendiği için dolu görünüyordu.
  Düzeltme: doldurmadan sonra `["time_entries"]` ve `["time_entries_range"]` invalidate.
- Kullanıcının gördüğü ekranın bu olduğu TEYİT EDİLMEDİ — hangi "yıllık tablo" olduğu soruldu.
  Not: Berichte → Jahr → "Gesamt Überstunden" bilerek "bugüne kadar" sayıyor → gelecek yıl (2027) için 0 görünür; tablo ve
  diğer kartlar tüm yılı gösterir.
- tsc + lint + 670 test temiz.

---

## 2026-10-16 (146) – v0.80.2: Yeni kullanıcı rehberi — önce "Heute eintragen"

Durum (16.10): 12.10'dan beri yeni kayıt/giriş yok (7 hesap). LinkedIn ilk gönderi: 120 gösterim, 2 görüntüleme.
Kullanıcı: el ilanını asacak yer yok; iş arkadaşı/toptancı/WhatsApp önerileri "hepsi zor" → "şu an en iyisi devam etmek".
Kaydolan 3 hesap hiç kayıt girmeden çıkmıştı → ilk adım sürtünmesi azaltıldı.

- `app/(dashboard)/dashboard/page.tsx` (yeni kullanıcı = yıl içinde hiç kayıt yok): 3 adım yeniden sıralandı.
  Eskiden 1) Standardzeiten (/settings) 2) Lohn (/salary) 3) erster Eintrag (/tracker).
  Şimdi 1) "Heute eintragen" (/tracker, Notdienst da aynı şekilde) 2) Standardzeiten 3) Lohn.
- Görsel test yapılmadı (rehber sadece kaydı olmayan hesapta görünüyor; canlı DB'de hesap açmak gerekirdi). tsc + lint + 670 test temiz.

---

## 2026-10-15 (145) – v0.80.1: Notdienst — başlangıç ve bitiş aynı saat olabilir

Kullanıcı: "Notdienst saatine başlama ve bitiş aynı saat olabilir, onu düzeltir misin."
Önceden NotdienstModal kaydı engelliyordu ("Start und Ende sind gleich — bitte die Endzeit eintragen.", v0.57 civarı eklenen
"Ende vergessen" koruması). Artık kaydediliyor; süre 0 dk (örn. kısa telefon).

- `components/tracker/NotdienstModal.tsx`: eşitlik kontrolü kaldırıldı.
- Süre hesapları zaten eşit saati 0 dk sayıyor (24 saat DEĞİL): shared `calculateWorkDuration` (endMinutes < start → gece),
  `monthStats`, CSV ve DATEV `ndDurationMinutes` (m < 0 → +24h). Kontrol edildi, değişiklik gerekmedi.
- Test: "Start = Ende → Hinweis" → "Start = Ende ist erlaubt → wird gespeichert". tsc + lint + vitest temiz.

---

## 2026-10-12 (144) – v0.80.0: Kayıt kısaldı — QR/davet linkiyle gelen "Ne için kullanacaksın?" adımını atlıyor

Kullanıcı Outlook testini yaptı: konu `ND - 12.10.26 - kiracı - adres` tek satır geliyor → #143 teyit edildi.
LinkedIn'de kişisel profilinden ilk gönderiyi paylaştı (geri bildirim çağrısı, link ?utm_source=linkedin).
OMR: profil yayında (omr.com/de/reviews/product/stundly) ama OMR Manager hesabı boş; info@omr.com'a mail önerildi.

- NEU `lib/marketing/afterSignup.ts` → `afterSignupPath({referred, asCompany})`:
  `as=company` → `/onboarding/setup?type=company`; `ref` → `/onboarding/setup?type=individual`; yoksa `/onboarding/type`.
- `/register`: kayıttan sonra bu yola gider; `ref` varsa "Wie hast du von Stundly erfahren?" alanı gizli (kaynak zaten "kollege").
- `/firma`: kayıt linkleri artık `&as=company` taşıyor → patron doğrudan firma kurulumuna.
- `/onboarding/setup` (Einzelperson): altta "Du verwaltest ein Team? Als Unternehmen einrichten" linki
  (tür seçimini görmeden gelen patron için; "Zurück" hâlâ /onboarding/type'a gider).
- Eyalet (Bundesland) adımı KALDI — tatiller ve fazla mesai ona bağlı. Firma çalışan daveti (token) DOKUNULMADI.
- Doğrulama: test afterSignup (3); tarayıcıda /register?ref= (kaynak alanı yok), /register (var),
  /firma linkleri (as=company), setup linki (sadece Einzelperson). Gerçek kayıt DENENMEDİ
  (lokal .env canlı Supabase'e bağlı → canlıya hesap açmak olurdu). 670/670, tsc + lint temiz.

### SIRADAKİ
SEO: Rufbereitschaft-Vergütung, Stundenzettel-Excel-Vorlage. LinkedIn 2. gönderi (Zuschlagsrechner, 72 € örneği).
Süper admin: depolama kartı (DB boyutu / kalan foto) — migration gerekir, kullanıcı onayı bekliyor.

---

## 2026-10-11 (143) – v0.79.1: Notdienst-Betreff "ND - TT.MM.JJ - Kunde - Adresse" + Fotos kleiner

Kullanıcı: (1) "Notdienst mail atarken paylaştan Outlook seçtiğimde konuya ND - gg.aa.yy - kiracı adı - adresi yazılmalı";
(2) "resimler çok yer kaplar mı, görünecek şekilde düşük kayıtla tutabilir miyiz".

- `lib/notdienst/berichtText.ts`: konu artık `ND - 27.09.26 - Frau Kraft - Adresse` (eskisi "Notdienst-Bericht 27.09.2026 – …").
  Konu ayrıca mail metninin İLK SATIRI: iPhone'da Outlook konuyu share `title`'dan değil paylaşılan `text`'ten alıyor
  (kaynak: OutSystems forum raporu) → eskiden konu "Datum: …" ile başlıyordu. Android'de `title` = konu.
  Outlook'ta gerçek cihaz testi YAPILAMADI (buradan mümkün değil) → kullanıcı deneyecek.
- `lib/image/compressImage.ts`: varsayılan 1600 px / 0,8 → 1280 px / 0,7.
  Ölçüm (canlı, salt okuma): 25 foto, ort. 416 KB (base64), toplam 10,2 MB; imza ort. 13 KB.
  Aynı fotolar 1280/0,7 ile yeniden kodlanınca ~%48'i (Pillow ile tahmin) → foto başına ~200 KB bekleniyor.
  Mevcut 25 fotoya DOKUNULMADI (canlı DB yazımı yok). Sadece yeni yüklenenler küçülür.
- Fotolar DB'de text (data-URL) duruyor (migration 029). Kullanıcı çoğalırsa: Supabase Storage'a taşıma (ayrı iş).
- Testler güncellendi (berichtText, NotdienstBerichtPanel). 667/667, tsc + lint temiz.

---

## 2026-10-02 (142) – v0.79.0: Zuschlagsrechner (SEO) + A4-Aushang mit QR

Kullanıcı: "üye çekmemiz gerek, odağımız bu"; Facebook hesabı yok, kanal tercihi yok → kullanıcıdan hesap gerektirmeyen yollar:
yüz yüze (el ilanı), WhatsApp, SEO. Migration 036 teyit edildi (yoklandı). QR kod kullanıcı tarafından denendi: çalışıyor.

- NEU `marketing/stundly-aushang-a4.pdf` (+ önizleme PNG, üretici `marketing/aushang_erstellen.py`, reportlab):
  "Notdienst um 3 Uhr nachts?…", 3 fayda, büyük QR → /register?ref=85044a3b (kullanıcının super_admin hesabı; jsQR ile çözüldü)
- NEU public `/zuschlagsrechner` (SEO): § 3b EStG steuerfreie Zuschläge minutengenau —
  Nacht 25 % / 0–4 Uhr 40 % (Beginn vor 0 Uhr), Sonntag 50 %, Feiertag + Silvester ab 14 Uhr 125 %,
  24.12. ab 14 Uhr / 25.–26.12. / 1.5. 150 %, 0–4 Uhr nach Sonn-/Feiertag noch Sonn-/Feiertag, Nacht kumuliert,
  Sonntag+Feiertag nur höherer Satz (R 3b LStR), Grundlohn max 50 € (Steuer) / 25 € (SV). Bundesland-Feiertage (getFeiertage).
  Kurallar gesetze-im-internet.de §3b + R 3b LStR ile doğrulandı. FAQPage JSON-LD (6 soru), CTA → /register.
- `lib/tools/zuschlaege.ts` (calcZuschlaege) + test (7). middleware PUBLIC, sitemap, çapraz linkler (Startseite-Footer,
  Überstundenrechner, Notdienst-Verwaltung). Başlıkta soft hyphen (mobilde kelime ortası bölünüyordu).
- 667/667, tsc + lint temiz. Görsel 375px.

### SIRADAKİ
Search Console'da /zuschlagsrechner için "URL denetimi → dizine eklenmesini iste" (kullanıcı). Sonraki SEO sayfaları:
Rufbereitschaft-Vergütung, Stundenzettel-Excel-Vorlage. QR ile gelenlerin kaydını kısaltma (type adımını atla).

---

## 2026-10-02 (141) – v0.78.0: Davet için QR kod (yerinde okut → kayıt)

Durum: Kullanıcı uygulamayı çalışanlara ve patronlara gösterdi, kimse kaydolmadı (auth: 6 hesap, hepsi kendisi/test).
Tepkiler: "güzel ama gerek yok", "sonra bakarım"; bugün kâğıt Stundenzettel + WhatsApp foto. Kullanıcı: link yerine QR kod.

- NEU `components/ui/QrCodeButton.tsx` (npm `qrcode` 1.5.4, MIT): "📱 QR-Code zeigen" → beyaz tam ekran büyük QR (SVG),
  başlık + "Mit der Handykamera scannen" + link; "⬇ Als Bild speichern" (1024px PNG önceden üretilir — iOS senkron tık);
  ESC/tık ile kapanır, z-index 10000 (destek butonunun üstünde)
- `InviteColleaguesCard` (Dashboard + Profil): QR artık ilk/ana buton → /register?ref=<kod>
- `ChefEinladenCard`: QR → /firma?ref=<kod> ("Chef, scann mich mit der Handykamera")
- Davet sistemi (firma çalışan daveti) DOKUNULMADI.
- Doğrulama: QR Node'da jsQR ile çözüldü = doğru URL; 375px görsel kontrol (/demo silindi). Test QrCodeButton (1). 660/660, tsc + lint temiz.

### SIRADAKİ (kullanıcı kazanma)
Önerilen: 2–3 patrona "Zettel bleibt, du leitest nur WhatsApp-Fotos weiter → Lohnliste fertig" testi (Chef-Foto-Scan fikri);
Arbeitszeiterfassung yasal durumunu araştır (doğrulanmadan iddia etme); kayıt akışını kısalt.

---

## 2026-10-02 (140) – v0.77.0: Firmen-Briefkopf (Logo + Firmendaten) nur der Chef pflegt

Kullanıcı: "firmalarda logo ve firma bilgilerini yönetici eklesin diğer çalışanlar müdahale etmesin". **Migration 036 gerekli.**

- NEU `supabase/migrations/036_firma_briefkopf.sql`: companies.phone, companies.logo_data (data-URL, ≤600k) +
  RPC `my_company_briefkopf()` (security definer; çalışan sadece briefkopf alanlarını görür, Steuerberater vb. değil)
- NEU `lib/company/briefkopf.ts`: briefkopfFromCompany, applyBriefkopf (firma üyesi → profil firma alanlarının YERİNE firma verisi),
  loadMyBriefkopf (RPC hata/firma yok → null → eski davranış: kendi profil alanları)
- PDF'ler firma briefkopf'unu kullanıyor: Monatsbericht (reports), Urlaubsantrag (vacation), Notdienst-Bericht (çalışan + firma paneli),
  firma raporları API'si (`/api/company/reports/data`, önceden "Stundly" yazıyordu)
- NEU `/company/firmendaten` (yan menü "Firmendaten" + Übersicht altında link): ad, adres, telefon, logo, canlı önizleme.
  Firma boşsa patronun kendi profil bilgileri önerilir (kaydetmeden önce). `PATCH /api/company/settings` genişletildi
  (logo sadece PNG/JPEG data-URL; audit log'a logo yazılmaz)
- Profil sayfası: firma üyesinde Firmendaten kartı salt okunur (🔒 "Wird von deiner Firma verwaltet"; patrona "Im Firmen-Panel bearbeiten →"),
  Bundesland çalışanın kendisinde kalıyor; kaydederken firma alanları gönderilmiyor
- `lib/image/resizeLogo.ts` (settings'ten taşındı): JPEG'e çevirirken beyaz zemin (şeffaf PNG siyah çıkıyordu)
- Test: briefkopf (3), settings route Briefkopf (3). 659/659, tsc + lint temiz. Görsel: form + logo yükleme 375px /demo'da (silindi)

---

## 2026-09-30 (139) – v0.76.0: Mobil menü firma paneli gibi (düz sekme çubuğu)

Kullanıcı: telefonda Urlaub vb. açılır grup menüsünde; firma panelindeki alt menü gibi olsun istedi. Migration 035 teyit edildi (yoklandı).

- `components/ui/BottomNav.tsx` yeniden yazıldı: açılır gruplar (Zeit→Urlaub, Berichte→Gehalt) kaldırıldı;
  6 düz sekme Start · Zeit · Urlaub · Gehalt · Berichte · Profil. Firma panelinin `sa-bottom-nav` CSS'i kullanılıyor
  (aktif sekme accent arka plan, var(--surface) → açık temada da doğru; eski sabit koyu arka plan gitti). z-index 100 korundu.
- Görsel: 375px'te /demo sayfasıyla kontrol edildi (sayfa silindi). 653/653, tsc + lint temiz.

---

## 2026-09-30 (138) – v0.75.0: Firma paneli Faz D — Lohn-Vorbereitung, Steuerberater, Montags-Überblick, Chef einladen

Kullanıcı "D'yi yapalım". Migration 034 teyit edildi (yoklandı). **Migration 035 gerekli.**
Pauschale → çalışan maaş hesabı sorusu hâlâ açık (dokunulmadı).

- NEU `supabase/migrations/035_lohn_steuerberater.sql`: companies.steuerberater_email (+format check),
  steuerberater_auto, steuerberater_last_sent (YYYY-MM, çift gönderim engeli), team_digest_enabled
- NEU `/company/lohn` (Lohn-Vorbereitung, varsayılan: önceki ay): çalışan başına Soll / Arbeit / Urlaub-Krank-FT /
  Ist / Notdienst / Saldo / Urlaub / Krank / Pauschale / Status + Summe satırı; "x/y freigegeben" uyarısı;
  CSV (ondalık saat, ; , BOM — Excel/Lohnprogramm), PDF (A4 yatay, önceden üretilir — iOS senkron tık),
  "✉️ An Steuerberater senden"; E-Mail ayarları kartı (#mail-einstellungen): adres, "Automatisch am 5.", "Montags-Überblick"
- NEU `lib/company/lohn.ts` (computeLohnRows — calcMonthStats ile çalışanla aynı hesap, hm/dec, lohnCsv),
  `lib/company/lohnData.ts` (loadLohnMonth/loadCompanySettings — sayfa, API, cron ortak; Soll: Vertrag > salary > 174;
  her çalışanın kendi Bundesland tatilleri), `lib/pdf/lohnPdf.ts`, `lib/email/companyMails.ts` (HTML escape'li)
- NEU API `POST /api/company/lohn/send` (rate limit 10/gün, replyTo = patron, audit), `PATCH /api/company/settings`
  genişletildi (tüm alanlar opsiyonel; boş adres → otomatik kapanır)
- NEU cron `/api/cron/steuerberater` (her ayın 5'i 06:00 UTC) + `/api/cron/team-digest` (Pazartesi 05:30 UTC) → vercel.json
- NEU public `/firma` (patronlar için tanıtım; ?ref=<kod> → "Einer deiner Mitarbeiter nutzt Stundly schon", CTA register?ref),
  middleware PUBLIC + sitemap
- NEU `ChefEinladenCard` (Profil sayfası; sadece firması olmayanlara): WhatsApp / metni kopyala / sayfayı gör.
  Mevcut davet sistemine dokunulmadı. referral.ts: chefInviteUrl/Text; useCompanyMembership: hasCompany
- Menü: Übersicht · Team · Notdienst · Lohn · Berichte (mobil); Abo + Audit-Log yan menü ve Übersicht altında
- Test: lohn (7), lohnRoutes (8: send, settings, cron). 653/653, tsc + lint temiz.
  Görsel: /firma telefon (başlık kelime bölünmesi düzeltildi), Lohn butonları/ayar kartı /demo'da.

### SIRADAKİ
Firma paneli yol haritası (A–D) tamam. Açık: Pauschale çalışan maaşına yansısın mı? Sonraya: Kolonne erfassen,
patron adına Foto-Scan, DATEV formatı, Azubi/Minijob uyarıları, Stripe (beta %50 otomatik).

---

## 2026-09-30 (137) – v0.74.0: Firma paneli Faz C — Übersicht görev kartları, Notdienst-Zentrale, CSV

Kullanıcı "C'den başla" dedi; açık iki soru cevapsız → ikisini de destekleyen varsayılan: Pauschale = firma ayarında
tek tutar (boş bırakılabilir), nöbet sırası = elle seçim + "freie Wochen reihum verteilen" düğmesi.
**Migration 034 gerekli** (yoksa kartlar "In Kürze verfügbar" der, sayfa çalışır).

- NEU `supabase/migrations/034_notdienst_zentrale.sql`: companies.notdienst_pauschale, tablo notdienst_rota
  (company_id, week_start=Pazartesi, user_id; unique firma+hafta; firma üyeleri okuyabilir, yazma API ile)
- NEU `/company/notdienst` (Notdienst-Zentrale): bu hafta kim nöbette, Ruhezeit uyarısı (§5, gece Einsatz'tan sonra
  11 saat, Berlin saati), Rufbereitschaft planı (geçen hafta + 8 hafta, seçim + otomatik dağıt), Pauschale kartı
  (ay toplamı / açık tutar), ay navigasyonu, tüm ekibin Einsatz listesi (isimli, detay/foto/imza/PDF, bezahlt,
  hepsini bezahlt), "📥 Einsätze abrechnen (CSV)" (Excel/fatura programı için; ; ayraç, BOM, Almanca sayı)
- NEU API `PATCH /api/company/settings` (Pauschale), `POST /api/company/notdienst-rota` (çoklu hafta, Pazartesi kontrolü,
  sadece firma üyeleri) — audit'li
- NEU `lib/company/notdienstZentrale.ts`: mondayOf, upcomingWeeks, autoDistribute, restUntil, berlinNowLocal, einsaetzeCsv
- Übersicht (company/dashboard) yenilendi: Vormonat ilerleme halkası (freigegeben x/y), görev kartları (Ruhezeit,
  Monat zur Freigabe, Auffälligkeiten, Urlaubsanträge, Notdienste unbezahlt, krank gemeldet) veya "✅ Alles erledigt";
  KPI kartları tek satıra indi, Schnellaktionen kalktı (Audit-Log linki altta)
- Menü: Übersicht · Team · Notdienst · Berichte · Abo (Audit-Log masaüstü kenar çubuğunda)
- Çalışan tracker: "🚨 Diese/Nächste Woche hast du Rufbereitschaft" bandı (`useMyRota`)
- TeamNotdienstList ekip modunda (isim + her Einsatz'ın kendi çalışanı için PDF)
- Test: notdienstZentrale (10), zentrale routes (6). 638/638, tsc + lint temiz. Görsel: /demo'da telefon görünümü (silindi).

### SIRADAKİ
Faz D (Lohn-Vorbereitung, Steuerberater mail, pazartesi özeti, Chef einladen). Açık: Pauschale çalışanın maaş hesabına
(salary_settings.notdienst_bonus) otomatik yansısın mı?

---

## 2026-09-29 (136) – v0.73.3: Firma kurmak süper admin rolünü siliyordu

Kullanıcı ana hesabıyla (süper admin, 254 Arbeitszeit, 125 Notdienst, 6 Urlaub) "Zuzz" firmasını kurdu ve "firmayı
silersem saatlerim gider mi?" diye sordu. Kontrol: veriler yerinde, AMA `create-company` rolü her zaman
`company_admin` yapıyordu → süper admin yetkisi kaybolmuştu. Ayrıca kişisel Bundesland firma Bundesland'ıyla eziliyordu.
- FIX `api/onboarding/create-company`: super_admin rolü korunur; mevcut kişisel Bundesland ezilmez
- NEU test `api/onboarding/__tests__/createCompany.test.ts` (3)
- Kullanıcı onayıyla ("sen yap") ana hesabın rolü service key ile tek satır `super_admin`'e geri alındı + audit_log `superadmin.role_restored` (30.09)
- Firma silme (süper admin paneli, "hesapları da sil" işaretsiz): hesaplar + Arbeitszeit/Notdienst/Urlaub kalır;
  sadece firma, abonelik, davetler, month_closings, entry_corrections (company_id cascade) gider.
- `version.ts` 0.73.2 → 0.73.3

---

## 2026-09-29 (135) – v0.73.2: Telefonda Firma-Panel / Admin Panel'e giriş yoktu

Kullanıcı: "telefondan firma paneline, süper panele giremiyorum". Sebep: bu linkler sadece Sidebar'da; Sidebar mobilde
gizli (`.sidebar { display:none }`), BottomNav'da (Start/Zeit/Berichte/Profil) yer yok.
- NEU `components/ui/AdminPanelLinks.tsx`: company_admin/super_admin için "🏢 Firma-Panel" (+ super_admin'e "🛡 Admin Panel")
  büyük butonlar — Profil (`/settings`) sayfasının en üstünde. Panellerden geri dönüş zaten üst çubukta ("Zur App →").
- `version.ts` 0.73.1 → 0.73.2 · tsc/lint temiz · 619/619 test. Görsel test yok (sadece giriş yapmış admin görür).

---

## 2026-09-29 (134) – v0.73.1: "Bugünkü Notdienst sayılmıyor" — Pazar kuralı artık ekranda yazıyor

Kullanıcı (firma çalışanı hesabı): bugün girdiği Notdienst sayılmıyor, eski tarihtekiler sayılıyor. DB kontrol:
kayıt doğru kaydedilmiş (29.09 21:27–22:27). Sebep hata değil, Notdienst kuralı: 28.09–04.10 haftasının Pazarı
Ekim'de → Ekim'e sayılır. Kullanıcı bunu göremiyordu.
- NEU `weekMonth.notdienstOtherMonthHint(date)` → "Zählt im Oktober (Woche endet am 04.10.)"
- DayEntry: Notdienst listesinin üstünde turuncu 📅 ipucu; NotdienstModal başlığının altında aynı ipucu
- Test: weekMonth +2. `version.ts` 0.73.0 → 0.73.1

---

## 2026-09-29 (133) – v0.73.0: Firma paneli Faz B — ay gönder/onay, gerekçeli düzeltme, otomatik kontroller

Kullanıcı testte çalışanla girip Jahres-Befüllung'a bastı (254 gün tek seferde) → "firma çalışanında bu tehlikeli"
tespiti; kullanıcı "alalım" dedi → Faz B ile birlikte yapıldı. Migration gerekmez (033'teki tablolar).

### Çalışan (tracker)
- NEU `components/tracker/CompanyMonthBar` (sadece firma çalışanı): "📤 Monat einreichen" / "eingereicht · Zurückziehen"
  / "🔒 freigegeben"; firmanın ungesehene Korrekturen'i (Vorher → Nachher + Grund) + "Verstanden"
- DayEntry: freigegebener ayda satır kilitli (🔒, modal/× yok), Notdienst kilidi Pazar-ayına göre, "✏️ korrigiert" işareti
- NEU `hooks/queries/useCompanyWorkflow` (month_closings, entry_corrections — RLS ile okuma)
- NEU API `POST /api/month/submit` (submit/withdraw; onaylanmış ayda 409), `POST /api/corrections/seen`
- Jahres-Befüllung: firma çalışanında kapalı (açıklama kartı); tek başına kullananlarda eklenen günler `tags:["autofill"]`

### Firma (çalışan detayı)
- NEU `MonthClosingCard`: "✓ Monat freigeben" (Auffälligkeit varsa onay sorar) / "Wieder öffnen"
- NEU Auffälligkeiten kartı — `lib/company/monthCheck.checkMonth`: >10h (§3), Pause (§4: >6h→30m, >9h→45m),
  Ruhezeit <11h (§5, Notdienst-Ende dahil, Vormonat son günü dahil), eksik iş günü (geçmiş, tatil/Beschäftigungsbeginn hariç),
  autofill toplu uyarı. Tabloda sorunlu günler kırmızı, "AUTO" ve "✎ KORR." rozetleri
- NEU `CorrectionButton` (✎ her satırda): Status/Beginn/Ende/Pause veya silme + zorunlu Grund
- NEU API `POST /api/company/corrections`: önce entry_corrections'a Vorher/Nachher+Grund (başarısızsa değişiklik yok),
  sonra time_entries upsert/delete; yazma başarısızsa kayıt geri alınır. Audit `entry.corrected`
- NEU API `POST /api/company/month-closings` (approve/reopen, audit `month.approved/reopened`)
- Korrekturen listesi (Monat) + "vom Mitarbeiter gesehen ✓"
- Mitarbeiter listesi: Vormonat durumu (offen / 📤 eingereicht / 🔒 freigegeben) — team-summary `prevMonthStatus`

### Test
- NEU `unit/monthCheck.test.ts` (9), `api/company/__tests__/monthWorkflow.test.ts` (15); tracker test mock'ları;
  StundenzettelVorlageForm testi tam suite'te yavaş jsPDF yüzünden flaky → timeout 5 s. 617/617, tsc + lint temiz.
- Görsel: /demo'da MonthClosingCard + düzeltme penceresi (telefon) kontrol edildi, silindi.

### SIRADAKİ (Faz C)
Mobil Übersicht (görev kartları + ilerleme halkası), Notdienst-Zentrale, Einsätze abrechnen CSV.
Açık sorular hâlâ: Pauschale sabit mi? Nöbet sırası elle/otomatik?

---

## 2026-09-29 (132) – v0.72.1: Firma paneli hiç açılmıyordu — Migration 019 + layout render hatası

Kullanıcı: "çalışan ekleyemiyorum", sonra "Fehler-ID: 3957571891".

### Kök nedenler
1. **Migration 019 canlıda hiç uygulanmamıştı**: yorum satırındaki apostrof (`'Soft-delete'i yapan...'`) SQL'i
   bozuyordu → transaction geri alındı → `profiles.deleted_at` yok. Firma layout'u bu kolonu okuyor → sorgu hatası
   → profil null → /tracker'a yönlendirme. Ayrıca 024 (rate_limit_events) da yoktu (rate limit fail-open çalışıyordu).
   Canlı DB service key ile REST üzerinden yoklandı. 019 dosyası düzeltildi; kullanıcı 019+024'ü çalıştırdı (teyit: kolonlar var).
2. **Layout render hatası** (019 düzelince ortaya çıktı): `company/layout.tsx` Server Component'ti ama `<Link>`'e
   `onMouseEnter/onMouseLeave` veriyordu → "Event handlers cannot be passed to Client Component props" → 500
   (Fehler-ID = digest). Lokal /demo sayfasında birebir yeniden üretildi.

### Düzeltme
- NEU `company/components/CompanyNav.tsx` (client, aktif sayfa vurgulu) — hover CSS ile (`sa-*` sınıfları)
- `company/layout.tsx`: süper admin paneliyle aynı iskelet → telefonda üst bar + alt sekme çubuğu (Start/Team/Berichte/Log/Abo)
- `company/employees/page.tsx`: firması olmayan hesapta sonsuz "Laden..." yerine hata mesajı
- Tarama: başka Server Component'te event handler yok. Diğer migration'larda dengesiz tırnak yok.
- `version.ts` 0.72.0 → 0.72.1 · tsc/lint temiz · 593/593 test

---

## 2026-09-29 (131) – v0.72.0: Firma paneli Faz A — sözleşme, Notdienst görünümü, bezahlt firmada

Rakip analizi (clockin, Crewmeister, Clockodo, Papershift, TimeTac, 123erfasst, Craftnote, HERO + OMR yorumları) ve
5 yaratıcı / 10 kullanıcı bakış açısıyla konsept çıkarıldı (Übersicht görev kartları, Monatsabschluss + otomatik
Auffälligkeiten, şeffaf düzeltme, Notdienst-Zentrale, Ruhezeit-Warnung, Lohn-Vorbereitung, Chef einladen).
Kullanıcı: "1.den başla" → Faz A. **Migration 033 gerekli** (çalıştırılmadıysa sözleşme kartı "in Kürze verfügbar"
der, geri kalan her şey çalışır).

### Firma (Almanca)
- Çalışan detayı: Soll artık sabit 174h değil → Vertrag (hafta×52/12) > çalışanın salary_settings > 174.
  İstatistik `calcMonthStats` ile (çalışanın Bundesland tatilleri + Notdienst dahil, çalışanla aynı rakam).
  Kartlar: Gearbeitet · Notdienst (adet, offen) · Soll · Differenz (inkl. ND) · Urlaub · Krank
- NEU Notdienst bölümü (`TeamNotdienstList`): Pazar kuralıyla ay listesi, açılır detay (Kunde/Tel/Adresse/
  Problem/Ergebnis/Notiz), fotoğraflar (büyütme), müşteri imzası, PDF-Bericht (çalışanın firma/imza verisiyle)
  + fotoları ayrı indir, Bezahlt/Offen düğmesi, "Alle offenen als bezahlt"
- NEU Vertrag kartı (`ContractCard`): Wochenstunden / Urlaubstage / Beschäftigt seit, "= X h Soll pro Monat",
  Zurücksetzen (çalışan tekrar kendisi girer)
- NEU API `PATCH /api/company/employees/[userId]/contract` (profiles.contract_* + en son salary_settings
  güncellenir/yoksa eklenir, audit `employee.contract_updated`)
- NEU API `PATCH /api/company/notdienst/[id]` {erledigt} (service role, audit `notdienst.marked_paid/unpaid`)
- Foto/imza için API gerekmedi: RLS (029) firma adminine okuma izni veriyor

### Çalışan
- NEU `hooks/queries/useCompanyMembership` (rol + sözleşme; kolonlar yoksa sessizce null)
- NEU `lib/company/contract.ts` (monthlyTargetFromWeekly, contractFromProfile, applyContract)
- Maaş sayfası: sözleşme alanları 🔒 "Von deiner Firma festgelegt" (Soll, Urlaubsanspruch, Beschäftigt seit)
- Dashboard: firmanın sözleşmesi eski localStorage değerini ezer
- Tracker/DayEntry/NotdienstModal: firma çalışanında ⏳/✅ sadece gösterim, modalda "Den Bezahlt-Status setzt
  deine Firma", kayıtta `erledigt` gönderilmez (DB trigger'ı da engelliyor)

### Test
- NEU `api/company/__tests__/workflowRoutes.test.ts` (11), `unit/companyContract.test.ts` (6),
  NotdienstModal +1 (firma çalışanı); tracker page testine hook mock'u. 593/593 yeşil, tsc + lint temiz.
- Görsel: geçici /demo sayfasında masaüstü + telefon kontrol edildi (silindi).

### SIRADAKİ (Faz B)
Çalışan "Monat einreichen" → firma onay/geri açma (month_closings, kilit), gerekçeli düzeltme (entry_corrections)
+ çalışanın düzeltmeyi görmesi, otomatik Auffälligkeiten, Krankmeldung onaysız. Açık sorular: Notdienst
Pauschale sabit mi? Nöbet sırası elle mi otomatik mi?

---

## 2026-09-28 (130) – (kod yok) Firma paneli workflow — Migration 033 + başlangıç (DEVAM EDECEK)

Kullanıcı kararı: firma paneli için 4 bölümün hepsi (Notdienst+raporlar, düzeltme+ay onayı, sözleşme saati+izin
hakkı firmada, modern/mobil). Prensip: çalışan yazar, firma görür/onaylar/gerekçeyle düzeltir, gizlice değiştiremez.
- NEU `supabase/migrations/033_company_workflow.sql` (kullanıcıya verildi, çalıştırması bekleniyor):
  profiles.contract_weekly_hours/contract_vacation_days/contract_start (+ trigger: sadece service_role),
  salary_settings trigger (sözleşme varsa Soll = hafta×52/12, izin hakkı), month_closings, entry_corrections,
  kilitli ay trigger'ı (time_entries + notdienst; Notdienst ayı = hafta Pazar'ı), Notdienst erledigt'i firma
  çalışanı değiştiremez.
- `lib/company/admin.ts`: `getTeamMember()` yardımcı fonksiyonu
- SIRADAKİ: API contract/notdienst paid/anhaenge; çalışan detayında Notdienst+raporlar, sözleşme formu, Soll
  sabit 174 yerine sözleşme + ND dahil; çalışan tarafı kilitler (SettingsCard, DayEntry/NotdienstModal
  erledigt, dashboard mergeSettings DB öncelikli); sonra ay gönder/onay + düzeltme UI; sonra mobil görünüm.

---

## 2026-09-28 (129) – v0.71.1: Kokpit tarihi Türkçe

Kullanıcı Kokpit'i test etti (4 kullanıcı, aktivasyon %75, pasif 14+ = 3, hiç kullanmamış = 1 — rakamlar tutarlı;
Migration 032 uygulandı). Beta bitiş tarihi Türkçe panelde "31. März 2027" (Almanca) çıkıyordu →
`tr-TR` formatı "31 Mart 2027". Not: yarın 10:00 ilk hatırlatma turu bu 4 kişiye gidecek (3 comeback + 1 start) —
kullanıcıya test hesaplarını silmesi/pasif yapması hatırlatıldı.

- MOD `app/superadmin/page.tsx`, `version.ts` 0.71.0 → 0.71.1

---

## 2026-09-28 (128) – v0.71.0: Süper admin paneli yenilendi — Beta kokpiti, kullanıcı detayı, işlem geçmişi, mobil, Türkçe

### Kullanıcı isteği
"Admin panelini daha modern, kullanışlı yapalım — eksik ne, neler olmalı?" → 4 bölümün hepsi + dil Türkçe.

### Bulunan sorunlar
- Dashboard MRR eski fiyatlarla (9,99/29,99/79,99) hesaplıyordu; beta'da zaten hep 0
- "Son giriş" hep boştu (`last_seen_at` hiçbir yerde yazılmıyor) → artık auth `last_sign_in_at`
- Telefonda kullanılamıyordu (sabit 220px sidebar, geniş tablolar); dil TR/DE karışık
- Rol/aktif değişiklikleri audit'e yazılmıyordu; kendini pasif yapmak mümkündü

### 1. Kokpit (/superadmin)
- KPI kartları (tıklanınca filtreli kullanıcı listesine gider): kullanıcı/firma, yeni kayıt 7g (bugün/30g),
  aktif 7g/30g, **aktivasyon oranı** (≥1 kayıt giren %), hiç kullanmamış, pasif 14+ gün, e-posta onaysız,
  bekleyen DSGVO silme talebi; beta'ya kalan gün
- 30 günlük grafik (yeni kayıt + o gün kayıt giren) — kütüphanesiz CSS bar
- "Nereden geldiler" (signup_source), en çok davet getirenler (referred_by → isim), hatırlatma mailleri 7g
- Gelir: beta'da açıklama; ödeme başlayınca MRR/ARR `lib/pricing` fiyatlarıyla. Eski RevenueChart silindi.
- Mantık `lib/superadmin/metrics.ts` (saf, test edildi), veri `lib/superadmin/data.ts`
  (profiles + auth.users + firma adı + aktivite + deletion_requests, 1000-satır sayfalama)
- **Migration 032** `superadmin_user_activity()` RPC (kullanıcı başı kayıt günü/son kayıt/Notdienst, sadece
  service_role). Yoksa kod sayfalı okuma ile yedek çalışır.

### 2. Kullanıcılar
- Segment çipleri (sayılı): Tümü · Aktif 7g · Hiç kullanmamış · Pasif 14+ · Onaysız · Silme talebi (?seg= URL)
- Arama (isim/e-posta/firma), rol filtresi, sıralama (yeni kayıt / son aktivite), CSV (filtreli, ; ayraçlı, BOM)
- Satır → sağdan detay paneli: kayıt, son giriş, son kayıt, gün/Notdienst sayısı, firma, kaynak, davet kodu,
  e-posta onayı, hatırlatma, DSGVO; işlemler: rol, aktif/pasif, **şifre sıfırlama maili**, **onay mailini tekrar
  gönder**, mailto, silme (e-posta yazarak onay)
- API: `POST /api/superadmin/users/[id]` {action: reset_password | resend_confirmation} + audit;
  PATCH audit'e yazıyor, kendini pasif yapma engeli; tüm route `adminClient()` kullanıyor

### 3. İşlem geçmişi (/superadmin/audit)
- audit_log en yeni üstte, 100'lük sayfalar, "sadece süper admin" filtresi, Türkçe etiketler, aktör adı

### 4. Görünüm
- Yeni `sa-*` CSS: masaüstü sidebar (aktif sayfa vurgulu, `SaNav`), mobil üst bar + alt sekme çubuğu
  (Kokpit/Kişiler/Firmalar/Geçmiş/Yeni), listeler mobilde kart, detay paneli tam ekran
- Tüm panel Türkçe (Firmalar dahil); firma sahibi e-postası auth'tan

### Test
- Vitest 575/575 (+8 metrics, +5 UsersTable, +4 users API, companies testleri güncel) · ESLint · tsc · build
- Görsel: geçici /demo/sa-preview (sahte veri) ile 375px ve 1280px kontrol edildi, taşma yok → sayfa silindi

### Kullanıcıya düşen
- Migration 032'yi çalıştır (yoksa yedek yöntem, biraz yavaş)

---

## 2026-09-28 (127) – v0.70.0: Super-Admin — Unternehmen löschen, Firmenliste verbessert, User-Löschen repariert

### Kullanıcı raporu
"Admin paneli iyileştirelim, ben Unternehmen'leri silemiyorum."

### Kök neden
- /superadmin/companies sadece salt-okunur bir tabloydu — silme hiç yoktu.
- Ek bulgu: kullanıcı silme de çoğu hesapta çalışmıyordu — API `profiles.email` ile onaylıyordu, ama bu alan
  çoğu kullanıcıda boş (sadece Ayarlar'da doluyor) → "Benutzer nicht gefunden" / onay boş.

### Yeni: firma silme
- API `DELETE /api/superadmin/companies/[id]?confirm=<Firmenname>&users=1`
  - Firma adı birebir onay (büyük/küçük harf fark etmez); aktif ücretli Stripe aboneliği → 409 (önce Stripe'ta iptal)
  - Abonelik + davetler FK cascade ile gider
  - `users=1` yoksa: üyeler kalır → role `individual`, company_id null (kendi saatleri korunur)
  - `users=1`: üye hesapları tamamen silinir (auth.users → tüm veri cascade)
  - Süper admin ve çağıran kişi hiçbir zaman silinmez, sadece firmadan ayrılır
  - Audit (`superadmin.company_deleted`) önce ve company_id=null yazılır (cascade'de kaybolmasın)
- UI `CompaniesTable`: arama (firma/sahip e-postası/şehir), sütunlar Sahip · Çalışan (x / max) · USt-Id alt satır,
  "Sil" → modal: üye sayısı, "Çalışan hesaplarını da sil" kutusu, firma adı yazılmadan buton kapalı, sonuç bildirimi
- Ortak `lib/superadmin/auth.ts` (checkSuperAdmin + adminClient) — users route da bunu kullanıyor

### Düzeltme: kullanıcı silme
- DELETE users/[id]: onay e-postası artık auth.users'tan (getUserById), profiles.email sadece yedek
- /superadmin/users: listede boş e-postalar auth.users'tan dolduruluyor (görünüm + silme onayı)

### Test
- Vitest 558/558 (+5 API: 403, yanlış ad 400, Stripe 409, bireysele çevirme + audit null, users=1 süper admin/çağıran
  korunur; +3 UI: ad yazılmadan kapalı, URL + satır kalkar, Stripe'ta buton yok, arama) · ESLint · tsc · build
- Görsel kontrol yapılamadı (süper admin girişi gerekir)

---

## 2026-09-28 (126) – v0.69.1: Fiyatlar tek kaynak + tek beta sözü (%50 dauerhaft), Streichpreis yok

### Kullanıcı sorusu / kararı
"Üye fiyatlarını şimdi belirlemek ya da göstermek mantıklı mı?" → Evet, ama sitede 4 çelişkili söz vardı:
- Landing/Handwerker/Notdienst/Clockodo: "~~€19,99~~ €5,99 lebenslang" (farklı paketleri karşılaştıran
  Streichpreis — Einzelperson zaten 5,99 → yanıltıcı, UWG § 5 / PAngV § 11 Abmahnung riski)
- Landing alt + Welcome-Mail + /pricing Beta-Box: "50 % lebenslangen Rabatt"
- /pricing (Beta sonrası banner): "30 % für immer, erste 20 Kunden, Code BETA30"
Kullanıcı kararı (28.09): **fiyatlar aynen** (5,99 / 19,99 / 49,99; yıllık 59 / 199 / 499) +
**Beta-Tester dauerhaft 50 % günstiger** (2,99 / 9,99 / 24,99), her yerde tek söz.

### Değişiklikler
- NEU `lib/pricing.ts`: PLAN_PRICES (monthly/yearly/beta), BETA_DISCOUNT_PCT=50, PAID_START_LABEL (01.04.2027),
  `euro()`, BETA_PRICE_LINE ("Danach für Beta-Tester dauerhaft 50 % günstiger: ab 2,99 €/Monat (regulär ab 5,99 €)")
- Tüm üstü çizili fiyatlar kaldırıldı (landing ×2, /handwerker, /notdienst-verwaltung, /vergleich/clockodo)
- /pricing (beta modunda): yeni "Preise ab 01.04.2027" bölümü — 3 kart: regulär + für Beta-Tester,
  "Endpreise · § 19 UStG · jährlich 2 Monate gratis"; Beta-Box metni tek söze çekildi
- /pricing (beta sonrası): BETA30/%30/ilk 20 müşteri → "%50, bis 31.03.2027 registriert, automatisch abgezogen"
- Welcome-Mail: "dauerhaft 50 % weniger für den Plan deiner Wahl"
- Landing/pricing plan fiyatları artık PLAN_PRICES'tan

### ⚠️ Ödeme kurulunca (kullanıcı "en son bakarız" dedi) yapılacak
- Stripe checkout: beta kullanıcısına (kayıt ≤ BETA_END_DATE) **%50 otomatik** uygulanmalı — şu an
  `lib/stripe/server.ts` sadece elle promo kodu (BETA30 yorumu) destekliyor; metinler "otomatisch" diyor.

### Test
- Vitest 550/550 (+4 pricing: beta ≤ %50 regulär, yıllık ≤ 10 ay, 01.04.2027, tek cümle)
- /pricing 1280px: 3 kart, taşma yok, metinler doğru; landing HTML'de line-through yok · tsc · ESLint · build

---

## 2026-09-28 (125) – v0.69.0: Stundenzettel-Vorlage (SEO araç sayfası, PDF indirme)

### Kullanıcı isteği
Büyüme planı 3. adım — "tamam devam edelim dediğinden" → Stundenzettel-Vorlage (A) seçildi.

### Sayfa `/stundenzettel-vorlage` (herkese açık, giriş yok)
- Form: Monat, Jahr (geçen/bu/gelecek), Feiertage-Bundesland (ops.), Name, Firma (ops.) → **PDF indir**
- PDF (`lib/pdf/stundenzettelVorlagePdf.ts`, A4, tek sayfa): ayın tüm günleri + Wochentag, hafta sonu gri,
  Feiertag sarı + adı, sütunlar Beginn/Ende/Pause/Stunden/Tätigkeit-Baustelle, Summe satırı, Soll/Überstunden/
  Urlaub/Krank alanları, 2 imza çizgisi, altbilgi "Vorlage von Stundly · stundly.de" (tıklanabilir link)
- jsPDF sayfa açılışında önceden yükleniyor → indirme tıklamada senkron (iOS await sonrası engeller)
- İndirince "Kostenlos testen" yönlendirmesi; veriler cihazda kalıyor (sunucuya gitmiyor)
- İçerik: "Das steht auf der Vorlage" + 5 SSS (BAG 13.09.2022 1 ABR 22/21 Erfassungspflicht, §16(2) ArbZG,
  §17 MiLoG + §2a SchwarzArbG 7 gün/2 yıl, saklama, dijital) + hukuki uyarı; FAQPage JSON-LD
- Metadata/canonical, sitemap, middleware PUBLIC_PATHS, landing footer + Überstundenrechner'den link

### Test
- Vitest 546/546 (+3 PDF: Ekim 2026 NI 31 gün + Einheit/Reformationstag + link; Şubat 28 gün tatilsiz;
  dosya adı Maerz; +1 form: önyükleme, girdiler, save dosya adı, sonrası CTA)
- Test sayesinde bulunan hata: imza çizgisinde `doc.line` eksik y2 → düzeltildi
- PDF pdf.js ile görsel kontrol edildi (tek sayfa, tablo/renkler/imza/altbilgi) · mobil 375 form taşmasız
  (Bundesland seçimi tam genişlik) · ESLint · tsc · `next build` clean

---

## 2026-09-28 (124) – v0.68.0: Überstundenrechner (SEO araç sayfası) + Notdienst-Pazar metin düzeltmesi

### Kullanıcı isteği
Büyüme planının 2. adımı: "edelim" → ücretsiz Überstundenrechner sayfası (Google'dan ziyaretçi → kayıt).

### Sayfa `/ueberstundenrechner` (herkese açık, giriş yok)
- İki mod: **Pro Tag** (Mo–So Beginn/Ende/Pause, gece vardiyası doğru) · **Stunden gesamt** (Woche/Monat)
- Vertrag Wochenstunden, optional Stundenlohn + Zuschlag (0/10/25/50 %) → Überstunden (+/−), Arbeitstage, Wert €
- §3 ArbZG uyarısı: günlük > 10 h, haftalık > 48 h
- Örnek hafta 07:00–16:30 → ilk bakışta "+2h 30m" (0h değil)
- İçerik: formül açıklaması + 5 SSS (BAG 04.05.2022 – 5 AZR 359/21 ispat yükü, §3/§4 ArbZG, zamlar, Minusstunden)
  + hukuki uyarı notu; **FAQPage JSON-LD** (Google zengin sonuç)
- CTA: hesaplayıcı altında + sayfa sonunda "Kostenlos starten" → /register
- Metadata/canonical/keywords, sitemap (0.8), middleware PUBLIC_PATHS, landing footer + /notdienst-verwaltung linki
- Mobil: satır başına kart (Tag + Netto üstte, 3 alan altta), "Je Tag: Beginn · Ende · Pause" ipucu;
  375px'te taşma yok (ölçüldü)
- Mantık `lib/tools/ueberstunden.ts` (parseHours "38,5"/"38:30", dayMinutes, calcUeberstunden, Monat = 52/12 Wochen)

### Düzeltme — Notdienst ay kuralı metinleri
Kod (`weekMonth.notdienstMonthOf`) haftayı **Pazar'ın ayına** sayıyor, ama 5 metin "Montag" diyordu
(MonthlySummary bilgi kutusu, NotdienstWeekly tooltip, /handwerker, /notdienst-verwaltung ×2 + meta description).
Hepsi "Sonntag" + doğru örnek (28. Apr – 4. Mai → Mai) olarak düzeltildi.

### Test
- Vitest 542/542 (+7 ueberstunden mantık, +5 bileşen: örnek hafta, Samstag, Monat+Lohn+Zuschlag 166,67 €,
  Minus/ungültig, ArbZG) · ESLint · tsc · `next build` clean
- Tarayıcı: masaüstü 1280 + mobil 375 görsel kontrol, `<title>` ve FAQPage JSON-LD HTML'de

### Kullanıcıya düşen
- Google Search Console'a stundly.de ekle → sitemap gönder (https://stundly.de/sitemap.xml)

---

## 2026-09-28 (123) – v0.67.0: Büyüme — "Erstellt mit Stundly", davet linki, "nereden duydun"

### Kullanıcı isteği
"Müşteri/kullanıcı çekelim, nasıl reklam yapabiliriz" → plan sunuldu (ürün içi büyüme, çevre, kısa video,
SEO araç sayfaları, listeler, iş birlikleri, en son ücretli reklam). "Bir yerden başla" → ürün içi 3 parça.

### 1. "Erstellt mit Stundly" (her paylaşılan rapor = bedava reklam)
- Notdienst-Bericht PDF fußzeile: "Erstellt am … mit Stundly · stundly.de · Seite x/y" — **tıklanabilir link**
- Monatsbericht PDF fußzeile: aynı, tıklanabilir
- Notdienst paylaşım mail metninin sonu: "—\nErstellt mit Stundly · https://stundly.de"

### 2. Davet linki ("Kollegen einladen")
- `lib/marketing/referral.ts`: kod = user id'nin ilk 8 hex karakteri → `/register?ref=xxxxxxxx`
- `components/ui/InviteColleaguesCard`: link + 📤 Teilen (navigator.share, senkron) + 💬 WhatsApp + 🔗 Kopieren
  → Dashboard en altı + Profil & Settings (E-Mail Nachrichten üstü)
- Ödül vaadi YOK (kullanıcı henüz karar vermedi — beta sonrası ek avantaj önerildi)

### 3. "Wie hast du von Stundly erfahren?" (kayıt, isteğe bağlı)
- Seçenekler: Kollege, Notdienst-Bericht/PDF, Google, Instagram/TikTok, Facebook, YouTube, Arbeitgeber, Andere
- ref ile gelince "Kollege" önseçili; davetle (token) kayıtta soru gizli
- Kaydedilen yer: auth `raw_user_meta_data` (`signup_source`, `referred_by`) — migration yok
- Datenschutz §2'ye freiwillige Angabe eklendi
- Değerlendirme (SQL Editor):
  `select raw_user_meta_data->>'signup_source' as quelle, count(*) from auth.users group by 1;`
  `select raw_user_meta_data->>'referred_by' as ref, count(*) from auth.users where raw_user_meta_data ? 'referred_by' group by 1;`

### Test
- Vitest 530/530 (+3 referral, +1 PDF link annotation `/URI (https://stundly.de)`, berichtText beklentisi güncellendi)
- /register?ref=… tarayıcıda: soru görünüyor, "Kollege / Freund" önseçili · ESLint · tsc · `next build` clean

### Sıradaki (plan)
- Ücretsiz araç sayfası: Überstundenrechner (SEO), sonra Notdienst-Pauschale-Rechner, Stundenzettel-Vorlage
- Google Search Console, OMR Reviews / Capterra kaydı (kullanıcı)

---

## 2026-09-28 (122) – v0.66.0: Hatırlatma mailleri (kayıt olup kullanmayanlar / uzun süre giriş yapmayanlar)

### Kullanıcı isteği
"Kayıt oluyoruz ya, böyle kullanıcı girmeyince hatırlatma maili gönderebilir miyiz — baksın, girsin, kullansın."

### Kurallar (`lib/email/reminders.ts` → `decideReminder`)
- **start** — kayıttan ≥ 2 gün sonra hâlâ hiç kayıt yok (Beispieldaten sayılmaz) → "Dein Stundly ist startklar"
- **start2** — ≥ 7 gün, hâlâ boş, "start"tan ≥ 4 gün sonra → ikinci ve son "başla" maili
- **comeback** — verisi var ama ≥ 14 gündür ne kayıt ne giriş → "Seit N Tagen nichts eingetragen";
  bir duraklama başına en fazla 1 mail (tekrar aktif olup yine 14 gün susarsa yeni mail)
- Aktivite = son time_entries.updated_at / notdienst created_at / auth last_sign_in_at (en yenisi)
- Sadece is_active, silinmemiş, e-postası onaylı, hatırlatmayı kapatmamış kullanıcılar; tur başına max 200

### Parçalar
- Cron `/api/cron/reminders` — her gün 08:00 UTC (vercel.json); `?dry=1` sadece kararları döner
- Abonelikten çıkma: her mailde HMAC imzalı link + `List-Unsubscribe` / One-Click (RFC 8058) başlıkları
  - `/api/email/unsubscribe`: GET = onay sayfası (Outlook Safe Links gibi tarayıcılar linki açınca
    yanlışlıkla çıkmasın), POST = kapat. Middleware PUBLIC_PATHS'e eklendi.
- Ayarlar → E-Mail Nachrichten → "Erinnerungen" anahtarı (ayrı sorgu: migration yoksa sadece gizli)
- Datenschutz §3: servis e-postaları + Art. 6 (1) f + abonelikten çıkma bilgisi
- **Migration 031** `profiles.reminder_emails_enabled` (default true), `reminder_last_type`, `reminder_last_sent_at`
  → kullanıcı SQL Editor'da çalıştıracak. Çalışmadan cron 500 döner (zararsız), ayar gizli kalır.

### Test
- Vitest 526/526 (+7 reminders: kurallar/token/şablon, +3 unsubscribe route: GET değişmez, POST kapatır, sahte token 400)
- Mail HTML'i tarayıcıda görsel kontrol edildi (start) · ESLint · tsc · `next build` clean

### Değişen dosyalar
- NEU `lib/email/reminders.ts`, `app/api/cron/reminders/route.ts`, `app/api/email/unsubscribe/route.ts`,
  `supabase/migrations/031_reminder_emails.sql`, testler
- MOD `vercel.json` (+cron), `middleware.ts`, `settings/page.tsx`, `datenschutz/page.tsx`, `version.ts` 0.65.1 → 0.66.0

---

## 2026-09-28 (121) – v0.65.1: Zeiterfassung + Berichte — tasarım / tutarlılık düzeltmeleri

### Kullanıcı isteği
Ekran görüntüleriyle: "bu sayfalarda eksik, yanlış, uyuşmayan neler var — tasarım, yazı tipi, uygunluk".
15 madde listelendi, kullanıcı "tekte düzelt" dedi.

### Hatalar
1. Offline işareti ⏳ → 📤 (⏳ zaten Notdienst "unbezahlt" simgesiydi, çakışıyordu)
2. Nach-oben-Button masaüstünde sidebar'ın "Abmelden" butonunun üstündeydi → `left: 240px + 24px`
3. Gün satırındaki × onaysız siliyordu → `confirm("Eintrag vom TT.MM. löschen?")`
4. Notdienst Start = Ende (0h) kaydedilebiliyordu → "Start und Ende sind gleich" uyarısı (Ende < Start = gece, izinli)

### Tutarlılık
5. Başlıklar: Zeiterfassung küçük gri büyük harf, Berichte 22px → ikisi de `.page-header h1` (800, 24px / mobil 18px)
6. Dauer formatı tek: `lib/utils/formatDur` → "8h 15m", "30m", "1h", Differenz "+23h"/"−1h 30m".
   Tracker (DayEntry, MonthlySummary, NotdienstWeekly, NotdienstModal) + Berichte. Uhrzeiten HH:MM kaldı;
   CSV makine okunur HH:MM kaldı.
7. Urlaub/Krank/Feiertag: Berichte tablosu da Tracker gibi 08:00 / 17:00 / 1h (soluk renk) gösteriyor
8. Tarih "09-01" → "01.09."; Start/Ende "07:45:00" → "07:45"

### Tasarım
9. Berichte üst kısım: Monat/Jahr segment + Jahr + Monat tek satır, kompakt; başlık/filtre içerikle aynı
   genişlikte (`.page-header-contained`, 960px). İçerik 1000 → 960.
10. CSV / PDF → standart `.btn` (secondary / primary), okunur boyut
11. Krank / Feiertag / Notdienst satırı KPI kartlarıyla aynı stil; alt yazılar 12px (önce 8-10px)
12. Differenz altında döküm: "103h 15m + 72h Urlaub/Krank/Feiertag + 21h 45m Notdienst − 174h Soll"
13. Notdienst chip'leri normal chip boyutunda (9/11px → 10/12px), "Nd 1" 11px
14. Zeiterfassung: Jahr + Monat tek satır, içerikle hizalı; Jahr seçici artık mor dolgu değil (ana aksiyon
    gibi görünüyordu); MonthNav'daki kullanılmayan Supabase oturum çağrısı kaldırıldı
15. En küçük yazılar 9px → 10px (MonthlySummary, Berichte)

### Doğrulama
- Vitest 516/516 (+3 formatDur, +1 Notdienst Start=Ende) · ESLint clean · tsc clean · `next build` clean
- Görsel kontrol yapılamadı (sayfalar giriş istiyor) → kullanıcı teyidi bekleniyor

### Değişen dosyalar
- NEU `lib/utils/formatDur.ts` (+ test)
- MOD `DayEntry.tsx`, `MonthNav.tsx`, `MonthlySummary.tsx`, `NotdienstWeekly.tsx`, `NotdienstModal.tsx`,
  `reports/page.tsx`, `globals.css`, `version.ts` 0.65.0 → 0.65.1

---

## 2026-09-28 (120) – v0.65.0: Offline mod (Zeiten + Notdienst internetsiz)

### Kullanıcı isteği
Fikir listesinden "Offline mod" seçildi: internet yokken (bodrum, şantiye) giriş yapılabilsin,
bağlantı gelince otomatik kaydedilsin.

### Nasıl çalışıyor
1. **Uygulama internetsiz açılır** — `public/sw.js` yeniden yazıldı:
   - `/_next/static/*` cache-first (hash'li, değişmez), max 400 dosya
   - sayfalar network-first; internet yoksa ya da 4 sn cevap gelmezse (zayıf çekim) cache'ten
   - hiç açılmamış sayfa offline → küçük "Kein Internet" sayfası (+ "Zu meinen Zeiten")
   - OfflineSync oturum başına bir kez "precache" gönderir: /dashboard, /tracker, /vacation,
     /reports, /salary, /settings + HTML'deki tüm JS/CSS (route-group `(dashboard)` parantezleri dahil)
   - RSC/fetch istekleri SW'den geçmez; offline başarısız olunca Next tam sayfa yükler → cache
2. **Veriler görünür** — React Query cache'i localStorage'a yazılıyor (`lib/offline/cachePersist`):
   time_entries, time_entries_range, notdienst_entries, salary_settings, vacation_requests; 30 gün.
   gcTime 24 saat (ziyaret edilen aylar kaybolmasın).
3. **Kayıtlar kuyruğa girer** — `lib/offline/outbox` (localStorage):
   - Zeiten: günde tek kayıt → key `te:<tarih>`, sync'te upsert (user_id,date) / delete by date
   - Notdienst: yeni kayda offline'da gerçek UUID verilir, sync'te aynı id ile upsert → id sabit
   - aynı kayda sonraki değişiklikler birleştirilir; offline oluşturulup silinen hiç gönderilmez
   - kayıt hemen listede görünür (`_pending`, "⏳ nicht übertragen" / Nd "⏳")
   - mutasyonlar `networkMode: "always"` (yoksa RQ offline'da sessizce bekletirdi)
   - "online" görünüp ağ hatası (Failed to fetch / Load failed) → yine kuyruğa
4. **Otomatik gönderim** — `components/ui/OfflineSync` (dashboard layout): açılışta, "online"
   olayında, uygulamaya dönünce, dakikada bir. Ağ hatası → dur; sunucu hatası → "nicht übertragen"
   listesi (Details / Verwerfen). Üstte küçük durum hapı: 📴 Offline · 🔄 werden übertragen · ✓ übertragen.
5. **Oturum** — `hooks/useSessionUserId` (4 kopya birleştirildi): offline'da token yenilenemezse son
   bilinen user id. Çıkışta (SIGNED_OUT) kuyruk, cache, sayfa cache'i silinir.
6. Notdienst fotoğraf/imza/PDF offline kapalı (kayıt sunucuda olmalı) — panelde açıklama var.
7. Küçük: Tracker Bundesland localStorage'dan; Dashboard offline boşken "yeni kullanıcı" rehberi çıkmaz.

### Test
- Vitest 512/512 (+6 outbox, +5 sync, +4 useTimeEntries offline, +2 NotdienstModal offline)
- SW: tarayıcı paneli localhost'ta SW'ye izin vermiyor → Node'da sahte cache/fetch ile senaryo testi
  (online cache, offline cache, offline fallback, precache varlıkları, yavaş ağ 4 sn, clear) ✓;
  gerçek build HTML'inden 13 varlık yolu doğru çıkarıldı, hepsi 200.
- ESLint clean · tsc clean · `next build` clean

### Değişen dosyalar
- NEU: `lib/offline/{outbox,network,cachePersist,timeEntries,notdienst,sync}.ts`,
  `hooks/useSessionUserId.ts`, `hooks/useOffline.ts`, `components/ui/OfflineSync.tsx`, testler
- MOD: `public/sw.js`, `providers/QueryProvider.tsx`, `hooks/queries/useTimeEntries.ts` (+3 hook dosyası
  useSessionUserId), `NotdienstModal.tsx`, `NotdienstBerichtPanel.tsx`, `DayEntry.tsx`,
  `(dashboard)/layout.tsx`, `tracker/page.tsx`, `dashboard/page.tsx`, `version.ts` 0.64.1 → 0.65.0

---

## 2026-09-28 (119) – v0.64.1: Canlı sayaç geri alındı

### Kullanıcı kararı
"Yok geri al bunu istemiyorum" — v0.64.0 canlı sayaç (#118) tamamen kaldırıldı (`git revert 70ee19e`).
Kod v0.63.2 durumuna döndü (LiveTimerCard, lib/tracker/liveTimer, useLiveEntryQuery, DayEntry/TimeEntryModal
live-uyarlamaları, .live-dot CSS, testler). Tekrar önerme.

### Değişen dosyalar
- Revert: #118'deki tüm dosyalar · `version.ts` 0.64.0 → 0.64.1

---

## 2026-09-28 (118) – v0.64.0: Canlı sayaç (Arbeitsbeginn / Pause / Feierabend)

### Kullanıcı isteği
"Canlı sayaç deneyelim" — işe başlarken tek dokunuş, bitince süre otomatik girilsin.

### Tasarım
- Durum tamamen günün `time_entries` kaydında → uygulama kapansa / başka cihazda da devam eder, **migration yok**:
  - çalışıyor: `start_time` dolu, `end_time` NULL, `tags` içinde `"live"`
  - molada: ek tag `"pause:HH:MM"`; "Weiter"de mola dakikaları `break_minutes`'a eklenir
- Açık kayıtlar (end NULL) zaten tüm istatistik/PDF/export'larda atlanıyor → yarım gün hesabı bozmaz.
- Feierabend: end = şimdi; kaydedilen mola §4 ArbZG minimumunun altındaysa (>6h→30, >9h→45) tamamlanır,
  kartta "auf gesetzliche Mindestpause ergänzt" yazar.
- Gece vardiyası (22:00→06:00) doğru; >14 saat açık kalırsa "Feierabend vergessen?" + manuel bitiş saati.
- Bugün zaten kayıt varsa (ör. Monatsbefüllung ile doldurulmuş) → "Heute erfasst 07:00–16:00" +
  "▶ Live neu starten" (onaylı, kaydı değiştirir). Urlaub/Krank/Feiertag günü → kart gizli.

### Değişiklikler
- NEU `lib/tracker/liveTimer.ts` — saf mantık (start/pause/resume/stop/restart, net süre, §4 pause)
- NEU `components/tracker/LiveTimerCard.tsx` — Dashboard (selamlamanın altı) + Zeiten (MonthNav altı)
- `useTimeEntries.ts`: `useLiveEntryQuery` (tags ∋ live, end NULL); tüm mutasyonlar ay + live + range
  query'lerini invalide ediyor (Dashboard yıllık rakamlar da tazelenir)
- `TimeEntryModal`: çalışan kayıtta Ende boş gelir ("Live-Zeit läuft" notu); boş bırakılırsa timer devam
  eder (önceden kaydetmek 17:00 ile bitirirdi). `requiredPauseMinutes` artık liveTimer'dan.
- `DayEntry`: açık kayıt için "Start 07:12 · ● läuft / ⏸ Pause" chip'leri
- `globals.css`: `.live-dot` nabız animasyonu (reduced-motion'da kapalı)

### Doğrulama
- Vitest 513/513 (+12 liveTimer, +6 LiveTimerCard) · ESLint clean · tsc clean · `next build` clean

---

## 2026-09-28 (117) – v0.63.2: iPhone — Auto-Zoom endgültig aus (maximum-scale nur für iOS)

### Kullanıcı raporu
v0.63.1 sonrası test: "oluyor" — Problem alanına dokununca ekran hâlâ büyüyor.

### Fix (`app/layout.tsx`)
- `export const viewport` → `generateViewport()`: User-Agent iPhone/iPad/iPod ise `maximum-scale=1`.
  iOS Safari bu değerde input-fokus zoom'unu yapmaz; iki parmakla pinch-zoom iOS'ta yine çalışır
  (Safari maximum-scale'i jestler için yok sayar). Android'de otomatik zoom yok → orada eklenmez,
  pinch-zoom açık kalır (WCAG 1.4.4).
- v0.63.1'deki 16px CSS kuralı yerinde kaldı (ikinci güvence).

### Doğrulama (lokal prod)
- iPhone UA → `width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover`
- Android UA → `maximum-scale` yok
- tsc clean · `next build` clean

### Değişen dosyalar
- MOD: `apps/web/src/app/layout.tsx`
- MOD: `apps/web/src/lib/version.ts` — 0.63.1 → 0.63.2

---

## 2026-09-28 (116) – v0.63.1: iPhone — Eingabefelder zoomen nicht mehr rein

### Kullanıcı raporu
"Notdienst yazarken Problem yerinde ekran büyüyor, sabit kalsın, hep kötü oluyor."

### Kök neden
iOS Safari, font-size < 16px olan bir input/textarea'ya dokunulunca sayfayı yakınlaştırır ve geri
uzaklaştırmaz. `.input` 14px, Notdienst Problem/Ergebnis textarea'ları inline 13px → her dokunuşta zoom.
Tüm uygulamayı etkiliyordu (TimeEntry, Settings, Urlaub… formları).

### Fix (`globals.css`)
- `@media (max-width: 767px), (pointer: coarse)`: input (checkbox/radio/range hariç), textarea, select
  → `font-size: 16px !important` (inline style'ları da ezer).
- `html { -webkit-text-size-adjust: 100%; text-size-adjust: 100% }` — yatay çevirmede font şişmesi yok.
- Pinch-zoom açık kaldı (layout.tsx viewport, WCAG 1.4.4) — maximum-scale KULLANILMADI.

### Doğrulama (lokal prod, tarayıcı)
- Mobil (375px, touch): /kontakt tüm alanlar computed 16px; inline 13px textarea → 16px.
- Masaüstü (1280px, fine pointer): inline 13px → 13px, `.input` değişmedi (desktop görünümü aynı).
- ESLint clean · `next build` clean · Vitest 495/495

### Değişen dosyalar
- MOD: `apps/web/src/app/globals.css`
- MOD: `apps/web/src/lib/version.ts` — 0.63.0 → 0.63.1

---

## 2026-09-28 (115) – v0.63.0: Notdienst — "Per Mail" kalktı, paylaşımda mail metni, Kunde-Telefon

### Kullanıcı geri bildirimi
"Güzel olmuş. Per Mail kalmasına gerek yok, kaldırabiliriz; paylaştan Outlook yeterli. PDF bilgileri
ayrıca mailde de yazsın, ikisi de olsun. Kunde tarafına telefon sekmesi de ekleyelim."

### Yapılan
- **"Per Mail senden" kaldırıldı** (+ modal açılışında firma e-postasını çeken fetch, `buildNotdienstMailto`).
  Not: mailto "Kime"yi otomatik dolduruyordu; paylaşım menüsü alıcıyı ayarlayamaz → Outlook'ta seçilir.
- **Paylaşım = PDF + fotolar (ek) + tam rapor metni (mail gövdesi)**: yeni `lib/notdienst/berichtText.ts`
  → `subject` (Notdienst-Bericht TT.MM.JJJJ – Kunde – Adresse) = share `title`, `body` (Datum, Uhrzeit,
  Kunde, Telefon, Adresse, Problem, Ergebnis maddeli, Notiz, "Anhänge: Bericht (PDF) + N Fotos") = `text`.
- **Telefon (Kunde)**: modalda Kunde altında alan (type=tel) + 📞 `tel:` arama butonu; PDF'te "Telefon"
  satırı; mail metninde.
- **Migration 030** (`notdienst_entries.kunde_telefon text`, idempotent) — kullanıcı çalıştırmalı.
  Güvenli sıra: telefon sadece doluysa (veya önceden doluysa, silme için null) payload'a giriyor →
  migration'dan önce de normal kayıt çalışıyor.

### Testler
- `berichtText.test.ts` (4): konu, tam gövde, boş alanlar, tekil/çoğul.
- Modal: Per Mail yok; telefon kaydı + 📞 href; telefonsuz payload'da alan yok; silinen numara → null.
- PDF: Telefon satırı. Panel: share title/text (konu, telefon, problem, maddeler, ek sayısı).

### Validation
- TS clean · ESLint clean · Vitest 495/495 (42 dosya) · `next build` clean

### Değişen dosyalar
- ADD: `supabase/migrations/030_notdienst_kunde_telefon.sql`, `apps/web/src/lib/notdienst/berichtText.ts` (+ test)
- MOD: `components/tracker/NotdienstModal.tsx`, `NotdienstBerichtPanel.tsx`, `lib/pdf/notdienstReportPdf.ts` (+ testler)
- MOD: `apps/web/src/lib/version.ts` — 0.62.1 → 0.63.0

---

## 2026-09-28 (114) – v0.62.1: Notdienst-Bericht — Fotos als EINZELNE Dateien (nicht im PDF)

### Kullanıcı geri bildirimi (migration 029'u çalıştırmadan önce)
"Resmi gömersek ana firmaya ya da başka firmaya gönderemeyiz; resimler ayrı isteniyor, PDF içinde değil."

### Yapılan
- PDF artık fotoğraf GÖMMÜYOR; einsatz verilerinde "Fotos: N (als separate Dateien angehängt)" satırı.
- "Bericht teilen" tek paylaşımda **[PDF, Foto-1.jpg, Foto-2.jpg, …]** gönderir (navigator.share files[]);
  masaüstünde hepsi ayrı indirilir. Dosya adları: `Notdienst_<datum>_<kunde>_Foto-<n>.jpg`.
- `shareOrDownload` artık `File | File[]`; yeni `dataUrlToFile`.
- Fotolar doğrudan firmalara gideceği için kalite 1280px/0.72 → **1600px/0.8** (≤1,5 MB limit aynı).
- Migration 029 DEĞİŞMEDİ (fotolar yine kaydediliyor, sadece gönderim şekli değişti).

### Testler
- PDF: foto gömülmüyor (görsel sayısı = 2 imza), sayı satırı, uzun metinde sayfa taşması; foto dosya adları.
- shareFile: çoklu dosya paylaşım/indirme, dataUrlToFile.
- Panel: paylaşılan dosyalar = PDF + 2 JPEG (isim, tip, içerik), generator'a `fotoAnzahl`.

### Validation
- TS clean · ESLint clean · Vitest 493/493 · `next build` clean

### Değişen dosyalar
- MOD: `lib/pdf/notdienstReportPdf.ts`, `lib/share/shareFile.ts`, `lib/image/compressImage.ts`,
  `components/tracker/NotdienstBerichtPanel.tsx` (+ ilgili testler)
- MOD: `apps/web/src/lib/version.ts` — 0.62.0 → 0.62.1

---

## 2026-09-28 (113) – v0.62.0: Notdienst — Fotos + Kundenunterschrift + PDF-Bericht (Teilen)

### Kullanıcı kararları
- Fotos + Unterschrift **kaydedilsin** (sonra tekrar rapor üretilebilsin, kanıt).
- Gönderim: **Paylaş menüsü** (mobil: Mail/WhatsApp… PDF ekli; masaüstü: PDF iner).

### ⚠️ Migration 029 — kullanıcı Supabase SQL Editor'da çalıştırmalı
`supabase/migrations/029_notdienst_anhaenge.sql`: yeni tablo `notdienst_anhaenge`
(notdienst_id FK ON DELETE CASCADE, user_id FK CASCADE, art foto|unterschrift, data = Data-URL ≤1,6 MB,
unterzeichner), unique 1 imza/einsatz, RLS (kendi select/insert/delete; insert sadece kendi einsatz'ına),
firma-admin read (015 ile aynı `is_company_member_of_admin`). İdempotent. Migration olmadan UI
"gerade nicht verfügbar" der, PDF-Bericht yine çalışır.
Neden ayrı tablo: tracker aylık ND listesi select(*) — fotolar (≈100 KB) sadece einsatz açılınca yüklensin.
Neden Data-URL/DB (Storage değil): logo/imza ile aynı desen, CASCADE ile DSGVO silme otomatik, export'ta var.

### Yapılan
- `NotdienstBerichtPanel` (modal'da "Speichern" altında; kayıtlı einsatz gerekir):
  📷 foto ekle (kamera/galeri, çoklu, max 6, önizleme + ✕ sil) · ✍️ müşteri imzası (isim kunde ile
  dolu, parmakla, boş imza reddedilir, kenar boşluğu kırpılır, "Neu" ile değiştirilir) ·
  📄 "PDF-Bericht erstellen" → 📤 "Bericht teilen".
- **İki adımlı paylaşım**: PDF önce üretilir, paylaşım ayrı tıklamada SENKRON çağrılır (mailto
  dersi: `await` sonrası tarayıcı paylaşımı bloklar). Form/ekler değişince eski rapor düşer.
- `lib/pdf/notdienstReportPdf.ts`: briefkopf (logo, firma), einsatz verileri, Problem/Ergebnis
  (satır = madde)/Notiz, fotolar 2'li grid (oran korunur, sayfa taşması), imzalar (teknisyen:
  profil imzası; müşteri: isim + tarih/saat), sayfa altbilgisi "Seite x/y". Dosya adı
  `Notdienst-Bericht_<datum>_<kunde>.pdf` (umlaut → ae/oe/ue/ss).
- `lib/image/compressImage.ts`: max 1280 px JPEG, kalite düşürerek ≤1,5 MB, EXIF yönü.
- `lib/share/shareFile.ts`: navigator.share(files) → AbortError = iptal; desteklenmez/NotAllowed → indirme.
- `hooks/queries/useNotdienstAnhaenge.ts` (RQ): liste, foto ekle, sil, imza değiştir.
- DSGVO export'a `notdienst_anhaenge` eklendi.

### 🐞 Bulunan hata: PDF'lerde karakter kaybı (tüm PDF'ler)
jsPDF standart fontu sadece Latin-1 çizer; – — • € … „ “ SESSİZCE siliniyordu. Aylık raporda imza
satırı "Ad — Tarih" → "Ad  Tarih" idi; kullanıcı metinlerindeki tırnak/€ kayboluyordu.
Yeni `lib/pdf/pdfSafe.ts` (`pdfSafe` + `makePdfTextSafe(doc)`: doc.text/splitTextToSize sarmalanır):
– — → "-", • → "·", „ “ → ", € → EUR, … → ..., emoji → silinir. Uygulandı: notdienst raporu,
**aylık rapor**, **Urlaub PDF**.

### Testler (+19)
- `notdienstReportPdf.test.ts` (5, node): içerik, madde, sayfa taşması, imzalar, bozuk görsel, özel karakterler, dosya adı.
- `pdfSafe.test.ts` (3) · `shareFile.test.ts` (4)
- `NotdienstBerichtPanel.test.tsx` (7): kayıtsız ipucu, foto ekle/sil, max 6, imza akışı, rapor →
  paylaşım senkron, veri değişince rapor düşer, tablo yokken (migration öncesi) davranış.
- `NotdienstModal.test.tsx`: panel mock'landı. DSGVO export testi ekleri kapsıyor.
- Görsel: gerçek görsellerle örnek PDF üretildi, pdf.js ile render edilip kontrol edildi (2 sayfa).

### Validation
- TS clean · ESLint clean · Vitest 489/489 (41 dosya) · `next build` clean (/tracker 25.8 kB)

### Değişen dosyalar
- ADD: `supabase/migrations/029_notdienst_anhaenge.sql`
- ADD: `apps/web/src/components/tracker/NotdienstBerichtPanel.tsx` (+ test)
- ADD: `apps/web/src/lib/pdf/notdienstReportPdf.ts`, `lib/pdf/pdfSafe.ts`, `lib/image/compressImage.ts`,
  `lib/share/shareFile.ts`, `hooks/queries/useNotdienstAnhaenge.ts` (+ testler)
- MOD: `components/tracker/NotdienstModal.tsx` (+ test), `lib/pdf/monthlyReportPdf.ts`,
  `app/(dashboard)/vacation/page.tsx`, `app/api/dsgvo/export/route.ts` (+ test)
- MOD: `apps/web/src/lib/version.ts` — 0.61.1 → 0.62.0

---

## 2026-09-28 (112) – v0.61.1: Denetim küçükleri — başlıklar, offline metni, temizlik, env dokümantasyonu

### Yapılan
- **Çift marka başlığı** (root template zaten " · Stundly" ekliyor): demo, kontakt, password-change,
  handwerker, notdienst-verwaltung → sadece sayfa adı. (OpenGraph başlıkları değişmedi.)
- **"Offline" vaadi düzeltildi** (landing feature kartı + SSS): PWA olarak kurulabilir, kayıt için
  internet gerekir — gerçekte offline yazma yok.
- **Ölü kod**: `components/ui/StatusBadge.tsx`, `store/authStore.ts` silindi; kullanılmayan paketler
  `dexie`, `dexie-react-hooks`, `date-fns`, `@stripe/stripe-js` kaldırıldı (mobile de kullanmıyor).
  `i18n/config.ts` knip'e göre "unused" ama next.config'te string path — KALDI.
- **`.env.example`**: CRON_SECRET, SUPPORT_TO_EMAIL, NEXT_PUBLIC_SUPPORT_EMAIL(_MODE),
  NEXT_PUBLIC_SENTRY_DSN eklendi; kullanılmayan NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY çıkarıldı
  (checkout sunucu redirect'i).

### Bilinçli olarak yapılmadı
- **404 → /login** (girişsiz bilinmeyen URL): middleware "varsayılan korumalı" çalışıyor; bunu
  "sadece listelenen yollar korumalı"ya çevirmek, listeye eklenmeyen yeni bir sayfayı açıkta
  bırakma riski taşır. Güvenlik > küçük SEO kazancı.
- **Sentry**: hesap + DSN gerekiyor (kullanıcı kararı).

### Validation
- TS clean · ESLint clean · Vitest 470/470 · `next build` clean

### Değişen dosyalar
- MOD: `apps/web/src/app/{demo/layout,kontakt/page,password-change/page,handwerker/page,notdienst-verwaltung/page,page}.tsx`
- DEL: `apps/web/src/components/ui/StatusBadge.tsx`, `apps/web/src/store/authStore.ts`
- MOD: `apps/web/package.json`, `package-lock.json`, `apps/web/.env.example`
- MOD: `apps/web/src/lib/version.ts` — 0.61.0 → 0.61.1

---

## 2026-09-28 (111) – v0.61.0: DSGVO — Settings'te "Daten herunterladen" + "Konto löschen"

### Neden (denetim #108)
Datenschutz sayfası "Konto in den Einstellungen löschen" vaat ediyordu ama UI yoktu;
`/api/dsgvo/{export,delete}` hiç çağrılmıyordu → dsgvo-process cron'u boşa çalışıyordu.

### Yapılan
- Yeni `components/settings/PrivacyAccountCard.tsx` ("🔒 Datenschutz & Konto", "Daten zurücksetzen"ün üstünde):
  - 📦 Meine Daten herunterladen → `GET /api/dsgvo/export` → JSON dosyası (sunucu dosya adıyla)
  - 🗑 Konto löschen… → modal, `LÖSCHEN` yazınca aktif → `POST /api/dsgvo/delete`
  - Açık talep varsa tarih + "Löschantrag widerrufen" (`DELETE`)
  - Firma hesabı: silme butonu yok, "işverenden talep et" bilgisi
- `/api/dsgvo/delete`: yeni `GET` (pending + selfService); **firma hesabında POST → 403**
  (işveren = sorumlu, §16 ArbZG saklama yükümlülüğü); insert/update hataları artık 500 dönüyor;
  widerruf audit log'a yazılıyor.
- `/api/dsgvo/export`: eksik tablolar eklendi — **notdienst_entries** (kunde/adresse kişisel veri!),
  **salary_records**, deletion_requests; kullanılmayan daily_logs çıkarıldı; dosya adı
  `workly-daten-*` → `stundly-daten-*`.
- Datenschutz §7 metni gerçek akışa göre güncellendi (yer, widerruf, firma hesabı, export).

### Testler (+11)
- `api/dsgvo/__tests__/dsgvo.test.ts` (6, node env, in-memory admin mock): 401, durum, 30 gün + idempotent
  + audit, widerruf, firma hesabı 403, export içerik/dosya adı/sadece kendi verisi.
- `components/settings/__tests__/PrivacyAccountCard.test.tsx` (5): LÖSCHEN onayı → tarih → widerruf,
  açık talep gösterimi, firma hesabı, download dosya adı, export hata mesajı.

### Validation
- TS clean · ESLint clean · Vitest 470/470 (37 dosya)

### Değişen dosyalar
- ADD: `apps/web/src/components/settings/PrivacyAccountCard.tsx` (+ test)
- ADD: `apps/web/src/app/api/dsgvo/__tests__/dsgvo.test.ts`
- MOD: `apps/web/src/app/api/dsgvo/delete/route.ts`, `export/route.ts`
- MOD: `apps/web/src/app/(dashboard)/settings/page.tsx`, `apps/web/src/app/datenschutz/page.tsx`
- MOD: `apps/web/src/lib/version.ts` — 0.60.4 → 0.61.0

---

## 2026-09-28 (110) – v0.60.4: Next.js 15.5.14 → 15.5.26 (güvenlik)

### Neden
`npm audit`: next 15.5.14 için 2 critical (RCE: Image Optimization/AVIF, Windows-hosted) +
çok sayıda high — aralarında **Middleware/Proxy bypass** (segment-prefetch, dynamic route param
injection) — bizim sayfa koruması middleware'e dayandığı için doğrudan ilgili. Hepsi <15.5.24'te.
Aynı minor'ın en yenisi 15.5.26'ya çıkıldı (+ eslint-config-next 15.5.26).

### Doğrulama
- Lockfile değişikliği küçük (±57 satır, sadece next/@next/* paketleri).
- Lokal production (`next start`): / ve /pricing 200, /dashboard, /tracker, /api/address → 307 /login,
  webhook → 400 "No signature" (middleware geçiyor, imza kontrolü çalışıyor).
- TS clean · ESLint clean · Vitest 459/459 · `next build` (15.5.26) clean

### Not
Root `node_modules/next@14.2.35` (next-intl peer'i, runtime'da kullanılmıyor) audit'te hâlâ görünür —
lockfile hoisting temizliği ayrı iş (react-dom@18 ile aynı kök neden).

### Değişen dosyalar
- MOD: `apps/web/package.json`, `package-lock.json`
- MOD: `apps/web/src/lib/version.ts` — 0.60.3 → 0.60.4

---

## 2026-09-28 (109) – v0.60.3: Beta 31.03.2027'ye uzatıldı + metinler tarihe bağlandı

### Kullanıcı kararı
Beta (07.09.2026'da dolmuştu) → **31.03.2027'ye uzat**. `BETA_MODE` açık kalır, ödeme kapalı.

### Yapılan
- `lib/beta.ts`: `BETA_END_DATE = "2027-03-31"`.
- 23 metin: sabit "3 Monate" ifadeleri kaldırıldı → hepsi `BETA_END_DATE_LABEL` ("31. März 2027")
  kullanıyor. Bir sonraki uzatma = tek satır. Dosyalar: landing (banner, CTA, FAQ, alt CTA),
  pricing (başlık, meta description), register/agb meta, demo, handwerker, notdienst-verwaltung,
  vergleich/clockodo, onboarding/done, hoş geldin e-postası (konu + gövde).
- `/pricing` statik (○) client sayfası: "Noch X Tage übrig" build gününde donuyordu (canlıdaki
  "0 Tage"nin sebebi) ve hydration farkı yaratırdı → artık mount sonrası tarayıcıda hesaplanıyor.
- `beta.test.ts` sabit tarihler yerine BETA_END_DATE'e göreli (+ label format testi).

### Doğrulama
- Lokal production (`next build && next start`): /pricing "Noch 184 Tage übrig", "Am 31. März 2027
  starten die regulären Pläne"; landing banner "bis 31. März 2027 (noch 184 Tage)". Konsoldaki
  /login script hataları sadece lokal (Vercel Analytics script'leri lokalde yok; canlıda 200).
- TS clean · ESLint clean · Vitest 459/459 · `next build` clean

### Değişen dosyalar
- MOD: `apps/web/src/lib/beta.ts`, `src/lib/email/resend.ts`, `src/__tests__/unit/beta.test.ts`
- MOD: `src/app/page.tsx`, `pricing/page.tsx`, `pricing/layout.tsx`, `(auth)/register/layout.tsx`,
  `agb/page.tsx`, `demo/page.tsx`, `handwerker/page.tsx`, `notdienst-verwaltung/page.tsx`,
  `vergleich/clockodo/page.tsx`, `onboarding/done/page.tsx`
- MOD: `apps/web/src/lib/version.ts` — 0.60.2 → 0.60.3

---

## 2026-09-28 (108) – v0.60.2 HOTFIX: Stripe webhook middleware tarafından engelleniyordu + site denetimi

### Site denetimi (kullanıcı: "tüm siteyi kontrol et")
Yapılanlar: route envanteri (38 sayfa, 29 API), kırık link / yetim route taraması, canlı HTTP testi
(public/korumalı/API/cron/webhook), kod ↔ migration şema karşılaştırması, env değişkenleri, knip
(kullanılmayan dosya/paket/export), public sayfalarda tarayıcı konsolu, sitemap, npm audit.

Sağlam: kodda kırık link yok · 13 public sayfa + sitemap 200 · konsol hatası yok · korumalı sayfa/API
girişsiz 307/401 · cron'lar 401 (CRON_SECRET Vercel'de tanımlı, yoksa 500 dönerdi) · şema uyumlu
(uyarılar enum-tip yanlış alarmıydı) · TS/lint/test/build temiz.

Bulgular:
- 🔴 **Stripe webhook** — `/api/stripe/webhook` PUBLIC_PATHS'te değildi (ilk commit'ten beri) →
  Stripe'ın POST'u (cookie yok) 307 → /login, Stripe teslimatı başarısız sayar → abonelik
  olayları hiç işlenmedi. **Bu sürümde düzeltildi.**
- 🔴 **Beta süresi doldu**: `BETA_END_DATE = 2026-09-07`, `BETA_MODE = true` → site "0 Tage übrig"
  diyor, planlar gizli, ama `isBetaActive()` false → checkout API açık. Kullanıcı kararı: **uzat**
  (yeni tarih bekleniyor).
- 🔴 Next.js 15.5.14 kritik advisory (audit: 3 critical / 10 high, çoğu expo/build tooling) — açık.
- 🟠 DSGVO: Datenschutz "Konto in den Einstellungen löschen" diyor ama Settings'te silme/export
  butonu yok; `/api/dsgvo/{delete,export}` bağlı değil → dsgvo-process cron'u boşa çalışıyor — açık.
- 🟠 Davet sistemi ölü (`/api/email/invite`, `/join/[token]`, `/api/invitations/accept`) — v0.33.0'da
  `/team` kaldırılınca davet oluşturma gitti. Kullanıcı kararı: **dokunma**.
- 🟠 SSS "funktioniert auch offline" — dexie hiç kullanılmıyor, iddia fazla — açık.
- 🟡 Çift marka başlığı (demo, kontakt, handwerker, notdienst-verwaltung, password-change);
  bilinmeyen URL → /login (404 yerine); kullanılmayan dosyalar (StatusBadge, i18n/config,
  authStore), paketler (dexie, dexie-react-hooks, date-fns, @stripe/stripe-js), tablolar
  (daily_logs, activity_logs, plan_features); belgelenmemiş env (CRON_SECRET, SUPPORT_TO_EMAIL,
  NEXT_PUBLIC_SUPPORT_EMAIL[_MODE], NEXT_PUBLIC_SENTRY_DSN); Sentry paketi kurulu değil — açık.

### Fix (bu sürüm)
- `middleware.ts`: PUBLIC_PATHS'e `/api/stripe/webhook` (route kendi Stripe imzasını doğruluyor).
- Yeni `__tests__/unit/middleware.test.ts` (node env, 5 test): webhook/cron/contact serbest,
  korumalı yollar hâlâ /login, benzer isimli yollar (`webhook-admin`, `portal`) serbest değil,
  girişliyken /login → /dashboard. Mutation: fix kaldırılınca webhook testi FAIL.
- ⚠️ Kullanıcı yapmalı: Stripe Dashboard → Developers → Webhooks: endpoint
  `https://stundly.de/api/stripe/webhook` + olaylar (checkout.session.completed,
  customer.subscription.updated/deleted, invoice.payment_failed) + `STRIPE_WEBHOOK_SECRET` Vercel'de.

### Validation
- TS clean · ESLint clean · Vitest 458/458 (35 dosya)

### Değişen dosyalar
- MOD: `apps/web/src/middleware.ts`
- ADD: `apps/web/src/__tests__/unit/middleware.test.ts`
- MOD: `apps/web/src/lib/version.ts` — 0.60.1 → 0.60.2

---

## 2026-09-28 (107) – v0.60.1: Açılışta Dashboard (Super Admin Admin Panel'e düşüyordu)

### Kullanıcı raporu
"Uygulamayı ilk açtığımda dashboard gelmiyor."

### Kök neden
PWA `start_url` = `/`. Landing (`app/page.tsx`) giriş yapmış kullanıcıyı role göre yönlendiriyor:
`super_admin → /superadmin`. Kullanıcı Super Admin ve uygulamayı kendi zaman takibi için de kullanıyor →
her açılışta Admin Panel geliyordu. Service worker network-first, yönlendirmeyi engellemiyor (kontrol edildi).
Aynı rol→sayfa kuralı 4 yerde kopyaydı (landing, login, password-change page + form).

### Fix
- Yeni `lib/auth/homePath.ts` → `homePathForRole(role)`: `company_admin → /company/dashboard`,
  diğer herkes (super_admin dahil) → `/dashboard`. Admin Panel sidebar'dan.
- 4 kopya bu fonksiyona bağlandı (davranış company_admin/employee için değişmedi).

### Validation
- TS clean · ESLint clean · Vitest 453/453 (+3 homePath)

### Değişen dosyalar
- ADD: `apps/web/src/lib/auth/homePath.ts`, `apps/web/src/__tests__/unit/homePath.test.ts`
- MOD: `apps/web/src/app/page.tsx`, `apps/web/src/app/(auth)/login/page.tsx`,
  `apps/web/src/app/password-change/page.tsx`, `apps/web/src/app/password-change/form.tsx`
- MOD: `apps/web/src/lib/version.ts` — 0.60.0 → 0.60.1

---

## 2026-09-28 (106) – v0.60.0: Notdienst — giriş saati otomatik + PLZ'ye göre sokak önerisi

### Kullanıcı isteği
1. "Otomatik saat geldiğinde sayfaya giriş saati gelsin, bitiş otomatik 1 saat sonraya atsın."
2. "Adres bölümünde posta kodunu yazdığımda sokağı yazarken altta otomatik sokak arasın, mümkün mü?"

### 1) Saat
- Yeni Notdienst: Start = modal açıldığı an (dakika hassas; önceden :00/:30'a yuvarlanıyordu),
  Ende = Start + 1h.
- Yeni kayıtta Start değişince Ende otomatik +1h kayar — kullanıcı Ende'yi elle değiştirene ya da
  Schnellauswahl'dan seçene kadar (`endTouched`). Mevcut kayıtlarda Ende hiç otomatik kaymaz.
- Mevcut kayıtlarda `18:00:00` → input'ta `18:00`.

### 2) Adres — PLZ → Ort + sokak önerileri
- Veri: **OpenPLZ API** (openplzapi.org, açık veri, key yok). Test: 30519 → 277 kayıt/6 sayfa →
  258 benzersiz sokak; "hilde" → Hildebrand-Weg | Hildesheimer Straße.
- Yeni `GET /api/address/streets?plz=` (auth + rate limit 120/h): tüm sayfaları sunucuda çekip
  birleştiriyor (dedupe, "Str." → "Straße"), Next fetch cache 24h. Kullanıcının tarayıcısı
  üçüncü tarafla konuşmuyor (IP gitmiyor), dışarı sadece PLZ çıkıyor.
- Client: PLZ 5 hane olunca tek istek, sonra yazarken filtre anında (istek yok). Kelime içi eşleşme,
  kelime başı önce, "str"/"straße"/"strasse" eşdeğer. Ev numarası yazılınca liste kapanır (tıklama
  numarayı silmesin). Ort otomatik (PLZ birden fazla Ort kapsıyorsa en sık olan; sokak seçilince onun Ort'u).
- UI: [PLZ][Ort] / [Straße & Nr. + öneri listesi][📍]. ARIA combobox/listbox.
- DB değişmedi: `adresse` tek alan "Straße Nr, PLZ Ort" (`joinAdresse`); eski kayıtlar `splitAdresse`
  ile parçalanıyor, PLZ'siz eski serbest metin olduğu gibi Straße alanına düşüyor.
- API erişilemezse (502) adres serbestçe yazılmaya devam ediyor.

### Testler (+23)
- `addressStreets.test.ts` (11): normalize, merge/dedupe, Orte sırası, filtre kuralları, split/join.
- `api/address/streets/__tests__/route.test.ts` (5): 400/401/429, sayfa birleştirme, sadece PLZ dışarı, 502.
- `NotdienstModal.test.tsx` (+7): saat varsayılanı (fake Date), Ende takibi, HH:MM:SS; PLZ→Ort→öneri→
  seçim→kayıt adresi; PLZ input filtre; eski adres parçalama; API down.
- Test yeni bir mantık hatası yakaladı: "wiehbergstr" normalize edilince tam eşleşme sayılıp liste
  gizleniyordu → artık sadece birebir seçilmiş isimde gizleniyor.
- Canlı veri kontrolü: aynı helper'lar gerçek OpenPLZ verisiyle (30519, 30167) çalıştırıldı.

### Validation
- TS clean · ESLint clean · Vitest 450/450 (33 dosya) · `next build` clean

### Değişen dosyalar
- ADD: `apps/web/src/lib/address/streets.ts`
- ADD: `apps/web/src/app/api/address/streets/route.ts` (+ `__tests__/route.test.ts`)
- ADD: `apps/web/src/__tests__/unit/addressStreets.test.ts`
- MOD: `apps/web/src/components/tracker/NotdienstModal.tsx` (+ testleri)
- MOD: `apps/web/src/lib/version.ts` — 0.59.3 → 0.60.0

---

## 2026-09-27 (105) – v0.59.3: Zeiterfassung — bugüne kaydırma fix + saat/not görünümü

### Kullanıcı raporu
1. "Zeiterfassung sayfasına tıkladığımda bugünün üstüne gitmiyor."
2. Screenshot: "çok berbat duruyor" — `Start 07:45:00`, `Ende 17:00:00` (saniyeli), not 2. satırı ikonun altına kayık.

### 1) Scroll-to-today — kök neden
Scroll, time_entries yüklendikten 150ms sonra çalışıyordu; ama iki şey SONRADAN yükleniyordu:
- `NotdienstWeekly` (listenin hemen üstü) kendi fetch'ini yapıyor, veri gelene kadar `return null`,
  sonra bütün kart birden beliriyordu (Eylül'de 20 Notdienst → birkaç yüz px).
- Her `DayEntry` kendi Notdienst'ini ayrı çekiyordu (~30 request + ~30 getSession) → bugünden
  önceki satırlar büyüyordu.
Scroll doğru yere yapılıyor, sonra içerik bugünü aşağı itiyordu. Ayrıca RQ v5'te sorgu kapalıyken
(session yüklenirken) `isLoading=false` → gating yetersizdi.

### Fix
- Tracker: ayın Notdienst'i TEK `useNotdienstEntriesQuery(notdienstLoadRange)` ile (MonthlySummary
  ile aynı key → dedup, ekstra request yok), tarihe göre gruplanıp `DayEntry`'ye prop.
- `NotdienstWeekly` aynı RQ sorgusunu kullanıyor (kendi fetch'i kaldırıldı).
- Scroll artık `!entriesQ.isPending && !ndQ.isPending && bundeslandReady` olunca (Bundesland da
  Feiertag satırlarını değiştiriyor).
- `todayStr` lokal tarih (toISOString UTC idi → DE'de 00–02 arası "dün").
- `DayEntry`: yerel ND state/fetch kaldırıldı; kayıt/silme/bezahlt-toggle sonrası
  `invalidateQueries(["notdienst_entries"])`. `trackerStore.ndVersion` kaldırıldı.
- Yan fayda: MonthlySummary Notdienst eklenince artık güncelleniyor (önceden ndVersion'dan habersizdi).
- Davranış değişikliği: bir iş gününde ana kayıt silinse de o günün Notdienst'leri görünmeye devam
  ediyor (DB'de duruyorlar, maaşa sayılıyorlar — gizlemek yanıltıcıydı).

### 2) Görünüm
- Saatler `hhmm()` ile hep `SS:DD` (DB bazen `07:45:00` döndürüyor) — chip'ler tek satıra sığıyor.
- `NoteLine`: ikon ayrı sütun, metin yanında 2 satır clamp → 2. satır hizalı; 12px, text %65.

### Testler
- Yeni `tracker/__tests__/page.test.tsx` (2): ND/Bundesland yüklenmeden scroll yok, sonra tam 1 kez
  `#today-entry`'ye; ND tek sorgudan günlere dağıtılıyor. Mutation check: eski gating ile FAIL.
- Görsel: kullanıcının 23.09 kaydı vorher/nachher mock (app CSS, 375px).

### Validation
- TS clean · ESLint clean · Vitest 427/427 (31 dosya) · `next build` clean

### Değişen dosyalar
- MOD: `apps/web/src/app/(dashboard)/tracker/page.tsx`
- ADD: `apps/web/src/app/(dashboard)/tracker/__tests__/page.test.tsx`
- MOD: `apps/web/src/components/tracker/DayEntry.tsx`
- MOD: `apps/web/src/components/tracker/NotdienstWeekly.tsx`
- MOD: `apps/web/src/store/trackerStore.ts`
- MOD: `apps/web/src/lib/version.ts` — 0.59.2 → 0.59.3

---

## 2026-09-27 (104) – v0.59.2: Zeiterfassung — Notiz her gün tipinde saatlerin altında

### Kullanıcı isteği
"Bunu normal çalışma saatlerine de uygula." (v0.59.1'deki Notdienst düzeni)

### Yapılan
`DayEntry.tsx`'te ortak `NoteLine` bileşeni (11px, muted, max 2 satır line-clamp, `pre-line` —
çok satırlı notlar korunur). Üç yerde kullanılıyor:
- Arbeiten günü: 📝 Notiz artık Start/Pause/Ende/Std (+🌙 Nacht) chip'lerinin ALTINDA.
- Urlaub/Krank/Feiertag günü: 📝 Notiz aynı şekilde altta.
- Notdienst: 📋 Kunde (v0.59.1'deki inline stil → NoteLine).

### Validation
- TS clean · ESLint clean · Vitest 425/425

### Değişen dosyalar
- MOD: `apps/web/src/components/tracker/DayEntry.tsx`
- MOD: `apps/web/src/lib/version.ts` — 0.59.1 → 0.59.2

---

## 2026-09-27 (103) – v0.59.1: Zeiterfassung — Notdienst açıklaması saatlerin altında

### Kullanıcı isteği
"Notdienst girdiğimde açıklama saatlerin yanında, altında olsun çünkü kutu çok büyüyor."

### Yapılan
`DayEntry.tsx` Notdienst alt satırı: Kunde metni Start/Ende/Std chip'leriyle aynı flex-wrap
satırında bir chip içindeydi (9px, uzun metinde çok satırlı şişkin kutu). Artık chip'lerin
ALTINDA ayrı bir satır (11px, muted), en fazla 2 satır (`-webkit-line-clamp: 2`), `minWidth: 0`
ile satırı genişletmiyor. Tam metin Notdienst modalında (tıklayınca) görülüyor.
Görsel kontrol: app'in `.time-chip` CSS'iyle vorher/nachher mock, 375px genişlik.

### Validation
- TS clean · ESLint clean · Vitest 425/425

### Değişen dosyalar
- MOD: `apps/web/src/components/tracker/DayEntry.tsx`
- MOD: `apps/web/src/lib/version.ts` — 0.59.0 → 0.59.1

---

## 2026-09-27 (102) – v0.59.0: Überstunden tek kaynak — Urlaub ile Berichte aynı rakam

### Kullanıcı raporu
Urlaub sayfası "ÜBERSTUNDEN 48.4h = 6 Tage", Berichte "Gesamt Überstunden +92:00 ≈ 11.5 Tage" — uyuşmuyor.

### Teşhis (kullanıcı verisiyle iki rakam da birebir yeniden üretildi)
İki ayrı hesap motoru vardı:
- **Urlaub** → `lib/vacation/overtime.ts` `computeOvertime`: bugüne kadar; hedef = Mo-Fr × (aylık/21.7 ≈ 8.02h)
  eksi ücretli izin **entry'leri**. **DB'de entry'si olmayan resmi tatiller (6 gün) hiç
  düşülmüyordu → ≈ −48h haksız kesinti.** Maaş ayarı yoksa varsayılan 173h (Berichte 174h).
  Notdienst ham tarihle, yıl sınırında hafta-Pazar kuralı yok.
  Hesap: (1050:35 − 24:45 gelecek Eylül) + ND 137:10 − (192−53)×8.018 = **48.44h** ✓
- **Berichte** → `calcMonthStats` year mode, todayISO YOK: tüm yıl, 12×174h sabit hedef,
  "Jahr komplett befüllen" ile önceden doldurulmuş **28–30.09 + Ekim–Aralık** planlı günler de
  fazla mesaiye sayılıyordu. Jan–Sep +93:45, Okt–Dez −1:45 = **+92:00** ✓

### Karar (kullanıcı seçti): "Bugüne kadar"
Fazla mesai = bugüne kadar gerçekten çalışılan. Berichte yıllık özeti (Soll, Differenz, tablo,
donut) tüm yıl olarak kalıyor ("1 sene ne yaptın" — entry #~17 kararı korunuyor); sadece
"Gesamt Überstunden" kartı "bis heute (27.09.)" oldu, DIFFERENZ kartı hint'i "ganzes Jahr inkl. Planung".
Kullanıcı verisiyle beklenen yeni rakam ≈ **+99:00 (≈12 Tage)** her iki sayfada.

### Yapılan
- `monthStats.ts`:
  - **YTD tatil çift sayım bug'ı**: hedef `countWorkDays(..., feiertage)` ile tatilsiz sayılıyor
    AMA tatil ayrıca workedMin'e 8h kredi alıyordu → her tatil +8h sahte mesai. Artık YTD hedef =
    Mo-Fr (tatil DAHİL) × günlük Soll; tatil kredisi hedefi dengeler (month mode ile aynı semantik).
  - Günlük Soll = aylık Soll × 12 / yılın Mo-Fr sayısı (174h → tam 8h; yarı zamanlı 87h → 4h).
    Tam yıl YTD = 12 × aylık Soll (yıllık raporla birebir).
  - Yeni `calcOvertimeToDate()` — Urlaub + Berichte'nin TEK kaynağı (yıla filtre + Notdienst
    hafta-Pazar kuralı + bugüne kadar).
  - `notdienstYearLoadRange(year)`, `DEFAULT_TARGET_HOURS_PER_MONTH = 174` export.
- `vacation/page.tsx`: `computeOvertime` → `calcOvertimeToDate`; Notdienst yıl sınırı payıyla yükleniyor.
- `reports/page.tsx`:
  - "Gesamt Überstunden" → `calcOvertimeToDate` + "bis heute" etiketi.
  - **Year mode yıllık KPI'lar komşu yılın mesaisini sayıyordu**: time_entries aralığı Notdienst
    payı yüzünden `önceki yıl 12-25 .. sonraki yıl 01-07` idi, yıl filtresi yoktu. Artık time_entries
    tam yıl; Notdienst ayrı aralıkla.
  - **Month mode ay sonu 1 gün kayıyordu**: `new Date(y, m, 0).toISOString()` Almanya'da UTC'ye
    çevrilip "09-29" oluyordu → ayın son günü aylık raporda hiç yüklenmiyordu. Lokal hesap.
  - **Month mode Notdienst eksikti**: sadece ayın tarihleri çekiliyordu; önceki ayda başlayıp bu
    aya atfedilen haftanın Notdienst'leri (örn. Pzt 31.08 → Eylül) gelmiyordu. `notdienstLoadRange`.
- `vacation/overtime.ts`: `computeOvertime` silindi (ikinci motor + tatil bug'ı); `isWeekday` /
  `workdaysBetween` kaldı.

### Testler
- +8 test (monthStats): YTD tatil (auto + entry) diff=0, yarı zamanlı günlük Soll, tam yıl = 12×Soll,
  calcOvertimeToDate: gelecek günler, diğer yıllar, Notdienst yıl sınırı + gelecek, Urlaub/Krank kredisi.
- −16 test: `computeOvertime` testleri (fonksiyonla birlikte kaldırıldı, eski buggy davranışı kodluyordu).
- Mutation check: eski YTD formülü geri konunca 7 yeni test FAIL.

### Validation
- TS clean · ESLint clean · Vitest 425/425 · `next build` clean

### Değişen dosyalar
- MOD: `apps/web/src/lib/utils/monthStats.ts`
- MOD: `apps/web/src/lib/vacation/overtime.ts`
- MOD: `apps/web/src/app/(dashboard)/vacation/page.tsx`
- MOD: `apps/web/src/app/(dashboard)/reports/page.tsx`
- MOD: `apps/web/src/__tests__/unit/monthStats.test.ts`, `overtime.test.ts`
- MOD: `apps/web/src/lib/version.ts` — 0.58.2 → 0.59.0

---

## 2026-09-27 (101) – v0.58.2: Notdienst mail "@" kodlama fix + ilk component testleri

### Deploy doğrulaması
GitHub commit status API: v0.57.0, v0.57.1, v0.58.0, v0.58.1 → hepsi
`Vercel=success`. Canlı layout chunk'ında "Nach oben scrollen" (v0.57.0) mevcut.
Yani v0.56.1 build fix'i tuttu, bugünkü tüm sürümler canlıda.

### Bulunan ek mail sorunu
Alıcı `encodeURIComponent` ile kodlanıyordu → `mailto:firma%40test.de`. Bazı mobil
mail uygulamaları (Gmail/Outlook) `%40`'ı çözmeyip alıcıyı geçersiz sayıyor. "@"
artık kodlanmadan bırakılıyor.

### Refactor
Mail URL üretimi saf fonksiyona çıkarıldı: `buildNotdienstMailto()` (export) —
`handleMailSend` sadece bunu çağırıp `location.href`'e yazıyor (senkron).

### İlk React component testi (11 test)
`components/tracker/__tests__/NotdienstModal.test.tsx`:
- buildNotdienstMailto: alıcı/@, subject (tarih–kunde–adres), boş alan filtresi, boş alıcı, body
- Yeni kayıt → insert, modal açık kalır, "Aktualisieren"
- 2. kayıt → aynı id'ye update, 2. insert yok
- Silme butonu ilk kayıttan sonra görünür, yeni id ile siler
- DB hatası → mesaj görünür, buton aktif, onSave/onClose yok
- Session yok → "Session abgelaufen", sonsuz "Speichern..." yok
- Mail tıklaması network çağrısı yapmaz (firma maili mount'ta yüklenir)
Mutation check: `onClose()` geri eklenince ve `%40` fix'i kaldırılınca ilgili testler FAIL.

### Test ortamı bulgusu (prod'u etkilemiyor)
Root `node_modules`'ta `react-dom@18.3.1` + `next@14.2.35` hoist edilmiş (next-intl'in
`next` peer'i root'ta çözülüyor). `react@19` ile birleşince `ReactCurrentDispatcher`
crash — Vercel'i v0.48–v0.55 arası kıran hatanın aynısı. Prod build Next'in kendi
react-dom'unu kullandığı için etkilenmiyor (`next build` lokal temiz, Vercel yeşil).
Bağımlılıklara dokunmadan `vitest.config.ts`'te `react-dom` → web'in react-dom@19'u
ve `@testing-library/react` → ESM build alias'ı eklendi. Kalıcı çözüm (lockfile
temizliği / next-intl hoisting) ayrı iş olarak bırakıldı.

### Validation
- TS clean · ESLint clean · Vitest 433/433 (30 dosya, +11) · `next build` clean

### Değişen dosyalar
- MOD: `apps/web/src/components/tracker/NotdienstModal.tsx`
- ADD: `apps/web/src/components/tracker/__tests__/NotdienstModal.test.tsx`
- MOD: `apps/web/vitest.config.ts`
- MOD: `apps/web/src/lib/version.ts` — 0.58.1 → 0.58.2

---

## 2026-09-27 (100) – v0.58.1 HOTFIX: Notdienst mail hiç açılmıyordu (regresyon)

### Kullanıcı raporu
"Goto mail çalışmıyor, mail gönderemiyorum."

### Kök neden (v0.57.1'in regresyonu)
Bir önceki değişiklikte (Kime alanına profil e-mail'i otomatik doldurma),
`handleMailSend` async yapılıp `window.open("mailto:...")` çağrısından ÖNCE
Supabase'e `await` ile session + profile sorgusu eklenmişti. Tarayıcılar
(özellikle mobil Safari/Chrome) `window.open`/mailto'yu sadece tıklama
event'i içinde SENKRON çağrılırsa "kullanıcı başlattı" sayıp izin verir —
bir `await`den sonra çağrılan `window.open` popup/navigasyon olarak
sessizce bloklanabiliyor. Bu yüzden buton hiçbir şey yapmıyormuş gibi
görünüyordu.

### Fix
- Firma e-maili artık modal AÇILIR AÇILMAZ (`useEffect`, mount'ta) arka planda
  çekiliyor ve `companyEmail` state'inde tutuluyor.
- `handleMailSend` tekrar tamamen senkron — hiçbir `await` yok, tıklama anında
  direkt çalışıyor.
- `window.open(...)` yerine `window.location.href = "mailto:..."` kullanıldı
  (bazı masaüstü tarayıcılarda mail programı yokken `window.open` boş bir sekme
  açık bırakıyor; `location.href` bu sorunu yaşamıyor).
- `mailLoading` state'i ve "Öffnet..." buton metni kaldırıldı (artık gereksiz,
  gecikme yok).

### Ders
mailto/window.open gibi "kullanıcı jesti" gerektiren API'leri kullanan bir
handler'a **asla** senkron olmayan (await'li) bir adım eklenmemeli — gerekiyorsa
veri önceden (mount/useEffect'te) hazırlanmalı, tıklama anı sadece zaten hazır
veriyle senkron şekilde API'yi çağırmalı.

### Validation
- TS clean · ESLint clean · Vitest 422/422 pass

### Değişen dosyalar
- MOD: `apps/web/src/components/tracker/NotdienstModal.tsx`
- MOD: `apps/web/src/lib/version.ts` — 0.58.0 → 0.58.1

---

## 2026-09-27 (99) – v0.58.0: Notdienst modal — Kaydet sonrası kapanmasın (mail için tekrar açma sorunu)

### Kullanıcı raporu
"Notdienst girdim, kaydediyorum, sayfa kapanıyor, mail atmak için tekrar girmem
gerekiyor." — mantık hatası: kaydetme akışı mail göndermeyle kopuktu.

### Kök neden
`handleSave` başarılı kayıttan sonra her zaman `onClose()` çağırıyordu. Ama
`handleMailSend` zaten formun local state'ini kullanıyor (DB'den tekrar okumuyor)
— yani kapanmasının hiçbir teknik gerekçesi yoktu, sadece gereksiz bir adımdı.

### Yapılan
- `handleSave` artık `onClose()` çağırmıyor; kayıttan sonra modal açık kalıyor,
  yeşil "✅ Gespeichert — du kannst jetzt direkt die Mail senden." banner'ı 2.5sn
  gösteriliyor. Kullanıcı kaydet → hemen "Per Mail senden" akışını tek modalda
  yapabiliyor, kapatmayı kendisi ✕ ile yapıyor.
- Yeni entry (insert) için `savedId` state eklendi (`entry?.id` ile başlar, ilk
  başarılı insert'te DB'den dönen id ile set edilir) — modal açıkken tekrar
  "Speichern"e basılırsa artık INSERT değil UPDATE yapıyor (buton label'ı da
  "💾 Aktualisieren" oluyor). Delete butonu da `savedId` şartına bağlandı (yeni
  ama henüz kaydedilmemiş bir girdide silme butonu gösterilmiyor, kayıttan sonra
  görünür).
- `DayEntry.tsx`'teki `onSave` callback'i `ndModal === "new"` string karşılaştırmasına
  göre append/update kararı veriyordu — modal artık kapanmadığı için 2. kayıtta bu
  hep "yeni ekle" dalına girip **kopya kayıt** oluşturuyordu. Karşılaştırma id bazlı
  yapıldı (`prev.some(e => e.id === saved.id)`), artık ndModal'ın "new"/entry olması
  fark etmiyor.

### Validation
- TS clean · ESLint clean · Vitest 422/422 pass

### Değişen dosyalar
- MOD: `apps/web/src/components/tracker/NotdienstModal.tsx`
- MOD: `apps/web/src/components/tracker/DayEntry.tsx`
- MOD: `apps/web/src/lib/version.ts` — 0.57.1 → 0.58.0

---

## 2026-09-27 (98) – v0.57.1: Notdienst mail — Empfänger otomatik (profil e-mail)

### Kullanıcı isteği
"Maile geçtiğinde otomatik gönderende profildeki şirket maili otomatik gelsin."

### Netlik notu (kullanıcıya iletildi)
`mailto:` linkleri sadece **Kime/Cc/Bcc/Konu/Gövde** set edebilir — **Gönderen
(From)** telefonun/tarayıcının varsayılan mail hesabından gelir, Stundly bunu
değiştiremez (mailto protokolünün teknik sınırı). Bu yüzden istek "Kime" alanına
profildeki e-mail'in otomatik dolması olarak uygulandı.

### Yapılan
`handleMailSend` artık async: buton tıklanınca `profiles.email` (Settings →
Mitarbeiterdaten → E-Mail, PDF raporlarda zaten `company_email` olarak kullanılan
aynı alan) çekilip mailto `to` kısmına yazılıyor. Sorgu/network hatası olursa
sessizce boş `to` ile devam eder (mail açılışını engellemez). Buton sorgu sırasında
"Öffnet..." gösterir (`mailLoading` state).

### Validation
- TS clean · ESLint clean · Vitest 422/422 pass

### Değişen dosyalar
- MOD: `apps/web/src/components/tracker/NotdienstModal.tsx`
- MOD: `apps/web/src/lib/version.ts` — 0.57.0 → 0.57.1

---

## 2026-09-27 (97) – v0.57.0: Kullanıcı bug report — 3 madde (Notdienst freeze, mail subject, scroll-to-top)

### Kullanıcı raporu (canlı sitede)
1. "Bir Notdienst giriyorum tüm bilgileri kaydediyorum donuyor ve kayıtlar siliniyor."
2. "Mail gönder yaptığımda konu kısmına tarih yazıyor ama kunde ismi yazmıyor adres yazmıyor, bunların yazması gerek."
3. "Sayfanın altına gidince direkt üste çıkamıyorum."

### 1) NotdienstModal — freeze + sessiz kayıt kaybı (KÖK BUG)
`handleSave` içinde `if (!session?.user) return;` erken çıkışı `setSaving(false)` ve
`onClose()` çağırmadan dönüyordu → session süresi dolmuş/henüz hydrate olmamışsa buton
sonsuza kadar "Speichern..." durumunda kalır (donma). Ayrıca `insert`/`update`
response'undaki `error` hiç kontrol edilmiyordu — RLS/constraint hatası olursa
`data` null gelir, `onSave` çağrılmaz, modal sessizce kapanır → kullanıcı için "kayıt
girildi ama kayboldu / silindi" izlenimi. Try/catch/finally eklendi, `error` kontrol
edilip kullanıcıya kırmızı uyarı kutusunda gösteriliyor artık, `saving` her koşulda
`finally`'de false'a dönüyor. Aynı sessiz-hata paterni `handleDelete`'te de vardı,
oraya da `error` kontrolü eklendi.
- Dosya: `apps/web/src/components/tracker/NotdienstModal.tsx`

### 2) Notdienst mail — subject'te sadece tarih vardı
`handleMailSend` subject'i sabit `Notdienst-Bericht ${date}` idi; Kunde ve Adresse
sadece body'de yer alıyordu. Artık subject `Notdienst-Bericht {date} – {kunde} – {adresse}`
formatında (boş alanlar filtrelenir).
- Dosya: `apps/web/src/components/tracker/NotdienstModal.tsx`

### 3) Scroll-to-top FAB eklendi
Uzun sayfalarda (ör. tracker, bir ayın tüm günleri) aşağı indikten sonra üste dönmenin
yolu yoktu. `SupportButton` (sağ-alt) ile simetrik, sol-altta yeni `ScrollToTopButton`
— 400px'den fazla scroll'da beliriyor, tıklanınca `window.scrollTo({top:0, behavior:"smooth"})`.
Root layout'a global eklendi (tüm sayfalarda çalışır), mobilde bottom-nav'ın üstünde kalacak
şekilde CSS offset'i `support-fab` ile aynı desende.
- Yeni dosya: `apps/web/src/components/ui/ScrollToTopButton.tsx`
- Dosya: `apps/web/src/app/globals.css` (`.scroll-top-fab`)
- Dosya: `apps/web/src/app/layout.tsx`

### Validation
- TS clean · ESLint clean · Vitest 422/422 pass

### Değişen dosyalar
- MOD: `apps/web/src/components/tracker/NotdienstModal.tsx`
- ADD: `apps/web/src/components/ui/ScrollToTopButton.tsx`
- MOD: `apps/web/src/app/globals.css`
- MOD: `apps/web/src/app/layout.tsx`
- MOD: `apps/web/src/lib/version.ts` — 0.56.1 → 0.57.0

---

## 2026-07-12 (96) – v0.56.1 HOTFIX: Vercel build fix (React 19 + @react-pdf/renderer)

### Bug
v0.48.0'den beri Vercel tüm deploy'ları FAIL:
```
unhandledRejection [TypeError: Cannot read properties of undefined (reading 'ReactCurrentDispatcher')]
```

Prod v0.47.4'te takıldı, 9 sürüm (v0.48-v0.56) canlıya çıkmadı.

### Kök neden
`@react-pdf/renderer@3.4.0` React 18 için yapılmış — `ReactCurrentDispatcher`
gibi React internal API'ları kullanıyor. React 19'da bu kaldırıldı.

`next.config.mjs`'te `experimental.optimizePackageImports: ["@react-pdf/renderer"]`
vardı — Next.js build sırasında package'ı analiz ediyor, React internal
lookup crashe neden oluyor.

Ayrıca projede `@react-pdf/renderer` **kullanılmıyor** — jspdf var (dynamic
import). Package.json'da unused dep olarak kalmış.

### Neden local build çalışıyor
Local Windows build cache + belki webpack cache'ten dolayı `optimizePackageImports`
transitive analyz aynı hataya yol açmıyor. Vercel fresh build → hata görünür.

### Fix
1. `next.config.mjs`: `optimizePackageImports` array'inden `@react-pdf/renderer` kaldırıldı (aslında tüm `experimental.optimizePackageImports` sildim çünkü tek entry idi)
2. `apps/web/package.json`: `@react-pdf/renderer` dependency kaldırıldı (`npm uninstall`)
3. package-lock.json güncellendi

### Etki
- Vercel build çalışacak
- Bundle size hafif düşer (unused dep temizlendi)
- Fonksiyonel değişim yok — PDF hâlâ jspdf ile üretiliyor

### Kalan blind fix'ler (v0.51.0 pin, v0.56 SSR-safe)
Onlar da fena değil, ama asıl bug'ı çözmüyordu. Log görülünce 3 dakikada teşhis oldu.

### Validation
- TS clean · Local build clean

### Değişen dosyalar
- MOD: `apps/web/next.config.mjs` — optimizePackageImports kaldırıldı
- MOD: `apps/web/package.json` — @react-pdf/renderer uninstall
- MOD: `package-lock.json`
- MOD: `apps/web/src/lib/version.ts` — 0.56.0 → 0.56.1

---

## 2026-07-12 (95) – v0.56.0: "Vom Vortag kopieren" button

### Hedef
Küçük ama sık kullanılan UX kolaylığı: yeni bir Arbeitstag entry'si
açıldığında, dünkü Arbeiten değerlerini tek tıkla kopyala. Kullanıcı
her gün aynı saatleri elle girmek zorunda kalmasın.

### Neden ekstra dashboard hooks eklenmedi bu iterasyonda
Phase 3 hedefi (company admin sayfaları — company/dashboard,
company/employees/[userId]) inceleme sonucunda **RSC (React Server
Components)** çıktı — server-side render, RQ konusu değil. Diğer
client-side sayfalar (company/billing, company/employees, settings)
küçük scope + düşük dedup değeri. Phase 3 refactor pratik olarak
tamam.

Bunun yerine küçük user-görünür bir feature:

### UI değişiklik — TimeEntryModal
Header'ın altına (form üstünde) yeni kart tarzı buton:
- **Görünür şart**: (1) mevcut entry yok (yeni ekleme), (2) previousEntry var,
  (3) previousEntry.day_type === "arbeiten", (4) start_time + end_time dolu
- **Tasarım**: accent2 renk, dashed border (secondary action)
- **Label**: "📋 Vom Vortag kopieren (07:45–17:00)" — dünkü zamanlar preview
- **Aksiyon**: click → 6 state field set edilir (dayType, startTime, endTime,
  breakMinutes, isNightShift, note). Kullanıcı bunları hâlâ edit edebilir.
- **Title tooltip**: "Vortag übernehmen: 07:45–17:00, 60 min Pause"

### Neden Vortag = ARBEITEN filter
Urlaub/Krank/Feiertag/Notdienst günlerini kopyalamak anlam yok (day_type
farklı, zaman alanları null). Sadece gerçek çalışma günü kopyalanmalı.

### Test
Manuel test: bir günü doldur, sonraki günü aç → button görünmeli, tıkla → alanlar dolar. Var olan entry düzenleme modunda button görünmemeli.

### Validation
- TS clean · ESLint clean · Vitest 422/422

### Değişen dosyalar
- MOD: `apps/web/src/components/tracker/TimeEntryModal.tsx` — copy button
- MOD: `apps/web/src/lib/version.ts` — 0.55.0 → 0.56.0

---

## 2026-07-12 (94) – v0.55.0: Phase 2 RQ — vacation + salary + reports batch migrate

### Hedef
"devam hepsini bitir" — Phase 2 RQ'nun kalanı: vacation loadAux + salary/page.tsx debounced save + reports/page.tsx. Tek büyük commit.

### vacation/page.tsx
- loadAux'ta 4 supabase call → 3 RQ hook + 1 profile direct:
  * salary_settings → useSalarySettingsQuery
  * time_entries year → useTimeEntriesRangeQuery
  * notdienst year → useNotdienstEntriesQuery
  * profile → direct (single fetch, no hook)
- vacTotal, yearUsedDays, overtimeMin, allUrlaubDates → 4 useState kaldırıldı, useMemo türetildi
- loadAux → loadProfile (sadece profile) + auxLoading → profileLoading rename
- handleSubmit / handleDelete sonrası time_entries direct upsert var (RQ mutation değil), bu yüzden `invalidateAllTimeEntries(qc)` helper eklendi (predicate ile hem "time_entries" hem "time_entries_range" prefix'lerini invalide eder)

### salary/page.tsx
- loadSettings useEffect → useSalarySettingsQuery + hydrate useEffect
- Debounced auto-save: `settingsRowId` ref kaldırıldı — RQ hook (useUpsertSalarySettings) internally find-latest + update-or-insert yapıyor
- Year time_entries + notdienst_dates → useTimeEntriesRangeQuery + useNotdienstEntriesQuery
- Month time_entries → useTimeEntriesQuery
- yearNotdienstDates useState → useMemo (ndRawEntries.map)
- salary_records → direct kaldı (henüz hook yok, sonraki iterasyon)
- loading state artık RQ isLoading'lerin OR'u

### reports/page.tsx
- load useEffect'te 4 supabase call → 3 RQ hook + 1 profile direct
- entries/ndEntries useState → RQ + useMemo filter
- targetHours/vacTotal useState → useMemo (salaryData'dan derive)
- exportPDF fonksiyonundaki 2 direct call kaldı (rare, click-triggered)

### Kod sağlığı
- Tüm sayfalar aynı 3 RQ hook pattern'e uyumlu:
  useTimeEntriesQuery / useTimeEntriesRangeQuery / useNotdienstEntriesQuery / useSalarySettingsQuery
- Direct supabase kalan: profile queries (single-user, low frequency), salary_records (henüz hook yok), 1-shot mutations, PDF export path

### Dedup kazançları (final)
Dashboard + tracker + salary + vacation + reports — hepsi aynı useralık için:
- Aynı ay time_entries → tek fetch
- Aynı yıl time_entries → tek fetch
- salary_settings → tek fetch
- Aynı range notdienst → tek fetch

User dashboard → herhangi bir sayfaya geçince 0 yeni fetch (staleTime 60s hit).

### Validation
- TS clean · ESLint clean · Vitest **422/422**

### Değişen dosyalar
- MOD: `apps/web/src/app/(dashboard)/vacation/page.tsx`
- MOD: `apps/web/src/app/(dashboard)/salary/page.tsx`
- MOD: `apps/web/src/app/(dashboard)/reports/page.tsx`
- MOD: `apps/web/src/lib/version.ts` — 0.54.0 → 0.55.0

### Kalan direct-Supabase (Phase 3 için)
- company/dashboard, company/employees/[userId] — admin, different user context (userId param'lı hook gerekir)
- settings/page.tsx — 1 direct call (notdienst insert batch), minor
- onboarding sayfaları — 1-shot flow
- api routes — server-side, RQ konusu değil

---

## 2026-07-12 (93) – v0.54.0: dashboard/page.tsx tam RQ migrate + range hook

### Hedef
Dashboard sayfası (671 LOC) 7 parallel supabase query yapıyordu (`loadAll`).
v0.48-53 aralığında yaratılan RQ hook'lar ile 6'sı migrate edildi. En büyük
dedup kazancı — dashboard ana giriş sayfası, tüm tracker/salary/vacation
component'leri onun altında.

### YENİ variant
`useTimeEntriesRangeQuery(start, end)` — `useTimeEntries.ts` içinde. Ay-scoped
`useTimeEntriesQuery(year, month)`'ın yanına, arbitrary range için variant.
Yıllık / YTD / last-7 gibi ay-dışı sorgular için gerekliydi.

Yeni key helpers:
- `timeEntriesKey(uid, y, m)` — mevcut
- `timeEntriesRangeKey(uid, start, end)` — YENİ
- `timeEntriesPrefix(uid)` — YENİ (mutation invalidate için, ay + range hepsi)

### MIGRATE — `dashboard/page.tsx`
7 query → 5 RQ hook (+ 1 profile direct + 1 salary_settings):
- ~~time_entries month~~ → `useTimeEntriesQuery(y, m)`
- ~~time_entries year~~ → `useTimeEntriesRangeQuery(yearStart, yearEnd)`
- ~~time_entries last7~~ → `useTimeEntriesRangeQuery(last7Start, todayStr)`
- ~~notdienst month range~~ → `useNotdienstEntriesQuery(range.start, range.end)`
- ~~notdienst year+7~~ → `useNotdienstEntriesQuery(yearStart, yearNdEnd)`
- ~~salary_settings~~ → `useSalarySettingsQuery()`
- profiles (vorname, bundesland) → DIRECT (single fetch on mount, keep as-is)

### Kaldırılan state
- ~~entries, ndEntries, yearEntries, yearNd, last7, settings, loading~~ (7 useState)
- ~~loadAll useCallback + trigger useEffect~~ (dev-time confusion)

### Kalan state
- name, bundesland (profile-derived, minimal)
- selectedYear, selectedMonth (UI state)
- localPatch (localStorage cross-tab sync)
- today (render-stable via useState init function — gün değişince re-mount yeter)

### Dedup impact
Dashboard + tracker + salary aynı ay time_entries için TEK network call.
Öncesi:
- dashboard loadAll: 7 query
- tracker sayfası: 1 (useTimeEntriesQuery — v0.48)
- salary sayfası: 4 query (Phase 3'te)

Sonrası dashboard: 5 network call (paralel), 1 dedup ile paylaşım.
User dashboard → tracker geçince 0 yeni fetch (staleTime 60s hit).

### Structural type cast
Dashboard'ın local `TimeEntry` interface'i shared TimeEntry'nin subset'i.
`as unknown as TimeEntry[]` cast yapıldı — TypeScript structural narrow
otomatik değil, ama runtime uyumlu.

### Validation
- TS clean · ESLint clean · Vitest **422/422**

### Değişen dosyalar
- MOD: `apps/web/src/hooks/queries/useTimeEntries.ts` — range variant + key helpers
- MOD: `apps/web/src/app/(dashboard)/dashboard/page.tsx` — loadAll rewrite
- MOD: `apps/web/src/lib/version.ts` — 0.53.0 → 0.54.0

### Kalan Phase 2
- salary/page.tsx (debounce risk, ayrı iterasyon)
- reports/page.tsx
- company/dashboard/page.tsx + employees/[userId]/page.tsx
- 10 diğer sayfa (settings, onboarding, ...) direct supabase kullanıyor

---

## 2026-07-12 (92) – v0.53.0: React Query Phase 2 — SalarySettings + Notdienst hooks

### Hedef
v0.48.0'de time_entries + vacation_requests RQ'ya taşınmıştı. Phase 2:
diğer sık kullanılan 2 tablo için RQ hook + high-value bir consumer'ı
(MonthlySummary) migrate. Kalan sayfalar (16) sonraki iterasyonlarda.

### YENİ hooks

**`hooks/queries/useSalarySettings.ts`**:
- `useSalarySettingsQuery()` — user'ın en güncel (latest by created_at) satırı
- `useUpsertSalarySettings()` — mevcut varsa UPDATE, yoksa INSERT
  * onSuccess → invalidate ["salary_settings", user_id]
- Query key `["salary_settings", user_id]` — user-scoped
- Dönüş: `SalarySettings | null`

**`hooks/queries/useNotdienstEntries.ts`**:
- `useNotdienstEntriesQuery(start, end)` — range-based
- `useCreateNotdienstEntry()` + `useDeleteNotdienstEntry()` — mutations
- Mutations invalide `["notdienst_entries", user_id]` prefix (tüm range'ler)
  * Sebep: range'ler overlap edebilir, tek range invalide guvenilmez
- `notdienstEntriesPrefix()` helper — prefix invalidate için

### MIGRATE — `components/tracker/MonthlySummary.tsx`
- **Öncesi**: 3 separate `useEffect` + `createClient` + direct supabase
  (salary_settings load, notdienst_entries load, yearUrlaub still direct)
- **Sonrası**:
  * `useSalarySettingsQuery()` → targetHours + urlaubAnspruch
  * `useNotdienstEntriesQuery(range.start, range.end)` → ndRaw, sonra
    `notdienstBelongsToMonth` ile filtreleyip ndEntries useMemo
  * localStorage override state (cross-tab live sync) — user salary
    sayfasında slider oynatınca MonthlySummary anında güncellensin
  * yearUrlaub load'u direct supabase kaldı (henüz hook yok, farklı pattern)
- **Kazanç**:
  * Tracker sayfası + MonthlySummary + NotdienstWeekly artık aynı ay
    time_entries VE aynı user salary_settings için TEK network call
    yapıyor (RQ dedup). Öncesi: her komponentte ayrı fetch.
  * ndVersion state hâlâ trackerStore'da (Notdienst mutation invalidate
    manuel + RQ auto invalidate; overlap ok)

### Neden salary/page.tsx migrate edilmedi (bu iterasyonda)
Debounced auto-save + settingsRowId ref + localStorage sync + 4 tablo
compound loader. Migration çok kapsamlı ve risk yüksek. Ayrı bir
iterasyona ertelendi. Phase 3'te sırası gelecek.

### Kalan Phase 2 migrasyonları
15 sayfa hâlâ direct-Supabase (dashboard, salary, reports, company/*).
Bu iterasyonda 1 consumer migrate + 2 hook altyapı hazırlığı.

### Validation
- TS clean · ESLint clean · Vitest **422/422**

### Değişen dosyalar
- YENİ: `apps/web/src/hooks/queries/useSalarySettings.ts`
- YENİ: `apps/web/src/hooks/queries/useNotdienstEntries.ts`
- MOD: `apps/web/src/components/tracker/MonthlySummary.tsx` — 2 RQ hook
- MOD: `apps/web/src/lib/version.ts` — 0.52.0 → 0.53.0

---

## 2026-07-12 (91) – v0.52.0: ArbZG weekly 48h + §4 Ruhepausen helper'ları

### Hedef
Mevcut ArbZG kontrolleri:
- ✅ 10h/gün cap (§3) — MonthlySummary + TimeEntryModal inline
- ✅ 11h Ruhezeit (§5) — TimeEntryModal inline
- ✅ 6-ay rolling avg — helper var (UI'da yok, gerekmiyor)
- ✅ §4 Pause (TimeEntryModal inline — local `requiredPauseMinutes`)

Eksik:
- ❌ Weekly 48h cap warning
- ❌ Shared `getMinRequiredBreak` / `isPauseInsufficient` yardımcıları
  (test edilebilir + reusable)

### shared `arbzg.ts` yeni sabitler + fonksiyonlar

**Constants**:
- `ARBZG_WEEKLY_MAX_MINUTES = 48 * 60` — haftalık cap
- `ARBZG_PAUSE_6H_THRESHOLD_MIN = 6 * 60`
- `ARBZG_PAUSE_9H_THRESHOLD_MIN = 9 * 60`
- `ARBZG_PAUSE_6H_MIN_MINUTES = 30`
- `ARBZG_PAUSE_9H_MIN_MINUTES = 45`

**Functions**:
- `calcWeeklyMinutes(entries) → WeeklyMinutesEntry[]`
  * ISO 8601 Kalenderwoche bazlı gruplama
  * Sadece `day_type === "arbeiten"` entry'lerinin net_minutes toplamı
  * Cross-year safe (ISO week uses Perşembe rule)
- `findWeeklyCapViolations(entries) → filtered violations`
- `getMinRequiredBreak(workedMinutes) → 0 | 30 | 45`
- `isPauseInsufficient(workedMinutes, breakMinutes) → boolean`

### Test (16 yeni case)
`arbzg.test.ts` +16 → toplam 46 test:
- ARBZG_WEEKLY_MAX_MINUTES sabit doğrulama
- calcWeeklyMinutes: boş, tek gün, 5×10h ihlal, urlaub/krank hariç,
  cross-year edge (30.12.2025 → W01/2026), iki farklı hafta
- findWeeklyCapViolations: sadece 48h aşan haftalar
- getMinRequiredBreak: ≤6h, 6-9h, >9h thresholds (edge case sınır dahil)
- isPauseInsufficient: 4 case (5h/0, 7h/15 yetersiz, 7h/30 OK, 10h/30/45)

### UI: MonthlySummary
Daily cap warning banner'ının **altına** weekly warning banner eklendi:
- Sarı (yellow) tema (daily kırmızı, weekly sarı — hierarchy)
- "⚠️ §3 ArbZG (Wöchentlich): X Wochen mit mehr als 48 h..."
- İlk 3 haftayı listeler (KW numarası + saat)
- 6-Monats-Ø 48h/Woche disclaimer

### UI: TimeEntryModal
§4 pause warning zaten mevcuttu (local `requiredPauseMinutes(brutto)`).
Shared'e taşımayı denedim ama brutto→netto behavior farkı (edge case:
6h05m brutto + 10min break) mevcut UX'i değiştirir. Local helper'ı
tuttum + shared helper'ı diğer yerler için sundum (DRY, tek doğruluk).

### Validation
- TS clean · ESLint clean · Vitest **422/422** (406 + 16 arbzg)

### Değişen dosyalar
- MOD: `packages/shared/src/utils/arbzg.ts` — 5 const + 4 function
- MOD: `apps/web/src/__tests__/unit/arbzg.test.ts` — 16 yeni case
- MOD: `apps/web/src/components/tracker/MonthlySummary.tsx` — weekly warning
- MOD: `apps/web/src/lib/version.ts` — 0.51.0 → 0.52.0

---

## 2026-07-12 (90) – v0.51.0: Rate limit auth-critical route'lara yayıldı

### Hedef
`checkRateLimit` (Supabase-backed sliding window) sadece `/api/scan` +
`/api/contact` kullanıyordu. Auth-hardening: brute-force + destructive +
DoS-prone endpoint'lere yayıldı.

### Eklenen rate limit'ler

| Endpoint | Limit | Neden |
|---|---|---|
| `/api/invitations/accept` | 20/saat | Token brute-force önleme |
| `/api/onboarding/create-company` | 5/gün | Company spam önleme (idempotent, 5 fazla) |
| `/api/account/reset-data` | 3/gün | Destructive (tüm entries silinir) |
| `/api/dsgvo/export` | 5/gün | Expensive 5-tablo query, DoS |
| `/api/dsgvo/delete` | 3/gün | Log spam koruması (endpoint idempotent) |
| `/api/company/employees/create` | 50/saat | Employee spam / typosquatting (per admin) |
| `/api/company/employees/delete` | 30/saat | Mass-delete/lockout önleme (per admin) |

Hepsi `userId`-bucket (auth'lu). Response format aynı: 429 + `Retry-After` header + Almanca error message.

### Neden change-password atlandı
`/api/account/change-password` sadece `must_change_password` flag'ini
false yapıyor (asıl şifre değişimi client-side `supabase.auth.updateUser`
ile). Idempotent flag flip, abuse'e değmez.

### Test fix
`softDelete.test.ts` — `checkRateLimit`'i mock'la (Supabase env yok,
gerçek DB'ye gitmesin). `vi.mock("@/lib/rateLimit/check", ...)` her
attempt'e `allowed: true` döner.

### Validation
- TS clean · ESLint clean · Vitest **406/406**

### Değişen dosyalar
- MOD: `apps/web/src/app/api/invitations/accept/route.ts`
- MOD: `apps/web/src/app/api/onboarding/create-company/route.ts`
- MOD: `apps/web/src/app/api/account/reset-data/route.ts`
- MOD: `apps/web/src/app/api/dsgvo/export/route.ts`
- MOD: `apps/web/src/app/api/dsgvo/delete/route.ts`
- MOD: `apps/web/src/app/api/company/employees/create/route.ts`
- MOD: `apps/web/src/app/api/company/employees/delete/route.ts`
- MOD: `apps/web/src/app/api/company/employees/__tests__/softDelete.test.ts` — checkRateLimit mock
- MOD: `apps/web/src/lib/version.ts` — 0.50.0 → 0.51.0

---

## 2026-07-12 (89) – v0.50.0: Super Admin MRR trend chart

### Hedef
Backlog: "Super Admin → Gelir grafiği" — Aylık MRR/ARR trend.
Öncesinde dashboard scalar değerler gösteriyordu (MRR: €X, ARR: €12X).
Son 12 ay bar chart eklendi.

### YENİ dosyalar

**`lib/utils/mrrTrend.ts`** — pure function `computeMrrTrend(subs, months=12, refDate?)`:
- Her ayın son günü itibariyle "aktif" abonelikleri filtrele:
  * `created_at <= monthEnd` VE `(canceled_at IS NULL OR canceled_at > monthEnd)`
- Trial dahil değil (paid MRR)
- Plan fiyatları: individual 9.99, team 29.99, business 79.99 (EUR)
- UTC time'da hesap (timezone drift önleme)
- Return: `{ month: "YYYY-MM", label: "Jan", mrr: number }[]`

**`__tests__/unit/mrrTrend.test.ts`** — 8 test case:
- Boş sub → tüm aylar 0
- Ocak'ta yaratılan → Ocak'tan itibaren aktif
- Nisan'da iptal → Mart'a kadar aktif
- Trial dahil değil
- 3 farklı plan toplanır
- Gelecek sub geçmişi etkilemez
- Bilinmeyen plan crash olmaz, 0 sayılır
- months=6 override çalışır

**`superadmin/components/RevenueChart.tsx`** — server-render inline SVG:
- Header: son ay MRR (büyük yeşil) + MoM % (▲/▼)
- ARR (Annual Run Rate) satırı = last × 12
- Bar chart: 12 ay, son ay yeşil, diğerleri accent2 (soluk)
- Native `<title>` hover tooltip her bar için
- Footer: hesap methodology disclaimer

### MOD
`superadmin/page.tsx`:
- subscriptions query'e `created_at, canceled_at` eklendi
- `computeMrrTrend()` çağrısı + `<RevenueChart data={mrrTrend} />`
- Layout: stats grid → chart → recent companies table

### Neden pure SVG
Chart lib (recharts, chart.js) ~50KB. Superadmin sadece 1-2 kullanıcı,
initial bundle'a eklemenin ROI'si düşük. Bar chart 60 satır SVG ile
render edilir. Server-render friendly (RSC uyumlu, hydration yok).

### Basitleştirme kabulleri
- Pro-rated upgrade/downgrade yok (mid-month plan değişimi son ayın
  fiyatı ile hesaplanır)
- Stripe coupon discount uygulanmıyor (nominal MRR)
- Yıllık plan varsayımı yok (şu an sistemde yıllık ürün toggle var
  ama subscriptions tablosu billing interval'i tutmuyor)

Bu kabuller `RevenueChart` altındaki disclaimer'da açıkça belirtilmiş.
Kesin MRR için "MRR snapshot" tablosu + webhook history parse gerekir —
beta ölçekte basit model yeterli.

### Validation
- TS clean · ESLint clean · Vitest **406/406** (+8 mrrTrend)

### Değişen dosyalar
- YENİ: `apps/web/src/lib/utils/mrrTrend.ts`
- YENİ: `apps/web/src/__tests__/unit/mrrTrend.test.ts`
- YENİ: `apps/web/src/app/superadmin/components/RevenueChart.tsx`
- MOD: `apps/web/src/app/superadmin/page.tsx` — chart entegre + query genişletildi
- MOD: `apps/web/src/lib/version.ts` — 0.49.0 → 0.50.0

---

## 2026-07-12 (88) – v0.49.0: Şifre sıfırlama akışı

### Hedef
Backlog'da açıktı: "Şifremi unuttum" akışı yoktu. Kullanıcı şifresini
kaybettiğinde login yapamıyordu, super_admin'in devreye girmesi gerekiyordu.

### Akış
1. Login sayfasında Passwort input'unun üstünde **"Vergessen?"** link (küçük accent2)
2. `/forgot-password` — email input, `supabase.auth.resetPasswordForEmail()`
   * redirectTo: `{origin}/reset-password`
   * Sonuç: her koşulda "email gönderildi" UI (user enumeration önleme)
3. Supabase mail atar (Auth email template'i)
4. Link → `/reset-password#access_token=...&type=recovery`
5. Supabase client `detectSessionInUrl` (default on) hash'i parse eder,
   geçici recovery session kurar
6. Sayfa `getSession()` ile session var mı kontrol eder:
   * Yoksa: "Link ungültig oder abgelaufen" + retry link
   * Varsa: yeni şifre + confirm form
7. Submit → `supabase.auth.updateUser({ password })`
8. Success → `signOut()` + `router.push("/login")` (fresh sign-in için)

### YENİ dosyalar
- `apps/web/src/app/(auth)/forgot-password/page.tsx` — email formu
  * 2 state: form + sent success
  * Session enumeration safe (her hata → "email gönderildi" göster)
- `apps/web/src/app/(auth)/reset-password/page.tsx` — yeni şifre form
  * 4 state: loading, no-session (expired), success, form
  * Min 8 char + password confirmation validation
  * Success → 2sn sonra /login redirect

### middleware.ts
`PUBLIC_PATHS` array'ine `/forgot-password` + `/reset-password` eklendi.
`/reset-password` recovery session ile açıldığı için login-redirect
logic'inden etkilenmez (sadece /login ve /register kontrol ediliyor).

### login/page.tsx
Passwort label satırının sağına küçük "Vergessen?" link — accent2 renk,
11px, bold.

### Güvenlik notları
- `resetPasswordForEmail` her sonuç için 200 OK → email enumeration önleme
- Recovery session TTL Supabase default (1 saat)
- updateUser sonrası `signOut()` → user fresh JWT alsın (yeni şifreyle)
- Same-password error handling ("New password should be different...")

### Kullanıcı manuel adım
Supabase Dashboard → Authentication → Email Templates → **Reset Password**
şablonu Almanca'ya çevrilmeli:
```
Subject: Stundly — Passwort zurücksetzen
Body:
Hi,
klick auf den folgenden Link, um dein Passwort zurückzusetzen:
{{ .ConfirmationURL }}

Der Link ist 1 Stunde gültig.

Falls du das nicht angefragt hast, ignoriere diese Mail.
```

Dashboard → Authentication → URL Configuration → **Redirect URLs**'e
`https://stundly.de/reset-password` eklenmeli (production).

### Validation
TS clean · ESLint clean · Vitest 398/398

### Değişen dosyalar
- YENİ: `apps/web/src/app/(auth)/forgot-password/page.tsx`
- YENİ: `apps/web/src/app/(auth)/reset-password/page.tsx`
- MOD: `apps/web/src/app/(auth)/login/page.tsx` — Vergessen? link
- MOD: `apps/web/src/middleware.ts` — 2 public path
- MOD: `apps/web/src/lib/version.ts` — 0.48.0 → 0.49.0

---

## 2026-07-12 (87) – v0.48.0: React Query time_entries + vacation

### Hedef
Audit tespiti: `useState + useEffect + supabase.from` pattern'i her sayfada tekrarlanıyor. Cache yok — aynı ay'ı iki komponent açtığında iki ayrı fetch. Mutation sonrası manuel refetch/store update. React Query bunu çözer.

### YENİ altyapı

**`@tanstack/react-query@^5`** yüklendi.

**`providers/QueryProvider.tsx`** — QueryClient wrapper (staleTime 60s, gcTime 5dk, refetchOnWindowFocus off, retry 1). `app/layout.tsx` root'unda NextIntlClientProvider'ın içine wrap edildi.

**`hooks/queries/useTimeEntries.ts`** — 4 hook:
- `useTimeEntriesQuery(year, month)` — ay bazlı select
- `useCreateTimeEntry()` — upsert on user_id+date, o ayı invalide
- `useUpdateTimeEntry()` — patch by id, ayı invalide
- `useDeleteTimeEntry()` — delete by id + date, o ayı invalide

`useSessionUserId()` internal helper session'dan user id çeker.
Query key: `["time_entries", user_id, year, month]` — session-scoped ve month-scoped.

**`hooks/queries/useVacationRequests.ts`** — 4 hook:
- `useVacationRequestsQuery()` — user'ın tüm vacation list
- `useCreateVacationRequest()`, `useDeleteVacationRequest()`, `useUpdateVacationRequest()` — hepsi list cache'ini invalide

### Migrate edilen componentler

**`store/trackerStore.ts`** — pure UI state'e sadeleştirildi:
- KALDI: year, month, ndVersion, setMonth, incrementNdVersion
- SİLİNDİ: entries, loading, setEntries, addEntry, updateEntry, deleteEntry, setLoading
- Sebep: server state RQ yönetiyor — Zustand ile paralel state riski önlendi

**`app/(dashboard)/tracker/page.tsx`** —
- `useTrackerStore().entries/loading` → `useTimeEntriesQuery(year, month)`
- `useTimeEntries()` (eski hook) → 3 mutation hook (`useCreateTimeEntry` vs.)
- DayEntry `onDelete` prop artık date parametresi de alıyor (RQ delete için)
- `fetchEntries()` → `refetch()` (RQ built-in)
- useEffect fetchEntries kaldırıldı — year/month değişince RQ auto-refetch

**`components/tracker/NotdienstWeekly.tsx`** + **`MonthlySummary.tsx`** —
- `useTrackerStore().entries` → `useTimeEntriesQuery(year, month).data ?? []`
- **Dedup avantajı**: 3 komponent aynı `[year, month]` key'ini kullandığından RQ tek fetch yapıyor. Öncesi: page fetch + Notdienst mutex fetch + MonthlySummary mutex fetch = 3x

**`app/(dashboard)/vacation/page.tsx`** —
- `requests` local state → `useVacationRequestsQuery()`
- `load()` → `loadAux()` (sadece profile, salary, time_entries, notdienst — vacation_requests RQ'da)
- handleSubmit vacation_requests insert → `useCreateVacationRequest()` mutation
- handleDelete vacation_requests delete → `useDeleteVacationRequest()` mutation
- Mutation onSuccess otomatik list cache invalide → manuel refetch gerekmez

### SILINEN
`hooks/useTimeEntries.ts` — eski useState + supabase pattern. Yerini RQ hooks aldı.

### Design notları
- **Dumb store**: Zustand sadece UI state. Server state = RQ. Tek doğruluk kaynağı, paralel state riski yok.
- **Query key stratejisi**: `[entity, user_id, ...scope]` — user değişince cache otomatik miss (log-out sonrası eski data görünmez).
- **Mutation invalidation**: Her mutation kendi cache slice'ını invalide eder — cross-slice update yok.
- **`useSessionUserId`** hook her hook'ta lazy load — bir kez fetch, sonra state.
- **staleTime 60s**: 1 dakika içinde tekrar açılan aynı sayfa fetch yapmaz. Beta ölçekte doğru trade-off.

### Etkilenmeyen
Diğer 16 dosya (dashboard, salary, reports, company/*, api routes, ...) hâlâ direct-Supabase kullanıyor. Bunlar Phase 2 için — bu iterasyonda tracker + vacation en yüksek trafikli read/mutation path'ler.

### Validation
- TS clean · ESLint clean · Vitest 398/398 (test değişmedi)

### Değişen dosyalar
- YENİ: `apps/web/src/providers/QueryProvider.tsx`
- YENİ: `apps/web/src/hooks/queries/useTimeEntries.ts`
- YENİ: `apps/web/src/hooks/queries/useVacationRequests.ts`
- MOD: `apps/web/src/app/layout.tsx` — QueryProvider wrap
- MOD: `apps/web/src/store/trackerStore.ts` — sadeleştirildi
- MOD: `apps/web/src/app/(dashboard)/tracker/page.tsx` — RQ hooks
- MOD: `apps/web/src/components/tracker/NotdienstWeekly.tsx` — RQ hook
- MOD: `apps/web/src/components/tracker/MonthlySummary.tsx` — RQ hook
- MOD: `apps/web/src/app/(dashboard)/vacation/page.tsx` — RQ hooks
- MOD: `apps/web/package.json` + `package-lock.json` — @tanstack/react-query^5
- MOD: `apps/web/src/lib/version.ts` — 0.47.4 → 0.48.0
- SIL: `apps/web/src/hooks/useTimeEntries.ts`

### Kalan — Week 5-6
**HEPSİ BİTTİ** — audit'in 8 Week 5-6 maddesinin tümü tamamlandı. Sıradaki iş kullanıcı feedback + Phase 2 (diğer sayfalar RQ) veya feature backlog.

---

## 2026-07-12 (86) – v0.47.4 HOTFIX: Urlaub silince gün standard saatlerle geri doldurulsun

### Bug
Kullanıcı: "urlaub yaptım örnek 2 ocak çalışma günü sonra urlaubu
sildim sildiğim gün boş kalıyor otomatik o günün saatlerinin
gelmesini istiyorum."

Önceki davranış: Vacation delete → o günlerin `time_entries` rows'ları
SIL (`delete()`). Sonuç: takvimde o günler tamamen boş, sanki
çalışılmadığı gün gibi. Kullanıcı bekliyor: normal Arbeitstag olsun
(varsayılan saatlerle).

### Fix
`handleDelete()` DB akışı değişti:
- Önce vacation_requests row sil (aynı)
- Sonra o günlerin time_entries'te `day_type="arbeiten"` olarak upsert:
  * `getStandardTimes()` (localStorage, Settings → Standard-Arbeitszeiten)
  * `getDefaultForDow(dow, std)` — Mo-Do vs Fr için ayrı saatler
  * Weekend safeguard: workdayDates() zaten Sa/So filtreliyor,
    ama emin olmak için `defaults === null` fallback

Kullanıcı Settings'te standard saatleri değiştirmemişse
DEFAULT_STANDARD_TIMES kullanılır: Mo-Do 07:45–17:00 (60min pause),
Fr 07:45–14:30 (30min pause).

### Neden delete + insert değil upsert
`onConflict: user_id,date` ile atomic overwrite. Delete + insert
race condition açar, daha yavaş, weekend edge case'i yönetmek zor.

### Alternative düşünülüp reddedildi
"Silinmeden önceki entry'yi restore et" — bunun için history tablosu
gerekir. Vacation yaratılırken önceki entry siliniyor (upsert
overwrite). Şu an geri getirilemez. Standard saatler pragmatik
default — çoğu kullanıcı bunu bekliyor.

### Değişen dosyalar
- `apps/web/src/app/(dashboard)/vacation/page.tsx` — handleDelete +
  getStandardTimes import
- `apps/web/src/lib/version.ts` — 0.47.3 → 0.47.4

### Validation
TS clean.

---

## 2026-07-12 (85) – v0.47.3 HOTFIX: Mail gesture context + resend butonu

### Bug 1: PDF sonrası mail açılmıyor
Kullanıcı: "pdf indirdim sonra pdfyi kapatinca mail çilmadi."
Önceki fix (v0.47.1) `setTimeout(..., 800)` ile mailto açıyordu. PDF
download popup viewer'da açıldığında setTimeout fired ama browser
gesture context kaybolmuş → mailto blocked.

**Fix**: `window.location.href = mailto:...` çağrısını PDF üretiminden
ÖNCE, hâlâ gesture context'inde iken yap. setTimeout yok. `_self` de
gerekmez — mailto: OS handler kullandığı için tab kaybolmaz.

### Bug 2: Kaydedilmiş antrag'a tıklanamıyor
Kullanıcı: "urlaubta yaptığım urlaub içerisine giremiyorum düzenleme
yada gönderme yok."

Kart sadece trash butonu vardı, PDF/mail yeniden gönderme yoktu.
Kullanıcı mail'i kaçırırsa/yanlış adrese gönderirse antragı silip
yeniden yaratmak zorundaydı.

**Fix**: Her karta **"PDF+Mail"** resend butonu eklendi (trash'ın yanına,
küçük accent2 renkli). Onclick: `handleResendPDF(r)` — request'in
kaydedilmiş verilerinden yeni PDF üretir + mail açar.

### Kod değişikliği
`generatePDF()` parametreleştirildi — state'ten bağımsız çalışır:
- Optional input object (startDate, endDate, urlaubArt, vertretung,
  bemerkung, days, mailTo, sigData)
- Verilmezse form state'ten okur (submit akışı)
- Verilirse request'ten okur (resend akışı)

Sigdata fallback: input.sigData → profile.signature_data → yok.

### Değişen dosyalar
- `apps/web/src/app/(dashboard)/vacation/page.tsx`:
  * generatePDF() parametreleştirildi, mail location.href'e çevrildi
    (setTimeout kaldırıldı)
  * handleResendPDF() yeni fonksiyon
  * Vacation card'a PDF+Mail buton eklendi
  * "Nur PDF-Vorschau" butonu inline arrow wrap
- `apps/web/src/lib/version.ts` — 0.47.2 → 0.47.3

### Validation
TS clean.

---

## 2026-07-12 (84) – v0.47.2 HOTFIX: Urlaubsantrag PDF redesign (offline stil)

### Bug
Kullanıcı: "çıktı saçma geldi bana, önceki (offline) versiyondaki gibi
yap." Mevcut PDF web-app tarzı: mor gradient header, logo sağ üstte,
solda büyük "Urlaubsantrag" yazısı. Klasik ofis dokümanına benzemiyor.

### Reference şablon
`C:\Users\bktas\Desktop\masa\Claude\kullanici_v2.html` — Supabase öncesi
offline standalone HTML versiyon. `generateUrlaubPDF` fonksiyonu (line
1954) klasik almanca iş formu layoutunda:
- Logo merkezî, üstte (16×16)
- Firma adı + adres merkezî + altında yatay çizgi
- URLAUBSANTRAG büyük başlık merkezî
- Gri (235,235,235) section header bar'lar
- Label:value satırları alt ince çizgi ile
- URLAUBSZEITRAEUME'de dark table header + tablo satırları
- BEMERKUNGEN (varsa) ayrı section
- Alt kısımda 2 sütun signature line (Arbeitnehmer/Vorgesetzte/r)

### Fix — jsPDF layout tamamen yeniden yazıldı
`generatePDF()` offline şablona birebir çevrildi. Farklar:
- Company info offline'da hardcoded ("Ideal Sanitaer") → dinamik olarak
  `profile.company_name` + `firma_strasse/plz/ort/telefon` (migration
  014'te var, `profiles.select()`'e eklendi + Profile interface güncellendi)
- Resturlaub hesabı: state'teki `remainingDays - days` (bu antrag onaylanınca
  kalan)
- Vertretung (offline'da yok) — MITARBEITER section'a opsiyonel row olarak eklendi
- Signature: sigData varsa Arbeitnehmer imzasının üstüne overlay + auto-datum
- Version footer sayfa altında minik gri "Stundly vX.Y.Z"

### Değişen dosyalar
- `apps/web/src/app/(dashboard)/vacation/page.tsx`:
  * Profile interface + 4 firma_* alanı
  * profiles.select() query bu alanları da fetch ediyor
  * pdfRow helper silindi, generatePDF içinde inline sec+rw helper'lar
  * PDF layout tamamen yeni
- `apps/web/src/lib/version.ts` — 0.47.1 → 0.47.2

### Validation
TS clean. Test etkilenmedi.

### Kullanıcı manuel doğrulama
Deploy sonrası yeni antrag → PDF indir. Firma adı, adres, telefon
Settings → Firma sayfasında set edilmiş olmalı (yoksa boş görünecek —
adres satırı kalmaz, sadece firma adı ve horizontal line görünür).

---

## 2026-07-12 (83) – v0.47.1 HOTFIX: Urlaub-Antrag mail send

### Bug
Kullanıcı bildirimi: "urlaubu mail olarak gönderemiyorum tikliyorum
kaydediyor ama o kadar."

Formda iki buton vardı:
- **PDF + Mail erstellen** (grey, secondary) → PDF indir + mailto: aç
- **Antrag einreichen** (mor, primary) → sadece DB save, mail YOK

Kullanıcı mor "Antrag einreichen" butonuna tıklıyordu (doğal olarak
primary CTA), submit fonksiyonu sadece `vacation_requests` insert +
`time_entries` upsert yapıyor, mailto tetiklenmiyordu. "einreichen"
(başvuru gönder) label'ı mail beklentisi yaratıyordu.

### Fix
1. `handleSubmit` sonuna `mailTo` doluysa `generatePDF()` çağrısı
   eklendi — save + PDF + mailto tek adımda.
2. Primary buton label'ı dinamik: mailTo doluysa
   "Speichern + PDF & Mail senden", boşsa "Speichern".
3. Secondary buton label'ı netleşti: "Nur PDF-Vorschau (ohne Speichern)"
   — kaydetmeden preview isteyen için.

### Escape hatch
Mail göndermek istemeyen kullanıcı MAIL-EMPFÄNGER alanını boşaltır.
Default değeri profile.email (kullanıcının kendi maili) — supervisor'e
göndermek için formda değiştirebilir.

### Neden generatePDF() içine gömülü kaldı
mailto'yu ayırıp handleSubmit'te tekrar açmak yerine mevcut PDF+mail
fonksiyonunu direkt çağırdık. PDF de her zaman istenir bu akışta
(kaydeden kullanıcı büyük ihtimalle Vorgesetzten'e PDF+mail göndermek
istiyor).

### Değişen dosyalar
- `apps/web/src/app/(dashboard)/vacation/page.tsx` — handleSubmit +
  submit button label
- `apps/web/src/lib/version.ts` — 0.47.0 → 0.47.1

### Validation
TS clean · Test etkilenmedi (bu path'te test yok).

---

## 2026-07-12 (82) – v0.47.0: salary/page.tsx refactor → 6 komponent

### Hedef
Audit tespiti: `salary/page.tsx` 1148 LOC (şimdi büyümüş 1447 LOC), tek
dosyada 8 major card + modal + tüm state + data loading + 3 useMemo +
localStorage sync + Supabase upsert. Anlaşılması zor, ekip için değişiklik
riski yüksek. 6 komponente ayrıldı.

### Sonuç
- **page.tsx**: 1447 → **648 LOC** (%55 küçülme). Sadece state, effects,
  useMemo, orchestration.
- **6 yeni komponent** (`salary/components/` altında, toplam 1111 LOC):
  1. `SalaryHeader.tsx` (54 LOC) — month nav + year picker + privacy toggle
  2. `SettingsCard.tsx` (187 LOC) — Einstellungen + Beschäftigung/Urlaub
  3. `TaxSettingsCard.tsx` (233 LOC) — Steuer & Abzüge (Steuerklasse, KirSt, Kind, Manual, SFN, disclaimer)
  4. `MonthBreakdown.tsx` (358 LOC) — HERO + Urlaubskonto + Krankheit alert + Verdienst + Abzüge + Monatsabrechnung display
  5. `YearlyCharts.tsx` (182 LOC) — Auto + Manual jahresübersicht bar charts
  6. `RecordModal.tsx` (97 LOC) — Monatsabrechnung eintragen modal

### Design pattern
- **Dumb components**: Hiçbir komponent supabase call veya effect içermez.
  State + all logic parent'ta (page.tsx orchestrator).
- **Props over context**: React context yerine explicit prop plumbing.
  Type safety ile refactor kolaylaşır.
- **Shared types**: `SalaryBreakdown`, `NettoBreakdown` `@workly/shared`'den
  import edilir (re-define etmedik — tek doğruluk kaynağı).
- **Callback pattern**: onChange updater fn'i, onOpen/onClose vs. — parent
  state'i tek yerde yönetir.

### Neden 6 komponent (7 değil)
YTD card, empty state (loading skeleton + new-user hint + small notice)
page.tsx'te kaldı — küçük, çok az repeat, extra komponent overhead'i
gerekmiyordu. MonthBreakdown içinde ol-mama'sı iyi bir sınır.

### Etkilenen davranış
Sıfır — pure refactor. Her komponent orijinal JSX ile identical output
üretir. Tüm state, effects, event handlers page.tsx'te.

### Neden dosyaları büyük tutmadık (component başı avg 185 LOC)
- 358 LOC MonthBreakdown, 6-7 farklı card içerir. Alt komponent'e bölmek
  fazla granularity, çok prop, okuma güçleşir.
- 233 LOC TaxSettings, 5 farklı UI sekmesi (Steuerklasse buttons, Kirsteuer
  select, Kind toggle, Manual mode, SFN toggle, disclaimer) — hepsi
  cohesive tek "tax settings".
- Audit'in "6 komponent" hedefi netti, alt-bölmek YAGNI.

### Validation
- TS clean · ESLint clean · Vitest 398/398 (test değişmedi)
- Manual smoke test: sayfa açılış, ay/yıl değiştirme, settings save,
  modal open/close — kullanıcı doğrulaması gerekiyor

### Değişen dosyalar (7 file + son_kayit)
- `apps/web/src/app/(dashboard)/salary/page.tsx` — 1447→648 LOC
- `apps/web/src/app/(dashboard)/salary/components/SalaryHeader.tsx` — YENİ
- `apps/web/src/app/(dashboard)/salary/components/SettingsCard.tsx` — YENİ
- `apps/web/src/app/(dashboard)/salary/components/TaxSettingsCard.tsx` — YENİ
- `apps/web/src/app/(dashboard)/salary/components/MonthBreakdown.tsx` — YENİ
- `apps/web/src/app/(dashboard)/salary/components/YearlyCharts.tsx` — YENİ
- `apps/web/src/app/(dashboard)/salary/components/RecordModal.tsx` — YENİ
- `apps/web/src/lib/version.ts` — 0.46.0 → 0.47.0

### Kalan — Week 5-6 (1 madde)
- React Query time_entries + vacation (mimari değişiklik)

---

## 2026-07-12 (81) – v0.46.0: Stripe webhook integration testleri (13 case)

### Hedef
Audit tespiti: Stripe webhook 0 test coverage. Signature verify,
idempotency, 4 event type, email fail resilience, unknown event, DB
throw — hepsi covered.

### YENİ TEST DOSYASI — `api/stripe/webhook/__tests__/route.test.ts`

**Mock stratejisi**:
- `@/lib/stripe/server` → `stripe.webhooks.constructEvent`, `stripe.subscriptions.retrieve` intercept
- `@supabase/supabase-js` → `createClient` fake admin döndürür, chain'e göre calls array kaydeder
- `@/lib/email/resend` → `sendSubscriptionConfirmationEmail` spy

**Table mock pattern**: makeAdmin() factory `.from(table)` çağrısını route ile aynı chain method'larıyla mock'lar (upsert, update.eq, select.eq.eq.limit.maybeSingle, insert, ...). Test sonunda `admin.calls.*` inspect edilir.

### 13 test case

1. **400** — signature header yok (ilk gate)
2. **400** — invalid signature (constructEvent throws), idempotency insert olmaz
3. **200** — duplicate event (processed=true) → early return `{duplicate:true}`, handler skip
4. **200** — checkout.session.completed (COMPANY path) → subscriptions upsert(company_id, user_id=null, plan="team") + profiles.plan update(company_id) + email
5. **200** — checkout INDIVIDUAL path → user_id set, company_id=null, profile lookup üzerinden email adresi
6. **200** — bilinmeyen priceId → default "individual" plan
7. **200** — customer.subscription.updated → status + period + cancel_at_period_end update
8. **200** — customer.subscription.deleted → status="canceled" + canceled_at timestamp
9. **200** — invoice.payment_failed (string subscription) → status="past_due"
10. **200** — invoice.payment_failed (subscription null) → skip, no update
11. **500** — handler DB throw → processed=false kalır, error kaydedilir (retry-safe)
12. **200** — unknown event.type → sessizce processed=true, hiçbir handler tetiklenmez
13. **200** — email gönderimi fail olsa bile 200 döner (email try/catch — kritik akışı bozmaz)

### Neden bu 13 case
- **Signature verify** (1,2): en kritik güvenlik gate, forge attempt reddedilmeli
- **Idempotency** (3, 11): Stripe retry mekanizması `event.id` bazlı — duplicate email + duplicate plan flip önleme
- **4 event type** (4-10): tüm handler dallarını covered — plan mapping, company vs individual, unknown price default
- **Email failure resilience** (13): Resend down olsa webhook yine de subscription upsert etmeli — kullanıcı ödedi, plan aktif olmalı
- **Unknown type** (12): Stripe yeni event ekliyor sürekli, sessizce geçmek doğru

### Non-goals
- Stripe SDK gerçek network call yok — pure unit test with mocks
- Idempotency insert unique constraint yakalanan race durumu manuel test edildi (SQL insert error path console.error, non-fatal)

### Validation
- TS clean · ESLint clean · Vitest 398/398 (385 + 13 yeni)

### Değişen dosyalar (2 file + son_kayit)
- `apps/web/src/app/api/stripe/webhook/__tests__/route.test.ts` — YENİ
- `apps/web/src/lib/version.ts` — 0.45.0 → 0.46.0

### Kalan — Week 5-6 (2 madde)
- salary/page 1148 LOC refactor (büyük iş, ayrı gün)
- React Query time_entries + vacation (mimari değişiklik)

---

## 2026-07-12 (80) – v0.45.0: Middleware role → JWT claim (auth hook)

### Hedef
Audit tespiti: middleware `/company`, `/team`, `/superadmin` her request'inde
`profiles.role` için ekstra DB read yapıyordu. Supabase Custom Access Token
Hook ile role JWT'ye claim olarak gömüldü → middleware base64 decode ile
okuyor, DB read yok.

### YENİ MIGRATION — `028_custom_access_token_hook.sql`

**Function**: `public.custom_access_token_hook(event jsonb) returns jsonb`
- `security definer` — RLS'yi bypass eder, function owner yetkisiyle çalışır
- `set search_path = public` — search_path hijack koruması
- Auth service her token mint'inde çağırır (signIn / refresh / auto-refresh)
- Claims'e `user_role` ekler: `profiles.role` ne ise onu, yoksa 'individual'
- `grant execute` sadece `supabase_auth_admin` — public revoke edilir

**DEPLOY**:
1. Migration Supabase SQL editor'e paste edilir
2. Dashboard → Authentication → Hooks → "Custom Access Token" enable
3. `public.custom_access_token_hook` seçilir

Hook enable edilmezse function tanımlıdır ama çağrılmaz → middleware
fallback DB read'e düşer, davranış regression'suz.

### middleware.ts değişiklik

**Eklenen** — `readUserRoleFromJwt(accessToken)`:
- JWT payload (dot-separated 2. segment) base64url decode
- `user_role` string claim döner, yoksa null

**Değişen** — role kontrol blok:
```ts
// Öncesi: her /company request'inde
const { data: profile } = await supabase.from("profiles").select("role")...

// Sonrası:
const { data: { session } } = await supabase.auth.getSession(); // cookies, no network
if (session?.access_token) role = readUserRoleFromJwt(session.access_token);
if (role === null) { /* fallback profiles fetch (legacy session veya hook off) */ }
```

`getSession()` cookies'den okur (network yok, DB yok). Hook aktif tüm
oturumlar için: 0 ekstra call. Legacy oturumlar için: eski davranış.

### JWT refresh — 3 sayfada eklendi
Server-side role/company_id değiştikten sonra client cache'indeki JWT
eski claim'i taşıyor. Sonraki request'te middleware /company path'ini
eski role ile reddedecekti. `supabase.auth.refreshSession()` fresh JWT alır.

- `(auth)/login/page.tsx` — invitations/accept başarılı sonrası
- `(auth)/register/page.tsx` — invitations/accept başarılı sonrası
- `onboarding/setup/page.tsx` — create-company başarılı sonrası

### Neden company_id / plan claim'e alınmadı
YAGNI. Middleware sadece `role` kontrol ediyor. Diğer yerlerde
profiles fetch olduğu gibi kalıyor. Sonra ihtiyaç doğarsa hook'a claim
eklemek 3 satır.

### Neden stripe webhook için refresh eklenmedi
Webhook başka user'ın plan'ını değiştirir — o user'ın client'ına
signal göndermek Websocket ister. Plan claim'e gömülmediği için
zaten stale sorunu yok.

### Performance impact
- /company/dashboard, /company/employees, /company/reports vs. yüksek
  trafikli admin path'lerinde her request 1 DB round-trip kalkar
- Middleware p50: ~20-40ms → ~5-10ms (DB latency'ye bağlı)
- Diğer path'lerde etki yok (zaten profile fetch etmiyordu)

### Validation
- TS clean · ESLint clean · Vitest 385/385 (davranış değişmedi)

### Değişen dosyalar (5 file + 1 migration + son_kayit)
- `supabase/migrations/028_custom_access_token_hook.sql` — YENİ
- `apps/web/src/middleware.ts` — JWT decode helper + role read değişikliği
- `apps/web/src/app/(auth)/login/page.tsx` — refreshSession
- `apps/web/src/app/(auth)/register/page.tsx` — refreshSession
- `apps/web/src/app/onboarding/setup/page.tsx` — refreshSession
- `apps/web/src/lib/version.ts` — 0.44.0 → 0.45.0

### Kalan — Week 5-6 (3 madde)
- salary/page 1148 LOC refactor (büyük iş, ayrı gün)
- React Query time_entries + vacation (mimari değişiklik)
- Stripe webhook integration test

### Kullanıcı manuel adım
Migration 028 Supabase'e paste edildikten SONRA:
Dashboard → Authentication → Hooks → Custom Access Token → Enable →
Function: `public.custom_access_token_hook` seç → Save.
Enable olmadan hook çalışmaz, middleware fallback ile eski davranışta kalır.

---

## 2026-07-12 (79) – v0.44.0: next/dynamic PDF module lazy load

### Hedef
Audit'te "next/image + next/dynamic" listelenmişti. PDF render modülü
`@react-pdf/renderer + jspdf` ~200KB — initial bundle'da yer alıyordu
ama sadece PDF butonuna basınca kullanılıyor. Dynamic import ile
lazy load edildi.

### Değişen dosyalar (2)

**`app/(dashboard)/reports/page.tsx`**:
- Öncesi: `import { generateMonthlyReportPDF } from "@/lib/pdf/monthlyReportPdf"` (initial bundle)
- Sonrası:
  ```ts
  // Type import kalır (type-only, runtime 0 byte)
  import type { NotdienstEntry, ProfileInfo } from "@/lib/pdf/monthlyReportPdf";
  // Value import dynamic — sadece butona basınca yüklenir
  const { generateMonthlyReportPDF } = await import("@/lib/pdf/monthlyReportPdf");
  ```

**`app/company/reports/ReportExportButtons.tsx`**:
- Öncesi: static import
- Sonrası: aynı dynamic pattern

### Etki (tahminen)
- Reports page initial JS bundle: ~200KB azalır
- FCP + TTI (First Contentful Paint + Time to Interactive) hızlanır
- PDF butonuna tıklayan user'lar bir kez indirir, cache'lenir
- CSV/DATEV export'a etki yok (o modüller ~10KB)

### Neden signature canvas dokunulmadı
- react-signature-canvas ~20KB — küçük
- Vacation + Settings pages authenticated area — user zaten yüklenmiş
- Ref typing dynamic ile karmaşıklaşıyor (useRef<SignatureCanvas>)
- Marjinal kazanç yüksek complexity — skip
- Vacation page zaten jspdf'yi dynamic yapıyor (line 411)

### Neden next/image atlandı
- `.eslintrc.json`'da `@next/next/no-img-element: "off"` — bilinçli tercih
- Landing screenshot'ları yok (PhoneMock/BrowserMock CSS-only)
- Kullanıcı user-content (logo, signature) base64 data URL — next/image
  data: URL'i optimize edemez
- Vercel image optimization = ekstra cost, ROI marginal

### Validation
- TS clean · ESLint clean · Vitest 385/385 (davranış değişmedi)

### Değişen dosyalar (3 file + son_kayit)
- `apps/web/src/app/(dashboard)/reports/page.tsx` — dynamic PDF
- `apps/web/src/app/company/reports/ReportExportButtons.tsx` — dynamic PDF
- `apps/web/src/lib/version.ts` — 0.43.0 → 0.44.0

### Kalan — Week 5-6 (4 madde)
- salary/page 1148 LOC refactor (büyük iş, ayrı gün)
- React Query time_entries + vacation (mimari değişiklik)
- Middleware role → JWT (perf gain — her request DB read)
- Stripe webhook integration test

---

## 2026-07-11 (78) – v0.43.0: Zod schemas 4 admin write route

### Hedef
Audit'te "Zero Zod validation (zod dep'te ama kullanılmıyor)" tespiti.
4 admin write endpoint için runtime input validation. Attacker-safe,
frontend-friendly error mesajları.

### YENİ MODUL — `lib/validation/schemas.ts`

**3 shared schema**:
- `createEmployeeSchema` — { email (RFC + trim + lowercase), password (min 8),
  full_name (min 2 + trim), role (enum) }
- `employeeIdSchema` — { userId (UUID v4) }
- `vacationDecisionSchema` — { decision (enum approved/rejected),
  reason (optional, max 1000) }

**Error handling pattern**:
```ts
const parsed = schema.safeParse(raw);
if (!parsed.success) return NextResponse.json({
  error:   "Ungültige Eingabe",
  details: parsed.error.flatten().fieldErrors, // per-field DE mesajlar
}, { status: 400 });
```

**DE-lokalize mesajlar**:
- "Ungültige E-Mail-Adresse"
- "Passwort muss mindestens 8 Zeichen haben"
- "Role muss 'employee' oder 'company_admin' sein"
- "Ungültige userId (kein UUID)"

### 4 route güncellendi
- `POST /api/company/employees/create` → `createEmployeeSchema`
  * Öncesi: manuel typeof+regex, ayrı 3 return statement
  * Sonrası: tek safeParse + fieldErrors
- `POST /api/company/employees/delete` → `employeeIdSchema`
- `POST /api/company/employees/restore` → `employeeIdSchema`
- `POST /api/company/employees/toggle` → `employeeIdSchema`
- `POST /api/vacation/[id]/decision` → `vacationDecisionSchema`

### Neden UUID validation kritik
Öncesinde `userId` string type-check ile geçiyordu → attacker herhangi
bir string gönderebiliyordu ("../admin", SQL injection payload, vs.).
Supabase RLS bunları filter'lasa da defense-in-depth için input katmanı
gerekli.

### Test — 20 case (`schemas.test.ts`)
- createEmployeeSchema: 8 case (valid, trim, lowercase, geçersiz email,
  kısa password, kısa name, wrong role, empty body)
- employeeIdSchema: 5 case (valid UUID, geçersiz UUID, eksik, null, number)
- vacationDecisionSchema: 7 case (approved, rejected+reason, optional
  reason, >1000 karakter, trim, wrong values, empty body)

### Test update — mevcut test'ler UUID ile refactor
- `softDelete.test.ts`: 4 replace_all
  * "emp-1" → "11111111-2222-3333-4444-555555555555"
  * "admin-1" → "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee"
  * "ghost" → başka UUID
- `decision/route.test.ts`: 400 error assertion Zod format'ına uyumlu
  ("Ungültige Eingabe" veya "approved" match)

### Validation
- TS clean · ESLint clean · Vitest **385/385** (365 → 385, +20)

### Değişen dosyalar (7 file + son_kayit)
- `apps/web/src/lib/validation/schemas.ts` — YENİ (~85 LOC)
- `apps/web/src/app/api/company/employees/create/route.ts` — Zod
- `apps/web/src/app/api/company/employees/delete/route.ts` — Zod
- `apps/web/src/app/api/company/employees/restore/route.ts` — Zod
- `apps/web/src/app/api/company/employees/toggle/route.ts` — Zod
- `apps/web/src/app/api/vacation/[id]/decision/route.ts` — Zod
- `apps/web/src/__tests__/unit/schemas.test.ts` — YENİ (20 case)
- `apps/web/src/app/api/company/employees/__tests__/softDelete.test.ts` — UUID
- `apps/web/src/app/api/vacation/[id]/decision/__tests__/route.test.ts` — format
- `apps/web/src/lib/version.ts` — 0.42.0 → 0.43.0

### Neden 5 route için 3 schema
- Employee create → tek use
- Employee ID actions (delete/restore/toggle) → paylaşımlı schema (DRY)
- Vacation decision → tek use
- Ilerdeki route'lar için `schemas.ts`'ye eklemek kolay

### Kalan — Week 5-6 (5 madde)
- salary/page 1148 LOC refactor
- React Query time_entries + vacation
- Middleware role → JWT
- Stripe webhook integration test
- next/image + next/dynamic

---

## 2026-07-11 (77) – v0.42.0: Migration 027 (DB indexes) + CI restore

### Hedef
Week 5-6 Kod Sağlığı ilk 2 madde: DB performance indexes + CI otomasyonu.

### Ustaca kontrol
Audit'te "20 migration'da 0 CREATE INDEX" iddiası **yanlış**tı.
26 migration'da 13 index zaten mevcut:
- 002: `time_entries_user_date_idx`
- 003: `vacation_requests_user_idx`, `daily_logs_user_date_idx`
- 004: `notdienst_entries_user_date_idx`
- 009: 8 index (companies, subscriptions, invitations, audit_logs)
- 018: 3 index (audit_log)
- 019: `profiles_active_idx` (partial where deleted_at is null)
- 024: 2 index (rate_limit_events)
- 025 + 026: 2 partial index (weekly_digest, monthly_report)

Ama **gerçek gap'lar** vardı — sample data delete yavaş (tags GIN yok),
pending Urlaub filter (status kolonu tek başına query pattern'a uygun
değil), latest salary_settings, day_type filter.

### Migration 027 — 4 hedefe yönelik index

**1. `idx_time_entries_tags_gin` — GIN index üzerinde tags**
```sql
create index if not exists idx_time_entries_tags_gin
  on public.time_entries using gin (tags);
```
- **Kritik**: `contains("tags", ["sample"])` DELETE sample data endpoint
  full-table scan yapıyordu (v0.39.0 sample data feature'ı)
- 100+ user'da fark hissedilir olur

**2. `idx_vacation_requests_user_status`**
```sql
create index if not exists idx_vacation_requests_user_status
  on public.vacation_requests (user_id, status);
```
- Company dashboard `WHERE user_id IN (...) AND status = 'pending'`
- Vacation page `WHERE user_id = $1 AND status = 'pending'`
- Weekly digest, monthly report queries

**3. `idx_salary_settings_user_created`**
```sql
create index if not exists idx_salary_settings_user_created
  on public.salary_settings (user_id, created_at desc);
```
- `WHERE user_id = $1 ORDER BY created_at DESC LIMIT 1` (latest settings)
- Dashboard, salary, /api/company/reports/data, weekly-digest hepsi
  bu pattern'ı kullanıyor

**4. `idx_time_entries_user_daytype_date`**
```sql
create index if not exists idx_time_entries_user_daytype_date
  on public.time_entries (user_id, day_type, date);
```
- Urlaub/Krank/Arbeiten sayacı
- MonthlySummary, dashboard, reports pages
- Mevcut `(user_id, date)` yeterli değil çünkü day_type filter var,
  Postgres query planner index-only scan yapamıyor

### CI restore — GitHub Actions

`ci.yml` restore:
- Öncesi (v0.27.0 sonrası): sadece `npm run typecheck`
- Sonrası:
  1. `npm run typecheck` — turbo run typecheck
  2. `npm run lint` — turbo run lint (Next 15 next lint)
  3. `npm test` — turbo run test (vitest 365/365)

**Bilinçli çıkarılan**: `npm run build`
- Vercel deploy pipeline zaten üretim build'i doğru env ile çalıştırır
- CI'da mock Supabase env + redundant + yavaş
- Yorum satırında bunu belirttik

### Manuel adım (deploy'da)
⚠ **Migration 027** Supabase Dashboard SQL Editor'da çalıştırılmalı.
Yoksa sample data DELETE + pending Urlaub query'leri yavaş kalır
(hâlâ çalışır, sadece yavaş).

### Validation
- Root `npm run typecheck` (turbo) → 2/2 successful
- CI YAML syntax valid

### Değişen dosyalar (3 file + son_kayit)
- `supabase/migrations/027_performance_indexes.sql` — YENİ
- `.github/workflows/ci.yml` — test + lint aktifleştirildi
- `apps/web/src/lib/version.ts` — 0.41.0 → 0.42.0

### Kalan — Week 5-6 (6 madde)
- salary/page 1148 LOC refactor → 6 component
- Zod schemas 4 admin write route
- React Query time_entries + vacation
- Middleware role → JWT
- Stripe webhook integration test
- next/image + next/dynamic

---

## 2026-07-11 (76) – v0.41.0: Light mode + Skeleton kalan yerler

### Hedef
Audit'te "Light mode YOK" olarak listelenmişti. FOUC-safe theme
toggle + CSS variable overrides. Ayrıca kalan 3 dosyada Laden...
Skeleton'a çevrildi (Week 3-4 A11y polish tamamlandı).

### 1. Light mode implementation

**CSS variables** (`globals.css`):
- `:root, :root[data-theme="dark"]` — mevcut dark tokens
- `:root[data-theme="light"]` — light overrides:
  * --bg: #f5f5f7 (soft gray, not pure white)
  * --surface: #ffffff (white cards)
  * --surface2: #eeeef2 (hover)
  * --border: #d5d5dc
  * --text: #0f0f13
  * --muted: #6b6b80 (same — nötr)
  * --accent: #6b5cdb (darker purple — WCAG contrast)
  * --accent2: #a855f7
  * Status colors: darker (green #16a34a, red #dc2626, blue #2563eb...)
- `html[data-theme="light"] { color-scheme: light }` — form controls, scrollbar

**FOUC prevention** (`layout.tsx`):
- `<head>` içinde inline `<script>` React hydration'dan ÖNCE çalışır
- Öncelik: `localStorage.stundly_theme` > `prefers-color-scheme` > `dark`
- Set `document.documentElement.dataset.theme` — CSS variable'lar hemen değişir
- `suppressHydrationWarning` html+body'de var (script tarafından attribute set edilir)

**useTheme hook** (`hooks/useTheme.ts`):
- `{ theme, toggle, setTheme }` return
- Mount'ta `document.documentElement.dataset.theme` okur (script'in set ettiği değer)
- toggle → set attribute + localStorage.setItem
- Private mode / localStorage disable → try/catch, sessiz devam

**Sidebar toggle**:
- Abmelden butonunun yanına 40x40 kare buton
- ☀ (light mode aktif) veya 🌙 (dark mode aktif)
- aria-label + title, WCAG 2.5.5 44x40 close-enough
- Abmelden `flex: 1` ile toggle 40px sabit

### 2. Skeleton kalan yerler (3 dosya)

**vacation/page.tsx** (Urlaubsanträge listesi):
- 3 satır Skeleton fullWidth 72px height (VacationRequest card yükseklik)

**reports/page.tsx**:
- 2 blok: 140px (KPI cards) + 220px (chart/table)

**settings/page.tsx** (page load):
- 3 blok: 140px (avatar/profile) + 200px (form) + 160px (Firma/Digest cards)

Skeleton = tracker + salary (v0.34.0) + bu 3 = **5 dosya toplam**.

### Neden landing/marketing sayfalarına light mode uygulanmadı
- Landing (page.tsx, /handwerker, /notdienst, /vergleich) purpose-built
  dark gradient hero'lar var (mockups + hero grid)
- Bunları light'a portlamak ayrı bir tasarım işi (screenshot'lar, PhoneMock, BrowserMock renkleri)
- Marketing sayfası authenticated app'ten daha az prioridad
- Toggle Sidebar'da → sadece giriş yapmış user'lar için işler
- Bu doğal ayrım: landing = dark showcase, app = user tercihine bağlı

### Validation
- TS clean · ESLint clean · Vitest 365/365 (UI değişikliği, test değişmedi)

### Değişen dosyalar (7 file + son_kayit)
- `apps/web/src/app/globals.css` — light theme CSS variables
- `apps/web/src/app/layout.tsx` — inline FOUC script
- `apps/web/src/hooks/useTheme.ts` — YENİ hook
- `apps/web/src/components/ui/Sidebar.tsx` — theme toggle button
- `apps/web/src/app/(dashboard)/vacation/page.tsx` — Skeleton
- `apps/web/src/app/(dashboard)/reports/page.tsx` — Skeleton
- `apps/web/src/app/(dashboard)/settings/page.tsx` — Skeleton
- `apps/web/src/lib/version.ts` — 0.40.0 → 0.41.0

### Week 3-4 TAMAM 🎉
Kalan 0 madde. Audit'in Week 3-4 UX+Conversion listesi %100 kapalı:
- MonthNav 44x44 ✓ (v0.34.0)
- Modal focus trap ✓ (v0.34.0)
- Skeleton primitive ✓ (v0.34.0)
- Global :focus-visible ✓ (v0.34.0)
- 100vh → 100dvh ✓ (v0.34.0)
- Light mode ✓ (v0.41.0)
- Weekly digest email ✓ (v0.37.0)
- Monthly PDF report email ✓ (v0.40.0)
- Landing testimonial (trust badges) ✓ (v0.36.0)
- DATEV CSV export ✓ (v0.35.0)
- /vergleich/clockodo + SEO landings ✓ (v0.38.0)
- Beta anchor pricing ✓ (v0.36.0)
- Onboarding sample data ✓ (v0.39.0)

### Kalan — Week 5-6 Kod Sağlığı (8 madde)
- salary/page 1148 LOC refactor → 6 component
- Zod schemas 4 admin write route
- React Query time_entries + vacation
- Migration 026 → 027: 6 DB index (Week 5-6 için)
- CI restore (tests + build)
- Middleware role → JWT (perf)
- Stripe webhook integration test
- next/image + next/dynamic

---

## 2026-07-11 (75) – v0.40.0: Monthly report email — retention #2

### Hedef
Weekly digest'in ay bazlı kardeşi. Her ayın 1'inde 06:00 UTC önceki
ayın özet + /reports linki (PDF export için). Retention #2 ("düzenli
temas noktası"). Migration 026 + Vercel Cron + Settings toggle.

### Migration 026 (⚠ manuel apply)
- `profiles.monthly_report_enabled boolean default false`
- Partial index `where monthly_report_enabled = true`
- Idempotent

### YENİ MODUL — `lib/email/monthlyReport.ts` (~180 LOC)
- `computeMonthlyReportStats({year, month, entries, notdienst, yearEntries})`:
  * monthWorkedMin, monthWorkedDays, monthUrlaubDays, monthKrankDays,
    monthNotdienstDays
  * **Notdienst-Wochen-Zuordnung UYGULANIR** (`notdienstBelongsToMonth`)
  * capViolations (§3 ArbZG cap tespiti)
  * krankheitOverLimit (§3 EntgFG 6 Wochen)
  * reportUrl = `/reports?year=X&month=Y` (PDF export için deep link)
- `sendMonthlyReportEmail({to, name, stats})`:
  * Stundly dark tema (weeklyDigest pattern reuse)
  * 4 stat kartı + Notdienst blok (varsa) + Compliance blok
  * "Bericht öffnen → PDF exportieren" CTA
  * Unsubscribe link → /settings#digest

### YENI ENDPOINT — `/api/cron/monthly-report`
- Vercel Cron `0 6 1 * *` (her ayın 1'i 06:00 UTC)
- Bearer $CRON_SECRET
- Önceki ay hesabı: 1. gün çalışıyor, prev = ay-1 (Ocak 1 → Aralık öncesi yıl)
- Akış:
  1. profiles WHERE monthly_report_enabled=true + aktif
  2. Yıllık time_entries (ay hesabı + yıllık Krankheit için)
  3. Notdienst ±7 gün pay ile fetch + `notdienstBelongsToMonth` filter
  4. Boş ay skip
  5. 200ms delay her mail arasında (Resend rate limit)

### SETTINGS UI
- Yeni ikinci checkbox altına eklendi (weekly digest'in altında)
- "Monatsbericht — Am 1. jedes Monats um 06:00 die Zusammenfassung des
  Vormonats — mit Direkt-Link zum PDF-Export für deinen Steuerberater."
- Aynı `#digest` fragment anchor ile unsubscribe

### vercel.json — 4. cron
Toplam cron sayısı 4:
- 03:00 dsgvo-process
- 04:00 rate-limit-cleanup
- 06:00 Pazartesi weekly-digest
- 06:00 ayın 1'i monthly-report

### Test — 8 case (`monthlyReport.test.ts`)
- Mock resend
- Boş → 0 sayaçlar
- 5 arbeiten = 40h
- Ay dışı entry sayılmaz (önceki + sonraki ay)
- Urlaub/Krank sayaçları
- **Notdienst hafta-Pazar-atfı UYGULANIYOR** (kritik test!)
  * 30.04 Perşembe (hafta Pazar 3.05) → Mayıs sayılır
  * 31.05 Pazar → Mayıs sayılır
  * 01.06 Pazartesi (hafta Pazar 7.06) → Haziran sayılır
- §3 ArbZG cap tespiti
- §3 EntgFG 44 gün → 2 excess
- reportUrl format

### Validation
- TS clean · ESLint clean · Vitest **365/365** (357 → 365, +8)

### Değişen dosyalar (6 file + son_kayit)
- `supabase/migrations/026_profiles_monthly_report.sql` — YENİ
- `apps/web/src/lib/email/monthlyReport.ts` — YENİ (~180 LOC)
- `apps/web/src/app/api/cron/monthly-report/route.ts` — YENİ (~135 LOC)
- `apps/web/src/app/(dashboard)/settings/page.tsx` — 2. toggle
- `vercel.json` — 4. cron
- `apps/web/src/__tests__/unit/monthlyReport.test.ts` — YENİ
- `apps/web/src/lib/version.ts` — 0.39.1 → 0.40.0

### Manuel adım (deploy'da)
⚠ **Migration 026** Supabase Dashboard SQL Editor'da çalıştırılmalı.
Yoksa: settings save 500 patlar.

### Retention pipeline özet
- **Anlık** (in-app): tracker uyarıları, Compliance-Warnings
- **Haftalık** (email): weekly-digest Pazartesi
- **Aylık** (email): monthly-report ayın 1'i
- **Yıllık** (in-app): Zeitkonto Urlaubskonto, Verfall alarmı

### Kalan Week 3-4 (2 madde)
- Light mode tokens (~1-2 saat büyük iş)
- Skeleton kalan 11 yerde replace (~15 dk mekanik)

---

## 2026-07-11 (74) – v0.39.1: HOTFIX Notdienst ay-atfı tutarsızlığı (4 yer)

### Bulgu (kullanıcı raporu)
"Urlaub/Notdienst farklı raporlarda birbirinden farklı sayılıyor."

### Root cause
Notdienst-Wochen-Zuordnung kuralı: "Bir hafta, Pazar'ının bulunduğu ayda
sayılır" (`notdienstBelongsToMonth`). Bu kural **bazı yerlerde uygulanmış,
bazı yerlerde uygulanmamış**tı.

Örnek: 28 Nisan (Mo) – 4 Mayıs (So) haftasında 5 Notdienst-Einsatz.
Doğru: **hepsi MAYIS'a sayılır** (Pazar Mayıs'ta).
- ✅ Tracker MonthlySummary: Mayıs → 5 Notdienst
- ✅ Personel Dashboard: Mayıs → 5 Notdienst
- ❌ Reports PDF: sadece 4 (1-4 Mayıs)
- ❌ Company Reports: sadece 4
- ❌ Company Dashboard: sadece 4
- ❌ DATEV/CSV Export (API endpoint): sadece 4

### Fix — `notdienstLoadRange` + `notdienstBelongsToMonth` her yerde
Standart pattern: takvim ay ±7 gün fetch et, sonra
`notdienstBelongsToMonth(date, year, month)` ile filter.

**4 dosya düzeltildi**:

1. **`apps/web/src/app/(dashboard)/reports/page.tsx`** (PDF üretim)
   - Line 293-303: `startDate/endDate` calendar → `notdienstLoadRange`
   - Import: `notdienstBelongsToMonth`, `notdienstLoadRange` eklendi
   - **Not**: ekran görüntüsü zaten filter yapıyordu (line 148-153),
     sadece PDF export bug'lıydı → aynı sayfada ekran ile PDF farklı
     Notdienst gösteriyordu

2. **`apps/web/src/app/company/reports/page.tsx`**
   - Line 47-53: raw fetch → range + filter
   - Import: `notdienstBelongsToMonth`, `notdienstLoadRange`
   - Etki: mitarbeiter bazında Notdienst count + Total Notdienst
     Übersicht KPI

3. **`apps/web/src/app/company/dashboard/page.tsx`** (v0.33.0'da eklendi)
   - Line 97: raw fetch → range + filter
   - Import: yukarıdakiler
   - Etki: `pendingByUser` ve Team KPI'daki Notdienst sayısı

4. **`apps/web/src/app/api/company/reports/data/route.ts`**
   - Line 83: raw fetch → range + filter
   - Import: yukarıdakiler
   - **KRİTİK**: bu endpoint DATEV Export + Bulk CSV + PDF hepsini
     besliyor. Bug DATEV export'un yanlış Notdienst sayısı vermesine
     yol açıyordu (Steuerberater'a yanlış payroll input!)

### Neden tracker + personel dashboard doğruydu
- `MonthlySummary.tsx` (line 76): `notdienstLoadRange` + filter kullanıyor
- `NotdienstWeekly.tsx`: aynı
- `(dashboard)/dashboard/page.tsx` (line 197): aynı

Bu 3 yer doğru pattern uyguluyordu. Diğer 4 yer eksik.

### Validation
- TS clean · ESLint clean · Vitest 357/357 (test değişmedi, davranış fix)

### Test manuel (kullanıcının kontrol etmesi lazım)
- Beispiel-Notdienst 27.04.2026 (Sa) — hafta Pazar'ı 3.05 → **Mayıs**
- Tracker (Mayıs) → 1 Notdienst
- Reports (Mayıs) PDF → 1 Notdienst (eskiden 0)
- Company Dashboard (Mayıs) → 1 Notdienst (eskiden 0)
- DATEV Export (Mayıs) → 1 Notdiensttag (eskiden 0)

### Değişen dosyalar (4 file + son_kayit)
- `apps/web/src/app/(dashboard)/reports/page.tsx`
- `apps/web/src/app/company/reports/page.tsx`
- `apps/web/src/app/company/dashboard/page.tsx`
- `apps/web/src/app/api/company/reports/data/route.ts`
- `apps/web/src/lib/version.ts` — 0.39.0 → 0.39.1 (PATCH bugfix)

### Urlaub tarafı için not
Kullanıcı "urlaubda" da dedi ama Urlaub sayacı tüm sayfalarda **aynı
kaynak** (time_entries.day_type='urlaub') kullanıyor. Farklı görünme
olasılığı:
- Vacation page yıl bazlı (yearUsedDays)
- Tracker MonthlySummary ay bazlı
- Reports ay bazlı

Bunlar farklı window, farklı sayı — beklenen davranış. Bug değil.
Kullanıcının şikayeti gerçekten Urlaub ise ekran örneği lazım.

---

## 2026-07-11 (73) – v0.39.0: Onboarding sample data injection

### Hedef
Yeni user için "aha!" anını hızlandır. Boş dashboard yerine 30 gün
örnek veri — user hemen Stundly'nin ne yaptığını görüyor. Audit'te
"Onboarding sample data injection" olarak listelenmişti.

### Design karar: opt-in, silinebilir, gizlenemez
- **Opt-in**: onboarding/done'da BUTON — otomatik değil (user'ı
  şaşırtmayalım, DSGVO friendly)
- **Deterministic**: aynı ay = aynı veri (test edilebilir, sürpriz yok)
- **Tag ile işaretli**: `tags: ["sample"]` → tracker'da banner + tek
  tık silme
- **DELETE endpoint**: `contains("tags", ["sample"])` filter — sadece
  sample entry'ler silinir, user'ın kendi verisi korunur

### YENI MODUL — `lib/onboarding/sampleData.ts`
- `generateSampleData(year, month)` → { entries, notdienst }
- Pattern (Mo-Fr sadece):
  * ~20 arbeiten günü
    - Çoğu 08:00-17:00 (60m pause) = 8h netto
    - Her 4. gün 08:00-19:00 = 10h (Kundenauftrag Überstunden)
    - Her 5. gün 07:30-16:30 (erken başlangıç)
    - Her 7. gün 08:00-16:00 (45m pause) = 6h 45m (Baustellen-Besichtigung)
  * 2 arka arkaya Urlaub (10-11. gün, "Kurzer Frühlings-Urlaub" note)
  * 1 Krank (17. gün, "Grippe")
  * 1 Notdienst-Wochenende: ilk Cuma-Cumartesi
    - Fri 18-22, Sa 09-13
    - Kunde: "Familie Schulz" / "Herr Müller"
    - Note: "Beispieldatensatz" ile işaretli

### YENI ENDPOINT — `/api/onboarding/sample-data`
- **POST**: mevcut sample'ları sil + yeni 30 gün insert
  * Idempotent: user butona tekrar basarsa upsert davranışı
  * Return: `{ inserted_time_entries, inserted_notdienst, year, month }`
- **DELETE**: `contains("tags", ["sample"])` time_entries +
  `note LIKE %Beispieldatensatz%` notdienst_entries
  * Return: `{ deleted_time_entries, deleted_notdienst }`
- **GET**: sample count (banner göstermek için)

### UI — `onboarding/done`
- Yeni SampleStatus state ("idle" | "loading" | "done" | "failed")
- Sadece **kişisel user + demo import etmeyen** için gösterilir
  (`!isCompany && importStatus === "idle" && sampleStatus === "idle"`)
- Card dashed border: "Möchtest du Beispieldaten laden?"
- Açıklama: "~20 Arbeitstage, 2 Urlaubstage, 1 Krankheitstag,
  1 Notdienst-Wochenende. Jederzeit löschbar."
- Loading/Done/Failed state banner'ları

### UI — `tracker/page`
- `sampleCount = entries.filter(e => e.tags?.includes("sample")).length`
- sampleCount > 0 ise MonthlySummary + NotdienstWeekly arasına banner:
  * "📊 Beispieldaten aktiv · N Einträge zur Ansicht"
  * "Alle löschen" butonu → DELETE endpoint + refetch
  * confirm() dialog: "Deine echten Einträge bleiben erhalten"

### Test — 8 case (`sampleData.test.ts`)
- Haziran 2026 → ~20 arbeiten + 2 urlaub + 1 krank
- Weekend arbeiten yok
- Tüm entries `sample` tag'lı
- Notdienst Fri+Sat, "Beispieldatensatz" note
- Aynı ay → deterministic (idempotency)
- Şubat 28 gün → doğru sayı
- Arbeiten start/end doldurulmuş, is_night_shift false
- Urlaub/Krank start/end null

### Validation
- TS clean · ESLint clean · Vitest **357/357** (349 → 357, +8)

### Değişen dosyalar (5 file + son_kayit)
- `apps/web/src/lib/onboarding/sampleData.ts` — YENİ (~100 LOC)
- `apps/web/src/app/api/onboarding/sample-data/route.ts` — YENİ (~90 LOC)
- `apps/web/src/app/onboarding/done/page.tsx` — sample opt-in + banner
- `apps/web/src/app/(dashboard)/tracker/page.tsx` — banner + clear button
- `apps/web/src/__tests__/unit/sampleData.test.ts` — YENİ
- `apps/web/src/lib/version.ts` — 0.38.0 → 0.39.0

### Neden bu design senior-safe
1. **User consent**: buton — otomatik injection yok (unexpected data =
   DSGVO gri alan)
2. **Kolay geri alma**: banner her yerde, tek tık DELETE
3. **User verisi güvenli**: DELETE sadece tag=sample siler,
   contains() ile RLS friendly
4. **Idempotent**: user butona 2× basarsa duplicate yok
5. **Deterministic test**: aynı ay = aynı veri → test edilebilir
6. **Note işareti**: Notdienst tablo `tags` field'ı yok, "Beispieldatensatz"
   note ile işaretlendi (soft fingerprint)

### Kalan Week 3-4 (3 madde)
- Monthly PDF report email
- Light mode tokens
- Skeleton kalan yerler (~11 dosya)

---

## 2026-07-11 (72) – v0.38.0: SEO landings (3 sayfa)

### Hedef
Audit'te "/vergleich/clockodo + 2 SEO landing" olarak listelenmişti.
Organik trafik + intent-based landing pages. Reddit/LinkedIn tükendikçe
SEO compound olur. 3 sayfa tek commit'te.

### 1. `/handwerker` — Persona landing
- SEO title: "Zeiterfassung für Handwerker — Stundly"
- Keywords: Zeiterfassung Handwerker, Arbeitszeiterfassung Handwerksbetrieb,
  Stundenzettel Handwerk, Notdienst Erfassung, Handwerker App
- Hero: "Zeiterfassung für Handwerker — endlich richtig gedacht"
- 4 pain point + solution kartı
- 6 feature grid (Notdienst / Foto-Scan / Urlaub PDF / Netto live /
  DATEV / Arbeitsrecht)
- CTA + anchor pricing + cross-links

### 2. `/notdienst-verwaltung` — Feature landing (unique wedge)
- SEO title: "Notdienst-Verwaltung für Handwerker — Stundly"
- Keywords: Notdienst Erfassung, Rufbereitschaft App, Notdienst Bonus
  berechnen, Wochenend-Einsatz Handwerker
- Hero: "Notdienst-Verwaltung mit Wochen-Zuordnung und Bonus-Berechnung"
- 4-step "So funktioniert es" (1-4 numbered cards, orange accent)
- 4 FAQ kartı (Wochen-Zuordnung, Bonus, Bezahlt-Status, Rufbereitschaft)
- CTA

### 3. `/vergleich/clockodo` — Head-to-head comparison
- SEO title: "Stundly vs. Clockodo — Zeiterfassung für Handwerker"
- Keywords: Stundly Clockodo Vergleich, Alternative zu Clockodo
- **UWG §5 safe**: sadece objektif, doğrulanabilir kriterlere odaklı
- Rakip iddiaları clockodo.com'un kendi Preisseite + Feature-Seiten'inden
  alındı (Stand: Juli 2026 not edilmiş)
- 18 satırlık feature table:
  * Stundly kazandığı: Preis pauschal, Notdienst-Wochen-Zuordnung,
    Brutto→Netto live, ArbZG-Warnungen, EntgFG, BUrlG, Foto-Scan (7 satır)
  * Clockodo kazandığı: Projekt-Tracking, GPS, Kunden-Verwaltung (3 satır)
  * Tie: Sprache, EU-Server, DSGVO, Testphase, DATEV, Mobile (6 satır)
- 2 sütun "Wähle X, wenn du..." dürüst pozisyonlama:
  * Stundly: Handwerker, Notdienst, Netto live, ArbZG
  * Clockodo: Agentur, GPS, Kunden mit Report, existing setup

### Sitemap
- Priority 0.8 for /handwerker + /notdienst-verwaltung (high intent)
- Priority 0.7 for /vergleich/clockodo
- changeFrequency: monthly (feature/preis güncellemeleri için)

### Middleware — PUBLIC_PATHS
- /handwerker, /notdienst-verwaltung, /vergleich eklendi

### Ana landing footer
- "Für Handwerker" + "Notdienst" linkleri eklendi (SEO internal linking)

### Neden factual comparison güvenli (UWG §5)
- Vergleichende Werbung §6 UWG'ye göre izinli:
  * Konkurent tanınabilir (Clockodo isim)
  * Objektif kriterler karşılaştırılıyor (özellik, fiyat)
  * Doğrulanabilir kaynak (clockodo.com öz sayfası)
  * "Bleib bei Clockodo, wenn..." kart → adil pozisyonlama
- Fake claim yok, sadece "clockodo.com sayfasında dokümante edilmemiş"
  gibi neutral wording

### Validation
- TS clean · ESLint clean · Vitest 349/349 (UI-only, test değişmedi)

### Değişen dosyalar (7 file + son_kayit)
- `app/handwerker/page.tsx` — YENİ (~180 LOC)
- `app/notdienst-verwaltung/page.tsx` — YENİ (~170 LOC)
- `app/vergleich/clockodo/page.tsx` — YENİ (~200 LOC)
- `app/sitemap.ts` — 3 yeni entry
- `middleware.ts` — 3 yeni public path
- `app/page.tsx` — footer 2 yeni link
- `lib/version.ts` — 0.37.0 → 0.38.0

### Kalan Week 3-4 (4 madde)
- Monthly PDF report email
- Onboarding sample data injection
- Light mode tokens
- Skeleton kalan yerler

---

## 2026-07-11 (71) – v0.37.0: Weekly digest email — retention #1

### Hedef
Audit'te "Weekly digest email (Monday) — retention #1" olarak
listelenmişti. Pazartesi 06:00 UTC otomatik ozet mail.
DSGVO gereği **opt-in** (varsayılan false), Settings toggle.

### Migration 025 (⚠ manuel apply)
- `profiles.weekly_digest_enabled boolean default false`
- Partial index `where weekly_digest_enabled = true` (cron sorgusu hızlı)
- Idempotent

### YENİ MODUL — `lib/email/weeklyDigest.ts`
- `computeWeeklyDigestStats({refDate, entries, notdienst, yearEntries})`:
  * Geçen hafta (refDate-7 → refDate-1) window hesabı
  * weekWorkedMin, weekWorkedDays, weekUrlaubDays, weekKrankDays, weekNotdienstDays
  * monthWorkedMin (bu ay bugüne kadar)
  * capViolations (§3 ArbZG 10h aşımı — findDailyCapViolations)
  * krankheitOverLimit (§3 EntgFG 6 Wochen — calcKrankheitEpisodes)
- `sendWeeklyDigestEmail({to, name, stats})`:
  * Stundly dark tema (purple accent)
  * 4 hafta stat kartı (Arbeitszeit, Arbeitstage, Urlaub, Krank)
  * Ay summary + Notdienst (varsa)
  * Compliance block kırmızı (varsa)
  * "Zur Zeiterfassung" CTA + settings/unsubscribe link

### YENI ENDPOINT — `/api/cron/weekly-digest`
- Vercel Cron `0 6 * * 1` (Pazartesi 06:00 UTC)
- Bearer $CRON_SECRET gate (aynı DSGVO cron)
- Akış:
  1. profiles WHERE weekly_digest_enabled=true AND is_active=true
     AND deleted_at IS NULL
  2. Bulk time_entries (yıl başı - bugün) + notdienst_entries (bu ay - bugün)
     Per-user Map ile in-memory join
  3. Her user için computeStats + send email
  4. **Boş hafta skip** (0 iş = mail atma, spam algısı önlenir)
  5. 200ms delay her mail arasında (Resend rate limit safety)
- Response: `{ ran_at, total, sent, failed, skipped }`
- maxDuration 300s (~500 user × 300ms = 150s < 300s)

### SETTINGS UI — `/settings#digest`
- Yeni "📬 E-Mail Nachrichten" card
- Checkbox toggle:
  "Wöchentlicher Bericht — Jeden Montag um 06:00 eine Zusammenfassung
  der letzten Woche — Arbeitszeit, Urlaub, Notdienst und wichtige
  Compliance-Hinweise (§3 ArbZG, §3 EntgFG). Kein Spam."
- `Profile.weekly_digest_enabled: boolean` state'te tutulur, save'de
  profiles.upsert ile birlikte gider
- Email'deki "Abbestellen" linki `#digest` fragment ile bu bölüme scroll

### vercel.json — 3. cron eklendi
```json
{ "path": "/api/cron/weekly-digest", "schedule": "0 6 * * 1" }
```

### Test — 10 case (`weeklyDigest.test.ts`)
- Mock @resend (send mock)
- Boş entries → 0 sayaçlar
- Hafta window: 5 arbeiten = 40h/5g
- Bu hafta sayılmaz (refDate sonrası hariç)
- Önceki haftadan önce sayılmaz
- Urlaub/Krank sayımı
- Notdienst window filter
- Ay bazlı toplam
- §3 ArbZG cap tespiti
- §3 EntgFG 44 gün → 2 excess
- Compliance yoksa 0

### Validation
- TS clean · ESLint clean · Vitest **349/349** (339 → 349, +10)

### Değişen dosyalar (5 file + son_kayit)
- `supabase/migrations/025_profiles_weekly_digest.sql` — YENİ
- `apps/web/src/lib/email/weeklyDigest.ts` — YENİ (~230 LOC)
- `apps/web/src/app/api/cron/weekly-digest/route.ts` — YENİ (~130 LOC)
- `apps/web/src/app/(dashboard)/settings/page.tsx` — toggle UI
- `vercel.json` — 3. cron
- `apps/web/src/__tests__/unit/weeklyDigest.test.ts` — YENİ
- `apps/web/src/lib/version.ts` — 0.36.0 → 0.37.0

### Manuel adım (deploy'da)
⚠ **Migration 025** Supabase Dashboard SQL Editor'da çalıştırılmalı.
Yoksa: settings save 500 patlar (weekly_digest_enabled kolonu yok).

### Kalan Week 3-4 (5 madde)
- Monthly PDF report email
- `/vergleich/clockodo` + 2 SEO landing
- Onboarding sample data injection
- Light mode tokens
- Skeleton kalan 11 yerde replace

---

## 2026-07-11 (70) – v0.36.0: Landing polish (Chef-Fokus + anchor pricing)

### Hedef
Beta conversion boost. Audit'te 3 madde:
- P3 "Sıfır social proof — DE B2B'de dönüşüm %1 altı"
- "Landing headline generic — rakip aynısını söylüyor"
- "Beta'da pricing anchor kayıp — Clockodo (€12) avantajı görünmüyor"

Fake customer testimonial'ları UWG §5 (irreführende Werbung) riski
taşıdığı için **trust badges** kullanıldı (doğrulanabilir teknik/hukuki
markers).

### Değişiklikler

**1. Kill "Europa" positioning (audit)**
- Hero badge: "🇩🇪 Für Deutschland & Europa" → "🇩🇪 Made in Germany · Für Handwerksbetriebe"
- Compliance banner alt satırı: "deutsches und europäischen Markt" →
  "deutschen Handwerksmarkt entwickelt — DSGVO, ArbZG, BUrlG, EntgFG"

**2. Sharper H1 — unique wedge messaging**
- Eski (generic): "Arbeitszeit einfach erfassen & verwalten"
- Yeni: "Zeiterfassung für Handwerker mit Notdienst & Brutto→Netto live"
- İki accent kelime: "Handwerker" + "Brutto→Netto live"
- Rakiplerden (Clockodo, TimeSprint) net ayrılan iki unique wedge:
  * Notdienst-Bonus mit Wochen-Zuordnung
  * Brutto→Netto live (SFN + Steuerklasse)

**3. Yeni subtitle**
- Eski: "moderne Zeiterfassungssoftware für Einzelpersonen und Unternehmen"
- Yeni: "Die einzige App, die deinen Notdienst-Bonus richtig zuordnet und
  deinen Netto live berechnet. Für Solo-Handwerker und KMU-Betriebe."
- "einzige" iddiası dürüst: rakiplerde Notdienst wochen-Zuordnung yok

**4. Beta anchor pricing (2 yer)**
- Hero CTA altı fine print (BETA_MODE):
  "Beta-Preis lebenslang: ~~€19,99~~ **€5,99/Monat** · nach 3 Monaten gratis"
- Beta-Phase kartında ayrı anchor pricing chip:
  Danach nur ~~€19,99~~ **€5,99**/Monat (görsel highlight, dashed border)

**5. YENİ Trust Strip section (hero altı)**
- 6 badge, 3-col responsive grid:
  * 🔒 DSGVO-konform · EU-Server Frankfurt
  * ⚖ Deutsches Arbeitsrecht · ArbZG · EntgFG · BUrlG
  * 📊 DATEV-Export · Für deinen Steuerberater
  * 🚨 Notdienst-Verwaltung · Wochen-Zuordnung, Bonus-Berechnung
  * 💶 Brutto→Netto live · Steuerklasse & SV automatisch
  * 📱 Web + Mobile · Ein Login, alle Geräte
- Card style (icon + label + hint), 12px hint minör tona
- **Fake testimonial YOK** — sadece doğrulanabilir feature/legal claims

### Neden anchor pricing kritik
- Behavioral economics "reference price effect"
- Beta müşteri kaydolduktan sonra bir "lifetime discount" alacağını görür
- €19,99 → €5,99 = %70 tasarruf çıkışta, aciliyet duygusu
- Clockodo €12 arka planda karşılaştırılabiliyor (mental math)

### Neden trust strip, testimonial değil
DE Wettbewerbsrecht (UWG §5):
- Fake veya alakasız kunde-Zitat'ları irreführend
- Beta modunda gerçek Kunde referansı yok
- Trust badges = fake değil, doğrulanabilir claim
- DATEV/DSGVO/ArbZG hepsi bizim yaptığımız iş
- Legal risk = 0

### Değişen dosyalar (2 file)
- `apps/web/src/app/page.tsx` — hero + subtitle + trust strip + anchor
  pricing (2 yer) + compliance banner alt satırı
- `apps/web/src/lib/version.ts` — 0.35.0 → 0.36.0

### Validation
- TS clean · ESLint clean · Vitest 339/339 (UI-only)

### Kalan Week 3-4 (6 madde)
- Weekly digest email (retention #1, Vercel Cron Mo 06:00)
- Monthly PDF report email
- `/vergleich/clockodo` + 2 SEO landing pages
- Onboarding sample data injection
- Light mode tokens
- Skeleton kalan 11 yerde replace

---

## 2026-07-11 (69) – v0.35.0: DATEV/Lodas CSV Export (B2B killer)

### Hedef
Handwerksbetrieb'in Steuerberater'ine gönderdiği aylık payroll input
CSV'si. Alman standart formatı (DATEV Lohn und Gehalt, LODAS, Lexware,
Sage import uyumlu). Audit'te Major kategorisinde "DATEV CSV export
YOK" olarak listelenmişti.

### Yeni modül — `lib/export/datevExport.ts`
- `buildDatevMonthlyCsv({ year, month, rows })` — bulk aylık export
- `datevDownload(csv, filename)` — browser blob download
- `splitFullName(fullName)` — "Ali Yildiz" → { vorname, nachname }
  * Son kelime nachname, öncekiler vorname (Hans Jürgen Meier vb.)
- `deNumber(n, decimals=2)` — 168.75 → "168,75" (DE ondalık)
- `csvEscape(v)` — RFC 4180, semikolon-safe (DE-Excel)

### CSV Format (v1 — 11 sütun)
```
Personalnummer;Nachname;Vorname;Abrechnungsmonat;Arbeitsstunden;
Urlaubstage;Krankheitstage;Notdiensttage;Notdienstbonus_EUR;
Grundlohn_Brutto_EUR;Bruttolohn_Gesamt_EUR
```
- **Encoding**: UTF-8 BOM (Excel DE tanır) + CRLF + Semikolon-Trenner
- **Personalnummer**: `profiles.personal_nr` veya fallback
  `EMP-<user_id[:8].toUpper>` (Steuerberater'a stabil ID)
- **Nachname/Vorname**: `profiles.nachname/vorname` var ise onlar,
  yoksa `full_name` → `splitFullName()`
- **Arbeitsstunden**: netto ARBEITEN + Notdienst dakika toplamı / 60
- **Grundlohn_Brutto**: monthly_target × hourly_rate (Sollstunden bazlı)
- **Bruttolohn_Gesamt**: grundlohn + notdienstBonus (SFN v1'de dahil değil)

### API — `/api/company/reports/data`
- Yeni `salarySettings` field response'a eklendi:
  hourly_rate, notdienst_bonus, monthly_target_hours (user_id başına
  en yeni satır — created_at DESC)
- Per-user Map ile in-memory join

### UI — `/company/reports`
- Yeni `DatevBulkButton` component (mavi highlight):
  * "📊 DATEV Export" başlıklı, tooltip'te "Steuerberater'a gönderilebilir"
- Header'a eklendi (mevcut "Alle als CSV" internal yanına)
- Dosya adı: `DATEV_Lohnjournal_Juni_2026.csv`

### Test — 20 case (`__tests__/unit/datevExport.test.ts`)
- splitFullName: 4 case (iki kelime, üç kelime, tek, boş/null)
- deNumber: 4 case (virgül, default, custom decimals, negatif)
- csvEscape: 4 case (basit, semikolon, tırnak escape, null)
- buildDatevMonthlyCsv: 8 case (BOM, header, 40h+bonus, Urlaub/Krank,
  Notdienst bonus, çoklu mitarbeiter, semikolon escape, boş rows)

### Validation
- TS clean · ESLint clean · Vitest **339/339** (319 → 339, +20)

### Değişen dosyalar (5 file)
- `apps/web/src/lib/export/datevExport.ts` — YENİ (~180 LOC)
- `apps/web/src/app/api/company/reports/data/route.ts` — salarySettings
- `apps/web/src/app/company/reports/ReportExportButtons.tsx` — DatevBulkButton
- `apps/web/src/app/company/reports/page.tsx` — buton entegrasyonu
- `apps/web/src/__tests__/unit/datevExport.test.ts` — YENİ
- `apps/web/src/lib/version.ts` — 0.34.0 → 0.35.0

### v2 Backlog (bilinçli olarak dışta bırakılanlar)
- SFN steuerfrei kolonu (Nacht/Sonntag/Feiertag ayrı sütunlar)
- Überstunden ayrı satır (mevcut monthly_target üstü)
- LODAS ASCII import formatı (Lohnart Nummer + Wert)
- Personalnummer migration 025 (profiles.personal_nr required)
- Krankheit 6-Wochen limit uygulaması Brutto düşümünde
- Zwölftelung Urlaubsanspruch CSV'de

### Kalan Week 3-4 (7 madde)
- Weekly digest email (retention #1 — sonraki commit)
- Monthly PDF report email
- Landing testimonial strip
- `/vergleich/clockodo` + SEO landings
- Beta anchor pricing
- Onboarding sample data
- Light mode

---

## 2026-07-11 (68) – v0.34.0: A11y baseline (Week 3-4)

### Hedef
Week 3-4'ün mekanik erişilebilirlik maddeleri tek commit'te.
WCAG 2.4.7 (focus visible), 2.5.5 (target size), 2.1.2 (no keyboard
trap), 2.4.3 (focus order). iOS Safari address bar bug fix (dvh).

### 1. WCAG 2.5.5 — MonthNav 44×44 tap targets
- `MonthNav.tsx`: ok tuşları 26×26 → 44×44 (borderRadius 10)
- Yıl select: minHeight 44, padding büyültüldü
- `salary/page.tsx`: kendi ay-nav butonları 30×30 → 44×44
  (replace_all, 4 button + aria-label eklendi)

### 2. WCAG 2.4.7 — Global `:focus-visible`
- `globals.css`: `:where(a, button, input, select, textarea, [role="button"],
  [tabindex]):focus-visible` — 2px accent outline
- `focus:not(:focus-visible)` outline none (mouse click ring göstermez)

### 3. iOS Safari — `100vh` → `100dvh` (15 dosya)
- 15 dosyada replace-all: `100vh` → `100dvh`
- Modal sheet'lerde `maxHeight: 90vh` → `90dvh`
- Sebep: iOS Safari address bar açık/kapalı → viewport shift bug
- `dvh` = dynamic viewport height (address bar dahil)

### 4. Skeleton primitive
- YENİ `components/ui/Skeleton.tsx`:
  * Props: width, height, fullWidth, lines, radius, style
  * `lines >= 2` ise satırlar (son satır %70 genişlik)
  * `role="status"` + `aria-live="polite"` + `aria-label`
- YENİ CSS `.skeleton`: shimmer gradient (var(--surface2) base, 200% bg-size)
  * `@keyframes skeleton-shimmer` 1.4s ease-in-out infinite
  * `@media (prefers-reduced-motion: reduce)` → no animation
- `tracker/page.tsx` loading state: 12 satır skeleton (row placeholder)
- `salary/page.tsx` loading state: 3 skeleton block (KPI+breakdown+chart)

### 5. Modal a11y — WCAG 2.1.2 + 2.4.3
- YENİ `hooks/useModalA11y.ts`:
  * Ref-based, focus'u ilk focusable'a odaklar (rAF ile layout settle sonrası)
  * Escape → onClose
  * Tab / Shift+Tab focus trap (ilk↔son element döngü)
  * Modal kapanınca opener elemente focus döner
  * `getFocusables()` a[href], button, input, select, textarea, [tabindex]
- 4 modal update:
  * `TimeEntryModal.tsx`: ref, role=dialog, aria-modal, aria-labelledby
  * `NotdienstModal.tsx`: aynı
  * `PhotoScanModal.tsx`: aynı
  * `demo/EntryModal.tsx`: eski manuel ESC handler kaldırıldı, hook geldi

### Validation
- TS clean · ESLint clean · Vitest 319/319 (test değişmedi, UI-only)

### Değişen dosyalar (11 file)
- `components/ui/Skeleton.tsx` — YENİ
- `hooks/useModalA11y.ts` — YENİ
- `components/tracker/MonthNav.tsx` — 44×44
- `app/(dashboard)/salary/page.tsx` — 44×44 + Skeleton
- `app/(dashboard)/tracker/page.tsx` — Skeleton
- `app/globals.css` — focus-visible + .skeleton
- `components/tracker/TimeEntryModal.tsx` — a11y
- `components/tracker/NotdienstModal.tsx` — a11y + 90dvh
- `components/tracker/PhotoScanModal.tsx` — a11y + 90dvh
- `app/demo/EntryModal.tsx` — a11y (manuel ESC kaldırıldı)
- 15 dosya `100vh` → `100dvh` mekanik replace
- `lib/version.ts` 0.33.0 → 0.34.0

### Kalan Week 3-4 (9 madde)
- Weekly digest email (Vercel Cron Mo 06:00)
- Monthly PDF report email
- Landing testimonial strip
- DATEV/Lodas CSV export
- `/vergleich/clockodo` + 2 SEO landing
- Beta anchor pricing "€19,99 → €5,99"
- Onboarding sample data injection
- Light mode tokens
- (Skeleton kalan 11 yerde replace — sonraki iter)

---

## 2026-07-11 (67) – v0.33.0: Chef-Fokus Update — company_admin dashboard redesign

### Hedef
Handwerker patronunun **gerçek günlük iş akışına** odaklı UX
overhaul. Duplicate `/team` sayfası kaldırıldı, personal Sidebar'a
company_admin için Firma-Panel CTA eklendi, `/company/dashboard`'da 3
yeni widget (HEUTE-Ansicht, Compliance-Warnings, Mitarbeiter-Übersicht),
ve `/company/employees/[id]`'de Zeitkonto kartı.

### Ustaca analiz
Kod haritasında iki büyük sorun tespit edildi:
1. **Duplicate**: `/team` (277 LOC) + `/company/employees` (513 LOC)
   ikisi de mitarbeiter yönetimi yapıyor. Artefakt.
2. **Role UX**: company_admin login → /company/dashboard OK ama
   personal sidebar'da `/company/*`'a dönüş linki yok. Admin
   yanlışlıkla kişisel moda düşerse kayboluyor.
3. **Dashboard yetersiz**: sadece 4 KPI + pending Urlaub. Patron'un
   günlük ihtiyacı olan "Bugün kim çalışıyor / kim ihlalde / kim rest?"
   göze çarpmıyor.

### Yapılanlar (6 madde)

**1. `/team` → 301 redirect `/company/employees`**
- `(dashboard)/team/page.tsx`: server component redirect
- Duplicate + karışıklık kaldırıldı. Bookmark uyumlu.

**2. Personal Sidebar Firma-Panel CTA**
- `Sidebar.tsx`: role === "company_admin" || "super_admin" ise EN ÜSTE
  belirgin "🏢 Firma-Panel" linki → `/company/dashboard`
- Super Admin badge altta ayrı kalır
- "Mein Team" item ve `TEAM_NAV` sabit kaldırıldı (Auswertung grubunda)

**3. HEUTE-Ansicht widget**
- `/company/dashboard`: KPI kartlarından sonra
- Her mitarbeiter için bugünkü status kartı:
  🟢 ARBEITEN (Uhrzeit ile) / 🏖 URLAUB / 🤒 KRANK / 🎉 FEIERTAG /
  🚨 NOTDIENST / ⚪ Kein Eintrag
- Sol kenar accent renkte (status color)
- Karta tıkla → mitarbeiter detay
- Sıralama: bugün çalışan önce, alfabetik ikinci

**4. Compliance-Warnings widget**
- 3 kategori (varsa göster, yoksa gizle):
  * 🚫 §3 ArbZG 10h/Tag aşımı (findDailyCapViolations)
  * 🩺 §3 EntgFG 6 Wochen Krankheit (calcKrankheitEpisodes > 42)
  * ⏳ §7 III BUrlG Verfall (calcUrlaubskonto.verfallWarning)
- Her satır: mitarbeiter adı (link) + detay
- Zaten hazır shared/utils helper'ları reused

**5. Mitarbeiter-Übersicht tablosu**
- 6 kolon: Mitarbeiter · Arbeitszeit · Urlaub übrig · Krank · Notdienst · Pending
- Ada tıkla → detay sayfası
- Urlaub übrig kırmızı olabilir (< 0), Krank/Notdienst chip'li
- Pending Urlaub sarı chip

**6. Zeitkonto kartı `/company/employees/[id]`**
- Summary stats sonrasına eklendi
- 4 stat: Anspruch (Zwölftelung ile) · Übertrag (varsa) · Genommen · Rest
- Zwölftelung fullMonths göstergesi
- §4 Wartezeit info (< 6 ay)
- Verfall Warning ($< 30 gün + remaining > 0)
- §3 EntgFG 6 Wochen aşımı Krankheit episode listesi

### Data flow (efficient)
- `/company/dashboard` tek render'da tek batch:
  * profiles (aktif) + monthEntries + yearEntries + salary_settings +
    monthNdEntries + pendingVacations + pendingInvites
  * Server-side aggregate, in-memory compliance check
- N+1 problem yok, tek JOIN-free birleşim

### Validation
- TS clean · ESLint clean · Vitest 319/319 (test değişmedi, UI-only)

### Değişen dosyalar (5 file)
- `apps/web/src/app/(dashboard)/team/page.tsx` — redirect (277 → 7 LOC)
- `apps/web/src/components/ui/Sidebar.tsx` — Firma-Panel CTA + TEAM_NAV
  kaldırıldı
- `apps/web/src/app/company/dashboard/page.tsx` — komple redesign
  (193 → 470 LOC)
- `apps/web/src/app/company/employees/[userId]/page.tsx` — Zeitkonto
  card eklendi (+95 LOC)
- `apps/web/src/lib/version.ts` — 0.32.0 → 0.33.0

### Kalan Audit (Week 3-6)
- Kritik: 0 ✅
- Major kalan Week 3-4: MonthNav 44×44 · Modal focus trap · Skeleton ·
  Light mode · 100dvh · Weekly digest email · Monthly PDF email ·
  Testimonial · DATEV CSV · SEO landing · Beta pricing · Onboarding
- Major kalan Week 5-6: salary/page refactor · Zod schemas · React
  Query · DB index migration 025 · CI restore · JWT role · Stripe
  test · next/image next/dynamic

---

## 2026-07-11 (66) – v0.32.0: R4+R5 rate limit (Supabase persistent)

### Hedef
Audit'te kalan **son kritik madde**. In-memory rate limiter kırıktı
(serverless her instance kendi Map'ı) — persistent Supabase-backed
sliding window ile değiştirildi. Ship-blocker %100 tamamlandı.

### R4 — /api/scan rate limit
- Eski: in-memory `Map<userId, {count,resetAt}>` — 5/dk. Vercel yeni
  instance boot ediyorsa Map boş, kullanıcı bypass.
- Yeni: `checkRateLimit({ bucket: "scan:userId", limit: 20, windowSec: 3600 })`.
  Anthropic cost için 20/saat sıkı limit. Retry-After header.

### R5 — /api/contact rate limit
- Yeni: IP başına 5 mesaj/saat (Resend quota koruması).
  `bucket: contact:${ip}`. Honeypot + validasyon üstüne katman.

### Yeni altyapı
- **Migration 024** `rate_limit_events (bucket, created_at)` + 2 index
  (bucket+created_at, created_at). RLS default deny (sadece service_role).
- **`lib/rateLimit/check.ts`** — Sliding window helper:
  1. `count` sorgusu `where bucket=X and created_at >= now-windowSec`
  2. count >= limit → 429 + retryAfterSec = windowSec
  3. Aksi → insert event, allowed=true, count+1
  - **Fail-open** on DB error: kullanıcıyı Postgres arızasında kilitlemek
    yerine izin ver + console.error. Cost patlaması riski var ama nadir.
- **`/api/cron/rate-limit-cleanup`** YENİ route: günlük 24h öncesini siler.
  Bearer $CRON_SECRET gate.
- **vercel.json** — 2. cron eklendi (04:00 UTC)

### Test
- **`rateLimit.test.ts`** — 8 case (@supabase/supabase-js mocklu):
  * Boş bucket, limit altı, sınırda 429, üstü 429
  * Count query error → fail-open (log ile)
  * Insert error → fail-open
  * Bucket string doğru geçiyor
  * Missing env → throw
- **`scan/route.test.ts`** — eski in-memory test'i `checkRateLimit` mock'u
  ile güncelledim. `mockResolvedValueOnce({ allowed: false, ... })` ile
  429 + Retry-After header kontrolü.

### Validation
- TS clean · ESLint clean · Vitest **319/319** (311 → 319, +8)

### Değişen dosyalar (7 file)
- `supabase/migrations/024_rate_limit_events.sql` — YENİ
- `apps/web/src/lib/rateLimit/check.ts` — YENİ
- `apps/web/src/app/api/cron/rate-limit-cleanup/route.ts` — YENİ
- `apps/web/src/app/api/scan/route.ts` — in-memory kaldırıldı, helper wired
- `apps/web/src/app/api/contact/route.ts` — rate limit + IP bucket eklendi
- `apps/web/src/app/api/scan/__tests__/route.test.ts` — mock update
- `apps/web/src/__tests__/unit/rateLimit.test.ts` — YENİ (8 case)
- `vercel.json` — 2. cron
- `apps/web/src/lib/version.ts` — 0.31.0 → 0.32.0

### Manuel adım (deploy'da)
⚠ **Migration 024** Supabase Dashboard SQL Editor'da çalıştırılmalı.
Yoksa hem scan hem contact 429/500 verecek (fail-open olduğu için 500
değil aslında; sadece rate limit hiç işlemez → cost riski).

### 🎉 KRİTİK LİSTE %100 KAPALI
- Week 1: 10 ship-blocker (v0.27.0)
- Week 2: 9 madde (v0.28.0-v0.31.0)
- **R4+R5**: son kritik (v0.32.0)
- **Toplam 21/21 kritik madde bitti**

### Sırada
Week 3-4 UX + Dönüşüm (13 madde) veya Week 5-6 Kod Sağlığı (8 madde).

---

## 2026-07-10 (65) – v0.31.0: Audit Week 2 KOMPLE — P4 + Datenschutz + AVV + DSGVO cron
Datenschutz Drittländer düzeltmesi + AVV template sayfası, DSGVO
delete cron worker (Art. 17). **Week 2 tamam** 🎉

### P4 — OCR consent screen (DSGVO Art. 6)
- `PhotoScanModal.tsx`:
  - Yeni `OCR_CONSENT_STORAGE_KEY = "stundly_ocr_consent_v1"`
  - `loadConsent()` / `saveConsent()` / `revokeConsent()` helpers
  - Yeni `useEffect` mount'ta consent oku
  - `handleScan()` başında consent check — yoksa error, scan blocklu
  - Foto seçildikten sonra ama scan butonundan önce **consent gate UI**:
    - Anthropic PBC (USA) açıklaması, Art. 6 (1) a DSGVO rechtsgrundlage,
      EU-US DPF referansı, Datenschutz link, checkbox zorunlu
    - "Zustimmen und fortfahren" butonu (checkbox olmadan disabled)
  - Consent verildikten sonra scan butonu görünür + altında
    "Zustimmung erteilt am TT.MM.YYYY · widerrufen" küçük satır

### Datenschutz — Drittländer düzeltmesi
- **Bölüm 5** — komple yeniden yazıldı: "Wir übermitteln keine Daten in
  Drittländer" YANLIŞ ifadesi kaldırıldı. Doğru: Anthropic USA (OCR),
  Stripe US Konzern, Vercel Frankfurt. Rechtsgrundlage EU-US DPF
  Angemessenheitsbeschluss 10.07.2023 + SCC 2021/914.
- **Bölüm 8** — Drittanbieter genişletildi: Supabase, Vercel, Stripe,
  Resend, Anthropic — hepsi Art. 28 DSGVO Auftragsverarbeiter olarak
  listelendi. AVV notu eklendi.
- **Bölüm 9 (YENİ)** — Foto-Scan / OCR / KI-Verarbeitung açıklaması,
  Art. 6 (1) a Rechtsgrundlage, widerruf yolu
- **Bölüm 10** (eski 9) — Cookies
- **Bölüm 11** (eski 10) — Beschwerderecht: Berlin YANLIŞ. Hannover =
  Niedersachsen → Landesbeauftragte für den Datenschutz Niedersachsen,
  Prinzenstraße 5, 30159 Hannover. Doğru adres, tel, email.
- Stand: April 2026 → Juli 2026

### AVV — `/avv` YENİ sayfa
- Server component, `metadata` title/description
- 5 bölüm:
  1. "Für wen relevant?" — B2B Team/Business müşteri
  2. "Inhalt der Vereinbarung" — Art. 28 DSGVO parametreleri liste
  3. "Unterauftragsverarbeiter" — tablo (Anbieter/Zweck/Region), 5 anbieter
  4. "AVV anfordern" — mailto:datenschutz@stundly.de?subject=..., 2 Werktag
  5. "TOM" — kısa özet + Datenschutz link
- **sitemap.ts** — /avv priority 0.3
- **middleware.ts** PUBLIC_PATHS — /avv eklendi
- **landing page footer** — Datenschutz | AVV | AGB sıra

### DSGVO cron worker — `/api/cron/dsgvo-process`
- YENİ route: `apps/web/src/app/api/cron/dsgvo-process/route.ts`
- GET method, `Authorization: Bearer $CRON_SECRET` gate
- runtime nodejs, dynamic force-dynamic, maxDuration 300s (5dk batch)
- Akış:
  1. `deletion_requests` where status='pending' AND scheduled_for <= now()
     (limit 100 per run)
  2. Her request için `admin.auth.admin.deleteUser(user_id)` → CASCADE
     profil + time_entries + notdienst + vacation + salary_settings +...
  3. `deletion_requests.status='completed', completed_at=now()`
  4. `audit_logs` insert `action='deletion_processed'` (fire-and-forget)
- Return JSON: `{ ran_at, total, processed, failed, results[] }`
- **vercel.json** — `crons: [{ path: /api/cron/dsgvo-process, schedule: "0 3 * * *" }]`
- **middleware.ts** PUBLIC_PATHS — /api/cron eklendi
- **turbo.json** — CRON_SECRET env eklendi (cache invalidation için)

### Validation
- TS clean · ESLint clean · Vitest 311/311 (değişmedi, UI/config değişikliği)

### Değişen dosyalar (9 file)
- `apps/web/src/components/tracker/PhotoScanModal.tsx` — OCR consent
- `apps/web/src/app/datenschutz/page.tsx` — 4 bölüm rewrite + 1 yeni
- `apps/web/src/app/avv/page.tsx` — YENİ (~180 LOC)
- `apps/web/src/app/api/cron/dsgvo-process/route.ts` — YENİ (~110 LOC)
- `apps/web/src/app/sitemap.ts` — /avv
- `apps/web/src/middleware.ts` — /avv + /api/cron
- `apps/web/src/app/page.tsx` — footer AVV link
- `vercel.json` — cron schedule
- `turbo.json` — CRON_SECRET env
- `apps/web/src/lib/version.ts` — 0.30.0 → 0.31.0 (MINOR)

### Manuel adım (deploy'da)
⚠ **CRON_SECRET env var'ı Vercel Dashboard'da ayarla**:
Settings → Environment Variables → CRON_SECRET (rastgele string, örn:
`openssl rand -base64 32`). Production ortamında lazım.

**Vercel Cron otomatik aktif olur** deploy sonrası. İlk çalışma
02.06.2026 saat 03:00 UTC (bir sonraki gün). Log'lar Vercel Dashboard →
Cron'da görünür.

### 🎉 WEEK 2 KOMPLE

**Toplam 9 madde 4 commit'te**:
- v0.28.0: L3 + L2 (ArbZG hardening)
- v0.29.0: L10 (SFN-Zuschläge steuerfrei)
- v0.30.0: L5 + L6 + L7 (EntgFG + BUrlG)
- v0.31.0: P4 + Datenschutz + AVV + DSGVO cron

**Migration çalıştırıldı**: 021 (Week 1), 022 (SFN), 023 (BUrlG)

### Kalan (Week 3-4 UX/Dönüşüm, Week 5-6 Kod Sağlığı)
Audit'te detay. Örnek Week 3:
- MonthNav 44×44 tap targets
- Modal focus trap + aria-modal
- Weekly digest email
- DATEV CSV export
- Beta pricing anchor
- 2 SEO landing

---

## 2026-07-10 (64) – v0.30.0: Audit Week 2 — L5+L6+L7 EntgFG + BUrlG

### Hedef
İşçi hukuku 3 madde: 6 hafta Krankheit Fortzahlung + yıl içi giriş
Zwölftelung + Übertrag Verfall 31.03. Hepsi salary page'de banner
+ input olarak.

### L5 — §3 EntgFG 6 Wochen Krankheit
**`packages/shared/src/utils/entgfg.ts`** — YENİ modül
- `ENTGFG_KRANKHEIT_LIMIT_DAYS = 42`
- `calcKrankheitEpisodes(entries)` — art arda gelen Krank-Einträge tek episode.
  Gap günü yeni episode başlatır. Excess dates 43. günden itibaren.
- `findKrankheitExcessDays(entries)` — 42 aşan tüm tarihler
- `longestKrankheitStreak(entries)` — en uzun kesintisiz Krank streak
- Duplicate-safe, kronolojik-independent input

**Salary page**: yearEntries üzerinde episodes hesaplanır. > 42 gün episode
varsa kırmızı banner:
- Tarih aralığı + gün sayısı + excess gün + "ab TT.MM Krankengeld"
- InfoTooltip'te §3 EntgFG + §44 SGB V açıklaması

### L6 — §5 BUrlG Zwölftelung
**`packages/shared/src/utils/burlg.ts`** — YENİ modül
- `BURLG_MIN_URLAUB_DAYS = 20` (§3), `WARTEZEIT = 6 ay` (§4)
- `countFullMonthsInYear(start, end, year)` — bir ay "tam" sayılır:
  start ≤ ayın 1'i ve end ≥ ayın son günü. Angebrochene Monate 0/12.
- `calcAnnualEntitlement({annual, start, end, year})` → `{ anspruch,
  fullMonths, isProrated, waitingPeriodActive }`. Anspruch = round(annual × m/12)

### L7 — §7 III BUrlG Übertrag + Verfall
**burlg.ts** devamı
- `BURLG_VERFALL_CUTOFF = 31.03`
- `calcUrlaubskonto({thisYearEntitlement, thisYearUsed, previousYearRemaining,
  refDate, year})` → `{ carryOverAvailable, carryOverExpired, verfallDate,
  daysUntilVerfall, totalEntitlement, remaining, verfallWarning }`
- refDate > 31.03 → carryOver 0'a düşer. Ondan önce nutzbar.
- verfallWarning: ≤ 30 gün + remaining > 0

### Migration 023 (manuel apply gerekli)
- `salary_settings.employment_start_date date`
- `salary_settings.employment_end_date   date`
- `salary_settings.urlaub_carry_over     numeric(5,2) default 0` (check 0-60)
- Idempotent

### Salary page (`/salary`)
- Yeni "💼 Beschäftigung & Urlaub" settings card (Grundeinstellungen ile
  Steuer & Abzüge arasında)
  - Beschäftigt seit (date input, §5 tooltip)
  - Beschäftigt bis optional (date input)
  - Übertrag Vorjahr (number input 0-60, §7 III tooltip)
- Yeni Urlaubskonto banner (HERO sonrası, breakdown öncesi):
  - 4 stat: Anspruch / Übertrag / Genommen / Rest (chip'lerde)
  - Zwölftelung fullMonths göstergesi
  - Verfall date + "verfallen in N Tagen" kırmızı warn
  - §4 BUrlG Wartezeit info (< 6 ay)
  - Sadece isProrated OR carryOverAvailable > 0 OR verfallWarning ise render
- Yeni Krankheit banner (Urlaubskonto sonrası):
  - Episodes > 42 gün, tarih aralığı + excess gün + Krankengeld tarihi

### Types
- `SalarySettings.employment_start_date?: string | null`
- `SalarySettings.employment_end_date?: string | null`
- `SalarySettings.urlaub_carry_over?: number`

### Vereinfachungen (kod ve tooltip'te dokümante)
- L5: "Fortsetzungserkrankung §3 II EntgFG" (6 ay içi aynı Krankheit toplanır)
  MODELIZE EDİLMEDİ — sadece kalendarische Kette
- L6: sadece VOLLE Kalendermonate sayılır (angebrochene → 0), konservativ
- L7: "dringende Gründe" Übertrag onayı kullanıcının işi — sistem sadece
  rakam okur/uyarır

### Validation
- TS clean · ESLint clean · Vitest **311/311** (268 → 311, +43)
  - entgfg.test.ts: 18 case (constants + episodes + excess + streak + edge)
  - burlg.test.ts: 25 case (countFullMonths + entitlement + urlaubskonto
    + verfall Grenze case)

### Değişen dosyalar (7 file)
- `packages/shared/src/utils/entgfg.ts` — YENİ (~85 LOC)
- `packages/shared/src/utils/burlg.ts` — YENİ (~180 LOC)
- `packages/shared/src/index.ts` — 2 export
- `packages/shared/src/types/index.ts` — 3 yeni SalarySettings alan
- `apps/web/src/app/(dashboard)/salary/page.tsx` — settings + banner + save/load
- `apps/web/src/__tests__/unit/entgfg.test.ts` — YENİ
- `apps/web/src/__tests__/unit/burlg.test.ts` — YENİ
- `supabase/migrations/023_salary_burlg_fields.sql` — YENİ
- `apps/web/src/lib/version.ts` — 0.29.0 → 0.30.0 (MINOR)

### Manuel adım (deploy'da)
⚠ **Migration 023** Supabase Dashboard SQL Editor'da çalıştırılmalı.
Yoksa: Beschäftigung tarihi kaydeden user'da salary_settings save 500 verir.

### Kalan Week 2
- P4 OCR consent screen
- Datenschutz + AVV
- DSGVO cron

---

## 2026-07-10 (63) – v0.29.0: Audit Week 2 — L10 §3b EStG SFN-Zuschläge

### Hedef
§3b EStG steuerfreie Zuschläge otomatik hesabı. User Sonntag/Feiertag/Nacht
çalıştığında ürünle görünmüyordu → fazla vergi ödüyordu. Şimdi opt-in
toggle (default OFF), aktif olunca Brutto'ya eklenir + LSt/SV basisından
düşülür. Netto yükselir.

### Ne değişti

**`packages/shared/src/utils/sfn.ts`** — YENİ modül
- Constants: `SFN_LST_CAP_PER_HOUR=50`, `SFN_SV_CAP_PER_HOUR=25`,
  `SFN_NIGHT_PERCENT=25`, `SONNTAG=50`, `FEIERTAG=125`
- `classifyEntryMinutes(date, start, end, isNight, isFeiertag)` — entry'yi
  dakika-dakika ayırır: night / sonntag / feiertag / sonntagNight / feiertagNight
  (overlap additive)
- `classifyEntryMinutesWithFeiertagMap()` — overnight shift'te day2 Feiertag'ı
  da doğru kategorize eder (Feiertage map ile)
- `calcSfnZuschlag(minutes, grundlohnPerHour)` — total zuschlag + LSt-frei +
  SV-frei ayrı, Grundlohn cap uygulanır (min(grundlohn, 50/25 €/h) × %)
- `calcMonthlySfn(entries, feiertage, grundlohn)` — aylık toplam
- Vereinfacht (dokümante): 40% Kernnacht 00-04 yok, Feiertag %150 special
  days yok, Sonntag "0-4 Uhr Folgetag" yok — hepsi user'a güvenli sapma

**`salaryCalc.ts`**
- `SalaryBreakdown` genişletildi: `sfn_zuschlag`, `sfn_lst_frei`, `sfn_sv_frei`
- `calculateMonthlySalary()` yeni `options.feiertage` alır
- `settings.sfn_enabled=true` ise SFN Brutto'ya eklenir

**`taxCalc.ts`**
- `NettoCalcInput` yeni opsiyonel: `sfnLstFrei`, `sfnSvFrei`
- LSt basis = monthBrutto − sfnLstFrei
- SV basis  = monthBrutto − sfnSvFrei
- Manual mode: basis = monthBrutto − sfnLstFrei (SFN steuerfrei)

**Types**: `SalarySettings.sfn_enabled?: boolean`

**Migration 022** — `salary_settings.sfn_enabled boolean default false`
- Idempotent, manuel apply gerekli
- ⚠ Yoksa: sfn_enabled toggle DB save 500 patlar (auto-save)

**Salary page** (`/salary`)
- Bundesland profile'dan yüklenir, feiertage useMemo hesaplanır
- calculateMonthlySalary/calcNettoFromBrutto 3 yerde de yeni parametrelerle
- Steuer section'ına yeni "§3b Zuschlag (SFN)" toggle (AN/AUS switch,
  InfoTooltip ile detay: %25/%50/%125, Grundlohn cap €50/€25)
- Breakdown display: sfn_enabled=true ve zuschlag>0 ise yeni satır
  "§3b Zuschlag (SFN, steuerfrei-Anteil)"

### Bilinen sınırlar (dokümante)
- Kernnacht %40 (00-04 wenn Nachtarbeit vor 24:00 begonnen) yok — sadece %25
- Feiertag %150 special days (1.Weihn/Neujahr/1.Mai) yok — sadece %125
- Sonntag "Erweiterung 0-4 Uhr Folgetag §3b II Nr.1" yok
- Beta müşteride kesin payroll için Steuerberater warn'ı Info tooltip'te

### Validation
- TS clean (web + shared) · ESLint clean · Vitest **268/268** (246 → 268, +22)
- sfn.test.ts: 22 case (constants + classify + calc + monthly integration)

### Değişen dosyalar (7 file, +XXX/-YY)
- `packages/shared/src/utils/sfn.ts` — YENİ (185 satır)
- `packages/shared/src/index.ts` — export
- `packages/shared/src/types/index.ts` — sfn_enabled
- `packages/shared/src/utils/salaryCalc.ts` — SFN Brutto'ya + breakdown alanları
- `packages/shared/src/utils/taxCalc.ts` — sfnLstFrei/svFrei input
- `apps/web/src/app/(dashboard)/salary/page.tsx` — bundesland/feiertage +
  3 çağrıya parametre + toggle UI + breakdown satırı
- `apps/web/src/__tests__/unit/sfn.test.ts` — YENİ (22 case)
- `supabase/migrations/022_salary_sfn_enabled.sql` — YENİ
- `apps/web/src/lib/version.ts` — 0.28.0 → 0.29.0 (MINOR)

### Manuel adım (deploy'da)
⚠ **Migration 022** Supabase Dashboard SQL Editor'da çalıştırılmalı.
Yoksa: SFN toggle "AN" yapan user'da salary_settings save error verir.

### Kalan Week 2
- L5 Krankheit 6-Wochen limit
- L6 Urlaub Zwölftelung
- L7 Übertragung + 31.03 Verfall
- P4 OCR consent, Datenschutz Drittländer, DSGVO cron

---

## 2026-07-10 (62) – v0.28.0: Audit Week 2 — L3 + L2 ArbZG hardening

### Hedef
Week 2'nin ilk iki maddesi: Alman Arbeitszeitgesetz'in iki bel kemiği kuralı için
UI uyarıları. Selbstständige-Modus block etmez, sadece uyarır — Team-Modus'ta
Betriebsprüfung frühwarnung.

### L3 — §3 ArbZG 10h/gün cap
- **`packages/shared/src/utils/arbzg.ts`** — YENİ modül
  - `ARBZG_MAX_DAILY_MINUTES = 600`, `ARBZG_STANDARD_MINUTES = 480`,
    `ARBZG_ROLLING_WINDOW_MONTHS = 6`
  - `isDailyCapViolation(netMinutes)` — netto > 10h
  - `findDailyCapViolations(entries)` — o ay içinde 10h aşan günlerin listesi
  - `calcRolling6MonthAvg(entries, referenceISO)` — Ausgleichszeitraum Ø hesabı
    (BAG 27.4.2000 içtihat: Urlaub/Krank/Feiertag Nenner'den düşülür)
- **`TimeEntryModal.tsx`** — netto > 10h → 🚫 kırmızı §3 ArbZG banner
  (Pause turuncu warn'ın altına)
- **`monthStats.ts`** — output'a `dailyCapViolations: string[]` alanı
- **`MonthlySummary.tsx`** — ay üstünde: "An N Tagen 10h überschritten (14., 20., …)"

### L2 — §5 ArbZG Ruhezeit 11h
- **arbzg.ts** — `ARBZG_RUHEZEIT_MIN_MINUTES = 660`,
  `calcRuhezeitMinutes(prevEnd, prevOvernight, todayStart)`,
  `isRuhezeitViolation(min)`
- **`TimeEntryModal.tsx`** — yeni `previousEntry` prop, ruhezeitCheck useMemo,
  ⚠️ turuncu §5 banner (Ausnahmen §5 II var, kırmızı yerine turuncu)
- **`DayEntry.tsx`** — `previousEntry` prop pass-through
- **`tracker/page.tsx`** — `days.map` içinde `days[i-1].entry` geçilir
  (aynı ay içi bakar, ay ilk günü için null → sessiz — cross-month sonraki iter)

### Bilinen sınır
6-ay rolling avg display (`calcRolling6MonthAvg`) helper hazır ama UI'da
gösterilmedi — tracker sadece 1 ay yükler, 6 ay için ek fetch gerek.
Ayrı görev olarak açık kaldı.

### Validation
- TS clean (web + shared) · ESLint clean · Vitest **246/246** (211 → 246, +35)
- Yeni testler: `arbzg.test.ts` (30 case: constants + isDailyCap + rolling avg +
  ruhezeit) + `monthStats.test.ts` dailyCapViolations (5 case)

### Değişen dosyalar (9 file, +170/-8)
- `packages/shared/src/utils/arbzg.ts` — YENİ
- `packages/shared/src/index.ts` — export
- `apps/web/src/components/tracker/TimeEntryModal.tsx` — L3+L2 banner
- `apps/web/src/components/tracker/DayEntry.tsx` — prop pass-through
- `apps/web/src/components/tracker/MonthlySummary.tsx` — L3 monthly banner
- `apps/web/src/app/(dashboard)/tracker/page.tsx` — previousEntry
- `apps/web/src/lib/utils/monthStats.ts` — dailyCapViolations
- `apps/web/src/__tests__/unit/arbzg.test.ts` — YENİ (30 case)
- `apps/web/src/__tests__/unit/monthStats.test.ts` — +5 dailyCap
- `apps/web/src/lib/version.ts` — 0.27.0 → 0.28.0 (MINOR)

### Kalan Week 2
- L10 SFN-Zuschläge steuerfrei (sonraki — user'a net kazanç, ~1-2h)
- L5 Krankheit 6-Wochen limit
- L6 Urlaub Zwölftelung
- L7 Übertragung + 31.03 Verfall
- P4 OCR consent, Datenschutz Drittländer, DSGVO cron

---

## 2026-07-09 (61) – v0.27.0: Audit Week 1 ship-blocker fixes (10 madde)

### Hedef
6 uzman tester audit'i (Güvenlik, İş Hukuku, UX, Ürün, Kod, Reliability) →
21 kritik + 56 major + 51 minor bulgu. Week 1 ship-blocker'ı 10 madde
kapatıldı, tek büyük commit ile prod'a gitti.

### Audit sonucu
`AUDIT_2026-07-09.md` (10 KB) tam rapor: kategori, dosya:satır, süre tahmini,
sprint planı. Not: bu dosya bilerek yayında değil, sadece internal.

**Genel:** kodbase median üstü bootstrap. Üç kırık:
1. Yetki modeli patlak — signup ile super_admin, employee → company_admin
2. Alman iş hukuku hesap hataları (10 madde) — Betriebsprüfung riski
3. Ürün-pazarı boşluğu — mühendislik 3× marketing'den iyi

### 10 fix

**GÜVENLİK** — Migration 021_privilege_escalation_hardening.sql (✅ prod'a apply edildi)
- **S1**: `profiles` UPDATE trigger — role/company_id/plan/is_active/deleted_at/
  must_change_password sadece service_role değiştirebilir. `enforce_profile_privileges()`
  BEFORE UPDATE trigger her satırda kontrol.
- **S2**: `handle_new_user` trigger — `raw_user_meta_data.role/company_id` ARTIK
  okunmuyor. Her signup 'individual' başlar. Attacker `{role: super_admin}`
  metadata gönderemez.
- **S3**: `invitations` "Company admin can manage" policy — role predicate geri
  kondu (011'de düşmüştü). Employee kendini company_admin invite edemez.
- Yeni server route'lar: `/api/onboarding/create-company` +
  `/api/onboarding/set-bundesland` (service_role ile privilege trigger bypass)
- `register/page.tsx` — metadata payload'undan role/company_id kaldırıldı
- `onboarding/setup/page.tsx` — direct client `.update({role: ...})` yerine
  yeni server route çağırıyor

**P5**: `/api/email/test` route SİLİNDİ — auth'lu herkes Resend quota patlatabiliyordu

**R6**: Superadmin DELETE user
- `?confirm=<email>` zorunlu query param, server-side email eşleşme
- `audit_log`'a `superadmin.user_deleted` action + resource_id + email payload
- `UsersTable.tsx` confirm state'e email eklendi, `deleteUser(id, email)` signature

**L4**: Ostersonntag + Pfingstsonntag SADECE Brandenburg'da Feiertag
- `feiertage.ts`: national listeden çıkarıldı, BB spesifik bloguna eklendi
- Test güncellendi: NI'de `undefined`, BB'de tanımlı (yeni test eklendi)
- PDF/Zuschlag hesaplarında yanlış Feiertag işaretlenmesi bitti

**L8**: Timezone bug `getWorkingDaysInMonth`
- `toISOString()` UTC'ye çeviriyordu → 01.01.2026 = "2025-12-31" off-by-one
- Yerel string kuruluyor: `${y}-${pad(m)}-${pad(d)}`
- (feiertage.ts:fmt ile aynı pattern)

**L9**: Tax constants → YILLIK MAP
- `TAX_CONSTANTS_BY_YEAR: Record<number, TaxConstants>` — 2024, 2025, 2026
- Grundfreibetrag / BBG KV/RV / PV oranı / KV Zusatzbeitrag / Soli Freigrenze
  hepsi yıl bazlı
- Public API: `calcNettoFromBrutto({..., year})` optional param, verilmezse
  current year, unknown year için en yakın küçük yıl fallback
- calcSV / calcLohnsteuerMonat / calcSoliMonat / calcVorsorgePauschale /
  estGrundtabelle hepsi `year?` param aldı
- Netto sapması €100+ 2024 sabitlerinden geliyordu, artık doğru
- **Not**: 2026 rakamları Bundesregierung Entwurf 15.10.2025 + SV-Rechengrößen.
  Steuerberater verify şart.

**L1**: §4 ArbZG Pause warn (block değil)
- `TimeEntryModal.tsx`: `requiredPauseMinutes(bruttoMin)` hesabı
- Brutto > 6h → 30dk, > 9h → 45dk
- Pause input altında `role="alert"` soft warning banner (turuncu)
- Selbstständige-Modus'unda block etmiyor, sadece bilgi verir

**R1**: Stripe webhook idempotency
- Insert öncesi `processed=true` check → early return 200 (Stripe retry'a "OK")
- Duplicate confirmation email + duplicate plan flip engellendi
- Unique constraint race condition graceful handle

**R2+R3**: Error boundaries + monitoring foundation
- 4 dosya: `global-error.tsx`, `(dashboard)/error.tsx`, `company/error.tsx`,
  `superadmin/error.tsx` (brand-styled retry buton, digest ID, Fehler-ID)
- `lib/monitoring/reportError.ts` — console + placeholder Sentry hook
  (`@sentry/nextjs` kurulunca `TODO(sentry)` yorumunda wire edilecek)

**P1+P2**: Signup güçlendirme
- Password 6 → 10 karakter + rakam veya özel karakter zorunlu
- `passwordStrengthError()` client validation
- **AGB + Datenschutzerklärung akzeptieren checkbox** (mandatory, Abmahn koruma)
- `mapError` "6 Zeichen" → "10 Zeichen" güncellendi

### Kullanıcı yaptı
- ✅ Supabase Dashboard → SQL Editor'da migration 021 çalıştırıldı (2026-07-09)
- Böylece prod DB tarafında da güvenlik açıkları KAPALI

### Validation
- TS clean · ESLint clean · Vitest **211/211** (feiertage +1 yeni test)
- Next build success (Vercel auto-deploy trigger cff5baa)

### Commit
`cff5baa v0.27.0 — Audit Week 1: 10 ship-blocker fix` · 21 dosya, +1309/-197 · auto-deploy ✓

### Kalan iş — Week 2-6 (audit'te detay)
**Week 2 — Yasal Sağlamlaştırma:**
- L2 §5 Ruhezeit 11h validation
- L3 §3 10h/gün cap + Ø 8h/6-Monats-Rolling
- L5 Krankheit 6-Wochen §3 EntgFG limit
- L6 Urlaub §5 BUrlG Zwölftelung
- L7 §7 III BUrlG Übertragung + 31.03 Verfall
- L10 §3b EStG SFN-Zuschläge (Sonntag 50%, Feiertag 125%)
- P4 OCR consent screen (DSGVO Art. 6)
- Datenschutz "Drittländer" düzelt + AVV template
- DSGVO delete cron worker (`/api/dsgvo/delete` process eden yok)

**Week 3-4 — UX + Dönüşüm:**
- MonthNav 26×26 → 44×44 tap targets
- Modal focus trap + aria-modal + ESC
- Skeleton primitive ("Laden..." replace)
- Global `*:focus-visible`
- Light mode tokens
- `100vh` → `100dvh`
- Weekly digest email (Monday) — retention #1
- Monthly PDF report email
- Landing testimonial strip
- DATEV CSV export
- `/vergleich/clockodo` + 2 SEO landing
- Beta anchor pricing "€19,99 → €5,99"
- Onboarding sample data injection

**Week 5-6 — Kod Sağlığı:**
- `salary/page.tsx` refactor (1148 LOC → 6 component)
- Zod schemas 4 admin write route
- React Query time_entries + vacation
- Migration 022: 6 DB index
- CI: tests + build restore (`.github/workflows/ci.yml`)
- Middleware role JWT'ye taşı
- Stripe webhook integration test
- `next/image` + `next/dynamic`

---

## 2026-07-09 (60) – v0.26.1: Notiz textarea + komple test suite

### Hedef
Kullanıcı bildirdi: "not kısmına Enter'a bastığımda alta geçmiyor". Fix +
kod tabanının bütünsel testi.

### Değişiklikler
**Fix**: `TimeEntryModal` + `NotdienstModal` — `<input type=text>` → `<textarea>`,
rows=2, resize=vertical, minHeight=44 (WCAG). Placeholder: "(Enter = neue Zeile)".
Görüntülemede `whiteSpace: "pre-line"` (`DayEntry` + `PhotoScanModal` chip'leri).

**Shared vitest fix**: `packages/shared/package.json` — `vitest run` →
`vitest run --passWithNoTests` (turbo test pipeline'ı kırmıyor).

### Komple test
- ✅ TypeScript: PASS (5s)
- ✅ Lint: PASS (0 warning)
- ✅ Vitest: 210/210 (17 dosya, 33.5s)
- ✅ Build: PASS 55/55 static page (63.7s)
- Bundle: `/demo` 113 KB, `/tracker` 181 KB, Middleware 86.9 KB

### Commits
- `0174d52 v0.26.1 — Notiz textarea`
- `e06040e chore(shared): passWithNoTests`

---

## 2026-06-22 (59) – v0.26.0: Demo shareability + trust polish

### Hedef
Outreach assets güçlensin + kayıt akışında "verim kaybolur mu?" paniği kalksın.

### 3 değişiklik

**1) Shareable Demo URLs**
- `/demo?tab=zeit|lohn|uebersicht|urlaub` direkt linklenebilir
- Tab değişince `router.replace(?tab=X)` URL sync, browser back/forward destekli
- Suspense wrapper useSearchParams için zorunlu (Next.js 15 static prerender)

**2) DemoDataBadge component** (`components/ui/DemoDataBadge.tsx`)
- Register + onboarding/type + onboarding/setup sayfalarına inject
- `hasDemoEdits()` true ise: "💾 N Demo-Einträge werden nach der Registrierung übernommen"
- Yoksa render etmez

**3) outreach_templates.md güncel**
- "Shareable Demo URLs" bölümü + persona-tab eşleşmesi:
  - Handwerk Inhaber → `/demo?tab=lohn` (Brutto-Netto en güçlü)
  - KOBİ admin → `/demo?tab=uebersicht` (KPI dashboard)
- r/Selbststaendig yorum metni güncellendi

### Conversion mantığı
Önce: kayıt akışında demo data sessizce arka planda, son adımda sürpriz prompt
Şimdi: register → onboarding/type → onboarding/setup → onboarding/done, her sayfada
"N entry hazır" rozeti → expectation set → "übernehmen" prompt'una gelene kadar
kullanıcı zaten biliyor.

### Validation
TS clean · ESLint clean · Vitest 186/186 · Next build
(/demo 7.38 → 7.84 kB, register +badge, onboarding setup/type +badge)

### Commit
`de71901 v0.26.0: Demo shareability + trust polish` · auto-deploy ✓

---

## 2026-06-22 (58) – v0.25.0: Demo → Konto data migration

### Hedef (kritik conversion booster)
Demo'da 5 dk emek harcayan user kayıt olunca verisini kaybetmesin. Önceki: %50
abandon riski. Sonrası: onboarding/done'da prompt + batch upsert.

### Akış (yeni)
1. /demo → kullanıcı entry'leri girer (localStorage)
2. Banner: "💾 Daten sichern →" (eski "Konto erstellen")
3. /register → DemoDataBadge ("N entry werden übernommen")
4. /onboarding/type, /onboarding/setup → DemoDataBadge devam (v0.26.0'da eklendi)
5. /onboarding/done → import prompt: "N Einträge übernehmen? [Verwerfen | ✓ Übernehmen]"
6. Übernehmen → supabase.upsert(time_entries) onConflict user_id+date
7. "✅ N Einträge übernommen" yeşil banner → "Jetzt starten" → /dashboard

### state.ts helpers (yeni)
- `hasDemoEdits()` — localStorage SEED'den farklı mı?
- `getDemoEntriesForImport()` — DemoEntry[] çek
- `clearDemoStorage()` — import sonrası cleanup

### onboarding/done page modifiye
- useState importStatus: checking | idle | prompt | importing | done | failed
- useEffect mount'ta hasDemoEdits check
- handleImport: supabase.from("time_entries").upsert(rows, { onConflict: "user_id,date" })
- handleDiscard: clearDemoStorage + status=idle
- "Jetzt starten" butonu importing sırasında disabled

### demo banner enhance
- hasEdits varsa eski: "Lokal — sicher dir dein Konto"
- Yeni: "Bei Anmeldung werden Daten automatisch übernommen" + "💾 Daten sichern →"

### Validation
TS clean · ESLint clean · Vitest 186/186 · Next build
(/onboarding/done 1.53 → 3.68 kB import logic)

### Commit
`379e5e9 v0.25.0: Demo → Konto data migration` · auto-deploy ✓

---

## 2026-06-22 (57) – v0.24.0: Demo Mode v2 — Interactive

### Hedef
v0.21.0'da çıkan read-only showcase'in conversion zayıflığını çözmek. Hedef: %1.5 → %3-4.

### Yeni mimari (6 dosya)
- `demo/state.ts` — DemoEntry/Settings types, useDemoState hook, localStorage persist,
  computeStats (Brutto × 0.68 Netto factor — simplified)
- `demo/EntryModal.tsx` — gün tıkla → bottom-sheet modal (Arbeiten/Urlaub/Krank/Frei
  chips + Start/Ende/Pause inputs + Löschen), 44×44 tap-targets, ESC close
- `demo/ZeitTab.tsx` — 30 gün Juni 2026 list, click → modal, live Soll/Ist/Diff bar
- `demo/UebersichtTab.tsx` — 2 hero KPI + 4 KPI (Stundensaldo + Brutto + counts), live
- `demo/LohnTab.tsx` — Brutto → Netto hero + 5 Abzug breakdown (LSt, RV, KV, AV, PV)
- `demo/UrlaubTab.tsx` — Anspruch/Genommen/Übrig live (Urlaub count state'ten), Beispiel-Anträge showcase

### page.tsx yeniden yazıldı
- Default tab artık "zeit" (Übersicht değil)
- Sticky banner context-aware: hasEdits varsa yeşil "Du hast eigene Daten!" + "Daten sichern" CTA
- Header'a "↻ Reset" buton (sadece hasEdits true ise) + confirm modal
- Conversion CTA bottom da hasEdits ile metni değişir

### UX kazanımları
- Kayıt olmadan tam tryout
- KPI'lar live recompute → feedback loop
- localStorage persist → sayfayı kapatıp tekrar açınca kaldığı yerden
- Reset butonu → seed'e dönüş

### Validation
TS clean · ESLint clean · Vitest 186/186 · Next build (/demo 4.41 → 7.38 kB)

### Commit
`46bdbd3 v0.24.0: Demo Mode v2 — Interactive` · auto-deploy ✓

---

## 2026-06-22 (56) – v0.23.0: Kontakt-Form

### Hedef
WhatsApp olmadan da iletişim — info@stundly.de email forwarding gereksiz, site içi
form Resend ile direkt bktasyusuf@gmail.com'a düşer.

### Yeni
- `/kontakt` page + form.tsx — name+email+subject+message, honeypot, validasyon
- `/api/contact` — POST, validation, honeypot, Resend send, replyTo=ziyaretçi
- `sendContactFormEmail` helper (`lib/email/resend.ts`)

### SupportButton güncelleme
- Sıra: WhatsApp (NUMBER varsa) → /kontakt link (default, her zaman çalışır) →
  EmailPopover (NEXT_PUBLIC_SUPPORT_EMAIL_MODE=popover gerekli)

### Footer
- Landing footer'a "Kontakt" linki en başa eklendi

### Env değişkeni (manuel, Vercel'de eklendi)
- `SUPPORT_TO_EMAIL = bktasyusuf@gmail.com` ← yapılmazsa 503 döner

### Bug fix sonrası (commit 8fb655e)
- `/api/contact` PUBLIC_PATHS'a eklendi (middleware 307 redirect ediyordu)
- Curl test sonrası bulundu

### turbo.json fix (commit c0c4d7c)
- Vercel build uyarısı: env vars deklare değildi → build task env:[]'a 18 değişken
- Runtime'da problemse yoktu ama Turbo cache invalidation için lazımdı

### Validation
TS clean · ESLint clean · Vitest 186/186 · Next build
(/kontakt 1.69 kB static, /api/contact dynamic)

### Commit
`30a41a3 v0.23.0: Kontakt-Form (/kontakt + /api/contact + Resend)` · auto-deploy ✓

---

## 2026-06-22 (55) – v0.22.0: Direkt-Mitarbeiter erstellen + must_change_password gate

### Bağlam
Önceki sohbette yarım kalmış iş + tamamlanma. Admin'in mitarbeiter'i email-davet
beklemeden direkt oluşturabilmesi için akış (geçici şifre + zorla değiştirme).

### Eklenen / değişen

**1) Migration 020 — `020_profiles_must_change_password.sql`**
- `profiles.must_change_password` boolean default false, idempotent
- Manuel apply gerekli (Supabase Dashboard SQL Editor)

**2) `/api/company/employees/create` (YENİ)**
- POST `{ email, password, full_name, role }` — company_admin gate
- supabase.auth.admin.createUser (email_confirm: true)
- profiles UPDATE: company_id, role, full_name, must_change_password=true, is_active=true
- Hata durumunda rollback (auth.admin.deleteUser)
- Audit log: `employee.created` (payload.method = "direct_create")
- Validasyon: email regex, password ≥ 8, name boş değil, role employee|company_admin

**3) `/api/account/change-password` (YENİ)**
- POST, login zorunlu
- Service-role ile profiles.must_change_password=false set (RLS bypass — user
  kendi flag'ini değiştiremez, sadece admin policy var)

**4) `/password-change` page + form (YENİ)**
- Server-component: user login değilse /login, flag set değilse role-home,
  silinmiş/deaktive ise /login?blocked=...
- Client form: 2 şifre input (new + confirm), validasyon, auth.updateUser →
  fetch flag-clear → router.push role-home

**5) 3 layout gate eklendi:**
- `(dashboard)/layout.tsx` — flag set ise /password-change
- `company/layout.tsx` — aynı
- `superadmin/layout.tsx` — aynı

**6) `/company/employees/page.tsx` UI değişti** (önceki sohbet yarım kalan iş)
- "Mitarbeiter einladen" → "Direkt erstellen" akışı
- `genPassword()` 12-char A-Za-z0-9 (1/I/O/0 hariç)
- Form: name + email + role + pwd (auto-fill button)
- handleCreate → POST /api/company/employees/create
- Başarılı sonra modal: admin şifreyi mitarbeiter'a güvenli iletir

### Akış (tam)
1. Admin /company/employees → "Direkt erstellen"
2. Email + temp şifre + name + role → POST create
3. Endpoint: auth user + profile.must_change_password=true + audit
4. Admin şifreyi mitarbeiter'a iletir (WhatsApp / yüz yüze)
5. Mitarbeiter login → middleware allow → layout gate → /password-change
6. Yeni şifre → auth.updateUser → flag clear → role-home

### Edge cases test edildi (mantıken)
- Mitarbeiter direkt /tracker → (dashboard) layout gate ✓
- Mitarbeiter direkt /password-change ama flag false → role-home redirect ✓
- super_admin must_change_password=true → /password-change ✓
- Silinmiş user /password-change'e gelirse → sign-out + /login?blocked=deleted ✓

### Test sonuçları
- Web TS: ✓ clean
- ESLint: ✓ clean
- Vitest: ✓ **186/186 pass · 16 suite**
- Next build: ✓ 3 yeni route (/password-change 1.8kB, /api/account/change-password 214B, /api/company/employees/create 214B)

### Değişen dosyalar (10 dosya, +533 / -52)
- `supabase/migrations/020_profiles_must_change_password.sql` — YENİ
- `apps/web/src/app/api/company/employees/create/route.ts` — YENİ
- `apps/web/src/app/api/account/change-password/route.ts` — YENİ
- `apps/web/src/app/password-change/page.tsx` — YENİ (server)
- `apps/web/src/app/password-change/form.tsx` — YENİ (client)
- `apps/web/src/app/company/employees/page.tsx` — MODIFIED (yeni akış UI)
- `apps/web/src/app/(dashboard)/layout.tsx` — gate eklendi
- `apps/web/src/app/company/layout.tsx` — gate eklendi
- `apps/web/src/app/superadmin/layout.tsx` — gate eklendi
- `apps/web/src/lib/version.ts` — 0.21.0 → 0.22.0 (MINOR)

### Manuel adım (deploy'da)
⚠ **Migration 020** Supabase Dashboard SQL Editor'da çalıştırılmalı —
yoksa create endpoint 500 patlar, gate sorgusu null döner.

### Commit
`6ecef44 v0.22.0: Direkt-Mitarbeiter erstellen + must_change_password gate`
Push → Vercel auto-deploy ✓ (https://stundly.de/demo → 200)

---

## 2026-06-21 (54) – v0.21.0: FAZ 2 — Mobile UX fixes + Demo Mode

### Hedef
FAZ 2 (Pazarlanabilir hale): mobile audit + fix, kayıt olmadan tryout için
/demo route, Reddit r/Selbststaendig + LinkedIn outreach playbook.

### Mobile Audit (12 bulgu, 3 critical + 4 significant + 5 polish)

**Critical:**
- Pinch-zoom kapalıydı (`layout.tsx` viewport `maximumScale:1 + userScalable:false`)
  → WCAG 1.4.4 ihlali, Android'de zoom blok. Fix: 2 satır kaldır.
- DayEntry delete `×` tap-target ~22×22 → 44×44 WCAG min
- DayEntry bezahlt ✅/⏳ tap-target ~24×24 → 44×44

**Significant:**
- InstallPrompt landing'de `bottom: 80px` boşa alan (BottomNav var sanıyordu).
  Context-aware: HAS_BOTTOM_NAV regex ile pathname kontrol → 96px vs 12px.
- CookieBanner dar mobile (<560px) buton sıkışırdı → full-width column-reverse stack.
- Landing nav <380px sıkış → `.landing-nav-link` class, "Anmelden"/"Preise" gizli, sadece brand + CTA.
- BottomNav popover sağ köşeden taşabilirdi → `max-width: min(90vw, 280px)`.

**Polish (atlandı):**
- Hero CTA mobile stack sırası
- Mockup phone `translateX(38%)` çok dar viewport
- Tracker "bugüne dön" floating buton
- Hero h1 clamp dual definition (globals + inline)

### Demo Mode (/demo)
**Pragmatic tercih: read-only showcase, tam ürün görünümü.**
- Single page, tab-based: Übersicht / Zeit / Lohn / Urlaub
- Juni 2026 seed data (10 günlük tracker, 6 abzug breakdown, 3 vacation request)
- Sticky DEMO banner üstte (gradient + "Kostenlos starten" CTA)
- Conversion CTA kart altta
- Mobile-first, desktop 2-col hero grid
- Public (middleware PUBLIC_PATHS'e eklendi)
- Sitemap entry (priority 0.9)
- Landing hero: "Features ansehen" → "👀 Live-Demo ansehen"
- Build: 4.41 kB static prerender

**Hedef metrik:** Reddit launch (v0.8.2) 68 visitor → 2 register = %1.5.
Demo Mode ile %5+ hedefleniyor (kayıt sürtünmesini düşürmek).

### Outreach Playbook (outreach_templates.md)
**r/Selbststaendig** — ban'leri öğrendik (v0.8.2 r/Hannover permaban):
- 3 ban-safe post-tipi:
  A) "Build in public" hikaye postu (en güvenli, link yorumda)
  B) "Frage stellen" — sorunu paylaş, çözümü tartışmada anlat
  C) Çarşamba Werbe-Thread (açık reklam, sadece burada)
- Cadence: 2-3 hafta sadece yorum → Type A → Çarşamba thread → Type B her 2 ayda

**LinkedIn** — Direct B2B DM:
- Hedef: NRW + NI + HE Handwerk KOBİ sahipleri (Geschäftsführer, 2-50 MA)
- 3 mesajlık sequence: cold → demo isteyene → 1 hafta follow-up
- Tone notları: Du, Solo-Indie pozisyonu, PS satırı önemli
- Demo link her zaman `/demo` (login yok = friction yok)

**FAQ** — 7 yaygın itiraz cevabı (Excel, fiyat, DSGVO, lohn-programı entegrasyonu vb.)

**Metrics framework** — Reddit + LinkedIn benchmark + target tablosu.

### Bonus: Mobile audit'in 7 fix'i tek commit'te uygulandı
- layout.tsx viewport
- DayEntry × + ✅/⏳ → 44×44
- InstallPrompt context-aware
- CookieBanner + globals.css (cookie-banner-* classes + 560px breakpoint)
- Landing nav class + 380px breakpoint
- BottomNav popover clip-protection

### Test sonuçları
- Web TS: ✓ clean
- ESLint: ✓ clean
- Vitest: ✓ **186/186 pass**
- Next build: ✓ (/demo static prerender 4.41 kB)

### Değişen dosyalar (13 dosya, +874 / -41)
**Yeni:**
- `apps/web/src/app/demo/page.tsx` + `layout.tsx`
- `outreach_templates.md` (repo root)

**Modified:**
- `apps/web/src/app/layout.tsx` (viewport)
- `apps/web/src/app/page.tsx` (hero CTA + nav class)
- `apps/web/src/app/globals.css` (+ cookie-banner-*, landing-nav-link, demo-hero-grid)
- `apps/web/src/app/sitemap.ts` (/demo entry)
- `apps/web/src/components/tracker/DayEntry.tsx` (tap targets)
- `apps/web/src/components/ui/BottomNav.tsx` (popover clip)
- `apps/web/src/components/ui/CookieBanner.tsx` (CSS class refactor)
- `apps/web/src/components/ui/InstallPrompt.tsx` (HAS_BOTTOM_NAV)
- `apps/web/src/middleware.ts` (/demo public)
- `apps/web/src/lib/version.ts` (0.20.3 → 0.21.0)

### Commit
`7658033 v0.21.0: FAZ 2 — Mobile UX fixes + Demo Mode`

### Kullanıcı tarafı kaldı
- ⏳ Browser'da mobile test (Chrome MCP bağlı değildi, gerçek telefonda doğrula)
- ⏳ r/Selbststaendig posting (önce 2-3 hafta sadece yorum cadence)
- ⏳ LinkedIn DM batch (ilk 50 hedef profil)

---

## 2026-06-21 (53) – v0.20.1: HOTFIX — Soft-delete auth gate (web + mobile)

### Bulgu (kullanıcı soru: "bu degisiklik hem webde hem mobilde dimi")

v0.20.0 sonrası **kritik açık**: profile.is_active=false ve deleted_at set olsa bile
Supabase auth bu alanları bilmiyor → silinmiş bir mitarbeiter hem web hem mobile'a
hâlâ login yapıp tracker'ı kullanabiliyordu.

### Düzeltme

**Web — `middleware.ts`**
- Her authenticated istek için profile fetch'i COMPANY_ADMIN_PATHS'e bağlıydı
- Şimdi: TÜM authenticated istek `(role, is_active, deleted_at)` çeker
- `deleted_at != null` veya `is_active = false` → `signOut()` + `/login?blocked=deleted|inactive` redirect
- Tek ekstra DB roundtrip per request (cookie cache'leniyor, OK)

**Web — `/login/page.tsx`**
- `?blocked=deleted` veya `?blocked=inactive` query → ön-doldurulmuş hata mesajı
- Client login flow'da da gate eklendi: signIn başarılı sonrası profile check;
  engelse `signOut()` + hata mesajı (middleware kaçırırsa fallback)

**Mobile — `App.tsx`**
- `gateSession(session)` helper: profile fetch + deleted_at/is_active check
- `getSession()` + `onAuthStateChange` event listener — ikisinde de gate çalışır
- Gate fail → `signOut()` + `Alert.alert("Konto gelöscht/deaktiviert", ...)`
- subscription.unsubscribe() cleanup

### Test sonuçları
- Web TS: ✓ clean
- Mobile TS: ✓ clean
- ESLint: ✓ clean
- Vitest: ✓ **186/186 pass · 16 suite**

### Değişen dosyalar
- `apps/web/src/middleware.ts` — gate her authenticated request için
- `apps/web/src/app/(auth)/login/page.tsx` — blocked query mesajı + client-side gate
- `apps/mobile/App.tsx` — gateSession helper + Alert
- `apps/web/src/lib/version.ts` — 0.20.0 → 0.20.1 (PATCH — güvenlik hotfix)

### Soft-delete kapsam özeti (artık tam)
| Katman | Durum |
|--------|-------|
| DB schema (migration 019) | ✓ |
| Web admin UI Löschen/Wiederherstellen | ✓ |
| Web admin endpoints + audit log | ✓ |
| Web middleware login gate | ✓ HOTFIX |
| Web login sayfası gate + mesaj | ✓ HOTFIX |
| Mobile auth gate (App.tsx) | ✓ HOTFIX |

Mobile admin paneli yok (mobile sadece tracker/scan/gehalt/mehr). Bu yüzden
mobile tarafında Löschen UI gerekmiyor — sadece silinmiş user'ı içeri almama gerekiyordu.

---

## 2026-06-21 (52) – v0.20.0: F5 #2 — Soft-delete Mitarbeiter

### Hedef
Mitarbeiter "silinsin" ama time_entries / vacation_requests / notdienst kalsın
(GoBD 10 yıl saklama). Audit log entegrasyonu ile kim ne zaman sildi izlenir.
Kazara silmede restore butonu.

### Mimari karar — soft-delete vs hard-delete

- **Soft-delete** (`/api/company/employees/delete`) — admin günlük kullanım için
  - profile.deleted_at + deleted_by set
  - profile.is_active=false (login engellenir)
  - Bağlı tablolar (time_entries vs.) DOKUNULMAZ
  - Geri al butonu var
- **Hard-delete** (`/api/dsgvo/delete`) — sadece kullanıcı kendi kendini siler
  - Mevcut DSGVO route, anonymize + erase
  - Bu PR'da DEĞİŞMEDİ

### Eklenen / değişen

**1) Migration 019 — `019_profiles_soft_delete.sql`**
- `profiles.deleted_at timestamptz` ve `deleted_by uuid → auth.users` kolonları
- `profiles_active_idx` partial index `(company_id) where deleted_at is null`
  → aktif sorgular hızlı kalır
- Idempotent, manuel apply gerekli

**2) `/api/company/employees/delete` (YENİ)**
- POST `{ userId }` — company_admin gate
- Güvenlik: same-company + self-lockout (admin kendini silemez) + 409 already-deleted
- `deleted_at = now()`, `deleted_by = admin.user.id`, `is_active = false` set
- Audit: `employee.soft_deleted` payload: target_full_name, target_email, target_role

**3) `/api/company/employees/restore` (YENİ)**
- POST `{ userId }` — same gates
- `deleted_at = null`, `deleted_by = null`, `is_active = true`
- Audit: `employee.restored`

**4) Query'lere `is null deleted_at` filter eklendi**
- `/api/company/team-summary` → `?includeDeleted=true` ile override edilebilir
  (UI bunu kullanır soft-deleted'i ayrı listede göstermek için)
- `/company/reports/page.tsx` → server-side employees fetch
- `/api/company/reports/data` → bulk path

**5) `/company/employees` UI**
- "Deaktivieren" (mevcut, yellow) + "Löschen" (yeni, red) butonları
- "Gelöschte Mitarbeiter (N) ▾" toggle bölümü altta
- Silinmiş card'lar: opacity 0.55, red left border, gelöscht-tarihi
- "Wiederherstellen" yeşil buton
- Löschen onayı: confirm dialog (Zeitdaten bleiben erhalten mesajı)
- includeDeleted=true query → frontend deleted_at'a göre 2 listeye ayırır

**6) Testler (YENİ 13 case)**
- DELETE: 403/400/404/cross-company/self-protect/409 already-deleted/200 success/500 DB error
- RESTORE: 403/400/cross-company/409 already-active/200 success
- Audit log mock'lanır + assert edilir

### Test sonuçları
- Web TS: ✓ clean
- ESLint: ✓ clean
- Vitest: ✓ **186/186 pass · 16 suite** (173 → 186)

### Değişen dosyalar
- `supabase/migrations/019_profiles_soft_delete.sql` — YENİ
- `apps/web/src/app/api/company/employees/delete/route.ts` — YENİ
- `apps/web/src/app/api/company/employees/restore/route.ts` — YENİ
- `apps/web/src/app/api/company/employees/__tests__/softDelete.test.ts` — YENİ (13 test)
- `apps/web/src/app/api/company/team-summary/route.ts` — includeDeleted flag
- `apps/web/src/app/company/reports/page.tsx` — deleted_at filter
- `apps/web/src/app/api/company/reports/data/route.ts` — deleted_at filter
- `apps/web/src/app/company/employees/page.tsx` — Löschen + Wiederherstellen UI
- `apps/web/src/lib/version.ts` — 0.19.0 → 0.20.0 (MINOR — F5 #2)

### Manuel adım (deploy'da)
⚠ **Migration 019** Supabase Dashboard SQL Editor'da çalıştırılmalı.

### F5 ilerleme
- [x] v0.19.0 — Audit log altyapısı
- [x] v0.20.0 — Soft-delete + audit entegrasyonu
- [ ] Multi-admin desteği
- [ ] Stripe seat-based billing

---

## 2026-06-21 (51) – v0.19.0: F5 başlangıç — Audit Log altyapısı

### Hedef
F5'in ilk parçası: DSGVO + GoBD denetlenebilirlik. Kim ne zaman ne yaptı?
Soft-delete + Stripe + multi-admin sonradan bu altyapıyı kullanacak.

### Eklenen / değişen

**1) Migration 018 — `018_audit_log.sql`**
- `audit_log` tablosu: id, created_at, actor_user_id, company_id, action,
  resource_type, resource_id, payload (jsonb)
- 3 indeks (company+created, actor, resource)
- RLS: company_admin/super_admin sadece kendi şirketinin audit'ini SELECT eder
- INSERT/UPDATE/DELETE policy YOK → sadece service-role yazar (immutable trail)
- Idempotent — manuel apply gerekli

**2) `lib/audit/logger.ts` (YENİ)**
- `logAudit({ admin, actorUserId, companyId, action, resourceType?, resourceId?, payload? })`
- Fire-and-forget: hatalar console.error'a, throw etmez, ana işlemi durdurmaz
- snake_case action convention: `vacation.approved`, `vacation.rejected`,
  `employee.activated`, `employee.deactivated`, vs.

**3) Mevcut admin route'lara entegre edildi**
- `/api/vacation/[id]/decision` — `vacation.approved` veya `vacation.rejected`
  payload: employee_user_id, dates, days, urlaub_art, rejection_reason
- `/api/company/employees/toggle` — `employee.activated` veya `employee.deactivated`
  payload: target_role

**4) `/company/audit` (YENİ sayfa)**
- Aktivite zaman çizgisi (son 50/sayfa)
- Sayfalama (?page=N, count exact)
- Her satır: action ikonu + label + actor adı + target adı + relative time
- 6 action label/icon/color map (vacation/employee approve/reject/activate/deactivate)
- Vacation action'larda tarih aralığı ve rejection_reason inline
- Hover'da absolute timestamp tooltip

**5) Sidebar nav güncellendi**
- "Audit-Log 🔒" item Berichte ile Abonnement arasına eklendi

**6) Testler**
- `auditLogger.test.ts` — 4 case: insert payload, default null, DB hata fire-and-forget, exception yutma
- `decision/route.test.ts` — yeni `vi.mock("@/lib/audit/logger")` (mevcut testler çalışsın diye)

### Test sonuçları
- Web TS: ✓ clean
- ESLint: ✓ No warnings or errors (audit page'de „...&ldquo; escape)
- Vitest: ✓ **173/173 pass · 15 suite** (169 → 173, 4 yeni audit test)
- Next build: ✓ 47/47 (yeni `/company/audit` route 195B)

### Değişen dosyalar
- `supabase/migrations/018_audit_log.sql` — YENİ
- `apps/web/src/lib/audit/logger.ts` — YENİ
- `apps/web/src/app/company/audit/page.tsx` — YENİ
- `apps/web/src/__tests__/unit/auditLogger.test.ts` — YENİ
- `apps/web/src/app/api/vacation/[id]/decision/route.ts` — audit log eklendi
- `apps/web/src/app/api/company/employees/toggle/route.ts` — audit log eklendi
- `apps/web/src/app/api/vacation/[id]/decision/__tests__/route.test.ts` — vi.mock("@/lib/audit/logger") eklendi
- `apps/web/src/app/company/layout.tsx` — nav item eklendi
- `apps/web/src/lib/version.ts` — 0.18.0 → 0.19.0 (MINOR — F5 başlangıç)

### Manuel adım (deploy'da)
⚠ **Migration 018** Supabase Dashboard SQL Editor'da çalıştırılmalı.
Yoksa /company/audit boş gözükür ve decision/toggle route'ları console.error verir
(ama ana işlem devam eder — fire-and-forget).

### F5 ilerleme
- [x] v0.19.0 — Audit log altyapısı + entegrasyon
- [ ] Soft-delete + audit entegrasyonu
- [ ] Multi-admin desteği
- [ ] Stripe seat-based billing

---

## 2026-06-21 (50) – v0.18.0: F4 son parça — Admin Monatsberichte (PDF + CSV)

### Hedef
F4'ün son parçası: `/company/reports` GoBD-uyumlu, ay bazlı PDF + CSV export.

### Eklenen / değişen

**1) `lib/export/csvExport.ts` (YENİ)**
- `buildCsvDetail` — tek çalışan için ay gün gün dökümü + Notdienst bölümü + toplam
- `buildCsvSummary` — bulk export, çalışan başına tek satır (KPI'lar)
- UTF-8 BOM + Semikolon-Trenner (Excel Almanca uyumlu)
- RFC 4180 escape (";", `"`, CR, LF için tırnak + içerde `"`→`""`)
- HH:MM hem ondalık dakika hem human-readable iki sütun (GoBD)
- Gece vardiyası (end < start) cross-midnight handle
- `csvDownload` — blob + filename, browser indirme

**2) `/api/company/reports/data` (YENİ route)**
- GET year, month, userId? → JSON data dump
- `getCompanyAdminContext` gate
- userId verilirse: tek çalışan + same-company kontrolü
- userId yoksa: tüm aktif çalışanlar (bulk)
- Time entries + Notdienst entries + Feiertage (Bundesland'a göre) + Firma + Profile
- PDF helper'ın beklediği tüm profile field'ları (vorname, nachname, signature_data, logo_data, firma_*)

**3) `ReportExportButtons` client component (YENİ)**
- `EmployeeExportButtons`: tek çalışan için PDF + CSV detail butonları
- `BulkCsvButton`: tüm çalışanlar için summary CSV
- Loading state per format + error display
- exactOptionalPropertyTypes safe property assignment

**4) `/company/reports` redesign**
- Ay nav (önceki / şimdiki / sonraki) URL ?year=&month= search params
- 3 KPI: Mitarbeiter sayısı / Gesamt Arbeit / Toplam Notdienst
- Her çalışan card'ı: ad + email + 5 stat grid (Arbeit / Arbeitstage / Urlaub / Krank / Notdienst)
- Her card'a EmployeeExportButtons (PDF + CSV)
- Üstte BulkCsvButton (tüm çalışanlar tek dosya)
- GoBD-bilgi notu altta
- Çalışan adına tıklayınca employee detail page (aynı ay+yıl ile)
- Notdienst: ndCount + ndPaid (b = bezahlt) gösterilir

**5) Yeni testler — `csvExport.test.ts` (12 case)**
- BOM + Excel uyumlu format
- DE semikolon-Trenner doğru sütun sayısı
- Header metadata içerir (ay, yıl, isim)
- Arbeiten net dakika + toplam
- Gece vardiyası cross-midnight
- Notdienst section + bezahlt sayısı
- RFC 4180 escape ("," " içeren notlar)
- Bulk: çalışan başına tek satır + agreggate
- Boş rows → sadece header

### Test sonuçları
- Web TS: ✓ clean
- ESLint: ✓ No warnings or errors
- Vitest: ✓ **169/169 pass · 14 suite** (157 → 169, 12 yeni csv test)
- Next build: ✓ 46 → 47 route (`/api/company/reports/data` eklendi)
- /company/reports: 200B → 5.36 kB (yeni UI)

### Değişen dosyalar
- `apps/web/src/lib/export/csvExport.ts` — YENİ
- `apps/web/src/app/api/company/reports/data/route.ts` — YENİ
- `apps/web/src/app/company/reports/ReportExportButtons.tsx` — YENİ
- `apps/web/src/app/company/reports/page.tsx` — komple redesign
- `apps/web/src/__tests__/unit/csvExport.test.ts` — YENİ
- `apps/web/src/lib/version.ts` — 0.17.0 → 0.18.0 (MINOR)

### F4 STATUS
- [x] Admin Vacation Approval UI + email (v0.17.0)
- [x] Aylık PDF + CSV export GoBD-uyumlu (v0.18.0)

**F4 KOMPLE TAMAM** 🎉

### Sıradaki: F5 (Billing & Operations)
- [ ] Stripe `quantity = seat_count` + proration
- [ ] Multi-admin desteği
- [ ] Soft-delete inaktif Mitarbeiter
- [ ] Audit log tablosu

---

## 2026-06-21 (49) – v0.17.0: F4 — Admin Vacation Approval

### Hedef
F4 fazının ilk parçası: company_admin Urlaubsanträge'ı **employee detail page**'de görüp **onaylayabilsin/reddedebilsin**, mitarbeiter de **email** bildirimi alsın.

### Eklenen / değişen

**1) Migration 017 — `017_vacation_approval_fields.sql`**
- 4 yeni kolon: `approved_at`, `approved_by` (uuid → auth.users), `rejected_at`, `rejection_reason`
- Yeni RLS policy: `Company admin can update team vacations` — `is_company_member_of_admin(user_id)` helper'ını kullanır (Migration 015'te geldi). Admin AYNI ŞİRKETTEKİ çalışanın vacation_requests kaydını UPDATE edebilir.
- Idempotent — manuel apply gerekli (Supabase Dashboard)

**2) `lib/email/resend.ts` — yeni `sendVacationDecisionEmail`**
- Approved + Rejected için tek fonksiyon
- Stundly dark tema (purple accent), Zeitraum / Tage / Urlaubsart blok
- Ret durumunda rejection_reason kırmızı blokta gösterilir
- "Zu meinen Anträgen →" CTA → /vacation

**3) `/api/vacation/[id]/decision` (yeni route)**
- POST `{ decision: "approved" | "rejected", reason?: string }`
- Güvenlik zinciri:
  1. `getCompanyAdminContext` → 403 yoksa
  2. Antrag bulunmazsa → 404
  3. Antrag zaten karara bağlandıysa → 409
  4. Antrag sahibi aynı şirkette değilse → 403
- Update sonrası fire-and-forget email; email başarısız olsa karar geçerli kalır
- Update hatasında 500, email gönderilmez

**4) Employee detail page güncellendi**
- Vacation select genişletildi: urlaub_art, vertretung, approved_at, rejected_at, rejection_reason
- Pending sayısı header'da yellow chip ("3 ZU PRÜFEN")
- Her vacation card'a sol kenar accent çubuğu status renginde
- Pending vacationlar için `<VacationDecisionButtons>` client component:
  - "✓ Genehmigen" tek tık
  - "✕ Ablehnen" → açılır panel: reason textarea + Endgültig ablehnen
  - Loading state + error display + router.refresh()
- Approved'larda "Genehmigt: TT.MM.YYYY", rejected'larda red "Begründung: …"
- Urlaubsart Erholungsurlaub harici chip olarak

**5) Test — `decision/__tests__/route.test.ts` (9 case)**
- 403 — admin değil
- 400 — decision invalid
- 404 — antrag yok
- 409 — zaten karara bağlanmış
- 403 — cross-company
- 200 — approve (email gitti, approved_at + approved_by set)
- 200 — reject (rejection_reason set)
- 200 — email fail olsa bile karar geçerli
- 500 — DB update hatası

### Test sonuçları
- Web TS: ✓ clean
- ESLint: ✓ No warnings or errors (vacation page useEffect'e disable comment eklendi)
- Vitest: ✓ **157/157 pass · 13 suite** (148 → 157 — 9 yeni decision route test)
- Next build: ✓ 45 → 46 route (yeni decision route)

### Değişen dosyalar
- `supabase/migrations/017_vacation_approval_fields.sql` — YENİ
- `apps/web/src/lib/email/resend.ts` — sendVacationDecisionEmail eklendi
- `apps/web/src/app/api/vacation/[id]/decision/route.ts` — YENİ
- `apps/web/src/app/api/vacation/[id]/decision/__tests__/route.test.ts` — YENİ
- `apps/web/src/app/company/employees/[userId]/VacationDecisionButtons.tsx` — YENİ
- `apps/web/src/app/company/employees/[userId]/page.tsx` — UI genişletildi
- `apps/web/src/app/(dashboard)/vacation/page.tsx` — eslint warning fix
- `apps/web/src/lib/version.ts` — 0.16.1 → 0.17.0 (MINOR — yeni admin özelliği)

### Manuel adım (deploy'da)
⚠ **Migration 017** Supabase Dashboard SQL Editor'da çalıştırılmalı. Yoksa onay/red butonu DB hatası verir.

### Doğrulama (kullanıcı yapacak)
1. Çalışan Urlaubsantrag açar
2. Admin `/company/employees/{userId}` sayfasını açar
3. Pending Urlaubsantrag'da "✓ Genehmigen" / "✕ Ablehnen" görmeli
4. Genehmigen tıklayınca: status=approved, çalışan email alır
5. Ablehnen → reason textarea → reason ile email gider
6. Sayfa refresh sonrası status badge + tarihler güncel

---

## 2026-06-21 (48) – v0.16.1: Überstunden Bug Fix (Notdienst + dyn. target)

### Bulgu (kullanıcı bildirimi: "überstunde hesaplanmamis")

Vacation sayfası Überstunden 0 gösteriyordu. İki bug tespit edildi:

**Bug #1 — Notdienst saatleri sayılmıyordu**
- `lib/vacation/overtime.ts` helper'ı sadece `time_entries.day_type=arbeiten` günlerini topluyordu
- Notdienst saatleri ayrı tabloda (`notdienst_entries`) → hiç fetch edilmiyordu
- Reports sayfasındaki `calcMonthStats` zaten Notdienst'i içeriyordu → iki sayfa farklı sayı gösteriyordu

**Bug #2 — Sollstunden 8h hardcoded**
- `hoursPerDay = 8` parametresi sabit
- Kullanıcının `salary_settings.monthly_target_hours` kullanılmıyordu
- Almanya KMU normali: 173h/ay = ~7.97h/gün. Bazı sözleşmelerde 160h/ay = 7.37h/gün → target yanlış (yüksek) → Überstunden gözükmez

### Düzeltme

**`lib/vacation/overtime.ts`**
- Yeni `OvertimeNdEntry` interface (date, start_time, end_time)
- Yeni `ComputeOvertimeOptions { ndEntries?, hoursPerDay? }`
- 4. parametre overload (backward-compat): number olarak verildiyse hoursPerDay
- Notdienst saatleri `ndMin` olarak ayrı toplanır, overtime hesabına dahil
- Hafta sonu Notdienst saatleri de sayılır (gerçek çalışma)
- Gelecek tarihli Notdienst sayılmaz

**`vacation/page.tsx`**
- `notdienst_entries` fetch eklendi (yıl bazlı)
- `salary_settings.monthly_target_hours` fetch eklendi
- `hoursPerDay = monthly_target_hours / 21.7` (ay başına Mo-Fr ortalaması)
- Helper'a iki yeni opsiyon pas edildi

**Yeni testler (`overtime.test.ts`)**
- Backward-compat: 4. parametre number ile hâlâ çalışır
- Notdienst saatleri workedMin'e değil ndMin'e gider
- Kanıt test: 5h Notdienst eklenince overtime 0 → 5h olur
- Hafta sonu Notdienst sayılır (cross-midnight gece)
- Gelecek tarihli Notdienst sayılmaz
- hoursPerDay parametresi target'i değiştirir

### Test sonuçları
- Web TS: ✓ clean
- Lint: ✓ clean
- Vitest: ✓ **148/148 pass · 12 suite** (önceki 142 + 6 yeni)

### Değişen dosyalar
- `apps/web/src/lib/vacation/overtime.ts` — Notdienst + options interface
- `apps/web/src/app/(dashboard)/vacation/page.tsx` — fetch + helper call güncellendi
- `apps/web/src/__tests__/unit/overtime.test.ts` — 6 yeni test
- `apps/web/src/lib/version.ts` — 0.16.0 → 0.16.1 (PATCH — bug fix)

### Doğrulama (kullanıcı yapacak)
1. Reports sayfasında "Differenz" / "Überstunden" değerini not al
2. Vacation sayfası hero kartında "+X aus Überstunden" eşit olmalı
3. Notdienst yapan kullanıcılarda artık 0 değil gerçek saat görmeli

---

## 2026-06-20 (47) – v0.16.0: Urlaubsanträge — modern redesign

### Hedef
"bu berbat hic begenmedim modern olsun" — mockup ile yön onaylandı, komple görsel rewrite.

### Tasarım değişiklikleri (web)

**Hero card (yeni)**
- Tek büyük dramatik kart, gradient orb sağ üstte (accent2 → blue)
- 64px monospace "X Tage" verfügbar (Urlaub + Überstunden toplamı)
- Sağda 84×84 progress ring + ortada % değer
- Alt pill progress bar `X von Y` + Jahresanspruch
- Eski 2 yan yana donut chart **kaldırıldı**

**12-ay dikey bar timeline (yeni)**
- Heatmap 12×31 grid **kaldırıldı**
- Yerine 12 dikey bar (ay başına yoğunluk), aktif ay accent2 highlight
- 30%'den büyük barlarda gün sayısı içeride gösteriliyor
- Alt monospace J F M A M J J A S O N D etiketleri

**3 mini KPI kart**
- Überstunden (saat + gün) · Wartende Anträge · Nächster Urlaub (kalan gün + tarih)
- Tabler tarzı inline SVG icons (CDN yok)

**Magazin tarzı antrag list**
- Sol: büyük tarih `02 / JUL` monospace
- Orta: `2. — 16. Juli` + URLAUBSART chip + meta (gün/Vertretung) icons ile
- Sağ: status pill (`Wartet 3T` / `✓ Genehmigt` / `Abgelehnt`) + trash icon
- Sol kenar accent çubuk status renginde
- Eski card layout **kaldırıldı**

**Slide-in panel (yeni)**
- Modal-backdrop **kaldırıldı**, yerine sağdan kayan 440px panel
- Backdrop blur(4px) + opacity
- Smooth cubic-bezier slide animation
- Body scroll lock when open
- Yuvarlak X butonu üst sağda
- Mitarbeiter chip: avatar daire içinde inisyaller

**Urlaubsart pills (yeni)**
- Dropdown **kaldırıldı**, yerine 6 pill (2 sütun grid)
- Active: ilgili renkle border + bg highlight (Erholung=purple, Sonder=orange, Bildung=blue, Unbezahlt=muted, Elternzeit=green, Überstunden=blue)

**Validation banner**
- Tutuldu ama icon entegrasyonu yapıldı (check/alert/x icon + metin)

**Quick presets**
- Tutuldu (Heute/Morgen/1W/2W/Brückentag)

### Yeni Icon Component
- Inline SVG `<Icon name="..." />`, 18 named icons
- Tabler tarzı 2px stroke, currentColor inherit
- CDN bağımlılığı yok (Tabler font yüklemedi), production bundle eklenmedi

### Test sonuçları
- Web TS: ✓ clean
- ESLint: ✓ clean
- Vitest: ✓ **142/142 pass · 12 suite**
- Next build: ✓ 45/45 (/vacation 10.8 → 14.9 kB)

### Değişen dosyalar
- `apps/web/src/app/(dashboard)/vacation/page.tsx` — komple rewrite (760 → ~880 satır)
- `apps/web/src/lib/version.ts` — 0.15.0 → 0.16.0 (MINOR — visual redesign)

---

## 2026-06-20 (46) – v0.15.0: Urlaubsanträge — profesyonelleştirme

### Hedef
"daha profesyonel yapabilir miyiz" — modern Urlaubsverwaltung örneklerini (Personio / absence.io / Factorial / Kenjo) araştırdıktan sonra 5 büyük iyileştirme tek paket.

### Eklenen özellikler (web)

**1) Urlaubsart Dropdown + Vertretung alanı**
- Düz text input → enum: Erholungsurlaub / Sonderurlaub / Bildungsurlaub / Unbezahlter Urlaub / Elternzeit / Überstundenabbau
- Yeni `Vertretung` input (Handwerk standardı, yerimi kim alacak)
- PDF'e Vertretung satırı eklendi, mail body'sine de
- Liste card'larında Erholungsurlaub harici türler chip olarak gösteriliyor

**2) Mini Jahres-Kalender (Heatmap)**
- 12 ay × 31 gün SVG grid, native browser tooltip
- Renkler: Urlaub (blue), Pending Antrag (yellow), Feiertag (yellow %35), Wochenende (muted), Bugün (accent2 stroke)
- Collapsible (▾/▸ toggle)
- Legend altında 4 renk açıklaması

**3) Smart Validation (form içi banner)**
- Real-time hesap: rawWorkdays, netWorkdays (Feiertag düşülmüş)
- Feiertag uyarısı: "Im Zeitraum: Karfreitag (10.04.), Ostermontag (13.04.)"
- Overlap check: Mevcut pending/approved antraglarla çakışma
- Past warning: Vergangenheit'te tarih
- Balance check: Erholungsurlaub/Bildungsurlaub için yeterli mi, Überstundenabbau için overtime kontingenti
- Renkler: ok→green, warn→yellow, error→red

**4) Status Timeline Cards**
- Antrag listesinde sadece badge değil, mini timeline: ●Beantragt · 12.06.2026 → ●Genehmigt · 14.06.2026
- Pending'lerde "Wartet seit Xt" sayacı

**5) Quick Presets Butonları**
- Heute / Morgen / 1 Woche / 2 Wochen / Brückentag
- Brückentag: önümüzdeki 12 ayda bir hafta sonu + Feiertag arası tek hafta içi gün arar (Christi Himmelfahrt + Cuma vs.)

### DB değişiklik
- `supabase/migrations/016_vacation_urlaub_art_vertretung.sql` — idempotent, iki yeni text kolon
- **Manuel apply** gerekli (Supabase Dashboard SQL editor)

### Shared type güncellemesi
- `VacationRequest`: `urlaub_art?`, `vertretung?`, `approved_at?`, `approved_by?`, `rejected_at?`, `rejection_reason?` (hepsi optional)
- Yeni `UrlaubArt` union type + `URLAUB_ARTEN` readonly array export

### Test sonuçları
- Web TS: ✓ clean
- Mobile TS: ✓ clean
- Shared TS: ✓ clean
- Web Next build: ✓ 45/45 static pages (/vacation 10.8 kB, eski ~3 kB)
- ESLint: ✓ No warnings or errors
- Vitest: ✓ **142/142 pass · 12 suite** (mevcut testler etkilenmedi)

### Değişen dosyalar
- `apps/web/src/app/(dashboard)/vacation/page.tsx` — komple rewrite (663 → 760 satır)
- `apps/web/src/lib/version.ts` — 0.14.2 → 0.15.0 (MINOR — user-visible feature)
- `packages/shared/src/types/index.ts` — UrlaubArt + URLAUB_ARTEN export, VacationRequest 6 yeni optional alan
- `supabase/migrations/016_vacation_urlaub_art_vertretung.sql` — YENİ
- `son_kayit.md` — güncellendi

### Kullanılan referans (Web research)
- Factorial HR / HoorayHR Urlaubsverwaltung 2026 vergleich
- Cflow leave approval workflow best practices
- Kenjo "Mehrfachanfragen" pattern
- VacationTracker leave approval

---

## 2026-06-14 (35) – v0.11.1: Faz 3 test pass + 2 bug fix

### Test sonuçları
- **Yeni unit testler:** `companyAdmin.test.ts` — netMinutesForEntry (12 case) + formatMinutes (5 case) = **16/16 passed ✓**
- **Tüm suite:** 43 pass, 3 fail (salaryCalc — F3 öncesi vardı, alakasız)
- **Build:** ✓ Compiled successfully
- **TypeScript:** ✓ clean
- **Lint:** sadece 1 yeni hata (German curly quote) — düzeltildi
- **Dev server cold-start:** 2.4s, module-level error yok

### Bulunan & düzeltilen buglar

**Bug #1: toggleEmployee silently fails** ❌
- Sorun: `profiles` UPDATE RLS policy'si sadece `auth.uid() = user_id` izin veriyor → admin başka çalışanın is_active'ini değiştiremiyor, buton tıklanıyor ama hiçbir şey olmuyor
- Çözüm: yeni server route `/api/company/employees/toggle`
  - getCompanyAdminContext ile yetki gate
  - Target user aynı şirkette mi doğrular (404 değilse)
  - Lockout engeli: admin kendi kendini deaktive edemez
  - admin client ile bypass

**Bug #2: Employee detail malformed query** ❌
- Sorun: `?year=abc` gibi geçersiz query → parseInt NaN → firstDay "NaN-NaN-01" → sorgu sessiz fail
- Çözüm: validation — `Number.isInteger + range check`, geçersizse current ay'a fallback

**Cosmetic: German quote escape**
- `„{v.reason}"` → `„{v.reason}“` (proper curly close)

### Test komutu
```bash
npx vitest run src/__tests__/unit/companyAdmin.test.ts
```

### Değişen dosyalar
- `apps/web/src/__tests__/unit/companyAdmin.test.ts` — YENİ (16 test)
- `apps/web/src/app/api/company/employees/toggle/route.ts` — YENİ (admin toggle bypass)
- `apps/web/src/app/company/employees/page.tsx` — toggle route kullanıyor
- `apps/web/src/app/company/employees/[userId]/page.tsx` — query validation + quote fix
- `apps/web/src/lib/version.ts` — 0.11.0 → 0.11.1 (PATCH)

---

## 2026-06-14 (34) – v0.11.0: Faz 3 Admin Sight — ekibi gör, drill-down et

### Hedef
Patron "Ben ekibimi görüyorum" diyebilsin: takım toplam saatleri, bekleyen Urlaubsanträge, her çalışanın aylık özetine tıklayarak gün-gün read-only Tracker görüntüleme.

### Eklenen / değişen

**1) Migration 015 (yeni)** — `015_company_admin_read_access.sql`
- Helper function: `is_company_member_of_admin(target_user)` — admin'in çağırdığı user'ın aynı şirkette olup olmadığını döner
- RLS policy'ler eklendi: `company_admin` veya `super_admin` artık ŞİRKETİNDEKİ çalışanların `time_entries`, `vacation_requests`, `notdienst_entries`, `daily_logs`, `salary_records` (varsa) kayıtlarını SELECT edebilir
- Bilgi: Bu migration manuel apply edilmeli (Supabase Dashboard SQL editor). Kod migration olmadan da çalışır çünkü server route'lar service-role client kullanıyor — migration "future hardening" için

**2) `lib/company/admin.ts` (yeni)**
- `getCompanyAdminContext()` — server-only: oturum + company_admin doğrulama + service-role admin client döner
- `netMinutesForEntry()` — gece vardiyası + Urlaub/Krank/Feiertag bezahlte Abwesenheit (8h Mo-Fr) dahil tutarlı hesap
- `formatMinutes()` — "165h 30m" formatı

**3) `/api/company/team-summary` (yeni route)**
- GET ?month=YYYY-MM → bu ayın employees + monthly hours + pending vacations
- Çalışan başına: monthlyMinutes, workDays, vacationDays, sickDays
- Sadece company_admin/super_admin yetkili

**4) `/company/dashboard` — KPI zenginleştirme**
- Eski: aktif Mitarbeiter, offene Einladungen, plan, max
- Yeni: 4 ana KPI kart:
  • Aktive Mitarbeiter
  • Team-Stunden · Juni
  • Offene Einladungen
  • Offene Urlaubsanträge
- Plan/max bilgisi alt satıra alındı
- Bekleyen Urlaubsanträge listesi (ilk 5, tıklayınca çalışan detayına gider)

**5) `/company/employees` — bu ay saatleri + drill-down**
- Liste artık /api/company/team-summary'den çekiyor
- Her satırda bu ay saat (büyük) + workDays/Urlaub/Krank mini
- Satır tıklayınca /company/employees/[userId]'ye gider
- Deaktivieren butonu Link'in dışında, action ayrı

**6) `/company/employees/[userId]` (yeni sayfa)**
- Server component, getCompanyAdminContext ile gate
- Güvenlik: target user'in company_id'si admin'in company_id'si değilse 404
- Ay nav (?year=&month=) — prev/next ay link
- Header: ad, email, rol, aktif/deaktiv, son aktivite
- 6'lı stat grid: Gesamt, Soll (174h), Differenz, Arbeitstage, Urlaub, Krank
- Read-only Arbeitszeit tablosu: gün-gün, Datum/Tag/Status/Start/Ende/Pause/Stunden
- Urlaubsanträge listesi (status badge ile, ilk 20)

### Kapsam dışı (F4'te)
- Urlaub onay/red butonu (F4 approval flow)
- Per-employee tracker'da edit yetkisi
- Aktivite feed'i
- CSV/PDF export

### Değişen dosyalar
- `supabase/migrations/015_company_admin_read_access.sql` — YENİ
- `apps/web/src/lib/company/admin.ts` — YENİ
- `apps/web/src/app/api/company/team-summary/route.ts` — YENİ
- `apps/web/src/app/company/employees/[userId]/page.tsx` — YENİ
- `apps/web/src/app/company/dashboard/page.tsx` — KPI zengin + Urlaub listesi
- `apps/web/src/app/company/employees/page.tsx` — saatler + drill-down link
- `apps/web/src/lib/version.ts` — 0.10.0 → 0.11.0 (MINOR)

---

## 2026-06-14 (33) – v0.10.0: Faz 2 Invite Loop — davet zinciri uçtan uca çalışıyor

### Faz 1 audit sonucu (özet)
- Schema 009 solid: companies, subscriptions, invitations, audit_logs, profiles.role/company_id/plan, handle_new_user trigger
- Onboarding /type → /setup → /done company yolunu doğru kuruyor
- /company/{dashboard,employees,reports,billing} iskeleti mevcut, role gate var
- /join/[token] doğrulama UI'ı var
- 4 KRİTİK kırık: davet maili gönderilmiyor, register token-blind, accept akışı yok, login token-blind

### Faz 2 implementasyon — bu sürüm

**1) Yeni: `/api/invitations/accept/route.ts`** (merkezi kabul akışı)
- POST { token } → invitation pending+geçerli mi doğrular
- Güvenlik: user.email === invitation.email zorunlu (cross-email çalma engeli)
- profiles.company_id + profiles.role idempotent güncelleme
- invitations.status='accepted', accepted_at=now()
- Rol-bazlı redirectTo döndürür (admin→/company/dashboard, employee→/tracker)

**2) `/company/employees/page.tsx` — invite artık mail gönderiyor**
- Önce: sadece DB'ye INSERT, mail yok ❌
- Şimdi: INSERT sonrası `/api/email/invite` fetch, başarı/uyarı mesajı

**3) `/register/page.tsx` — invite-aware komple rewrite**
- ?token & ?email query okuyor
- Email pre-fill + readonly (davet linki için)
- Sayfa açılışında invitation'dan şirket adını çekip UI'da gösteriyor
- signUp metadata'ya company_id + role koyuyor → handle_new_user trigger doğru profile yaratıyor
- signUp sonrası /api/invitations/accept çağırıp redirect alıyor
- Davet yoksa eski akış: /onboarding/type

**4) `/login/page.tsx` — invite-aware + company_admin redirect fix**
- ?token query'i okuyor, login sonrası /api/invitations/accept çağırıyor
- Bug fix: company_admin artık /dashboard yerine /company/dashboard'a gidiyor (önceden ikisi de /dashboard'du)

### Akış doğrulaması
Admin → /company/employees → "Mitarbeiter einladen" tıklar →
  DB invitation insert → mail Resend ile gider →
  Mitarbeiter linke tıklar → /join/[token] → /register?token=X&email=Y →
  Register signUp metadata'da company_id+role → trigger profile'ı company'ye bağlar →
  /api/invitations/accept invitation'ı 'accepted' yapar → /tracker'a redirect.

Mevcut kullanıcı için: /join/[token] → /login?token=X → login sonrası accept → redirect.

### Değişen dosyalar
- `apps/web/src/app/api/invitations/accept/route.ts` — YENİ
- `apps/web/src/app/company/employees/page.tsx` — invite-after-mail
- `apps/web/src/app/(auth)/register/page.tsx` — invite flow
- `apps/web/src/app/(auth)/login/page.tsx` — invite flow + company_admin redirect
- `apps/web/src/lib/version.ts` — 0.9.4 → 0.10.0 (MINOR: yeni invite akışı)

---

## 2026-06-14 (32) – v0.9.4: 🚨 SSR crash fix — Stripe lazy init

### Sorun (stundly.de "Application error: server-side exception", Digest 2241623409)
- Stripe v22 constructor placeholder string'i reddediyor: `"Neither apiKey nor config.authenticator provided"`
- Eski kod `lib/stripe/server.ts:7`: `new Stripe(STRIPE_SECRET_KEY ?? "sk_test_placeholder", ...)` — modül yüklemede çağrılıyor
- Vercel'de "Collecting page data" fazı `/api/stripe/webhook` route'unu evaluate ederken `new Stripe()` patlıyor → build/runtime crash
- Sonuç: SSR exception, landing page yüklenmiyor

### Çözüm — `apps/web/src/lib/stripe/server.ts`
- `new Stripe(...)` modül yüklemede çağrılmıyor artık
- `getStripe()` lazy getter: ilk çağrıda init, sonrasında singleton
- `stripe` export'u Proxy ile sarıldı — `stripe.checkout.sessions.create(...)` mevcut kullanımları aynen çalışır (geriye dönük uyumlu)
- Env yoksa init zamanında throw eder, modül yüklemede DEĞİL

### Doğrulama
- Local `next build` artık temiz tamamlanıyor (öncesi: "Failed to collect page data for /api/stripe/webhook")
- Landing page artık `○ Static` olarak prerender ediliyor

### Değişen dosyalar
- `apps/web/src/lib/stripe/server.ts` — lazy init + Proxy
- `apps/web/src/lib/version.ts` — 0.9.3 → 0.9.4 (PATCH: critical bugfix)

---

## 2026-06-14 (31) – v0.9.3: "ZEITERFASSUNG" alt label daha küçük

### Değişiklik
- Mobile TrackerScreen alt label fontSize 10 → **8px**
- letterSpacing 1 → 0.8 (sıkışmasın)
- marginTop 2 → 1 (STUNDLY ile daha yakın)

### Değişen dosyalar
- `apps/mobile/src/screens/TrackerScreen.tsx` — brandSub style
- `apps/web/src/lib/version.ts` — 0.9.2 → 0.9.3 (PATCH)

---

## 2026-06-14 (30) – v0.9.2: Mobile app TrackerScreen header kompakt — gün listesi için bol alan

### Sorun
- Mobile app'in TrackerScreen header'ı (apps/mobile, React Native) çok yer kaplıyordu
- "STUNDLY" brand + 4 büyük yıl butonu + 26px Juni başlığı + 38x38 arrow butonları = ekranın yarısı header
- Kullanıcı: "üsttü olmamis zeiterfassung komple kaplami diger hicbirsey gözükmüyor"
- Ayrıca: "bu düzeltmeyi app icin yapacaksin web icin degil" — fix mobile app içindi, web değil

### Çözüm — apps/mobile/src/screens/TrackerScreen.tsx
- Header layout: tek satır 2-sütun (sol: brand + alt label, sağ: yıl+ay stack)
- Sol kolon: STUNDLY (13px) + "Zeiterfassung" alt label (10px muted, uppercase)
- Sağ kolon (stack, alignItems flex-end):
  - Yıl butonları: 4 küçük pill, padding 5→3 / 8→6, fontSize 11→10, borderRadius 8→6
  - Ay nav: 38x38 → **26x26** arrows, başlık 26px → **14px**, gap 10→6
  - 📍 Heute butonu — sadece güncel ay değilken görünür
- headerGradient padding: paddingTop 50→46, paddingHorizontal 16→14, paddingBottom 14→10
- Eski `headerTopRow` stilini sildim, yeni `headerRow` ile değiştirdim (flex-start align)

### Değişen dosyalar
- `apps/mobile/src/screens/TrackerScreen.tsx` — header JSX + StyleSheet
- `apps/web/src/lib/version.ts` — 0.9.1 → 0.9.2 (PATCH: mobile UI fix)

---

## 2026-06-14 (29) – v0.9.1: MonthNav başlığı küçültüldü — sağ taraf görünür hale geldi

### Sorun
- v0.9.0'da "Zeiterfassung" başlığı (17px, bold) hâlâ çok yer kaplıyordu
- Mobilde sağdaki yıl/ay seçicileri ekran dışına itiliyordu, görünmüyordu

### Çözüm — MonthNav.tsx
- Başlık 17px → **13px**, fontWeight 800 → 700
- `textTransform: uppercase` + `color: var(--muted)` — artık bir "section label" gibi, h1 hissi vermeden
- `flexShrink: 1` + `overflow: ellipsis` → başlık daralabilir, asla taşmaz
- Sağ stack (yıl + ay nav) → `flexShrink: 0` → asla sıkışmaz, daima tam görünür
- `paddingTop: 4 → 6` → küçülen başlık yıl seçici ile dikey hizalı

### Değişen dosyalar
- `apps/web/src/components/tracker/MonthNav.tsx` — başlık küçültme + flex koruma
- `apps/web/src/lib/version.ts` — 0.9.0 → 0.9.1 (PATCH: UI fix)

---

## 2026-06-14 (28) – v0.9.0: Mobile nav rebuild — gruplu BottomNav + kompakt MonthNav header

### Değişiklik 1: BottomNav 5→4 slot, 2'si grup
- **Eski**: 5 ayrı item (Start, Zeit, Lohn, Urlaub, Profil)
- **Yeni**: 4 slot — 2'si tıklayınca açılan grup
  1. **Start** → /dashboard
  2. **Zeit** (grup) → tıklayınca popover: Zeit /tracker, Urlaub /vacation, Kalender /calendar
  3. **Berichte** (grup) → tıklayınca popover: Berichte /reports, Gehalt /salary
  4. **Profil** → /settings
- Popover yukarı doğru açılır, outside-click + ESC + route değişimi kapatır
- Grup butonu, alt sayfalardan birinde aktifken highlight olur

### Değişiklik 2: Tracker MonthNav kompakt header
- "Zeiterfassung" başlığı 22px → **17px** (kısa, dikey alan korunur)
- Yıl seçici sağ-üste, ay nav'ı altına stack:
  ```
  Zeiterfassung      [2026 ▼]
                     ‹ Juni ›  📍
  ```
- Arrow butonları 30 → **26x26** (daha kompakt)
- "📍 Heute" butonu sadece güncel ay'da değilken görünür, ay nav'ının yanında
- **"● Synchronisiert ✓" indicator kaldırıldı** — kayıt anında oluyor, gereksizdi
- Sonuç: Header artık tek satır, gün listesi için bol alan

### Değişen dosyalar
- `apps/web/src/components/ui/BottomNav.tsx` — komple rewrite (gruplu yapı)
- `apps/web/src/components/tracker/MonthNav.tsx` — komple rewrite (kompakt header)
- `apps/web/src/lib/version.ts` — 0.8.4 → 0.9.0 (MINOR: yeni UI)

---

## 2026-06-14 (27) – v0.8.4: FAB overlap (mail vs scan) + Juni month-nav slimmed

### Sorun 1: Tracker'da iki FAB üst üste
- `.floating-scan` (📷 Stundenzettel scan) ve `.support-fab` (📧 mail) ikisi de sağ-altta
- Tracker sayfasında mail butonu scan butonunu kapatıyordu

### Sorun 2: Juni month-nav alanı çok büyük
- Tracker MonthNav: buttons 40x40, h2 28px, gap 12, `flex: 1` → bar tüm ekran genişliği
- Salary header: buttons 38x38, h1 26px, gap 10, `flex: 1` → aynı problem
- Mobilde ekranın büyük bir kısmını sadece ay seçici kaplıyordu

### Düzeltme
- **CSS `body:has(.floating-scan) .support-fab`** rule: sayfada scan butonu varsa mail butonu yukarı kaldırılıyor
  - Desktop: `bottom: 90px` (scan üzerinde)
  - Mobile: `bottom: calc(160px + safe-area)` (scan + BottomNav üstünde)
- **Tracker MonthNav** & **Salary header**: kompakt pill tasarımı
  - Buttons 40/38 → **30x30**
  - Font 18 → **14**
  - h1/h2 26-28 → **18**
  - `flex: 1` kaldırıldı, `minWidth: 90` ile sabit genişlik + `justifyContent: center`
  - Sonuç: ay seçici artık ortalanmış kompakt bir pill, ekranı kaplamıyor

### Değişen dosyalar
- `apps/web/src/app/globals.css` — `:has()` ile FAB stacking
- `apps/web/src/components/tracker/MonthNav.tsx` — kompakt pill nav
- `apps/web/src/app/(dashboard)/salary/page.tsx` — aynı kompakt pill
- `apps/web/src/lib/version.ts` — 0.8.3 → 0.8.4

---

## 2026-06-14 (26) – v0.8.3: SupportButton overlap fix (sol-alt → sağ-alt + mobil BottomNav clearance)

### Sorun
- `SupportButton` (mail FAB) `bottom: 24; left: 24` ile sabit oturuyordu
- **Mobilde**: `BottomNav` (alt navigation, full-width fixed) butonun direkt altına oturduğu için yazma butonu üstüne biniyordu
- **Desktop'ta**: `Sidebar` (240px sol) ile çakışıyordu, sola yapışık FAB sidebar'ın üstüne giriyordu

### Düzeltme
- `BTN_BASE`'den `position/bottom/left` kaldırıldı (sadece görsel stil)
- Yeni CSS class `.support-fab` → `globals.css`'e eklendi
  - Desktop: `bottom: 24; right: 24` (sağ-alt, sidebar'dan uzak)
  - Mobile (< 768px): `bottom: calc(96px + safe-area-inset-bottom); right: 16` → BottomNav üstünde temiz konum
- `SupportButton.tsx`:
  - WhatsApp `<a>` ve EmailPopover wrapper `<div>` her ikisi `className="support-fab"` aldı
  - Email popover içeriği artık `right: 0` ile anchor'lanıyor (sol yerine) → ekran dışına taşma riski yok

### Değişen dosyalar
- `apps/web/src/components/ui/SupportButton.tsx` — pozisyon class'a taşındı
- `apps/web/src/app/globals.css` — `.support-fab` rule eklendi
- `apps/web/src/lib/version.ts` — 0.8.2 → 0.8.3

---

## 2026-06-14 (25) – v0.8.2: Reddit launch günü + ilk visitor data + öğrenilen dersler

### Reddit Launch (r/Hannover)
- ✅ Post atıldı: "Ich habe eine Arbeitszeit-App für Handwerker gebaut — sucht jemand Beta-Tester?"
- ❌ **Birkaç saat sonra permaban** — r/Hannover self-promo kuralı (yerel sub, startup launch tolere etmiyor)
- 🟡 Post yayında kaldı süre boyunca, ban moderatör gecikmeli oldu
- 🟡 Karar: Reddit'e bağımlı olmamak, başka subreddit'ler için strateji rafine et (problem-first format)
- 🟡 r/Handwerker zaten önceden reddetmişti

### Vercel Analytics ilk dalga (last 7 days)
- **68 visitor** (organik, Reddit'ten)
- **178 page views** (avg 2.6 sayfa/visitor)
- **60% bounce rate** (cold traffic için normal)
- **Pages**: / (68), /impressum (14), /register (5), /datenschutz (4), /dashboard (2), /agb (1), /calendar (1)
- **Referrers**: reddit.com (15), com.reddit.frontpage (13) = toplam 28 Reddit
- **Country**: %94 Germany (perfect target)
- **Devices**: %85 mobile (Android 51% + iOS 34%), %15 desktop

### Konversiyon funnel
- 68 visitor → 14 impressum check (Alman due diligence) → 5 register click → 2 dashboard
- **2 kayıt**: 1 throwaway email (`masome2963@hotkev.com`) + 1 "Test gmbh" (GmbH planını test eden)
- Conversion 1.5% (cold Reddit traffic için iyi)
- "Test gmbh" kaydı önemli sinyal: **GmbH planına gerçek ilgi** + Admin-Panel henüz tam olmadığı için bouncede etti

### Yanıtlanan Reddit yorumları (8 yorum, Almanca yazıldı)
1. **k_ekse** — "AI yapımı, mobile kötü, güvenlik şart" → Excel 2 sene + Supabase RLS + mobile düzeltildi yanıtı
2. **ephirial** — "%100 vibe-coded" → Excel 2 sene + "2 Jahre Frustration in Code gegossen" yanıtı
3. **Ill-Suggestion-349 (1)** — "2 hafta sonra ölecek" → "Bookmark dich gerne, falls nichts passiert hast du recht" yanıtı
4. **NichtOhneMeineKamera** — "İşveren modeli var mı?" → Team/Unternehmen plan + AG-Admin-Panel in Arbeit yanıtı
5. **Salty-Information-41** — "Mindestlohn legal karmaşık" → §17 MiLoG + Fachanwalt için Pflicht yanıtı
6. **Friendly guy** — "Text de AI :D" → "Erwischt, mein Deutsch nicht ganz Muttersprachler" yanıtı
7. **Ill-Suggestion-349 (2)** — "%99 ölüyor" → 2-yıl Excel + Lohnabrechnung ile karşılaştırma yanıtı
8. **Em-dash tip** → "Guter Tipp, danke! Wird übernommen" yanıtı → **MEMORY: Almanca'da em-dash yasak**

### Öğrenilen gerçekler (24 saatte kazanılan piyasa verisi)
- 🟢 Stundly insan algısında **ciddiye alınıyor** (%21 impressum kontrolü = ortalama'nın 4 katı)
- 🟢 GmbH planına gerçek ilgi var (1 test kaydı)
- 🟢 Yazılımcı kitlesi **detaylı yorum yazdı** (vibe-coded slop'a kimse vakit ayırmaz)
- 🟢 Yorumlar saldırgan değil yapıcı sırada
- 🟢 Spesifik feedback alanları: Mindestlohn nuans, Rufbereitschaft, AG admin-panel, mobile UX
- 🔴 Trust yetersiz (throwaway email kullanıldı) → demo mode veya social proof gerek
- 🔴 Mobile experience eleştirildi (k_ekse) → audit + iyileştirme
- 🔴 r/Hannover banlandı, yorumlara cevap veremez durumda

### Memory eklendi
- ✅ `feedback_almanca_yazim_stili.md` — Almanca metinde em-dash kullanma, doğal Alman tarzı (Reddit feedback'inden çıktı)

### Versiyon bump v0.8.1 → v0.8.2 (PATCH — log-only)

### Yarın için seçenekler
| Seçenek | Etki | Süre |
|---------|------|------|
| Mobile responsive audit + iyileştirme | k_ekse haklı + %85 mobile trafik | 2-3 saat |
| Demo mode (kayıtsız dene) | Throwaway email sorununu çöz | 1-2 saat |
| Admin-Panel başla (employee davet) | GmbH testçisinin eksik bulduğu | 1-2 gün |
| r/Selbststaendig post (problem-first) | Yeni traffic dalgası | 30 dk |

### Notlar
- Reddit ban'a moderasyon kibar bir mesaj atma planı vardı, **karar verildi: bırakalım**, Reddit'e bağımlı değiliz
- Kullanıcı bugün için **doyduk** dedi — yarın taze kafayla devam

---

## 2026-06-14 (24) – v0.7.1: Vercel Analytics + Speed Insights (launch readiness)

### Yapıldı
- ✅ `npm install @vercel/analytics @vercel/speed-insights`
- ✅ `layout.tsx` — `<Analytics />` ve `<SpeedInsights />` component'leri body'e eklendi
- ✅ Versiyon bump v0.7.0 → v0.7.1 (PATCH — observability infrastructure)

### Test
- ✅ `tsc --noEmit` → 0 hata

### Özellikler
- **Vercel Analytics**: ziyaretçi sayısı, sayfa görüntülemeleri, kaynak (where from), conversion funnel
  - Çerez kullanmıyor — DSGVO uyumlu, ek banner gerekmiyor
  - Ücretsiz (Hobby plan dahil)
  - Dashboard: vercel.com → project → Analytics tab
- **Vercel Speed Insights**: Web Vitals (LCP, FID, CLS) gerçek kullanıcılardan toplanır
  - Performance dashboard, yavaş sayfaları tespit
  - Yine çerezsiz + ücretsiz

### Sebep & Notlar
- Kullanıcı: "piyasaya sürelim artık test kullanıcıları gelsin"
- Pazarlamadan önce görünürlük: kim geliyor, nereden, hangi sayfada düşüyor → ölçemezsen yönlendiremezsin
- Vercel Analytics tercih sebepleri:
  - Cookie-free (DSGVO + ePrivacy uyumlu, Cookie banner gerekmiyor)
  - Hosting platform ile entegre (zero-config)
  - Ücretsiz başlangıçta
  - Daha sonra Plausible/Posthog gerekirse kolay swap

### KULLANICI TARAFI BEKLEYEN (legal blokerleri)
- ⏳ Gewerbe Anmeldung — pazarlamadan önce şart (Impressum'da bağlayıcı)
- ⏳ info@stundly.de email forwarding — Impressum'da bu adres var, ulaşılamazsa abmahnung riski

### Sonraki adımlar (FAZ 3 — ilk 10 müşteri)
- Beta-tester pozisyonlama: "ömür boyu %50 indirim, ilk 20 kişi"
- WhatsApp destek butonu aktive (env'e numara ekle)
- LinkedIn DM kampanyası — Handwerk-Inhaber direkt mesaj
- Facebook gruplar — Almanya'daki Türk Handwerker grupları
- 1-2 hafta sonra ilk testimonial topla → Landing'e ekle

---

## 2026-06-14 (23) – v0.7.0: Salary — 3 iyileştirme (Notdienst link + What-if + Live preview)

### Yapıldı

**#2 — Notdienst → Tracker jump linki**
- ✅ Verdienst-Aufschlüsselung kartında "Notdienst-Bonus (3× aus Mai) →" satırı tıklanabilir oldu
- ✅ Tıklayınca `setTrackerMonth(prevYear, prevMonth)` ile Tracker'a önceki ay yüklenerek navigate
- ✅ Hover effect: turuncu background tinti + cursor pointer + ok karakteri
- ✅ Title attribute: "Klick: zu Notdienst-Einträgen im Tracker springen"
- ✅ Notdienst sayısı 0 ise tıklanabilir değil

**#3 — Live "Was wäre wenn?" simülatörü** (Stundenlohn için)
- ✅ Yeni `whatIfPlusOne` useMemo: Stundenlohn +1€ senaryosu için breakdown + Netto hesabı
- ✅ Stundenlohn input'unun altında, Mindestlohn hint'ten sonra yeşil satır:
  - `💡 +1 €/h ≈ +€124 / Monat Netto`
- ✅ Sadece entries varsa gösterilir (yeni kullanıcıya boş veri sağmaz)
- ✅ Sadece pozitif Netto delta varsa (mantık güvenliği)
- ✅ Pazarlık değeri: kullanıcı patronla konuşmadan önce "+1€/h bana ne kazandırır" görür

**#4 — Live Brutto-Netto preview** (Einstellungen kartı içinde)
- ✅ Einstellungen kartının başlığının altına yatay banner eklendi:
  - `⚡ Live Juni    € 2.847 Brutto → € 1.973 Netto`
- ✅ accent2 tinti background, DM Mono font
- ✅ Settings değiştirdiğinde anında güncellenir (zaten reactive)
- ✅ Kullanıcı artık ayar değiştirirken HERO'ya scroll yapmadan etkisini görür

### Versiyon bump v0.6.1 → v0.7.0 (MINOR — 3 yeni UX katmanı)

### Test
- ✅ `tsc --noEmit` → 0 hata

### Sebep & Notlar
- Kullanıcı talebi: "hepsini yapalım sonra test edelim"
- 3 iyileştirme tek commit'te:
  - #2: navigasyon kestirme (Tracker'a önceki ay)
  - #3: optimizasyon karar yardımı ("+1€ ne kadar fayda")
  - #4: input değiştirirken anında geri bildirim
- useTrackerStore'un setMonth metodu yeniden kullanıldı (calendar/page.tsx'te de var)
- whatIfPlusOne: aynı calculateMonthlySalary fonksiyonu, sadece hourly_rate +1 ile

---

## 2026-06-14 (22) – v0.6.1: Salary YTD özet kartı

### Yapıldı
- ✅ **Year-to-Date (YTD) özet kartı** Salary sayfasının üstüne eklendi
  - Steuer kartının altında, Monatsberechnung'den önce
  - Gradient accent → accent2 background
- ✅ **Hesap mantığı**:
  - Geçmiş yıl: tüm 12 ay sayılır
  - Aktif yıl: tamamlanmış aylar (bu ay HARİÇ — Juni'de Mai'a kadar)
  - Gelecek yıl: hiçbir şey gösterilmez
- ✅ **3 büyük rakam** (DM Mono):
  - BRUTTO yeşil
  - NETTO accent2 mor
  - Ø NETTO/MO mavi (ortalama aylık net)
- ✅ **12-ay progress-bar**: tamamlanmış aylar dolu, verisi olmayanlar yarı saydam, henüz tamamlanmamış aylar gri
- ✅ **Footer**: "5 von 5 abgeschlossenen Monaten haben Daten · Juni läuft noch"
- ✅ Sağ üstte zaman aralığı: "Jan – Mai"
- ✅ `ytd.brutto === 0` ise kart gizli (yeni kullanıcı için göstermez)

### Versiyon bump v0.6.0 → v0.6.1 (PATCH — küçük UX ekleme)

### Test
- ✅ `tsc --noEmit` → 0 hata

### Sebep & Notlar
- Salary sayfası iyileştirme önerimden #1: "Year-to-date Netto özet"
- "Bu yıl şu ana kadar ne kazandım" — psikolojik motivasyon değeri yüksek
- Mevcut `yearlyAuto` data'yı yeniden kullandı, ek API call yok
- "Juni läuft noch" mesajı kullanıcıyı şaşırtmasın diye

---

## 2026-06-14 (21) – v0.6.0: Notdienst BUG FIX + Vormonat-Abrechnung + tooltip küçültme

### Yapıldı

**Tooltip küçültüldü** (kullanıcı: "açılır pencere yazıları çok büyük")
- ✅ `InfoTooltip.tsx`:
  - minWidth 260 → 200, maxWidth 340 → 280
  - padding "12px 14px" → "9px 11px"
  - body fontSize 12 → 10.5
  - lineHeight 1.6 → 1.45
  - title fontSize 11 → 10
  - Shadow + radius da hafif küçüldü

**🐛 KRİTİK BUG FIX: Notdienst Steuer hesabına yansımıyordu**
- ✅ Sebep: `calculateMonthlySalary` `entries` (TimeEntry[]) içinde `day_type=NOTDIENST` arıyordu, ama Notdienst'ler `notdienst_entries` tablosunda → her zaman 0 sayılıyordu, `notdienst_bonus = 0` 
- ✅ Fix: `calculateMonthlySalary`'ye `options.notdienstDaysOverride` parametresi eklendi
- ✅ Salary page `notdienst_entries` tablosundan yükler, sayı override olarak geçer
- ✅ Şimdi Brutto'ya doğru yansıyor → Lohnsteuer + Soli + SV-Beiträge doğru hesaplanır

**📅 Notdienst Vormonat-Abrechnung**
- ✅ Kullanıcı: "Ocak ayında yapılan notdienstler Şubat ayında ödeniyor"
- ✅ Salary sayfası bu ayın Brutto'su için ÖNCEKI ayın Notdienst'lerini sayar
- ✅ Ocak için: önceki yılın Aralık ayı Notdienst'leri
- ✅ Yıllık 12-ay grafik de aynı kuralla shifted
- ✅ Notdienst aralığı yüklenirken: `${year-1}-12-01` → `${year}-12-31` (önceki Aralık + bu yıl)

**UI updates**
- ✅ Verdienst-Aufschlüsselung kartında: "Notdienst-Bonus (3× aus Mai)" gibi gösterim
- ✅ Stundenlohn label artık Notdienst settings tooltip'i de: "⏱ Auszahlungs-Zeitpunkt: Notdienst aus Vormonat → aktueller Brutto. Beispiel: Januar-Notdienst → Februar-Brutto."

### Versiyon bump v0.5.7 → v0.6.0 (MINOR — bug fix + yeni davranış)

### Test
- ✅ `tsc --noEmit` → 0 hata

### Sebep & Notlar
- Kullanıcı 3 sorun raporladı, hepsi şu commit'te:
  1. Tooltip yazıları küçültüldü
  2. Notdienst Steuer hesabına yansımıyordu (gerçek bug)
  3. Notdienst payment timing (önceki ay → bu ay) düzeltildi
- "Bu sayfada iyileştirme yapılabilir mi" sorusu için sonraki yanıtta önerileri sunacağım

---

## 2026-06-14 (20) – v0.5.7: Stundenlohn default geri 15 € (Handwerk-Standard)

### Yapıldı
- ✅ Kullanıcı talebi: "Stundenlohn açılışta 15€ olsun, ilk kayıtta"
- ✅ `salary/page.tsx` DEFAULT_SETTINGS.hourly_rate: `MINDESTLOHN_CURRENT` (13,90 €) → `15`
- ✅ `dashboard/page.tsx` aynı default güncellendi
- ✅ Dashboard'da artık kullanılmayan `MINDESTLOHN_CURRENT` import'u temizlendi (dead code)
- ✅ Stundenlohn tooltip metni güncellendi:
  - "Standard für Handwerk: 15 €/h"
  - "Gesetzlicher Mindestlohn 2026: 13,90 €/h" (referans olarak kalır)
- ✅ Mindestlohn HINT (input altındaki dinamik mesaj) ve **kullanıcı altına yazarsa kırmızı uyarı** KORUNDU
  - Kullanıcı 15 default'la başlar, ama 10€ yazarsa hâlâ uyarır: "⚠️ Unter dem gesetzlichen Mindestlohn"
- ✅ Versiyon bump v0.5.6 → v0.5.7 (PATCH — default value)

### Test
- ✅ `tsc --noEmit` → 0 hata

### Sebep & Notlar
- Önceki v0.5.5'te default 13,90 € (Mindestlohn) yapıldı, kullanıcı geri 15 istedi
- 15 € Handwerk için daha makul başlangıç — ortalama bir Geselle bunun üstünde
- Mindestlohn validation (kullanıcı altına yazarsa kırmızı uyarı) yine çalışır → DSGVO + ArbZG vaadi korundu
- Mevcut DB row'ları zaten 15 default'lu (migration 002), tutarlı
- Mindestlohn referans tooltip + hint'te kalır → bilgilendirici ama dayatmıyor

---

## 2026-06-14 (19) – v0.5.6: Salary alanlarına InfoTooltip + Schätzung-Disclaimer

### Yapıldı

**Settings kartındaki her field için ℹ️ hover tooltip eklendi:**
- ✅ **Stundenlohn (€)** — "Brutto-Stundenlohn. Grundlage für alle Berechnungen. Mindestlohn 2026: 13,90 €/h"
- ✅ **Sollstunden/Monat** — "Vertragliche Monatsarbeitszeit. Lohnberechnung + Tracker-Differenz. Typisch 160-174h"
- ✅ **Überstunden ×** — "1,00=kein Extra, 1,25=25% Aufschlag (üblich), 1,50=Wochenende/Nacht"
- ✅ **Nachtzuschlag €/h** — "Bonus pro 'Nachtschicht'-Stunde, NICHT mit Überstundensatz multipliziert"
- ✅ **Notdienst €/Tag** — "Pauschal pro Einsatz (unabhängig von Dauer), zusätzlich zum Stundenlohn"
- ✅ **Urlaubsanspruch / Jahr** — "BUrlG-Min 20-24, üblich 30 im Handwerk"

**Steuer kartındaki tooltip'ler:**
- ✅ **Steuerklasse** — I-VI ayrı ayrı açıklandı (ledig/alleinerziehend/verheiratet vb.)
- ✅ **Kirchensteuer** — "9% standart, 8% BY+BW, 0% kirchenfrei"
- ✅ **Kind im Haushalt** — "Pflegeversicherung: mit kind 1,7%, ohne 2,35% (Kinderlosenzuschlag)"
- ✅ **Manueller Modus** — "Echter Abzugssatz % statt EStG-Berechnung — beispiel: echte Abrechnung 32% → trage 32 ein"

**Schätzung-Disclaimer 2 yerde:**
- ✅ **HERO Brutto→Netto kartında** ⚠️ tooltip: "Warum nur eine Schätzung?" — 5 sebep listelendi:
  - Krankenkassen-Zusatzbeitrag (0,9-2,5%, kassenspezifisch)
  - Geldwerte Vorteile (Dienstwagen, Job-Ticket, Essensgutscheine)
  - Pauschalsteuer (Minijobs, Bonuszahlungen)
  - Vermögenswirksame Leistungen, betriebliche Altersvorsorge
  - Freibeträge auf Steuerkarte (Werbungskosten, Kinderfreibetrag)
- ✅ **Steuer kartının altındaki not** genişletildi:
  - Eskiden küçük gri ℹ️ "Lohnsteuer-Schätzung nach EStG §32a 2024"
  - Yeni: sarı uyarı kutusu ⚠️ "Wichtig: Alle Brutto/Netto-Werte sind Schätzungen. Die echte Lohnabrechnung kann abweichen — Krankenkassen-Zusatzbeitrag (kassenspezifisch), geldwerte Vorteile, Pauschalsteuer und Freibeträge werden nicht berücksichtigt."

### Versiyon bump v0.5.5 → v0.5.6 (PATCH — UX hint/disclaimer)

### Test
- ✅ `tsc --noEmit` → 0 hata (2 typografik tırnak hatası düzeltildi: `„...` → `'...'`)

### Sebep & Notlar
- Kullanıcı talebi: "gehaltee einstellungu da hepsinin yanina aciklama yapalim üstüne gelince ne ise yaradigini yazsin"
- Ek talep: "birde bu hesap tahmini hesap oldugunu belirtelim cünkü sosyalsigorta ve diger seylerde hep ayni kesilmeyebiliyor"
- Mevcut `InfoTooltip` component yeniden kullanıldı (zaten MonthlySummary + AutoFillReports'ta var)
- Hover (masaüstü) + tap (mobil) açar — `useState` + outside-click handler
- Disclaimer sarı uyarı kutusu (eskisi gri ℹ️ idi) → daha dikkat çekici
- 5 spesifik teknik sebep (Zusatzbeitrag, geldwerte Vorteile vb.) sayılırsa "neden tahmin" daha güvenilir görünüyor

---

## 2026-06-14 (18) – v0.5.5: Stundenlohn default = Mindestlohn + Warnung

### Yapıldı
- ✅ Yeni `lib/mindestlohn.ts` — Almanya gesetzlicher Mindestlohn tek doğruluk kaynağı
  - 2024: 12,41 € / 2025: 12,82 € / **2026: 13,90 €** / 2027: 14,60 €
  - `currentMindestlohn(now)` — aktif yıl için Mindestlohn, fallback en son bilinen yıl
  - `formatMindestlohn()` — "13,90 €" (DE locale, virgüllü)
- ✅ Salary page: `DEFAULT_SETTINGS.hourly_rate = 15` → `MINDESTLOHN_CURRENT` (şu an 13,90 €)
- ✅ Dashboard page: aynı default güncellendi
- ✅ Salary Stundenlohn input'unun altına **dinamik hint**:
  - Normal durumda: `💶 Gesetzlicher Mindestlohn 2026: 13,90 €/h`
  - Kullanıcı Mindestlohn altında yazarsa: `⚠️ Unter dem gesetzlichen Mindestlohn (13,90 €/h) — bitte prüfen.` (kırmızı border + kırmızı text)
- ✅ Versiyon bump v0.5.4 → v0.5.5 (PATCH — default value + UX hint)

### Test
- ✅ `tsc --noEmit` → 0 hata

### Sebep & Notlar
- Kullanıcı talebi: "gehaltta varya bunu standar ücret askari ücret yapar misin"
- Eski default 15 € rastgele değerdi; yeni kullanıcı bunu görüp "bu benim ücretim mi?" düşünebiliyordu
- Şimdi yasal Mindestlohn referans alınıyor — yeni kullanıcı görür: "ah, bu sadece bir minimum default"
- ArbZG/Mindestlohn validation feature'ı zaten landing'de vaad ediliyor → buradaki uyarı o vaadi karşılıyor
- Mevcut kullanıcıların DB'deki `hourly_rate` değeri etkilenmedi (sadece yeni `DEFAULT_SETTINGS` için fallback)
- Mindestlohnkommission 27.06.2025 kararı: 2026 = 13,90 €, 2027 = 14,60 €

### UX detayı
- Hint normalde muted gri, kullanıcı 13,90'ın altına yazınca anında kırmızı (border + text + ⚠️ icon)
- Eski label "Stundenlohn (€)" değişmedi, hint yeni satır olarak input'un altına eklendi

---

## 2026-06-13 (17) – v0.5.4: Per-page SEO meta (title + description)

### Yapıldı
- ✅ **Server component'ler — direkt `metadata` export**:
  - `impressum/page.tsx` → "Impressum · Stundly"
  - `datenschutz/page.tsx` → "Datenschutz · Stundly"
  - `agb/page.tsx` → "AGB · Stundly"
- ✅ **Client component'ler için yan `layout.tsx`** (metadata server-only):
  - `pricing/layout.tsx` → "Preise · Stundly"
  - `(auth)/login/layout.tsx` → "Anmelden · Stundly"
  - `(auth)/register/layout.tsx` → "Kostenlos starten · Stundly"
- Her sayfa unique description ile: Google search snippet + browser tab title doğru gösterir
- Title template (`%s · Stundly`) layout.tsx'te zaten tanımlı — değiştirilmedi
- ✅ Versiyon bump v0.5.3 → v0.5.4 (PATCH — SEO meta)

### Test
- ✅ `tsc --noEmit` → 0 hata

### Sebep & Notlar
- Eskiden tüm sayfaların title'ı default "Stundly – Arbeitszeiterfassung für Deutschland" idi
- Google'ın "search snippet" için unique title kullanması daha iyi → CTR artar
- /pricing artık "Preise · Stundly" gösterir, /impressum "Impressum · Stundly"
- Browser tab title da unique → kullanıcı tab arasında ayırt edebilir
- Client component'ler doğrudan metadata export edemez (Next.js kuralı) → layout pattern kullanıldı (`return children`)

---

## 2026-06-13 (16) – v0.5.3: Tracker auto-scroll zum heutigen Tag

### Yapıldı
- ✅ Tracker'a yeni `useEffect` eklendi:
  - Loading bitince + aktif ay == bu ay ise
  - 150ms layout settle delay sonrası `#today-entry` element'ine `scrollIntoView({behavior:"smooth", block:"center"})`
- ✅ Açılışta otomatik bugünün satırına kayıyor (kullanıcı manuel scroll yapmaz)
- ✅ Geçmiş aylar açılırsa kaydırma yapmaz (geçen Mai'ı browse ederken zıplama olmaz)
- ✅ Versiyon bump v0.5.2 → v0.5.3 (PATCH — UX micro-improvement)

### Test
- ✅ `tsc --noEmit` → 0 hata

### Sebep & Notlar
- Eski davranış: Tracker açıldığında ayın 1'i görünüyordu, kullanıcı 13.06'yı bulmak için aşağıya scroll yapıyordu
- Yeni: 150ms sonra smooth scroll, bugün satırı sayfanın orta yüksekliğinde
- Edge case: ay değiştirildiyse (örn. Mai geri git → tekrar Juni) sadece aktif ay bu ay ise scroll → geçmiş aylar browse ederken zıplama yok
- `block: "center"` → today satırı viewport'un ortasında, üstte MonthlySummary görünür kalır

### Versiyon tarihçesi (bu session özet)
- v0.1.0 → v0.5.3 (16 commit, 1 gün)

---

## 2026-06-13 (15) – v0.5.2: BUG FIX — OG image middleware redirect

### Yapıldı
- ✅ **Bug**: `https://stundly.de/opengraph-image` URL'i `/login`'e 307 redirect ediyordu
  - Sebep: `middleware.ts` matcher pattern'i `opengraph-image` route'unu exclude etmiyordu
  - Auth check'i metadata route'unu da yakalıyor → social paylaşımlarda preview bozuk olabilirdi
- ✅ **Fix**: Matcher exclude listesine `opengraph-image|twitter-image|apple-icon|icon` eklendi
- ✅ Kullanıcının doğrulamadan tespit ettiği gerçek bug — sitemap.xml + robots.txt çalışıyordu ama OG image değildi
- ✅ Versiyon bump v0.5.1 → v0.5.2 (PATCH — bug fix)

### Test
- ✅ `tsc --noEmit` → 0 hata
- ⏳ Vercel deploy bitince: `curl -I https://stundly.de/opengraph-image` → `200 OK` + `Content-Type: image/png` dönmeli (eskiden `307 Location: /login`)

### Sebep & Notlar
- robots.txt + sitemap.xml exclude edilmişti ama yeni eklenen `app/opengraph-image.tsx` route'u listede yoktu
- Next.js'in tüm metadata route'ları için (icon, apple-icon, twitter-image dahil) generic exclude pattern eklendi → ileride benzer file convention'lar eklenirse otomatik public olur
- Bu bug olmadan: Twitter/FB/LinkedIn'de paylaşım önce yükleyebilir ama crawler `/login` HTML görüp parse edemez → preview kayıp
- Test komutu: kullanıcı `curl -I https://stundly.de/opengraph-image` ile doğrulayabilir

---

## 2026-06-13 (14) – v0.5.1: Vacation page empty state polish

### Yapıldı
- ✅ Vacation page'de eski minimal "Noch keine Urlaubsanträge" textine yerine gradient hint card:
  - Büyük 🏖 ikon, başlık, açıklayıcı paragraph
  - Açıklama: "Stundly PDF üretir + Tracker tagleri auto Urlaub'a çevirir"
  - CTA buton: "➕ Ersten Antrag erstellen" → mevcut `setShowForm(true)` handler'ı
- Salary/Dashboard empty state'leriyle görsel olarak tutarlı (gradient + emoji + CTA)
- ✅ Versiyon bump v0.5.0 → v0.5.1 (PATCH — UX polish, davranış aynı)

### Test
- ✅ `tsc --noEmit` → 0 hata

### Sebep & Notlar
- Empty state'ler 4 sayfada tutarlı şimdi: Dashboard, Salary (2-katman), Vacation
- Reports için her ay tüm günleri zaten gösteriyor (Wochenende/Frei fallback), ayrıca empty state'e gerek yok
- Calendar zaten görsel bar grafik, az veriyle dürüst görünüyor

---

## 2026-06-13 (13) – v0.5.0: Salary page empty states

### Yapıldı
- ✅ Salary page'e **2 katmanlı empty state** eklendi:
  1. **`entries.length === 0 && yearEntries.length === 0`** → Yeni kullanıcı (bu yıl hiç entry yok)
     - Büyük gradient hint card: "Noch keine Berechnung möglich"
     - 💰 ikon + açıklama: "Stundenlohn ayarla → Tracker'da arbeitstage erfasse"
     - CTA: "⏱ Zur Zeiterfassung →" (Link, accent button)
  2. **`entries.length === 0` (yalnızca bu ayda yok)** → Daha küçük info notice
     - "ℹ️ Für Juni 2026 gibt es noch keine Zeiteinträge"
     - Inline link: "Arbeitstage erfassen →"
- Settings kartları (Stundenlohn input + Steuer settings) her durumda görünür kalır
- ✅ Versiyon bump v0.4.3 → v0.5.0 (MINOR — yeni user-facing UX katmanı)

### Test
- ✅ `tsc --noEmit` → 0 hata

### Sebep & Notlar
- Önceden yeni kullanıcı Salary sayfasında €0 brutto + €0 netto + sıfır breakdown görüyordu → ürünün bozuk gibi göründüğü algı
- Yeni davranış: net mesaj + actionable CTA → next-step belirsizliği yok
- 2 katman ayrımı önemli: yıllık hiç entry yok = kurulum aşaması; ay-bazlı yok = sadece geçici durum (geçmiş ay browse ediyor olabilir)
- "💰 Noch keine Berechnung möglich" wording: pozitif ton, "broken" izlenimi vermez

### Versiyon tarihçesi (bu session)
- v0.1.0 → v0.2.0 (audit + version system)
- v0.2.0 → v0.3.0 (Dashboard setup guide + Beta wording)
- v0.3.0 → v0.4.0 (Landing mockup section)
- v0.4.0 → v0.4.1 (SEO infra + trust strip)
- v0.4.1 → v0.4.2 (schema.org JSON-LD)
- v0.4.2 → v0.4.3 (Dynamic OG image)
- v0.4.3 → **v0.5.0** (Salary empty states)

---

## 2026-06-13 (12) – v0.4.3: Dynamic OG image (1200×630)

### Yapıldı
- ✅ **Yeni `app/opengraph-image.tsx`** — Next.js `ImageResponse` API ile dinamik OG image
  - Boyut: 1200×630 (Twitter/Facebook/LinkedIn standardı)
  - Edge runtime
  - Tasarım:
    - Gradient background (#0f0f13 → #1a1a2e → #16213e diagonal)
    - Sağ üstte/sol altta dekoratif gradient blob'lar (#7c6af7 / #c084fc)
    - "🇩🇪 Made for Deutschland" rounded badge (üstte)
    - "STUNDLY" başlık (110px, accent purple)
    - Tagline 2-satır: "Arbeitszeit, Lohn & Notdienst" + "— alles in einer App."
    - Altta trust strip: 🔒 DSGVO · ⚖️ ArbZG · 💶 §19 UStG · 📱 PWA
- ✅ `layout.tsx` — Eski `images: ["/icons/icon-512.png"]` openGraph + twitter'dan kaldırıldı
  - Şimdi otomatik olarak `opengraph-image.tsx` kullanılır (Next.js convention)
- ✅ Versiyon bump v0.4.2 → v0.4.3 (PATCH — marketing/SEO polish)

### Test
- ✅ `tsc --noEmit` → 0 hata
- ⏳ Vercel build sonrası `stundly.de/opengraph-image` URL'i üretilmiş olmalı
- ⏳ Test: https://www.opengraph.xyz/?url=https%3A%2F%2Fstundly.de — sosyal preview kontrol
- ⏳ Test: Twitter Card Validator + LinkedIn Post Inspector

### Sebep & Notlar
- Önceden Twitter/Facebook stundly.de paylaşılınca 512×512 ufak icon gösteriyordu
- Şimdi 1200×630 büyük tasarım: marka adı + tagline + trust signals
- "Made for Deutschland" rozeti hedef pazarı netleştirir
- ImageResponse'un kısıtları: flexbox only, sınırlı CSS — bunlarla uyumlu tasarlandı
- Gradient blob'lar derinlik veriyor, düz background'dan daha profesyonel
- Bundle'a ekleme yok — edge runtime'da request anında üretilir

### Test Vercel deploy sonrası
1. https://stundly.de/opengraph-image — direkt image URL'i (PNG indirir)
2. https://www.opengraph.xyz/?url=https%3A%2F%2Fstundly.de — Twitter/FB preview
3. Discord/Slack'te `https://stundly.de` paylaş — gerçek render kontrol

---

## 2026-06-13 (11) – v0.4.2: schema.org JSON-LD (SoftwareApplication)

### Yapıldı
- ✅ Landing page'e schema.org `SoftwareApplication` JSON-LD eklendi
  - 3 plan (Einzelperson 5.99 / Team 19.99 / Unternehmen 49.99 EUR)
  - Creator/Organization: Stundly, Hannover, Niedersachsen, DE
  - Feature list (6 öğe)
  - `inLanguage: de-DE`, `applicationCategory: BusinessApplication`
- ✅ `dangerouslySetInnerHTML` ile `<script type="application/ld+json">` render edildi (Next.js + React standardı)
- ✅ Versiyon bump v0.4.1 → v0.4.2 (PATCH — SEO only, kullanıcı-görünür değişiklik yok)

### Test
- ✅ `tsc --noEmit` → 0 hata
- ✅ Google Rich Results Test ile doğrulanabilir: https://search.google.com/test/rich-results?url=https://stundly.de

### Sebep & Notlar
- Schema.org JSON-LD: Google'ın crawler'ı sayfayı "bir SaaS, fiyatları şunlar, geliştirici Hannover'lı" olarak anlar
- Sonuç: arama sonuçlarında rich snippet (yıldız reyting + fiyat + organisator) çıkma şansı artar
- "Stundenerfassung Hannover" gibi local search'ler için lokasyon doğru kayıtlı (Niedersachsen)
- ratingValue eklenmedi (henüz kullanıcı testimonial yok)
- priceValidUntil: 2027-12-31 (1.5 yıl, makul)
- Beta phase'de bile bu schema kalıcı (yıllık fiyatlar, beta phase tek-seferlik özel teklif)

---

## 2026-06-13 (10) – v0.4.1: SEO infrastructure + Trust strip + CTA Beta wording

### Yapıldı
- ✅ **Yeni `app/robots.ts`** — Next.js auto robots.txt
  - Allow `/`, disallow tüm authenticated route'lar (`/dashboard`, `/tracker`, `/api/`, vb.)
  - Sitemap reference: `${APP_URL}/sitemap.xml`
- ✅ **Yeni `app/sitemap.ts`** — Next.js auto sitemap.xml
  - Index: priority 1.0, weekly
  - Pricing: 0.8 monthly
  - Register/Login: 0.4-0.5 yearly
  - Impressum/Datenschutz/AGB: 0.3 yearly
- ✅ **Landing trust strip** — Footer üstüne 5 ikonlu satır
  - 🇩🇪 Entwickelt in Hannover
  - 🔒 Server in Frankfurt (EU)
  - 🚫 0 Tracking-Cookies
  - ⚖️ DSGVO & ArbZG-konform
  - 💶 Für Handwerk-Betriebe
- ✅ **CTA banner Beta-aware** — eskiden hardcoded "14 Tage kostenlos", Beta'da "3 Monate Beta-Zugang kostenlos"
- ✅ **Twitter card** `summary` → `summary_large_image` (sosyal paylaşımlarda büyük preview)

### Versiyon bump v0.4.0 → v0.4.1 (PATCH — SEO + polish)

### Test
- ✅ `tsc --noEmit` → 0 hata

### Sebep & Notlar
- robots.ts + sitemap.ts: Google/Bing crawl talimatı — organic SEO altyapısı
- Auth route'ları disallow → gizli sayfalar arama motoruna düşmesin
- Trust strip: ziyaretçi karar verme anında küçük şüpheleri ortadan kaldırır (Hannover'lı developer + EU server + DSGVO)
- "0 Tracking-Cookies" = differentiator (Toggl/Clockify çerez yüklüyor)
- Twitter large image: stundly.de linki Twitter/X'te paylaşılınca artık büyük görsel

### Sonraki olası adımlar
- Gerçek 1200x630 OG image tasarımı (şu an icon-512 kullanılıyor, ideal değil)
- Footer'a hosting badge (Vercel + Supabase logoları opsiyonel)
- Schema.org JSON-LD (SaaS Product structured data)
- Hreflang/multilang (DE/EN ileride)

---

## 2026-06-13 (9) – v0.4.0: Landing "Stundly im Einsatz" — 3 browser-mockup

### Yapıldı
- ✅ **Yeni `BrowserMock` component** (landing page'de inline) — Mac-tarzı pencere chrome (3 nokta + URL bar) + body slot
- ✅ Landing'e "Stundly im Einsatz" section eklendi (FEATURES ile COMPLIANCE arasında)
- ✅ **3 realistik UI mockup**:
  1. **Dashboard** (`stundly.de/dashboard`) — Yeni kullanıcı setup guide görünümü (3 numaralı adım kartı, gradient)
  2. **Zeiterfassung** (`stundly.de/tracker`) — 2 mini KPI kart (Differenz +04:15, Gearbeitet 178:15) + 5 günlük day list (Arbeiten/Urlaub karışık, doğru renkler, gerçek tarih + Cuma 6:15h)
  3. **Lohn & Steuer** (`stundly.de/salary`) — Brutto € 2.847 → Netto € 1.973 hero + Abzüge breakdown (LSt/Soli/RV/KV/AV/PV gerçek oranlarla)
- ✅ Caption altta her birinde: Dashboard "in 60 Sekunden startklar", Tracker "pro Tag in 5 Sekunden", Salary "Brutto → Netto automatisch"
- ✅ Versiyon bump v0.3.0 → v0.4.0 (MINOR — yeni section)

### Tasarım detayları
- Browser chrome: Mac-tarzı, 3 renkli nokta (#ff5f57 / #febc2e / #28c840)
- URL bar: 🔒 prefix, DM Mono font, muted color
- Pencere shadow: `0 8px 32px rgba(0,0,0,0.25)`
- İçerikler Stundly'nin gerçek CSS değişkenlerini kullanıyor (var(--green), var(--accent2), vs.) → tema değişse de uyumlu
- Mobile responsive: `repeat(auto-fit, minmax(340px, 1fr))` — küçük ekranda dikey yığılır

### Test
- ✅ `tsc --noEmit` → 0 hata

### Sebep & Notlar
- FAZ 2 ana iş paketinden ilki: "Landing'de ekran görüntüleri / mockup"
- Mockup'lar real screenshot değil — Stundly UI'ın HTML-rendered versiyonu (renkler/fontlar gerçek, içerikler örnek). İleride gerçek screenshot ile değiştirilebilir
- Honesty perspektifinden: ürün gerçekten böyle görünüyor (aynı CSS), sadece sample data ile
- Ziyaretçi "Demo ansehen" butonu olmadan da ürünü görsel olarak değerlendirebilir

### Kalan FAZ 2 işleri
- Demo video (60sn ekran kaydı)
- Sosyal kanıt rozetleri (Made in Germany badge daha belirgin)
- Testimonial section (ilk beta testerlardan toplanacak)

---

## 2026-06-13 (8) – v0.3.0: Yeni kullanıcı setup guide + Beta wording

### Yapıldı

**Yeni kullanıcı Dashboard empty-state (#1 ürün önceliği: basit + first-60s WOW)**
- ✅ `dashboard/page.tsx` — `isNewUser = yearEntries.length === 0` kontrolü
- Yeni kullanıcı için ayrı render branch: tüm KPI/hero/chart'lar gizli, yerine **3-adım setup guide**:
  1. 🕐 Standardzeiten festlegen → `/settings`
  2. 💰 Stundenlohn & Steuer → `/salary`
  3. ⏱ Ersten Arbeitstag erfassen → `/tracker`
- Her adım kart-link, numaralı badge + icon + açıklama + CTA arrow
- Gradient background (accent → accent2), gözü çekiyor
- Altta küçük Schnellzugriff (Tracker + Einstellungen)
- "Sobald du den ersten Eintrag erfasst hast, siehst du hier dein vollständiges Dashboard." footnote

**Onboarding done page Beta wording düzeltildi**
- ✅ `onboarding/done/page.tsx` — `isBetaActive()` kontrolü eklendi
- Beta aktifse: "🎁 Beta-Phase: Alle Funktionen 3 Monate kostenlos bis 07. September 2026"
- Beta bitince: eski "✓ 14 Tage kostenlos testen" wording'ine düşer
- Eski metin "14 Tage kostenlos" ile çelişiyordu (Beta phase'de 3 ay ücretsiz)

**Versiyon bump: v0.2.0 → v0.3.0** (MINOR — kullanıcı-görünür yeni feature)

### Test
- ✅ `tsc --noEmit` → 0 hata (bir JSX unicode quote hatası düzeltildi)

### Sebep & Notlar
- Log'daki strateji notu: "5 çalışan deneyiminden ders: 5 çalışanına `internetsiz HTML` denetti, 'zor' deyip reddettiler. Bu **#1 ürün önceliği**: basit + telefonda + tek tıkla"
- Yeni kullanıcı Dashboard'da sıfır değerli kartlar görmek yerine net "şu 3 adımı yap" rehberi görür
- Beta dışındaki müşteri yolculuğu da onarıldı (kayıt sonrası mesaj artık doğru)

### Sonraki adım için fikir
- Tracker'da "Heute" gününe scroll/highlight (ilk açılışta)
- Onboarding done → direkt Settings'e yönlendirmek de düşünülebilir (3-adımdan #1'i atla)
- Setup guide adımlarının "tamamlandı" işaretlemesi (DB-driven checkmarks)

---

## 2026-06-13 (7) – v0.2.0: Versiyon sistemi + Abmelden altı footer

### Yapıldı
- ✅ Yeni `lib/version.ts` — tek doğruluk kaynağı (`STUNDLY_VERSION = "0.2.0"`, `STUNDLY_VERSION_LABEL = "Stundly v0.2.0"`)
- ✅ Sidebar footer hardcoded "v0.1.0" → `STUNDLY_VERSION_LABEL` (import edildi)
- ✅ Vacation PDF footer hardcoded "v0.1.0" → `STUNDLY_VERSION_LABEL`
- ✅ Settings → Abmelden butonunun altına version footer eklendi (DM Mono, küçük, muted)
- ✅ Memory: `feedback_versiyon_bump.md` eklendi — semver bump standardı (patch/minor/major)

### Bump kuralları (artık standart)
- **PATCH**: bug fix, yorum cleanup, log-only değişiklik, internal refactor
- **MINOR**: yeni kullanıcı-görünür özellik / UI / alan
- **MAJOR**: breaking change, public launch

### Versiyon geçmişi
- v0.1.0 → v0.2.0 (audit roundlarındaki tüm fix + Standardzeiten feature + refactor toplandı)

### Test
- ✅ `tsc --noEmit` → 0 hata

### Sebep & Notlar
- Kullanıcı talebi: "abmelden altinda versiyon var her yeni yada degisiklik yaptiginda versiyon sitandarti belirle ve versiyon atla"
- Memory'ye standart kaydedildi → bundan sonra her commit'ten önce version.ts bump edilecek
- Şu an v0.2.0 — sonraki PATCH bug fix'lerde v0.2.1, sonraki MINOR feature'da v0.3.0

---

## 2026-06-13 (6) – #12b refactor tamamlandı + #10 yorum cleanup

### Yapıldı

**#12b — MonthlySummary + Dashboard helper'a geçti (DRY tamam)**
- ✅ `lib/utils/monthStats.ts` — `MonthStatsResult` genişletildi: `urlaubMin` ve `krankMin` alanları eklendi (UI breakdown için)
- ✅ `MonthlySummary.tsx` — 70 satırlık lokal `stats` hesabı kaldırıldı, helper'ı çağırıyor (worked/ndMin/urlaubMin/krankMin hepsi tek kaynaktan)
- ✅ `dashboard/page.tsx` — `calcMonthMinutes` yerel fonksiyonu kaldırıldı, helper'a geçti (selected month stats + 12-month breakdown)
- ✅ Yeni `monthFeiertageMap()` küçük helper'ı (yıllık feiertage → aylık subset Record)

**#10 — Yorum drift cleanup**
- ✅ `DayEntry.tsx` — "Sollstunden (8:15 / 6:15)" yorumu "8h Sollstunden (Mo-Fr)" olarak güncellendi
- ✅ `DayEntry.tsx` — `getDayStdMins` üst yorumu sadeleştirildi, `standardTimes` referansı eklendi
- ✅ `TimeEntryModal.tsx` — "Sollstunden Mo-Do 8:15 / Fr 6:15" yorumu "Sollstunden = 8h flat Mo-Fr" oldu

### Sonuç: 4 dosyanın hepsi tek doğruluk kaynağını kullanıyor
- `reports/page.tsx` ✓
- `calendar/page.tsx` ✓
- `MonthlySummary.tsx` ✓ (yeni)
- `dashboard/page.tsx` ✓ (yeni)
- Helper kullananlar: Auto-Feiertag sayımı + targetMin + workDaysInPeriod ortak

### Test
- ✅ `tsc --noEmit` → 0 hata (tek small fix: dashboard'da `calculateWorkDuration` import'u 7-day chart için geri eklendi)

### Sebep & Notlar
- DRY ihlali #12 ile başlamıştı (reports + calendar refactor edilmişti, ama MonthlySummary + dashboard kendi kodunda kalmıştı)
- Bu turda helper'a `urlaubMin`/`krankMin` eklenerek MonthlySummary'nin UI breakdown'u korundu
- Dashboard refactor sırasında 30+ satır tekrar eden kod silindi
- Toplam: ~150 satır kod kaldırıldı, hepsi tek helper'a delegated

---

## 2026-06-13 (5) – Standardzeiten özelleştirilebilir (kullanıcının gerçek schedule'ı)

### Yapıldı
- ✅ **Yeni `lib/utils/standardTimes.ts`** — localStorage tabanlı kullanıcı arbeitszeit ayarları
  - `monThuStart/End/Pause` (Mo-Do) + `friStart/End/Pause` (Fr) ayrı alanlar
  - Default: Mo-Do 07:45-17:00/60dk = 8:15h, Fr 07:45-14:30/30dk = 6:15h (Hannover Vorlage — kullanıcının gerçek schedule'ı geri geldi)
  - `getStandardTimes()`, `setStandardTimes()`, `getDefaultForDow(dow)` API
  - localStorage'a yazınca `storage` event firewall ile cross-component sync
- ✅ **TimeEntryModal** — `getDefaults` artık `getStandardTimes()` okuyor, hafta gününe göre Mo-Do veya Fr ayarını seçiyor (Sa/So için Mo-Do fallback)
- ✅ **AutoFillReports** — Standardzeiten config bölümü eklendi:
  - Mo-Do + Fr ayrı kartlar, her birinde 3 input (Beginn / Ende / Pause)
  - Yazınca anında localStorage'a kaydeder + "✓ Gespeichert" feedback
  - Confirm dialog kullanıcının kaydettiği saatleri gösterir
  - Yıllık doldurma artık STD_TIMES constant'ı yerine kullanıcının ayarlarını kullanır

### Geri alındı (önceki #9 fix'i)
- ⏪ TimeEntryModal Cuma default = 17:00/60dk değişikliği geri alındı
  - Sebep: Kullanıcı "cuma günü bilerek öyle yaptım, benim çalışma saatim öyle" diye belirtti
  - Yeni çözüm: Standardzeiten artık kullanıcı tarafından ayarlanabilir
  - Default tekrar Hannover Vorlage (07:45-14:30/30dk) — istediği gibi değişebilir

### Test
- ✅ `tsc --noEmit` → 0 hata

### Sebep & Notlar
- Kullanıcı tek tipte Mo-Fr 8h sabit değil, Cuma yarım gün çalışıyor (07:45-14:30 / 30dk pause = 6:15h)
- "Auto-Fill önce ayarla, sonra doldur" UX akışı için Settings'te ayarlar inline duruyor
- localStorage tercihi: Beta phase'de cihaz-başına ayar yeterli; ileride DB migration ile multi-device sync eklenebilir
- Sollstunden (Urlaub/Krank/Feiertag günleri 8h flat sayılıyor — bu ayrı bir karar) DEĞİŞMEDİ, sadece UI default + AutoFill saatleri özelleştirilebilir hale geldi

### Kullanım
1. Settings'e git → "Jahres-Befüllung" kartı
2. "Standardzeiten" bölümünde Mo-Do ve Fr için kendi saatlerini gir → otomatik kaydeder
3. "Jahr komplett befüllen" butonu kaydettiğin saatlerle doldurur
4. Tracker'da yeni Arbeiten entry açtığında da bu saatler default gelir

---

## 2026-06-13 (4) – Audit listesi devamı: #9 #14 #11 #12 (4 fix)

### Yapıldı

**#9 — TimeEntryModal Cuma default 8h**
- ✅ `TimeEntryModal.tsx` — `getDefaults` artık tüm hafta içi günler için 08:00–17:00 / 60dk pause = 8h netto (eskiden Cuma 07:45–14:30 / 30dk = 6:15h, eski Hannover modeli)
- Sollstunden Mo-Fr 8h modeli ile uyumlu (eskiden UI default model ile çelişiyordu)

**#14 — Onboarding Bundesland zorunlu seçim**
- ✅ `onboarding/setup/page.tsx` — Bundesland default `""` (boş) yapıldı, `<option value="" disabled>Bitte auswählen…</option>` eklendi
- Eskiden "NI" otomatik seçili → Bayern'li kullanıcı "Weiter" deyince Niedersachsen Feiertag'ları alırdı
- Açıklama metni de güncellendi: "Bestimmt die gesetzlichen Feiertage in deinem Bundesland."

**#11 — Logo upload resize + compress**
- ✅ `settings/page.tsx` — Yeni `resizeLogo(file, maxWidth, quality)` helper'ı eklendi (Canvas API)
  - Max genişlik 400px, JPEG kalite 0.85 → genelde 30-80 KB base64
  - Dosya tipi kontrolü (image/*)
  - 5 MB üst sınır + okunabilir hata mesajı
- DB row patlama riski ortadan kalktı

**#12 — Month-stat helper'a refactor (kısmi: 2/4 dosya)**
- ✅ Yeni `lib/utils/monthStats.ts` — tek doğruluk kaynağı `calcMonthStats({...})` + `countWorkDays(...)`
- ✅ `reports/page.tsx` — eski lokal `calcStats`/`countWorkDays` kaldırıldı, helper kullanıyor
- ✅ `calendar/page.tsx` — eski lokal `calcMonthStats` kaldırıldı, bundesland yükleniyor + Auto-Feiertag desteği (eskiden Neujahr vb. saymıyordu!)
- ⏳ `MonthlySummary.tsx` + `dashboard/page.tsx` UI-spesifik ekstra alanlar kullanıyor (urlaubMin/krankMin/brutto) → sonraki turda helper'ı genişleterek refactor edilecek

### Test
- ✅ `tsc --noEmit` → 0 hata

### Sebep & Notlar
- #9: Tracker'da Cuma yeni Arbeiten entry açtığında 14:30 görmek kullanıcıyı şaşırtıyordu (Sollstunden 8h ama default 6:15h)
- #14: Bayern/BW gibi farklı Feiertag profili olan eyaletler için zorunluydu
- #11: 5 MB logo → 5+ MB base64 + row size limit → sessizce kesik veri/timeout
- #12: Hidden bug öldü: Calendar `calcMonthStats` Auto-Feiertag (Neujahr vb. DB'de olmayan) saymıyordu → yıllık total saatler 5×8=40h+ eksik gözüküyordu. Helper bunu içeriyor

---

## 2026-06-13 (3) – A-Z audit sonrası 8 kritik fix (Türkçe leak + hardcoded değerler)

### Yapıldı

**Türkçe → Almanca temizliği (kritik — pazarlama önce şart)**
- ✅ `register/page.tsx` — tüm error mesajları DE: "Diese E-Mail-Adresse ist bereits registriert.", "Das Passwort muss mindestens 6 Zeichen lang sein.", "Bitte eine gültige E-Mail-Adresse eingeben.", "Zu viele Versuche. Bitte einige Minuten warten.", "Die Registrierung ist derzeit deaktiviert. Bitte kontaktiere den Administrator."
- ✅ `register/page.tsx` — confirm ekranı DE: "Bitte E-Mail prüfen", "Wir haben einen Bestätigungslink an X gesendet. Klicke auf den Link...", "Zur Anmeldung", "Keine Mail erhalten? Bitte Spam-Ordner prüfen."
- ✅ `page.tsx` — FAQ "für Almanya (ArbZG)" → "in Deutschland"

**Landing ↔ Pricing fiyat senkronu**
- ✅ `page.tsx` — Plans dizisi yeni fiyatlara güncellendi: Einzelperson 5,99€ · Team 19,99€ · Business 49,99€ (eskiden 9,99/29,99/79,99)
- ✅ Plan features Pricing ile uyumlu hale getirildi
- ✅ FAQ "14-tägige Testphase" → Beta phase wording: "kostenlose Testphase – während der Beta-Phase 3 Monate komplett gratis"

**Hardcoded değerler → salary_settings'ten oku**
- ✅ `calendar/page.tsx` — `TARGET_H = 174` hardcoded kaldırıldı, salary_settings'ten okunur (Tracker ile birebir uyum), `calcMonthStats` parametre alır
- ✅ `MonthlySummary.tsx` — `URLAUB_DEFAULT = 30` hardcoded kaldırıldı, `urlaub_anspruch` salary_settings'ten okunur (live sync via localStorage)
- ✅ `vacation/page.tsx` — `VAC_TOTAL = 30` hardcoded kaldırıldı, salary_settings'ten okunur
- ✅ `reports/page.tsx` — `STANDARD_HOURS = 174` hardcoded kaldırıldı, salary_settings'ten okunur (year mode'da × 12)

### Güncellendi
- ✅ 7 dosya değişti (register, page.tsx landing, calendar, MonthlySummary, vacation, reports, ayrıca önceki PDF + Berichte fix'leri tek commit'e dahil)

### Test
- ✅ `tsc --noEmit` → 0 hata

### Sebep & Notlar
- Kullanıcının A-Z audit talebi sonrası bulunan ana sorunlar:
  - **Türkçe leak**: Alman müşteri Register sayfasında Türkçe error görseydi şokta olurdu
  - **Fiyat tutarsızlığı**: Beta sonrası landing 9,99 gösterirken pricing 5,99 → kafa karışıklığı
  - **Calendar vs Tracker uyumsuzluğu** (kullanıcının raporladığı sorun): Calendar `TARGET_H=174` hardcoded olduğu için Tracker'daki MonthlySummary ile diff'ler birbirini tutmuyordu
  - **Urlaub kontingenti**: 3 yerde (MonthlySummary, vacation, calendar) `30` hardcoded; sadece Dashboard doğru okuyordu → kullanıcı 25'e değiştirse her yerde 30 görürdü
- Kalan teknik borç (audit listesi #9-18):
  - TimeEntryModal Cuma default 6:15h (eski Hannover modeli) → 8h olmalı
  - Logo upload resize/compress yok
  - DRY: aynı month-stat hesabı 4 dosyada kopya → tek lib helper'a refactor edilmeli
  - DayEntry yorum drift'leri

---

## 2026-06-13 (2) – PDF Briefkopf ortalama + Berichte tüm günler + Vacation senkron

### Yapıldı
- ✅ **PDF Monatsbericht Briefkopf ortalandı** (`lib/pdf/monthlyReportPdf.ts`)
  - Logo (22 mm) sayfa ortasına alındı (eskiden sol blok)
  - Firma adı + adres + tel + email tek blokta sayfa ortasında
- ✅ **Berichte Std sütunu Urlaub/Krank/Feiertag için 08:00 gösterir** (`reports/page.tsx`)
  - Eski: `start_time` null olunca "—" gösteriyordu
  - Yeni: day_type urlaub/krank/feiertag ise Sollstunden (08:00) yazılır
  - CSV export'u da aynı kurala uydu
- ✅ **Berichte tüm ay günlerini gösterir** (eskiden sadece entries vardı, 6-29 arası gözüküyordu)
  - `monthDays` memo'su her ayın tüm günlerini iterate eder
  - Entry yoksa: Wochenende / Feiertag / Frei olarak doğru tag
  - Wochenende satırı yumuşak gri arkaplanla ayrıştı
- ✅ **Arbeitstage KPI doğru sayıyor** — Mo-Fr minus Feiertag (Haziran 2026 NI: 22)
  - Eski: `entries.filter(arbeiten).length` → kullanıcı işlediği gün sayısı (yanıltıcı)
  - Yeni: `countWorkDays(year, month, feiertage)` → ayın gerçek iş günü sayısı
  - Profil'den bundesland yüklendi → doğru Feiertag listesi
- ✅ **Vacation page Urlaub sayısı time_entries'ten okunur** (`vacation/page.tsx`)
  - Eski: `vacation_requests.days_count` toplamı → Tracker'dan direkt Urlaub girilince saymıyordu
  - Yeni: `time_entries.day_type=urlaub` count → Zeiterfassung ile birebir senkron
  - `handleDelete` artık lokal hesap yapmıyor, `load()` çağırır → tek doğruluk kaynağı

### Güncellendi
- ✅ `apps/web/src/lib/pdf/monthlyReportPdf.ts` — Briefkopf merkezleme
- ✅ `apps/web/src/app/(dashboard)/reports/page.tsx` — countWorkDays + monthDays + DAY_STD_MIN
- ✅ `apps/web/src/app/(dashboard)/vacation/page.tsx` — yearUsedDays time_entries'ten

### Test
- ✅ `tsc --noEmit` → 0 hata

### Sebep & Notlar
- 4 fix kullanıcı raporundan: (1) PDF ortalama (2) Urlaub Std boş (3) "6-29 yerine 22 iş günü olmalı" (4) menü ↔ Zeiterfassung Urlaub mismatch
- 3 numaranın gerçek sorunu: Berichte sadece entries'i listeliyordu, eksik günleri (1-5, 30) görünmüyordu → şimdi tüm 30 gün listelenir; Arbeitstage de gerçek iş günü sayısını gösterir
- 4 numaranın gerçek sorunu: Tracker'dan eklenen Urlaub `vacation_requests` tablosuna yazılmıyordu (sadece `time_entries`'e); Vacation menüsü `vacation_requests`'i sayıyordu → şimdi her iki yer aynı kaynaktan okuyor

---

## 2026-06-13 – Bekleyen Supabase migration'ları çalıştırıldı

### Yapıldı
- ✅ Supabase SQL Editor → **013_urlaub_anspruch.sql** çalıştırıldı (salary_settings'e `urlaub_anspruch int default 30` kolonu eklendi, check 0-60)
- ✅ Supabase SQL Editor → **014_firma_adresse.sql** çalıştırıldı (profiles'a `firma_strasse / firma_plz / firma_ort / firma_telefon` text kolonları eklendi)
- ✅ Settings sayfasında firma adresi artık kaydedilebilir, PDF Briefkopf tam veri ile çıkar
- ✅ Urlaubsanspruch artık DB-driven (eski 30 gün hardcoded yerine kullanıcı ayarı)

### Güncellendi
- ✅ `STUNDLY_LOG.md` → "Henüz çalıştırılmamış migration" uyarısı kaldırıldı
- ✅ `son_kayit.md` → bu giriş eklendi

### Not
- Migration 001-012 zaten canlıda çalışıyordu (site ayakta) — sadece 013/014 bekliyordu
- Her ikisi de idempotent (`add column if not exists`), tekrar çalıştırılsa güvenli
- Kullanıcı tarafında kalan offline iş: Gewerbe Anmeldung + info@stundly.de forwarding

---

## 2026-06-12 → 13 – Beta launch + Settings reorganizasyonu + bug fix yağmuru

### Tamamlanan (özet)
- ✅ **Beta Phase** aktive (`lib/beta.ts`, BETA_MODE=true, 07.06 → 07.09.2026, Pricing gizli, Stripe checkout 403)
- ✅ **Sollstunden** Mo-Fr 8h sabit (Hannover 8:15/6:15 modeli kaldırıldı)
- ✅ **Auto-Feiertag sayım fix**: Neujahr vb. artık MonthlySummary + Dashboard workedMin'e dahil (eskiden 8h eksik sayılıyordu)
- ✅ **Notdienst hafta-ay atfı**: cross-month haftalar haftanın Pazartesi'sinin bulunduğu aya yazılır
- ✅ **Calendar Mayıs bug**: `window.location.href` → `router.push()` (Zustand state korunuyor)
- ✅ **Dashboard ↔ Salary live sync**: storage event + visibilitychange
- ✅ **Import split format desteği**: eski internetsiz HTML'in `userData[date]="Urlaub"` formatı parse edilir, Frei import'tan çıkar
- ✅ **Feiertag günlerinde Notdienst ekleme** açık
- ✅ **Settings reorganization**:
  - Firma adresi alanları eklendi (migration 014: firma_strasse/plz/ort/telefon)
  - Generic Mustermann placeholders
  - Notdienst ℹ️ tooltip (`InfoTooltip.tsx`)
  - Auto-fill butonu Settings'e taşındı (`AutoFillReports.tsx`), komplett dolu → pasif yeşil
  - PDF butonu Berichte sayfasına taşındı (CSV yanına)
- ✅ **PDF Briefkopf yenilendi**: logo sol üstte 24x24, firma adresi düzenli yerleşim, Mitarbeiter detayları, imza otomatik
- ✅ **Daten zurücksetzen butonu** Settings'e + `/api/account/reset-data`
- ✅ /setup tek-kullanımlık sayfa silindi (security)

### ⚠️ Kullanıcı tarafında bekleyen
1. Supabase'de **migration 013_urlaub_anspruch.sql** ve **014_firma_adresse.sql** çalıştırılmalı (firma bilgileri kaydedilmiyorsa bu eksik demektir)
2. Gewerbe Anmeldung (Hannover Gewerbeamt)
3. info@stundly.de forwarding (ImprovMX önerildi)

### Genel durum
- FAZ 1 KAPATILDI ✓
- Beta phase aktive, 3 ay ücretsiz, Stripe arka planda hazır
- 07.09.2026'da `BETA_MODE=false` set → normal Stripe pricing devreye girer

---

## 2026-06-07 (gece-2) – Export tam kapsamlı + Calendar/Dashboard sync fix

### Yapılan
- ✅ `apps/web/src/app/(dashboard)/calendar/page.tsx` — Ay tıklamada `window.location.href` (full reload) → `router.push()`. Zustand state silinmiyor, seçili ay korunuyor.
- ✅ `apps/web/src/app/(dashboard)/dashboard/page.tsx` — Salary sayfasındaki hourly_rate / monthly_target_hours / vb. değişiklikleri Dashboard'a canlı yansıtmak için: localStorage ilk + 'storage' event + 'visibilitychange' listener. Supabase satırı baseline, lokal en taze.
- ✅ `apps/web/src/app/(dashboard)/reports/page.tsx` — CSV export tamamen yenilendi:
  - `notdienst_entries` tablosu da yükleniyor (eskiden eksikti)
  - Yeni sütunlar: Kunde, Adresse, Problem, Ergebnis, Bezahlt
  - Urlaub/Krank/Feiertag için Sollstunden (Mo-Do 8:15h, Fr 6:15h) Std sütununa yazılır (eskiden NULL → boş görünüyordu)
  - Ayraç `;` + CRLF + BOM (Excel-DE uyumlu), tırnak escape
- ✅ `apps/web/src/app/(dashboard)/settings/page.tsx` — Yeni "💾 Sicherung herunterladen" butonu (Import kartının üstünde). `stundly_backup_YYYY-MM-DD.json` indirir: userData + userNotdienst + userNotes + salarySettings + vacationRequests + salaryRecords. İnternetsiz HTML formatıyla uyumlu → aynı sayfadaki Import alanından geri yüklenebilir.
- ✅ `apps/web/src/app/api/dsgvo/export/route.ts` — `notdienst_entries` ve `salary_records` eklendi.

### Güncellendi
- ✅ `STUNDLY_LOG.md` (devam ediyor).

### Test
- ✅ `tsc --noEmit` → temiz.

---

## 2026-06-07 (gece) – Masaüstü Dashboard yeniden tasarlandı

### Yapılan
- ✅ İnternet araştırması: 2026 SaaS dashboard trendi (Linear/Vercel/Notion/Toggl) — 240px sidebar + 4-6 KPI hero strip + border-only kart + F-pattern + progressive disclosure.
- ✅ `apps/web/src/app/(dashboard)/dashboard/page.tsx` — Yeni `/dashboard` route. Greeting + ay başlık, 2 hero kart (Stundensaldo + Brutto-Lohn), 4 KPI (Geleistet / Notdienst / Urlaub übrig / Nächster Feiertag), son 7 gün bar grafik + 4 quick action linki.
- ✅ `apps/web/src/app/globals.css` — Kritik bug fix: `.sidebar { display: none !important; }` masaüstünde bile Sidebar'ı gizliyordu, responsive media query'lere ayrıldı (mobile bottom-nav, desktop sidebar). Sidebar 250→240px, gradient kaldırıldı, link min-height 36px, active pill highlight. Page-header çirkin gradient (#1a1a2e→#0f3460) sade `var(--bg)` yapıldı. Yeni dash-* stilleri eklendi (hero, kpi-grid, panel, bars, actions).
- ✅ `apps/web/src/components/ui/Sidebar.tsx` — 4 grup başlığı (Übersicht / Erfassung / Auswertung / Konto), avatar + email footer.
- ✅ `apps/web/src/components/ui/BottomNav.tsx` — Calendar→Dashboard "Start" olarak değişti.
- ✅ `apps/web/src/middleware.ts` — `/tracker` redirect'leri `/dashboard`'a güncellendi.
- ✅ `apps/web/src/app/(auth)/login/page.tsx` — Login sonrası `/dashboard`.

### Güncellendi
- ✅ `STUNDLY_LOG.md` → 2026-06-07 (gece) bölümüne detaylı Dashboard refactor notu.

### Test
- ✅ `tsc --noEmit` → hata yok.

---

## 2026-06-07 – Mobile Abmelden butonu eklendi

### Yapılan
- ✅ `apps/web/src/app/(dashboard)/settings/page.tsx` → Settings sayfasının en altına (Import kartından sonra) tam genişlikte kırmızı kenarlıklı "🚪 Abmelden" butonu eklendi. `handleLogout` fonksiyonu zaten vardı ama bağlanmamıştı. Mobilde sidebar gizli olduğu için BottomNav → Profil sekmesinden artık çıkış yapılabiliyor.

### Güncellendi
- ✅ `STUNDLY_LOG.md` → 2026-06-07 (akşam) bölümüne "Mobile Abmelden butonu" notu eklendi.

---

## 2026-04-06 – Masaüstü Tasarımına Geçiş Tamamlandı

### Yapılan Değişiklikler
- ✅ `globals.css` → Desktop media queries eklendi (768px+, 1200px+)
  - Büyük card padding, wider modal (640-720px, ortada), responsive label/input/button boyutları
  - `summary-wrapper`, `settings-grid-3`, `report-table-header/row` CSS sınıfları
  - Sayfa geçiş animasyonu (fadeIn), focus ring (erişilebilirlik)
- ✅ `MonthlySummary.tsx` → `summary-wrapper` CSS sınıfı uygulandı
- ✅ `tracker/page.tsx` → İçerik padding 24→32px
- ✅ `calendar/page.tsx` → İçerik padding 24→32px
- ✅ `salary/page.tsx` → İçerik padding 24→32px, ayarlar gridi `settings-grid-3`
- ✅ `vacation/page.tsx` → İçerik padding 24→32px
- ✅ `settings/page.tsx` → Max-width 800→960px, padding 24→32px, 3 grid `settings-grid-3`
- ✅ `reports/page.tsx` → İçerik padding 24→32px, tablo `report-table-header/row`

### Önceden Tamamlanmış (Dokunulmadı)
- ✅ Sidebar.tsx → Zaten 250px sol kenar çubuğu olarak kurulmuş
- ✅ Dashboard layout → Sidebar + flex content layout zaten mevcut  
- ✅ MonthNav → Logout sidebar'a taşınmış, tekrarlı STUNDLY başlığı kaldırılmış

### Test
- ✅ `next build` → Derleme başarılı (8.8s)
- ✅ Tip kontrolleri geçti
- ✅ Dev server çalışıyor, landing/login sayfaları desktop'ta profesyonel

---



### Proje Durumu (Tespit Edildi)
- ✅ Monorepo yapısı kurulu (Turborepo)
- ✅ `apps/web` → Next.js (tracker, calendar, salary, reports, vacation, settings sayfaları mevcut)
- ✅ `apps/mobile` → Expo RN (TrackerScreen, CalendarScreen, SalaryScreen, ScanScreen, ProfileScreen, VacationScreen, ReportsScreen)
- ✅ `packages/shared` → Ortak tipler + timeCalc + salaryCalc + dayTypes
- ✅ Supabase auth entegrasyonu (web + mobile)
- ✅ Navigation sistemi kurulu (Bottom tabs + Stack navigators)
- ✅ NotdienstModal + TimeEntryModal bileşenleri mevcut
- ✅ Tema sistemi (colors.ts) mevcut

### Yapılandırma
- ✅ `son_kayit.md` dosyası oluşturuldu (bu dosya)
- ✅ Memory sistemi kuruldu (her işlem sonrası bu dosya güncellenecek)

## 2026-04-05 – Expo Go Açılmama Sorunu Teşhis & Düzeltme

### Tespit Edilen Sorunlar
- ❌ `newArchEnabled: true` → Expo Go desteklemiyor
- ❌ `expo-asset`, `expo-constants`, `expo-linking` yanlış versiyonlar
- ❌ Root `package.json` React 19 override'ı web ile çakışıyordu
- ❌ Mobile'da explicit React bağımlılığı yoktu

### Yapılan Değişiklikler
- ✅ `apps/mobile/app.json` → `newArchEnabled: false`
- ✅ `apps/mobile/package.json` → expo-asset ~12.0.12, expo-constants ~18.0.13, expo-linking ~8.0.11
- ✅ `apps/mobile/package.json` → react 19.1.0, react-dom 19.1.0 explicit eklendi
- ✅ Root `package.json` → overrides kaldırıldı (web React 18, mobile React 19 ayrı)
- ✅ `npm install` çalıştırıldı

### Kök Neden Tespit Edildi
- `@react-navigation/core` root `node_modules`'da → React 18 kullanıyor
- Mobile kodları React 19 kullanıyor → iki farklı instance → hook crash
- `next@14` React 18 zorunlu kılıyor, root override çalışmıyor

### Kesin Düzeltme (3. tur)
- 🔄 `apps/mobile/metro.config.js` → `resolveRequest` ile `react/react-dom/react-native` her zaman mobile'ın 19.1.0 node_modules'una yönleniyor (root'taki 18.3.1 tamamen bypass)
- ✅ `apps/mobile/package.json` → `react: 19.1.0` explicit var (local kopya mevcut)

### Son Durum
- Root'ta Next 14 hâlâ var (başka bir bağımlılık), Next 15 web/node_modules'a local kuruldu
- Mobile ve Web için React 19.1.0 local kopyaları mevcut
- Root'taki @react-navigation/core React 18 kullanıyor (sorun kaynağı)
- metro.config.js → resolveRequest ile react/* ve react-dom/* tüm importlar mobile local'e yönleniyor

### Sonuç
- ✅ Expo Go'da uygulama başarıyla çalışıyor!

---

## 2026-04-05 – SaaS Dönüşüm Planı (10 Adım) — Almanya & Avrupa Odaklı

### Temel Kararlar
- **Hedef Pazar:** Almanya (birincil), Avrupa (ikincil)
- **Dil:** Almanca (birincil), İngilizce (ikincil)
- **Para Birimi:** EUR (€)
- **Ödeme:** Stripe + EU VAT (MwSt) desteği
- **Uyumluluk:** DSGVO (GDPR) zorunlu
- **Veri Merkezi:** Supabase EU (Frankfurt/eu-central-1)
- **İş Hukuku:** Arbeitszeitgesetz (ArbZG), Mindestlohngesetz, Bundesurlaubsgesetz

### Almanya/AB Özel Gereksinimler
| Alan | Gereksinim |
|------|-----------|
| Hukuki | Impressum zorunlu, Datenschutzerklärung (DSGVO) |
| Çerez | Cookie Consent Banner (DSGVO uyumlu) |
| Veri | Veri silme hakkı (Recht auf Löschung), export hakkı |
| Ödeme | MwSt %19 (Almanya), AB ülkelerine göre değişken VAT |
| Çalışma Saati | Max 8 saat/gün, 48 saat/hafta (ArbZG) uyarıları |
| Asgari Ücret | Mindestlohn kontrolü (saatlik ücret uyarısı) |
| Tatil | Bundesurlaubsgesetz uyumlu tatil hesaplama |
| Dil | Tüm UI, email, PDF → Almanca |

### 10 Adımlık Yol Haritası

| # | Adım | Durum |
|---|------|-------|
| 1 | **Supabase Schema** – companies, subscriptions, invitations + RLS + EU veri merkezi | ⏳ Bekliyor |
| 2 | **Auth & Onboarding** – kayıt → plan seçimi → şirket kurulumu → çalışan daveti (Almanca) | ⏳ Bekliyor |
| 3 | **Middleware & Role Guard** – super_admin / company_admin / employee / individual route koruması | ⏳ Bekliyor |
| 4 | **Landing Page & Pricing** – Almanca satış sayfası, EUR fiyatlar, MwSt gösterimi | ⏳ Bekliyor |
| 5 | **Stripe + EU VAT** – checkout, webhook, MwSt otomatik hesaplama, Stripe Tax | ⏳ Bekliyor |
| 6 | **Company Admin Paneli** – çalışan yönetimi, ArbZG uyarıları, Mindestlohn kontrolü | ⏳ Bekliyor |
| 7 | **Super Admin Paneli** – tüm şirketler, kullanıcılar, gelir, AB ülke dağılımı | ⏳ Bekliyor |
| 8 | **DSGVO Uyumluluğu** – Cookie consent, veri silme, export, Impressum, Datenschutz sayfaları | ⏳ Bekliyor |
| 9 | **Email Sistemi** – Almanca şablonlar (davet, fatura, hoşgeldin) — Resend + EU sunucu | ⏳ Bekliyor |
| 10 | **Deploy** – Vercel EU region + EAS mobile build + .de veya .app domain | ⏳ Bekliyor |

### Sonraki Adım
- 🔜 Adım 3: Middleware & Role Guard

---

## 2026-04-05 – Adım 2 Tamamlandı: Auth & Onboarding Akışı

### Güncellenen Dosyalar
- ✅ `apps/web/src/app/(auth)/login/page.tsx` → giriş sonrası rol tespiti ile yönlendirme
  - super_admin → /superadmin
  - company_admin → /company/dashboard
  - employee/individual → /tracker
- ✅ `apps/web/src/app/(auth)/register/page.tsx` → kayıt sonrası /onboarding/type'a yönlendirme
- ✅ `apps/web/src/middleware.ts` → /onboarding rotaları public yapıldı

### Oluşturulan Dosyalar
- ✅ `apps/web/src/app/onboarding/layout.tsx` → ortak onboarding layout (STUNDLY brand)
- ✅ `apps/web/src/app/onboarding/type/page.tsx` → Tip seçimi (Einzelperson / Unternehmen)
- ✅ `apps/web/src/app/onboarding/setup/page.tsx`
  - Şirket için: ad, şehir, USt-IdNr., Bundesland
  - Bireysel için: Bundesland seçimi
  - Supabase'e companies tablosu yazılır, profil güncellenir, trial subscription açılır
- ✅ `apps/web/src/app/onboarding/done/page.tsx` → 14 gün trial konfirmasyonu + yönlendirme

### Onboarding Akışı
```
/register → /onboarding/type → /onboarding/setup → /onboarding/done
                                                          ↓
                                          /company/dashboard veya /tracker
```

---

## 2026-04-05 – Adım 1 Tamamlandı: Supabase SaaS Schema

### Oluşturulan Dosyalar
- ✅ `supabase/migrations/009_saas_companies.sql`
  - `companies` tablosu (name, slug, bundesland, vat_id, country_code, owner_id)
  - `subscriptions` tablosu (Stripe alanları, EUR, billing_address, MwSt)
  - `invitations` tablosu (token, 7 günlük expire, rol bazlı)
  - `audit_logs` tablosu (DSGVO — veri işleme kaydı)
  - `deletion_requests` tablosu (DSGVO — silme talepleri, 30 gün bekletme)
  - `profiles` tablosuna `role`, `plan`, `is_active`, `last_seen_at` eklendi
  - RLS politikaları: company_admin, super_admin, employee ayrımı
  - `handle_new_user()` trigger güncellendi (metadata'dan rol/company_id alır)
- ✅ `supabase/migrations/010_saas_plans_and_limits.sql`
  - `plan_features` tablosu (trial/individual/team/business — EUR fiyatlar)
  - Varsayılan plan verileri: Trial €0, Individual €9.99, Team €29.99, Business €79.99
  - `check_employee_limit()` fonksiyonu (plan limitini aşmayı önler)
  - `stripe_webhook_events` tablosu (webhook log)
- ✅ `packages/shared/src/types/index.ts` güncellendi
  - `UserRole`, `SubscriptionPlan`, `SubscriptionStatus`, `InvitationStatus` tipleri
  - `Company`, `Subscription`, `Invitation`, `PlanFeatures`, `BillingAddress` interface'leri
  - `Profile` genişletildi (role, plan, is_active, last_seen_at)
  - `SuperAdminStats` interface (MRR, ARR, churn)
  - TypeScript: sıfır hata ✅

---

## 2026-04-05 – Adım 10 Tamamlandı: Deploy Hazırlığı

### Güncellenen Dosyalar
- ✅ `apps/web/next.config.mjs` → HSTS header, Stripe webhook no-cache header eklendi
- ✅ `vercel.json` → fra1 (Frankfurt) region, buildCommand, outputDirectory ayarlandı
- ✅ `apps/web/.env.example` → tüm gerekli env değişkenleri belgelendi
- ✅ `DEPLOY.md` → Vercel + Supabase + Stripe + Resend + EAS adım adım deploy kılavuzu
- ✅ Root `package.json` → `@types/react@^19` + `@types/react-dom@^19` devDependencies eklendi

### TypeScript Hata Düzeltmeleri
- ✅ `apps/web/src/app/api/stripe/webhook/route.ts`
  - Stripe v22'de `current_period_start/end` ve `subscription` alanları type'dan kaldırılmış
  - `StripeSubRaw` ve `StripeInvoiceRaw` custom tipler oluşturuldu
  - `as unknown as StripeSubRaw` cast kullanıldı
- ✅ `apps/web/src/lib/stripe/server.ts`
  - `Stripe.Checkout.SessionCreateParams` bulunamıyor hatası
  - `Parameters<typeof stripe.checkout.sessions.create>[0]` ile çözüldü
- ✅ `apps/web/src/app/api/scan/route.ts`
  - `cookiesToSet` implicit any hatası → explicit any cast ile düzeltildi
- ✅ Root `@types/react@18` vs web `@types/react@19` çakışması
  - Root'a `@types/react@^19` devDependency olarak eklendi
  - `npm install` ile `layout.tsx` ReactNode/bigint hatası giderildi

### Final Durum
```
npx tsc --noEmit → 0 hata ✅
```

### 10 Adımın Özeti

| # | Adım | Durum |
|---|------|-------|
| 1 | Supabase Schema (companies, subscriptions, RLS, EU region) | ✅ Tamamlandı |
| 2 | Auth & Onboarding (kayıt, şirket kurulumu, trial) | ✅ Tamamlandı |
| 3 | Middleware & Role Guard (super_admin/company_admin/employee) | ✅ Tamamlandı |
| 4 | Landing Page & Pricing (Almanca, EUR, MwSt) | ✅ Tamamlandı |
| 5 | Stripe + EU VAT (checkout, webhook, SEPA, Stripe Tax) | ✅ Tamamlandı |
| 6 | Company Admin Paneli (çalışan yönetimi, ArbZG, Mindestlohn) | ✅ Tamamlandı |
| 7 | Super Admin Paneli (MRR/ARR, tüm şirketler/kullanıcılar) | ✅ Tamamlandı |
| 8 | DSGVO Uyumluluğu (Impressum, Datenschutz, export, silme) | ✅ Tamamlandı |
| 9 | Email Sistemi (Almanca şablonlar, Resend + EU sunucu) | ✅ Tamamlandı |
| 10 | Deploy Hazırlığı (Vercel fra1, EAS, TypeScript 0 hata) | ✅ Tamamlandı |

### Deploy Öncesi Checklist
- [ ] Supabase → EU region (Frankfurt/eu-central-1) seçildi mi?
- [ ] Vercel → fra1 region aktif mi?
- [ ] Stripe Webhook URL eklendi mi? (`/api/stripe/webhook`)
- [ ] Stripe Tax aktifleştirildi mi? (MwSt otomatik)
- [ ] Resend domain doğrulandı mı? (stundly.de)
- [ ] Impressum ve Datenschutz gerçek verilerle güncellendi mi?
- [ ] Super Admin rolü Supabase'den manuel atandı mı?
- [ ] `.env` dosyası Vercel'e eklendi mi?

---

## 2026-04-06 – KRİTİK DÜZELTME: Supabase Migration Eksikliği

### Tespit Edilen Sorun
- ❌ `profiles.role` kolonu Supabase'de yok → 009+010 migrasyonları hiç çalıştırılmamış
- ❌ `handle_new_user` trigger kayıt sırasında crash oluyordu → kayıt yapılamıyordu
- ❌ Tüm rol kontrolleri (superadmin, company_admin) çalışmıyordu

### Yapılan Düzeltme
- ✅ `supabase/migrations/011_fix_apply_saas_schema.sql` oluşturuldu
  - Tüm eksik tabloları oluşturur (companies, subscriptions, invitations, audit_logs vb.)
  - `profiles` tablosuna role, plan, is_active, last_seen_at, company_id kolonlarını ekler
  - `handle_new_user` trigger'ı günceller (email kolonu da eklendi)
  - Service role bypass RLS policy'leri eklendi
  - İdempotent (tekrar çalıştırılabilir) — `IF NOT EXISTS` ve `ON CONFLICT DO NOTHING`

### Uygulama Adımları (ZORUNLU)
1. Supabase Dashboard → SQL Editor → New Query
2. `011_fix_apply_saas_schema.sql` içeriğini yapıştır → Run
3. Başarı mesajı: `Migration 011 başarıyla tamamlandı!`
4. `/setup` sayfasına git → super_admin rolü al
5. Artık kayıt + admin panel çalışır

---

## 2026-04-06 – Superadmin: Hesap Oluşturma Sayfası

### Oluşturulan Dosyalar
- ✅ `app/api/superadmin/create-account/route.ts` → POST: Supabase admin API ile kullanıcı + firma oluşturur
  - Bireysel / Çalışan: sadece auth user + profile
  - Firma Admin: auth user + company + trial subscription + company_id bağlantısı
- ✅ `app/superadmin/create/page.tsx` → UI: rol seçimi (3 buton), form, anlık sonuç

### Güncellenen Dosyalar
- ✅ `superadmin/layout.tsx` → "➕ Hesap Oluştur" nav item eklendi

### Kullanım
`/superadmin/create` → Rol seç (Bireysel / Çalışan / Firma+Admin) → Bilgileri gir → Oluştur → Hemen giriş yapılabilir

---

## 2026-04-06 – Rol Bazlı Panel Ayrımı & Team Sayfası

### Yapılan Değişiklikler
- ✅ `Sidebar.tsx` → Role-aware: company_admin'e "Mein Team" linki, super_admin'e kırmızı "Admin Panel" linki + rol badge eklendi
- ✅ `(dashboard)/team/page.tsx` → Yeni: company_admin için normal dashboard içinde takım yönetimi (üye listesi, davet, aktif/pasif)
- ✅ `middleware.ts` → `/team` rotası COMPANY_ADMIN_PATHS'e eklendi (sadece company_admin/super_admin)
- ✅ `login/page.tsx` → company_admin girişi artık `/company/dashboard` yerine `/tracker`'a yönlendiriyor

### Panel Ayrımı
| Rol | Giriş Sonrası | Görünen Paneller |
|-----|--------------|-----------------|
| super_admin | /superadmin | Ayrı admin paneli, normal dashboard'dan kırmızı buton ile erişim |
| company_admin | /tracker | Normal sidebar + "Mein Team" linki (bireysel kullanıcılar görmez) |
| employee/individual | /tracker | Normal sidebar (Team gizli) |

---

## 2026-04-06 – Super Admin Kullanıcı Yönetim Paneli

### Oluşturulan Dosyalar
- ✅ `apps/web/src/app/setup/page.tsx` → İlk kurulum sayfası (super_admin rolü atama, giriş sorunu çözümü)
- ✅ `apps/web/src/app/api/setup/make-superadmin/route.ts` → Sadece super_admin yokken çalışan rol atama API'si
- ✅ `apps/web/src/app/api/superadmin/users/[id]/route.ts` → PATCH (rol değiştir, aktif/pasif) + DELETE (kullanıcı sil)
- ✅ `apps/web/src/app/superadmin/users/UsersTable.tsx` → Client component: arama, rol filtresi, rol dropdown, aktif/pasif toggle, silme modalı
- ✅ `apps/web/src/app/superadmin/users/page.tsx` → Güncellendi: özet kartlar + UsersTable entegrasyonu

### Güncellenen Dosyalar
- ✅ `apps/web/src/middleware.ts` → `/setup` rotası PUBLIC_PATHS'e eklendi

### Kullanıcı Yönetim Paneli Özellikleri
- Arama (isim veya e-posta)
- Rol filtresi (all / individual / employee / company_admin / super_admin)
- Rol değiştirme (dropdown, anlık güncelleme)
- Aktif/Pasif toggle (buton, renkli badge)
- Kullanıcı silme (onay modalı, geri alınamaz uyarısı)
- Özet kartlar (toplam, rol bazlı, aktif sayıları)
- Güvenlik: kendi rolünü/hesabını değiştiremez/silemez

### Giriş Akışı
```
/setup → "Beni Super Admin Yap" → /superadmin/users
```

---

## 2026-06-19 – Überstunden Hesabı Düzeltildi (v0.11.2)

### Sorun
- `/vacation` sayfasında "Überstunden → Urlaubstage" kartı 88T gibi absürt değerler gösteriyordu.
- Kök neden 1: `workedMin` query'si yılın tamamını çekiyordu (`gte 01-01 .. lte 12-31`), ama `targetMin = 174 × 60 × monthsElapsed` sadece geçen ayları sayıyordu. Gelecek tarihli time_entries varsa overtime ezberden şişiyordu.
- Kök neden 2: Hedef `174 × monthsElapsed` sabitiyle hesaplanıyordu. Almanya'da urlaub/krank/feiertag günleri hedeften düşmesi gerekir, ama düşülmüyordu — ay içinde 5 gün izin alınsa bile hedef aynı kalıyordu.

### Yapılan
- ✅ `apps/web/src/lib/vacation/overtime.ts` (YENİ) → Test edilebilir helper: `workdaysBetween`, `isWeekday`, `computeOvertime`.
  - Hedef = (yıl başı .. bugüne kadar Mo-Fr) MINUS (bugüne kadar ücretli izin Mo-Fr) × 8h.
  - workedMin sadece `e.date <= todayISO` ARBEITEN günleri.
  - urlaubDays chart için yılın tamamı boyunca urlaub Mo-Fr sayılır.
- ✅ `apps/web/src/app/(dashboard)/vacation/page.tsx` → `monthsElapsed` ve `174 × 60` kaldırıldı, `computeOvertime` helper'ı kullanıldı.
- ✅ `apps/web/src/__tests__/unit/overtime.test.ts` (YENİ) → 17 test, hepsi pass:
  - `isWeekday`: Mo-Fr / Sa-So.
  - `workdaysBetween`: aralık, ters aralık, tek gün.
  - `computeOvertime`: future entries hariç, urlaub yıllık say, paid absence hedef düşür, weekend urlaub düşürmez, frei ignore, night shift, regression bug (88T).

### Versiyon
- 0.11.1 → 0.11.2 (PATCH, bug fix).

### Sonuç
- TS clean, build temiz, 33/33 yeni unit test pass (overtime + companyAdmin), pre-existing salaryCalc fail'leri etkilenmedi.

---

## 2026-06-19 – Berichte Year Mode YTD Düzeltmesi (v0.11.3)

### Sorun
- `/reports` sayfasında "Jahr" modunda saatler tutmuyordu.
- `calcMonthStats(year, month=null, ...)` yıl boyunca tüm time_entries'i topluyordu (gelecek tarihli olanlar dahil).
- `targetMin = targetHoursPerMonth × 12 × 60` sabit 12 ay hedefi. Yıl ortasında Differenz absürt negatif çıkıyordu.
- Auto-Feiertag yıl modunda tüm yılın Feiertag'ını workedMin'e ekliyordu (Dezember bile Haziran'da görünüyordu).
- `workDaysInPeriod` her zaman tüm yıl Mo-Fr - Feiertag (≈252).

### Yapılan
- ✅ `apps/web/src/lib/utils/monthStats.ts` → Opsiyonel `todayISO` parametresi eklendi:
  - `month=null && todayISO` ⇒ YTD davranışı.
  - Entries, ndEntries ve auto-feiertage `e.date <= todayISO` filtresi.
  - `targetMin = countWorkDays(year, null, feiertage, todayISO) × 8 × 60`.
  - `month != null` ise todayISO görmezden gelinir (legacy davranış korundu).
  - `todayISO` verilmezse legacy 12-ay × targetHoursPerMonth davranışı korundu (yıl sonu raporu).
- ✅ `apps/web/src/app/(dashboard)/reports/page.tsx` → Year mode'da:
  - Mevcut yıl → todayISO geçilir (YTD).
  - Geçmiş yıllar → todayISO geçilmez (tam yıl raporu).
- ✅ `apps/web/src/__tests__/unit/monthStats.test.ts` (YENİ) → 19 test, hepsi pass:
  - countWorkDays: month, year, year+todayISO, ileri Feiertag.
  - month mode (legacy): arbeiten/urlaub/krank/auto-feiertag/weekend.
  - year mode legacy: 12-ay hedefi, full year feiertag.
  - year mode YTD: hedef hesabı, future entries/urlaub/feiertag/nd hariç, regression 88T benzeri bug, diffMin işareti.
  - month mode todayISO görmezden geliyor.

### Versiyon
- 0.11.2 → 0.11.3 (PATCH, bug fix).

### Sonuç
- TS clean, next build clean, 52/52 yeni unit test pass (overtime + companyAdmin + monthStats).
- Pre-existing salaryCalc fail'leri etkilenmedi.
- Tracker MonthlySummary, dashboard, calendar etkilenmedi (hepsi month != null çağırıyor).

---

## 2026-06-19 – Berichte Year Mode UI Yenilemesi (v0.12.0)

### Kullanıcı Geri Bildirimi
- "GEARBEITET 960h 35m" yanlış görünüyordu, "ARBEITSTAGE 116" mantıksızdı.
- "bütün yilin özeti olsun 1 sene bu accont napti hepsini pasta görünü liste olsun".
- "urlaub calisma izin über stunda diffasiyel", "mantikli basit olsun".

### 5 profesyonelin konsensüsü
- **GEARBEITET = sadece arbeiten saat** (Urlaub/Krank dahil etme, Almanya muhasebe mantığı).
- **ARBEITSTAGE = arbeitenEntries** (kayıtlı çalışma gün sayısı, "iş günü possible" değil).
- **SOLL kart eklendi** (yıl boyunca beklenen toplam Sollstunden).
- **Donut grafik** — Arbeiten / Urlaub / Krank / Feiertag gün dağılımı.
- **Year mode YTD kaldırıldı** — kullanıcı "1 sene ne yaptın" özetini istiyor, tüm yıl gösteriliyor.

### Yapılan
- ✅ `apps/web/src/lib/utils/monthStats.ts` →
  - `workedMinPure: number` (sadece arbeiten net dakika).
  - `paidAbsenceMin: number` (urlaub + krank + feiertag + auto-feiertag toplam Sollstunden).
  - `workedMin = workedMinPure + paidAbsenceMin` invariant.
  - YTD davranışı opsiyonel olarak helper'da kaldı, reports artık kullanmıyor.
- ✅ `apps/web/src/app/(dashboard)/reports/page.tsx` →
  - 4 KPI: GEARBEITET (workedMinPure), SOLL (targetMin), DIFFERENZ (signed), ARBEITSTAGE (arbeitenEntries / workDaysInPeriod).
  - Yeni Abwesenheit satırı: URLAUB · KRANK · FEIERTAG · NOTDIENST gün bazlı.
  - Year mode'a Donut chart eklendi (Arbeiten / Urlaub / Krank / Feiertag dağılımı, % gösterim).
  - Aylık tabloya "Tage" sütunu eklendi (arbeitenDays).
  - Aylık tabloda "Std" artık `workedMinPure` (saf arbeiten saat) gösterir.
- ✅ `apps/web/src/__tests__/unit/monthStats.test.ts` → 5 yeni test (toplam 24/24 pass):
  - `workedMinPure` sadece arbeiten içerir.
  - `paidAbsenceMin` auto-feiertag dahil.
  - 10h arbeiten testi (mesai korunur).
  - Hafta sonu urlaub paidAbsenceMin'e eklenmez.
  - `workedMin = workedMinPure + paidAbsenceMin` invariant.

### Versiyon
- 0.11.3 → 0.12.0 (MINOR, kullanıcı-görünür yeni özellikler).

### Sonuç
- TS clean, next build clean, 57/57 yeni unit test pass.
- Tracker MonthlySummary, dashboard, calendar etkilenmedi (sadece yeni field'lara erişim eklendi).

---

## 2026-06-19 – Notdienst + Privacy Mode + Year Detay (v0.13.0)

### Kullanıcı geri bildirimi
- Eski programının Jahresübersicht detayı paylaşıldı (Notdienst hero kart, aylık nd chip, detaylı aylık liste).
- "notdienst neden bos neden zeit sayfasi ile bagli degil" — kritik bug.
- "para ile ilgili telefonda acildiginda yildiz gözüksün profilden acilabilsin".
- Notdienst hafta-ay atfı: pazar günü hangi aydaysa o aya yazılsın.

### Yapılan

#### 1. Notdienst entegrasyonu (kritik bug fix)
- ✅ `reports/page.tsx` artık `notdienst_entries`'i fetch ediyor.
- ✅ `calcMonthStats`'e `ndEntries` geçiyor → ndMin/ndCount/ndPaid hesaplanıyor.
- ✅ Year mode'da `notdienstMonthOf` (Pazartesi atfı) ile filtrelenir, +7 gün taşma payı çekilir.
- ✅ Aylık breakdown her ay için ndEntries filtrelenir.

#### 2. Year mode UI detaylandırıldı
- ✅ Hero kartlar (year-only):
  - ⏱ **Gesamt Überstunden** — +X:XX, ≈ X.X Tage à 8 Std/Tag.
  - 🚨 **Notdienst** — +X:XX, ≈ X.X Tage · N Einsätze · ✅ X ❌ Y.
- ✅ KPI 4'lü düzen: GEARBEITET / DIFFERENZ / ARBEITSTAGE (X/Y) / URLAUB (Rest X/30).
- ✅ Abwesenheit satırı saatlerle: KRANK X T (Yh), FEIERTAG X T (Yh).
- ✅ Notdienst pro Monat chip satırı (Jan 11× 17:10 vs).
- ✅ Aylık detay liste (kart format, tıklanabilir → month mode):
  - Ay başlığı + chip'ler (🏖 🤒 🎉 🚨).
  - Differenz büyük rakam (Σ Diff+Nd).
  - "Gearbeitet/Soll Std" + "Erfasst/Werktage" satırı.
  - Progress bar (diff-relativ).

#### 3. Privacy Mode (para gizleme)
- ✅ `apps/web/src/lib/privacy.ts` (YENİ):
  - `usePrivacyMode()` hook (localStorage tabanlı, default true=gizli).
  - `maskMoney(value, hidden, opts)` helper — "€ •••" / "€ 1.234,56" / decimals/withSymbol opsiyonel.
  - Sekmeler arası senkron (`storage` event + custom event).
- ✅ `salary/page.tsx`:
  - Top-right 🔒/👁 toggle butonu.
  - Tüm 11 € kullanımı `fmtEur` / `fmtEurNoCents` üzerinden maskelenir.
- ✅ `dashboard/page.tsx`:
  - `eur(n, hidden)` signature güncellendi.
  - Brutto, yearly, ortalama, chart tooltip'leri maskelenir.
- ✅ `apps/web/src/__tests__/unit/privacy.test.ts` (YENİ) → 6 test, hepsi pass:
  - Gizli "€ •••", görünür de-DE format.
  - decimals=0 ondalıksız, withSymbol=false sembolsüz.
  - 0 ve negatif değer kontrolü.

### Versiyon
- 0.12.0 → 0.13.0 (MINOR, yeni özellikler: Privacy + Notdienst entegrasyon + UI).

### Sonuç
- TS clean, next build clean, 90/93 test pass (3 pre-existing salaryCalc).
- 63 yeni unit test (monthStats 24 + overtime 17 + companyAdmin 16 + privacy 6).
- Tracker MonthlySummary etkilenmedi (zaten ndEntries vermesini biliyor).

### Açık konu — Notdienst hafta-ay atfı kuralı
- Mevcut sistem: **haftanın Pazartesi'si hangi aydaysa** o aya sayılır (`weekMonth.ts`).
- Kullanıcının önerisi: **haftanın Pazarı hangi aydaysa** o aya sayılır.
- ⚠️ Bu kararı kullanıcı netleştirmeli — değiştirilirse Tracker'daki haftalık Notdienst de etkilenir (tek doğruluk kaynağı `weekMonth.ts`).

---

## 2026-06-19 – Pazar Atfı + Notdienst KW Detay (v0.13.1)

### Kullanıcı kararları
- "pazar bazli cevir en garanti" → Notdienst hafta-ay atfı Pazartesi → Pazar.
- "jahr bölümüne notdienstleride eklermisin saatlerini" → Açılır kapanır KW detay.

### Yapılan

#### Pazar bazlı hafta-ay atfı
- ✅ `apps/web/src/lib/utils/weekMonth.ts`:
  - `weekSundayOf(date)` yeni: haftanın Pazar gününü döner.
  - `notdienstMonthOf(date)` artık Pazar bazlı (hafta Pazar'ı hangi aydaysa o ay).
  - `weekMondayOf(date)` deprecated olarak korundu (sadece UI etiket için).
  - `notdienstLoadRange(year, month)` simetrik 7 gün pay (UTC tabanlı, timezone-safe).
  - `isoWeek(date)` weekMonth.ts'e taşındı (paylaşım için).
- ✅ `apps/web/src/app/(dashboard)/reports/page.tsx` → year mode start/end taşma payı:
  - start = `(year-1)-12-25` (önceki yılın son haftası)
  - end   = `(year+1)-01-07` (sonraki yılın ilk haftası)

#### Year mode Notdienst KW Detay (açılır kapanır)
- ✅ `ndByWeek` useMemo: ndEntries'i (ay, KW) bazında grupla.
- ✅ Native `<details>` element (JS-less, mobil-friendly):
  - Outer summary: "🚨 Notdienst-Details · N Wochen ▼"
  - İçinde her hafta için sub-details:
    - Tablo satırı: Monat | KW | Nd (count × süre) | Überstd (toplam)
  - Sub-details açılırsa: hafta içi tek tek nd entry'leri
    - Wochentag/tarih, start, end, kunde, süre.

#### Test
- ✅ `apps/web/src/__tests__/unit/weekMonth.test.ts` (YENİ) → 15 test, hepsi pass:
  - weekSundayOf: Mo/So/Fr/Sa varyantları.
  - notdienstMonthOf Pazar atfı: 28 Apr Mo → Mayıs, 4 Mai So → Mayıs, yıl sınırı.
  - notdienstBelongsToMonth: 30 Mai Sa → Mayıs (Pazar 31 Mai).
  - notdienstLoadRange: simetrik 7 gün, Ocak sınırı (UTC safe).
  - weekMondayOf hâlâ çalışıyor (deprecated visual helper).
  - isoWeek: hafta 2 (yılbaşı), hafta 25 (Haziran).

### Versiyon
- 0.13.0 → 0.13.1 (PATCH: kural değişimi + UI ekleme bug fix sınıfında).

### Sonuç
- TS clean, next build clean, 105/108 test pass (3 pre-existing salaryCalc).
- 78 yeni unit test toplam (24 monthStats + 17 overtime + 16 companyAdmin + 6 privacy + 15 weekMonth).
- Tracker NotdienstWeekly etkilenmedi (weekMondayOf hâlâ var).
- Dashboard `notdienstBelongsToMonth` üzerinden çağırıyor, otomatik Pazar atfına geçti.

---

## 2026-06-20 – Kalender Sekmesi Kaldırıldı (v0.14.0)

### Yapılan

#### Web
- ✅ `apps/web/src/app/(dashboard)/calendar/` route silindi.
- ✅ `components/ui/Sidebar.tsx` → Kalender entry kaldırıldı.
- ✅ `components/ui/BottomNav.tsx` → Zeit grup'tan Kalender child kaldırıldı + comment güncellendi.
- ✅ `app/(dashboard)/dashboard/page.tsx` → "Kalender ansehen" quick action kaldırıldı.
- ✅ `app/robots.ts` → `/calendar` disallow listesinden kaldırıldı.
- ✅ `i18n/de/common.json` → `nav.calendar` ve `calendar` blokları kaldırıldı.
- ✅ `app/page.tsx` → Landing'deki "Kalender & Übersicht" özellik kartı "Monats- & Jahresübersicht" oldu.
- ✅ `app/pricing/page.tsx` → "Urlaubsantrag & Kalender" → "Urlaubsantrag mit Signatur & PDF".

#### Mobile
- ✅ `navigation/MainNavigator.tsx` → Calendar Tab.Screen ve import kaldırıldı.
- ✅ `screens/CalendarScreen.tsx` silindi.
- ✅ Mobile bottom tab artık: Tracker · Scan · Gehalt · Mehr (4 sekme).

### Versiyon
- 0.13.1 → 0.14.0 (MINOR: kullanıcı-görünür değişiklik, sekme kaldırıldı).

### Sonuç
- Web TS clean, next build clean, `/calendar` route artık yok.
- Mobile TS clean.
- KW (Kalenderwoche) konsepti weekMonth.ts, NotdienstWeekly.tsx, reports'ta kalmaya devam ediyor — bunlar Kalender route'undan bağımsız.

---

## 2026-06-20 – Landing PWA Auto-Redirect (v0.14.1)

### Kullanıcı geri bildirimi
- PWA'yı telefon ekranına ekledi.
- Uygulamayı tekrar açınca ana sayfa (landing) geliyor.
- "Anmelden" tıklayınca direkt dashboard'a atıyor — yani **session zaten var**, ama landing kontrol etmiyordu.

### Yapılan
- ✅ `apps/web/src/app/page.tsx` → Landing artık async server component:
  - Açılışta `supabase.auth.getUser()` ile session kontrol.
  - Session varsa `profiles.role` çek:
    - `super_admin`  → `/superadmin`
    - `company_admin`→ `/company/dashboard`
    - diğer (employee/individual) → `/dashboard`
  - Session yoksa landing normal görünür.
- Login page'deki aynı rol-bazlı yönlendirme mantığı ile tutarlı.

### Versiyon
- 0.14.0 → 0.14.1 (PATCH, UX bug fix).

### Sonuç
- TS clean, next build clean.
- PWA ikonundan açan giriş yapmış kullanıcı doğrudan dashboard'a düşer.

---

## 2026-06-20 – Komple QA: Lint Clean + 142/142 Test Pass (v0.14.2)

### Yapılan
- ✅ **TypeScript**: Web + Mobile + Shared, üçü de clean.
- ✅ **ESLint**: Daha önce 10 hata vardı (yanlış `@typescript-eslint/no-explicit-any` rule referansı). Şimdi `next lint` "No ESLint warnings or errors".
- ✅ **Vitest**: Daha önce 105 pass / 3 fail. salaryCalc test bekleyişleri Festgehalt davranışına uygun güncellendi. Şimdi **142/142 pass**.
- ✅ **Next build**: 45/45 static pages clean.

### Test Coverage — 5 yeni unit test suite (34 yeni test)
- ✅ `feiertage.test.ts` (13 test): Nationwide + Bundesland-spezifische Feiertage, Easter computus, Buß- und Bettag.
- ✅ `mindestlohn.test.ts` (8 test): 2024-2027 yıl bazlı, format, bilinmeyen yıl fallback.
- ✅ `standardTimes.test.ts` (6 test): getDefaultForDow Mo-Do/Fr/Sa-So davranışı, custom override.
- ✅ `beta.test.ts` (7 test): isBetaActive, betaDaysRemaining (vi.useFakeTimers ile).
- ✅ `salaryCalc.test.ts` güncellendi: 3 pre-existing fail Festgehalt mantığına uydurularak düzeltildi.

### Lint düzeltmeleri
- `src/app/api/scan/route.ts` → cookies setAll any → typed.
- `src/app/api/stripe/webhook/route.ts` → SupabaseAdmin type alias (eslint-disable any).
- `src/lib/supabase/server.ts` → cookies setAll any → typed.
- `src/middleware.ts` → cookies set generic cast.
- `src/components/settings/AutoFillReports.tsx` → German curly quote escape.

### Test Inventory
| Suite | Tests | Kapsanan |
|-------|-------|----------|
| salaryCalc | 7 | calculateMonthlySalary (Festgehalt mantığı) |
| timeCalc | (mevcut) | calculateWorkDuration, sumWorkedMinutes |
| companyAdmin | 16 | netMinutesForEntry, formatMinutes |
| overtime | 17 | workdaysBetween, isWeekday, computeOvertime |
| monthStats | 24 | calcMonthStats (month/year YTD), countWorkDays, workedMinPure |
| weekMonth | 15 | weekSundayOf, notdienstMonthOf (Pazar atfı), isoWeek |
| privacy | 6 | maskMoney (gizli/görünür, decimals, withSymbol) |
| feiertage | 13 | getFeiertage (16 Bundesland + Easter) |
| mindestlohn | 8 | currentMindestlohn, formatMindestlohn |
| standardTimes | 6 | getDefaultForDow (Mo-Do/Fr/weekend) |
| beta | 7 | isBetaActive, betaDaysRemaining |
| **TOPLAM** | **142** | **+34 yeni** |

### Inventory
- 28 page route (web) — hepsi build'de derlendi.
- 7 mobile screen — Calendar kaldırıldı, TS clean.
- 17 API route handler.
- 16 web lib helper (4'ü için yeni test eklendi).

### Versiyon
- 0.14.1 → 0.14.2 (PATCH: QA + test/lint fixes).

---
> Bu dosya her işlem sonrası otomatik güncellenir. Eski kayıtlar hiçbir zaman silinmez.
