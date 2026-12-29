import fs from 'node:fs';
import path from 'node:path';
import type { APIRoute, ImageMetadata } from 'astro';
import { getCollection, type CollectionEntry } from 'astro:content';
import sharp from 'sharp';

const WIDTH = 1200;
const HEIGHT = 630;

const FONT_SANS = 'Segoe UI, Liberation Sans, DejaVu Sans, Noto Sans, Arial, sans-serif';
const FONT_MONO = 'Cascadia Mono, Consolas, Liberation Mono, DejaVu Sans Mono, monospace';

const COLORS = {
  bg: '#F6F4EE',
  grid: '#EBE8E0',
  surface: '#FCFBF7',
  surfaceAlt: '#EFECE3',
  ink: '#151921',
  inkMuted: '#454D5B',
  inkSoft: '#596271',
  rule: '#D6D0C2',
  ruleStrong: '#827B6A',
  accent: '#A64B00',
  plotBlue: '#0B579F',
  plotBlueSoft: '#E5EFF8',
  ok: '#146C43',
  okSoft: '#E3F2EA',
  wip: '#7A5200',
  wipSoft: '#FBF1D6',
};

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function estimateCharWidth(ch: string, isMono = false): number {
  if (isMono) return 0.65;
  if ('ilIj.,:;!|\'"` '.includes(ch)) return 0.36;
  if ('tfr1-()[]'.includes(ch)) return 0.44;
  if ('mwMW@%—–'.includes(ch)) return 0.86;
  if (ch >= 'A' && ch <= 'Z') return 0.72;
  if ('ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇ'.includes(ch)) return 0.74;
  if (ch >= '0' && ch <= '9') return 0.62;
  return 0.58;
}

function estimateTextWidth(text: string, fontSize: number, isMono = false, safetyFactor = 1.1): number {
  let units = 0;
  for (const ch of text) {
    units += estimateCharWidth(ch, isMono);
  }
  return units * fontSize * safetyFactor;
}

function truncateToWidth(text: string, maxWidthPx: number, fontSize: number, isMono = false): string {
  if (estimateTextWidth(text, fontSize, isMono) <= maxWidthPx) return text;
  let out = text.trimEnd();
  while (out.length > 1 && estimateTextWidth(`${out}…`, fontSize, isMono) > maxWidthPx) {
    out = out.slice(0, -1).trimEnd();
  }
  return `${out}…`;
}

function wrapSummary(text: string, maxWidthPx: number, fontSize: number, maxLines: number): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = '';
  let truncated = false;

  for (let i = 0; i < words.length; i += 1) {
    const word = words[i];
    const candidate = current ? `${current} ${word}` : word;
    if (estimateTextWidth(candidate, fontSize, false, 1.1) <= maxWidthPx) {
      current = candidate;
      continue;
    }

    if (lines.length === maxLines - 1) {
      lines.push(current ? current : word);
      truncated = true;
      break;
    }

    if (current) {
      lines.push(current);
      current = word;
    } else {
      lines.push(truncateToWidth(word, maxWidthPx, fontSize, false));
      current = '';
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  } else if (current && !truncated) {
    truncated = true;
  }

  if (truncated && lines.length > 0) {
    let last = lines[lines.length - 1].replace(/[,;:.–—-]+$/, '').trimEnd();
    while (last.length > 0 && estimateTextWidth(`${last}…`, fontSize, false, 1.1) > maxWidthPx) {
      const lastSpace = last.lastIndexOf(' ');
      if (lastSpace > 0) {
        last = last.slice(0, lastSpace).replace(/[,;:.–—-]+$/, '').trimEnd();
      } else {
        last = truncateToWidth(last, maxWidthPx, fontSize, false).slice(0, -1);
      }
    }
    lines[lines.length - 1] = `${last}…`;
  }

  return lines.slice(0, maxLines);
}

function resolveCapturaPath(slug: string, meta: ImageMetadata): string {
  const maybeFsPath = (meta as ImageMetadata & { fsPath?: string }).fsPath;
  if (maybeFsPath && fs.existsSync(maybeFsPath)) {
    return maybeFsPath;
  }

  const mdPath = path.resolve(process.cwd(), 'src', 'content', 'projetos', `${slug}.md`);
  if (fs.existsSync(mdPath)) {
    const md = fs.readFileSync(mdPath, 'utf8');
    const match = md.match(/capturaPrincipal:\s*\r?\n(?:\s+.*\r?\n)*?\s+src:\s*["']([^"']+)["']/);
    if (match?.[1]) {
      const resolved = path.resolve(path.dirname(mdPath), match[1]);
      if (fs.existsSync(resolved)) {
        return resolved;
      }
    }
  }

  throw new Error(`Não foi possível resolver capturaPrincipal para o projeto "${slug}".`);
}

