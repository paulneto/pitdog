# PitDog promo video

76-second walkthrough, 16:9 (`pitdog-promo.mp4`) and vertical 9:16 (`pitdog-promo-v.mp4`), plus `-share` copies.
Videos are not in git (see `.gitignore`); rebuild them from `source/`.

Every app shot is the real app: `capture.js` drives `app/index.html` in headless Chrome with the e2e harness's fake
clock and records frames per scene. `stage.html` is the film (a `render(t)` timeline at 1920×1080, or 1080×1920 with
`#v`), and `render.js` steps it frame by frame into ffmpeg. Music is synthesised: `music_styles.py countdown` is the
current track (`music.py` and `music_acoustic.py` are the earlier versions).

```bash
cd marketing/promo/source && npm i          # puppeteer-core; uses the installed Google Chrome
node capture.js racenow phonestop pitboard cc sync team lab debrief
node render.js full && V=1 node render.js full            # → video.mp4, video-v.mp4 (+ taps.json)
python3 music_styles.py countdown taps.json music.wav
ffmpeg -i video.mp4 -i music.wav -map 0:v -map 1:a -c:v copy -af loudnorm=I=-14:TP=-1 -c:a aac -b:a 256k -shortest ../pitdog-promo.mp4
```

Scenes (seconds): cold open 0–8 · logo 10 · Race now 14 · race day 22 · pit board 32 · command center 34 · team sync 46 ·
team & money 52 · Strategy Lab 58 · debrief 62 · skins 65 · outro 67–76. If you move a cut, move the hits in the music too.
