import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const SITE_ORIGIN = 'https://mkdv13.github.io';
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const errors = [];
const checks = [];

function fail(scope, message) {
  errors.push(`[${scope}] ${message}`);
}

function pass(label, detail) {
  checks.push(`OK  ${label}${detail ? ` — ${detail}` : ''}`);
}

function exists(filePath) {
  return fs.existsSync(filePath);
}

function readUtf8(filePath) {
  return fs.readFileSync(filePath, 'utf8');
}

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function stripScriptsAndStyles(html) {
  return html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
}

function decodeHtmlAttr(val) {
  return val
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function parseAttrs(tagAttrs) {
  const attrs = {};
  const re = /([a-zA-Z_:][a-zA-Z0-9_.:-]*)\s*(?:=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m;
  while ((m = re.exec(tagAttrs)) !== null) {
    const key = m[1].toLowerCase();
    const rawVal = m[2] ?? m[3] ?? m[4] ?? '';
    attrs[key] = decodeHtmlAttr(rawVal);
  }
  return attrs;
}

function getTags(htmlNoScripts, tagName) {
  const re = new RegExp(`<${tagName}\\b([^>]*)>`, 'gi');
  const out = [];
  let m;
  while ((m = re.exec(htmlNoScripts)) !== null) {
    out.push(parseAttrs(m[1]));
  }
  return out;
}

function getImageDimensions(filePath) {
  const buf = fs.readFileSync(filePath);
  const ext = path.extname(filePath).toLowerCase();

  // PNG
  if (ext === '.png' || (buf.length >= 24 && buf.readUInt32BE(0) === 0x89504e47)) {
    if (buf.length < 24) throw new Error(`PNG truncado: ${filePath}`);
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }

  // JPEG
  if (ext === '.jpg' || ext === '.jpeg' || (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8)) {
    let offset = 2;
    while (offset + 4 <= buf.length) {
      if (buf[offset] !== 0xff) {
        offset += 1;
        continue;
      }
      while (offset < buf.length && buf[offset] === 0xff) offset += 1;
      if (offset >= buf.length) break;
      const marker = buf[offset];
      offset += 1;
      if (marker === 0xd8 || marker === 0xd9) continue;
      if (marker >= 0xd0 && marker <= 0xd7) continue;
      if (marker === 0x01) continue;
      if (offset + 2 > buf.length) break;
      const segLen = buf.readUInt16BE(offset);
      const isSof =
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf);
      if (isSof && offset + 7 <= buf.length) {
        return {
          height: buf.readUInt16BE(offset + 3),
          width: buf.readUInt16BE(offset + 5),
        };
      }
      if (segLen < 2) break;
      offset += segLen;
    }
    throw new Error(`Cabeçalho SOF não encontrado no JPEG: ${filePath}`);
  }

  // WebP (VP8 / VP8L / VP8X)
  if (ext === '.webp' || (buf.length >= 16 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP')) {
    const chunk = buf.toString('ascii', 12, 16);
    if (chunk === 'VP8X' && buf.length >= 30) {
      const width = 1 + buf.readUIntLE(24, 3);
      const height = 1 + buf.readUIntLE(27, 3);
      return { width, height };
    }
    if (chunk === 'VP8L' && buf.length >= 25) {
      const bits = buf.readUInt32LE(21);
      const width = (bits & 0x3fff) + 1;
      const height = ((bits >> 14) & 0x3fff) + 1;
      return { width, height };
    }
    if (chunk === 'VP8 ' && buf.length >= 30) {
      const width = buf.readUInt16LE(26) & 0x3fff;
      const height = buf.readUInt16LE(28) & 0x3fff;
      return { width, height };
    }
    throw new Error(`Chunk WebP não reconhecido (${chunk}): ${filePath}`);
  }

  // AVIF (ISOBMFF: meta -> iprp -> ipco -> ispe)
  if (ext === '.avif' || (buf.length >= 12 && buf.toString('ascii', 4, 8) === 'ftyp' && /avif|avis/i.test(buf.toString('ascii', 8, Math.min(buf.length, 32))))) {
    const findIspe = (start, end) => {
      let offset = start;
      while (offset + 8 <= end) {
        let size = buf.readUInt32BE(offset);
        const type = buf.toString('ascii', offset + 4, offset + 8);
        let headerSize = 8;
        if (size === 1) {
          if (offset + 16 > end) break;
          size = Number(buf.readBigUInt64BE(offset + 8));
          headerSize = 16;
        } else if (size === 0) {
          size = end - offset;
        }
        if (size < headerSize || offset + size > end) break;
        const boxEnd = offset + size;
        if (type === 'ispe' && offset + headerSize + 12 <= boxEnd) {
          return {
            width: buf.readUInt32BE(offset + headerSize + 4),
            height: buf.readUInt32BE(offset + headerSize + 8),
          };
        }
        if (type === 'meta') {
          const found = findIspe(offset + headerSize + 4, boxEnd);
          if (found) return found;
        } else if (type === 'iprp' || type === 'ipco') {
          const found = findIspe(offset + headerSize, boxEnd);
          if (found) return found;
        }
        offset = boxEnd;
      }
      return null;
    };
    const dims = findIspe(0, buf.length);
    if (dims) return dims;
    throw new Error(`Caixa ISOBMFF ispe não encontrada no AVIF: ${filePath}`);
  }

  throw new Error(`Formato de imagem não suportado: ${filePath}`);
}

function parseSrcset(srcsetValue) {
  return srcsetValue
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => {
      const parts = entry.split(/\s+/);
      return {
        url: parts[0],
        descriptor: parts[1] ?? '',
      };
    });
}

function resolveDistPath(urlPathname) {
  const decoded = decodeURIComponent(urlPathname);
  const rel = decoded.replace(/^\/+/, '');
  let target = path.join(DIST, rel);
  if (decoded.endsWith('/')) {
    target = path.join(target, 'index.html');
  } else if (exists(target) && fs.statSync(target).isDirectory()) {
    target = path.join(target, 'index.html');
  }
  return target;
}

if (!exists(DIST)) {
  console.error('ERRO: pasta dist/ não encontrada. Execute "npm run build" antes de "npm run verify".');
  process.exit(1);
}

// ---------------------------------------------------------------------------
// 1. Expected routes & required files
// ---------------------------------------------------------------------------
const contentDir = path.join(ROOT, 'src', 'content', 'projetos');
const projectSlugs = fs
  .readdirSync(contentDir)
  .filter((f) => f.endsWith('.md'))
  .map((f) => f.replace(/\.md$/, ''))
  .sort();

if (projectSlugs.length < 6) {
  fail('routes', `Esperados ao menos 6 projetos em src/content/projetos/, encontrados ${projectSlugs.length}.`);
}

const requiredFiles = [
  'index.html',
  '404.html',
  'robots.txt',
  'sitemap.xml',
  'favicon.svg',
  'favicon.ico',
  'og-home.png',
  'vendor/katex/katex.min.css',
  'demos/inducao-faraday/index.html',
  'demos/simulador-gnomon/index.html',
  'demos/simulador-gnomon/kit_gnomon_fablab.zip',
  ...projectSlugs.map((slug) => `og/${slug}.png`),
  ...projectSlugs.map((slug) => `projetos/${slug}/index.html`),
];

let missingFiles = 0;
for (const rel of requiredFiles) {
  if (!exists(path.join(DIST, rel))) {
    fail('routes', `Arquivo obrigatório ausente: dist/${rel}`);
    missingFiles += 1;
  }
}

const robotsPath = path.join(DIST, 'robots.txt');
if (exists(robotsPath)) {
  const robotsTxt = readUtf8(robotsPath);
  if (!/^\s*Disallow:\s*\/demos\/\s*$/m.test(robotsTxt)) {
    fail('robots', 'dist/robots.txt não contém "Disallow: /demos/".');
  }
  if (!/^\s*Sitemap:\s*https:\/\/mkdv13\.github\.io\/sitemap\.xml\s*$/m.test(robotsTxt)) {
    fail('robots', 'dist/robots.txt não contém a diretiva Sitemap esperada.');
  }
}

if (missingFiles === 0) {
  pass('Rotas e arquivos obrigatórios', `${requiredFiles.length} itens presentes (${projectSlugs.length} projetos)`);
}

// Gather site HTML files
const siteHtmlRels = ['index.html', '404.html', ...projectSlugs.map((slug) => `projetos/${slug}/index.html`)].filter(
  (rel) => exists(path.join(DIST, rel)),
);

const pageData = new Map();
for (const rel of siteHtmlRels) {
  const raw = readUtf8(path.join(DIST, rel));
  const stripped = stripScriptsAndStyles(raw);
  const ids = new Set();
  const idRe = /\bid\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s"'=<>`]+))/gi;
  let m;
  while ((m = idRe.exec(stripped)) !== null) {
    ids.add(decodeHtmlAttr(m[1] ?? m[2] ?? m[3]));
  }
  pageData.set(path.normalize(path.join(DIST, rel)), { rel, raw, stripped, ids });
}

// ---------------------------------------------------------------------------
// 2. Zero broken internal links / anchors / assets
// ---------------------------------------------------------------------------
let brokenLinksCount = 0;
const checkedRefs = { total: 0 };

function checkInternalRef(sourceRel, sourceFullPath, attrName, value) {
  const trimmed = value.trim();
  if (!trimmed) return;
  if (/^(?:https?:|mailto:|tel:|data:|javascript:|blob:|\/\/)/i.test(trimmed)) return;

  checkedRefs.total += 1;

  if (trimmed.startsWith('#')) {
    const frag = decodeURIComponent(trimmed.slice(1));
    if (!frag) return;
    const srcInfo = pageData.get(path.normalize(sourceFullPath));
    if (srcInfo && !srcInfo.ids.has(frag)) {
      fail('links', `${sourceRel}: âncora local quebrada "${trimmed}" (${attrName}).`);
      brokenLinksCount += 1;
    }
    return;
  }

  if (trimmed.startsWith('/')) {
    const [pathAndQuery, hash = ''] = trimmed.split('#');
    const urlPath = pathAndQuery.split('?')[0];
    const targetPath = resolveDistPath(urlPath);
    if (!exists(targetPath)) {
      fail('links', `${sourceRel}: destino ausente "${trimmed}" (${attrName} -> ${path.relative(ROOT, targetPath)}).`);
      brokenLinksCount += 1;
      return;
    }
    if (hash) {
      const frag = decodeURIComponent(hash);
      const targetInfo = pageData.get(path.normalize(targetPath));
      if (targetInfo && !targetInfo.ids.has(frag)) {
        fail('links', `${sourceRel}: âncora quebrada "${trimmed}" (id="${frag}" ausente em ${targetInfo.rel}).`);
        brokenLinksCount += 1;
      }
    }
  }
}

for (const [fullPath, { rel, stripped }] of pageData.entries()) {
  const attrRe = /\b(href|src|data-full-src|data-demo-src)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
  let m;
  while ((m = attrRe.exec(stripped)) !== null) {
    checkInternalRef(rel, fullPath, m[1].toLowerCase(), decodeHtmlAttr(m[2] ?? m[3]));
  }
  const srcsetRe = /\bsrcset\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
  while ((m = srcsetRe.exec(stripped)) !== null) {
    const srcsetVal = decodeHtmlAttr(m[1] ?? m[2]);
    for (const candidate of parseSrcset(srcsetVal)) {
      checkInternalRef(rel, fullPath, 'srcset', candidate.url);
    }
  }
}

// Verify KaTeX font references in dist/vendor/katex/katex.min.css
let katexFontRefs = 0;
const distKatexCssPath = path.join(DIST, 'vendor', 'katex', 'katex.min.css');
if (exists(distKatexCssPath)) {
  const katexCss = readUtf8(distKatexCssPath);
  const fontUrlRe = /url\((fonts\/[^)"']+)\)/g;
  let m;
  while ((m = fontUrlRe.exec(katexCss)) !== null) {
    katexFontRefs += 1;
    const fp = path.join(DIST, 'vendor', 'katex', m[1]);
    if (!exists(fp)) {
      fail('links', `Fonte referenciada no KaTeX CSS ausente: dist/vendor/katex/${m[1]}`);
      brokenLinksCount += 1;
    }
  }
}

if (brokenLinksCount === 0) {
  pass('Links internos, âncoras e assets', `${checkedRefs.total} referências + ${katexFontRefs} fontes KaTeX válidas`);
}

// ---------------------------------------------------------------------------
// 3. 0 upscaled images & 0 orphan files in dist/_astro/
// ---------------------------------------------------------------------------
let imageErrors = 0;
let checkedImgTags = 0;

for (const { rel, stripped } of pageData.values()) {
  const imgs = getTags(stripped, 'img');
  for (const attrs of imgs) {
    checkedImgTags += 1;
    const src = attrs.src ?? '';
    const alt = attrs.alt ?? '';
    const w = attrs.width ?? '';
    const h = attrs.height ?? '';
    if (!alt.trim()) {
      fail('images', `${rel}: <img> sem alt descritivo (${src}).`);
      imageErrors += 1;
    }
    if (!/^\d+$/.test(w) || !/^\d+$/.test(h)) {
      fail('images', `${rel}: <img> sem width/height numéricos explícitos (${src}).`);
      imageErrors += 1;
      continue;
    }
    if (src.startsWith('/')) {
      const fp = resolveDistPath(src.split('?')[0]);
      if (exists(fp)) {
        const nat = getImageDimensions(fp);
        const attrW = Number(w);
        const attrH = Number(h);
        if (attrW > nat.width || attrH > nat.height) {
          fail('images', `${rel}: imagem ampliada no HTML (${src}: attr ${attrW}×${attrH} > nativo ${nat.width}×${nat.height}).`);
          imageErrors += 1;
        }
      }
    }
  }
}

const sourceAssetsDir = path.join(ROOT, 'src', 'assets', 'projetos');
const sourceDimsByBase = new Map();
for (const fname of fs.readdirSync(sourceAssetsDir)) {
  const full = path.join(sourceAssetsDir, fname);
  if (!fs.statSync(full).isFile()) continue;
  const base = path.parse(fname).name;
  sourceDimsByBase.set(base, { file: fname, ...getImageDimensions(full) });
}

let checkedSrcsetEntries = 0;
for (const { rel, stripped } of pageData.values()) {
  const srcsetTags = [...getTags(stripped, 'source'), ...getTags(stripped, 'img')];
  for (const attrs of srcsetTags) {
    if (!attrs.srcset) continue;
    for (const candidate of parseSrcset(attrs.srcset)) {
      if (!candidate.url.startsWith('/')) continue;
      checkedSrcsetEntries += 1;
      const fp = resolveDistPath(candidate.url.split('?')[0]);
      if (!exists(fp)) continue;
      const nat = getImageDimensions(fp);
      const base = path.basename(fp).split('.')[0];
      const srcInfo = sourceDimsByBase.get(base);
      if (srcInfo && (nat.width > srcInfo.width || nat.height > srcInfo.height)) {
        fail(
          'images',
          `${rel}: candidato srcset ampliado (${candidate.url}: ${nat.width}×${nat.height} > original ${srcInfo.file} ${srcInfo.width}×${srcInfo.height}).`,
        );
        imageErrors += 1;
      }
      const wMatch = /^(\d+)w$/.exec(candidate.descriptor);
      if (wMatch) {
        const descW = Number(wMatch[1]);
        if (descW > nat.width) {
          fail(
            'images',
            `${rel}: descritor srcset acima da largura real (${candidate.url}: ${descW}w > ${nat.width}px).`,
          );
          imageErrors += 1;
        }
        if (srcInfo && descW > srcInfo.width) {
          fail(
            'images',
            `${rel}: descritor srcset acima do original (${candidate.url}: ${descW}w > ${srcInfo.file} ${srcInfo.width}px).`,
          );
          imageErrors += 1;
        }
      }
    }
  }
}

const astroDir = path.join(DIST, '_astro');
const astroFiles = exists(astroDir) ? fs.readdirSync(astroDir).filter((f) => fs.statSync(path.join(astroDir, f)).isFile()) : [];
let checkedAstroImgs = 0;

for (const fname of astroFiles) {
  const ext = path.extname(fname).toLowerCase();
  if (!['.png', '.jpg', '.jpeg', '.webp', '.avif'].includes(ext)) continue;
  checkedAstroImgs += 1;
  const base = fname.split('.')[0];
  const srcInfo = sourceDimsByBase.get(base);
  if (!srcInfo) {
    fail('images', `Imagem em dist/_astro/${fname} não mapeada para src/assets/projetos/${base}.*`);
    imageErrors += 1;
    continue;
  }
  const built = getImageDimensions(path.join(astroDir, fname));
  if (built.width > srcInfo.width || built.height > srcInfo.height) {
    fail(
      'images',
      `Imagem ampliada em dist/_astro/${fname}: ${built.width}×${built.height} > original ${srcInfo.file} (${srcInfo.width}×${srcInfo.height}).`,
    );
    imageErrors += 1;
  }
}

// Orphan check in dist/_astro/
const referenceCorpus = [
  ...Array.from(pageData.values()).map((p) => p.raw),
  ...astroFiles
    .filter((f) => f.endsWith('.css') || f.endsWith('.js'))
    .map((f) => readUtf8(path.join(astroDir, f))),
].join('\n');

const orphanFiles = [];
for (const fname of astroFiles) {
  if (!referenceCorpus.includes(`/_astro/${fname}`) && !referenceCorpus.includes(fname)) {
    orphanFiles.push(fname);
    fail('orphans', `Arquivo órfão em dist/_astro/${fname}`);
    imageErrors += 1;
  }
}

if (imageErrors === 0) {
  pass(
    'Imagens e ativos em dist/_astro/',
    `${checkedImgTags} tags <img>, ${checkedSrcsetEntries} candidatos srcset, ${checkedAstroImgs} imagens processadas sem upscale, ${astroFiles.length} arquivos sem órfãos`,
  );
}

// ---------------------------------------------------------------------------
// 4. OG / canonical / noindex / JSON-LD metadata
// ---------------------------------------------------------------------------
let metaErrors = 0;
let ogCardErrors = 0;
const EXPECTED_OG_WIDTH = 1200;
const EXPECTED_OG_HEIGHT = 630;
const referencedOgPaths = new Set();

function isValidPngSignature(filePath) {
  const buf = fs.readFileSync(filePath);
  return buf.length >= 24 && buf.readUInt32BE(0) === 0x89504e47;
}

const ogDir = path.join(DIST, 'og');
if (!exists(ogDir) || !fs.statSync(ogDir).isDirectory()) {
  fail('og-cards', 'Pasta dist/og/ ausente após o build.');
  ogCardErrors += 1;
} else {
  for (const slug of projectSlugs) {
    const ogRel = `og/${slug}.png`;
    const ogFile = path.join(DIST, ogRel);
    if (!exists(ogFile)) {
      fail('og-cards', `Card Open Graph ausente: dist/${ogRel}`);
      ogCardErrors += 1;
      continue;
    }
    if (!isValidPngSignature(ogFile)) {
      fail('og-cards', `Card Open Graph inválido (assinatura PNG incorreta): dist/${ogRel}`);
      ogCardErrors += 1;
      continue;
    }
    const dims = getImageDimensions(ogFile);
    if (dims.width !== EXPECTED_OG_WIDTH || dims.height !== EXPECTED_OG_HEIGHT) {
      fail(
        'og-cards',
        `Card Open Graph fora de dimensão em dist/${ogRel}: esperado ${EXPECTED_OG_WIDTH}×${EXPECTED_OG_HEIGHT}, obtido ${dims.width}×${dims.height}.`,
      );
      ogCardErrors += 1;
    }
  }
}

function extractMetaMap(htmlNoScripts) {
  const byName = new Map();
  const byProp = new Map();
  for (const attrs of getTags(htmlNoScripts, 'meta')) {
    if (attrs.name && 'content' in attrs) byName.set(attrs.name.toLowerCase(), attrs.content);
    if (attrs.property && 'content' in attrs) byProp.set(attrs.property.toLowerCase(), attrs.content);
  }
  return { byName, byProp };
}

function extractLinkMap(htmlNoScripts) {
  const links = [];
  for (const attrs of getTags(htmlNoScripts, 'link')) {
    if (attrs.rel) links.push(attrs);
  }
  return links;
}

function extractJsonLd(rawHtml) {
  const out = [];
  const re = /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(rawHtml)) !== null) {
    out.push(JSON.parse(m[1].trim()));
  }
  return out;
}

// 404.html checks
if (pageData.has(path.normalize(path.join(DIST, '404.html')))) {
  const { raw, stripped } = pageData.get(path.normalize(path.join(DIST, '404.html')));
  const { byName, byProp } = extractMetaMap(stripped);
  const links = extractLinkMap(stripped);
  if (!/noindex/i.test(byName.get('robots') ?? '')) {
    fail('meta', '404.html deve conter <meta name="robots" content="noindex" />.');
    metaErrors += 1;
  }
  if (links.some((l) => l.rel.toLowerCase() === 'canonical')) {
    fail('meta', '404.html não deve conter link canonical.');
    metaErrors += 1;
  }
  for (const k of byProp.keys()) {
    if (k.startsWith('og:')) {
      fail('meta', `404.html não deve emitir ${k}.`);
      metaErrors += 1;
    }
  }
  for (const k of byName.keys()) {
    if (k.startsWith('twitter:')) {
      fail('meta', `404.html não deve emitir ${k}.`);
      metaErrors += 1;
    }
  }
  if (/application\/ld\+json/i.test(raw)) {
    fail('meta', '404.html não deve emitir JSON-LD.');
    metaErrors += 1;
  }
}

// Embedded demo noindex checks
for (const demoRel of ['demos/inducao-faraday/index.html', 'demos/simulador-gnomon/index.html']) {
  const demoPath = path.join(DIST, demoRel);
  if (!exists(demoPath)) continue;
  const demoStripped = stripScriptsAndStyles(readUtf8(demoPath));
  const { byName } = extractMetaMap(demoStripped);
  if (!/noindex/i.test(byName.get('robots') ?? '')) {
    fail('meta', `dist/${demoRel} deve conter <meta name="robots" content="noindex" />.`);
    metaErrors += 1;
  }
}

// Indexable pages checks
const requiredOg = [
  'og:title',
  'og:description',
  'og:type',
  'og:url',
  'og:image',
  'og:image:width',
  'og:image:height',
  'og:image:alt',
];
const requiredTwitter = ['twitter:card', 'twitter:title', 'twitter:description', 'twitter:image', 'twitter:image:alt'];

for (const { rel, raw, stripped } of pageData.values()) {
  if (rel === '404.html') continue;
  const { byName, byProp } = extractMetaMap(stripped);
  const links = extractLinkMap(stripped);

  if (/noindex/i.test(byName.get('robots') ?? '')) {
    fail('meta', `${rel} não deve conter noindex.`);
    metaErrors += 1;
  }
  if (!links.some((l) => l.rel.toLowerCase() === 'canonical' && l.href?.startsWith(SITE_ORIGIN))) {
    fail('meta', `${rel}: link canonical ausente ou inválido.`);
    metaErrors += 1;
  }
  if (!links.some((l) => l.rel.toLowerCase() === 'sitemap' && l.href === '/sitemap.xml')) {
    fail('meta', `${rel}: <link rel="sitemap" href="/sitemap.xml" /> ausente.`);
    metaErrors += 1;
  }
  if (!byName.get('author')?.trim()) {
    fail('meta', `${rel}: meta author ausente.`);
    metaErrors += 1;
  }
  if (!byName.get('theme-color')?.trim()) {
    fail('meta', `${rel}: meta theme-color ausente.`);
    metaErrors += 1;
  }
  for (const key of requiredOg) {
    if (!byProp.get(key)?.trim()) {
      fail('meta', `${rel}: meta ${key} ausente.`);
      metaErrors += 1;
    }
  }
  for (const key of requiredTwitter) {
    if (!byName.get(key)?.trim()) {
      fail('meta', `${rel}: meta ${key} ausente.`);
      metaErrors += 1;
    }
  }

  // Verify og:image URL, twitter:image parity, existence & exact 1200x630 dimensions
  const ogImageUrl = byProp.get('og:image') ?? '';
  const twitterImageUrl = byName.get('twitter:image') ?? '';
  if (twitterImageUrl && ogImageUrl && twitterImageUrl !== ogImageUrl) {
    fail('meta', `${rel}: twitter:image (${twitterImageUrl}) diverge de og:image (${ogImageUrl}).`);
    metaErrors += 1;
  }
  if (!ogImageUrl.startsWith(`${SITE_ORIGIN}/`)) {
    fail('meta', `${rel}: og:image deve apontar para origem própria ${SITE_ORIGIN}/ (recebido: ${ogImageUrl}).`);
    metaErrors += 1;
  } else {
    const ogPathname = new URL(ogImageUrl).pathname;
    referencedOgPaths.add(ogPathname);
    const ogFile = resolveDistPath(ogPathname);
    if (!exists(ogFile)) {
      fail('meta', `${rel}: arquivo og:image ausente em dist (${ogPathname}).`);
      metaErrors += 1;
    } else {
      const actual = getImageDimensions(ogFile);
      const declaredW = Number(byProp.get('og:image:width'));
      const declaredH = Number(byProp.get('og:image:height'));
      if (actual.width !== declaredW || actual.height !== declaredH) {
        fail(
          'meta',
          `${rel}: dimensões OG divergentes (declarado ${declaredW}×${declaredH}, real ${actual.width}×${actual.height} em ${ogPathname}).`,
        );
        metaErrors += 1;
      }
      if (actual.width !== EXPECTED_OG_WIDTH || actual.height !== EXPECTED_OG_HEIGHT) {
        fail(
          'meta',
          `${rel}: og:image fora da proporção padrão ${EXPECTED_OG_WIDTH}×${EXPECTED_OG_HEIGHT} (real ${actual.width}×${actual.height} em ${ogPathname}).`,
        );
        metaErrors += 1;
      }
    }
  }

  const projectSlugMatch = /^projetos\/([^/]+)\/index\.html$/.exec(rel);
  const expectedProjectOgUrl = projectSlugMatch ? `${SITE_ORIGIN}/og/${projectSlugMatch[1]}.png` : null;
  if (expectedProjectOgUrl && ogImageUrl !== expectedProjectOgUrl) {
    fail(
      'og-cards',
      `${rel}: og:image deve apontar para ${expectedProjectOgUrl} (encontrado: ${ogImageUrl}).`,
    );
    ogCardErrors += 1;
  }

  // Verify JSON-LD
  let ldItems = [];
  try {
    ldItems = extractJsonLd(raw);
  } catch (err) {
    fail('jsonld', `${rel}: JSON-LD inválido (${err.message}).`);
    metaErrors += 1;
  }
  const types = ldItems.map((i) => i?.['@type']);
  if (rel === 'index.html') {
    if (!types.includes('Person') || !types.includes('WebSite')) {
      fail('jsonld', `index.html deve conter JSON-LD Person e WebSite (encontrado: ${types.join(', ')}).`);
      metaErrors += 1;
    }
  } else {
    const sw = ldItems.find((i) => i?.['@type'] === 'SoftwareSourceCode');
    if (!sw) {
      fail('jsonld', `${rel}: JSON-LD SoftwareSourceCode ausente.`);
      metaErrors += 1;
    } else {
      if (!sw.author) {
        fail('jsonld', `${rel}: SoftwareSourceCode sem author.`);
        metaErrors += 1;
      }
      if (!sw.programmingLanguage || (Array.isArray(sw.programmingLanguage) && sw.programmingLanguage.length === 0)) {
        fail('jsonld', `${rel}: SoftwareSourceCode sem programmingLanguage.`);
        metaErrors += 1;
      }
      if (expectedProjectOgUrl && sw.image !== expectedProjectOgUrl) {
        fail(
          'jsonld',
          `${rel}: SoftwareSourceCode.image deve apontar para ${expectedProjectOgUrl} (encontrado: ${sw.image}).`,
        );
        metaErrors += 1;
      }
    }
    if (!types.includes('BreadcrumbList')) {
      fail('jsonld', `${rel}: JSON-LD BreadcrumbList ausente.`);
      metaErrors += 1;
    }
  }
}

if (exists(ogDir) && fs.statSync(ogDir).isDirectory()) {
  const expectedOgFiles = new Set(projectSlugs.map((slug) => `${slug}.png`));
  for (const fname of fs.readdirSync(ogDir).sort()) {
    const ogPath = path.join(ogDir, fname);
    if (!fs.statSync(ogPath).isFile()) {
      fail('og-cards', `Entrada inesperada em dist/og/: ${fname}`);
      ogCardErrors += 1;
      continue;
    }
    if (!expectedOgFiles.has(fname)) {
      fail('og-cards', `Arquivo órfão/inesperado em dist/og/${fname}`);
      ogCardErrors += 1;
      continue;
    }
    if (!referencedOgPaths.has(`/og/${fname}`)) {
      fail('og-cards', `Card Open Graph não referenciado por nenhuma página: dist/og/${fname}`);
      ogCardErrors += 1;
    }
  }
}

if (ogCardErrors === 0) {
  pass('Cards Open Graph (dist/og/)', `${projectSlugs.length} PNGs válidos em ${EXPECTED_OG_WIDTH}×${EXPECTED_OG_HEIGHT}, zero órfãos`);
}

if (metaErrors === 0) {
  pass('Metadados OG/canonical/noindex/JSON-LD', `${siteHtmlRels.length} páginas do site + 2 demos validadas`);
}

// ---------------------------------------------------------------------------
// 5. sitemap.xml with <lastmod>
// ---------------------------------------------------------------------------
let sitemapErrors = 0;
const sitemapPath = path.join(DIST, 'sitemap.xml');
const expectedUrls = [`${SITE_ORIGIN}/`, ...projectSlugs.map((slug) => `${SITE_ORIGIN}/projetos/${slug}/`)];

if (exists(sitemapPath)) {
  const sxml = readUtf8(sitemapPath);
  if (/\/404(?:\.html|\/)/.test(sxml)) {
    fail('sitemap', 'sitemap.xml não deve listar 404.');
    sitemapErrors += 1;
  }
  if (/\/demos\//.test(sxml)) {
    fail('sitemap', 'sitemap.xml não deve listar /demos/.');
    sitemapErrors += 1;
  }
  const urlEntries = new Map();
  const blockRe = /<url>\s*([\s\S]*?)\s*<\/url>/g;
  let m;
  while ((m = blockRe.exec(sxml)) !== null) {
    const locMatch = m[1].match(/<loc>([^<]+)<\/loc>/);
    const modMatch = m[1].match(/<lastmod>([^<]+)<\/lastmod>/);
    if (locMatch) {
      urlEntries.set(locMatch[1].trim(), modMatch ? modMatch[1].trim() : null);
    }
  }
  for (const url of expectedUrls) {
    if (!urlEntries.has(url)) {
      fail('sitemap', `URL esperada ausente no sitemap.xml: ${url}`);
      sitemapErrors += 1;
      continue;
    }
    const lastmod = urlEntries.get(url);
    if (!lastmod || !ISO_DATE_RE.test(lastmod)) {
      fail('sitemap', `URL sem <lastmod> YYYY-MM-DD válido no sitemap.xml: ${url} (${lastmod})`);
      sitemapErrors += 1;
    }
  }
}

if (sitemapErrors === 0) {
  pass('sitemap.xml com <lastmod>', `${expectedUrls.length} URLs válidas sem 404 nem /demos/`);
}

// ---------------------------------------------------------------------------
// 6. KaTeX version parity
// ---------------------------------------------------------------------------
let katexErrors = 0;
const nmKatexPkgPath = path.join(ROOT, 'node_modules', 'katex', 'package.json');
const nmKatexCssPath = path.join(ROOT, 'node_modules', 'katex', 'dist', 'katex.min.css');
const pubKatexCssPath = path.join(ROOT, 'public', 'vendor', 'katex', 'katex.min.css');
const nmFontsDir = path.join(ROOT, 'node_modules', 'katex', 'dist', 'fonts');
const pubFontsDir = path.join(ROOT, 'public', 'vendor', 'katex', 'fonts');

const katexVersion = JSON.parse(readUtf8(nmKatexPkgPath)).version;
const normalizeKatexBody = (css) => css.replace(/\r\n/g, '\n').replace(/@font-face\{[^}]*\}/g, '').trim();