interface PillSpec {
  label: string;
  x: number;
  width: number;
  fill: string;
  stroke: string;
  color: string;
}

function buildTechPills(tecnologias: string[], startX: number, maxX: number, fontSize = 12.5): PillSpec[] {
  const gap = 8;
  const padX = 18;
  const maxWidth = maxX - startX;
  const pills: PillSpec[] = [];
  let cursorX = startX;

  for (let i = 0; i < tecnologias.length; i += 1) {
    const tech = tecnologias[i];
    const remainingAfter = tecnologias.length - (i + 1);
    const pillW = Math.ceil(tech.length * fontSize * 0.66) + padX;
    const moreLabel = remainingAfter > 0 ? `+${remainingAfter}` : '';
    const moreW = remainingAfter > 0 ? Math.ceil(moreLabel.length * fontSize * 0.66) + 18 : 0;

    const fitsAlone = cursorX + pillW <= maxX;
    const fitsWithMore = remainingAfter === 0 || cursorX + pillW + gap + moreW <= maxX;

    if (fitsAlone && fitsWithMore) {
      pills.push({
        label: tech,
        x: cursorX,
        width: pillW,
        fill: COLORS.bg,
        stroke: COLORS.ruleStrong,
        color: COLORS.ink,
      });
      cursorX += pillW + gap;
      continue;
    }

    const overflowCount = tecnologias.length - i;
    if (overflowCount > 0 && pills.length > 0) {
      const badgeLabel = `+${overflowCount}`;
      const badgeW = Math.ceil(badgeLabel.length * fontSize * 0.66) + 18;
      if (cursorX + badgeW <= maxX) {
        pills.push({
          label: badgeLabel,
          x: cursorX,
          width: badgeW,
          fill: COLORS.surfaceAlt,
          stroke: COLORS.ruleStrong,
          color: COLORS.inkMuted,
        });
      }
    } else if (pills.length === 0) {
      pills.push({
        label: truncateToWidth(tech, maxWidth - padX, fontSize, true),
        x: startX,
        width: maxWidth,
        fill: COLORS.bg,
        stroke: COLORS.ruleStrong,
        color: COLORS.ink,
      });
    }
    break;
  }

  return pills;
}

export async function getStaticPaths() {
  const projetos = (await getCollection('projetos')).sort((a, b) => a.data.ordem - b.data.ordem);
  return projetos.map((proj) => ({
    params: { slug: proj.id },
    props: { proj },
  }));
}

interface Props {
  proj: CollectionEntry<'projetos'>;
}

