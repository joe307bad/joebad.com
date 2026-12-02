import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createCanvas, loadImage, Image } from 'canvas';
import matter from 'gray-matter';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CONTENT_DIR = path.join(__dirname, '../src/content/post');
const AOC_CONTENT_DIR = path.join(__dirname, '../src/content/advent-of-code');
const OUTPUT_DIR = path.join(__dirname, '../public/og');
const LOGO_PATH = path.join(__dirname, '../public/joe-small.png');

// Canvas dimensions for OG images (516x270 for Twitter)
const WIDTH = 516;
const HEIGHT = 270;

// Ensure output directory exists
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

// Rasterize an SVG at the size it will be drawn so it stays crisp.
function loadSvg(svgPath, size) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.width = size;
    img.height = size;
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = fs.readFileSync(svgPath);
  });
}

// Defaults reproduce the original post images exactly.
const DEFAULT_THEME = {
  background: '#000000',
  title: '#ffffff',
  subTitle: '#cccccc',
  date: '#999999',
  logoColor: null, // null keeps the logo's own colors
  padding: 25,
  titleSize: 20,
  subTitleSize: 14,
  dateSize: 12,
  bold: false, // bold subtitle and date too
  font: 'Monaco, "Consolas", "Liberation Mono", monospace',
  titleStroke: 0, // extra weight beyond the font's bold, in px
  // Extra space above the subtitle and the date; null keeps the
  // original spacing, which scales with font size.
  subTitleGap: null,
  dateGap: null,
  // Extra tinted logo copies drawn behind the main one:
  // [{ color, opacity, dx, dy }], offsets relative to the main logo.
  logoEchoes: [],
};

// Recolor every opaque pixel of an image, keeping its alpha.
function tint(img, width, height, color) {
  const c = createCanvas(Math.ceil(width), Math.ceil(height));
  const cx = c.getContext('2d');
  cx.drawImage(img, 0, 0, width, height);
  cx.globalCompositeOperation = 'source-in';
  cx.fillStyle = color;
  cx.fillRect(0, 0, c.width, c.height);
  return c;
}

async function generateOgImage(postData, outputPath, { icon, theme: overrides } = {}) {
  const theme = { ...DEFAULT_THEME, ...overrides };
  const pad = theme.padding;
  const iconSize = 90;

  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');

  // Background
  ctx.fillStyle = theme.background;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Title - bold monospace font (scaled down for smaller image)
  ctx.fillStyle = theme.title;
  const FONT = theme.font;
  const weight = theme.bold ? 'bold ' : '';
  ctx.font = `bold ${theme.titleSize}px ${FONT}`;
  ctx.textAlign = 'left';

  // Keep text clear of the icon when there is one
  const textMaxWidth = icon ? WIDTH - pad * 2 - iconSize - 10 : WIDTH - 120;
  const titleLines = wrapText(ctx, postData.title, textMaxWidth, theme.titleSize);
  let y = pad + theme.titleSize - 5;

  ctx.strokeStyle = theme.title;
  ctx.lineWidth = theme.titleStroke;
  ctx.lineJoin = 'round';
  titleLines.forEach((line) => {
    ctx.fillText(line, pad, y);
    if (theme.titleStroke) ctx.strokeText(line, pad, y);
    y += Math.round(theme.titleSize * 1.25);
  });

  // Subtitle
  if (postData.subTitle) {
    ctx.font = `${weight}${theme.subTitleSize}px ${FONT}`;
    ctx.fillStyle = theme.subTitle;

    const subtitleLines = wrapText(ctx, postData.subTitle, textMaxWidth, theme.subTitleSize);
    y += theme.subTitleGap ?? Math.round(theme.subTitleSize * 0.57);

    subtitleLines.forEach((line) => {
      ctx.fillText(line, pad, y);
      y += Math.round(theme.subTitleSize * 1.2);
    });
  }

  // Date - right under subtitle
  ctx.font = `${weight}${theme.dateSize}px ${FONT}`;
  ctx.fillStyle = theme.date;
  y += theme.dateGap ?? theme.dateSize; // Add some space after subtitle
  ctx.fillText(formatDate(postData.publishedAt), pad, y);

  // Logo in bottom right - scaled down for smaller image
  try {
    const logo = await loadImage(LOGO_PATH);
    const logoHeight = 35;
    const aspectRatio = logo.width / logo.height;
    const logoWidth = logoHeight * aspectRatio;
    const logoX = WIDTH - logoWidth - pad; // Position from right edge
    const logoY = HEIGHT - logoHeight - (pad - 5); // Bottom spacing
    for (const echo of theme.logoEchoes) {
      ctx.globalAlpha = echo.opacity;
      ctx.drawImage(
        tint(logo, logoWidth, logoHeight, echo.color),
        logoX + echo.dx,
        logoY + echo.dy,
        logoWidth,
        logoHeight
      );
    }
    ctx.globalAlpha = 1;
    const source = theme.logoColor
      ? tint(logo, logoWidth, logoHeight, theme.logoColor)
      : logo;
    ctx.drawImage(source, logoX, logoY, logoWidth, logoHeight);
  } catch (error) {
    console.warn('Could not load logo:', error.message);
  }

  // Optional icon in the top right, above the logo
  if (icon) {
    const img = await loadSvg(icon, iconSize);
    ctx.drawImage(img, WIDTH - iconSize - (pad - 7), pad - 3, iconSize, iconSize);
  }

  // Save the image
  const buffer = canvas.toBuffer('image/png');
  fs.writeFileSync(outputPath, buffer);
}

