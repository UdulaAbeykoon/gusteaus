# A Pinch of Paris · Gameplay capture

The main edit runs 28.8 seconds at 60 fps in two camera formats. It opens at the window, follows a continuous 20.4-second run from the rooftops through the window to the cutting board, then covers the soup, ladle and cream. The 14.4-second portrait edit starts on the slide and ends underwater.

Both use game geometry, animation, physics and interactions. The harness sends keyboard and pointer events through the same handlers used in play. The heart is a pointer stroke on the bowl. The input tracks live in `actions.mjs` and the source ranges live in `edit.mjs`. Source frames start at 1. Movie frame numbers start at 0.

| Main edit | Action |
| --- | --- |
| 0.00 s | Cart jump and sniff |
| 2.40 s | Snowy roof |
| 5.68 s | Gutter |
| 8.80 s | Swing |
| 10.73 s | Window |
| 12.58 s | Bite |
| 13.63 s | Palm |
| 15.72 s | Noses touch |
| 18.47 s | Take control |
| 19.08 s | Inside the hat |
| 21.87 s | First cut |
| 22.80 s | Tomato soup |
| 25.20 s | Ladle |
| 26.40 s | Draw the heart |

## Capture build

Run from the project directory with the Node dependencies installed, Chrome available to Playwright and FFmpeg on the path. The capture pipeline uses a local, temporary HTML bundle in `checks/reel`. It leaves the playable game and its performance settings intact. The build checks every injection point before substituting the film shaders.

The game advances by one fixed 1/60 s step per presented frame. The capture camera renders multiple off-axis views of that instant around a nine-blade aperture. Focus follows the character or dish. The views accumulate in linear light before highlight bloom, the film colour treatment and the game's motion effects. The cook camera follows the ladle, then settles above the bowl. A dense liquid mesh follows its rim. Portrait and landscape have independent projection and camera moves.

For a quick pass with sound, run the following commands. The first score build needs the acoustic notes under `checks/samples`. The sample loader verifies each note against `art/music/library.json`.

```sh
node tools/demo/build.mjs
node tools/demo/record.mjs phone px=450 tall rays=4 sound
node tools/demo/record.mjs stunt-low extra px=450 tall rays=6 sound
node tools/demo/check.mjs phone
node tools/samples.mjs
python3 -m venv checks/instruments
checks/instruments/bin/python -m pip install -r tools/score-requirements.txt
checks/instruments/bin/python tools/demo/waltz.py
checks/instruments/bin/python tools/demo/soundtrack.py phone
checks/instruments/bin/python tools/demo/short.py stunt-low --score
node tools/demo/short.mjs phone stunt-low fast
```

`scout.mjs` makes a filmstrip for individual shots. For example, with the capture build available, use the command below to view the wire, the window, the handoff and the cutaway.

```sh
PARIS_OUTPUT=checks/reel/cinema.html node tools/demo/scout.mjs frames bridge wide px=540 rays=8 select=420,523,815,1024
```

## Final files

The following commands re-record and replace the named demo outputs. Each take is encoded separately as 10-bit 4:4:4 H.264. A take can be re-rendered in isolation, for example with `only=fire,serve,heart`. Use a complete pass for synchronized sound.

```sh
node tools/demo/record.mjs scope px=1440 rays=36 closeup=59
node tools/demo/record.mjs portrait px=1440 rays=36 closeup=59 tall
node tools/demo/record.mjs stunt extra px=1440 rays=36 closeup=59 tall sound
checks/instruments/bin/python tools/demo/short.py stunt
node tools/demo/export.mjs scope
node tools/demo/export.mjs portrait
node tools/demo/short.mjs portrait stunt sprint
node tools/demo/short.mjs portrait stunt sprint-native large
```

Final files live under `Demo`. All three 1440p masters have 1080p sharing copies. Each sharing copy is encoded directly from the same shots as the corresponding master. Delivery is SDR Rec. 709, H.264, 60 fps, fast start, stereo AAC at 48 kHz. Each cover comes directly from its respective camera.

The checker decodes the whole film, compares frame counts against the edit, tests for duplicate and blank frames and checks duration, aspect ratio, video encoding and the audio stream. It also records the largest changes in camera angle and picture brightness for review. With FFmpeg's libvmaf available, append `measure` to either export for a sampled quality comparison against the underlying capture. Use `measure-only` to compare an existing export without re-encoding.

## Sound

*Au vol* is a new 24-bar waltz at 150 BPM. Each bar covers 72 frames. Its 12-bar reprise is re-performed for the short cut. `waltz.py` writes the MIDI score and acoustic parts. The game sample library credits Versilian Studios and FreePats for CC0 instrument notes. The mix combines the live game soundscape with custom movement, cloth, board, pan and water sounds. All music and effects are generated locally. No audio, footage or text overlays from the reference videos enter the edit.
