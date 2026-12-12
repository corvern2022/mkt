// Generates channel profile (800x800) + banner (2560x1440) as PNG. Offline: world-atlas + d3-geo + Noto Sans KR.
import fs from 'fs';
import path from 'path';
import {feature} from 'topojson-client';
import {geoEqualEarth, geoPath, geoGraticule10} from 'd3-geo';
import {createRequire} from 'module';
const {chromium} = createRequire(import.meta.url)('playwright');

const here = path.dirname(new URL(import.meta.url).pathname);
const topo = JSON.parse(fs.readFileSync(path.join(here, '../node_modules/world-atlas/countries-110m.json')));
const countries = feature(topo, topo.objects.countries).features.filter((f) => f.id !== '010');
const HOT = new Set(['124', '036', '818', '496', '643', '304']); // Canada, Australia, Egypt, Mongolia, Russia, Greenland
const font = (w) => 'file://' + path.join(here, `../node_modules/@fontsource/noto-sans-kr/files/noto-sans-kr-korean-${w}-normal.woff2`);
const fontLatin = (w) => 'file://' + path.join(here, `../node_modules/@fontsource/noto-sans-kr/files/noto-sans-kr-latin-${w}-normal.woff2`);
const css = `
@font-face{font-family:K;font-weight:900;src:url(${font(900)}) format('woff2'),url(${fontLatin(900)}) format('woff2');}
@font-face{font-family:K;font-weight:500;src:url(${font(500)}) format('woff2'),url(${fontLatin(500)}) format('woff2');}
*{margin:0;padding:0}body{background:#E5E2DC;font-family:K,sans-serif}`;

function mapSvg(w, h, pad = 0) {
  const p = geoEqualEarth().fitExtent([[pad, pad], [w - pad, h - pad]], {type: 'Sphere'});
  const g = geoPath(p);
  const paths = countries
    .map((f) => `<path d="${g(f)}" fill="${HOT.has(String(f.id)) ? '#8A96A2' : '#F3EFE7'}"/>`)
    .join('');
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <path d="${g(geoGraticule10())}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1"/>
    <g style="filter:drop-shadow(0 2px 1px rgba(40,30,20,.25)) drop-shadow(0 10px 14px rgba(40,30,20,.18))">${paths}</g></svg>`;
}

const NAME = process.argv[2] || '왜 거기 살아?';
const TAG = process.argv[3] || '사람이 몰려 사는 땅, 아무도 안 사는 땅 — 지도로 푸는 세계의 이유';

const banner = `<html><head><style>${css}</style></head><body>
<div style="position:relative;width:2560px;height:1440px;overflow:hidden">
  <div style="position:absolute;inset:0;opacity:.9">${mapSvg(2560, 1440, 40)}</div>
  <div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:1546px;height:423px;display:flex;align-items:center;justify-content:center">
    <div style="background:#FBF9F5;border-radius:36px;padding:34px 64px 40px;text-align:center;box-shadow:0 18px 50px rgba(40,30,20,.28),0 3px 6px rgba(40,30,20,.2)">
      <div style="font-weight:900;font-size:120px;color:#2B2D33;letter-spacing:-3px;line-height:1.05">${NAME.replace('?', '<span style="color:#E63946">?</span>')}</div>
      <div style="font-weight:500;font-size:40px;color:#2B2D33;opacity:.75;margin-top:16px">${TAG}</div>
    </div>
  </div>
</div></body></html>`;

const profile = `<html><head><style>${css}</style></head><body>
<div style="position:relative;width:800px;height:800px;background:#E5E2DC;overflow:hidden;border-radius:0">
  <div style="position:absolute;inset:-120px -260px;opacity:.95">${mapSvg(1320, 1040, 0)}</div>
  <div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:430px;height:430px;border-radius:50%;background:#FBF9F5;
     box-shadow:0 16px 40px rgba(40,30,20,.3);display:flex;align-items:center;justify-content:center;flex-direction:column">
    <div style="font-weight:900;font-size:120px;color:#2B2D33;line-height:1">왜<span style="color:#E63946">?</span></div>
    <div style="font-weight:900;font-size:58px;color:#2B2D33;margin-top:8px">거기 살아</div>
  </div>
</div></body></html>`;

const out = path.join(here, 'out');
fs.mkdirSync(out, {recursive: true});
const b = await chromium.launch();
for (const [name, html, w, h] of [['banner_2560x1440.png', banner, 2560, 1440], ['profile_800x800.png', profile, 800, 800]]) {
  const f = path.join(out, name.replace('.png', '.html'));
  fs.writeFileSync(f, html);
  const pg = await b.newPage({viewport: {width: w, height: h}});
  await pg.goto('file://' + f);
  await pg.evaluate(() => document.fonts.ready);
  await pg.waitForTimeout(300);
  await pg.screenshot({path: path.join(out, name)});
  fs.unlinkSync(f);
}
await b.close();
console.log('ok', out);
