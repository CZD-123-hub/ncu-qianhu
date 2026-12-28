import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const V31 = path.join(ROOT, 'public/pbr/v31');
const OUT = path.join(ROOT, 'tools/blender/.textures');
fs.mkdirSync(OUT, { recursive: true });

// 1. Convert key Nano Banana PBR WebP textures to crisp 512px PNGs for Blender 4.2 shader nodes
const pbrCopies = [
  ['gym_zinc_rib_diff.webp', 'gym_zinc_diff.png', 512],
  ['gym_zinc_rib_norm.webp', 'gym_zinc_norm.png', 512],
  ['cast_concrete_diff.webp', 'concrete_diff.png', 512],
  ['cast_concrete_norm.webp', 'concrete_norm.png', 512],
  ['terracotta_tile_diff.webp', 'terracotta_diff.png', 512],
  ['terracotta_tile_norm.webp', 'terracotta_norm.png', 512],
  ['gate_limestone_diff.webp', 'limestone_diff.png', 512],
  ['gate_limestone_norm.webp', 'limestone_norm.png', 512],
  ['facade_curtain_diff.webp', 'curtain_diff.png', 512],
  ['facade_curtain_norm.webp', 'curtain_norm.png', 512],
  ['pvc_membrane_diff.webp', 'membrane_diff.png', 512],
  ['pvc_membrane_norm.webp', 'membrane_norm.png', 512],
  ['plaza_granite_diff.webp', 'plaza_granite_diff.png', 512],
  ['plaza_granite_norm.webp', 'plaza_granite_norm.png', 512],
  ['red_granite_paver_diff.webp', 'red_paver_diff.png', 512],
  ['red_granite_paver_norm.webp', 'red_paver_norm.png', 512],
  ['motto_granite_diff.webp', 'burgundy_granite_diff.png', 512],
  ['motto_granite_norm.webp', 'burgundy_granite_norm.png', 512],
  ['motto_crest.webp', 'ncu_crest.png', 1024],
];

for (const [srcName, dstName, size] of pbrCopies) {
  const srcPath = path.join(V31, srcName);
  if (!fs.existsSync(srcPath)) {
    console.warn(`  [Skip] Missing ${srcName}`);
    continue;
  }
  await sharp(srcPath)
    .resize(size, size, { fit: 'inside', withoutEnlargement: true })
    .png()
    .toFile(path.join(OUT, dstName));
}
console.log(`Converted ${pbrCopies.length} Nano Banana PBR plates into tools/blender/.textures/`);

// 2. Render crisp high-resolution architectural signage & calligraphy plaques
async function svgToPng(svg, w, h, name) {
  await sharp(Buffer.from(svg))
    .resize(w, h)
    .png()
    .toFile(path.join(OUT, name));
  console.log(`  [Sign] ${name} (${w}x${h})`);
}

// 2A. Gymnasium front golden lettering: "体   育   馆" (Video 01:36)
await svgToPng(`
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="256" viewBox="0 0 1024 256">
  <defs>
    <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fff0a6"/>
      <stop offset="48%" stop-color="#eab84b"/>
      <stop offset="100%" stop-color="#b88424"/>
    </linearGradient>
    <filter id="sh" x="-10%" y="-10%" width="120%" height="130%">
      <feDropShadow dx="4" dy="6" stdDeviation="3" flood-color="#111b24" flood-opacity="0.72"/>
    </filter>
  </defs>
  <text x="512" y="142" fill="url(#gold)" filter="url(#sh)"
        font-family="Microsoft YaHei, SimHei, sans-serif" font-size="144" font-weight="800"
        letter-spacing="110" text-anchor="middle" dominant-baseline="central">体育馆</text>
</svg>`, 1024, 256, 'sign_gym.png');

// 2B. Baifan Stadium crimson press-box banner: "爱 国   自 强   创 新   唯 实" (Video 01:27-01:29)
await svgToPng(`
<svg xmlns="http://www.w3.org/2000/svg" width="1536" height="256" viewBox="0 0 1536 256">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#6e1717"/>
      <stop offset="50%" stop-color="#8b1d1d"/>
      <stop offset="100%" stop-color="#5a1212"/>
    </linearGradient>
    <linearGradient id="txt" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fff5b8"/>
      <stop offset="60%" stop-color="#f4c752"/>
      <stop offset="100%" stop-color="#cf972c"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="1536" height="256" fill="url(#bg)"/>
  <rect x="8" y="8" width="1520" height="240" fill="none" stroke="#c8943a" stroke-width="4" opacity="0.55"/>
  <line x1="0" y1="18" x2="1536" y2="18" stroke="#3a0a0a" stroke-width="3"/>
  <line x1="0" y1="238" x2="1536" y2="238" stroke="#3a0a0a" stroke-width="3"/>
  <text x="235" y="136" fill="url(#txt)" font-family="Microsoft YaHei, SimHei, sans-serif" font-size="94" font-weight="800" letter-spacing="16" text-anchor="middle" dominant-baseline="central">爱国</text>
  <text x="595" y="136" fill="url(#txt)" font-family="Microsoft YaHei, SimHei, sans-serif" font-size="94" font-weight="800" letter-spacing="16" text-anchor="middle" dominant-baseline="central">自强</text>
  <text x="955" y="136" fill="url(#txt)" font-family="Microsoft YaHei, SimHei, sans-serif" font-size="94" font-weight="800" letter-spacing="16" text-anchor="middle" dominant-baseline="central">创新</text>
  <text x="1310" y="136" fill="url(#txt)" font-family="Microsoft YaHei, SimHei, sans-serif" font-size="94" font-weight="800" letter-spacing="16" text-anchor="middle" dominant-baseline="central">唯实</text>
</svg>`, 1536, 256, 'sign_stadium_motto.png');

