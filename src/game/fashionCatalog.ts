import type {
  AccessoryStyle,
  AuraStyle,
  EyewearStyle,
  HatStyle,
  OutfitStyle,
} from './types';

export type FashionSlotCategory = 'hat' | 'outfit' | 'eyewear' | 'accessory' | 'aura';

export interface FashionItemDef {
  id: string; // e.g., 'hat:crown'
  category: FashionSlotCategory;
  styleValue: string;
  nameTh: string;
  descriptionTh: string;
  priceGold: number; // 0 = free starter item
  rarity: 'starter' | 'cozy' | 'rare' | 'legend';
  previewColor: string;
}

export const FASHION_COLOR_SWATCHES: Array<{ hex: string; nameTh: string }> = [
  { hex: '#e05646', nameTh: 'แดงสตรอว์เบอร์รี' },
  { hex: '#d97706', nameTh: 'ส้มอำพัน' },
  { hex: '#eab308', nameTh: 'เหลืองทานตะวัน' },
  { hex: '#10b981', nameTh: 'เขียวมรกต' },
  { hex: '#06b6d4', nameTh: 'ฟ้าน้ำทะเล' },
  { hex: '#3b82f6', nameTh: 'น้ำเงินท้องฟ้า' },
  { hex: '#8b5cf6', nameTh: 'ม่วงลาเวนเดอร์' },
  { hex: '#ec4899', nameTh: 'ชมพูซากุระ' },
  { hex: '#f8fafc', nameTh: 'ขาวครีม' },
  { hex: '#334155', nameTh: 'ดำมิดไนท์' },
];

