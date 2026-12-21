// Compare two sets of in-engine captures. Nothing is fetched by the viewer.
// Use the same viewport aspect ratio, animation time and sequence on both runs.
import { readFile, writeFile } from 'node:fs/promises'
const river = 'https://commons.wikimedia.org/wiki/File:Dotonburi_River_Namba_Japan_by_Don_Ramey_Logan.jpg'
const walk = 'https://commons.wikimedia.org/wiki/File:Dotonburi_River_Walk_Namba_Japan_by_Don_Ramey_Logan.jpg'
const storefronts = 'https://commons.wikimedia.org/wiki/File:Dotonbori_at_night.JPG'
const bridge =
  'https://commons.wikimedia.org/wiki/File:View_of_Shinsaibashi-suji_Shopping_Street_from_Ebisubashi_Bridge.jpg'
const rails = process.argv.includes('--rails')
const detail = 'https://ebisubashi-magazine.com/en/ebisubashi-taiken-clean-2020/'
const station = process.argv.includes('--station')
const gondolas = process.argv.includes('--gondolas')
const tower = 'https://blog.osakanight.com/article/eid624.html'
const landmarks = rails
  ? [
      [
        '0,7.39,-5.91,1.16,-.56',
        'Bridge',
        'Stone, steel and light',
        'The curved cap has mineral speckles and recessed joints. The uprights now have rounded shoulders, inset bolts and individual feet.',
        detail,
        'Ebisubashi cleanup',
      ],
      [
        '0,7.39,5.92,2.07,-.52',
        'Opposite side',
        'The same materials under warmer signs',
        'The stone catches a different band of storefront light on this side of the bridge. Check the dark seam and the shadow along the paving.',
        detail,
        'Ebisubashi cleanup',
      ],
      [
        '.34,7.39,-6.33,.02,-.62',
        'Close-up',
        'Looking down from Ebisubashi',
        'Look for the blue, red and yellow reflections along the rounded edge. The reflections move with the camera in the walk.',
        detail,
        'Ebisubashi cleanup',
      ],
      [
        '11.76,3.69,15.14,-.16,.193',
        'Steps',
        'At the foot of the stairs',
        'Look at the return bends, steel collars, metal grain and the color coming off the storefronts.',
        river,
        'Dōtonbori River, Don Ramey Logan',
      ],
      [
        '8.61,3.03,30,-2.31,-.407',
        'Timber',
        'Timber grips over the canal',
        'Warm wood grain runs along the handrail. The darker posts have separate shoes, collars and metal fasteners.',
        walk,
        'River Walk, Don Ramey Logan',
      ],
      [
        '-8.61,3.03,29.14,.392,.121',
        'From the water',
        'Looking back at the span',
        'The railing picks up the surrounding city lights. The blue light stays under the bridge edge.',
        river,
        'Dōtonbori River, Don Ramey Logan',
      ],
    ]
  : [
      [
        '-8.41,3.03,-59,1.27,.31',
        'Upper floors',
        'Look above the lanterns',
        'The new bays have their own depth and floor spacing. Compare the arched windows on the left, the open rooftop sign frames and the steel staircase on the right.',
        walk,
        'River Walk, Don Ramey Logan',
      ],
      [
        '0,7.39,-6.29,0,-.25',
        'Canal',
        'Follow the railings towards the wheel',
        'The straight edges now widen into lookouts. You can see the timber beams and piles at the waterline, with different roof heights beyond the far bridge.',
        river,
        'Dōtonbori River, Don Ramey Logan',
      ],
      [
        '-9.42,3.03,-16,-.18,-.14',
        'Boardwalk',
        'Walk beside the water',
        'Compare the new deck boards, angled rails and slatted planter seats with the stone path one level above.',
        walk,
        'River Walk, Don Ramey Logan',
      ],
      [
        '19',
        'Shopfronts',
        'Along the upper path',
        'Look for the drain along the counters, menu stands, tactile paving, lattice lamps and seating by the steps.',
        storefronts,
        'Dōtonbori at night',
      ],
      [
        '18',
        'Bridge',
        'Continue straight across Ebisubashi',
        'The building at the end of the bridge now frames a walkable shopping street. This view faces south. The reference shows the north side, which has its own gate and curved roof.',
        bridge,
        'Shinsaibashi-suji from the bridge',
      ],
      [
        '0',
        'Landmarks',
        'Back towards Glico',
        'The landmarks keep their original places. Look under the advertising panels for maintenance walkways, then down to the waterline for the changes to the piers.',
        river,
        'Dōtonbori River, Don Ramey Logan',
      ],
    ]
