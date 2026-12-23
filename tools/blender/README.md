# Dōtonbori night flight

A 20-second Cycles shot, rendered at 1920 × 1080 and 24 fps. The camera starts 2.16 metres above the river, banks toward the Glico billboard, crosses the centre of Ebisubashi and turns back up toward the gondolas. The game and film share a city. The film has its own camera route and lighting.

## Watch or edit a local render

The export tools write to `progress/`. The video, packed scene and intermediate frames stay out of Git.

| File under `progress/` | Contents |
| --- | --- |
| `Dotonbori-Night-Flight.mp4` | Full-resolution film with synthesized stereo ambience |
| `Dotonbori-Night-Flight.webm` | VP9 and Opus version for browsers |
| `Dotonbori-Night-Flight-Silent.mp4` | Same picture as the MP4 without audio |
| `Blender-Comparison.html` | Offline comparison with a movable divider, frame slider and eight chapter stops |
| `flight/Dotonbori-Night-Flight.blend` | Editable scene with the textures packed into the file |

Open the packed scene in Blender 5.2. Use the timeline markers to jump between views and **F12** to check the final lights and water. The solid viewport is for layout. The camera is in collection `00`. The other numbered collections separate the river walk, buildings, interiors, signs, wheel, boat, crowd, plaza inlays and practical lights. The sound is mixed separately.

## Recreate the shot

Run commands from the repository root. This build used Blender 5.2.5, Node 24, Chromium and Python 3.13. Install the project's npm dependencies with `npm ci`. The final steps use Python 3.10+ with NumPy and OpenCV, plus GStreamer with `gst-launch-1.0`, `gst-discoverer-1.0`, the base, good, bad and ugly plugins, and libav. The Blender scripts use Blender's bundled NumPy.

Start `npm run dev` on localhost port 5173. In a second terminal run the following. Set `CHROME` if Chromium is installed somewhere other than `/usr/bin/chromium`.

```sh
node tools/blender/export.mjs
PACK=1 BLEND=Dotonbori-Night-Flight.blend blender -b -noaudio --factory-startup -t 10 \
  --python-exit-code 1 --python tools/blender/build.py
```

To check the framing first, render a few small previews. Keep them in their own folder.

```sh
SCENE=progress/flight/Dotonbori-Night-Flight.blend
W=960 SPP=3 FMT=JPEG TAG=preview FRAMES='1 119 214 330 475' \
  blender -b -noaudio -t 10 "$SCENE" --python-exit-code 1 --python tools/blender/render.py
```

For the full flight, render all 480 PNGs. The script writes each frame to a temporary name until Blender finishes it. If interrupted, repeat the command with `RESUME=1` to skip completed frames. The example uses CPU rendering and leaves some cores available. Adjust the thread count for your machine.

```sh
SCENE=progress/flight/Dotonbori-Night-Flight.blend
RESUME=1 blender -b -noaudio -t 10 "$SCENE" --python-exit-code 1 --python tools/blender/render.py
```

Use a Python environment with `numpy` and `opencv-python-headless` for the last steps. Allow about 5 GB for intermediate and finished files. Keep the dev server running for the comparison capture.

```sh
python3 tools/blender/sound.py
python3 tools/blender/finish.py
python3 tools/blender/encode.py --silent-copy
python3 tools/blender/encode.py --webm
node tools/blender/compare.mjs
```

For a changed shot, move the previous `progress/flight/frames` and `progress/flight/finished` directories aside first. Both resume steps assume existing frames belong to this shot. With a render in progress, `finish.py --follow` can process complete frames as they arrive. Use `encode.py --count 48` for a two-second test or `--frames progress/flight/frames` to encode the original Cycles exposures. The encoder decodes the result to check frame count, black frames and repeats.

## What transfers from Three.js

