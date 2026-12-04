import type { WorldMapId } from './types';

export const WORLD_MAPS: {
  id: WorldMapId;
  nameTh: string;
  taglineTh: string;
  descriptionTh: string;
  icon: string;
  preview: string;
}[] = [
  { id: 'meadow', nameTh: 'ทุ่งซันเวล', taglineTh: 'บ้านหลังแรก', descriptionTh: 'ทุ่งหญ้าเขียวชอุ่ม ฟาร์มและหมู่บ้านอบอุ่น', icon: '🌻', preview: 'linear-gradient(135deg,#9acb68,#e6c47a 55%,#6fae83)' },
  { id: 'whisperwood', nameTh: 'ป่ากระซิบ', taglineTh: 'ป่าลึกและเห็ดเรืองแสง', descriptionTh: 'ป่ามอสสีเขียวเข้ม ต้นไม้ใหญ่และทางเดินลับ', icon: '🌲', preview: 'linear-gradient(135deg,#244d3b,#6f9860 55%,#b5a66a)' },
  { id: 'moonlake', nameTh: 'ทะเลสาบจันทรา', taglineTh: 'สายน้ำสีคราม', descriptionTh: 'ริมทะเลสาบสีฟ้าใส หมอกบางและแสงระยิบระยับ', icon: '🌙', preview: 'linear-gradient(135deg,#315d82,#72b6c4 55%,#c3d9c7)' },
  { id: 'goldenfield', nameTh: 'ทุ่งรวงทอง', taglineTh: 'ฤดูใบไม้ร่วง', descriptionTh: 'ทุ่งสีอำพัน ใบไม้แดงและสวนผลไม้', icon: '🍂', preview: 'linear-gradient(135deg,#9b552e,#d99b43 55%,#e9c778)' },
  { id: 'frostpeak', nameTh: 'หุบเขาหิมะ', taglineTh: 'ฤดูหนาวแสนสงบ', descriptionTh: 'ป่าสนหิมะ พื้นน้ำแข็งและแสงฟ้าหนาว', icon: '❄️', preview: 'linear-gradient(135deg,#6e9ab7,#d7e9f0 55%,#8db5c9)' },
  { id: 'suncoast', nameTh: 'ชายฝั่งตะวัน', taglineTh: 'ทะเลและหาดทราย', descriptionTh: 'ชายหาดสีทอง ต้นปาล์มและน้ำทะเลเขียวมรกต', icon: '🏝️', preview: 'linear-gradient(135deg,#d6b66c,#e9d59a 45%,#49aeb0)' },
];

export function isWorldMapId(value: string): value is WorldMapId {
  return WORLD_MAPS.some((map) => map.id === value);
}