export const FASHION_CATALOG: FashionItemDef[] = [
  // Hats
  {
    id: 'hat:straw',
    category: 'hat',
    styleValue: 'straw',
    nameTh: 'หมวกฟางชาวไร่',
    descriptionTh: 'หมวกฟางสานคลาสสิกพร้อมริบบิ้นสีเข้าชุด',
    priceGold: 0,
    rarity: 'starter',
    previewColor: '#eab308',
  },
  {
    id: 'hat:bandana',
    category: 'hat',
    styleValue: 'bandana',
    nameTh: 'หมวกผ้าโพกเข้าชุด',
    descriptionTh: 'ผ้าโพกหัวลายอบอุ่น สวมใส่สบายคล่องตัว',
    priceGold: 0,
    rarity: 'starter',
    previewColor: '#e05646',
  },
  {
    id: 'hat:none',
    category: 'hat',
    styleValue: 'none',
    nameTh: 'โชว์ทรงผมธรรมชาติ',
    descriptionTh: 'ถอดหมวกเพื่อโชว์ทรงผมต้นฉบับของตัวละคร',
    priceGold: 0,
    rarity: 'starter',
    previewColor: '#94a3b8',
  },
  {
    id: 'hat:lucky',
    category: 'hat',
    styleValue: 'lucky',
    nameTh: 'หมวกนำโชคดาวทอง',
    descriptionTh: 'ประดับดาวนำโชค เชื่อกันว่าเก็บผลผลิตได้อารมณ์ดี',
    priceGold: 0,
    rarity: 'cozy',
    previewColor: '#f59e0b',
  },
  {
    id: 'hat:beret',
    category: 'hat',
    styleValue: 'beret',
    nameTh: 'หมวกเบเร่ต์ศิลปิน',
    descriptionTh: 'เบเร่ต์ทรงน่ารักสไตล์เมืองยุโรป',
    priceGold: 160,
    rarity: 'cozy',
    previewColor: '#ec4899',
  },
  {
    id: 'hat:sun_visor',
    category: 'hat',
    styleValue: 'sun_visor',
    nameTh: 'หมวกแก๊ปกันแดด',
    descriptionTh: 'หมวกแก๊ปสปอร์ตสำหรับวันแดดจ้าและเที่ยวชายหาด',
    priceGold: 180,
    rarity: 'cozy',
    previewColor: '#0ea5e9',
  },
  {
    id: 'hat:flower_crown',
    category: 'hat',
    styleValue: 'flower_crown',
    nameTh: 'มงกุฎดอกไม้ฤดูใบไม้ผลิ',
    descriptionTh: 'พวงมาลัยดอกไม้หลากสีสันรอบศีรษะ',
    priceGold: 240,
    rarity: 'rare',
    previewColor: '#f472b6',
  },
  {
    id: 'hat:cat_ears',
    category: 'hat',
    styleValue: 'cat_ears',
    nameTh: 'ที่คาดผมหูแมวน่ารัก',
    descriptionTh: 'หูแมวคู่สุดคิ้วท์ ยอดฮิตเวลาเดินเล่นออนไลน์',
    priceGold: 320,
    rarity: 'rare',
    previewColor: '#fb7185',
  },
  {
    id: 'hat:wizard',
    category: 'hat',
    styleValue: 'wizard',
    nameTh: 'หมวกพ่อมดแห่งหุบเขา',
    descriptionTh: 'หมวกทรงสูงประดับแถบดาวทองลึกลับ',
    priceGold: 420,
    rarity: 'rare',
    previewColor: '#7c3aed',
  },
  {
    id: 'hat:crown',
    category: 'hat',
    styleValue: 'crown',
    nameTh: 'มงกุฎราชันย์แห่งซันเวล',
    descriptionTh: 'มงกุฎทองคำประดับอัญมณีสำหรับเจ้าแห่งฟาร์มตัวจริง',
    priceGold: 680,
    rarity: 'legend',
    previewColor: '#facc15',
  },

  // Outfits (3D Torso & Waist Layered Accents)
  {
    id: 'outfit:overalls',
    category: 'outfit',
    styleValue: 'overalls',
    nameTh: 'ชุดเข็มขัดชาวไร่คลาสสิก',
    descriptionTh: 'คาดเข็มขัดหนังพร้อมกระเป๋าเครื่องมือสีธีม',
    priceGold: 0,
    rarity: 'starter',
    previewColor: '#b45309',
  },
  {
    id: 'outfit:tunic',
    category: 'outfit',
    styleValue: 'tunic',
    nameTh: 'ผ้าคาดเอวสไตล์ลินิน',
    descriptionTh: 'ผ้าคาดเอวชายปลิวพร้อมปกคอเสื้อสีเข้าชุด',
    priceGold: 0,
    rarity: 'starter',
    previewColor: '#10b981',
  },
  {
    id: 'outfit:vest',
    category: 'outfit',
    styleValue: 'vest',
    nameTh: 'สายสะพายชุดกั๊กนักสำรวจ',
    descriptionTh: 'สายคล้องไหล่สไตล์ลุยเหมืองพร้อมหัวเข็มขัดทองเหลือง',
    priceGold: 0,
    rarity: 'starter',
    previewColor: '#2563eb',
  },
  {
    id: 'outfit:explorer',
    category: 'outfit',
    styleValue: 'explorer',
    nameTh: 'สายคาดเข็มทิศนักผจญภัย',
    descriptionTh: 'สายสะพายเฉียงอกพร้อมกระเป๋าเข็มทิศทอง',
    priceGold: 220,
    rarity: 'cozy',
    previewColor: '#0284c7',
  },
  {
    id: 'outfit:sakura',
    category: 'outfit',
    styleValue: 'sakura',
    nameTh: 'โอบิซากุระประดับโบว์',
    descriptionTh: 'ผ้าคาดเอวโอบิสไตล์ญี่ปุ่นพร้อมโบว์ดอกซากุระ',
    priceGold: 360,
    rarity: 'rare',
    previewColor: '#f472b6',
  },
  {
    id: 'outfit:royal',
    category: 'outfit',
    styleValue: 'royal',
    nameTh: 'ชุดยศขุนนางแห่งหุบเขา',
    descriptionTh: 'อินทรธนูสีทองบนบ่าพร้อมสายสะพายเกียรติยศ',
    priceGold: 540,
    rarity: 'legend',
    previewColor: '#facc15',
  },

  // Eyewear
  {
    id: 'eyewear:none',
    category: 'eyewear',
    styleValue: 'none',
    nameTh: 'ไม่สวมแว่นตา',
    descriptionTh: 'โชว์ใบหน้าสดใสตามธรรมชาติ',
    priceGold: 0,
    rarity: 'starter',
    previewColor: '#94a3b8',
  },
  {
    id: 'eyewear:round_glasses',
    category: 'eyewear',
    styleValue: 'round_glasses',
    nameTh: 'แว่นตากลมวินเทจ',
    descriptionTh: 'แว่นกรอบกลมสีทองอ่อนดูฉลาดอบอุ่น',
    priceGold: 0,
    rarity: 'starter',
    previewColor: '#ca8a04',
  },
  {
    id: 'eyewear:sunglasses',
    category: 'eyewear',
    styleValue: 'sunglasses',
    nameTh: 'แว่นกันแดดสุดเท่',
    descriptionTh: 'แว่นดำสุดคูลสำหรับเดินชายหาดซันเพทัล',
    priceGold: 190,
    rarity: 'cozy',
    previewColor: '#1e293b',
  },
  {
    id: 'eyewear:monocle',
    category: 'eyewear',
    styleValue: 'monocle',
    nameTh: 'แว่นตาข้างเดียวสุดหรู',
    descriptionTh: 'โมโนเคิลกรอบทองพร้อมสายโซ่สไตล์ผู้ดี',
    priceGold: 290,
    rarity: 'rare',
    previewColor: '#f59e0b',
  },
  {
    id: 'eyewear:star_shades',
    category: 'eyewear',
    styleValue: 'star_shades',
    nameTh: 'แว่นตารูปดาวปาร์ตี้',
    descriptionTh: 'แว่นดาวชมพูทองโดดเด่นสะดุดตาในห้องออนไลน์',
    priceGold: 380,
    rarity: 'rare',
    previewColor: '#ec4899',
  },

  // Back & Neck Accessories
  {
    id: 'accessory:none',
    category: 'accessory',
    styleValue: 'none',
    nameTh: 'ไม่ใส่เครื่องประดับ',
    descriptionTh: 'ชุดโล่งสบายสไตล์มินิมอล',
    priceGold: 0,
    rarity: 'starter',
    previewColor: '#94a3b8',
  },
  {
    id: 'accessory:scarf',
    category: 'accessory',
    styleValue: 'scarf',
    nameTh: 'ผ้าพันคอไหมพรมอบอุ่น',
    descriptionTh: 'ผ้าพันคอรอบคอเปลี่ยนสีตามธีมชุดของคุณ',
    priceGold: 0,
    rarity: 'starter',
    previewColor: '#e05646',
  },
  {
    id: 'accessory:backpack',
    category: 'accessory',
    styleValue: 'backpack',
    nameTh: 'กระเป๋าเป้เดินป่านักสำรวจ',
    descriptionTh: 'เป้หนังพร้อมสายรัดสำหรับออกสำรวจเหมืองและป่า',
    priceGold: 0,
    rarity: 'starter',
    previewColor: '#92400e',
  },
  {
    id: 'accessory:flower_pin',
    category: 'accessory',
    styleValue: 'flower_pin',
    nameTh: 'เข็มกลัดดอกไม้ทัดอก',
    descriptionTh: 'ดอกไม้สดสีหวานติดบริเวณปกเสื้อ',
    priceGold: 0,
    rarity: 'starter',
    previewColor: '#f43f5e',
  },
  {
    id: 'accessory:ribbon_bow',
    category: 'accessory',
    styleValue: 'ribbon_bow',
    nameTh: 'โบว์ใหญ่ประดับหลัง',
    descriptionTh: 'โบว์ผ้าไหมขนาดใหญ่ด้านหลังสีเข้ากับชุด',
    priceGold: 240,
    rarity: 'cozy',
    previewColor: '#ec4899',
  },
  {
    id: 'accessory:cat_tail',
    category: 'accessory',
    styleValue: 'cat_tail',
    nameTh: 'หางแมวขยับได้',
    descriptionTh: 'หางแมวน่ารักด้านหลัง เข้าคู่กับที่คาดผมหูแมว',
    priceGold: 320,
    rarity: 'rare',
    previewColor: '#f97316',
  },
  {
    id: 'accessory:cape',
    category: 'accessory',
    styleValue: 'cape',
    nameTh: 'ผ้าคลุมนักผจญภัย',
    descriptionTh: 'ผ้าคลุมไหล่ยาวปลิวไสวพร้อมกลัดทอง',
    priceGold: 420,
    rarity: 'rare',
    previewColor: '#dc2626',
  },
  {
    id: 'accessory:fairy_wings',
    category: 'accessory',
    styleValue: 'fairy_wings',
    nameTh: 'ปีกแฟรี่ผีเสื้อระยิบระยับ',
    descriptionTh: 'ปีกใสประกายแสงสีฟ้าม่วง ขยับพริ้วตลอดเวลา',
    priceGold: 580,
    rarity: 'legend',
    previewColor: '#38bdf8',
  },
  {
    id: 'accessory:angel_wings',
    category: 'accessory',
    styleValue: 'angel_wings',
    nameTh: 'ปีกนางฟ้าสีขาวบริสุทธิ์',
    descriptionTh: 'ปีกขนนกสีขาวเรืองแสงอ่อนๆ สุดอลังการ',
    priceGold: 650,
    rarity: 'legend',
    previewColor: '#f8fafc',
  },

  // Auras (Online Show-off!)
  {
    id: 'aura:none',
    category: 'aura',
    styleValue: 'none',
    nameTh: 'ไม่มีออร่า',
    descriptionTh: 'เดินเล่นแบบเรียบง่ายเป็นธรรมชาติ',
    priceGold: 0,
    rarity: 'starter',
    previewColor: '#94a3b8',
  },
  {
    id: 'aura:fireflies',
    category: 'aura',
    styleValue: 'fireflies',
    nameTh: 'ออร่าหิ่งห้อยแสงอุ่น',
    descriptionTh: 'แสงหิ่งห้อยสีทองลอยวนรอบตัว',
    priceGold: 260,
    rarity: 'cozy',
    previewColor: '#fde047',
  },
  {
    id: 'aura:petals',
    category: 'aura',
    styleValue: 'petals',
    nameTh: 'ออร่ากลีบซากุระโปรยปราย',
    descriptionTh: 'กลีบดอกไม้สีชมพูหมุนวนรอบตัวละคร',
    priceGold: 360,
    rarity: 'rare',
    previewColor: '#f9a8d4',
  },
  {
    id: 'aura:heart_halo',
    category: 'aura',
    styleValue: 'heart_halo',
    nameTh: 'ออร่าหัวใจสีชมพู',
    descriptionTh: 'ประกายหัวใจแสนอบอุ่นล้อมรอบตัว',
    priceGold: 450,
    rarity: 'rare',
    previewColor: '#fb7185',
  },
  {
    id: 'aura:starlight',
    category: 'aura',
    styleValue: 'starlight',
    nameTh: 'ออร่าดาราจักรแสงดาว',
    descriptionTh: 'วงแหวนแสงดาวสีฟ้าทองระยิบระยับระดับตำนาน',
    priceGold: 620,
    rarity: 'legend',
    previewColor: '#38bdf8',
  },
];

