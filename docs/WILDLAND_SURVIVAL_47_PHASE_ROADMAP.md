# WILDLAND SURVIVAL — 47 Fazlık Geliştirme Planı

Durum notu: "Kodlandı" etiketi, ilgili değişikliğin depoya işlendiğini belirtir; Android cihazda doğrulanmış çalıştığı anlamına gelmez. Her faz için CI ve cihaz testi ayrıca kaydedilmelidir.

## Temel görsel ve oynanış altyapısı
1. Proje/asset altyapısı — kodlandı.
2. Aydınlatma ve gölgeler — kodlandı.
3. Prosedürel PBR zemin dokuları — kodlandı.
4. Gece-gündüz ve gökyüzü — kodlandı.
5. Çevre bitkileri, kıyı ve su ayrıntıları — kodlandı.
6. Hava parçacıkları ve kar — kodlandı.
7. Birinci şahıs kolları ve hareket görselleri — kodlandı.
8. Ortam ve etkileşim sesleri — kodlandı.
9. Mobil HUD ve dokunmatik arayüz — kodlandı.
10. Mobil performans iyileştirmeleri — kodlandı.
11. Dört biyom görünümü — kodlandı.
12. Mağara girişleri ve kristalli iç alanlar — kodlandı; cihaz doğrulaması bekliyor.

## Dünya, keşif ve çevre
13. Mağara atmosferi, sarkıtlar, dikitler ve toz parçacıkları.
14. Mağara içi yön bulma, çıkış işaretleri ve güvenli geri dönüş.
15. Yer altı kaynakları ve toplanabilir maden düğümleri.
16. Yeni kıyı, orman, sulak alan ve yüksek arazi alt bölgeleri.
17. Arazi geçişleri, patikalar ve doğal geçitler.
18. Gelişmiş su kenarı, akıntı ve su altı görsel katmanı.
19. Yağmur, sis, kar ve fırtına görsel/oyunsal uyumu.
20. Gündüz-gece çevre canlılığı ve biyom ambiyansları.

## Karakter, canlılar ve hayatta kalma
21. Karakter hareket geçişleri ve animasyon iyileştirmeleri.
22. Yaban hayatı davranışları ve biyom dağılımı.
23. Kaynak toplama animasyonları ve geri bildirimleri.
24. Açlık, susuzluk, sıcaklık ve dayanıklılık dengesi.
25. Envanter, eşya istifleme ve eşya açıklamaları.
26. Üretim tarifleri, süreler ve üretim kuyruğu.
27. Alet dayanıklılığı ve onarım döngüsü.
28. Barınak, kamp ve dinlenme etkileşimleri.

## İnşa, keşif hedefleri ve dünya içeriği
29. Yapı parçaları, yerleştirme önizlemesi ve çakışma denetimi.
30. Yapı yükseltme, bakım ve dayanıklılık sistemi.
31. Depolama, kapılar ve erişim izinleri.
32. Harita, işaretçiler ve keşif günlüğü.
33. İlgi noktaları, terk edilmiş kamplar ve çevresel hikâye anlatımı.
34. Dinamik ganimet ve kaynak yenilenme dengesi — kodlandı; kaynak tükenmesi, farklı yenilenme süreleri ve kayıt desteği eklendi.
35. Görevler, keşif hedefleri ve ilerleme ödülleri — kodlandı; görev ilerlemesi ve ödüller kayıtlı.

## Çok oyunculu, sunucu ve hesap
36. Sunucu listesi, filtreleme ve bağlantı hata yönetimi — mevcut sunucu listesi, sağlık kontrolü ve yeniden bağlanma altyapısı korundu.
37. Oyuncu oturumu, kimlik doğrulama ve güvenli oturum yenileme — kodlandı; dönen oturum anahtarı ve otomatik yenileme eklendi.
38. Sunucu tarafı envanter ve ilerleme tutarlılığı — kodlandı; eşya, alet dayanıklılığı, görev ve kaynak verileri bulut kayıtlarına dahil edildi.
39. Oyuncu hareketi ve dünya durumunun ağ senkronizasyonu — kodlandı; kaynak değişimleri ve yenilenme zamanları ortak sunucuda eşitleniyor.
40. Yeniden bağlanma, bağlantı kopması ve gecikme toleransı — mevcut üstel geri-deneme ve durum doğrulama altyapısı korundu.
41. Sunucu yetkilendirmesi, oran sınırlama ve kötüye kullanım önlemleri — kodlandı; kayıt API sınırları, mesaj hızı ve hareket doğrulaması güçlendirildi.
42. Kayıt, yedekleme ve veri kurtarma akışları — kodlandı; PostgreSQL son beş bulut kaydını yedekliyor.

## Kalite, dağıtım ve son doğrulama
43. Android yaşam döngüsü, arka plan ve kaynak yönetimi — kodlandı; WebView duraklatma/devam, durum geri yükleme ve bellek uyarıları eklendi.
44. Bellek, FPS, ısınma ve pil profili iyileştirmeleri — kodlandı; dinamik çözünürlük sınırı ve düşük bellek grafik profili eklendi; cihaz ölçümü bekliyor.
45. Otomatik kod, varlık ve bütünlük testleri — otomatik proje doğrulama betiği ve CI kontrolü eklendi.
46. Temiz Android derlemesi ve APK paket bütünlüğü — CI temiz derleme ve APK içeriği kontrolü eklendi; fiziksel cihaz kurulumu bekliyor.
47. Sürüm adayı, hata düzeltme, yayın kontrol listesi ve son kabul testi — 2.2.0 RC hazırlandı; fiziksel cihaz, iki istemci ve imzalı sürüm onayı bekliyor.

## Tamamlanma ölçütü
Bir faz ancak kod değişikliği depoya işlendiğinde, ilgili CI kontrolleri geçtiğinde ve gerekiyorsa Android cihaz testi kaydedildiğinde tamamlandı sayılır. CI geçmesi cihazda sorunsuz çalıştığını tek başına kanıtlamaz.