- [export.mjs](export.mjs) reads evaluated vertex buffers, indices, UVs, material selectors, instance transforms and skin matrices from the running app. It writes `city.bin`, `scene.json` and the character textures under `progress/flight/source`. The browser image is used only for the comparison.
- [build.py](build.py) converts the Y-up simulator coordinates into Blender's Z-up coordinates, recreates mesh material slots and keys the cruise, lift and gondolas. [people.py](people.py) bakes 125 walking paths into interpolated absolute shape keys sampled at 8 Hz. Boat and wheel passengers inherit the movement of their vehicles. Diners and stationary onlookers hold their poses. The optional local visitor models are omitted.
- [lighting.py](lighting.py) rebuilds the look in Cycles. Two moving noise fields break up glossy reflections. The wake is evaluated in the moving boat's coordinates. The pavement varies in roughness, with short-range occlusion under feet and posts. [details.py](details.py) adds the radial paving, hull lamps, lantern spill and light under the bridge. AgX and a bloom pass control the signs.
- [flight.py](flight.py) interpolates the position, heading, tilt, lens and bank, then keys the camera at 24 fps. The 36 mm sensor and animated focal length determine the matching vertical field of view in [compare.mjs](compare.mjs). Both rendered views share one video frame in the comparison, so scrubbing keeps them synchronized. Use `--capture-only` to collect the Three.js sequence early and `--reuse` to combine it later.
- The shot uses six samples per pixel with Cycles denoising and a 0.271-frame shutter. [finish.py](finish.py) uses motion estimates to reduce residual shimmer only where adjacent exposures agree. It limits the adjustment to five levels per channel. Every frame of the flight is rendered in Blender.
- [sound.py](sound.py) adapts the simulator's [procedural soundscape](../../src/audio.js) to the camera and cruise paths. It creates water, engine, traffic, footstep and crowd layers, plus a distant shop chime. No location recording or music is used.

The scene is a reconstruction of the game. It retains the game's proportions, sign artwork and simplified people. Distant shop interiors are reduced to keep the working set manageable. Window panes use a simplified transparent material, and the lighting uses placed lamps to suggest diffuse bounce. For slower high-sample experiments, set `SPP=32` and use a separate `TAG` directory.

## After the Rain

Open `progress/rain/Review.html` locally to compare each shot with a trip photograph or the first camera test. The compositions differ. The reference photos guide the scale, light and materials. Select **Play film** to watch all three shots with synthesized stereo sound, or **Play shot** for a single take. The MP4, WebM, individual clips, 4K PNGs and editable `After-the-Rain.blend` live beside the viewer. The viewer tries WebM first because hardware H.264 decoding failed in local Chromium. The MP4 played through with software decoding.

| Frames at 24 fps | Shot | What to look for |
| --- | --- | --- |
| 1–96 | The wake | The camera rises behind the yellow cruiser. A displaced mesh follows the hull, with waves, foam and reflections changing independently. |
| 97–192 | Ebisubashi | A sideways glide past pedestrians and umbrellas reveals the Glico sign reflected in the paving. |
| 193–288 | Ebisu Tower | The camera climbs past the entrance toward the lit relief and the pink rings on the moving cabins. |

The camera markers switch views at each cut. [rain_path.py](rain_path.py) defines the camera and microphone paths. [rain.py](rain.py) keys position, orientation, focal length and focus in Blender. Collections 10–15 contain the new cameras, mist, deck hardware, waves, bridge pedestrians and tower lighting. The wake in [rain_water.py](rain_water.py) uses procedural shape keys. [rain_cast.py](rain_cast.py) rigs 24 foreground walkers and 41 additional spectators. It checks spectator positions against the original cast and the walking paths, attaches nine umbrellas to moving hands and animates eight people taking photos. [rain_look.py](rain_look.py) controls the wet stone, lights and low mist. [rain_tower.py](rain_tower.py) lights the painted relief and the cabins separately.

### Build the three shots