const stationViews = [
  [
    '27',
    'Riverwalk',
    'Ebisu Tower from the opposite bank',
    'The broad angle frames the crown, Ebisubashi and a passing cruise boat. Both renders show the same point in the ride, 33 seconds in.',
  ],
  [
    '3',
    'Tower',
    'The centre of the wheel',
    'The new relief leans towards the river. Look for the shadows under Ebisu’s hands, the projecting lights and the space between the cross braces.',
  ],
  [
    '8.37,3.03,-52.4,-1.571,.575',
    'Station',
    'Boarding above the shop',
    'The lower cabins pass behind a bowed metal apron, transparent guard panels and an illuminated sign.',
  ],
  [
    '8.23,3.03,-56,-1.74,.116',
    'Quay',
    'A busier landing',
    'Watchers, photographers and small groups gather by the railings. The launch now steers closer to the landing.',
  ],
  [
    '8.37,3.03,-65,-1.56,.25',
    'Neighbours',
    'The sushi signs and the dessert shop',
    'Five separate light boxes sit above two air conditioners. The building next door has a pink advertisement with its own row of floodlights.',
  ],
  [
    '26',
    'Skyline',
    'Looking towards Ebisubashi',
    'Behind the signs, the stepped roofline follows the low sushi shop, the taller advertising wall and eight recessed balconies.',
  ],
].map((row) => [
  ...row,
  'https://blog.osakanight.com/img/ebisu_tower201801_06.jpg',
  'Toshinobu Hori, Osaka at Night',
])
const crossing = process.argv.includes('--bridge')
const engineering = 'https://www.kandoken.jp/pdf/H19_1.pdf#page=4'
const city = 'https://www.city.osaka.lg.jp/kensetsu/page/0000021695.html'
const night = 'https://www.cool3c.com/article/105183'
const canal = 'https://4travel.jp/dm_shisetsu/10005129'
const bridgeViews = [
  [
    '0',
    'Riverwalk',
    'Looking toward Ebisubashi',
    'Look for the red octopus beneath CHINTAI, the amber dining rooms under Asahi and the second row of railings on the bridge.',
    canal,
    '4travel',
  ],
  [
    '-7.62,3.03,25.5,1.69,.568',
    'Sign wall',
    'The lettering from across the canal',
    'The long sign crops have been replaced with full-size prints and drawn lettering. The red banner and the sculpted octopus sit in front of the screens.',
    night,
    'Cool3c',
  ],
  [
    '0,7.39,5.1,2.018,.36',
    'Glico',
    'From the middle of the bridge',
    'The Glico artwork is 1,774 pixels tall. Look at the castle, the runner’s shoes and the fine print on the silver can.',
    night,
    'Cool3c',
  ],
  [
    '-8.24,3.03,18.1,1.22,.355',
    'Corner',
    'Looking into the restaurant',
    'Three floors of diners sit behind real window openings under the curved Asahi display. The seats and signage are artistic interpretations.',
    night,
    'Cool3c',
  ],
  [
    '0,13,32,0,-.25',
    'Approach',
    'Where the stairs meet the ramps',
    'The outer path joins a landing on the left and curves up to plaza level on the right. The opposite ramp reverses the layout.',
    engineering,
    'Kansai Road Study Association, p. 4',
  ],
  [
    '0,32,12,0,-1.239',
    'Overhead',
    'The circular plaza',
    'Compare the paving spokes, central strip and curved outer walks with the completed bridge in the middle photograph on page four.',
    engineering,
    'Kansai Road Study Association, p. 4',
  ],
  [
    '0,3,19,0,.19',
    'River level',
    'Reading the name from the water',
    'The four characters follow the slope of the cladding. The old rectangular nameplate is gone.',
    city,
    'Osaka City',
  ],
  [
    '7.84,3.03,-19.5,-2.696,.16',
    'Reverse side',
    'From the other promenade',
    'Warm light grazes the outer panels here. The opposite side picks up cooler light from the billboards.',
    city,
    'Osaka City',
  ],
]
const standardViews = crossing
  ? bridgeViews
  : station
    ? stationViews
    : gondolas
      ? [
          [
            '8.37,3.03,-52.4,-1.571,.575',
            'Boarding level',
            'Circular gondolas above the entrance',
            'The yellow track now runs inside the line of the pods. The centre car has turned its bench towards the platform.',
            tower,
            'Osaka at Night',
          ],
          [
            '3',
            'Across the canal',
            'The view from the promenade',
            'The illuminated rings move with each cabin. The photograph that duplicated the boarding area halfway up the tower is gone.',
            tower,
            'Osaka at Night',
          ],
          [
            '-5.7,17.11,-46.2,-1.87,-.1',
            'Supports',
            'How the track carries the cabins',
            'Rollers attach to the inside edge of each pod. The cars pass between the supports as they round the lower bend.',
            tower,
            'Osaka at Night',
          ],
          [
            '8.13,3.03,-80.6,-2.51,.437',
            'Downriver',
            'The wheel against the skyline',
            'The new wheel carries 32 enclosed cabins. In the simulator, press H and select Follow a gondola to watch a group climb.',
            tower,
            'Osaka at Night',
          ],
        ]
      : landmarks
