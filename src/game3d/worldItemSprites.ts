import * as THREE from 'three';
import { ITEM_SPRITE_MAP, getCropStageSpriteUrl } from '../game/assets';

const textureLoader = new THREE.TextureLoader();
const textureCache = new Map<string, THREE.Texture>();
const materialCache = new Map<string, THREE.SpriteMaterial>();
const aspectCallbacks = new Map<string, Set<(aspect: number) => void>>();

function getSpriteMaterial(url: string): THREE.SpriteMaterial {
  let material = materialCache.get(url);
  if (material) return material;

  let texture = textureCache.get(url);
  if (!texture) {
    texture = textureLoader.load(url, (loaded) => {
      const image = loaded.image as HTMLImageElement | undefined;
      if (!image?.width || !image?.height) return;
      const callbacks = aspectCallbacks.get(url);
      callbacks?.forEach((callback) => callback(image.width / image.height));
      aspectCallbacks.delete(url);
    });
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    textureCache.set(url, texture);
  }

  material = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.08,
    depthWrite: false,
    toneMapped: false,
  });
  material.userData.sharedAsset = true;
  materialCache.set(url, material);
  return material;
}

/**
 * Uses the same authored transparent PNG as the inventory/shop artwork in the
 * 3D world. The Sprite remains camera-facing, so it never turns edge-on when
 * the player rotates the camera.
 */
export function createWorldItemSprite(
  itemId: string,
  height: number,
  fallbackUrl?: string
): THREE.Sprite | null {
  const url = ITEM_SPRITE_MAP[itemId] || fallbackUrl;
  if (!url) return null;

  const sprite = new THREE.Sprite(getSpriteMaterial(url));
  sprite.center.set(0.5, 0);
  sprite.scale.set(height * 0.8, height, 1);
  sprite.renderOrder = 2;
  sprite.userData.worldSpriteAsset = url;

  const texture = textureCache.get(url);
  const applyAspect = (aspect: number) => sprite.scale.set(height * aspect, height, 1);
  const image = texture?.image as HTMLImageElement | undefined;
  if (image?.width && image?.height) {
    applyAspect(image.width / image.height);
  } else {
    let callbacks = aspectCallbacks.get(url);
    if (!callbacks) {
      callbacks = new Set();
      aspectCallbacks.set(url, callbacks);
    }
    callbacks.add(applyAspect);
  }

  return sprite;
}

export function createWorldCropSprite(
  cropId: string,
  stage: number,
  wilted: boolean
): THREE.Sprite {
  const clampedStage = Math.max(0, Math.min(3, stage));
  const height = wilted ? 0.78 : [0.34, 0.68, 1.08, 1.55][clampedStage];
  return createWorldItemSprite(
    `crop-stage-${cropId}-${clampedStage}`,
    height,
    getCropStageSpriteUrl(cropId, clampedStage, wilted)
  )!;
}