function wrapText(ctx, text, maxWidth, fontSize) {
  const words = text.split(' ');
  const lines = [];
  let currentLine = words[0];

  for (let i = 1; i < words.length; i++) {
    const word = words[i];
    const width = ctx.measureText(currentLine + ' ' + word).width;
    if (width < maxWidth) {
      currentLine += ' ' + word;
    } else {
      lines.push(currentLine);
      currentLine = word;
    }
  }
  lines.push(currentLine);
  return lines;
}

function formatDate(dateString) {
  const date = new Date(dateString);
  // Add one day to the date
  date.setDate(date.getDate() + 1);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

async function main() {
  console.log('🎨 Generating OG images for blog posts...\n');

  const files = fs.readdirSync(CONTENT_DIR).filter((file) => file.endsWith('.mdx'));

  for (const file of files) {
    const filePath = path.join(CONTENT_DIR, file);
    const fileContent = fs.readFileSync(filePath, 'utf-8');
    const { data } = matter(fileContent);

    const slug = file.replace('.mdx', '');
    const outputPath = path.join(OUTPUT_DIR, `${slug}.png`);

    console.log(`Generating: ${slug}.png`);

    await generateOgImage(
      {
        title: data.title || slug,
        subTitle: data.subTitle || '',
        publishedAt: data.publishedAt || new Date().toISOString(),
      },
      outputPath
    );
  }

  console.log(`\n✅ Generated ${files.length} OG images in ${OUTPUT_DIR}`);

  await generateAdventOfCodeImages();
}

const ADVENT_OF_CODE_THEME = {
  background: '#053225',
  subTitle: '#d6ebe1',
  date: '#9cc5b2',
  logoColor: '#439775',
  padding: 40,
  titleSize: 26,
  subTitleSize: 20,
  dateSize: 15,
  bold: true,
  titleStroke: 1.2,
  subTitleGap: 0,
  dateGap: 4,
  // Nearly on top of the main logo, nudged a pixel or two for a
  // misregistered-print look.
  logoEchoes: [
    { color: '#E53935', opacity: 0.6, dx: -2, dy: -2 },
    { color: '#6FCF97', opacity: 0.5, dx: 2, dy: 1 },
    { color: '#C62828', opacity: 0.45, dx: 1, dy: -1 },
  ],
  // Monaco has no bold face; Menlo does.
  font: 'Menlo, Monaco, "Consolas", "Liberation Mono", monospace',
};

// public/og/advent-of-code/<year>/<slug>.png
async function generateAdventOfCodeImages() {
  if (!fs.existsSync(AOC_CONTENT_DIR)) return;

  console.log('\n🎅 Generating OG images for Advent of Code solutions...\n');

  const years = fs
    .readdirSync(AOC_CONTENT_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

  let count = 0;
  for (const year of years) {
    const outDir = path.join(OUTPUT_DIR, 'advent-of-code', year);
    fs.mkdirSync(outDir, { recursive: true });

    const files = fs
      .readdirSync(path.join(AOC_CONTENT_DIR, year))
      .filter((file) => file.endsWith('.mdx'));

    for (const file of files) {
      const raw = fs.readFileSync(path.join(AOC_CONTENT_DIR, year, file), 'utf-8');
      const { data } = matter(raw);
      const slug = file.replace('.mdx', '');

      console.log(`Generating: advent-of-code/${year}/${slug}.png`);

      await generateOgImage(
        {
          title: data.language ? `Advent of Code in ${data.language}` : 'Advent of Code',
          subTitle: `Day ${data.day}: ${data.title}`,
          publishedAt: data.publishedAt || new Date().toISOString(),
        },
        path.join(outDir, `${slug}.png`),
        { theme: ADVENT_OF_CODE_THEME }
      );
      count++;
    }
  }

  console.log(`\n✅ Generated ${count} Advent of Code OG images`);
}

main().catch((error) => {
  console.error('Error generating OG images:', error);
  process.exit(1);
});