const facades = process.argv.includes('--facades')
const facadeViews = facades
  ? [
      [
        '0,7.39,-8.45,0,.18,67',
        'Ebisubashi',
        'Between the bridge and the Ferris wheel',
        'Look along both banks for the new rooflines, balconies and projecting bays.',
      ],
      [
        '-7.8,3.03,-32.4,1.998,.377,40',
        'Ramen',
        'Timber restaurant above the ramen shop',
        'Follow the tiled eaves and the hanging lanterns along the edge of the timber galleries.',
      ],
      [
        '-7.8,3.03,-22.2,1.195,.309,38',
        'Sushi',
        'Terraces above the sushi counter',
        'See how the planted terraces step back from the river. Each table and pendant sits behind its own railing.',
      ],
      [
        '-7.8,3.03,-29.7,1.126,.439,48',
        'Karaoke',
        'Window bays above the takoyaki stand',
        'The curved windows wrap around the seating booths. The light box on the end wall faces the river.',
      ],
      [
        '5.4,7.39,-7.35,-1.22,.37,46',
        'Arcade',
        'Rooms over the dining arcade',
        'The balcony screens and sliding shutters sit in front of the windows, behind the original illuminated signs.',
      ],
      [
        '7.8,3.03,-22.2,-1.237,.386,41',
        'Mini mart',
        'Offices above the 24-hour store',
        'Look through the window frames for a flight of stairs, desks, computer screens and ceiling lights.',
      ],
      [
        '5.1,10.3,-28.2,-1.161,.194,30',
        'Service alley',
        'The narrow building beside the wheel',
        'Trace the ventilation duct past the service balconies, condensers and pipes.',
      ],
      [
        '-7.5,3.03,-30.4,1.523,.286,65',
        'Lanterns',
        'The lantern promenade',
        'The upper floors change from a curved glass corner to garden terraces and a traditional timber frontage.',
      ],
      [
        '7.6,3.03,-24.8,-1.59,.295,68',
        'Wheel side',
        'The Ferris wheel bank',
        'The illuminated signs stand in front of rooms at several different depths.',
      ],
    ].map((row) => [...row, '', ''])
  : standardViews
