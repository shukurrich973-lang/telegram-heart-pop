// Usage:
//   node render.js stills 3 21 ...   -> stills/t<sec>.png for quick checks
//   node render.js video             -> my-musical-day.mp4 (24 fps, with music.wav)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const FPS = 24;
(async () => {
  const mode = process.argv[2] || 'stills';
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
  page.on('pageerror', e => { console.error('PAGE ERROR', e.message); process.exitCode = 1; });
  await page.goto('file://' + path.join(__dirname, 'index.html'));
  await page.evaluate(() => document.fonts.load('600 40px Fredoka'));
  await page.evaluate(() => document.fonts.ready);
  const frame = async (t, type) => {
    const url = await page.evaluate(([t, type]) => { renderFrame(t); return document.getElementById('c').toDataURL(type, 0.92); }, [t, type]);
    return Buffer.from(url.split(',')[1], 'base64');
  };
  if (mode === 'stills') {
    fs.mkdirSync(path.join(__dirname, 'stills'), { recursive: true });
    for (const s of process.argv.slice(3)) {
      fs.writeFileSync(path.join(__dirname, 'stills', `t${s}.png`), await frame(parseFloat(s), 'image/png'));
    }
  } else {
    const total = await page.evaluate(() => window.TOTAL);
    const out = path.join(__dirname, 'my-musical-day.mp4');
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-i', path.join(__dirname, 'music.wav'), '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
      '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const n = Math.round(total * FPS);
    for (let i = 0; i < n; i++) {
      const buf = await frame(i / FPS, 'image/jpeg');
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (i % 480 === 0) console.log(`frame ${i}/${n}`);
    }
    ff.stdin.end();
    await new Promise(r => ff.on('close', r));
    console.log('wrote', out);
  }
  await browser.close();
})();