const nmBody = normalizeKatexBody(readUtf8(nmKatexCssPath));
const pubBody = normalizeKatexBody(readUtf8(pubKatexCssPath));
const distBody = normalizeKatexBody(readUtf8(distKatexCssPath));

if (pubBody !== nmBody) {
  fail('katex', `public/vendor/katex/katex.min.css diverge de node_modules/katex (${katexVersion}).`);
  katexErrors += 1;
}
if (distBody !== nmBody) {
  fail('katex', `dist/vendor/katex/katex.min.css diverge de node_modules/katex (${katexVersion}).`);
  katexErrors += 1;
}

const nmFonts = fs.readdirSync(nmFontsDir).filter((f) => f.endsWith('.woff2')).sort();
const pubFonts = fs.readdirSync(pubFontsDir).filter((f) => f.endsWith('.woff2')).sort();

if (JSON.stringify(nmFonts) !== JSON.stringify(pubFonts)) {
  fail('katex', `Lista de fontes .woff2 diverge entre node_modules (${nmFonts.length}) e public/vendor/katex/fonts (${pubFonts.length}).`);
  katexErrors += 1;
} else {
  for (const fontFile of nmFonts) {
    if (sha256File(path.join(nmFontsDir, fontFile)) !== sha256File(path.join(pubFontsDir, fontFile))) {
      fail('katex', `Hash SHA-256 divergente na fonte ${fontFile}.`);
      katexErrors += 1;
    }
  }
}