const blocks = process.argv.includes('--blocks')
const blockViews = blocks
  ? [
      [
        '-8.1,3.03,68.5,2.061,.409,57',
        'Blue bridge',
        'Two buildings at the bend',
        'The same brick staircase used to appear on both buildings. Look for the change in the roofline and the depth of the rooms.',
      ],
      [
        '2,15.6,70.1,1.984,-.002,48',
        'Hotel',
        'Projecting guest rooms',
        'Compare the repeated stair landings with the metal window surrounds, curtain folds and partially lit rooms.',
      ],
      [
        '1.9,11.9,75.7,2.177,.017,45',
        'Games',
        'Inside the game centre',
        'The sawtooth windows turn toward the canal. Look behind the frames for rows of machines and stools.',
      ],
      [
        '-8.21,3.03,-83,2.068,.317,50',
        'Wheel quay',
        'Behind the signs opposite Ebisu Tower',
        'The service stair and restaurant have different silhouettes behind their original signs.',
      ],
      [
        '2.3,11.2,-62,1.206,.107,42',
        'Stair',
        'Around the steel spine',
        'Trace the outside rail past the doorways and along the front of each landing.',
      ],
      [
        '1.4,9.52,-80.07,1.828,.047,40',
        'Lanterns',
        'Under the kushikatsu sign',
        'Timber screens, suspended lanterns and dining tables share the narrow space below the sign.',
      ],
      [
        '7.6,3.03,19.31,-1.529,.442,59',
        'Sailboat',
        'Across from the Glico display',
        'Two different upper façades flank the sailboat. The original billboards still face the water.',
      ],
      [
        '-1.4,11.16,6.22,-1.98,.096,43',
        'Bistro',
        'Glass tower beside the bridge stairs',
        'The bay curves toward the river, with its own glass, rings of metal trim and warm lighting.',
      ],
      [
        '-.2,13.71,29.43,-1.205,.047,41',
        'Kitchen',
        'Above the takoyaki stand',
        'The kitchen windows sit behind pipes and projecting service decks.',
      ],
    ].map((row) => [...row, '', ''])
  : facadeViews
const quay = process.argv.includes('--quay')
const rows = quay
  ? [
      [
        '8.1,3.03,36.7,-1.917,0.399,55',
        'REGZA',
        'Four façades from one spot',
        'Start by the blue billboard and follow the skyline past the copper roofs to the glass lift.',
      ],
      [
        '-1.8,11.41,36.18,-1.984,0.021,42',
        'Café',
        'Circular windows in cast concrete',
        'Look past the brass rings at the reading lamps and shelving. Each room has a separate table.',
      ],
      [
        '-1.8,11.12,53.73,-1.197,0.069,44',
        'Tea house',
        'The curve of the eaves',
        'Copper canopies project beyond the balcony railings. You can see the hanging blinds, lanterns and guests behind them.',
      ],
      [
        '8.1,3.03,68.5,-1.258,0.476,55',
        'Promenade',
        'Looking back along the bank',
        'The blue office tower and brick dining hall rise beside the tea house. Look for the curved shaft and stepped roofline.',
      ],
      [
        '-0.75,13.27,52.26,-1.929,0.072,47',
        'Lift',
        'A glass lift above the canal',
        'The car is stopped at the third landing. Its steel frame and illuminated ceiling travel together in the live scene.',
      ],
      [
        '-2,11.25,72.61,-1.174,0.073,44',
        'Arches',
        'Green balconies and brick arches',
        'The bars of the fanlights meet the curved masonry behind the projecting balconies. The sign sits clear of the rails.',
      ],
      [
        '-8.15,3.03,51.31,1.98,0.408,48',
        'Grill',
        'A restaurant by the billboard',
        'The repeated apartment window has given way to a grill with twin exhaust stacks and a planted roof terrace.',
      ],
      [
        '1.94,10.5,63.18,1.217,0.096,46',
        'Awnings',
        'At table height',
        'Each griddle has a copper hood. Look through the glass for the cooks working behind the diners.',
      ],
      [
        '-8.05,3.03,-44.68,1.353,0.36,49',
        'Wheel bank',
        'Looking across from Ebisu Tower',
        'The purple curtains once repeated the view near the grill and the blue lift. Two tall rooms now overlook the canal.',
      ],
      [
        '2.44,11.15,-55.56,1.99,0.02,45',
        'Whisky bar',
        'Inside the patterned screens',
        'Wooden strips form the geometric screens. See how the rows of bottles sit behind the pendant lights and dining booths.',
      ],
    ].map((row) => [...row, '', ''])
  : blockViews
