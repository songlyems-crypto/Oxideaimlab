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
13. Mağara atmosferi, sarkıtlar, dikitler ve toz parçacıkları — kodlandı; cihaz testi bekliyor.
14. Mağara içi yön bulma, çıkış işaretleri ve güvenli geri dönüş — eksik.
15. Yer altı kaynakları ve toplanabilir maden düğümleri — kodlandı; kaynak senkronizasyonu henüz sunucu otoriteli değil.
16. Yeni kıyı, orman, sulak alan ve yüksek arazi alt bölgeleri — temel biyom görünümleri var; alt bölge içeriği kısmi.
17. Arazi geçişleri, patikalar ve doğal geçitler — temel patikalar kodlandı; doğal geçit/oynanış testi bekliyor.
18. Gelişmiş su kenarı, akıntı ve su altı görsel katmanı — su yüzeyi var; akıntı ve su altı katmanı eksik.
19. Yağmur, sis, kar ve fırtına görsel/oyunsal uyumu — temel hava efektleri kodlandı; cihaz ve denge testi bekliyor.
20. Gündüz-gece çevre canlılığı ve biyom ambiyansları — gün döngüsü ve genel ortam sesleri var; biyoma özel ambiyans kısmi.

## Karakter, canlılar ve hayatta kalma
21. Karakter hareket geçişleri ve animasyon iyileştirmeleri — birinci şahıs kol/hareket geri bildirimi var; tam karakter animasyon sistemi eksik.
22. Yaban hayatı davranışları ve biyom dağılımı — geyik, tavşan ve kuşların temel dolaşma/kaçma davranışı kodlandı; gelişmiş davranışlar eksik.
23. Kaynak toplama animasyonları ve geri bildirimleri — temel kol hareketi, ses ve HUD geri bildirimi kodlandı.
24. Açlık, susuzluk ve sıcaklık kodlandı; dayanıklılık/stamina sistemi eksik. Sıcaklık eşiği 2.3.1 derin denetiminde düzeltildi.
25. Envanter, eşya istifleme ve eşya açıklamaları — temel sistem kodlandı; kapsamlı cihaz/oynanış testi bekliyor.
26. Üretim tarifleri kodlandı; üretim anında tamamlanıyor. Üretim süresi ve kuyruk sistemi eksik.
27. Alet dayanıklılığı kodlandı; alet onarım döngüsü eksik.
28. Kamp ateşi ve dinlenme etkileşimi kodlandı; kapalı barınak/korunak bonusları eksik.

## İnşa, keşif hedefleri ve dünya içeriği
29. Yapı parçaları, yerleştirme önizlemesi ve temel çakışma denetimi kodlandı; döndürülmüş yapı çakışmaları ve cihaz testi bekliyor.
30. Yapı yükseltme seviyeleri var; gerçek hasar, bakım ve zamanla dayanıklılık sistemi eksik.
31. Depolama ve kapı etkileşimleri var; yapı sahibi/erişim izinleri sunucu tarafında uygulanmıyor.
32. Harita, işaretçiler ve keşif yüzdesi kodlandı; cihaz testi bekliyor.
33. Mağaralar ve terk edilmiş kamp görselleri var; etkileşimli ilgi noktaları ve çevresel hikâye anlatımı kısmi.
34. Kaynak tükenmesi ve yenilenme kodlandı; dinamik ganimet/loot-container döngüsü eksik. Kaynak miktarı/yenilenme üst sınırı uyumsuzluğu 2.3.1 derin denetiminde düzeltildi.
35. Temel görevler ve ödüller kodlandı; ilerleme kayıtlı. Görev çeşitliliği ve cihaz testi bekliyor.

## Çok oyunculu, sunucu ve hesap
36. Sunucu listesi, sağlık kontrolü ve yeniden bağlanma kodlandı; gelişmiş filtreleme ve canlı servis doğrulaması bekliyor.
37. HTTP hesap oturumu ve dönen oturum anahtarı kodlandı; WebSocket kimliği henüz HTTP hesabına bağlanmıyor. Tam güvenli çok oyunculu kimlik doğrulaması eksik.
38. Bulut kayıtları kodlandı; ancak envanter/ilerleme istemciden gelen veriye dayanıyor. Sunucu tarafı işlem doğrulaması ve otoriter envanter sistemi eksik.
39. Oyuncu hareketi ve dünya nesnesi senkronizasyonu kısmi; kaynak toplama sunucu tarafından atomik hesaplanmıyor. Eşzamanlı toplama tutarlılığı eksik.
40. Üstel yeniden bağlanma ve temel hareket doğrulaması kodlandı; gerçek gecikme/kopma testleri bekliyor.
41. HTTP/WebSocket hız sınırları ve hareket doğrulaması var; dünya nesnesi sahipliği ve WebSocket hesap yetkilendirmesi eksik. IP kayıt temizliği 2.3.1 denetiminde eklendi.
42. PostgreSQL son beş bulut kaydını yedekliyor; yerel yapı yedeği düzeltildi. Uçtan uca geri yükleme testi bekliyor.

## Kalite, dağıtım ve son doğrulama
43. Android yaşam döngüsü, arka plan ve kaynak yönetimi — kodlandı; WebView duraklatma/devam, durum geri yükleme ve bellek uyarıları eklendi.
44. Bellek, FPS, ısınma ve pil profili iyileştirmeleri — kodlandı; dinamik çözünürlük sınırı ve düşük bellek grafik profili eklendi; cihaz ölçümü bekliyor.
45. JavaScript sözdizimi, statik proje kontrolleri ve paket varlık doğrulaması var; otomatik entegrasyon/çok istemci testleri eksik.
46. Temiz Android derlemesi ve APK paket bütünlüğü — CI temiz derleme ve APK içeriği kontrolü eklendi; fiziksel cihaz kurulumu bekliyor.
47. 2.3.0 sürüm adayı; derleme ve paket kontrolü var. Fiziksel cihaz, iki istemci, canlı veritabanı ve imzalı sürüm onayı bekliyor.

## Tamamlanma ölçütü
Bir faz ancak kod değişikliği depoya işlendiğinde, ilgili CI kontrolleri geçtiğinde ve gerekiyorsa Android cihaz testi kaydedildiğinde tamamlandı sayılır. CI geçmesi cihazda sorunsuz çalıştığını tek başına kanıtlamaz.
