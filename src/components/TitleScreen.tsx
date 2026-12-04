import React, { useEffect, useState } from 'react';
import { BookOpen, MapPin, Play, Settings, Users, X } from 'lucide-react';
import { GENERATED_ART, SPRITE_BASE } from '../game/assets';
import type { HatStyle, WorldMapId } from '../game/types';
import { WORLD_MAPS } from '../game/worldMaps';
import { FarmerAvatar } from './FarmerAvatar';

interface TitleScreenProps {
  playerName: string;
  roomId: string;
  avatarColor: string;
  hatStyle: HatStyle;
  onChangeName: (name: string) => void;
  onChangeRoom: (room: string) => void;
  onChangeAppearance: (color: string, hatStyle: HatStyle) => void;
  onStart: () => void;
}

const AVATAR_SWATCHES = ['#e05646', '#3b82f6', '#10b981', '#d97706', '#8b5cf6', '#ec4899'];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  playerName,
  roomId,
  avatarColor,
  hatStyle,
  onChangeName,
  onChangeRoom,
  onChangeAppearance,
  onStart,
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
          onStart();
        }
        return;
      }
      if (e.key === 'Escape' && panel !== 'none') {
        setPanel('none');
        return;
      }
      if (panel === 'none' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart, panel]);

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#2b1d12] flex flex-col justify-between p-4 sm:p-6 md:p-9">
      {/* Full-Screen Scenic Pixel Art Key-Art */}
      <img
        src={GENERATED_ART.titleBg}
        alt="หุบเขาแสงตะวัน Cozy Farming"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover pixelated"
      />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(95deg, rgba(24, 14, 7, 0.72) 0%, rgba(24, 14, 7, 0.34) 44%, rgba(24, 14, 7, 0.08) 100%)',
        }}
      />

      {/* Top Row: Left Timber Title Crest + Right Season/Room Plaque */}
      <div className="relative z-10 flex items-start justify-between gap-3">
        {/* Timber Title Crest */}
        <div className="wood-panel inline-flex items-center gap-3.5 px-4 sm:px-5 py-3 rounded-2xl border-4 border-[#3a200d] shadow-2xl">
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
              หุบเขาแสงตะวัน
            </h1>
            <p className="font-display text-[11px] sm:text-xs font-bold tracking-wider text-[#92501e] mt-1">
              SUNVALE HARVEST · GROW · LIVE · COZY FARMING
            </p>
          </div>
          <img
            src={`${SPRITE_BASE}/crop_moonflower_stage3.png`}
            alt=""
            referrerPolicy="no-referrer"
            className="w-10 h-10 object-contain pixelated hidden sm:block shrink-0"
          />
        </div>

        {/* Top-Right Wooden Season & Room Summary Plaque */}
        <div className="hidden sm:flex flex-col items-end gap-1.5">
          <div className="wood-panel rounded-xl px-3.5 py-2 text-right shadow-xl">
            <div className="text-xs font-bold text-[#3f220d] flex items-center justify-end gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#f59e0b] border border-[#5a3820]" />
              <span>ฤดูใบไม้ผลิ · {activeMap.nameTh}</span>
            </div>
            <div className="text-[11px] font-mono-num font-semibold text-[#754f2f] mt-0.5">
              ห้องออนไลน์: {displayRoom}
            </div>
          </div>
        </div>
      </div>

      {/* Center-Left Vertical Wooden RPG Menu Stack (matches Attachment 2 cleanly) */}
      <section className="relative z-10 w-full max-w-[300px] sm:max-w-[320px] my-auto space-y-2.5">
        {/* Farmer Mini Identity Card */}
        <div className="wood-panel rounded-xl p-2.5 flex items-center gap-3 shadow-lg">
          <div
            className="w-14 h-14 rounded-lg border-2 border-[#5a3820] flex items-center justify-center shrink-0 overflow-hidden"
            style={{ backgroundColor: `${avatarColor}28` }}
          >
            <FarmerAvatar shirtColor={avatarColor} hatStyle={hatStyle} size={52} />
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

        {/* Primary Golden Start CTA */}
        <button
          type="button"
          data-start="true"
          onClick={onStart}
          className="wood-btn w-full py-3.5 px-5 rounded-xl font-display text-lg sm:text-xl font-bold tracking-wide flex items-center justify-center gap-2.5 cursor-pointer shadow-xl"
        >
          <Play className="w-5 h-5 fill-[#15803d] text-[#15803d]" />
          <span>เริ่มทำฟาร์มเลย</span>
        </button>

        {/* Secondary Wooden Menu Buttons */}
        <button
          type="button"
          onClick={() => setPanel('setup')}
          className="wood-panel w-full py-2.5 px-4 rounded-xl font-display text-sm sm:text-base font-bold text-[#3f220d] hover:bg-[#fff7d6] flex items-center gap-3 cursor-pointer transition-colors"
        >
          <Settings className="w-5 h-5 text-[#92501e] shrink-0" />
          <span>ตั้งค่าตัวละคร & เลือกแผนที่</span>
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
          <span>คู่มือเกม & วิธีเล่น</span>
        </button>
      </section>

      {/* Bottom Safe-Margin Flat Welcome & Control Hint */}
      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-medium text-[#fff9e8] drop-shadow-[0_2px_3px_rgba(0,0,0,0.92)]">
        <span>ยินดีต้อนรับสู่โลกแห่งการทำฟาร์มสุดแสนอบอุ่น ♥</span>
        <span className="hidden md:inline text-xs text-[#fde68a]">
          WASD / แตะหน้าจอเพื่อเดิน · Space ใช้งานอุปกรณ์ · 1-9 เลือกช่องกระเป๋า
        </span>
      </footer>

      {/* Modal 1: Character Customization, Co-op Room & Biome Map Picker */}
      {panel === 'setup' && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65"
          role="dialog"
          aria-label="ตั้งค่าตัวละครและแผนที่ฟาร์ม"
        >
          <div className="wood-panel w-full max-w-2xl max-h-[88vh] rounded-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 bg-[#4d2c14] text-[#fdf3dc] border-b-2 border-[#8d5b34]">
              <h2 className="font-display text-lg font-bold">แต่งตัวชาวไร่ เลือกแผนที่ และห้อง Co-op</h2>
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
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                {/* Farmer Live Preview & Colors */}
                <div className="sm:col-span-5 flex items-center gap-3 p-3 rounded-xl bg-[#eedec0] border-2 border-[#b58b57]">
                  <div
                    className="w-20 h-20 rounded-xl border-2 border-[#5a3820] flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${avatarColor}22` }}
                  >
                    <FarmerAvatar shirtColor={avatarColor} hatStyle={hatStyle} size={74} />
                  </div>
                  <div className="space-y-2 min-w-0">
                    <div className="text-xs font-bold text-[#4d2c14]">สีเสื้อ & หมวก</div>
                    <div className="flex flex-wrap gap-1.5">
                      {AVATAR_SWATCHES.map((c) => (
                        <button
                          key={c}
                          type="button"
                          aria-label={`เลือกสีชุด ${c}`}
                          onClick={() => onChangeAppearance(c, hatStyle)}
                          className={`w-5 h-5 rounded border cursor-pointer ${
                            avatarColor === c ? 'border-[#2c1708] scale-110 ring-2 ring-[#fde047]' : 'border-[#754f2f]'
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {(
                        [
                          { id: 'straw', label: 'ฟาง' },
                          { id: 'bandana', label: 'เข้าชุด' },
                          { id: 'lucky', label: 'นำโชค' },
                        ] as const
                      ).map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => onChangeAppearance(avatarColor, h.id)}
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
                  </div>
                </div>

                {/* Farmer Name & Room Input */}
                <div className="sm:col-span-7 space-y-2.5">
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
                <div className="text-xs font-bold text-[#4d2c14] mb-2">เลือกภูมิประเทศฟาร์ม (6 โซนธรรมชาติ)</div>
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
                    onStart();
                  }}
                  className="wood-btn flex-1 py-2.5 px-5 rounded-xl font-display font-bold text-sm cursor-pointer"
                >
                  เริ่มทำฟาร์มเลย!
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal 2: Cozy Farming Guide */}
      {panel === 'guide' && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65"
          role="dialog"
          aria-label="คู่มือทำฟาร์ม"
        >
          <div className="wood-panel w-full max-w-xl max-h-[86vh] rounded-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 bg-[#4d2c14] text-[#fdf3dc] border-b-2 border-[#8d5b34]">
              <h2 className="font-display text-lg font-bold">คู่มือการทำฟาร์ม หุบเขาแสงตะวัน</h2>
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
                <div className="font-display font-bold text-base text-[#4d2c14]">การควบคุมตัวละคร</div>
                <div>• เดิน: กด WASD / ลูกศร หรือแตะบนแผนที่ (มือถือลากนิ้วเพื่อบังคับทิศทางได้)</div>
                <div>• ใช้งานอุปกรณ์ / เก็บเกี่ยว / คุย / เข้าอาคาร: กด Space, E หรือแตะสิ่งของตรงหน้า</div>
                <div>• แถบลัดด้านล่าง: กดเลข 1-9 หรือแตะช่องไอเทม · กินอาหาร: กด F</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#fffaf0] border-2 border-[#b58b57] space-y-2">
                <div className="font-display font-bold text-base text-[#4d2c14]">พืช 4 ระยะการเติบโต</div>
                <div className="grid grid-cols-4 gap-2 text-center">
                  {[
                    { stage: 0, label: '1. เมล็ด' },
                    { stage: 1, label: '2. ต้นอ่อน' },
                    { stage: 2, label: '3. เติบโต' },
                    { stage: 3, label: '4. เก็บเกี่ยว' },
                  ].map((s) => (
                    <div key={s.stage} className="p-2 rounded-lg bg-[#eedec0] border border-[#b58b57] flex flex-col items-center gap-1">
                      <img
                        src={`${SPRITE_BASE}/crop_tomato_stage${s.stage}.png`}
                        alt={s.label}
                        className="w-10 h-10 object-contain pixelated"
                      />
                      <span className="text-[11px] font-bold">{s.label}</span>
                    </div>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPanel('none');
                  onStart();
                }}
                className="wood-btn w-full py-2.5 rounded-xl font-display font-bold text-sm cursor-pointer"
              >
                เข้าใจแล้ว เริ่มทำฟาร์ม!
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};
