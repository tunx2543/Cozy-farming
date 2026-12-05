import React, { useEffect, useState } from 'react';
import { BookOpen, Check, Maximize2, Minimize2, Play, RotateCcw, Sparkles, UserCheck, Users, X } from 'lucide-react';
import { SPRITE_BASE } from '../game/assets';
import type { AccessoryStyle, CharacterId, HatStyle, OutfitStyle } from '../game/types';
import { useViewportLayout } from '../game/useViewportLayout';
import { CharacterPreview3D } from './CharacterPreview3D';
import { FarmerAvatar } from './FarmerAvatar';

interface TitleScreenProps {
  playerName: string;
  roomId: string;
  characterId: CharacterId;
  avatarColor: string;
  hatStyle: HatStyle;
  outfitStyle: OutfitStyle;
  accessory: AccessoryStyle;
  hasSavedGame: boolean;
  onChangeName: (name: string) => void;
  onChangeRoom: (room: string) => void;
  onChangeCharacter: (characterId: CharacterId) => void;
  onChangeAppearance: (
    color: string,
    hatStyle: HatStyle,
    outfitStyle: OutfitStyle,
    accessory: AccessoryStyle
  ) => void;
  onContinueGame: () => void;
  onNewGame: () => void;
  onToggleLandscapeFullscreen?: () => void;
}

const AVATAR_SWATCHES = ['#e05646', '#3b82f6', '#10b981', '#d97706', '#8b5cf6', '#ec4899'];