export const GET: APIRoute = async ({ props }) => {
  const { proj } = props as Props;
  const slug = proj.id;
  const d = proj.data;

  const srcPath = resolveCapturaPath(slug, d.capturaPrincipal.src);
  const srcMeta = await sharp(srcPath).metadata();
  const nativeW = srcMeta.width ?? d.capturaPrincipal.src.width;
  const nativeH = srcMeta.height ?? d.capturaPrincipal.src.height;

  // Moldura da captura principal (coluna direita, contain sem cortes e sem upscale)
  const frameX = 676;
  const frameY = 146;
  const frameW = 412;
  const frameH = 334;
  const headerBarH = 26;
  const stageX = frameX + 1;
  const stageY = frameY + headerBarH + 1;
  const stageW = frameW - 2;
  const stageH = frameH - headerBarH - 2;
  const pad = 12;

  const { data: resizedBuf, info: resizedInfo } = await sharp(srcPath)
    .resize({
      width: stageW - pad * 2,
      height: stageH - pad * 2,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .png()
    .toBuffer({ resolveWithObject: true });

  const imgX = stageX + Math.round((stageW - resizedInfo.width) / 2);
  const imgY = stageY + Math.round((stageH - resizedInfo.height) / 2);

  // Coluna esquerda (x=112..644)
  const leftX = 112;
  const leftMaxX = 644;
  const leftWidth = leftMaxX - leftX;

  const rawEyebrow = `PROJETO ${String(d.ordem).padStart(2, '0')} · ${d.tipo.toUpperCase()}`;
  const eyebrow = rawEyebrow.length > 44 ? `${rawEyebrow.slice(0, 43).trimEnd()}…` : rawEyebrow;

  const titleFontSize = d.titulo.length <= 13 ? 46 : d.titulo.length <= 17 ? 42 : 36;
  const titleText = truncateToWidth(d.titulo, leftWidth, titleFontSize, false);

  const metaFontSize = 12.5;
  const statusPillLabel = d.estadoRotulo;
  const statusPillW = Math.ceil(statusPillLabel.length * metaFontSize * 0.67) + 22;
  const isOk = d.estado === 'pronto';

  const licensePillLabel = d.licenca
    ? `Licença ${d.licenca}`
    : d.publico
      ? 'Público'
      : 'Privado';
  const licensePillW = Math.ceil(licensePillLabel.length * metaFontSize * 0.67) + 22;
  const licensePillX = leftX + statusPillW + 10;

  const summaryFontSize = 16.5;
  const summaryLines = wrapSummary(d.resumo, 518, summaryFontSize, 4);
  const summaryTspans = summaryLines
    .map(
      (line, idx) =>
        `<tspan x="${leftX}" dy="${idx === 0 ? 0 : 25}">${escapeXml(line)}</tspan>`,
    )
    .join('');

  const techPills = buildTechPills(d.tecnologias, leftX, leftMaxX, 12.5);
  const techPillsSvg = techPills
    .map((pill) => {
      const textX = pill.x + pill.width / 2;
      return `
        <rect x="${pill.x}" y="440" width="${pill.width}" height="34" fill="${pill.fill}" stroke="${pill.stroke}" stroke-width="1" />
        <text x="${textX}" y="462" font-family="${FONT_MONO}" font-size="12.5" font-weight="600" fill="${pill.color}" text-anchor="middle">${escapeXml(pill.label)}</text>
      `;
    })
    .join('');

  const footerMetaParts = [d.versao, d.licenca ? `Licença ${d.licenca}` : null].filter(Boolean);
  const footerMeta =
    footerMetaParts.length > 0
      ? footerMetaParts.join(' · ')
      : d.publico
        ? 'Código aberto'
        : 'Repositório privado';

  const baseSvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse">
      <path d="M 28 0 L 0 0 0 28" fill="none" stroke="${COLORS.grid}" stroke-width="1" />
    </pattern>
    <clipPath id="left-col-clip">
      <rect x="${leftX}" y="130" width="${leftWidth}" height="365" />
    </clipPath>
  </defs>

  <!-- Fundo claro de bancada + grade 28px -->
  <rect width="${WIDTH}" height="${HEIGHT}" fill="${COLORS.bg}" />
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#grid)" />

  <!-- Folha editorial principal -->
  <rect x="64" y="58" width="1072" height="514" fill="${COLORS.surface}" stroke="${COLORS.ruleStrong}" stroke-width="2" />

  <!-- Cantoneiras fiduciais (idênticas ao og-home.png) -->
  <rect x="63" y="57" width="14" height="14" fill="${COLORS.ink}" />
  <rect x="1123" y="57" width="14" height="14" fill="${COLORS.ink}" />
  <rect x="63" y="559" width="14" height="14" fill="${COLORS.ink}" />
  <rect x="1123" y="559" width="14" height="14" fill="${COLORS.ink}" />

  <!-- Cabeçalho superior -->
  <line x1="64" y1="120" x2="1136" y2="120" stroke="${COLORS.rule}" stroke-width="1" />
  <text x="98" y="96" font-family="${FONT_MONO}" font-size="15" font-weight="700" fill="${COLORS.ink}" letter-spacing="0.02em">MK  ·  MATHEUS KENNEDY</text>
  <text x="1102" y="96" font-family="${FONT_MONO}" font-size="15" font-weight="700" fill="${COLORS.inkMuted}" text-anchor="end" letter-spacing="0.02em">FCT/UNESP  ·  MKDV13</text>

  <!-- Coluna esquerda -->
  <g clip-path="url(#left-col-clip)">
    <!-- Número / etiqueta do projeto -->
    <rect x="${leftX}" y="160" width="32" height="3" fill="${COLORS.accent}" />
    <text x="${leftX + 42}" y="167" font-family="${FONT_MONO}" font-size="13.5" font-weight="700" fill="${COLORS.accent}" letter-spacing="0.05em">${escapeXml(eyebrow)}</text>

    <!-- Título -->
    <text x="${leftX}" y="222" font-family="${FONT_SANS}" font-size="${titleFontSize}" font-weight="700" fill="${COLORS.ink}">${escapeXml(titleText)}</text>

    <!-- Badges de estado/versão e licença -->
    <rect x="${leftX}" y="244" width="${statusPillW}" height="28" fill="${isOk ? COLORS.okSoft : COLORS.wipSoft}" stroke="${isOk ? COLORS.ok : COLORS.wip}" stroke-width="1" />
    <text x="${leftX + statusPillW / 2}" y="262.5" font-family="${FONT_MONO}" font-size="${metaFontSize}" font-weight="700" fill="${isOk ? COLORS.ok : COLORS.wip}" text-anchor="middle">${escapeXml(statusPillLabel)}</text>

    <rect x="${licensePillX}" y="244" width="${licensePillW}" height="28" fill="${COLORS.plotBlueSoft}" stroke="${COLORS.plotBlue}" stroke-width="1" />
    <text x="${licensePillX + licensePillW / 2}" y="262.5" font-family="${FONT_MONO}" font-size="${metaFontSize}" font-weight="700" fill="${COLORS.plotBlue}" text-anchor="middle">${escapeXml(licensePillLabel)}</text>

    <!-- Resumo curto -->
    <text x="${leftX}" y="310" font-family="${FONT_SANS}" font-size="${summaryFontSize}" font-weight="400" fill="${COLORS.inkMuted}">${summaryTspans}</text>

    <!-- Stack principal -->
    ${techPillsSvg}
  </g>

  <!-- Moldura da captura principal (coluna direita) -->
  <rect x="${frameX}" y="${frameY}" width="${frameW}" height="${frameH}" fill="${COLORS.surfaceAlt}" stroke="${COLORS.ruleStrong}" stroke-width="1.5" />
  <rect x="${frameX + 1}" y="${frameY + 1}" width="${frameW - 2}" height="${headerBarH}" fill="${COLORS.bg}" />
  <line x1="${frameX}" y1="${frameY + headerBarH + 1}" x2="${frameX + frameW}" y2="${frameY + headerBarH + 1}" stroke="${COLORS.rule}" stroke-width="1" />
  <text x="${frameX + 12}" y="${frameY + 17.5}" font-family="${FONT_MONO}" font-size="10.5" font-weight="700" fill="${COLORS.inkSoft}" letter-spacing="0.04em">FIG 01 · CAPTURA PRINCIPAL</text>
  <text x="${frameX + frameW - 12}" y="${frameY + 17.5}" font-family="${FONT_MONO}" font-size="10.5" font-weight="600" fill="${COLORS.inkSoft}" text-anchor="end">${nativeW}×${nativeH}</text>

  <!-- Sombra sutil sob a captura -->
  <rect x="${imgX + 3}" y="${imgY + 3}" width="${resizedInfo.width}" height="${resizedInfo.height}" fill="${COLORS.ink}" fill-opacity="0.12" />

  <!-- Rodapé -->
  <line x1="112" y1="506" x2="1088" y2="506" stroke="${COLORS.ink}" stroke-width="2" />
  <text x="112" y="542" font-family="${FONT_MONO}" font-size="17" font-weight="700" fill="${COLORS.accent}">mkdv13.github.io/projetos/${escapeXml(slug)}/</text>
  <text x="1088" y="542" font-family="${FONT_MONO}" font-size="15.5" font-weight="600" fill="${COLORS.inkMuted}" text-anchor="end">${escapeXml(footerMeta)}</text>
</svg>`;

  const frameOverlaySvg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <rect x="${imgX}" y="${imgY}" width="${resizedInfo.width}" height="${resizedInfo.height}" fill="none" stroke="${COLORS.ruleStrong}" stroke-width="1" />
</svg>`;

  const pngBuffer = await sharp(Buffer.from(baseSvg))
    .composite([
      { input: resizedBuf, left: imgX, top: imgY },
      { input: Buffer.from(frameOverlaySvg), left: 0, top: 0 },
    ])
    .png({ compressionLevel: 9 })
    .toBuffer();

  return new Response(new Uint8Array(pngBuffer), {
    headers: {
      'Content-Type': 'image/png',
    },
  });
};
