import React, { useEffect } from 'react';
import { GENERATED_ART } from '../game/assets';
import { WORLD_MAPS } from '../game/worldMaps';
import type { WorldMapId } from '../game/types';

interface TitleScreenProps {
  playerName: string;
  roomId: string;
  mapId: WorldMapId;
  onChangeName: (name: string) => void;
  onChangeMap: (mapId: WorldMapId) => void;
  onChangeRoom: (room: string) => void;
  onStart: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  playerName,
  roomId,
  mapId,
  onChangeName,
  onChangeMap,
  onChangeRoom,
  onStart,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.tagName === 'INPUT') {
        if (e.key === 'Enter') onStart();
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStart]);

  return (
    <main className="relative w-full h-full overflow-x-hidden overflow-y-auto bg-[#2b1d12] flex flex-col justify-between gap-5 p-4 md:p-12">
      {/* Illustrated Key-Art Backdrop */}
      <img
        src={GENERATED_ART.titleBg}
        alt="หุบเขาแสงตะวัน"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover pixelated"
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(105deg, rgba(28, 17, 9, 0.72) 0%, rgba(28, 17, 9, 0.42) 45%, rgba(28, 17, 9, 0.15) 100%)',
        }}
      />

      {/* Left-Top Calm Sky Negative Space: Bespoke Title Crest + Start Card */}
      <section className="relative z-10 max-w-md mt-2 md:mt-4">
        {/* Custom Inline SVG Woodcrest Title Lockup */}
        <div className="mb-6">
          <svg
            viewBox="0 0 420 112"
            className="w-full max-w-[400px] drop-shadow-[0_4px_0_rgba(32,18,8,0.85)]"
            role="img"
            aria-label="Sunvale Harvest หุบเขาแสงตะวัน"
          >
            <rect x="6" y="8" width="408" height="96" rx="10" fill="#59351c" stroke="#2c1708" strokeWidth="4" />
            <rect x="12" y="14" width="396" height="84" rx="6" fill="#f7ebd2" stroke="#c89e64" strokeWidth="2.5" />
            <circle cx="48" cy="56" r="22" fill="#f59e0b" stroke="#7c2d12" strokeWidth="3" />
            <path d="M48 39 L53 52 L65 52 L55 59 L59 71 L48 63 L37 71 L41 59 L31 52 L43 52 Z" fill="#fef3c7" />
            <text
              x="84"
              y="52"
              fill="#4a2810"
              fontFamily="Kanit, Noto Sans Thai, sans-serif"
              fontSize="28"
              fontWeight="700"
            >
              หุบเขาแสงตะวัน
            </text>
            <text
              x="85"
              y="78"
              fill="#92501e"
              fontFamily="Kanit, sans-serif"
              fontSize="16"
              fontWeight="600"
              letterSpacing="1.5"
            >
              SUNVALE HARVEST ONLINE
            </text>
          </svg>
        </div>

        {/* Clean Co-op Setup & Primary Start Action */}
        <div className="wood-panel rounded-xl p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="player-name-input" className="block text-xs font-semibold text-[#5a3820] mb-1">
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
              <label htmlFor="room-id-input" className="block text-xs font-semibold text-[#5a3820] mb-1">
                รหัสห้องฟาร์มออนไลน์ (Co-op)
              </label>
              <input
                id="room-id-input"
                type="text"
                maxLength={24}
                value={roomId}
                onChange={(e) => onChangeRoom(e.target.value)}
                placeholder="sunvale-1"
                className="w-full px-3 py-2 rounded-lg bg-[#fffdf7] border-2 border-[#8d5b34] text-sm font-mono-num font-medium text-[#2f1f14] focus:outline-none focus:border-[#d97706]"
              />
            </div>
          </div>

          <div className="mt-4 space-y-2">
            <div className="flex items-end justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-[#4a2b17]">เลือกแผนที่ผจญภัย</h2>
                <p className="text-[11px] text-[#896847]">แต่ละพื้นที่มีสีพื้น ต้นไม้ และภูมิประเทศเฉพาะตัว</p>
              </div>
              <span className="text-[10px] font-bold text-[#8b5b31]">6 REGIONS</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {WORLD_MAPS.map((map) => (
                <button
                  key={map.id}
                  type="button"
                  onClick={() => onChangeMap(map.id)}
                  aria-pressed={mapId === map.id}
                  className={`map-choice text-left rounded-lg overflow-hidden border-2 transition-all ${mapId === map.id ? 'map-choice-active' : 'border-[#c9ad83]'}`}
                >
                  <span className="block h-9 px-2 flex items-center justify-between" style={{ background: map.preview }}>
                    <span className="text-xl drop-shadow-sm">{map.icon}</span>
                    {mapId === map.id && <span className="text-[10px] font-black bg-[#fff7df] text-[#6d451e] rounded-full px-2 py-0.5">เลือกอยู่</span>}
                  </span>
                  <span className="block px-2 py-1.5 bg-[#fff9ed]">
                    <span className="block text-xs font-bold text-[#4a2b17]">{map.nameTh}</span>
                    <span className="block text-[10px] text-[#947451]">{map.taglineTh}</span>
                  </span>
                </button>
              ))}
            </div>
            <p className="text-[11px] text-[#775538]">{WORLD_MAPS.find((map) => map.id === mapId)?.descriptionTh}</p>
            <p className="text-[10px] text-[#8c7358]">เล่นกับเพื่อน: เลือกแผนที่และใช้รหัสห้องเดียวกันทุกคน</p>
          </div>

          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="wood-btn w-full py-3 px-6 rounded-lg font-display text-lg font-bold tracking-wide cursor-pointer whitespace-nowrap"
          >
            เริ่มทำฟาร์มเลย
          </button>
        </div>
      </section>

      {/* Bottom Safe-Margin Flat Control Hint */}
      <footer className="relative z-10 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs md:text-sm font-medium text-[#fdf3dc] drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)]">
        <span>WASD / ลูกศร / แตะหน้าจอ เดิน</span>
        <span aria-hidden="true">·</span>
        <span>Space / แตะใกล้ตัว ใช้งานอุปกรณ์และคุย</span>
        <span aria-hidden="true">·</span>
        <span>1-9 เลือกช่องกระเป๋า</span>
        <span aria-hidden="true">·</span>
        <span>Esc หยุดเกม</span>
      </footer>
    </main>
  );
};
