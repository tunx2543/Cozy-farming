import React, { useEffect, useState } from 'react';
import { BookOpen, MapPin, Play, RotateCcw, Settings, Users, X } from 'lucide-react';
import { SPRITE_BASE } from '../game/assets';
import type { AccessoryStyle, HatStyle, OutfitStyle, WorldMapId } from '../game/types';
import { WORLD_MAPS } from '../game/worldMaps';
import { FarmerAvatar } from './FarmerAvatar';

interface TitleScreenProps {
  playerName: string;
  roomId: string;
  avatarColor: string;
  hatStyle: HatStyle;
  outfitStyle: OutfitStyle;
  accessory: AccessoryStyle;
  hasSavedGame: boolean;
  onChangeName: (name: string) => void;
  onChangeRoom: (room: string) => void;
  onChangeAppearance: (
    color: string,
    hatStyle: HatStyle,
    outfitStyle: OutfitStyle,
    accessory: AccessoryStyle
  ) => void;
  onContinueGame: () => void;
  onNewGame: () => void;
}

const AVATAR_SWATCHES = ['#e05646', '#3b82f6', '#10b981', '#d97706', '#8b5cf6', '#ec4899'];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  playerName,
  roomId,
  avatarColor,
  hatStyle,
  outfitStyle,
  accessory,
  hasSavedGame,
  onChangeName,
  onChangeRoom,
  onChangeAppearance,
  onContinueGame,
  onNewGame,
}) => {
  const initialBiome: WorldMapId = roomId.includes('::')
    ? ((WORLD_MAPS.find((m) => m.id === roomId.split('::')[0])?.id as WorldMapId) || 'meadow')
    : 'meadow';

  const [selectedBiome, setSelectedBiome] = useState<WorldMapId>(initialBiome);
  const [panel, setPanel] = useState<'none' | 'setup' | 'guide'>('none');

  const activeMap = WORLD_MAPS.find((m) => m.id === selectedBiome) || WORLD_MAPS[0];
  const displayRoom = roomId.includes('::') ? roomId.split('::')[1] || 'sunvale-1' : roomId || 'sunvale-1';

  const handleSelectBiome = (mapId: WorldMapId) => {
    setSelectedBiome(mapId);
    const code = roomId.includes('::') ? roomId.split('::')[1] || 'sunvale-1' : roomId || 'sunvale-1';
    onChangeRoom(mapId === 'meadow' ? code : `${mapId}::${code}`);
  };

  const handleRoomInput = (value: string) => {
    onChangeRoom(value);
    if (value.includes('::')) {
      const prefix = value.split('::')[0] as WorldMapId;
      if (WORLD_MAPS.some((m) => m.id === prefix)) {
        setSelectedBiome(prefix);
      }
    } else {
      setSelectedBiome('meadow');
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.tagName === 'INPUT') {
        if (e.key === 'Enter') {
          setPanel('none');
          onContinueGame();
        }
        return;
      }
      if (e.key === 'Escape' && panel !== 'none') {
        setPanel('none');
        return;
      }
      if (panel === 'none' && e.key === 'Enter') {
        e.preventDefault();
        onContinueGame();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onContinueGame, panel]);

  return (
    <main className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-4 sm:p-6 md:p-9">
      {/* Subtle left-side scrim so the live 3D farm world behind remains clearly visible */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(95deg, rgba(20, 12, 6, 0.58) 0%, rgba(20, 12, 6, 0.22) 45%, rgba(20, 12, 6, 0.0) 100%)',
        }}
      />

      {/* Top Row: Left Timber Title Crest + Right Season/Room Plaque */}
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="pointer-events-auto wood-panel inline-flex items-center gap-3.5 px-4 sm:px-5 py-3 rounded-2xl border-4 border-[#3a200d] shadow-2xl">
          <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-[#fff7e2] border-2 border-[#8d5b34] flex items-center justify-center shrink-0">
            <img
              src={`${SPRITE_BASE}/building_farmhouse.png`}
              alt="Sunvale Harvest"
              referrerPolicy="no-referrer"
              className="w-10 h-10 sm:w-12 sm:h-12 object-contain pixelated"
            />
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#3f220d] leading-none tracking-tight">
              หุบเขาแสงตะวัน 3D
            </h1>
            <p className="font-display text-[11px] sm:text-xs font-bold tracking-wider text-[#92501e] mt-1">
              SUNVALE HARVEST · 3D FARMING LIFE SIMULATION
            </p>
          </div>
          <img
            src={`${SPRITE_BASE}/crop_moonflower_stage3.png`}
            alt=""
            referrerPolicy="no-referrer"
            className="w-10 h-10 object-contain pixelated hidden sm:block shrink-0"
          />
        </div>

        <div className="pointer-events-auto hidden sm:flex flex-col items-end gap-1.5">
          <div className="wood-panel rounded-xl px-3.5 py-2 text-right shadow-xl">
            <div className="text-xs font-bold text-[#3f220d] flex items-center justify-end gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#22c55e] border border-[#5a3820]" />
              <span>โลกฟาร์ม 3D สด · {activeMap.nameTh}</span>
            </div>
            <div className="text-[11px] font-mono-num font-semibold text-[#754f2f] mt-0.5">
              ห้องออนไลน์: {displayRoom}
            </div>
          </div>
        </div>
      </div>

      {/* Center-Left Vertical Wooden RPG Menu Stack */}
      <section className="relative z-10 pointer-events-auto w-full max-w-[310px] sm:max-w-[330px] my-auto space-y-2.5">
        {/* Farmer Identity Card */}
        <div className="wood-panel rounded-xl p-2.5 flex items-center gap-3 shadow-lg">
          <div
            className="w-14 h-14 rounded-lg border-2 border-[#5a3820] flex items-center justify-center shrink-0 overflow-hidden"
            style={{ backgroundColor: `${avatarColor}28` }}
          >
            <FarmerAvatar
              shirtColor={avatarColor}
              hatStyle={hatStyle === 'none' ? 'bandana' : hatStyle}
              size={52}
            />
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-display font-bold text-sm text-[#2f1f14] truncate">
              {playerName || 'ต้นกล้า'}
            </div>
            <div className="text-[11px] text-[#6e4c2f] flex items-center gap-1 truncate">
              <MapPin className="w-3 h-3 shrink-0 text-[#b45309]" />
              <span className="truncate">{activeMap.nameTh} · {displayRoom}</span>
            </div>
          </div>
        </div>

        {hasSavedGame ? (
          <>
            <button
              type="button"
              data-start="true"
              onClick={onContinueGame}
              className="wood-btn w-full py-3.5 px-5 rounded-xl font-display text-lg sm:text-xl font-bold tracking-wide flex items-center justify-center gap-2.5 cursor-pointer shadow-xl"
            >
              <Play className="w-5 h-5 fill-[#15803d] text-[#15803d]" />
              <span>เล่นต่อ (Continue)</span>
            </button>

            <button
              type="button"
              onClick={onNewGame}
              className="wood-panel w-full py-2.5 px-4 rounded-xl font-display text-sm sm:text-base font-bold text-[#3f220d] hover:bg-[#fff7d6] flex items-center gap-3 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-5 h-5 text-[#c2410c] shrink-0" />
              <span>เริ่มเกมใหม่ (New Game)</span>
            </button>
          </>
        ) : (
          <button
            type="button"
            data-start="true"
            onClick={onContinueGame}
            className="wood-btn w-full py-3.5 px-5 rounded-xl font-display text-lg sm:text-xl font-bold tracking-wide flex items-center justify-center gap-2.5 cursor-pointer shadow-xl"
          >
            <Play className="w-5 h-5 fill-[#15803d] text-[#15803d]" />
            <span>เริ่มเกมใหม่ (New Game)</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setPanel('setup')}
          className="wood-panel w-full py-2.5 px-4 rounded-xl font-display text-sm sm:text-base font-bold text-[#3f220d] hover:bg-[#fff7d6] flex items-center gap-3 cursor-pointer transition-colors"
        >
          <Settings className="w-5 h-5 text-[#92501e] shrink-0" />
          <span>ตั้งค่าตัวละคร 3D & เลือกโซน</span>
        </button>

        <button
          type="button"
          onClick={() => setPanel('setup')}
          className="wood-panel w-full py-2.5 px-4 rounded-xl font-display text-sm sm:text-base font-bold text-[#3f220d] hover:bg-[#fff7d6] flex items-center gap-3 cursor-pointer transition-colors"
        >
          <Users className="w-5 h-5 text-[#0369a1] shrink-0" />
          <span>เข้าห้องออนไลน์ (Co-op)</span>
        </button>

        <button
          type="button"
          onClick={() => setPanel('guide')}
          className="wood-panel w-full py-2.5 px-4 rounded-xl font-display text-sm sm:text-base font-bold text-[#3f220d] hover:bg-[#fff7d6] flex items-center gap-3 cursor-pointer transition-colors"
        >
          <BookOpen className="w-5 h-5 text-[#15803d] shrink-0" />
          <span>คู่มือเกม 3D & วิธีเล่น</span>
        </button>
      </section>

      {/* Bottom Hint Bar */}
      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-medium text-[#fff9e8] drop-shadow-[0_2px_3px_rgba(0,0,0,0.92)]">
        <span>ยินดีต้อนรับสู่โลกฟาร์ม 3 มิติสุดอบอุ่น ♥</span>
        <span className="hidden md:inline text-xs text-[#fde68a]">
          WASD เดิน · Shift วิ่ง · Space กระโดด · E ใช้เครื่องมือ/เข้าบ้าน/คุย · Q/R หมุนกล้อง · ล้อเมาส์ซูม
        </span>
      </footer>

      {/* Modal 1: Character Customization, Co-op Room & Biome Map Picker */}
      {panel === 'setup' && (
        <div
          className="fixed inset-0 z-40 pointer-events-auto flex items-center justify-center p-4 bg-black/65"
          role="dialog"
          aria-label="ตั้งค่าตัวละครและแผนที่ฟาร์ม"
        >
          <div className="wood-panel w-full max-w-2xl max-h-[88vh] rounded-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 bg-[#4d2c14] text-[#fdf3dc] border-b-2 border-[#8d5b34]">
              <h2 className="font-display text-lg font-bold">แต่งตัวชาวไร่ 3D เลือกแผนที่ และห้อง Co-op</h2>
              <button
                type="button"
                onClick={() => setPanel('none')}
                aria-label="ปิดหน้าต่างตั้งค่า"
                className="p-1.5 rounded-lg bg-[#6e3d19] hover:bg-[#8d5b34] text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto pixel-scroll space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
                {/* Farmer Live Preview & Colors */}
                <div className="sm:col-span-6 p-3 rounded-xl bg-[#eedec0] border-2 border-[#b58b57] space-y-2.5">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-16 h-16 rounded-xl border-2 border-[#5a3820] flex items-center justify-center shrink-0"
                      style={{ backgroundColor: `${avatarColor}22` }}
                    >
                      <FarmerAvatar
                        shirtColor={avatarColor}
                        hatStyle={hatStyle === 'none' ? 'bandana' : hatStyle}
                        size={60}
                      />
                    </div>
                    <div className="space-y-1.5 min-w-0">
                      <div className="text-xs font-bold text-[#4d2c14]">สีเสื้อชาวไร่</div>
                      <div className="flex flex-wrap gap-1.5">
                        {AVATAR_SWATCHES.map((c) => (
                          <button
                            key={c}
                            type="button"
                            aria-label={`เลือกสีชุด ${c}`}
                            onClick={() => onChangeAppearance(c, hatStyle, outfitStyle, accessory)}
                            className={`w-5 h-5 rounded border cursor-pointer ${
                              avatarColor === c ? 'border-[#2c1708] scale-110 ring-2 ring-[#fde047]' : 'border-[#754f2f]'
                            }`}
                            style={{ backgroundColor: c }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-[11px] font-bold text-[#4d2c14]">ชุด · หมวก · เครื่องประดับ</div>
                    <div className="flex flex-wrap gap-1">
                      {(
                        [
                          { id: 'overalls', label: 'เอี๊ยม' },
                          { id: 'tunic', label: 'ลินิน' },
                          { id: 'vest', label: 'เสื้อกั๊ก' },
                        ] as const
                      ).map((o) => (
                        <button
                          key={o.id}
                          type="button"
                          onClick={() => onChangeAppearance(avatarColor, hatStyle, o.id, accessory)}
                          className={`px-2 py-0.5 rounded text-[11px] font-bold border cursor-pointer ${
                            outfitStyle === o.id
                              ? 'bg-[#4d2c14] text-[#fde047] border-[#2c1708]'
                              : 'bg-[#fffaf0] text-[#5a3820] border-[#bfa074]'
                          }`}
                        >
                          {o.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {(
                        [
                          { id: 'straw', label: 'หมวกฟาง' },
                          { id: 'bandana', label: 'เข้าชุด' },
                          { id: 'lucky', label: 'นำโชค' },
                          { id: 'none', label: 'ไม่สวมหมวก' },
                        ] as const
                      ).map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => onChangeAppearance(avatarColor, h.id, outfitStyle, accessory)}
                          className={`px-2 py-0.5 rounded text-[11px] font-bold border cursor-pointer ${
                            hatStyle === h.id
                              ? 'bg-[#4d2c14] text-[#fde047] border-[#2c1708]'
                              : 'bg-[#fffaf0] text-[#5a3820] border-[#bfa074]'
                          }`}
                        >
                          {h.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {(
                        [
                          { id: 'none', label: 'ไม่มีพร็อพ' },
                          { id: 'scarf', label: 'ผ้าพันคอ' },
                          { id: 'backpack', label: 'กระเป๋าเป้' },
                          { id: 'flower_pin', label: 'ดอกไม้' },
                        ] as const
                      ).map((acc) => (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => onChangeAppearance(avatarColor, hatStyle, outfitStyle, acc.id)}
                          className={`px-2 py-0.5 rounded text-[11px] font-bold border cursor-pointer ${
                            accessory === acc.id
                              ? 'bg-[#15803d] text-white border-[#14532d]'
                              : 'bg-[#fffaf0] text-[#5a3820] border-[#bfa074]'
                          }`}
                        >
                          {acc.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Farmer Name & Room Input */}
                <div className="sm:col-span-6 space-y-2.5">
                  <div>
                    <label htmlFor="player-name-input" className="block text-xs font-bold text-[#5a3820] mb-1">
                      ชื่อชาวไร่ของคุณ
                    </label>
                    <input
                      id="player-name-input"
                      type="text"
                      maxLength={20}
                      value={playerName}
                      onChange={(e) => onChangeName(e.target.value)}
                      placeholder="เช่น ต้นกล้า"
                      className="w-full px-3 py-2 rounded-lg bg-[#fffdf7] border-2 border-[#8d5b34] text-sm font-medium text-[#2f1f14] focus:outline-none focus:border-[#d97706]"
                    />
                  </div>
                  <div>
                    <label htmlFor="room-id-input" className="block text-xs font-bold text-[#5a3820] mb-1">
                      รหัสห้องออนไลน์ (Co-op เล่นกับเพื่อน)
                    </label>
                    <input
                      id="room-id-input"
                      type="text"
                      maxLength={28}
                      value={roomId}
                      onChange={(e) => handleRoomInput(e.target.value)}
                      placeholder="sunvale-1"
                      className="w-full px-3 py-2 rounded-lg bg-[#fffdf7] border-2 border-[#8d5b34] text-sm font-mono-num font-medium text-[#2f1f14] focus:outline-none focus:border-[#d97706]"
                    />
                  </div>
                </div>
              </div>

              {/* World Biome Selector */}
              <div>
                <div className="text-xs font-bold text-[#4d2c14] mb-2">เลือกภูมิประเทศฟาร์ม 3D (6 โซนเชื่อมต่อด้วยประตูมิติ)</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {WORLD_MAPS.map((m) => {
                    const active = selectedBiome === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => handleSelectBiome(m.id)}
                        className={`flex items-center gap-2.5 p-2.5 rounded-xl border-2 text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#fff7d6] border-[#d97706] shadow-sm'
                            : 'bg-[#fffaf0] border-[#b58b57] hover:bg-[#fffdf7]'
                        }`}
                      >
                        <img
                          src={m.sprite}
                          alt={m.nameTh}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 object-contain pixelated shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-display font-bold text-xs text-[#2f1f14] truncate">{m.nameTh}</div>
                          <div className="text-[10px] text-[#6e4c2f] truncate">{m.taglineTh}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setPanel('none')}
                  className="px-4 py-2.5 rounded-xl font-display font-bold text-sm bg-[#eedec0] border-2 border-[#8d5b34] text-[#2f1f14] cursor-pointer"
                >
                  บันทึกและกลับ
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPanel('none');
                    onContinueGame();
                  }}
                  className="wood-btn flex-1 py-2.5 px-5 rounded-xl font-display font-bold text-sm cursor-pointer"
                >
                  เข้าสู่ฟาร์ม 3D เลย!
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Cozy Farming 3D Guide */}
      {panel === 'guide' && (
        <div
          className="fixed inset-0 z-40 pointer-events-auto flex items-center justify-center p-4 bg-black/65"
          role="dialog"
          aria-label="คู่มือทำฟาร์ม 3D"
        >
          <div className="wood-panel w-full max-w-xl max-h-[86vh] rounded-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 bg-[#4d2c14] text-[#fdf3dc] border-b-2 border-[#8d5b34]">
              <h2 className="font-display text-lg font-bold">คู่มือการทำฟาร์ม 3 มิติ หุบเขาแสงตะวัน</h2>
              <button
                type="button"
                onClick={() => setPanel('none')}
                aria-label="ปิดคู่มือ"
                className="p-1.5 rounded-lg bg-[#6e3d19] hover:bg-[#8d5b34] text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto pixel-scroll space-y-4 text-xs sm:text-sm text-[#2f1f14]">
              <div className="p-3.5 rounded-xl bg-[#fffaf0] border-2 border-[#b58b57] space-y-1.5">
                <div className="font-display font-bold text-base text-[#4d2c14]">การควบคุมโลก 3D & มือถือ</div>
                <div>• เดิน: กด WASD / ลูกศร (มือถือใช้จอยสติ๊กซ้าย) · กด Shift ค้างเพื่อวิ่ง</div>
                <div>• กระโดด: กด Space · หมุนกล้อง: กด Q / R หรือลากเมาส์ขวา · ซูม: สกอลล์เมาส์</div>
                <div>• ใช้เครื่องมือ / เก็บผลผลิต / เข้าประตูบ้าน / คุยกับชาวบ้าน / ตกปลา: กด E หรือคลิก</div>
                <div>• แถบลัดกระเป๋า: กดเลข 1-9 · กินอาหารฟื้นพลัง: กด F</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#fffaf0] border-2 border-[#b58b57] space-y-1.5">
                <div className="font-display font-bold text-base text-[#4d2c14]">ชีวิตประจำวันในฟาร์ม 3D</div>
                <div>• เดินเข้าประตูบ้านไร่เพื่อเข้าสู่ภายในบ้าน 3D นอนเตียงข้ามวัน ทำอาหารที่เตา และจัดวางเฟอร์นิเจอร์</div>
                <div>• ถือเบ็ดตกปลาไปริมแม่น้ำหรือสระน้ำ กด E เพื่อเหวี่ยงเบ็ด รอปลาฮุบ แล้วกด E เพื่อดึงปลา!</div>
                <div>• เดินผ่านประตูมิติทางทิศเหนือ ตะวันออก หรือใต้ เพื่อเดินทางเชื่อมต่อไปยัง 6 โซนธรรมชาติ</div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPanel('none');
                  onContinueGame();
                }}
                className="wood-btn w-full py-2.5 rounded-xl font-display font-bold text-sm cursor-pointer"
              >
                เข้าใจแล้ว เข้าสู่ฟาร์ม 3D!
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
