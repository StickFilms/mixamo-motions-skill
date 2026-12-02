# mixamo-motions — Claude Code skill

Claude'a bir senaryo verdiğinde her hareket için (yürüme, oturma, gülme, düşme...) en uygun Mixamo animasyonunu seçtiren ve 2D cartoon karakterlere uygulatan skill.

## İçindekiler
| Dosya | Ne işe yarar |
|---|---|
| `SKILL.md` | Skill'in kendisi (Claude bunu okur) |
| `scripts/animasyon_indir.cjs` | **Animasyon indirme scripti**: Mixamo'daki tüm hareketleri (~2090 klip, ~1.1 GB FBX) kendi hesabına indirir |
| `scripts/animasyon_bul.cjs` | Türkçe/İngilizce hareket araması: `node animasyon_bul.cjs "otururken gülüyor"` |
| `scripts/mixamo.js` | three.js retarget modülü (FBX → Toon2D poz) |
| `_list.json` | Tüm Mixamo hareketlerinin adı ve açıklaması |

## Kurulum
1. Bu `mixamo-motions` klasörünü şuraya kopyala:
   - Windows: `%USERPROFILE%\.claude\skills\`
   - Mac/Linux: `~/.claude/skills/`
2. Node.js kur (18+), sonra scripts klasöründe: `npm i playwright`
3. Animasyonları indir:
   ```
   node scripts/animasyon_indir.cjs
   ```
   - Brave / Chrome / Edge penceresi açılır, **mixamo.com'a kendi ücretsiz Adobe hesabınla giriş yap**. Script gerisini yapar.
   - Dosyalar `~/MixamoAll` klasörüne iner. Başka klasör için: `--out D:/Mixamo`
   - Tarayıcı bulunamazsa: `--browser "C:/.../chrome.exe"`
   - Önce deneme: `--limit 5`. Yarıda kalırsa tekrar çalıştır, kaldığı yerden devam eder; hata alanlar `_failed.json`'a yazılır.
4. Claude Code'da bir sahne/hareket anlat; skill otomatik devreye girer.

## Notlar
- `scripts/mixamo.js` three.js (`three/webgpu`), `FBXLoader` ve bir `toon2d.js` (karakter `BODY` ölçüleri) bekler. Kendi karakter rig'ine göre uyarla.
- Ham FBX dosyaları pakette yok: Adobe Mixamo şartları ham dosyaların dağıtılmasına izin vermez. Herkes kendi hesabıyla indirir; videolarında kullanmak serbesttir.