if (katexErrors === 0) {
  pass('Paridade KaTeX', `v${katexVersion} (CSS e ${nmFonts.length} fontes .woff2 idênticas)`);
}

// ---------------------------------------------------------------------------
// 7. CSS scope isolation & selective KaTeX font preloads
// ---------------------------------------------------------------------------
let bundleErrors = 0;

for (const rel of ['index.html', '404.html']) {
  const info = pageData.get(path.normalize(path.join(DIST, rel)));
  if (!info) continue;
  const cssLinks = getTags(info.stripped, 'link').filter(
    (l) => l.rel?.toLowerCase() === 'stylesheet' && l.href?.startsWith('/_astro/'),
  );
  for (const link of cssLinks) {
    const cssPath = resolveDistPath(link.href.split('?')[0]);
    if (!exists(cssPath)) continue;
    const cssText = readUtf8(cssPath);
    for (const forbidden of [
      '.lightbox-dialog',
      '.prose-wrap',
      '.demo-panel',
      '.gallery-grid',
      '.before-after',
      '.reading-progress',
      '.back-to-top',
      '.checksum-box',
    ]) {
      // Allow selector inside @media print? print.css intentionally hides/resets .lightbox-dialog and .prose-wrap
      // Strip @media print blocks before checking project-only runtime CSS
      const cssNoPrint = cssText.replace(/@media\s+print\s*\{(?:[^{}]*|\{[^{}]*\})*\}/g, '');
      if (cssNoPrint.includes(forbidden)) {
        fail('css-scope', `${rel}: folha ${link.href} contém seletor exclusivo de projeto "${forbidden}" fora de @media print.`);
        bundleErrors += 1;
      }
    }
  }
}