export const TitleScreen: React.FC<TitleScreenProps> = ({
  playerName,
  roomId,
  characterId,
  avatarColor,
  hatStyle,
  outfitStyle,
  accessory,
  hasSavedGame,
  onChangeName,
  onChangeRoom,
  onChangeCharacter,
  onChangeAppearance,
  onContinueGame,
  onNewGame,
  onToggleLandscapeFullscreen,
}) => {
  const [panel, setPanel] = useState<'none' | 'setup' | 'guide'>('none');
  const { isShortLandscape, isTouchDevice, isFullscreen } = useViewportLayout();

  const displayRoom = roomId.includes('::') ? roomId.split('::')[1] || 'sunvale-1' : roomId || 'sunvale-1';
  const characterLabel = characterId === 'farmer_female' ? 'ชาวไร่หญิง (Female Farmer)' : 'ชาวไร่ชาย (Male Farmer)';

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
    <main
      className={`fixed inset-0 z-20 pointer-events-none flex flex-col justify-between overflow-y-auto pixel-scroll ${
        isShortLandscape
          ? 'safe-area-hud gap-2'
          : 'p-4 sm:p-6 md:p-9 pt-[max(1rem,var(--sat))] pb-[max(1rem,var(--sab))] pl-[max(1rem,var(--sal))] pr-[max(1rem,var(--sar))]'
      }`}
    >
      {/* Subtle left-side scrim so the live 3D farm world behind remains clearly visible */}
      <div
        className="fixed inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(95deg, rgba(20, 12, 6, 0.58) 0%, rgba(20, 12, 6, 0.22) 45%, rgba(20, 12, 6, 0.0) 100%)',
        }}
      />

      {/* Top Row: Left Timber Title Crest + Right Live World/Room Plaque */}
      <div className="relative z-10 flex items-start justify-between gap-2 shrink-0">
        <div
          className={`pointer-events-auto wood-panel inline-flex items-center rounded-2xl border-[#3a200d] shadow-2xl ${
            isShortLandscape ? 'gap-2.5 px-3 py-1.5 border-[3px]' : 'gap-3.5 px-4 sm:px-5 py-3 border-4'
          }`}
        >
          <div
            className={`rounded-xl bg-[#fff7e2] border-2 border-[#8d5b34] flex items-center justify-center shrink-0 ${
              isShortLandscape ? 'w-9 h-9' : 'w-12 h-12 sm:w-14 sm:h-14'
            }`}
          >
            <img
              src={`${SPRITE_BASE}/building_farmhouse.png`}
              alt="Sunvale Harvest"
              referrerPolicy="no-referrer"
              className={`object-contain pixelated ${
                isShortLandscape ? 'w-7 h-7' : 'w-10 h-10 sm:w-12 sm:h-12'
              }`}
            />
          </div>
          <div>
            <h1
              className={`font-display font-bold text-[#3f220d] leading-none tracking-tight ${
                isShortLandscape ? 'text-lg sm:text-xl' : 'text-2xl sm:text-4xl'
              }`}
            >
              หุบเขาแสงตะวัน 3D
            </h1>
            <p
              className={`font-display font-bold tracking-wider text-[#92501e] ${
                isShortLandscape ? 'text-[9px] mt-0.5' : 'text-[11px] sm:text-xs mt-1'
              }`}
            >
              SUNVALE HARVEST · 3D FARMING LIFE SIMULATION
            </p>
          </div>
          <img
            src={`${SPRITE_BASE}/crop_moonflower_stage3.png`}
            alt=""
            referrerPolicy="no-referrer"
            className={`w-10 h-10 object-contain pixelated shrink-0 ${isShortLandscape ? 'hidden' : 'hidden sm:block'}`}
          />
        </div>

        <div className="pointer-events-auto flex flex-col items-end gap-1.5 shrink-0">
          {onToggleLandscapeFullscreen && (isTouchDevice || isShortLandscape) && (
            <button
              type="button"
              onClick={onToggleLandscapeFullscreen}
              className="wood-panel rounded-xl px-2.5 py-1.5 text-[11px] font-display font-bold text-[#3f220d] hover:bg-[#fff7d6] flex items-center gap-1.5 shadow-lg cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-3.5 h-3.5 text-[#c2410c]" /> : <Maximize2 className="w-3.5 h-3.5 text-[#15803d]" />}
              <span>{isFullscreen ? 'ออกเต็มจอ' : 'เล่นแนวนอนเต็มจอ'}</span>
            </button>
          )}
          <div className={`wood-panel rounded-xl px-3 py-1.5 text-right shadow-xl ${isShortLandscape ? 'hidden md:block' : 'hidden sm:block'}`}>
            <div className="text-xs font-bold text-[#3f220d] flex items-center justify-end gap-1.5">
              <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#22c55e] border border-[#5a3820]" />
              <span>โลกฟาร์ม 3D สด · หุบเขาแสงตะวัน</span>
            </div>
            <div className="text-[11px] font-mono-num font-semibold text-[#754f2f] mt-0.5">
              ห้องออนไลน์: {displayRoom}
            </div>
          </div>
        </div>
      </div>

      {/* Center-Left Wooden RPG Menu Stack (compact 2-column grid in mobile landscape) */}
      <section
        className={`relative z-10 pointer-events-auto w-full my-auto ${
          isShortLandscape
            ? 'max-w-[580px] grid grid-cols-[225px_1fr] gap-2.5 items-stretch'
            : 'max-w-[325px] sm:max-w-[345px] space-y-2.5'
        }`}
      >
        {/* Farmer Identity & Quick Gender Selector Card */}
        <div className={`wood-panel rounded-xl shadow-lg flex flex-col justify-between ${isShortLandscape ? 'p-2 space-y-1.5' : 'p-2.5 space-y-2'}`}>
          <div className="flex items-center gap-2.5">
            <div
              className={`rounded-lg border-2 border-[#5a3820] flex items-center justify-center shrink-0 overflow-hidden ${
                isShortLandscape ? 'w-11 h-11' : 'w-14 h-14'
              }`}
              style={{ backgroundColor: `${avatarColor}28` }}
            >
              <FarmerAvatar
                shirtColor={avatarColor}
                hatStyle={hatStyle === 'none' ? 'bandana' : hatStyle}
                size={isShortLandscape ? 42 : 52}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-display font-bold text-sm text-[#2f1f14] truncate">
                {playerName || 'ต้นกล้า'}
              </div>
              <div className="text-[11px] font-semibold text-[#92501e] truncate">{characterLabel}</div>
              <div className="text-[10px] font-mono-num text-[#6e4c2f] truncate">ห้อง: {displayRoom}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="เลือกตัวละครชาวไร่">
            <button
              type="button"
              onClick={() => onChangeCharacter('farmer_male')}
              className={`py-1.5 px-2 rounded-lg text-xs font-display font-bold border-2 flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                characterId === 'farmer_male'
                  ? 'bg-[#4d2c14] text-[#fde047] border-[#2c1708] shadow-sm'
                  : 'bg-[#fffaf0] text-[#5a3820] border-[#bfa074] hover:bg-[#fff7d6]'
              }`}
            >
              {characterId === 'farmer_male' && <Check className="w-3.5 h-3.5 shrink-0" />}
              <span>ชาวไร่ชาย</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeCharacter('farmer_female')}
              className={`py-1.5 px-2 rounded-lg text-xs font-display font-bold border-2 flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                characterId === 'farmer_female'
                  ? 'bg-[#9d174d] text-[#fdf2f8] border-[#500724] shadow-sm'
                  : 'bg-[#fffaf0] text-[#5a3820] border-[#bfa074] hover:bg-[#fdf2f8]'
              }`}
            >
              {characterId === 'farmer_female' && <Check className="w-3.5 h-3.5 shrink-0" />}
              <span>ชาวไร่หญิง</span>
            </button>
          </div>
        </div>

        <div className={isShortLandscape ? 'flex flex-col justify-between gap-1.5' : 'space-y-2.5'}>
          {hasSavedGame ? (
            <div className={isShortLandscape ? 'grid grid-cols-2 gap-1.5' : 'space-y-2.5'}>
              <button
                type="button"
                data-start="true"
                onClick={onContinueGame}
                className={`wood-btn w-full rounded-xl font-display font-bold tracking-wide flex items-center justify-center gap-2 cursor-pointer shadow-xl ${
                  isShortLandscape ? 'py-2 px-3 text-sm col-span-2' : 'py-3.5 px-5 text-lg sm:text-xl gap-2.5'
                }`}
              >
                <Play className={`${isShortLandscape ? 'w-4 h-4' : 'w-5 h-5'} fill-[#15803d] text-[#15803d]`} />
                <span>เล่นต่อ (Continue)</span>
              </button>

              <button
                type="button"
                onClick={onNewGame}
                className={`wood-panel w-full rounded-xl font-display font-bold text-[#3f220d] hover:bg-[#fff7d6] flex items-center cursor-pointer transition-colors ${
                  isShortLandscape ? 'py-1.5 px-2.5 text-xs gap-1.5 col-span-2 justify-center' : 'py-2.5 px-4 text-sm sm:text-base gap-3'
                }`}
              >
                <RotateCcw className={`${isShortLandscape ? 'w-3.5 h-3.5' : 'w-5 h-5'} text-[#c2410c] shrink-0`} />
                <span>เริ่มเกมใหม่ (New Game)</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onContinueGame}
              className={`wood-btn w-full rounded-xl font-display font-bold tracking-wide flex items-center justify-center cursor-pointer shadow-xl ${
                isShortLandscape ? 'py-2.5 px-4 text-base gap-2' : 'py-3.5 px-5 text-lg sm:text-xl gap-2.5'
              }`}
            >
              <Play className={`${isShortLandscape ? 'w-4 h-4' : 'w-5 h-5'} fill-[#15803d] text-[#15803d]`} />
              <span>เริ่มเกมใหม่ (New Game)</span>
            </button>
          )}

          <div className={isShortLandscape ? 'grid grid-cols-3 gap-1.5' : 'space-y-2.5'}>
            <button
              type="button"
              onClick={() => setPanel('setup')}
              className={`wood-panel w-full rounded-xl font-display font-bold text-[#3f220d] hover:bg-[#fff7d6] flex items-center cursor-pointer transition-colors ${
                isShortLandscape ? 'py-1.5 px-2 text-[11px] gap-1.5 justify-center text-center' : 'py-2.5 px-4 text-sm sm:text-base gap-3'
              }`}
            >
              <UserCheck className={`${isShortLandscape ? 'w-4 h-4' : 'w-5 h-5'} text-[#92501e] shrink-0`} />
              <span>{isShortLandscape ? 'ตัวละคร 3D' : 'เลือกตัวละคร 3D & แต่งตัว (หมุนดู 360°)'}</span>
            </button>

            <button
              type="button"
              onClick={() => setPanel('setup')}
              className={`wood-panel w-full rounded-xl font-display font-bold text-[#3f220d] hover:bg-[#fff7d6] flex items-center cursor-pointer transition-colors ${
                isShortLandscape ? 'py-1.5 px-2 text-[11px] gap-1.5 justify-center text-center' : 'py-2.5 px-4 text-sm sm:text-base gap-3'
              }`}
            >
              <Users className={`${isShortLandscape ? 'w-4 h-4' : 'w-5 h-5'} text-[#0369a1] shrink-0`} />
              <span>{isShortLandscape ? 'ชื่อ & ห้อง' : 'ตั้งชื่อ & ห้องออนไลน์ (Co-op)'}</span>
            </button>

            <button
              type="button"
              onClick={() => setPanel('guide')}
              className={`wood-panel w-full rounded-xl font-display font-bold text-[#3f220d] hover:bg-[#fff7d6] flex items-center cursor-pointer transition-colors ${
                isShortLandscape ? 'py-1.5 px-2 text-[11px] gap-1.5 justify-center text-center' : 'py-2.5 px-4 text-sm sm:text-base gap-3'
              }`}
            >
              <BookOpen className={`${isShortLandscape ? 'w-4 h-4' : 'w-5 h-5'} text-[#15803d] shrink-0`} />
              <span>{isShortLandscape ? 'คู่มือเล่น' : 'คู่มือเกม 3D & วิธีเล่น'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Bottom Hint Bar */}
      <footer className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-sm font-medium text-[#fff9e8] drop-shadow-[0_2px_3px_rgba(0,0,0,0.92)] shrink-0">
        <span>ยินดีต้อนรับสู่โลกฟาร์ม 3 มิติสุดอบอุ่น ♥</span>
        {!isShortLandscape && (
          <span className="hidden md:inline text-xs text-[#fde68a]">
            WASD เดิน · Shift วิ่ง · Space กระโดด · E ใช้เครื่องมือ/เข้าบ้าน/คุย · Q/R หมุนกล้อง · ล้อเมาส์ซูม
          </span>
        )}
      </footer>

      {/* Modal 1: 3D Character Selection Studio, Customization & Co-op Room */}
      {panel === 'setup' && (
        <div
          className="fixed inset-0 z-40 pointer-events-auto flex items-center justify-center p-4 bg-black/65"
          role="dialog"
          aria-label="เลือกตัวละครชาวไร่ 3D และตั้งค่าห้องออนไลน์"
        >
          <div className="wood-panel w-full max-w-3xl max-h-[90vh] rounded-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 bg-[#4d2c14] text-[#fdf3dc] border-b-2 border-[#8d5b34]">
              <h2 className="font-display text-lg font-bold">เลือกตัวละครชาวไร่ 3D & ตั้งค่าผู้เล่น</h2>
              <button
                type="button"
                onClick={() => setPanel('none')}
                aria-label="ปิดหน้าต่างเลือกตัวละคร"
                className="p-1.5 rounded-lg bg-[#6e3d19] hover:bg-[#8d5b34] text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto pixel-scroll space-y-4">
              {/* Dual Interactive 3D Character Selection Cards */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <div className="text-xs font-bold text-[#4d2c14]">
                    เลือกตัวละครของคุณ (ลากซ้าย-ขวาบนตัวละครเพื่อหมุนดู 360°)
                  </div>
                  <div className="text-[11px] font-semibold text-[#15803d]">
                    เลือกเพศตัวละครได้ที่หน้าสร้างตัวละครหน้าเกมนี้เท่านั้น
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Male Farmer 3D Card */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => onChangeCharacter('farmer_male')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onChangeCharacter('farmer_male');
                      }
                    }}
                    className={`rounded-xl border-2 p-3 transition-colors cursor-pointer ${
                      characterId === 'farmer_male'
                        ? 'bg-[#fff7d6] border-[#d97706] ring-2 ring-[#f59e0b]/60 shadow-md'
                        : 'bg-[#fffaf0] border-[#b58b57] hover:bg-[#fffdf7]'
                    }`}
                  >
                    <CharacterPreview3D
                      characterId="farmer_male"
                      avatarColor={avatarColor}
                      hatStyle={hatStyle}
                      outfitStyle={outfitStyle}
                      accessory={accessory}
                      animState="idle"
                      className={`w-full rounded-lg bg-gradient-to-b from-[#dbeafe] via-[#ecfccb] to-[#d9f99d] border border-[#b58b57] ${
                        isShortLandscape ? 'h-32' : 'h-52'
                      }`}
                    />
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-display font-bold text-sm text-[#2f1f14]">
                          ชาวไร่ชาย · Male Farmer
                        </div>
                        <div className="text-[11px] text-[#6e4c2f]">
                          ปรับสีชุด หมวก และพร็อพได้อิสระ
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                          characterId === 'farmer_male'
                            ? 'bg-[#4d2c14] text-[#fde047] border-[#2c1708]'
                            : 'bg-[#eedec0] text-[#5a3820] border-[#bfa074]'
                        }`}
                      >
                        {characterId === 'farmer_male' ? 'เลือกอยู่ ✓' : 'เลือก'}
                      </span>
                    </div>
                  </div>

                  {/* Female Farmer 3D Card */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => onChangeCharacter('farmer_female')}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onChangeCharacter('farmer_female');
                      }
                    }}
                    className={`rounded-xl border-2 p-3 transition-colors cursor-pointer ${
                      characterId === 'farmer_female'
                        ? 'bg-[#fdf2f8] border-[#db2777] ring-2 ring-[#f472b6]/60 shadow-md'
                        : 'bg-[#fffaf0] border-[#b58b57] hover:bg-[#fffdf7]'
                    }`}
                  >
                    <CharacterPreview3D
                      characterId="farmer_female"
                      avatarColor={avatarColor}
                      hatStyle={hatStyle}
                      outfitStyle={outfitStyle}
                      accessory={accessory}
                      animState="idle"
                      className={`w-full rounded-lg bg-gradient-to-b from-[#fce7f3] via-[#fef9c3] to-[#dcfce7] border border-[#b58b57] ${
                        isShortLandscape ? 'h-32' : 'h-52'
                      }`}
                    />
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <div>
                        <div className="font-display font-bold text-sm text-[#2f1f14]">
                          ชาวไร่หญิง · Female Farmer
                        </div>
                        <div className="text-[11px] text-[#6e4c2f]">
                          โมเดล 3D ต้นฉบับ พร้อมทรงผมและชุดเอกลักษณ์
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
                          characterId === 'farmer_female'
                            ? 'bg-[#9d174d] text-[#fdf2f8] border-[#500724]'
                            : 'bg-[#eedec0] text-[#5a3820] border-[#bfa074]'
                        }`}
                      >
                        {characterId === 'farmer_female' ? 'เลือกอยู่ ✓' : 'เลือก'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-start">
                {/* Customization (for Male Farmer) or Original Model Badge (for Female Farmer) */}
                <div className="sm:col-span-6 p-3 rounded-xl bg-[#eedec0] border-2 border-[#b58b57] space-y-2.5">
                  {characterId === 'farmer_female' ? (
                    <div className="space-y-2 text-xs text-[#4d2c14]">
                      <div className="flex items-center gap-1.5 font-display font-bold text-sm text-[#9d174d]">
                        <Sparkles className="w-4 h-4 shrink-0" />
                        <span>โมเดลชาวไร่หญิง 3D ต้นฉบับ</span>
                      </div>
                      <p className="text-[11px] text-[#5a3820] leading-relaxed">
                        ใช้โมเดล 3 มิติ ทรงผม สีหน้า ชุด และเท็กซ์เจอร์ต้นฉบับโดยตรงอย่างครบถ้วน
                        พร้อมระบบเดิน วิ่ง ขุดดิน รดน้ำ หว่านเมล็ด เก็บเกี่ยว และโต้ตอบชาวบ้านครบทุกท่าทาง
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-1.5 min-w-0">
                        <div className="text-xs font-bold text-[#4d2c14]">สีเสื้อชาวไร่ชาย</div>
                        <div className="flex flex-wrap gap-1.5">
                          {AVATAR_SWATCHES.map((c) => (
                            <button
                              key={c}
                              type="button"
                              aria-label={`เลือกสีชุด ${c}`}
                              onClick={() => onChangeAppearance(c, hatStyle, outfitStyle, accessory)}
                              className={`w-6 h-6 rounded border cursor-pointer ${
                                avatarColor === c ? 'border-[#2c1708] scale-110 ring-2 ring-[#fde047]' : 'border-[#754f2f]'
                              }`}
                              style={{ backgroundColor: c }}
                            />
                          ))}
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
                    </>
                  )}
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
                      onChange={(e) => onChangeRoom(e.target.value)}
                      placeholder="sunvale-1"
                      className="w-full px-3 py-2 rounded-lg bg-[#fffdf7] border-2 border-[#8d5b34] text-sm font-mono-num font-medium text-[#2f1f14] focus:outline-none focus:border-[#d97706]"
                    />
                  </div>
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