const group = quay ? 'quay' : blocks ? 'blocks' : facades ? 'facade' : null
if (process.argv.includes('--views')) {
  console.log(rows.map(([view]) => view).join(' '))
  process.exit(0)
}
const images = await Promise.all(
  rows.map(async ([view, ...meta]) => {
    const image = async (prefix) =>
      'data:image/jpeg;base64,' + (await readFile('progress/' + prefix + '-' + view + '.jpg', 'base64'))
    return [
      ...meta,
      await image(
        group
          ? group + 'Old'
          : crossing
            ? 'bridgeOld'
            : station
              ? 'oldTower'
              : gondolas
                ? 'oldpods'
                : rails
                  ? 'oldrail'
                  : 'original'
      ),
      await image(
        group
          ? group + 'New'
          : crossing
            ? 'bridgeNew'
            : station
              ? 'newTower'
              : gondolas
                ? 'pods'
                : rails
                  ? 'newrail'
                  : 'paired'
      ),
    ]
  })
)
if (crossing) {
  const jpeg = async (file) => 'data:image/jpeg;base64,' + (await readFile(file, 'base64'))
  images.unshift(
    [
      'River photo',
      'The original view along the promenade',
      'Use the runner and the tower to line up the two views. The signs are reconstructed from the river photograph by Sean Pavone. The trees, shopfronts and cruise boat differ.',
      '',
      'dotonburi.jpg',
      await jpeg('picture_assets/dotonburi.jpg'),
      images[0].at(-1),
      true,
    ],
    [
      'Bridge photo',
      'Looking back toward the bridge',
      'The restaurant wraps around the corner above the steps. The sim has fewer people, a different boat position and a convenience store beneath the runner. The camera positions are approximate.',
      '',
      'Osaka_Dotonbori_Ebisu_Bridge.jpg',
      await jpeg('picture_assets/Osaka_Dotonbori_Ebisu_Bridge.jpg'),
      await jpeg('progress/match--12.6,7.37,51,.565,.018,39.5.jpg'),
      true,
    ]
  )
}
const html = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Dōtonbori · ${group ? 'Canal buildings' : crossing ? 'Ebisubashi' : station || gondolas ? 'Ebisu Tower' : rails ? 'Railings' : 'Street comparison'}</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#090d15;color:#f8f4e9;font-family:system-ui,sans-serif}
main{max-width:min(1370px,148vh);width:94vw;margin:20px auto 36px}header,nav,.row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
header{justify-content:space-between;margin-bottom:14px}h1{font-size:clamp(20px,3vw,32px);margin:0;font-weight:540;letter-spacing:-.04em}
small{font-size:13px;color:#a2bbcc}nav{margin-bottom:16px;gap:6px}button{font:inherit;font-size:14px;border:1px solid #42475a;background:#171e2b;color:#edf2ff;padding:7px 14px;border-radius:20px;cursor:pointer}
button[aria-pressed=true]{background:#ffd597;color:#1c1720;border-color:#ffc374}button:hover{border-color:#ffd597}button:focus-visible,input:focus-visible{outline:3px solid #ffd597}
figure{position:relative;aspect-ratio:${group || crossing ? '8/5' : station ? '3/2' : gondolas ? '1060/662' : rails ? '940/564' : '900/553'};margin:0;background:#12131b;--p:50%}img{object-fit:cover;position:absolute;width:100%;height:100%;display:block}
#old{clip-path:inset(0 calc(100% - var(--p)) 0 0)}
i{position:absolute;top:0;bottom:0;left:var(--p);width:2px;background:white;box-shadow:0 0 6px #0009;pointer-events:none}
i:after{content:"↔";display:grid;place-items:center;position:absolute;top:50%;width:38px;height:38px;transform:translate(-50%,-50%);background:white;color:#15141c;font:24px system-ui;border-radius:50%;box-shadow:0 3px 10px #0007}
b{position:absolute;top:12px;left:12px;font:600 12px system-ui;letter-spacing:.06em;background:#070b12d9;border-radius:5px;padding:6px 9px}#right{right:12px;left:auto}
input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:ew-resize;margin:0;touch-action:pan-y}
figure:focus-within{outline:2px solid #ffd597}
.row{justify-content:space-between;margin-top:15px}h2{margin:0;font-size:19px;font-weight:550}
p{margin:6px 0;color:#b3c0d6;font-size:15px;line-height:1.55;max-width:87ch}a{color:#ffd597;font-size:14px;text-underline-offset:4px}
@media(max-width:650px){button{font-size:12px;padding:6px 10px}i:after{width:29px;height:29px;font-size:18px}b{font-size:10px;padding:4px}nav{margin:12px 0}}
</style>
<main><header><h1>Dōtonbori after dark</h1><small>Drag the divider or use the arrow keys to compare the two views.</small></header>
<nav aria-label="Camera views"></nav><figure><img id="now" alt="Updated simulation"><img id="old" alt="Previous simulation"><b id="left">BEFORE</b><b id="right">AFTER</b><i></i>
<input type="range" min="0" max="100" value="50" aria-label="Percentage of left image visible"></figure>
<section aria-live="polite"><div class="row"><h2></h2><a target="_blank" rel="noopener"></a></div><p></p></section></main>
<script>
const shots=${JSON.stringify(images)}
const $=s=>document.querySelector(s)
const slider=$('input')
function slide(){
  $('figure').style.setProperty('--p',slider.value+'%')
  $('#left').hidden=slider.value<21
  $('#right').hidden=slider.value>79
}
slider.oninput=slide
function choose(i){
  const [name,title,desc,href,credit,before,after,photo]=shots[i]
  $('#left').textContent=photo?'PHOTO':'BEFORE'
  $('#right').textContent=photo?'SIMULATION':'AFTER'
  $('#old').alt=photo?'Original photograph · '+credit:'Previous simulation'
  $('a').hidden=!href
  $('#now').src=after
  $('#old').src=before
  $('h2').textContent=title
  $('p').textContent=desc
  $('a').textContent='Reference photo · '+credit+' ↗'
  if(href)$('a').href=href
  document.querySelectorAll('button').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
  slider.value=50
  slide()
}
shots.forEach(([name],i)=>{
  const button=document.createElement('button')
  button.textContent=name
  button.onclick=()=>choose(i)
  $('nav').append(button)
})
choose(0)
</script></html>`
await writeFile(
  group
    ? 'progress/' + { quay: 'Quay', blocks: 'Blocks', facade: 'Facades' }[group] + '.html'
    : crossing
      ? 'progress/Bridge.html'
      : station
        ? 'progress/Tower.html'
        : gondolas
          ? 'progress/Gondolas.html'
          : rails
            ? 'progress/Railings.html'
            : 'progress/Compare.html',
  html
)