// 2C. Huiyuan Building silver-white facade lettering: "慧   源   楼" (Video 00:59-01:00)
await svgToPng(`
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="256" viewBox="0 0 1024 256">
  <defs>
    <filter id="sh2" x="-10%" y="-10%" width="120%" height="130%">
      <feDropShadow dx="3" dy="5" stdDeviation="3" flood-color="#0d1b2a" flood-opacity="0.78"/>
    </filter>
  </defs>
  <text x="512" y="138" fill="#f2f6fb" filter="url(#sh2)"
        font-family="STKaiti, KaiTi, STSong, serif" font-size="148" font-weight="800"
        letter-spacing="110" text-anchor="middle" dominant-baseline="central">慧源楼</text>
</svg>`, 1024, 256, 'sign_huiyuan.png');

// 2D. Zhengqi Plaza dark burgundy polished granite monument tablet (Video 01:44-01:45)
const leftLines = [
  '天地有正气，杂然赋流形。下则为河岳，上则为日星。',
  '于人曰浩然，沛乎塞苍冥。皇路当清夷，含和吐明庭。',
  '时穷节乃见，一一垂丹青。在齐太史简，在晋董狐笔。',
  '在秦张良椎，在汉苏武节。为严将军头，为嵇侍中血。',
  '为张睢阳齿，为颜常山舌。或为辽东帽，清操厉冰雪。',
];
const rightLines = [
  '或为出师表，鬼神泣壮烈。或为渡江楫，慷慨吞胡羯。',
  '或为击贼笏，逆竖头破裂。是气所磅礴，凛烈万古存。',
  '当其贯日月，生死安足论。地维赖以立，天柱赖以尊。',
  '三纲实系命，道义为之根。嗟予遘阳九，隶也实不力。',
  '楚囚缨其冠，传车送穷北。鼎镬甘如饴，求之不可得。',
];
let tabletText = '';
leftLines.forEach((line, idx) => {
  tabletText += `<text x="72" y="${102 + idx * 44}" fill="#e6c36c" font-family="STSong, SimSun, serif" font-size="23" letter-spacing="1.5" opacity="0.92">${line}</text>`;
});
rightLines.forEach((line, idx) => {
  tabletText += `<text x="1420" y="${102 + idx * 44}" fill="#e6c36c" font-family="STSong, SimSun, serif" font-size="23" letter-spacing="1.5" opacity="0.92">${line}</text>`;
});

await svgToPng(`
<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="384" viewBox="0 0 2048 384">
  <defs>
    <linearGradient id="gran" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#3c1b18"/>
      <stop offset="50%" stop-color="#4c231e"/>
      <stop offset="100%" stop-color="#2e1311"/>
    </linearGradient>
    <linearGradient id="gtxt" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#fff0b0"/>
      <stop offset="55%" stop-color="#e5b84b"/>
      <stop offset="100%" stop-color="#b88424"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="2048" height="384" fill="url(#gran)"/>
  <!-- Subtle architectural vertical stone joints dividing 3 panels -->
  <line x1="684" y1="0" x2="684" y2="384" stroke="#220d0b" stroke-width="5"/>
  <line x1="1364" y1="0" x2="1364" y2="384" stroke="#220d0b" stroke-width="5"/>
  <rect x="36" y="34" width="620" height="316" fill="none" stroke="#c89a40" stroke-width="2" opacity="0.35"/>
  <rect x="1392" y="34" width="620" height="316" fill="none" stroke="#c89a40" stroke-width="2" opacity="0.35"/>
  ${tabletText}
  <!-- Center title -->
  <text x="1024" y="182" fill="url(#gtxt)" font-family="STKaiti, KaiTi, STXingkai, serif" font-size="96" font-weight="800" letter-spacing="16" text-anchor="middle" dominant-baseline="central">中华正气龙</text>
  <text x="1024" y="266" fill="#e2be69" font-family="Georgia, 'Times New Roman', serif" font-size="27" font-weight="700" letter-spacing="4" text-anchor="middle" dominant-baseline="central">CHINESE DRAGON OF RIGHTEOUSNESS</text>
</svg>`, 2048, 384, 'plinth_zhengqi_front.png');

console.log('All Blender signage & PBR plates ready!');
