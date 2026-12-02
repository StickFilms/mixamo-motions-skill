// Finds Mixamo motions for an action described in Turkish or English, from the downloaded library's _list.json.
//   node find_animation.cjs "walking while texting" [--n 8] [--dir ~/MixamoAll]
// Prints the best matches with their file names on disk (missing = not downloaded yet).
const fs = require('fs'), path = require('path'), os = require('os');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const DIR = arg('--dir', path.join(os.homedir(), 'MixamoAll')), N = +arg('--n', 8);
const query = process.argv.slice(2).filter((a, i, all) => !a.startsWith('--') && !(all[i - 1] || '').startsWith('--')).join(' ');
if (!query) { console.log('usage: node find_animation.cjs "<action>"'); process.exit(1); }

// Turkish stems -> English Mixamo words (stem match, so "yürüyor", "yürürken", "yürü" all hit "yürü")
const TR = {
  'yürü': 'walk', 'koş': 'run', 'zıpla': 'jump', 'atla': 'jump', 'otur': 'sit sitting', 'kalk': 'stand up getting up', 'ayağa': 'stand up',
  'dur': 'idle standing', 'bekle': 'idle waiting', 'gül': 'laugh laughing', 'ağla': 'cry crying sad', 'üzgün': 'sad', 'kız': 'angry', 'sinir': 'angry',
  'kork': 'scared terrified fear', 'şaşır': 'surprised shocked', 'el salla': 'wave waving', 'salla': 'wave', 'selam': 'wave greeting salute',
  'konuş': 'talking talk', 'anlat': 'talking explaining', 'tartış': 'arguing argue', 'bağır': 'yelling shout', 'işaret': 'pointing point',
  'düş': 'fall falling', 'tökezle': 'stumble trip', 'kay': 'slip', 'yat': 'lying laying', 'uyu': 'sleeping sleep', 'uyan': 'wake up',
  'dans': 'dance dancing', 'alkış': 'clapping clap', 'kutla': 'celebrate victory cheering', 'sevin': 'cheering happy excited', 'yumruk': 'punch',
  'tekme': 'kick', 'dövüş': 'fight fighting boxing', 'vur': 'hit punch', 'it': 'push pushing', 'çek': 'pull pulling', 'taşı': 'carry carrying',
  'kaldır': 'lift lifting pick up', 'al': 'pick up picking', 'bırak': 'put down drop', 'at': 'throw throwing', 'yakala': 'catch', 'tırman': 'climb climbing',
  'yüz': 'swim swimming', 'sürün': 'crawl crawling', 'emekle': 'crawl', 'eğil': 'bend crouch', 'çömel': 'crouch crouching squat', 'diz': 'kneel kneeling',
  'dön': 'turn turning', 'bak': 'look looking', 'ara': 'searching looking around', 'telefon': 'phone texting talking on phone', 'iç': 'drinking drink',
  'ye': 'eating eat', 'yaz': 'typing writing', 'oku': 'reading', 'düşün': 'thinking thoughtful', 'baş salla': 'nod yes', 'hayır': 'shaking head no',
  'omuz': 'shrug', 'esne': 'yawn', 'gerin': 'stretch stretching', 'yorgun': 'tired exhausted', 'sarhoş': 'drunk', 'topalla': 'injured limp',
  'öl': 'death dying', 'yaralan': 'hit reaction injured', 'sırt': 'back', 'geri': 'backward', 'yan': 'strafe side', 'gizlice': 'sneak sneaking',
  'zafer': 'victory', 'kaybet': 'defeated defeat', 'yalvar': 'begging', 'dua': 'praying', 'selamla': 'bow greeting', 'eğilerek': 'bow',
  'kapı': 'opening door', 'aç': 'open opening', 'kapat': 'close closing', 'sür': 'driving', 'araba': 'driving',
  'kes': 'cutting', 'tıraş': 'cutting hair', 'süpür': 'sweeping', 'temizle': 'cleaning', 'kaz': 'digging', 'çekiç': 'hammering',
  'sallı': 'wave waving', 'ağlı': 'cry crying sad', 'zıplı': 'jump', 'bekli': 'idle waiting', 'dinle': 'listening', 'söyle': 'talking',
  'tekme at': 'kick', 'top': 'ball soccer', 'şut': 'soccer kick', 'basketbol': 'basketball', 'gitar': 'guitar', 'davul': 'drum',
};
const STOP = new Set(['the', 'a', 'and', 'ile', 've', 'bir', 'bu', 'şu', 'o', 'de', 'da', 'gibi', 'çok', 'sonra', 'önce', 'iken', 'ken']);

const lower = (s) => s.toLocaleLowerCase('tr');
let words = lower(query);
const qw = words.split(/[^a-zçğıöşü]+/);
// a stem must start a word ("al" hits "alıyor", not "salla"); multi-word keys match as a phrase
for (const [tr, en] of Object.entries(TR)) if (tr.trim().includes(' ') ? words.includes(tr.trim()) : qw.some((w) => w.startsWith(tr.trim()))) words += ' ' + en;
const terms = [...new Set(words.split(/[^a-zçğıöşü]+/).filter((w) => w.length > 1 && !STOP.has(w)))];

const listFile = path.join(DIR, '_list.json');
if (!fs.existsSync(listFile)) { console.log(`no ${listFile} yet: run node download_animations.cjs first`); process.exit(1); }
const list = JSON.parse(fs.readFileSync(listFile, 'utf8'));
const files = new Set(fs.readdirSync(DIR));
const safe = (s) => s.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim();

// walking->walk, clapping->clapp->clap, sits->sit (same stemming on query and clip words)
const stem = (w) => { const b = w.replace(/(ing|ed|es|s)$/, ''); w = b.length >= 3 ? b : w; return w.length > 3 && w[w.length - 1] === w[w.length - 2] ? w.slice(0, -1) : w; };
const scored = list.map((m) => {
  const name = m.name.toLowerCase(), desc = (m.description || '').toLowerCase();   // English names: plain lowercase (tr turns I into dotless ı)
  const nw = new Set(name.split(/[^a-z]+/).map(stem)), dw = new Set(desc.split(/[^a-z]+/).map(stem));
  let s = 0;
  for (const t of terms) { const st = stem(t); if (nw.has(st)) s += 3; if (dw.has(st)) s += 1; }   // whole words only: "sit" no longer hits "situps"
  return { m, s };
}).filter((x) => x.s > 0).sort((a, b) => b.s - a.s || a.m.name.length - b.m.name.length).slice(0, N);

console.log(`query: ${query}\nterms: ${terms.join(' ')}\n`);
if (!scored.length) console.log('no match: try English words (e.g. "sitting laughing")');
for (const { m, s } of scored) {
  const f = safe(`${m.name} - ${m.description || ''}`).slice(0, 150) + ` [${m.id.slice(0, 8)}].fbx`;
  console.log(`${String(s).padStart(3)}  ${m.name}  —  ${m.description || ''}\n     ${files.has(f) ? f : '(not downloaded) ' + f}`);
}