export const DEFAULT_OWNED_FASHION_IDS: string[] = FASHION_CATALOG.filter(
  (item) => item.priceGold === 0
).map((item) => item.id);

export function getFashionItem(category: FashionSlotCategory, styleValue: string): FashionItemDef | undefined {
  return FASHION_CATALOG.find((item) => item.category === category && item.styleValue === styleValue);
}

export function isFashionUnlocked(
  ownedFashionIds: string[] | undefined,
  category: FashionSlotCategory,
  styleValue: string
): boolean {
  const def = getFashionItem(category, styleValue);
  if (!def) return false;
  if (def.priceGold <= 0) return true;
  return Boolean(ownedFashionIds?.includes(def.id));
}

export const VALID_HAT_STYLES = new Set<HatStyle>(
  FASHION_CATALOG.filter((i) => i.category === 'hat').map((i) => i.styleValue as HatStyle)
);
export const VALID_OUTFIT_STYLES = new Set<OutfitStyle>(
  FASHION_CATALOG.filter((i) => i.category === 'outfit').map((i) => i.styleValue as OutfitStyle)
);
export const VALID_EYEWEAR_STYLES = new Set<EyewearStyle>(
  FASHION_CATALOG.filter((i) => i.category === 'eyewear').map((i) => i.styleValue as EyewearStyle)
);
export const VALID_ACCESSORY_STYLES = new Set<AccessoryStyle>(
  FASHION_CATALOG.filter((i) => i.category === 'accessory').map((i) => i.styleValue as AccessoryStyle)
);
export const VALID_AURA_STYLES = new Set<AuraStyle>(
  FASHION_CATALOG.filter((i) => i.category === 'aura').map((i) => i.styleValue as AuraStyle)
);
