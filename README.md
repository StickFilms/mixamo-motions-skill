# mixamo-motions — Claude Code skill

Claude Code'a bir senaryo verdiğinde her hareket için (yürüme, oturma, gülme, düşme...) en uygun **Mixamo** animasyonunu seçtiren ve 2D cartoon karakterlere uygulatan skill.

## Hızlı kurulum
1. Sağ üstteki yeşil **Code → Download ZIP** ile indir ve zip'i aç.
2. İçindeki `mixamo-motions` klasörünü kopyala:
   - Windows: `%USERPROFILE%\.claude\skills\`
   - Mac/Linux: `~/.claude/skills/`
3. Animasyonları kendi Mixamo hesabınla indir (Node.js 18+ gerekli):
   ```
   cd mixamo-motions/scripts
   npm i playwright
   node animasyon_indir.cjs
   ```
   Açılan tarayıcıda mixamo.com'a giriş yap, gerisini script yapar (~2090 klip, ~1.1 GB, `~/MixamoAll` klasörüne).

Ayrıntılar: [mixamo-motions/README.md](mixamo-motions/README.md)

> Ham Mixamo FBX dosyaları bu repoda yok: Adobe şartları dağıtılmalarına izin vermez. Herkes kendi ücretsiz hesabıyla indirir.
