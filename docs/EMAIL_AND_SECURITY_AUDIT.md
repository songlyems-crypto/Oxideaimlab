# WILDLAND SURVIVAL — E-posta ve güvenlik günlüğü

## Hesap akışı
- Yeni hesapta kullanıcı adı, e-posta ve parola gerekir.
- Girişte e-posta adresi veya kullanıcı adı kullanılabilir.
- Eski kullanıcı adı hesapları silinmez; e-posta alanları boş kalabilir.
- E-posta adresi biçim olarak kontrol edilir. E-posta sahipliği doğrulaması henüz etkin değildir; SMTP sağlayıcısı bağlanmadan hesap doğrulanmış sayılmaz.

## Güvenlik günlüğü
- Günlük oyun arayüzüne eklenmez ve oyunculara gösterilmez.
- Kayıt, başarılı/başarısız giriş ve çıkış olayları; oyuncu kimliği, maskelenmiş IP ve varsa anahtarlı e-posta/IP özetiyle kaydedilir.
- Ham e-posta ve ham IP günlük tablosuna yazılmaz.
- Kayıtlar 90 günden eski olduğunda temizlenir.
- Yönetim okuma uç noktası: GET /admin/audit?limit=100
- Erişim için Authorization: Bearer <ADMIN_AUDIT_TOKEN> gerekir. Limit 1–200 aralığındadır.

## Render ortam değişkenleri
Render Dashboard → mevcut WILDLAND SURVIVAL sunucu servisi → Environment:
1. ADMIN_AUDIT_TOKEN: uzun, rastgele ve yalnızca yönetici tarafından saklanan bir gizli değer.
2. AUDIT_HASH_SECRET: ayrı, uzun ve rastgele bir gizli değer. Bu değer e-posta/IP özetlerini anahtarlı HMAC ile üretir.

Bu değerleri Git deposuna, oyun istemcisine veya sohbet mesajlarına koymayın. Render'da kaydedildikten sonra servisin yeniden dağıtıldığını doğrulayın. AUDIT_HASH_SECRET tanımlı değilse IP/e-posta özetleri oluşturulmaz; maskelenmiş IP alanı yine tutulabilir.

## Sınırlar
Bu değişiklikler gerçek e-posta doğrulama kodu göndermez. Bunun için ayrıca SMTP/e-posta sağlayıcısı ve doğrulama token akışı gerekir. Günlük uç noktası yalnızca sunucu tarafındadır; oyun içi menü, logo veya görsel eklenmez.
