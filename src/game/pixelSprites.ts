import type { AnimalKind, Season, WorldMapId } from './types';

type Palette = Record<string, string>;

const spriteCache = new Map<string, HTMLCanvasElement>();

const farmAtlasCanvases = new Map<string, HTMLCanvasElement>();
const farmAtlasRegions = new Map<string, { x: number; y: number; width: number; height: number }>();
let farmAtlasImage: HTMLImageElement | null = null;
let farmAtlasReady = false;

function getFarmAtlasSprite(
  key: string,
  x: number,
  y: number,
  width: number,
  height: number
): HTMLCanvasElement | null {
  let canvas = farmAtlasCanvases.get(key);
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d')!.imageSmoothingEnabled = false;
    farmAtlasCanvases.set(key, canvas);
    farmAtlasRegions.set(key, { x, y, width, height });
  }
  if (!farmAtlasImage) {
    farmAtlasImage = new Image();
    farmAtlasImage.onload = () => {
      farmAtlasReady = true;
      farmAtlasRegions.forEach((region, regionKey) => {
        const target = farmAtlasCanvases.get(regionKey);
        const context = target?.getContext('2d');
        if (target && context) {
          context.imageSmoothingEnabled = false;
          context.clearRect(0, 0, target.width, target.height);
          context.drawImage(
            farmAtlasImage!,
            region.x, region.y, region.width, region.height,
            0, 0, target.width, target.height
          );
        }
      });
    };
    farmAtlasImage.onerror = () => {
      farmAtlasImage = null;
    };
    farmAtlasImage.src = '/assets/farm-sprite-atlas.svg';
  } else if (farmAtlasReady) {
    const region = farmAtlasRegions.get(key);
    const context = canvas.getContext('2d');
    if (region && context && canvas.dataset.atlasDrawn !== 'true') {
      context.imageSmoothingEnabled = false;
      context.drawImage(
        farmAtlasImage,
        region.x, region.y, region.width, region.height,
        0, 0, canvas.width, canvas.height
      );
      canvas.dataset.atlasDrawn = 'true';
    }
  }
  return farmAtlasReady ? canvas : null;
}