First follow the export and build steps above through creation of `progress/flight/Dotonbori-Night-Flight.blend`. Keep its `source` directory for the joint transforms. There is no need to render the first film. If you already have the packed rain scene, you can go straight to rendering.

```sh
BASE=progress/flight/Dotonbori-Night-Flight.blend
SCOUT=1 TAG=scout FMT=JPEG W=960 SPP=2 FRAMES='48 144 288' \
  blender -b -noaudio -t 11 "$BASE" --python-exit-code 1 --python tools/blender/rain.py
MASTER=1 blender -b -noaudio -t 11 "$BASE" --python-exit-code 1 --python tools/blender/rain.py
```

The 4K stills use adaptive sampling, tiled rendering and a shorter shutter for clearer faces. The film uses a 0.49-frame shutter for natural motion blur. Use fresh output directories after changes to the scene or resolution. Resume only skips existing files.

```sh
SCENE=progress/rain/After-the-Rain.blend
HERO=1 RESUME=1 W=3840 SPP=24 TAG=stills FRAMES='56 144 280' \
  blender -b -noaudio -t 11 "$SCENE" --python-exit-code 1 --python tools/blender/render.py
RESUME=1 W=1920 SPP=6 TAG=frames FRAMES='1-288' \
  blender -b -noaudio -t 11 "$SCENE" --python-exit-code 1 --python tools/blender/render.py
```

The finishing pass processes each take separately so the denoiser cannot combine pixels across cuts. The sound mix changes with each camera and includes occasional drips, the hull wash, footsteps and the wheel motor. Each standalone clip uses its own four seconds of the mix with short fades at the ends.

```sh
python3 tools/blender/sound.py --rain
python3 tools/blender/finish.py --rain
python3 tools/blender/encode.py --rain
python3 tools/blender/encode.py --rain --webm
for take in 1 2 3; do
  python3 tools/blender/encode.py --take "$take"
  python3 tools/blender/encode.py --take "$take" --webm
done
cp tools/blender/review.html progress/rain/Review.html
```

Keep the review page in `progress/rain` so the relative links to `picture_assets`, the tests in `scout` and the stills in `stills` resolve. The packed Blender scene works on its own. The sound mix and finishing pass are external.

## One More

Open `progress/street/Review.html` to play the shot, step through it with the arrow keys or open a full-resolution frame. The local review also links to the live-action references. For the first camera test, the viewer expects `progress/street/streetSc/0001.jpg` from the original location scout. The movie plays independently in `One-More.mp4` or `One-More.webm`.

Use WebM in local Chromium. Hardware H.264 playback failed on this machine, including a constrained baseline test. Chromium played all 180 frames of the WebM with no drops and all 180 frames of the MP4 with software decoding. The optional `One-More-Silent.mp4` is the same picture without the stereo track.

A continuous six-second walk on Ebisubashi, rendered in Cycles at 1920 × 1080 and 30 fps. The camera starts behind a woman recording her friends. A commuter crosses the right edge, the focus shifts from the phone to the performers and the camera moves in for a closer two-shot. The phone plays a second view from its rear lens at ten updates per second.