const katexPreloadHrefs = [
  '/vendor/katex/fonts/KaTeX_Main-Regular.woff2',
  '/vendor/katex/fonts/KaTeX_Math-Italic.woff2',
];

let mathPagesChecked = 0;
let nonMathPagesChecked = 0;

for (const { rel, stripped } of pageData.values()) {
  const links = getTags(stripped, 'link');
  const hasKatexCss = links.some(
    (l) => l.rel?.toLowerCase() === 'stylesheet' && l.href === '/vendor/katex/katex.min.css',
  );
  const preloadedFonts = links
    .filter((l) => l.rel?.toLowerCase() === 'preload' && l.as?.toLowerCase() === 'font')
    .map((l) => l.href);

  if (hasKatexCss) {
    mathPagesChecked += 1;
    for (const expectedFont of katexPreloadHrefs) {
      if (!preloadedFonts.includes(expectedFont)) {
        fail('katex-preload', `${rel}: preload ausente para ${expectedFont}.`);
        bundleErrors += 1;
      }
    }
    if (preloadedFonts.length !== katexPreloadHrefs.length) {
      fail('katex-preload', `${rel}: esperado exatamente ${katexPreloadHrefs.length} preloads de fonte KaTeX, encontrados ${preloadedFonts.length}.`);
      bundleErrors += 1;
    }
  } else {
    nonMathPagesChecked += 1;
    if (preloadedFonts.some((h) => h?.includes('/vendor/katex/'))) {
      fail('katex-preload', `${rel}: não deve fazer preload de fontes KaTeX sem hasMath.`);
      bundleErrors += 1;
    }
  }
}

