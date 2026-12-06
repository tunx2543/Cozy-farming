import festivalBg from '../assets/images/festival_plaza_bg_1796316098616.jpg';
import portraitHana from '../assets/images/portrait_hana_1796316098361.jpg';
import portraitLila from '../assets/images/portrait_lila_1796316097237.jpg';
import portraitMina from '../assets/images/portrait_mina_1796316097261.jpg';
import portraitSomchai from '../assets/images/portrait_somchai_1796316098412.jpg';
import titleBg from '../assets/images/title_bg_1796316096622.jpg';

export const GENERATED_ART = {
  titleBg,
  festivalBg,
  portraits: {
    mina: portraitMina,
    lila: portraitLila,
    hana: portraitHana,
    somchai: portraitSomchai,
  } as Record<string, string>,
};

export const SPRITE_BASE = '/assets/sprites';

export const ITEM_SPRITE_MAP: Record<string, string> = {
  hoe: `${SPRITE_BASE}/item_hoe.png`,
  watering_can: `${SPRITE_BASE}/item_watering_can.png`,
  watering_can_copper: `${SPRITE_BASE}/item_watering_can_copper.png`,
  hand: `${SPRITE_BASE}/item_hand.png`,
  seed_turnip: `${SPRITE_BASE}/item_seed_turnip.png`,
  seed_strawberry: `${SPRITE_BASE}/item_seed_strawberry.png`,
  seed_corn: `${SPRITE_BASE}/item_seed_corn.png`,
  seed_tomato: `${SPRITE_BASE}/item_seed_tomato.png`,
  seed_pumpkin: `${SPRITE_BASE}/item_seed_pumpkin.png`,
  seed_sweet_potato: `${SPRITE_BASE}/item_seed_sweet_potato.png`,
  seed_winter_radish: `${SPRITE_BASE}/item_seed_winter_radish.png`,
  seed_moonflower: `${SPRITE_BASE}/item_seed_moonflower.png`,
  turnip: `${SPRITE_BASE}/item_turnip.png`,
  strawberry: `${SPRITE_BASE}/item_strawberry.png`,
  corn: `${SPRITE_BASE}/item_corn.png`,
  tomato: `${SPRITE_BASE}/item_tomato.png`,
  pumpkin: `${SPRITE_BASE}/item_pumpkin.png`,
  sweet_potato: `${SPRITE_BASE}/item_sweet_potato.png`,
  winter_radish: `${SPRITE_BASE}/item_winter_radish.png`,
  moonflower: `${SPRITE_BASE}/item_moonflower.png`,
  egg: `${SPRITE_BASE}/item_egg.png`,
  duck_egg: `${SPRITE_BASE}/item_duck_egg.png`,
  milk: `${SPRITE_BASE}/item_milk.png`,
  wool: `${SPRITE_BASE}/item_wool.png`,
  truffle: `${SPRITE_BASE}/item_truffle.png`,
  sprinkler: `${SPRITE_BASE}/gadget_sprinkler.png`,
  scarecrow: `${SPRITE_BASE}/gadget_scarecrow.png`,
  greenhouse_bed: `${SPRITE_BASE}/gadget_greenhouse.png`,
  fertilizer: `${SPRITE_BASE}/item_fertilizer.png`,
  fence: `${SPRITE_BASE}/prop_fence.png`,
  gate: `${SPRITE_BASE}/prop_fence_gate.png`,
  hay_bale: `${SPRITE_BASE}/prop_hay.png`,
  flower_bed: `${SPRITE_BASE}/prop_flowers.png`,
  stone_well: `${SPRITE_BASE}/prop_well.png`,
  lamp_post: `${SPRITE_BASE}/prop_lamp.png`,
  signpost: `${SPRITE_BASE}/prop_signpost.png`,
  farm_cart: `${SPRITE_BASE}/prop_hay_cart.png`,
  bush: `${SPRITE_BASE}/prop_bush.png`,
  decor_rock: `${SPRITE_BASE}/prop_rock.png`,
  energy_bento: `${SPRITE_BASE}/item_energy_bento.png`,
  flower_bouquet: `${SPRITE_BASE}/item_flower_bouquet.png`,
  blue_feather: `${SPRITE_BASE}/item_blue_feather.png`,
  lucky_hat: `${SPRITE_BASE}/item_lucky_hat.png`,
  miracle_elixir: `${SPRITE_BASE}/item_miracle_elixir.png`,
};

export const ANIMAL_SPRITE_MAP: Record<string, { idle: string; walk: string }> = {
  cow: {
    idle: `${SPRITE_BASE}/animal_cow_idle.png`,
    walk: `${SPRITE_BASE}/animal_cow_walk.png`,
  },
  sheep: {
    idle: `${SPRITE_BASE}/animal_sheep_idle.png`,
    walk: `${SPRITE_BASE}/animal_sheep_walk.png`,
  },
  pig: {
    idle: `${SPRITE_BASE}/animal_pig_idle.png`,
    walk: `${SPRITE_BASE}/animal_pig_walk.png`,
  },
  chicken: {
    idle: `${SPRITE_BASE}/animal_chicken_idle.png`,
    walk: `${SPRITE_BASE}/animal_chicken_walk.png`,
  },
  duck: {
    idle: `${SPRITE_BASE}/animal_duck_idle.png`,
    walk: `${SPRITE_BASE}/animal_duck_walk.png`,
  },
  rabbit: {
    idle: `${SPRITE_BASE}/animal_rabbit_idle.png`,
    walk: `${SPRITE_BASE}/animal_rabbit_idle.png`,
  },
  dog: {
    idle: `${SPRITE_BASE}/animal_dog_idle.png`,
    walk: `${SPRITE_BASE}/animal_dog_idle.png`,
  },
  cat: {
    idle: `${SPRITE_BASE}/animal_cat_idle.png`,
    walk: `${SPRITE_BASE}/animal_cat_idle.png`,
  },
};

export function getCropStageSpriteUrl(cropId: string, stage: number, wilted: boolean): string {
  if (wilted) return `${SPRITE_BASE}/crop_stage_wilted.png`;
  const clamped = Math.max(0, Math.min(3, stage));
  return `${SPRITE_BASE}/crop_${cropId}_stage${clamped}.png`;
}