The critic checked the framing against [a night walk on Ebisubashi](https://www.youtube.com/watch?v=DGifjdRnhxg), [the signs from the canal](https://www.pexels.com/video/bustling-nightlife-in-osaka-s-dotonbori-district-31923752/) and [pedestrian traffic in Dōtonbori](https://www.pexels.com/video/vibrant-nightlife-in-osaka-s-dotonbori-district-37420441/). Near pedestrians briefly obscure the scene in those walks. A wide test kept the whole sign visible, but the performers were too small to read. The chosen move holds the landmark at the start and gives the faces more space at the end. The staged dance leaves more room between people than in the street footage.

### Prepare the cast

Start with the packed `progress/rain/After-the-Rain.blend` from the preceding section. Put the original downloads in `progress/street/cast/`. Keep these archives, extracted assets and the resulting local Blender project together on your machine. Review the providers’ usage terms before sharing work. The repository contains the scripts, with the source models and generated renders excluded.

| Archive | What the shot uses |
| --- | --- |
| [30017_w_Vivian_Free.zip](https://3dpeople.com/en/free-3dpeople/) | The FBX rig and 8K colour and normal maps. Arm, finger, spine and head animation are keyed in bind space. The backpack follows the spine and the phone follows the hand. |
| [20376_m_Bruce_Free.zip](https://3dpeople.com/en/free-3dpeople/) | The full Alembic performance, starting at source frame 139. The separate clothing, skin and glasses follow the same floor adjustment during the turns. |
| [rp_aliyah_4d_004_dancing_Alembic.zip](https://4dpeople.com/samples/) | The captured surface and matching 2K colour sequence from frame 309. Each exposure has its own mesh and UVs. Vertex interpolation and deformation blur are off for this actor. |

### Render the shot

The scripts use the same Blender and encoding dependencies as the flight. Run these commands from the project root in a POSIX shell. The optional motion check writes `motion.npy` and reports the fitted shoe heights. Blender's FBX importer can change the scene frame rate, so `street.py` restores 30 fps after the import to keep the two caches and the image sequence synchronized.

```sh
SCENE=progress/rain/After-the-Rain.blend
python3 tools/blender/street_assets.py cast
blender -b -noaudio --factory-startup --python-exit-code 1 --python tools/blender/street_motion.py
PHONE=1 FMT=JPEG W=112 H=224 SPP=3 TAG=lens FRAMES="$(seq 1 3 79)" \
  blender -b -noaudio -t 11 "$SCENE" --python-exit-code 1 --python tools/blender/street.py
python3 tools/blender/street_assets.py viewfinder
MASTER=1 blender -b -noaudio -t 11 "$SCENE" --python-exit-code 1 --python tools/blender/street.py
RESUME=1 W=1920 SPP=6 TAG=frames FRAMES='1-180' \
  blender -b -noaudio -t 11 "$SCENE" --python-exit-code 1 --python tools/blender/street.py
python3 tools/blender/street_sound.py
python3 tools/blender/finish.py --street
python3 tools/blender/encode.py --street --silent-copy
python3 tools/blender/encode.py --street --webm
cp tools/blender/street.html progress/street/Review.html
```

The local `One-More.blend` depends on the adjacent `cast/` and `lens/` files. To change its camera, edit the scene, then render that file directly with `render.py`. Use fresh frame and finish directories when you change the take. Both passes skip completed frames when resuming.

Each output uses a distinct rendered exposure. The finishing pass uses neighboring frames to suppress shimmer before applying a mild contrast curve, corner falloff, highlight glow and grain. The original stereo mix places a beat near the dancers and layers wet steps, passing footfalls, crowd texture and drops at the railing. The two performance captures have different rhythms. The music follows the dominant pulse and adds offbeat accents. The reference videos supply no picture or sound to the film.

## Crossing

This version keeps the camera move, stereo mix and six-second duration of *One More*. Open `progress/crossing/Crowd-comparison.webm` locally to watch the original and the first crowd pass in sync. The later *After Hours* version also changes the surfaces and fixes the shirt on the pedestrian with the messenger bag.

[cmu_capture.py](cmu_capture.py) reads ten BVH takes and reconstructs the joint positions. [crossing_cast.py](crossing_cast.py) fits the motion to 38 background performers. Six walk through the shot and 32 shift their weight, talk, photograph the signs or look over a phone. The walkers use staggered phases, ground contacts and individual strides. The rail group includes seven replacements for people previously baked into the static mesh. [crossing_props.py](crossing_props.py) attaches the bags, glasses and phones to the moving people. The portrait camera updates at 15 Hz while the screen is visible.

The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. See the [CMU Graphics Lab database](https://mocap.cs.cmu.edu/) and the [BVH conversion by Bruce Hahne, mirrored by Shriinivas](https://github.com/Shriinivas/cmubvh/tree/3bc9c75c481ac6e622f3c378369b293d8de9be45).

Build from the saved *One More* scene with its cast directory and the original flight export in place. The download helper uses curl. Use Python with NumPy and OpenCV for finishing. The encoder and comparison scripts use the same GStreamer installation as the previous films.

```sh
python3 tools/blender/film_assets.py --motion
SCENE=progress/street/One-More.blend
PHONE=1 RESUME=1 FMT=JPEG W=112 H=224 SPP=3 TAG=lens FRAMES="$(seq 1 2 89)" \
  blender -b -noaudio -t 11 "$SCENE" --python-exit-code 1 --python tools/blender/crossing.py
MASTER=1 blender -b -noaudio -t 11 "$SCENE" --python-exit-code 1 --python tools/blender/crossing.py
RESUME=1 W=1920 SPP=6 TAG=frames FRAMES=1-180 \
  blender -b -noaudio -t 11 progress/crossing/Crossing.blend --python-exit-code 1 --python tools/blender/render.py
cp progress/street/canal.wav progress/crossing/canal.wav
python3 tools/blender/finish.py --crossing
python3 tools/blender/encode.py --crossing
python3 tools/blender/encode.py --crossing --webm
python3 tools/blender/compare_crossing.py
```

## After Hours

Open `progress/cinema/Review.html` locally for the 23-second film, chapter controls and comparisons. The version buttons preserve the current frame during the street shot. Use the frame buttons to check the blue shirt near frames 75, 117 and 159. `Ebisubashi.webm` and `Ebisubashi.mp4` play the finished street take with its original sound. `After-Hours.webm` and `After-Hours.mp4` contain the full edit and new stereo score.

The critic compared the crowd with [street footage in Dōtonbori](https://www.pexels.com/video/vibrant-nightlife-in-osaka-s-dotonbori-district-37420441/) and checked the setting against [a real canal view](https://www.pexels.com/video/bustling-nightlife-in-osaka-s-dotonbori-district-31923752/). The references informed the blocking and lighting. The spectators at the rail are still quieter than the people in the references. The close-ups and wide shots cover overlapping action from different angles.

| Film start | Angle | Blender camera | Source frames | Cycles samples |
| --- | --- | --- | --- | --- |
| 0 s | Wake | 01 Wake | 1–120 | 7 |
| 4 s | Rail | Rail | 1–75 | 8 |
| 6.5 s | Bridge | Overpass | 1–120 | 7 |
| 10.5 s | Stage | Ebisubashi • sidewalk | 1–180 | 8 |
| 16.5 s | Feet | Feet | 1–75 | 8 |
| 19 s | Tower | 03 Ebisu | 241–360 | 8 |

[cloth_fit.py](cloth_fit.py) splits the shirt sleeves at the scanned seam, adds inner panels and transfers the old skin weights to separate sleeve and torso weights. [weather.py](weather.py) varies mortar, stone grain, rain coverage through coat weight, scratches, runoff and glass reflections. The droplets sit on ray intersections with the real curved rail. Slotted drain covers and curled ginkgo leaves sit on the plaza. The boot close-up uses small ballistic droplets triggered at captured contacts. The CC0 maps come from Poly Haven’s [Granite Tile 04](https://polyhaven.com/a/granite_tile_04), [Concrete Floor Worn 02](https://polyhaven.com/a/concrete_floor_worn_02) and [Metal Plate 02](https://polyhaven.com/a/metal_plate_02).

[cinema.py](cinema.py) builds one multi-camera master at 30 fps. The cameras share a timeline, so choose a camera and its source range from the table above. Keep `progress/street/cast`, `progress/crossing/lens` and `progress/cinema/maps` in place for the external assets. The saved scene opens with the street camera active. The ordered 690-frame film is assembled by [cinema_edit.py](cinema_edit.py).

```sh
python3 tools/blender/film_assets.py --maps
MASTER=1 blender -b -noaudio -t 11 progress/crossing/Crossing.blend \
  --python-exit-code 1 --python tools/blender/cinema.py

render_angle() {
  ANGLE="$1" FRAMES="$2" SPP="$3" RESUME=1 FMT=PNG W=1920 \
    blender -b -noaudio -t 11 progress/cinema/After-Hours.blend \
    --python-exit-code 1 --python tools/blender/cinema.py
}
render_angle Wake 1-120 7
render_angle Rail 1-75 8
render_angle Bridge 1-120 7
render_angle Stage 1-180 8
render_angle Feet 1-75 8
render_angle Tower 241-360 8
python3 tools/blender/cinema_sound.py
python3 tools/blender/cinema_edit.py --finish --encode After-Hours Stage
python3 tools/blender/cinema_edit.py --encode Wake Rail Bridge Feet Tower --format webm
python3 tools/blender/compare_crossing.py --final
python3 tools/blender/webm_review.py
python3 tools/blender/cinema_sync.py
python3 tools/blender/cinema_review.py
```

The environment variables apply to each invocation. To test a lens before rendering, use `ANGLE=Rail FRAMES="1 35 75" PROOF=check W=960 FMT=JPEG SPP=5` with the same Blender command. This writes into `progress/cinema/check/Rail`. Use `RESUME=1` for an interrupted take. After a creative change, rerender the affected frames without that flag and run `cinema_edit.py --finish Rail --force` for the affected angle before re-encoding. Temporal cleanup stays within a cut. The stereo mix uses the earlier `progress/rain/canal.wav` and generates the performance, room reflections and close step sounds again. Keep the original `street` and `crossing` folders for comparison playback. The generated videos, Blender files, scan caches and maps remain local under ignored `progress/`.

### Playback and the 4K still

The local Chromium build had trouble seeking into the first 80 ms of the original Opus WebM. [webm_review.py](webm_review.py) preserves the VP9 video and muxes Vorbis sound from the stereo WAV. It also makes copies of the older shots for the player and leaves their originals intact. Run it after exporting any new WebM. Chromium on the render host played the full WebM with its defaults. For MP4 it needed software decoding.

For the optional 3840 × 2160 bridge still, run the commands below. The full-size compositor exceeded the 16 GB host’s available memory. [cinema_still.py](cinema_still.py) renders frame 57 of the wide shot at up to 16 samples per pixel with four overlapping render borders. The second command combines native-resolution tiles and grades the result. Move the existing `Bridge-00.png` through `Bridge-11.png` tiles to a fresh folder if you change the still, since the script resumes from complete tiles.

```sh
blender -b -noaudio -t 11 progress/cinema/After-Hours.blend \
  --python-exit-code 1 --python tools/blender/cinema_still.py
python3 tools/blender/cinema_still.py
python3 tools/blender/cinema_review.py
```

[cinema_sync.py](cinema_sync.py) checks both main exports and the standalone street take against the WAV files at nine points. On this host the AAC encoder introduced a consistent 1,600-sample delay, one frame at 30 fps. The script measures that offset, compensates it in a fresh encode of the audio, copies the H.264 video intact and verifies the result before installing it. It leaves an aligned MP4 alone.

## River Lights

Open `progress/river/Review.html` on the render machine to play the lower-resolution cut and jump among its 17 camera passes. The film runs exactly two minutes at 24 fps, with 2,880 exposures at 864 × 486. `River-Lights.webm` and `River-Lights.mp4` are the deliverables. `River-Lights.blend` contains the 12 new camera paths on the *After Hours* set. The full edit also draws from two previous films.

The flight follows the cruiser toward Ebisubashi, slips beneath the bridge, then follows the shop windows, rises alongside the wheel, turns near the eastern crossing and comes back on the other bank. The two dancers are background figures in wide shots only. The stereo track is an edit of the existing canal ambience in `flight/canal.wav` and `rain/canal.wav`.

| Start | Source | Camera or sequence |
| --- | --- | --- |
| 0:00 | New | Waterline reveal |
| 0:09 | After Hours | Wake |
| 0:14 | New | Riverfront restaurants |
| 0:21 | Night Flight | Glico bank |
| 0:26 | After Hours | Water beads and focus pull |
| 0:29 | After Hours | Wide bridge crossing |
| 0:34 | New | Under the span |
| 0:42 | New | Lantern walk |
| 0:50 | After Hours | Tower rise |
| 0:55 | New | Gondola flyby |
| 1:03 | New | High terrace descent |
| 1:12 | New | Turn above the eastern bend |
| 1:20 | New | Opposite bank |
| 1:28 | New | Return to the waterline |
| 1:37 | New | Overhead crossing |
| 1:44 | New | Westbound sweep |
| 1:52 | New | Receding reflections |

[river_path.py](river_path.py) defines the cut order, source frame numbers and cubic camera paths. The new cameras run on overlapping ranges of the existing city animation clock. Select the matching camera and frame range in the Blender text block `Flight notes` for an individual shot. The old 30 fps takes play frame for frame at 24 fps for a slower movement. The 24 fps *Night Flight* excerpt plays at its original pace. [river_edit.py](river_edit.py) scales the earlier films from their finished PNGs, grades the new frames, blends the audio and verifies the encoded video. It never denoises across a cut.

### Build the preview

Keep all dependencies of *After Hours* available, along with the original `flight/finished` and `cinema/finished` sequences. Run from the repository root. The preview limits some texture resolutions in memory, preserving the source files and the native meshes. The Blender master stores the full materials.

```sh
MASTER=1 blender -b -noaudio -t 11 progress/cinema/After-Hours.blend \
  --python-exit-code 1 --python tools/blender/river.py
DRAFT=1 W=864 SPP=3 FMT=PNG RESUME=1 PASS_NAME=frames \
  blender -b -noaudio -t 11 progress/river/River-Lights.blend \
  --python-exit-code 1 --python tools/blender/river.py
python3 tools/blender/river_edit.py
python3 tools/blender/river_review.py
```

For an isolated camera test, use `TAKES="Span Cabins" PROBE="0 .5 1" W=464 SPP=2 FMT=JPEG PASS_NAME=scout` with the same Blender command. To review a partial edit, run `python3 tools/blender/river_edit.py --until 14` once the opening renders are complete. The normal render skips complete frames with `RESUME=1`. For a revised take omit that flag, set `TAKES` to the camera key and regenerate the grade with `--force`. Keep the same output size within an edit.

### RX 580 preview test

On the local Linux Mint machine, Cycles detected only the Ryzen 5 5500. The [Blender 5.2 ProRender release](https://github.com/GPUOpen-LibrariesAndSDKs/RadeonProRenderBlenderAddon/releases/tag/v3.7.0) has a Windows binary only. The GPU benchmark used Blender’s built-in Eevee. The full Eevee test exhausted system RAM. The following measurements use a reduced scene with smaller textures and the close bridge crowd hidden, at 864 × 486. Timings include the first render in each eight-frame run and exclude loading the scene.

| Engine | Mean per frame | Observation |
| --- | ---: | --- |
| Cycles on CPU, 3 samples | 3.87 s | Usable reflections under the bridge |
| Eevee on RX 580, 8 samples | 13.63 s | Shadow pool overflow and colored bands |
| Eevee on RX 580, 4 samples with lighter shadows | 3.43 s | Colored bands still present and weaker water reflections |

These short runs measure different rendering methods at preview settings. The 120-second export uses CPU Cycles throughout the new shots. Do not enable `PROXY` or `EEVEE` for the production frames.
