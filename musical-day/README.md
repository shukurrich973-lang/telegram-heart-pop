# My Musical Day

A ~3.5 minute kids cartoon made entirely with code: Timmy's day from waking up to bedtime, with an original song (karaoke lyrics on screen).

- `music.py` synthesizes the instrumental track (`music.wav`, 120 BPM) with numpy.
- `cartoon.js` draws every scene on an HTML canvas; `renderFrame(t)` draws time `t`.
- `render.js` records frames with Playwright and encodes `my-musical-day.mp4` with ffmpeg.

```
python3 music.py
node render.js stills 14 30 44   # preview frames into stills/
node render.js video             # full MP4
```

Open `index.html?play` in a browser (served over http) and click to watch with music.
Font: Fredoka (SIL Open Font License).