if (bundleErrors === 0) {
  pass(
    'Escopo de CSS e preloads KaTeX',
    `index/404 sem CSS exclusivo de projeto; ${mathPagesChecked} páginas com math e ${nonMathPagesChecked} sem math validadas`,
  );
}

// ---------------------------------------------------------------------------
// 9. Interactive Before/After comparator (presence, assets & JS isolation)
// ---------------------------------------------------------------------------
let comparatorErrors = 0;
let comparatorBlocksChecked = 0;
let comparatorAssetRefsChecked = 0;
let nonComparatorPagesChecked = 0;
const expectedComparatorPages = new Set([
  'projetos/biblioteca-vazio/index.html',
  'projetos/inducao-faraday/index.html',
]);
const comparatorScriptRe = /customElements\.define\(\s*['"]before-after['"]|BeforeAfterElement|data-ba-preset/;

for (const { rel, raw, stripped } of pageData.values()) {
  const blocks = stripped.match(/<before-after\b[\s\S]*?<\/before-after>/gi) ?? [];
  const isExpected = expectedComparatorPages.has(rel);

  if (isExpected && blocks.length === 0) {
    fail('before-after', `${rel}: comparador <before-after> esperado, mas ausente.`);
    comparatorErrors += 1;
    continue;
  }
  if (!isExpected && blocks.length > 0) {
    fail('before-after', `${rel}: comparador <before-after> inesperado nesta página.`);
    comparatorErrors += 1;
    continue;
  }

  if (!isExpected) {
    nonComparatorPagesChecked += 1;
    const scriptTagRe = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
    let sm;
    while ((sm = scriptTagRe.exec(raw)) !== null) {
      const attrs = parseAttrs(sm[1]);
      if (attrs.src && attrs.src.startsWith('/')) {
        const scriptFile = resolveDistPath(attrs.src.split('?')[0]);
        if (exists(scriptFile) && comparatorScriptRe.test(readUtf8(scriptFile))) {
          fail('before-after', `${rel}: carrega script do comparador (${attrs.src}) sem usar <before-after>.`);
          comparatorErrors += 1;
        }
      } else if (sm[2] && comparatorScriptRe.test(sm[2])) {
        fail('before-after', `${rel}: contém script inline do comparador sem usar <before-after>.`);
        comparatorErrors += 1;
      }
    }
    continue;
  }

  for (const block of blocks) {
    comparatorBlocksChecked += 1;
    const sliderTags = getTags(block, 'div').filter((t) => t.role === 'slider');
    if (sliderTags.length !== 1) {
      fail('before-after', `${rel}: esperado exatamente 1 elemento role="slider" dentro de <before-after>, encontrado ${sliderTags.length}.`);
      comparatorErrors += 1;
    } else {
      const slider = sliderTags[0];
      if (slider.tabindex !== '0') {
        fail('before-after', `${rel}: slider do comparador sem tabindex="0".`);
        comparatorErrors += 1;
      }
      if (slider['aria-valuemin'] !== '0' || slider['aria-valuemax'] !== '100') {
        fail('before-after', `${rel}: slider do comparador deve definir aria-valuemin="0" e aria-valuemax="100".`);
        comparatorErrors += 1;
      }
      if (!/^\d+$/.test(slider['aria-valuenow'] ?? '')) {
        fail('before-after', `${rel}: slider do comparador sem aria-valuenow numérico.`);
        comparatorErrors += 1;
      }
    }

    const imgs = getTags(block, 'img');
    if (imgs.length < 2) {
      fail('before-after', `${rel}: comparador deve conter ao menos 2 imagens <img> (encontradas ${imgs.length}).`);
      comparatorErrors += 1;
    }

    for (const tag of [...imgs, ...getTags(block, 'source')]) {
      if (tag.src && tag.src.startsWith('/')) {
        comparatorAssetRefsChecked += 1;
        const assetPath = resolveDistPath(tag.src.split('?')[0]);
        if (!exists(assetPath)) {
          fail('before-after', `${rel}: asset do comparador ausente em dist (${tag.src}).`);
          comparatorErrors += 1;
        }
      }
      if (tag.srcset) {
        for (const candidate of parseSrcset(tag.srcset)) {
          if (!candidate.url.startsWith('/')) continue;
          comparatorAssetRefsChecked += 1;
          const assetPath = resolveDistPath(candidate.url.split('?')[0]);
          if (!exists(assetPath)) {
            fail('before-after', `${rel}: candidato srcset do comparador ausente em dist (${candidate.url}).`);
            comparatorErrors += 1;
          }
        }
      }
    }
  }
}

if (comparatorErrors === 0) {
  pass(
    'Comparador Antes/Depois',
    `${comparatorBlocksChecked} comparadores acessíveis, ${comparatorAssetRefsChecked} assets válidos, ${nonComparatorPagesChecked} páginas isoladas sem JS do comparador`,
  );
}

// ---------------------------------------------------------------------------
// 10. VoidAudioLab isolation (biblioteca-vazio only) & zero audio files in dist/
// ---------------------------------------------------------------------------
let audioLabErrors = 0;
const audioLabPageRel = 'projetos/biblioteca-vazio/index.html';
const audioLabJsRe =
  /void-audio-lab|VoidAudioLab|AudioContext|webkitAudioContext|createBiquadFilter|createDynamicsCompressor|createAnalyser/;
const audioLabCssRe = /\.void-audio-|void-audio-lab/;
const audioLabHtmlLeakRe = /void-audio-lab|void-audio-section|VoidAudioLab|data-foley|data-mood/;
const audioFileExtRe = /\.(?:wav|ogg|mp3|flac|m4a|aac)$/i;

const stripPrintMedia = (cssText) =>
  cssText.replace(/@media\s+print\s*\{(?:[^{}]*|\{[^{}]*\})*\}/g, '');

const audioLabPagesChecked = { target: 0, isolated: 0 };
const chunkRefsByPage = new Map();

for (const { rel, raw, stripped } of pageData.values()) {
  const isTarget = rel === audioLabPageRel;
  const scriptTagRe = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let sm;
  let targetHasAudioJs = false;

  while ((sm = scriptTagRe.exec(raw)) !== null) {
    const attrs = parseAttrs(sm[1]);
    if (attrs.src && attrs.src.startsWith('/_astro/')) {
      const chunkPath = attrs.src.split('?')[0];
      if (!chunkRefsByPage.has(chunkPath)) chunkRefsByPage.set(chunkPath, new Set());
      chunkRefsByPage.get(chunkPath).add(rel);

      const scriptFile = resolveDistPath(chunkPath);
      if (exists(scriptFile)) {
        const content = readUtf8(scriptFile);
        if (audioLabJsRe.test(content)) {
          if (isTarget) {
            targetHasAudioJs = true;
          } else {
            fail('void-audio-lab', `${rel}: carrega JS do laboratório de áudio (${chunkPath}).`);
            audioLabErrors += 1;
          }
        }
      }
    } else if (sm[2] && audioLabJsRe.test(sm[2])) {
      if (isTarget) {
        targetHasAudioJs = true;
      } else {
        fail('void-audio-lab', `${rel}: contém script inline com código de VoidAudioLab/Web Audio API.`);
        audioLabErrors += 1;
      }
    }
  }

  const cssLinks = getTags(stripped, 'link').filter(
    (l) => l.rel?.toLowerCase() === 'stylesheet' && l.href?.startsWith('/_astro/'),
  );
  let targetHasAudioCss = false;

  for (const link of cssLinks) {
    const chunkPath = link.href.split('?')[0];
    if (!chunkRefsByPage.has(chunkPath)) chunkRefsByPage.set(chunkPath, new Set());
    chunkRefsByPage.get(chunkPath).add(rel);

    const cssFile = resolveDistPath(chunkPath);
    if (!exists(cssFile)) continue;
    const cssText = readUtf8(cssFile);
    const cssNoPrint = stripPrintMedia(cssText);
    if (audioLabCssRe.test(cssNoPrint)) {
      if (isTarget) {
        targetHasAudioCss = true;
      } else {
        fail('void-audio-lab', `${rel}: folha ${chunkPath} contém CSS do laboratório fora de @media print.`);
        audioLabErrors += 1;
      }
    }
  }

  if (isTarget) {
    audioLabPagesChecked.target += 1;
    const blocks = stripped.match(/<void-audio-lab\b[\s\S]*?<\/void-audio-lab>/gi) ?? [];
    if (blocks.length !== 1) {
      fail('void-audio-lab', `${rel}: esperado exatamente 1 <void-audio-lab>, encontrado ${blocks.length}.`);
      audioLabErrors += 1;
    } else {
      const labHtml = blocks[0];
      for (const mood of ['vigilia-ambar', 'chuva-fria', 'silencio-puro']) {
        if (!labHtml.includes(`data-mood="${mood}"`)) {
          fail('void-audio-lab', `${rel}: humor obrigatório ausente (data-mood="${mood}").`);
          audioLabErrors += 1;
        }
      }
      for (const foley of ['page-turn', 'wood-step', 'brass-fork', 'desk-clock']) {
        if (!labHtml.includes(`data-foley="${foley}"`)) {
          fail('void-audio-lab', `${rel}: pad de foley obrigatório ausente (data-foley="${foley}").`);
          audioLabErrors += 1;
        }
      }
      if (!labHtml.includes('data-val-cutoff')) {
        fail('void-audio-lab', `${rel}: slider de cutoff ausente em <void-audio-lab>.`);
        audioLabErrors += 1;
      }
      if (!labHtml.includes('data-val-volume')) {
        fail('void-audio-lab', `${rel}: slider de volume ausente em <void-audio-lab>.`);
        audioLabErrors += 1;
      }
      if (!labHtml.includes('data-val-stop')) {
        fail('void-audio-lab', `${rel}: botão Parar / Silenciar ausente em <void-audio-lab>.`);
        audioLabErrors += 1;
      }
      if (!/<canvas\b/i.test(labHtml)) {
        fail('void-audio-lab', `${rel}: elemento <canvas> do osciloscópio ausente em <void-audio-lab>.`);
        audioLabErrors += 1;
      }
    }

    if (!targetHasAudioJs) {
      fail('void-audio-lab', `${rel}: JS de VoidAudioLab/Web Audio API não encontrado na página.`);
      audioLabErrors += 1;
    }

    const inlineStyleRe = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
    let st;
    while ((st = inlineStyleRe.exec(raw)) !== null) {
      if (audioLabCssRe.test(stripPrintMedia(st[1]))) {
        targetHasAudioCss = true;
      }
    }
    if (!targetHasAudioCss) {
      fail('void-audio-lab', `${rel}: CSS de VoidAudioLab (.void-audio-lab) não encontrado na página.`);
      audioLabErrors += 1;
    }

    // Confirm @media print hides the audio lab
    let printHidesLab = false;
    for (const link of cssLinks) {
      const cssFile = resolveDistPath(link.href.split('?')[0]);
      if (!exists(cssFile)) continue;
      const cssText = readUtf8(cssFile);
      const printBlocks = cssText.match(/@media\s+print\s*\{(?:[^{}]*|\{[^{}]*\})*\}/g) ?? [];
      for (const pb of printBlocks) {
        if (pb.includes('.void-audio-section') || pb.includes('.void-audio-lab')) {
          printHidesLab = true;
        }
      }
    }
    if (!printHidesLab) {
      fail('void-audio-lab', `${rel}: @media print não oculta .void-audio-section / .void-audio-lab.`);
      audioLabErrors += 1;
    }
  } else {
    audioLabPagesChecked.isolated += 1;
    if (audioLabHtmlLeakRe.test(raw)) {
      fail('void-audio-lab', `${rel}: contém marcação/referência de VoidAudioLab indevida.`);
      audioLabErrors += 1;
    }
  }
}

// Explicitly verify zero leakage into shared JS/CSS chunks in dist/_astro/
let sharedChunksChecked = 0;
for (const fname of astroFiles) {
  if (!fname.endsWith('.js') && !fname.endsWith('.css')) continue;
  const chunkPath = `/_astro/${fname}`;
  const pages = chunkRefsByPage.get(chunkPath) ?? new Set();
  const isSharedOrNonTarget = pages.size >= 2 || Array.from(pages).some((p) => p !== audioLabPageRel);
  if (!isSharedOrNonTarget) continue;

  sharedChunksChecked += 1;
  const content = readUtf8(path.join(astroDir, fname));
  if (fname.endsWith('.js') && audioLabJsRe.test(content)) {
    fail('void-audio-lab', `Chunk JS compartilhado/externo dist/_astro/${fname} contém código de VoidAudioLab/Web Audio API.`);
    audioLabErrors += 1;
  }
  if (fname.endsWith('.css') && audioLabCssRe.test(stripPrintMedia(content))) {
    fail('void-audio-lab', `Chunk CSS compartilhado/externo dist/_astro/${fname} contém seletores de VoidAudioLab fora de @media print.`);
    audioLabErrors += 1;
  }
}

// Recursively check zero audio files in dist/
const foundAudioFiles = [];
function walkDirForAudio(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkDirForAudio(full);
    } else if (entry.isFile() && audioFileExtRe.test(entry.name)) {
      foundAudioFiles.push(path.relative(DIST, full));
    }
  }
}
walkDirForAudio(DIST);
for (const relAudio of foundAudioFiles) {
  fail('void-audio-lab', `Arquivo de áudio proibido encontrado em dist/${relAudio}.`);
  audioLabErrors += 1;
}

if (audioLabErrors === 0) {
  pass(
    'Laboratório Web Audio (biblioteca-vazio)',
    `isolado em ${audioLabPagesChecked.target} página, ${audioLabPagesChecked.isolated} outras páginas e ${sharedChunksChecked} chunks compartilhados limpos, 0 arquivos de áudio em dist/`,
  );
}

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------
console.log('=== Verificação pós-build (verify-dist) ===');
for (const line of checks) {
  console.log(line);
}

if (errors.length > 0) {
  console.error(`\nFALHA: ${errors.length} erro(s) encontrado(s):`);
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log(`\nSUCESSO: ${checks.length}/${checks.length} verificações passaram (0 erros).`);