function makeSprite(key: string, rows: string[], palette: Palette): HTMLCanvasElement {
  const existing = spriteCache.get(key);
  if (existing) return existing;

  const h = rows.length;
  const w = rows[0]?.length || 16;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  for (let y = 0; y < h; y++) {
    const row = rows[y];
    for (let x = 0; x < w; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
  }

  spriteCache.set(key, canvas);
  return canvas;
}

const SEASON_GRASS_PALETTES: Record<Season, Palette> = {
  spring: { a: '#6ab04c', b: '#78c257', c: '#56973c', d: '#95d66b', f: '#ff9ec4', g: '#fff1a8' },
  summer: { a: '#4f9d3a', b: '#5fb446', c: '#3f832d', d: '#7ad05c', f: '#ffd166', g: '#ffffff' },
  autumn: { a: '#b67d38', b: '#c88c42', c: '#96642a', d: '#dda452', f: '#d9534f', g: '#f4c55b' },
  winter: { a: '#dcebf7', b: '#edf5fc', c: '#b8d2e8', d: '#ffffff', f: '#94b8d7', g: '#cbe0f2' },
};

const BIOME_GRASS_PALETTES: Record<WorldMapId, Record<Season, Palette>> = {
  meadow: SEASON_GRASS_PALETTES,
  whisperwood: {
    spring: { a: '#477b43', b: '#5b9650', c: '#315e36', d: '#83b86a', f: '#d9a5d8', g: '#e7e7a2' },
    summer: { a: '#386d3d', b: '#4c8747', c: '#285637', d: '#72a95d', f: '#e3c56c', g: '#f4e6a2' },
    autumn: { a: '#78633c', b: '#947547', c: '#594a32', d: '#b18d55', f: '#d17b56', g: '#e4bd6c' },
    winter: { a: '#a9c2b8', b: '#c2d8cd', c: '#7f9f98', d: '#e3eee5', f: '#9db8b2', g: '#d2e3d7' },
  },
  moonlake: {
    spring: { a: '#609d83', b: '#7bb99a', c: '#477e78', d: '#a0d2ae', f: '#e9c5d9', g: '#fff0bb' },
    summer: { a: '#4d927e', b: '#69ad99', c: '#39766f', d: '#91c9a7', f: '#f2d27b', g: '#fff1bd' },
    autumn: { a: '#8d9870', b: '#aeb27d', c: '#687e68', d: '#c6c58e', f: '#dc9b7b', g: '#f1d19a' },
    winter: { a: '#a9c9d4', b: '#c9e0e5', c: '#7da8ba', d: '#e9f4f2', f: '#a6c7d8', g: '#e3f0ee' },
  },
  goldenfield: {
    spring: { a: '#9cb45a', b: '#b8c96c', c: '#758b43', d: '#d1d889', f: '#e8a0a0', g: '#fff0b0' },
    summer: { a: '#9eaa49', b: '#c0bf5a', c: '#777f36', d: '#d8d078', f: '#f1c15d', g: '#fff0a0' },
    autumn: { a: '#b17b35', b: '#d19a42', c: '#89552b', d: '#e7b75a', f: '#c95c38', g: '#f6d17b' },
    winter: { a: '#c5c6b2', b: '#dedcc8', c: '#9b9e91', d: '#f2eee0', f: '#c4c7b7', g: '#e9e4d4' },
  },
  frostpeak: {
    spring: { a: '#83a9a0', b: '#a5c8b8', c: '#638c8a', d: '#c3dfca', f: '#e7c8dc', g: '#fff5d6' },
    summer: { a: '#719b91', b: '#8fb9a7', c: '#527d7a', d: '#b2d2b9', f: '#f2d88b', g: '#fff4ce' },
    autumn: { a: '#9b9c82', b: '#b7b59a', c: '#777d70', d: '#d1c7a2', f: '#d69a7b', g: '#eee0b3' },
    winter: { a: '#c4dce8', b: '#e0eff5', c: '#9abbd0', d: '#ffffff', f: '#a9d0e6', g: '#f3fbff' },
  },
  suncoast: {
    spring: { a: '#9ebd68', b: '#bfd47b', c: '#71934d', d: '#d5df8d', f: '#f7b2a0', g: '#fff0b7' },
    summer: { a: '#b3b85c', b: '#d1ce70', c: '#818d43', d: '#e5df8a', f: '#ffcf78', g: '#fff4b8' },
    autumn: { a: '#b9a05a', b: '#d4b56c', c: '#927d45', d: '#e7ca82', f: '#e58a63', g: '#f7df9c' },
    winter: { a: '#b8d1cb', b: '#d7e7df', c: '#8eafa8', d: '#f1f7e8', f: '#a8d5d4', g: '#e8f5e8' },
  },
};

const BIOME_PATH_PALETTES: Record<WorldMapId, Palette> = {
  meadow: { a: '#cfa772', b: '#dfba85', c: '#b38b59', d: '#9c7749' },
  whisperwood: { a: '#8d7952', b: '#aa9566', c: '#6e6247', d: '#554a38' },
  moonlake: { a: '#9cb6b0', b: '#c4d4c8', c: '#718e8c', d: '#587477' },
  goldenfield: { a: '#b98243', b: '#e0ad5d', c: '#95602e', d: '#754a27' },
  frostpeak: { a: '#b6cbd6', b: '#e5f0f2', c: '#8da8b7', d: '#6d8799' },
  suncoast: { a: '#d6b875', b: '#f0d89a', c: '#b69558', d: '#947344' },
};

const BIOME_WATER_PALETTES: Record<WorldMapId, Palette> = {
  meadow: { a: '#3d8bc9', b: '#7cc2f2', c: '#2d6fa6' },
  whisperwood: { a: '#315f65', b: '#75a89a', c: '#21474e' },
  moonlake: { a: '#327ca9', b: '#9de0ef', c: '#245b86' },
  goldenfield: { a: '#477f8c', b: '#a7c9b3', c: '#315d70' },
  frostpeak: { a: '#8abbd4', b: '#e8fbff', c: '#5e93b5' },
  suncoast: { a: '#239c9a', b: '#8ce0d1', c: '#16757e' },
};

export function getGrassTileSprite(season: Season, variant: number, biome: WorldMapId = 'meadow'): HTMLCanvasElement {
  const pal = BIOME_GRASS_PALETTES[biome][season];
  const v = variant % 4;
  if (v === 0) {
    return makeSprite(
      `grass_${biome}_${season}_0`,
      [
        'aaaaaaaaaaaaaaaa',
        'abaaaaaaabaaaaaa',
        'aaacaaaaaaaabaaa',
        'aaaaaaaaaaaaaaaa',
        'aaaaabaaaaaacaaa',
        'aaadaaaaaaaaaaaa',
        'aaaaaaaaabaaaaaa',
        'aacaaaaaaaaaaaaa',
        'aaaaaaabaaaaabaa',
        'abaaaaaaaaaaaaaa',
        'aaaaacaaaaadaaaa',
        'aaaaaaaaaaaaaaaa',
        'aaabaaaaaaacaaaa',
        'aaaaaaaaabaaaaaa',
        'aaaaadaaaaaaaaaa',
        'aaaaaaaaaaaaaaaa',
      ],
      pal
    );
  }
  if (v === 1) {
    return makeSprite(
      `grass_${biome}_${season}_1`,
      [
        'aaaaaaaaaaaaaaaa',
        'aaadaaaaaabaaaaa',
        'aaabcaaaaaaaaaaa',
        'aaaaaaaaafaaaaaa',
        'aaaaaaaafgfaaaaa',
        'aaaaaaaaafaaaaaa',
        'aaacaaaaaaabaaaa',
        'aaaaaaaaaaaaaaaa',
        'aabaaaaaaaaacaaa',
        'aaaaadaaaaaaaaaa',
        'aaaaaaaaaaabaaaa',
        'aaacaaaaafaaaaaa',
        'aaaaaaaafgfaaaaa',
        'aaaaaaaaafaaaaaa',
        'aaaaabaaaaaacaaa',
        'aaaaaaaaaaaaaaaa',
      ],
      pal
    );
  }
  return makeSprite(
    `grass_${biome}_${season}_2`,
    [
      'aaaaaaaaaaaaaaaa',
      'abaaaaaacaaaaaaa',
      'aaadbaaaaaabaaaa',
      'aaaaaaaaaaaaaaaa',
      'aaacaaaaabaaaaaa',
      'aaaaaaadcaaaaaaa',
      'aaaaaaaaaaaabaaa',
      'aabaaaaaaaaaaaaa',
      'aaaaacaaadaaaaaa',
      'aaaaaaaaaaaaacaa',
      'aaabaaaaabaaaaaa',
      'aaaaaaaaaaaaaaaa',
      'aaaaacaaaaaabaaa',
      'aaadaaaaaaaacaaa',
      'aaaaaaaaaaaaaaaa',
      'aabaaaaaacaaaaaa',
    ],
    pal
  );
}

export function getFarmSoilSprite(tilled: boolean, watered: boolean, season: Season, biome: WorldMapId = 'meadow'): HTMLCanvasElement {
  if (!tilled) {
    const soilTone: Record<WorldMapId, [string, string, string]> = {
      meadow: ['#b88a58', '#c89a66', '#9c7143'], whisperwood: ['#76583c', '#94734e', '#59432f'], moonlake: ['#927b61', '#b49b7b', '#6e5d4b'], goldenfield: ['#a9773f', '#c99551', '#81562f'], frostpeak: ['#a9bbc5', '#d4e0e6', '#8299a7'], suncoast: ['#d2b477', '#ead39a', '#aa8d55'],
    };
    const [base, light, dark] = season === 'winter' && biome !== 'suncoast' ? ['#b7c7d3', '#cddbe6', '#9bb0bf'] : soilTone[biome];
    return makeSprite(
      `farm_untilled_${biome}_${season}`,
      [
        'aaaaaaaaaaaaaaaa',
        'abaaaaaaaaaacaaa',
        'aaaaaaaaaaaaaaaa',
        'aaaacaaaaabaaaaa',
        'aaaaaaaaaaaaaaaa',
        'aaaaaabaaaaaaaaa',
        'aaabaaaaaaacaaaa',
        'aaaaaaaaaaaaaaaa',
        'aaaaaaacaaaaabaa',
        'abaaaaaaaaaaaaaa',
        'aaaaaaaaaabaaaaa',
        'aaaacaaaaaaaaaaa',
        'aaaaaaaaacaaabaa',
        'aaabaaaaaaaaaaaa',
        'aaaaaaabaaaaacaa',
        'aaaaaaaaaaaaaaaa',
      ],
      { a: base, b: light, c: dark }
    );
  }
  const soilPalettes: Record<WorldMapId, Palette> = {
    meadow: { a: '#8c5a32', b: '#6f4423', c: '#a46e42', d: '#b88454' },
    whisperwood: { a: '#62472f', b: '#4b3526', c: '#876448', d: '#a07b58' },
    moonlake: { a: '#79634d', b: '#5e4c3c', c: '#9c8062', d: '#b99c79' },
    goldenfield: { a: '#9a612e', b: '#75451f', c: '#b17a3d', d: '#d09a53' },
    frostpeak: { a: '#718b9a', b: '#536e7d', c: '#9bb7c5', d: '#c5dce5' },
    suncoast: { a: '#bd9b5e', b: '#9b7a43', c: '#d6b878', d: '#e9d49c' },
  };
  const basePal = soilPalettes[biome];
  const pal: Palette = watered
    ? { a: basePal.b, b: '#3c332b', c: basePal.a, d: basePal.d }
    : basePal;
  return makeSprite(
    `soil_${biome}_${tilled}_${watered}`,
    [
      'bbbbbbbbbbbbbbbb',
      'bccccccccccccccb',
      'baaaaaaaaaaaaaab',
      'bbbbbbbbbbbbbbbb',
      'bccccccccccccccb',
      'baaadaaaaaaaadab',
      'bbbbbbbbbbbbbbbb',
      'bccccccccccccccb',
      'baaaaaaaaaaaaaab',
      'bbbbbbbbbbbbbbbb',
      'bccccccccccccccb',
      'baaaaaadaaaaaaab',
      'bbbbbbbbbbbbbbbb',
      'bccccccccccccccb',
      'baaaaaaaaaaaaaab',
      'bbbbbbbbbbbbbbbb',
    ],
    pal
  );
}

export function getPathTileSprite(kind: 'path' | 'plaza' | 'bridge' | 'water', frame = 0, biome: WorldMapId = 'meadow'): HTMLCanvasElement {
  if (kind === 'path') {
    return makeSprite(
      `tile_path_${biome}`,
      [
        'aaaaaaaaaaaaaaaa',
        'abaaaaaaacaaaaaa',
        'aaacaaaaaaaabaaa',
        'aabaaaaadaaaaaaa',
        'aaaaaaaaaaaaaaaa',
        'aaaacaaaaabaaaaa',
        'aaaaaaabaaaaacaa',
        'abaaaaaaaaaaaaaa',
        'aaaaacaaaaadaaaa',
        'aaaaaaaaabaaaaaa',
        'aaabaaaaaaacaaaa',
        'aaaaaaacaaaaaaaa',
        'aabaaaaaaaabaaaa',
        'aaaaadaaaaaaacaa',
        'aaaaaaaaaaaaaaaa',
        'aaaacaaaaabaaaaa',
      ],
      BIOME_PATH_PALETTES[biome]
    );
  }
  if (kind === 'plaza') {
    return makeSprite(
      `tile_plaza_${biome}`,
      [
        'dddddddddddddddd',
        'dcccccdcccccdccd',
        'dcaaacdcaaacdcad',
        'dcaaacdcaaacdcad',
        'dbbbbbdbbbbbdbbd',
        'dddddddddddddddd',
        'dcccccdcccccdccd',
        'dcaaacdcaaacdcad',
        'dbbbbbdbbbbbdbbd',
        'dddddddddddddddd',
        'dcdcccccdcccccdc',
        'dadcaaacdcaaacdc',
        'dadcaaacdcaaacdc',
        'dbdbbbbbdbbbbbdb',
        'dddddddddddddddd',
        'dcccccdcccccdccd',
      ],
      { a: BIOME_PATH_PALETTES[biome].a, b: BIOME_PATH_PALETTES[biome].c, c: BIOME_PATH_PALETTES[biome].b, d: BIOME_PATH_PALETTES[biome].d }
    );
  }
  if (kind === 'bridge') {
    return makeSprite(
      `tile_bridge_${biome}`,
      [
        'dddddddddddddddd',
        'dccccccccccccccd',
        'dbbbbbbbbbbbbbbd',
        'dddddddddddddddd',
        'dccccccccccccccd',
        'daaaaaaaaaaaaaad',
        'dbbbbbbbbbbbbbbd',
        'dddddddddddddddd',
        'dccccccccccccccd',
        'daaaaaaaaaaaaaad',
        'dbbbbbbbbbbbbbbd',
        'dddddddddddddddd',
        'dccccccccccccccd',
        'daaaaaaaaaaaaaad',
        'dbbbbbbbbbbbbbbd',
        'dddddddddddddddd',
      ],
      { a: BIOME_PATH_PALETTES[biome].c, b: BIOME_PATH_PALETTES[biome].d, c: BIOME_PATH_PALETTES[biome].a, d: '#35291e' }
    );
  }
  // water
  const f = frame % 2;
  return makeSprite(
    `tile_water_${biome}_${f}`,
    f === 0
      ? [
          'aaaaaaaaaaaaaaaa',
          'aabbbbaaaaaaaaaa',
          'aaaaaaaaaaaaaaaa',
          'aaaaaaaaaabbbbaa',
          'aacccaaaaaaaaaaa',
          'aaaaaaaaaaaaaaaa',
          'aaaaabbbbaaaaaaa',
          'aaaaaaaaaaaaccca',
          'aaaaaaaaaaaaaaaa',
          'aabbbbaaaaaaaaaa',
          'aaaaaaaaaaabbbba',
          'aaacccaaaaaaaaaa',
          'aaaaaaaaaaaaaaaa',
          'aaaaaaaabbbbaaaa',
          'aaaaaaaaaaaaaaaa',
          'aacccaaaaaaaaaaa',
        ]
      : [
          'aaaaaaaaaaaaaaaa',
          'aaaaaabbbbaaaaaa',
          'aaaaaaaaaaaaaaaa',
          'aaabbbbaaaaaaaaa',
          'aaaaaaaaaaaaccca',
          'aaaaaaaaaaaaaaaa',
          'aabbbbaaaaaaaaaa',
          'aaaacccaaaaaaaaa',
          'aaaaaaaaaaaaaaaa',
          'aaaaaabbbbaaaaaa',
          'aabbbbaaaaaaaaaa',
          'aaaaaaaaaaaaccca',
          'aaaaaaaaaaaaaaaa',
          'aaabbbbaaaaaaaaa',
          'aaaaaaaaaaaaaaaa',
          'aaaaaacccaaaaaaa',
        ],
    BIOME_WATER_PALETTES[biome]
  );
}

export function getTreeSprite(season: Season, biome: WorldMapId = 'meadow'): HTMLCanvasElement {
  // Use the illustrated blossom tree only in the meadow; preserve biome identity
  // so spring palms and frostpeak pines are not replaced by the generic atlas tree.
  if (season === 'spring' && biome === 'meadow') {
    const illustratedTree = getFarmAtlasSprite('illustrated_tree', 0, 0, 64, 64);
    if (illustratedTree) return illustratedTree;
  }
  if (biome === 'suncoast') {
    return makeSprite('tree_suncoast_palm', ['......kk........', '....kkkkkk......', '..kkk..kkk......', '.kbbk..kbbk.....', '...k....k.......', '...k....k.......', '...k....k.......', '...k....k.......', '...k....k.......', '...k....k.......', '..kk....kk......', '..kk....kk......', '...k....k.......', '...k....k.......', '..kkkkkkkk......', '...kkkkkk.......'], { k: '#56351f', b: '#3d9a62' });
  }
  if (biome === 'frostpeak') {
    return makeSprite('tree_frostpeak_pine', ['.......kk.......', '......kkkk......', '.....kkkkkk.....', '....kkkkkkkk....', '...kkkkkkkkkk...', '..kkkkkkkkkkkk..', '.....kkkkkk.....', '....kkkkkkkk....', '...kkkkkkkkkk...', '..kkkkkkkkkkkk..', '.......kk.......', '.......kk.......', '.......kk.......', '......kkkk......', '......kkkk......', '......kkkk......'], { k: '#284d4d' });
  }
  const pal: Palette =
    season === 'spring'
      ? { k: '#2d1c10', t: '#7a4b2a', s: '#5c3419', a: '#ff9ec4', b: '#ffc4dc', c: '#e06b99', g: '#5a9b42' }
      : season === 'summer'
        ? { k: '#1c2b16', t: '#7a4b2a', s: '#5c3419', a: '#3b8c32', b: '#5bb34b', c: '#276622', g: '#5bb34b' }
        : season === 'autumn'
          ? { k: '#2d1c10', t: '#7a4b2a', s: '#5c3419', a: '#d96b27', b: '#f2a134', c: '#a63e1b', g: '#f2a134' }
          : { k: '#243442', t: '#6b4730', s: '#4d311f', a: '#dcebf7', b: '#ffffff', c: '#9dbbd4', g: '#b8d2e8' };

  const themedPal: Palette = biome === 'whisperwood'
    ? { ...pal, a: '#326b3b', b: '#4b8a4c', c: '#244f32', g: '#75a95b' }
    : biome === 'goldenfield'
      ? { ...pal, a: '#c66b2c', b: '#e59a3d', c: '#9d4525', g: '#d9a34b' }
      : biome === 'moonlake'
        ? { ...pal, a: '#477f75', b: '#69a99a', c: '#315f61', g: '#8ebc9a' }
        : pal;

  return makeSprite(
    `tree_${biome}_${season}`,
    [
      '.....kkkkkk.....',
      '...kkbbbbbbkk...',
      '..kbbbaaaabbbk..',
      '.kbbaaaaaaaabbk.',
      '.kbaaaagaaaaack.',
      'kbaaaagggaaaaack',
      'kbaaaaaaaaaaaack',
      'kcaaaaccaaaaacck',
      '.kccccccccccck..',
      '..kcccccccccsk..',
      '....kkkkkkkk....',
      '......ktts......',
      '......ktts......',
      '......ktts......',
      '.....ktttss.....',
      '.....kkkkkk.....',
    ],
    themedPal
  );
}

export function getFarmDecorationSprite(type: 'bush' | 'flowers'): HTMLCanvasElement {
  const region = type === 'bush'
    ? { x: 256, y: 0, width: 64, height: 64 }
    : { x: 384, y: 0, width: 64, height: 64 };
  return getFarmAtlasSprite(`farm_decoration_${type}`, region.x, region.y, region.width, region.height)
    || makeSprite(`farm_decoration_fallback_${type}`,
      type === 'bush'
        ? ['................','....gggggg......','..gggggggggg....','..gggggggggg....','...gggggggg.....','.....kkkk.......']
        : ['................','....ff..........','..ggg....ff.....','....gg...gg......','................','................'],
      type === 'bush'
        ? { g: '#4c9b4b', k: '#2e6638' }
        : { f: '#fff1b5', g: '#3f8c46' }
    );
}

export function getDebrisSprite(type: 'weed' | 'rock', biome: WorldMapId = 'meadow'): HTMLCanvasElement {
  if (type === 'weed') {
    return makeSprite(
      `debris_weed_${biome}`,
      [
        '................',
        '................',
        '.......kk.......',
        '....kk.kakk.....',
        '...kakk.kabk....',
        '..kabk..kabkk...',
        '..kackkkkaabk...',
        '...kacccaabk....',
        '....kccccck.....',
        '...kccccccck....',
        '..kcccaaaccck...',
        '..kkkkkkkkkkk...',
        '................',
        '................',
        '................',
        '................',
      ],
      biome === 'whisperwood' ? { k: '#142b20', a: '#376b3c', b: '#70a65a', c: '#254e32' } : biome === 'suncoast' ? { k: '#5a4824', a: '#8fa84c', b: '#c2bf69', c: '#657a3c' } : { k: '#1e3315', a: '#539e38', b: '#78c953', c: '#356e23' }
    );
  }
  return makeSprite(
    `debris_rock_${biome}`,
    [
      '................',
      '................',
      '................',
      '.....kkkkkk.....',
      '...kkbbbbbbkk...',
      '..kbbbaaaaaabk..',
      '.kbaaaaaaaaaack.',
      '.kbaaaaaaaaacck.',
      '.kcaaaaaaaaccck.',
      '..kccccccccck...',
      '...kkkkkkkkkk...',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
    { k: '#2b2d33', a: '#8c929e', b: '#b8bec9', c: '#606673' }
  );
}

export function getGadgetSprite(type: 'sprinkler' | 'scarecrow' | 'greenhouse_bed'): HTMLCanvasElement {
  if (type === 'sprinkler') {
    return makeSprite(
      'gadget_sprinkler',
      [
        '................',
        '.......kk.......',
        '......kwwk......',
        '....kkkwwkkk....',
        '...kccbbbbcck...',
        '....kkkbbkkk....',
        '......kbbk......',
        '......kaak......',
        '.....kaaaak.....',
        '.....kcccck.....',
        '....kcccccck....',
        '....kkkkkkkk....',
        '................',
        '................',
        '................',
        '................',
      ],
      { k: '#291a0d', a: '#d97736', b: '#f2b15c', c: '#7a8a99', w: '#64c8f5' }
    );
  }
  if (type === 'scarecrow') {
    return makeSprite(
      'gadget_scarecrow',
      [
        '.....kkkkkk.....',
        '...kkhhhhhhkk...',
        '..khhhhhhhhhhk..',
        '....kkkkkkkk....',
        '.....kffffk.....',
        '.....kfkkfk.....',
        '..kkkkrrrrkkkk..',
        '.krrrraaaarrrrk.',
        '..kkkkraaakkkk..',
        '.....krrrrk.....',
        '.....kbbbbk.....',
        '......kttk......',
        '......kttk......',
        '......kttk......',
        '.....kkkkkk.....',
        '................',
      ],
      { k: '#2b190b', h: '#e3b34b', f: '#f7dec0', r: '#c94338', a: '#f0b849', b: '#3d6399', t: '#754624' }
    );
  }
  // greenhouse_bed frame
  return makeSprite(
    'gadget_greenhouse_bed',
    [
      'kkkkkkkkkkkkkkkk',
      'kggggggggggggggk',
      'kgwwwwwwwwwwwwgk',
      'kgw..........wgk',
      'kgw..........wgk',
      'kgw..........wgk',
      'kgw..........wgk',
      'kgw..........wgk',
      'kgw..........wgk',
      'kgw..........wgk',
      'kgw..........wgk',
      'kgw..........wgk',
      'kgw..........wgk',
      'kgwwwwwwwwwwwwgk',
      'kggggggggggggggk',
      'kkkkkkkkkkkkkkkk',
    ],
    { k: '#3d2514', g: '#d99038', w: '#9de0ff' }
  );
}

const CROP_COLORS: Record<string, { fruit: string; fruitHi: string; fruitSh: string }> = {
  turnip: { fruit: '#f5f0e6', fruitHi: '#ffffff', fruitSh: '#cbc2d9' },
  strawberry: { fruit: '#e63946', fruitHi: '#ff758f', fruitSh: '#9e1b2a' },
  corn: { fruit: '#f4c430', fruitHi: '#fff08a', fruitSh: '#c98a18' },
  tomato: { fruit: '#e03e2d', fruitHi: '#ff7a6b', fruitSh: '#991f15' },
  pumpkin: { fruit: '#eb7a1e', fruitHi: '#ffb347', fruitSh: '#a8480a' },
  sweet_potato: { fruit: '#9e3b6e', fruitHi: '#cf5b96', fruitSh: '#6b2047' },
  winter_radish: { fruit: '#bce6ff', fruitHi: '#ffffff', fruitSh: '#72b4db' },
  moonflower: { fruit: '#ffe066', fruitHi: '#fff9c4', fruitSh: '#d49a1a' },
};

const CROP_MATURE_ROWS: Record<string, string[]> = {
  turnip: [
    '....kkk..kkk....', '...kllk..kllk...', '..kllgkkkkglk...', '...kkggggggkk...', '......kggk......', '......kffk......', '......kffk......', '.......ff.......', '.......ss.......', '.......kk.......', '......kkkk......', '.....kkkkkk.....', '................', '................', '................', '................',
  ],
  strawberry: [
    '....kkk..kkk....', '...kllk..kllk...', '..kllgkkkkglk...', '...kkggggggkk...', '..kggkffkffgk...', '..kggkfhkffgk...', '...kggffhfgk....', '....kgggggk.....', '.....kkkkk......', '....kffkffk.....', '....kffkffk.....', '.....ksssk......', '................', '................', '................', '................',
  ],
  corn: [
    '.......kk.......', '......kllk......', '......kllgk.....', '.......kggk.....', '......kffgk.....', '.....kfhfgk.....', '......kffgk.....', '.......kggk.....', '......kllgk.....', '.....kllgk......', '......kkkk......', '......kkkk......', '.....kkkkkk.....', '................', '................', '................',
  ],
  tomato: [
    '....kkk..kkk....', '...kllk..kllk...', '..kllgkkkkglk...', '...kkggggggkk...', '..kggkffkffgk...', '..kggkfhkffgk...', '...kgggffggk....', '....kffhffk.....', '....kffhffk.....', '.....kgggk......', '......kkkk......', '.....kkkkkk.....', '................', '................', '................', '................',
  ],
  pumpkin: [
    '......kkkk......', '....kkllkkllk...', '...kllgllllglk..', '..kllggggggllk..', '..kggffffffggk..', '.kggffffffffggk.', 'kggffhhhhhhffggk', 'kggffhhhhhhffggk', 'kggffssssssffggk', '.kggffffffffggk.', '..kggffffffggk..', '...kkggggggkk...', '.....kkkkkk.....', '................', '................', '................',
  ],
  sweet_potato: [
    '....kkk..kkk....', '...kllk..kllk...', '..kllgkkkkglk...', '...kkggggggkk...', '.....kgggk......', '....kffgffk.....', '...kffhffgk.....', '....kffffk......', '.....ksssk......', '......kkk.......', '.....kkkkk......', '................', '................', '................', '................', '................',
  ],
  winter_radish: [
    '....kkk..kkk....', '...kllk..kllk...', '..kllgkkkkglk...', '...kkggggggkk...', '......kggk......', '......kffk......', '......kffk......', '......kffk......', '.......ff.......', '.......ss.......', '.......kk.......', '......kkkk......', '.....kkkkkk.....', '................', '................', '................',
  ],
  moonflower: [
    '......kk........', '.....kllk.......', '....kllllk......', '...kllggllk.....', '....kghhgk......', '.....khhk.......', '..kkkggggkkk....', '...kggffggk.....', '....kggggk......', '.....kllk.......', '......kk........', '......kk........', '.....kkkk.......', '................', '................', '................',
  ],
};

export function getCropSprite(cropId: string, stage: number, wilted: boolean): HTMLCanvasElement {
  if (wilted) {
    return makeSprite(
      'crop_wilted',
      [
        '................',
        '................',
        '................',
        '................',
        '.....kk..kk.....',
        '....kcckkcck....',
        '...kcck..kcck...',
        '....kk.kk.kk....',
        '......kcck......',
        '.....kcccck.....',
        '....kcccccck....',
        '....kkkkkkkk....',
        '................',
        '................',
        '................',
        '................',
      ],
      { k: '#291f14', c: '#876d44' }
    );
  }

  if (stage === 0) {
    return makeSprite(
      'crop_stage_0',
      [
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '................',
        '......kk..kk....',
        '.....ksskkssk...',
        '......kkkkkk....',
        '....kk......kk..',
        '...kssk....kssk.',
        '....kk......kk..',
        '................',
        '................',
      ],
      { k: '#2b1c0e', s: '#d9b477' }
    );
  }

  if (stage === 1) {
    return makeSprite(
      'crop_stage_1',
      [
        '................',
        '................',
        '................',
        '................',
        '................',
        '.....kkk..kkk...',
        '....kllk..kllk..',
        '....klgk..kglk..',
        '.....kk.kk.kk...',
        '.......kggk.....',
        '.......kggk.....',
        '......kkkkkk....',
        '................',
        '................',
        '................',
        '................',
      ],
      { k: '#1c3314', l: '#7cd455', g: '#4ca634' }
    );
  }

  if (stage === 2) {
    return makeSprite(
      'crop_stage_2',
      [
        '................',
        '................',
        '....kkk..kkk....',
        '...kllk..kllk...',
        '..kllgk..kgllk..',
        '...kkk.kk.kkk...',
        '....kggggggk....',
        '...kllggggllk...',
        '...kggggggggk...',
        '....kkggggkk....',
        '......kggk......',
        '.....kkkkkk.....',
        '................',
        '................',
        '................',
        '................',
      ],
      { k: '#182e12', l: '#7cd455', g: '#42992c' }
    );
  }

  // Detailed illustrated mature crops from the farm art atlas.
  const cropAtlasX: Record<string, number> = {
    turnip: 0, strawberry: 64, tomato: 128, corn: 192,
    pumpkin: 256, sweet_potato: 320, winter_radish: 384, moonflower: 448,
  };
  const cropX = cropAtlasX[cropId];
  if (cropX !== undefined) {
    const illustratedCrop = getFarmAtlasSprite(`illustrated_crop_${cropId}`, cropX, 64, 64, 64);
    if (illustratedCrop) return illustratedCrop;
  }

  // Stage 3 mature crop!
  const fc = CROP_COLORS[cropId] || CROP_COLORS.turnip;
  return makeSprite(
    `crop_mature_${cropId}`,
    CROP_MATURE_ROWS[cropId] || CROP_MATURE_ROWS.turnip,
    {
      k: '#1a2b14',
      l: '#7cd455',
      g: '#3f912b',
      f: fc.fruit,
      h: fc.fruitHi,
      s: fc.fruitSh,
    }
  );
}

export function getCharacterSprite(
  id: string,
  shirtColor: string,
  hatColor: string,
  hairColor: string,
  frame: number,
  direction: 'down' | 'up' | 'left' | 'right' = 'down'
): HTMLCanvasElement {
  const f = frame % 2;
  const key = `char_hd32_${id}_${shirtColor}_${hatColor}_${hairColor}_${direction}_${f}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  // 32x32 layered farmer sprite: clearer silhouette, outfit trim, hands and directional face.
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const rect = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const outline = '#302018';
  const skin = '#efbd91';
  const skinHi = '#ffdfb8';
  const skinShade = '#bd795b';
  const trouser = '#405a78';
  const boot = '#57351f';
  const trim = '#f1c66d';
  const step = f ? 2 : 0;

  // Ground shadow and animated boots.
  rect(6, 28, 20, 3, 'rgba(35, 27, 20, 0.30)');
  rect(9 - (direction === 'left' ? step : 0), 25, 5, 4, outline);
  rect(18 + (direction === 'right' ? step : 0), 25, 5, 4, outline);
  rect(10 - (direction === 'left' ? step : 0), 26, 4, 2, boot);
  rect(19 + (direction === 'right' ? step : 0), 26, 4, 2, boot);
  rect(9, 21, 6, 5, trouser);
  rect(17, 21, 6, 5, trouser);
  rect(14, 22, 4, 2, '#293d57');

  // Backpack visible from behind and side.
  if (direction === 'up') {
    rect(7, 13, 18, 9, outline);
    rect(8, 14, 16, 7, '#9b6034');
    rect(10, 15, 12, 4, '#c78b4c');
  } else if (direction === 'left') {
    rect(22, 14, 4, 7, '#8a552f');
  } else if (direction === 'right') {
    rect(6, 14, 4, 7, '#8a552f');
  }

  // Torso, sleeves, cuffs and waist sash.
  rect(8, 12, 16, 11, outline);
  rect(9, 13, 14, 9, shirtColor);
  rect(6, 14, 4, 7, outline);
  rect(22, 14, 4, 7, outline);
  rect(7, 15, 3, 5, shirtColor);
  rect(22, 15, 3, 5, shirtColor);
  rect(8, 19, 2, 2, skin);
  rect(23, 19, 2, 2, skin);
  rect(10, 21, 12, 2, trim);
  rect(14, 20, 4, 2, outline);
  rect(15, 13, 2, 2, skinHi);

  // Head, hair and ears.
  rect(8, 4, 16, 10, outline);
  rect(9, 3, 14, 10, hairColor);
  rect(10, 6, 12, 7, skin);
  rect(8, 8, 2, 3, skinShade);
  rect(22, 8, 2, 3, skinShade);
  rect(10, 5, 10, 2, skinHi);
  rect(10, 11, 10, 2, skinShade);
  if (direction === 'up') {
    rect(8, 4, 16, 9, outline);
    rect(9, 3, 14, 9, hairColor);
    rect(10, 7, 12, 4, '#4b3023');
  } else if (direction === 'down') {
    rect(11, 8, 2, 2, outline);
    rect(19, 8, 2, 2, outline);
    rect(14, 11, 4, 1, '#a9564d');
  } else {
    const eyeX = direction === 'left' ? 11 : 19;
    rect(eyeX, 8, 2, 2, outline);
    rect(direction === 'left' ? 10 : 20, 11, 2, 1, skinShade);
    rect(direction === 'left' ? 19 : 9, 5, 3, 5, hairColor);
  }

  // Farmer cap with brim and stitched highlight.
  rect(6, 3, 20, 3, outline);
  rect(9, 0, 14, 5, hatColor);
  rect(10, 1, 10, 2, '#fff0c7');
  rect(direction === 'left' ? 4 : direction === 'right' ? 22 : 7, 5, 18, 2, hatColor);
  rect(14, 2, 4, 1, 'rgba(255,255,255,0.55)');
  spriteCache.set(key, canvas);
  return canvas;
}

export function getAnimalSprite(kind: AnimalKind, frame: number): HTMLCanvasElement {
  const f = frame % 2;
  const key = `animal_hd32_${kind}_${f}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;

  // 32px animal sprites with species-specific silhouettes, layered highlights and two-step gait.
  const canvas = document.createElement('canvas');
  canvas.width = 32;
  canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  const r = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const ink = '#30251d';
  const legShift = f ? 2 : 0;
  r(5, 28, 22, 3, 'rgba(35,27,20,0.24)');

  if (kind === 'chicken') {
    // Tiny hen with comb, wing, beak and animated feet.
    r(8, 13, 17, 12, ink); r(9, 14, 15, 10, '#fff8e8');
    r(12, 17, 10, 5, '#eadfc9'); r(10, 15, 5, 5, '#fffdf6');
    r(12, 8, 11, 9, ink); r(13, 9, 9, 7, '#fff8e8');
    r(15, 11, 2, 2, ink); r(21, 11, 2, 2, ink);
    r(16, 6, 3, 4, '#d94c4c'); r(19, 7, 3, 3, '#ed6860');
    r(23, 13, 5, 3, '#f2ad3e'); r(27, 14, 2, 1, '#9c5c28');
    r(12 - legShift, 24, 3, 4, '#e6a23a'); r(21 + legShift, 24, 3, 4, '#e6a23a');
    r(10, 27, 6, 2, ink); r(20, 27, 6, 2, ink);
  } else if (kind === 'cow') {
    // Round dairy cow with horns, ears, muzzle and distinct patches.
    r(5, 14, 23, 13, ink); r(6, 15, 21, 11, '#f7f3e9');
    r(8, 17, 6, 5, '#34302e'); r(20, 20, 6, 5, '#34302e');
    r(13, 15, 5, 3, '#e5ded0'); r(8, 23, 15, 3, '#fffdf6');
    r(9, 25, 4, 4, ink); r(20, 25, 4, 4, ink);
    r(10 - legShift, 26, 3, 3, '#e8e1d4'); r(21 + legShift, 26, 3, 3, '#e8e1d4');
    r(18, 7, 11, 13, ink); r(19, 8, 9, 11, '#f7f3e9');
    r(20, 15, 8, 5, '#f0b7b8'); r(21, 16, 6, 3, '#d98f98');
    r(21, 11, 2, 2, ink); r(26, 11, 2, 2, ink);
    r(19, 6, 3, 3, '#e5c99d'); r(26, 6, 3, 3, '#e5c99d');
    r(16, 10, 4, 3, '#d8cdbb');
  } else if (kind === 'sheep') {
    // Fluffy wool silhouette with small face and dark hooves.
    r(5, 15, 23, 12, ink); r(7, 13, 8, 9, '#fffdf5');
    r(14, 11, 9, 12, '#f7f3e9'); r(21, 14, 7, 9, '#fffdf5');
    r(8, 19, 16, 6, '#e8e1d5'); r(18, 8, 10, 14, ink);
    r(19, 9, 8, 12, '#d8c2a8'); r(21, 13, 2, 2, ink); r(25, 13, 2, 2, ink);
    r(21, 17, 5, 2, '#8c6551');
    r(9, 25, 4, 4, ink); r(21, 25, 4, 4, ink);
    r(10 - legShift, 26, 2, 3, '#57483e'); r(22 + legShift, 26, 2, 3, '#57483e');
    r(12, 14, 3, 3, '#ffffff'); r(18, 12, 3, 3, '#ffffff');
  } else {
    const isCat = kind === 'cat';
    const fur = isCat ? '#e7e0d4' : '#d88c4a';
    const light = isCat ? '#fff7e9' : '#f4c17e';
    const dark = isCat ? '#77716a' : '#8d4c2b';
    // Dog/cat companion with ears, muzzle, collar and tail.
    r(7, 17, 18, 10, ink); r(8, 18, 16, 8, fur);
    r(9, 24, 4, 4, ink); r(20, 24, 4, 4, ink);
    r(10 - legShift, 25, 3, 3, dark); r(21 + legShift, 25, 3, 3, dark);
    r(5, 18, 5, 3, dark); r(3, 15, 4, 5, ink); r(4, 15, 2, 4, fur);
    r(17, 7, 12, 13, ink); r(18, 8, 10, 11, fur);
    if (isCat) {
      r(18, 5, 5, 7, ink); r(19, 6, 3, 5, fur);
      r(25, 5, 5, 7, ink); r(26, 6, 3, 5, fur);
      r(20, 8, 2, 2, '#eaa0b2'); r(26, 8, 2, 2, '#eaa0b2');
    } else {
      r(16, 7, 5, 8, ink); r(17, 8, 3, 6, dark);
      r(26, 7, 5, 8, ink); r(27, 8, 3, 6, dark);
    }
    r(20, 12, 2, 2, ink); r(26, 12, 2, 2, ink);
    r(22, 16, 5, 3, light); r(23, 16, 2, 1, '#fffdf6');
    r(17, 20, 9, 2, isCat ? '#d76d91' : '#4f9c62');
    r(20, 21, 2, 2, '#f5d36c');
  }

  spriteCache.set(key, canvas);
  return canvas;
}

function getPixelBuildingCanvas(
  key: string,
  wPx: number,
  hPx: number,
  painter: (pCtx: CanvasRenderingContext2D) => void
): HTMLCanvasElement {
  const cached = spriteCache.get(key);
  if (cached) return cached;
  const c = document.createElement('canvas');
  c.width = wPx;
  c.height = hPx;
  const pCtx = c.getContext('2d')!;
  pCtx.imageSmoothingEnabled = false;
  painter(pCtx);
  spriteCache.set(key, c);
  return c;
}

export function drawBuildingPixelArt(
  ctx: CanvasRenderingContext2D,
  buildingId: string,
  px: number,
  py: number,
  tileSize: number,
  shopLevel: number,
  timeMs: number
) {
  ctx.imageSmoothingEnabled = false;

  const illustratedBuilding =
    buildingId === 'farmhouse'
      ? getFarmAtlasSprite('illustrated_farmhouse', 0, 128, 128, 96)
      : buildingId === 'barn'
        ? getFarmAtlasSprite('illustrated_barn', 128, 128, 128, 96)
        : null;
  if (illustratedBuilding) {
    ctx.drawImage(illustratedBuilding, px, py, tileSize * 4, tileSize * 3);
    return;
  }

  if (buildingId === 'farmhouse') {
    const stamp = getPixelBuildingCanvas('bldg_farmhouse_v2', 64, 48, (p) => {
      // Ground shadow
      p.fillStyle = 'rgba(28, 16, 8, 0.3)';
      p.fillRect(2, 44, 60, 4);
      // Wall outline & cream plaster + timber beams
      p.fillStyle = '#2c1708';
      p.fillRect(4, 18, 56, 28);
      p.fillStyle = '#eed7b0';
      p.fillRect(5, 19, 54, 26);
      // Timber planks & base stone masonry
      for (let x = 5; x < 59; x += 4) {
        p.fillStyle = (x / 4) % 2 === 0 ? '#8c867e' : '#736d66';
        p.fillRect(x, 40, 4, 5);
        p.fillStyle = '#5c5650';
        p.fillRect(x, 40, 4, 1);
      }
      p.fillStyle = '#7a4822';
      p.fillRect(5, 19, 3, 22);
      p.fillRect(56, 19, 3, 22);
      p.fillRect(20, 19, 2, 22);
      p.fillRect(42, 19, 2, 22);

      // Stepped pixel pitched shingle roof
      for (let y = 2; y < 20; y++) {
        const inset = Math.max(0, 14 - Math.floor((y - 2) * 0.85));
        p.fillStyle = '#2c1708';
        p.fillRect(inset, y, 64 - inset * 2, 1);
        for (let x = inset + 1; x < 63 - inset; x++) {
          const tileChecker = ((Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0);
          p.fillStyle = y === 19 ? '#4f1b12' : tileChecker ? '#c44b35' : '#a13825';
          p.fillRect(x, y, 1, 1);
        }
      }
      // Roof highlight ridge
      p.fillStyle = '#e06d53';
      p.fillRect(16, 3, 32, 1);

      // Stone Chimney
      p.fillStyle = '#2c1708';
      p.fillRect(46, 1, 8, 12);
      p.fillStyle = '#8f8880';
      p.fillRect(47, 2, 6, 10);
      p.fillStyle = '#635e58';
      p.fillRect(47, 5, 6, 1);
      p.fillRect(47, 9, 6, 1);
      p.fillStyle = '#47423d';
      p.fillRect(45, 1, 10, 2);

      // Front Door with porch steps & awning
      p.fillStyle = '#2c1708';
      p.fillRect(27, 27, 10, 18);
      p.fillStyle = '#6e3c19';
      p.fillRect(28, 28, 8, 16);
      p.fillStyle = '#8f5226';
      p.fillRect(29, 29, 2, 14);
      p.fillStyle = '#facc15';
      p.fillRect(34, 36, 1, 1);
      // Stone steps
      p.fillStyle = '#a8a29a';
      p.fillRect(26, 44, 12, 2);

      // Pixel Windows + Flower Boxes
      for (const wx of [9, 46]) {
        p.fillStyle = '#2c1708';
        p.fillRect(wx, 25, 9, 9);
        p.fillStyle = '#ffd166';
        p.fillRect(wx + 1, 26, 7, 7);
        p.fillStyle = '#fff5cc';
        p.fillRect(wx + 2, 27, 2, 2);
        p.fillStyle = '#5c3416';
        p.fillRect(wx + 4, 26, 1, 7);
        p.fillRect(wx + 1, 29, 7, 1);
        // Flower box
        p.fillStyle = '#6e3c19';
        p.fillRect(wx, 34, 9, 3);
        p.fillStyle = '#4ade80';
        p.fillRect(wx + 1, 33, 7, 1);
        p.fillStyle = '#f43f5e';
        p.fillRect(wx + 2, 32, 2, 1);
        p.fillRect(wx + 6, 32, 2, 1);
      }
    });
    ctx.drawImage(stamp, px, py, tileSize * 4, tileSize * 3);
    return;
  }

  if (buildingId === 'barn') {
    const stamp = getPixelBuildingCanvas('bldg_barn_v2', 64, 48, (p) => {
      p.fillStyle = 'rgba(28, 16, 8, 0.3)';
      p.fillRect(2, 44, 60, 4);
      // Gambrel barn roof
      for (let y = 2; y < 18; y++) {
        const inset = y < 8 ? 14 - y : 6 - Math.floor((y - 8) * 0.5);
        p.fillStyle = '#2c1708';
        p.fillRect(inset, y, 64 - inset * 2, 1);
        p.fillStyle = y % 2 === 0 ? '#7c2119' : '#631912';
        p.fillRect(inset + 1, y, 62 - inset * 2, 1);
      }
      // Red plank walls
      p.fillStyle = '#2c1708';
      p.fillRect(5, 18, 54, 27);
      for (let x = 6; x < 58; x += 2) {
        p.fillStyle = x % 4 === 0 ? '#b33429' : '#9c2b21';
        p.fillRect(x, 19, 2, 25);
      }
      // Loft hay window
      p.fillStyle = '#f2e4c9';
      p.fillRect(28, 9, 8, 7);
      p.fillStyle = '#e0b341';
      p.fillRect(29, 11, 6, 4);
      // Cross-brace Barn Door
      p.fillStyle = '#f2e4c9';
      p.fillRect(22, 26, 20, 19);
      p.fillStyle = '#8c241b';
      p.fillRect(24, 28, 16, 17);
      p.fillStyle = '#f2e4c9';
      p.fillRect(31, 28, 2, 17);
      p.fillRect(24, 36, 16, 2);
      // Hay bales outside
      p.fillStyle = '#2c1708';
      p.fillRect(7, 36, 11, 9);
      p.fillStyle = '#eab308';
      p.fillRect(8, 37, 9, 7);
      p.fillStyle = '#ca8a04';
      p.fillRect(8, 40, 9, 1);
    });
    ctx.drawImage(stamp, px, py, tileSize * 4, tileSize * 3);
    return;
  }

  if (buildingId === 'shop') {
    const stamp = getPixelBuildingCanvas(`bldg_shop_v2_${shopLevel}`, 80, 48, (p) => {
      p.fillStyle = 'rgba(28, 16, 8, 0.3)';
      p.fillRect(3, 44, 74, 4);
      // Timber frame & cream shop walls
      p.fillStyle = '#2c1708';
      p.fillRect(4, 6, 72, 39);
      p.fillStyle = shopLevel >= 3 ? '#fff3d1' : '#f2dfc2';
      p.fillRect(6, 14, 68, 30);
      // Roof
      p.fillStyle = shopLevel >= 3 ? '#b45309' : '#5c3419';
      p.fillRect(2, 3, 76, 9);
      p.fillStyle = shopLevel >= 3 ? '#f59e0b' : '#7a4822';
      p.fillRect(3, 4, 74, 6);
      // Striped Awning
      for (let x = 4; x < 76; x += 6) {
        const even = (x / 6) % 2 === 0;
        p.fillStyle = even
          ? shopLevel >= 3
            ? '#d97706'
            : shopLevel === 2
              ? '#2563eb'
              : '#c94338'
          : '#fff9eb';
        p.fillRect(x, 12, 6, 9);
        p.fillStyle = 'rgba(0,0,0,0.22)';
        p.fillRect(x, 20, 6, 2);
      }
      // Shop sign plaque
      p.fillStyle = '#2c1708';
      p.fillRect(31, 4, 18, 6);
      p.fillStyle = '#fde047';
      p.fillRect(32, 5, 16, 4);
      // Display Windows
      for (const wx of [10, 54]) {
        p.fillStyle = '#2c1708';
        p.fillRect(wx, 24, 16, 12);
        p.fillStyle = '#7dd3fc';
        p.fillRect(wx + 1, 25, 14, 10);
        p.fillStyle = '#e0f2fe';
        p.fillRect(wx + 2, 26, 3, 4);
        // Produce display shelf
        p.fillStyle = '#7a4822';
        p.fillRect(wx, 37, 16, 6);
        p.fillStyle = '#ef4444';
        p.fillRect(wx + 2, 36, 3, 2);
        p.fillStyle = '#facc15';
        p.fillRect(wx + 7, 36, 3, 2);
        p.fillStyle = '#4ade80';
        p.fillRect(wx + 12, 36, 3, 2);
      }
      // Shop Door
      p.fillStyle = '#2c1708';
      p.fillRect(34, 24, 12, 20);
      p.fillStyle = '#6e3d19';
      p.fillRect(35, 25, 10, 19);
      p.fillStyle = '#7dd3fc';
      p.fillRect(37, 27, 6, 6);
    });
    ctx.drawImage(stamp, px, py, tileSize * 5, tileSize * 3);
    return;
  }

  if (buildingId === 'shipping_bin') {
    const stamp = getPixelBuildingCanvas('bldg_bin_v2', 16, 16, (p) => {
      p.fillStyle = '#2c1708';
      p.fillRect(2, 3, 12, 11);
      p.fillStyle = '#a86932';
      p.fillRect(3, 4, 10, 9);
      p.fillStyle = '#c98749';
      p.fillRect(3, 4, 10, 2);
      p.fillStyle = '#d4a14a';
      p.fillRect(3, 7, 10, 2);
      p.fillStyle = '#facc15';
      p.fillRect(7, 7, 2, 2);
    });
    ctx.drawImage(stamp, px, py, tileSize, tileSize);
    return;
  }

  if (buildingId === 'fountain') {
    const f = Math.floor(timeMs / 260) % 2;
    const stamp = getPixelBuildingCanvas(`bldg_fountain_v2_${f}`, 32, 32, (p) => {
      p.fillStyle = '#3f4247';
      p.fillRect(2, 4, 28, 25);
      p.fillStyle = '#9ea4ad';
      p.fillRect(3, 5, 26, 23);
      p.fillStyle = '#cbd5e1';
      p.fillRect(4, 6, 24, 2);
      p.fillStyle = '#3b82f6';
      p.fillRect(6, 9, 20, 16);
      p.fillStyle = '#60a5fa';
      p.fillRect(8, 11, 16, 12);
      // Center stone pillar + animated water spray
      p.fillStyle = '#64748b';
      p.fillRect(14, 11, 4, 10);
      p.fillStyle = '#e0f2fe';
      p.fillRect(15, 5 - f, 2, 7);
      p.fillRect(11 - f, 9 + f, 10 + f * 2, 2);
    });
    ctx.drawImage(stamp, px, py, tileSize * 2, tileSize * 2);
    return;
  }

  if (buildingId === 'guild_market') {
    const illustratedMarket = getFarmAtlasSprite('illustrated_market_stall', 352, 128, 96, 96);
    if (illustratedMarket) {
      ctx.drawImage(illustratedMarket, px, py - tileSize, tileSize * 3, tileSize * 3);
      return;
    }
    const stamp = getPixelBuildingCanvas('bldg_guild_v2', 48, 32, (p) => {
      p.fillStyle = '#2c1708';
      p.fillRect(2, 3, 44, 26);
      p.fillStyle = '#d99643';
      p.fillRect(3, 4, 42, 24);
      p.fillStyle = '#b57428';
      p.fillRect(3, 18, 42, 2);
      // Striped green-cream market canopy
      for (let x = 2; x < 46; x += 4) {
        p.fillStyle = (x / 4) % 2 === 0 ? '#15803d' : '#fef3c7';
        p.fillRect(x, 2, 4, 6);
      }
      // Guild Crest Board
      p.fillStyle = '#14532d';
      p.fillRect(6, 10, 10, 14);
      p.fillStyle = '#fde047';
      p.fillRect(9, 13, 4, 4);
      // Market Produce Baskets
      p.fillStyle = '#7c2d12';
      p.fillRect(20, 18, 9, 8);
      p.fillRect(32, 18, 9, 8);
      p.fillStyle = '#ef4444';
      p.fillRect(21, 16, 7, 3);
      p.fillStyle = '#facc15';
      p.fillRect(33, 16, 7, 3);
    });
    ctx.drawImage(stamp, px, py, tileSize * 3, tileSize * 2);
  }
}

