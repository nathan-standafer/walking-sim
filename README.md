# Dōtonbori after dark

A first-person Three.js walk along roughly 190 metres of Osaka’s Dōtonbori canal. Walk onto the river decks, cross Ebisubashi to the covered shopping streets, or step inside Tonbori Mart beneath the Glico sign.

![The opening view across the canal toward Ebisubashi and the illuminated signs](progress/bridgeNew-0.jpg)

## Start the walk

If you have the local export, open **`Dotonbori.html`** in a WebGL 2 browser with hardware acceleration enabled. It contains the renderer, photos, textures and models and works offline.

From a fresh checkout, run the following commands in the project directory. The tested environment used Node.js 24 and Chromium. The repository includes the waterfront meshes and lettering, so you can run the walk without installing Blender or Japanese fonts.

```sh
npm ci
npm run dev
```

**Fly the canal** — Open the [drone flight](http://localhost:5173/?view=drone), press **V** or tap the drone icon. The 68-second loop climbs over Ebisubashi, sweeps past the gondolas at Ebisu Tower and returns low over the water. Turn on sound with **M** to hear the boat pass beneath you.

![The drone approaching Ebisubashi with the river cruise below the Glico sign](progress/drone-2.jpg)

Drag or swipe to look around. In flight the camera eases back to its original heading. Press **Space** or tap pause to hover and hold the view while the city keeps moving. Tap the scene to bring the controls back. Press **V** or tap the drone icon again to return to where you left the walk.

**Walk the curved bridge** — Press **H** and choose [Curved river overlook](http://localhost:5173/?view=29) or [Billboard corner](http://localhost:5173/?view=30). From the overlook, face the Glico runner, then follow the rail to the left to reach the plaza. The other direction leads to a stair landing. Press **T** to see the approach on the guided walk.

**Three more pairs of buildings** — Press **H** for [Blue bridge](http://localhost:5173/?view=33), [Spiral stair](http://localhost:5173/?view=34) or [Sailboat corner](http://localhost:5173/?view=35). Look through the angled glass at the arcade players, follow the spiral stair past the kitchen windows or watch the diners in the curved bay.

**Between Ebisubashi and the wheel** — Press **H** for [Lantern terraces](http://localhost:5173/?view=31) or [Tower neighbours](http://localhost:5173/?view=32). Sidestep to see behind the railings and window frames, or hover on the drone route and look sideways at the upper floors.

**Explore the architecture** — Press **H** for [Canal façades](http://localhost:5173/?view=24). Stand by the railing and move sideways to see the recesses around the arched windows and fire stairs. The [Shinsaibashi-suji](http://localhost:5173/?view=22) and [Ebisubashi-suji](http://localhost:5173/?view=23) views face away from the river. Hold **W** to walk under either gate. Each approach extends about 35 metres beyond the bridge. The street continues as scenery past the walk limit. The side shops have window displays and remain closed to entry.

**Watch Ebisu Tower** — Press **4** to see the station across the river. Press **H** for [Tower riverwalk](http://localhost:5173/?view=28), [Tower panorama](http://localhost:5173/?view=27) or [Follow a gondola](http://localhost:5173/?view=26). The camera follows an occupied cabin from outside. Walk or drag to return to the lower promenade below the wheel.

**Follow the glass lift** — Press **H** and select [Glass lift](http://localhost:5173/?view=37). The car makes a round trip in 44 seconds. [Tea house](http://localhost:5173/?view=36) looks along the same four buildings from the other end. Choose [Striped awnings](http://localhost:5173/?view=38) or [Whisky bar](http://localhost:5173/?view=39) to see the two additions on the opposite bank.

**Watch the crowd** — Press **H** to choose [Bridge crossing](http://localhost:5173/?view=19), [Evening stroll](http://localhost:5173/?view=20) or [River cruise](http://localhost:5173/?view=21). Open the cruise link in a fresh tab to catch the boat as it passes. Changing viewpoints during a walk keeps the boat on its timeline. All 854 people have 3D bodies in the public build. The [optional local models](#prepare-three-people-for-close-views) replace three of them around Tonbori Mart.

Open [the river](http://localhost:5173/) or [the shop entrance](http://localhost:5173/?view=6). To try the store, press **6**, switch on sound with **M** and hold **W**. The doors slide apart, the chime plays, and the river sounds fade as you walk inside. Turn around between the shelves to see the canal through the glass.

For the restaurant row, start at the [takoyaki stand](http://localhost:5173/?view=10) and sidestep past the steaming griddles. Press **B** to cycle through nine shop windows, or use **H** to choose a specific one. On either bank, follow the narrow lane between the shop windows and the bridge stairs to continue beneath Ebisubashi at street level.

| Control | Action |
| --- | --- |
| W A S D | Walk and sidestep |
| Mouse drag | Look around |
| Double-click, then Esc | Capture or release the mouse |
| Arrow keys | Walk forward or back and turn |
| Shift | Walk faster |
| T | Start or stop the guided walk |
| V | Start the drone flight or return to the walk |
| Space | Hover or resume flying |
| M | Toggle ambient sound and footsteps |
| H | Show controls and viewpoints |
| B | Cycle through the nine shop views on both banks |
| F | Toggle fullscreen where supported |
| 1–5 | Jump to the Glico view, bridge, lanterns, Ferris wheel or riverside shops |
| 6–9 | Jump to the [entrance](progress/final-5.jpg), [checkout area](progress/final-6.jpg), [drinks aisle](progress/final-7.jpg) or [visitor by the rail](progress/final-8.jpg) |
| R | Return to the starting view |

On a touchscreen, drag on the left to walk and swipe on the right to look. Tap the question mark for viewpoints. Sound starts off. The guided walk crosses the bridge, visits Ebisu Tower and takes you into the store. Moving or dragging the camera gives you control again.

## How the scene was built

### Set the drone route

For an offline 20-second flight, see [Render the canal in Blender](tools/blender/README.md). The workflow rebuilds the simulator’s geometry in Cycles, animates the camera and pedestrians, and produces a synchronized comparison with Three.js. [After the Rain](tools/blender/README.md#after-the-rain) uses that scene for three shorter shots with a moving wake, wet paving and relit gondolas. It includes a local viewer for comparing the renders with the reference photos.

[One More](tools/blender/README.md#one-more) brings the camera down to eye level for six seconds on Ebisubashi. A friend records two dancers on a phone as you walk past. This local Blender shot combines three scanned people, a second camera for the phone display and a stereo mix timed to their steps. The cast files stay outside the game and Git.

[After Hours](tools/blender/README.md#after-hours) joins the canal approach, bridge and Ebisu Tower with a new crowd performance and two close-ups. The 23-second Blender film uses 38 motion-captured background performances and weathered surfaces. Open `progress/cinema/Review.html` after rendering to compare the original street take with both revisions.

[River Lights](tools/blender/README.md#river-lights) is a two-minute scenery preview at 864 × 486. It combines 12 new Blender camera passes with five earlier shots, following the canal under Ebisubashi, up to the gondolas and back along the opposite bank. Open `progress/river/Review.html` locally to jump between views.

[drone.js](src/drone.js) defines position in metres and camera heading and tilt in degrees at two-second intervals. A periodic cubic B-spline blends these control points, keeping the camera moving smoothly through both turns and the end of the loop. Heading winds through a full revolution. The camera banks by up to four degrees on turns, or stays level when reduced motion is enabled. [player.js](src/player.js) keeps the flight timer and look direction separate from the walking position and city clock.

To adjust framing, edit the nearby control points and render stills with the command below. The numbers are seconds into the flight. Run `npm test` to check clearance, speed and the loop after editing the route.

```sh
W=1440 H=810 npm run capture -- --drone 2 8 16 38
```

### Match the photographs at walking height

The photos in [picture_assets](picture_assets/) guided the skyline, bridge curvature, sign proportions and lantern spacing. The dimensions are estimates. The scene uses metres, with **Y** up, **Z** along the canal and **X** across it. The camera sits 1.68 metres above the current walking surface. The lower path, upper promenade and bridge deck are at 1.35, 2.01 and 5.71 metres above the water.

### Rebuild the illuminated signs

![The billboard wall and three dining floors viewed from Ebisubashi](progress/bridgeNew-29.jpg)

The old Glico panel stretched a crop roughly 150 pixels wide over nearly 11 metres. The [night photographs from the bridge](https://www.cool3c.com/article/105183) and [river views on 4travel](https://4travel.jp/dm_shisetsu/10005129) help check the proportions and light. The sim follows the advertising mix in the [local river photograph](picture_assets/dotonburi.jpg), with some creative substitutions. The artwork is reconstructed and the advertisements change over time.

- [city.js](src/city.js) places the displays. [builder.js](src/builder.js) loads five dedicated PNGs and the 3584 × 3584 sheet drawn by [billboard-art.mjs](tools/billboard-art.mjs). The new Glico print is 887 × 1774. The hanging banner has its own brackets and sits in front of the runner.
- [renderer.js](src/renderer.js) spaces the LED rows and cabinet seams in metres. Screen-space derivatives fade the rows when they become smaller than a pixel. Mipmaps and anisotropic filtering keep oblique views legible. The same displays appear in the water and the reflected views used for the railings.
- [corner.js](src/corner.js) bends the Asahi artwork around both corners and builds three dining floors with screens, pendant lights, chairs and animated diners. These upper floors are scenery. [octopus.js](src/octopus.js) sweeps eight tapered arms and places rings along the curves above the takoyaki stand.

To change a display, register it in the `displays` array in `builder.js`. Use a full print or specify the four source corners clockwise from the top left in `city.js`. Run `node tools/billboard-art.mjs` for the secondary signs and `npm run letters -- --type` for the 4096 × 4096 tenant lettering. The latter uses a 2048-unit design grid so the smaller signs and boat lettering keep their UVs.

### Six buildings between Ebisubashi and Ebisu Tower

[canal-buildings.js](src/canal-buildings.js) replaces six generic upper façades while keeping the ground-floor shops, signs and street layout. These are artistic interpretations designed to be seen from the water and promenade. The upper floors have no pedestrian access.

![Rounded karaoke windows, planted terraces and timber galleries opposite the wheel](progress/terraces-30.jpg)

| Above or beside | What to look for |
| --- | --- |
| Ramen shop | Tiled eaves, wood screens, lanterns and a dining room behind the gallery |
| Sushi counter | Four receding terraces, planters, pendant lights and a stocked back bar |
| Takoyaki stand | Karaoke booths behind a curved glass corner with a separate sign cabinet |
| Dining arcade | Balconies, folded curtains and sliding windows behind the illuminated signs |
| 24-hour mini mart | A two-flight staircase behind glass beside recessed offices, desks and blinds |
| Wheel station | A narrow service building with a bent metal duct, landing rails and condenser grilles |

![The balconies, office stairwell and the service wall beside the Ferris wheel](progress/terraces-31.jpg)

Each floor has separate geometry for the near frame, glass and objects behind it. The glass shader approximates reflections using each pane’s angle and the viewing direction. The restaurant seats use the same world coordinates for the furniture and animated figures. The shared geometry batches keep the small fixtures together by material.

### Six more buildings along the canal

[river-blocks.js](src/river-blocks.js) uses the same floor, window and furniture helpers to build three pairs around the existing billboards. The designs are interpretations of the district. You can see into the upper rooms from the walk or the drone. The arcade sits just beyond the end of the walking route at the blue bridge.

![The hotel and game centre above the blue bridge](progress/blocks-32.jpg)

| View from the opposite bank | First building | Second building |
| --- | --- | --- |
| [Blue bridge](progress/blocks-32.jpg) | Hotel rooms with staggered metal surrounds, curtains and reading lights | Angled glass bays reveal arcade cabinets, glowing screens and seated players |
| [Spiral stair](progress/blocks-33.jpg) | Brick kitchen wing with steel treads, landings and a curved handrail | Dining rooms above and below the kushikatsu sign, with timber screens and paper lanterns |
| [Sailboat corner](progress/blocks-34.jpg) | Bistro with a curved glass bay, copper trim and a roof cap | Kitchens behind recessed windows, service decks, exhaust duct and air conditioners |

The stair treads, rail posts and landings follow one helix. The bistro uses the same radius and angular subdivisions for its curved panes, trim and roof. Each arcade seat shares its position with the cabinet it faces. [crowd-motion.js](src/crowd-motion.js) moves the players’ heads and hands, and [renderer.js](src/renderer.js) animates the screens and shades the glazed brickwork.

### Four neighbours near REGZA and two restaurants across the river

[quayside.js](src/quayside.js) replaces another six sets of window images, including three façades that shared the same purple curtains and lamp. These upper floors are imagined interiors for viewing from outside. The ground-floor shops keep their existing entrances.

![Round café windows, copper eaves, the blue lift and brick arches along one bank](progress/quay-36.jpg)

| View | What to look for |
| --- | --- |
| [Tea house](progress/quay-35.jpg) | The café has deep circular openings cast into concrete panels. Curved copper eaves shade the tea house next door. |
| [Glass lift](progress/quay-36.jpg) | The illuminated cab moves beside recessed offices. The dining hall has brick arches, fanlights and green balconies. |
| [Striped awnings](progress/quay-37.jpg) | The fabric follows a curved frame with a scalloped edge. Each table has a griddle and a copper exhaust hood. |
| [Whisky bar](progress/quay-38.jpg) | A wooden lattice frames two double-height lounges with pendant lights, mezzanines and shelves of individual bottles. |

[builder.js](src/builder.js) collects the lift cabin and its lights in two moving meshes. Both follow the same eased motion between four stops. [main.js](src/main.js) positions them before the reflection passes and main render. The shaft, guide rails and landing doors stay fixed. The lift is visible from the walk and drone and has no ride controls.

### Give the waterfront physical depth

[The Blender script](tools/model.py) constructs the curved bridge structure, liferings, paper lanterns and sightseeing boat. It exports named, vertex-colored meshes to `public/models/river.glb`. Three.js reuses repeated objects through instancing and combines static geometry by material to reduce draw calls.

![The circular plaza, opposing curved walks and half-landings seen from above](progress/bridgeNew-0,32,12,0,-1.239.jpg)

[Osaka City](https://www.city.osaka.lg.jp/kensetsu/page/0000021695.html) gives the bridge width as 11 to 18 metres. The [overhead and side photographs of the completed crossing on page 4](https://www.kandoken.jp/pdf/H19_1.pdf#page=4) show the round plaza, radial paving and two curved approaches. The model uses an 18-metre circle joined to an 11-metre street. The outer slopes, stair landings and apron heights are estimates fitted to the sim’s existing promenades.

[bridge-layout.js](src/bridge-layout.js) supplies the boundaries and elevations to [bridge.js](src/bridge.js), the railing profiles, pedestrians and player movement. The two approaches use the same curve rotated by half a turn. Distance along that curve controls the stone joints, metal blades and the four characters on the illuminated fascia. [route.js](src/route.js) distinguishes crossing the bridge from walking under it using the current floor height. Movement is split into steps of at most 8 cm. If you change the plaza radius, update the Blender profile and the paving shader too, then run `npm run models` and `npm test`.

### Compare the streets with reference photographs

![Recessed windows, open steel stairs and sign frames across the canal](progress/updated-23.jpg)

| Reference | Change in the simulation |
| --- | --- |
| [Dōtonbori River Walk by Don Ramey Logan](https://commons.wikimedia.org/wiki/File:Dotonburi_River_Walk_Namba_Japan_by_Don_Ramey_Logan.jpg) | The earlier blocks shared the same frontage width. [architecture.js](src/architecture.js) offsets party walls independently of the shops and varies floor spacing, setbacks and roof heights. Eight façade styles include inset arches, glass bays, open restaurant balconies and exposed stair flights. |
| [Dōtonbori River by Don Ramey Logan](https://commons.wikimedia.org/wiki/File:Dotonburi_River_Namba_Japan_by_Don_Ramey_Logan.jpg) | The earlier riverside rail ran straight along the water. [waterfront.js](src/waterfront.js) adds 14 lookouts with angled ends, visible piles and crossbeams. Rooftop signs stand on braced frames with ladders, maintenance platforms and uplights. |
| [Dōtonbori at night](https://commons.wikimedia.org/wiki/File:Dotonbori_at_night.JPG) and [Tonbori River Walk](https://www.tonbori.jp/) | The upper promenade has lattice lamps, planter seats, tactile strips, drains, menu stands and projecting fabric awnings. The lower path has wet timber boards with seams and fasteners. |
| [View of Shinsaibashi-suji from Ebisubashi](https://commons.wikimedia.org/wiki/File:View_of_Shinsaibashi-suji_Shopping_Street_from_Ebisubashi_Bridge.jpg) and [Osaka tourism guide](https://osaka-info.jp/experience/en/osaka/spot/551) | The bridge once ended at walls. [arcades.js](src/arcades.js) now opens both ends into shopping streets with separate gates, curved and pitched canopies, suspended lights, directories and raised display cases. The restaurants and walkways underneath remain connected. |

The linked images are visual references. The new signs, street lengths, geometry and store layouts are artistic approximations. The game uses the original local artwork and a new [lettering sheet](public/textures/street.png). It makes no requests for the linked photographs.

To adjust the lookouts, edit `landings` in [route.js](src/route.js). Each triple gives the centre along the canal, half the straight section and how far it projects. Use even metres for the first two values to put the bends on rail posts. Both the deck mesh and the player boundary sample `quay()`. The arcade width and walk limit are in the same file.

![Shinsaibashi-suji gate at the north end of Ebisubashi](progress/updated-21.jpg)

### Inspect the bridge and river railings

Press **H** and choose [Bridge railing](http://localhost:5173/?view=25). Sidestep along the bridge to see the signs reflected in the rounded stone. The [Ebisubashi cleanup photographs](https://ebisubashi-magazine.com/en/ebisubashi-taiken-clean-2020/) and the [canal view](picture_assets/Osaka_Dotonbori_Ebisu_Bridge.jpg) guided the stone joints and flared metal uprights. Each side has a railing on the main plaza and another on the outer ramp.

![Granite cap with recessed joints above brushed metal uprights on Ebisubashi](progress/newrail-24.jpg)

[rails.js](src/rails.js) builds curved profiles, varies the tint by section and runs the wood grain along the promenade grips. The stair rails bend back on themselves at the lower landing. [rail-material.js](src/rail-material.js) renders each bank once at startup and samples those images according to the viewing angle and surface roughness. This keeps highlights moving as you walk. The rail reflections omit passing boats and people.

The CC0 textures are [Granite Tile 03](https://polyhaven.com/a/granite_tile_03) by Charlotte Baglioni, [Fine Grained Wood](https://polyhaven.com/a/fine_grained_wood) by Rob Tuytel and the normal and roughness maps from [Metal 010](https://ambientcg.com/view?id=Metal010) by ambientCG.

### Build the Ebisu Tower gondolas

![Four riders behind the curved glass of cabin 04](progress/pods-25.jpg)

The [station and night photographs by Toshi at Osaka at Night](https://blog.osakanight.com/article/eid624.html) and the [canal photograph](picture_assets/dotonbori-1024x682.jpg) show the round cabins outside the yellow rails. [Osaka’s tourism guide](https://osaka-info.jp/experience/en/osaka/spot/424) describes a 77.4-metre tower with 32 four-seat gondolas, a 180-degree turn and a 15-minute ride. The cabin dimensions, truss spacing, shop artwork and light sequence are artistic estimates.

[ebisu.js](src/ebisu.js) traces the two straight runs and semicircular ends by distance. The track sits inside that path. Each carrier follows the bend on four rollers while a level passenger compartment turns to face the platform and back towards the canal. [gondolas.js](src/gondolas.js) shares three meshes across the wheel for the painted shells, interiors and curved glazing. The windows sample the same storefront reflection as the railings. Each LED ring casts its changing colour onto the metal backing.

The 64 seated riders in [crowd-paths.js](src/crowd-paths.js) use the same transforms as their benches. Some pods run empty. The groups stay in place throughout the circuit and boarding is not simulated. The reference photos are linked for comparison and the wheel runs offline.

### Compare the station with the riverwalk photograph

![Ebisu Tower, the sushi shop and a passing launch](progress/newTower-27.jpg)

[Toshinobu Hori’s riverside photograph](https://blog.osakanight.com/img/ebisu_tower201801_06.jpg) guided the [Tower riverwalk](http://localhost:5173/?view=28) viewpoint. It uses a 92° vertical field of view. Choose another viewpoint to return to the usual walking lens. The [previous scene](progress/oldTower-27.jpg) and this capture use the same lens, position and simulation time. At 33 seconds the boat passes the station and the rings are green.

[fortune.js](src/fortune.js) samples the silhouette of an original Ebisu painting, shapes the face, fish, sack and robes on a mesh and turns the edges back to the mounting wall. The relief leans forward so the face stays visible from the walkway. Three lights illuminate it from below. The fish and sack are an original interpretation of the folk figure. The neighbouring pink billboard advertises a fictional sweet shop.

[station.js](src/station.js) builds the bowed metal panels, transparent rail, projecting marquee and canopy in front of the moving cars. [tower-block.js](src/tower-block.js) adds a ribbed wall, individually lit sushi signs, the billboard frame and a block of recessed balconies. The shop queue and onlookers add 42 people. The upper queue stays inside the station area, leaving a path along the shop windows.

### Reflect the neon and the passing boat

[renderer.js](src/renderer.js) renders the scene from mirrored cameras before drawing the player’s view. The river shader distorts its reflection with moving noise at several scales and a wake aligned with the boat’s heading. The launch follows a curve towards the tower landing in [route.js](src/route.js). The hull and seated passengers turn together. Warm reflections from the marquee stretch across the ripples as the viewing angle changes. The paving shader varies the reflections over stone, deck boards and wet patches. At the shopping street entrances, it moves the pavement reflection camera up to the bridge level.

Near the store, the floor reflection moves to the tile height. [store-light.js](src/store-light.js) adds a separate camera reflected across the front glass. Its clipping plane keeps the shop interior out of the reflected street view. The final pass adds contact shading near the shop and combines four scales of bloom. [main.js](src/main.js) adjusts render resolution as frame time changes.

### Build the shop windows on both banks

![A takoyaki stand with steaming griddles, overhead lighting and illuminated menus](progress/shop-9.jpg)

The scene has 61 furnished storefronts in addition to Tonbori Mart. That count includes scenery beyond the end railings. The trip photos establish the riverfront. The businesses, menus, room layouts and passages are artistic interpretations. The nine designs repeat with variations in signs, finishes, seating, stock and occupants.

| View | Interior | Capture |
| --- | --- | --- |
| [10](http://localhost:5173/?view=10) | Open takoyaki stand | [Griddles](progress/shop-9.jpg) |
| [11](http://localhost:5173/?view=11) | Sushi counter | [Sushi case](progress/shop-10.jpg) |
| [12](http://localhost:5173/?view=12) | Ramen bar | [Ticket machine](progress/shop-11.jpg) |
| [13](http://localhost:5173/?view=13) | Teppanyaki | [Table grills](progress/shop-12.jpg) |
| [14](http://localhost:5173/?view=14) | Izakaya | [Lanterns and sake](progress/shop-13.jpg) |
| [15](http://localhost:5173/?view=15) | Dining arcade | [Covered passage](progress/shop-14.jpg) |
| [16](http://localhost:5173/?view=16) | Bistro | [Table seating](progress/shop-15.jpg) |
| [17](http://localhost:5173/?view=17) | Mini mart | [Drinks and snacks](progress/shop-16.jpg) |
| [18](http://localhost:5173/?view=18) | Souvenirs | [Beckoning cats](progress/shop-17.jpg) |

1. **Open the ground floor.** [city.js](src/city.js) starts the building mass above the ceiling and passes each shop’s bank, centre and width to [river-shops.js](src/river-shops.js). The local X axis runs to the viewer’s right, Y points up from the floor and depth increases into the room. The rooms extend 4.9 to 9.8 metres behind the front.
2. **Separate the visible layers.** Windows, doors, counters, tables, lighting, shelves and cooking equipment have their own geometry. The old storefront artwork supplies selected signs and curtains. Kitchen details use textured walls. The room builder places chefs at workstations and anchors diners to the same coordinates used to build the stools. Their bodies animate independently of the furniture and cast soft contact shadows. Moving sideways reveals the space between these layers.
3. **Light the windows.** [shopfront.js](src/shopfront.js) shades wood, tile, steel, ceramics and brass. The glass uses a live reflection mirrored across the current bank. Animated noise creates wisps of steam. With sound on, the hiss of the nearest grill moves across the stereo field as you walk.
4. **Limit drawing work.** The opaque parts of each address share an indexed mesh. Put small props after the call to `room.coarse()` so their triangles drop out beyond 35 metres. The room, main furniture and lighting stay visible across the river. Glass and steam use separate shared batches.

To change a business, adjust the style selection in `buildRiverShops` and the matching viewpoint in [route.js](src/route.js). [venue-art.mjs](tools/venue-art.mjs) draws alternate shop signs, menus and price labels. Regenerate that sheet with `npm run letters -- --venues`. Check the room at an angle, then from the opposite bank and from the adjacent windows.

### Build a shop the player can enter

![The cashier, stocked shelves, drinks cases and polished floor of Tonbori Mart](progress/final-6.jpg)

Tonbori Mart is a fictional convenience store and the only shop with a walkable interior. Its merchandise is scenery. The other interiors are designed for viewing from the promenade.

1. **Open the building.** In [city.js](src/city.js) the block from Z 25 to 36 starts above the shop ceiling and skips the usual storefront panel. [store.js](src/store.js) fills that space with a floor, walls, ceiling, windows, checkout and fixtures.
2. **Connect the route.** [shop-layout.js](src/shop-layout.js) supplies shelf positions and dimensions to both the geometry and collision checks. The entrance is centred at X 15, Z 30.5. Each glass panel and its frame move together as the player approaches from either side.
3. **Stock the shelves.** [stock.js](src/stock.js) builds packets, cartons, bottles, cups and wrapped rice balls. It maps label regions from a shared texture onto their surfaces. A seeded random sequence varies spacing, stock levels and angles. The items retain their depth when viewed from the ends of the aisles.
4. **Add signs and sound.** [store-art.mjs](tools/store-art.mjs) draws the Japanese fascia, price tags, aisle markers and register display into one texture. [audio.js](src/audio.js) synthesizes the entry chime, refrigerator fan, footsteps and outdoor ambience with Web Audio.

To move a shelf, edit its row in `shelves` in `shop-layout.js`. The fields are X, Z, length, depth, facing direction and tray count. A facing direction of zero stocks both sides. Check the nearby hanging signs in `store.js`, walk around the ends and run the route and store tests below.

### Animate a crowd from 18 reusable people

![People crossing Ebisubashi in both directions](progress/crowd-18.jpg)

The [promenade and bridge](progress/crowd-19.jpg) have 97 walkers and 116 bystanders. The 61 storefronts contain 205 diners, 99 staff and 30 shoppers and arcade visitors. There are 24 [passengers](progress/crowd-20.jpg) on the cruiser. The shopping streets add 42 walkers and 18 people browsing the windows. The Ferris wheel carries 64 riders. There are three visitors at Tonbori Mart, 24 diners above the Asahi corner shop and 32 guests in the upstairs restaurants and karaoke rooms between the main bridge and the wheel. The second group of six buildings adds 22 diners, 6 cooks and 12 arcade players. The final group adds 56 diners and 4 cooks, bringing the total to 854.

1. **Prepare the bodies.** [crowd.py](tools/crowd.py) uses Blender to simplify the textured figures at three detail levels. It fits a 15-joint skeleton, smooths weights along connected surfaces and writes an embedded texture per character. For example, the commuter’s case shares a seam with his trousers in the source. Separating that seam lets the case follow the wrist while the thigh moves freely.
2. **Vary each appearance.** [crowd.js](src/crowd.js) seeds the cast, proportions, coat and trouser dyes, fabric patterns and timing. The material keeps the original texture detail under the dye. Each mesh and detail level shares a draw call. One floating-point texture holds the joint matrices for all actors, so reflected views get the same pose as the main camera.
3. **Set routes and actions.** [crowd-paths.js](src/crowd-paths.js) lays out continuous paths on each level. Walkers pass the player, keep space between shoulders and sometimes travel in pairs. [crowd-motion.js](src/crowd-motion.js) uses distance travelled to drive the hips, knees and ankles. The feet roll from heel to toe. Those with long skirts or coats stay at the railing or in shops. A separate seated pose follows the height of each stool or bench. The cruiser’s transform moves all passengers with the hull.
4. **Anchor small objects.** [crowd-props.js](src/crowd-props.js) positions camera phones, paper bags and chopsticks using the animated wrist and head transforms. Check both sides of a figure through a full stride or gesture when changing a grip. Some clothing is joined to the hands in the source models, so those characters use a smaller range of motion.

The walk uses procedural motion. Faces and hairstyles repeat at close range, and the paths use local sidesteps to avoid nearby pedestrians. Interior scenes are designed for viewing through the windows. Tonbori Mart remains the walkable shop.

### Prepare three people for close views

At startup or build time, [the Vite config](vite.config.js) checks for `public/models/visitors.glb`. When it is absent, [crowd.js](src/crowd.js) places three rigged figures from the included library at the same positions.

The optional figures shown below use textured [3DPEOPLE models](https://3dpeople.com/en/free-3dpeople/) prepared in Blender. No Higgsfield generation was used. If you have permission to adapt these assets, the optional Blender command under [Rebuild the art assets](#rebuild-the-art-assets) prepares the file. Restart Vite after adding or removing it.

| Model | Source | In-game behavior |
| --- | --- | --- |
| Camilo | Posed OBJ | Waves beside the rail while holding a phone |
| Juliette | Posed OBJ | Turns and tilts her head toward the drinks |
| Vivian | Rigged FBX | Looks toward the player and bows near the checkout |

[people.py](tools/people.py) poses Vivian’s arms with the supplied rig, bakes the pose, grounds each mesh at its soles and scales the figures in metres. It limits large color maps to 2K and exports the three named figures together in `public/models/visitors.glb`. The importer separates the transparent corneal shell so the runtime can hide it and preserve the visible iris.

[visitors.js](src/visitors.js) applies small movements around the wrist, neck and spine in the vertex shader. The same motion appears in reflected views. It shades the cashier’s uniform and badge over the original fabric folds and places a contact shadow beneath each shoe using vertices near the floor. The figures stay in place. To reposition them, edit `people` in `shop-layout.js`. If you move the cashier, update the greeting origin in `visitors.js` too.

## Visual review

An independent critic compared the [first render](progress/view-0.jpg), [second pass](progress/second--7.47,3.03,51,.465,.218.jpg) and [earlier street study](progress/updated-0.jpg) with [the reference photo](picture_assets/dotonburi.jpg). Adjustments included the camera angle, highlight brightness, reflection sampling, bridge lights and crowd placement. Review from the [bridge](progress/final-1.jpg), [lantern walk](progress/final-2.jpg), [tower](progress/final-3.jpg) and [shop promenade](progress/final-4.jpg) helped catch intersections hidden from the opening angle.

The shop review caught a register stand covering the screen, shelf signs in the wrong places, washed-out clothing and a heavy shadow between the shopper’s shoes. When reviewing changes, inspect the checkout at eye level and from the side, then walk back through the doors to check the moving glass and the view of the river.

The crowd review compared opposite sides of the bridge with [the Ebisubashi reference](picture_assets/Osaka_Dotonbori_Ebisu_Bridge.jpg). Frame-by-frame checks against the paving seams caught hand and shoe stretching, a half-cycle timing error and an overly bent stance. A useful regression view is the side-on crossing in the second shot of the crowd film.

## Test and export

Run `npm test` for the stairs, bridge, both arcade approaches, lookout railings, store fixtures, people, canal façades, glass lift, gondola motion and viewpoint checks. It checks the GLB rigs, stride continuity, paths and seats, and simulates the guided route at 10, 30, 60 and 120 frames per second.

With the dev server on port 5173, run these in a second terminal. Set `CHROME` to your Chromium executable if it is outside `/usr/bin/chromium`.

| Command | What it checks or produces |
| --- | --- |
| `npm run smoke` | Desktop, keyboard, guided walk, drone hover and return, sound and emulated touch controls |
| `node tools/check-store.mjs` | Three rigged visitors or the optional mesh triangle counts, door and glass alignment, entry and exit |
| `node tools/check-crowd.mjs` | Validate model batches, ten animated actions, shop occupancy and passenger positions relative to the boat |
| `node tools/check-fronts.mjs` | Render all 61 rooms, check geometry and detail switching, and cycle all nine shop views |
| `VIEWS=t,6,7,8,9 node tools/benchmark.mjs` | Frame times at a 1920 × 1080 viewport along the tour and at the store |
| `TAG=review W=1440 H=900 npm run capture -- 0 5 6 7 8` | River and store stills in `progress/`. Capture indices start at zero, so index 5 corresponds to key 6 |
| `npm run film -- --quay` | A 33-second flyby past the café, tea house, moving lift, brick arches, grill and whisky bar in `progress/Quay.mp4` |
| `npm run film -- --blocks` | A 30-second silent flyby of the hotel, arcade, spiral stair, lantern restaurant, bistro and kitchens in `progress/Blocks.mp4` |
| `npm run film -- --facades` | A 31-second silent flyby of the six upper façades in `progress/Facades.mp4` |
| `npm run film -- --drone` | One continuous 68-second flight in `progress/Drone.mp4` at 1600 × 900, 24 fps, without audio |
| `npm run film -- --bridge` | Silent 31-second preview of the billboards, octopus, plaza and curved paths in `progress/Bridge.mp4` |
| `npm run film -- --gondolas` | Silent 24-second tour of the station, turning bench and ascent in `progress/Gondolas.mp4` |
| `npm run film -- --rails` | Silent 18.5-second close-up tour of the bridge, stair rails and river decks in `progress/Railings.mp4` |
| `npm run film -- --streets` | Silent 33.5-second walkthrough of the decks, façades and both shopping streets in `progress/Streets.mp4` |
| `npm run film -- --crowd` | Silent 26-second crowd preview in `progress/Crowd.mp4`, including a camera inside the ramen bar |
| `npm run film` | Silent river walkthrough in `progress/Dotonbori.mp4` |
| `npm run film -- --store` | Silent store walkthrough in `progress/Tonbori-Mart.mp4` |
| `npm run film -- --shops` | Silent 37-second tour of the bridge lane and nine storefront types in `progress/River-Shops.mp4` |

To make a before-and-after slider, capture the original scene first, make the edits and capture again with the same viewport and time. The generated viewer works offline and links to the photo references. Reusing these tags replaces the previous comparison captures.

```sh
VIEWS=$(node tools/compare-streets.mjs --views)
TAG=original W=900 H=553 T=0 npm run capture -- $VIEWS
# Make the geometry changes before taking the second set.
TAG=paired W=900 H=553 T=0 npm run capture -- $VIEWS
node tools/compare-streets.mjs
# Open progress/Compare.html in a browser.
```

For the six railing comparisons, use `node tools/compare-streets.mjs --rails --views` to set `VIEWS`. Capture both sets at `W=940 H=564 T=0` with tags `oldrail` and `newrail`, then run `node tools/compare-streets.mjs --rails` to write `progress/Railings.html`.

For Ebisu Tower, set `VIEWS` with `node tools/compare-streets.mjs --gondolas --views` and capture at `W=1060 H=662 T=0` with tags `oldpods` and `pods`. Run `node tools/compare-streets.mjs --gondolas` to write `progress/Gondolas.html`. Capture indices 25 and 26 give the follow and panorama stills.

For the first six buildings, save the camera list using the updated comparison script. Use the same list with the previous scene (commit `4e91e73`) and the current scene. The output is a self-contained viewer at `progress/Facades.html` with six close-ups and three overviews.

```sh
VIEWS=$(node tools/compare-streets.mjs --facades --views)
# With the earlier scene running on port 5173
TAG=facadeOld W=1280 H=800 T=16 npm run capture -- $VIEWS
# With the updated scene running on the same port
TAG=facadeNew W=1280 H=800 T=16 npm run capture -- $VIEWS
node tools/compare-streets.mjs --facades
```

For the second group of six, repeat the capture with the following cameras and tags. Use the scene before the second group for the first capture and the updated scene for the second. Open `progress/Blocks.html` to compare all nine pairs offline.

```sh
VIEWS=$(node tools/compare-streets.mjs --blocks --views)
TAG=blocksOld W=1280 H=800 T=14 npm run capture -- $VIEWS
# After updating the scene
TAG=blocksNew W=1280 H=800 T=14 npm run capture -- $VIEWS
node tools/compare-streets.mjs --blocks
```

For the third group, save the ten camera positions from the current comparison script. Capture the earlier scene at commit `b0a730f`, then the updated scene. The matching frames show the lift stopped at the third landing in the new scene. Open `progress/Quay.html` for the interactive comparison.

```sh
VIEWS=$(node tools/compare-streets.mjs --quay --views)
TAG=quayOld W=1280 H=800 T=10 npm run capture -- $VIEWS
# After updating the scene
TAG=quayNew W=1280 H=800 T=10 npm run capture -- $VIEWS
node tools/compare-streets.mjs --quay
```

For the bridge comparison, use these eight fixed cameras. Save the first set with `TAG=bridgeOld` on the earlier scene and the second with `TAG=bridgeNew` on the updated scene. Keep the camera list from this revision for both runs. The viewer embeds these captures and two local photo comparisons in `progress/Bridge.html`. The elevated photo comparison uses a separate 39.5° camera and starts with the boat in view.

```sh
VIEWS=$(node tools/compare-streets.mjs --bridge --views)
TAG=bridgeOld T=9 W=1152 H=720 npm run capture -- $VIEWS
# After updating the scene
TAG=bridgeNew T=9 W=1152 H=720 npm run capture -- $VIEWS
TAG=match T=0 W=1152 H=720 node tools/capture.mjs -12.6,7.37,51,.565,.018,39.5
node tools/compare-streets.mjs --bridge
```

For the station comparison, run the following commands with the dev server running. Capture the earlier scene using the same camera settings and the tag `oldTower` before capturing the updated scene. The wide shot uses capture index 27, which corresponds to viewpoint 28 in the URL.

```sh
VIEWS=$(node tools/compare-streets.mjs --station --views)
W=1200 H=800 T=33 TAG=newTower npm run capture -- $VIEWS
node tools/compare-streets.mjs --station
npm run film -- --station
```

The slider opens from `progress/Tower.html` and the 23.5-second walkthrough is saved in `progress/Tower.mp4`.

Video capture uses GStreamer with JPEG decoding and x264 encoding. The local videos, temporary captures, `dist/` and standalone HTML are generated outputs. Git retains the source assets and selected review stills.

Use `npm run build` for a web build in `dist/`. For a single offline file, [the standalone packer](tools/standalone.mjs) runs after the build and embeds the JavaScript, CSS, textures and models. To build and check that file from the project root, run the following in a POSIX shell.

```sh
npm run standalone
BASE_URL="file://$PWD/Dotonbori.html" npm run smoke
BASE_URL="file://$PWD/Dotonbori.html" node tools/check-store.mjs
BASE_URL="file://$PWD/Dotonbori.html" node tools/check-fronts.mjs
BASE_URL="file://$PWD/Dotonbori.html" node tools/check-crowd.mjs
```

## Rebuild the art assets

- **Waterfront meshes** — `npm run models` runs Blender in the background and rewrites `public/models/river.glb`. The scripts were tested with Blender 5.2.
- **Lettering** — `npm run letters` uses Chromium and the host’s Japanese fonts to bake `type.png`, `retail.png` and `venues.png`. Run `node tools/street-art.mjs` to regenerate the gate lettering, shop and directory signs, rail banners and Ebisu Tower signs in `street.png`. Install Noto Sans CJK JP and Noto Serif CJK JP before regenerating them.
- **Image textures** — The built-in image generation tool supplied the main billboard prints and other source images, including the storefronts, kitchen walls, staff, menu photographs, product labels and posters. [The prompt log](tools/texture-prompts.md) records the filenames and prompts. If you regenerate a sheet, check its cell boundaries against the crop coordinates in the source. The tracked PNGs preserve the working layout. The old staff and pedestrian sheets are unused and omitted from the offline file.
- **Optional people** — Check the [3DPEOPLE terms](https://3dpeople.com/en/terms-and-conditions/) and obtain any required permissions before adapting the models. Obtain the three original ZIP packages separately. Place them outside the repository in one directory with `Juliette`, `Camilo` and `Vivian` in the respective filenames, preserving capitalization. Replace the final argument below with that directory.

```sh
blender -b -noaudio -t 4 --factory-startup --disable-autoexec --python-exit-code 1 --python tools/people.py -- /path/to/archives
```

### Rebuild the crowd library

The included `public/models/crowd.glb` is ready to use. The source people and embedded textures come from [Mint](https://mint.gg/free-3d-models/collection/people/realistic). Mint lists the individual downloads as CC0, including the [commuter](https://mint.gg/free-3d-models/japanese-businessman) and [sushi chef](https://mint.gg/free-3d-models/sushi-chef). [people.tsv](tools/people.tsv) records each internal name, Mint page slug and SHA-256 digest. The exporter checks the original bytes before rigging.

To regenerate the GLB from the project root, use a POSIX shell with curl and Blender 5.2 installed. This downloads the source GLBs into a temporary directory and replaces the generated library.

```sh
sources=$(mktemp -d)
while read -r name slug digest; do
  curl -fLsS "https://mint.gg/free-3d-models/download/$slug" -o "$sources/$slug.glb" || break
done < tools/people.tsv
blender -b -noaudio -t 4 --factory-startup --disable-autoexec --python-exit-code 1 --python tools/crowd.py -- "$sources"
npm test
```

Run `npm run standalone` again after changing any source file or asset to refresh the offline copy.

## Credits and sharing

The original photographs in `picture_assets` are unchanged and retain their credits, including the Sean Pavone credit in the metadata of `dotonburi.jpg`. The surrounding blocks, elevations, lighting and shop interior are artistic approximations.

The [MIT license](LICENSE) covers the project code. Photographs, third-party artwork and models retain their respective rights.

**Keep the optional character library and builds containing it private.** Section 4 of the [3DPEOPLE terms](https://3dpeople.com/en/terms-and-conditions/) requires written approval for alterations and for distributing extractable model data. Git ignores `public/models/visitors.glb`, but Vite will copy that file into `dist/` and the standalone HTML when present. Use a clean checkout to build without the optional data.
