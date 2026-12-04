import React, { useState } from 'react';
import { Settings, Volume2, VolumeX, X } from 'lucide-react';
import type { HatStyle, PlayerProgress, WorldMapId } from '../game/types';
import { WORLD_MAPS } from '../game/worldMaps';

interface SettingsModalProps {
  player: PlayerProgress;
  roomId: string;
  muted: boolean;
  isRunning: boolean;
  cameraZoom: number;
  onClose: () => void;
  onToggleMute: () => void;
  onToggleRun: () => void;
  onChangeZoom: (zoom: number) => void;
  onChangeName: (name: string) => void;
  onChangeRoom: (nextRoom: string) => void;
  onChangeAppearance: (color: string, hatStyle: HatStyle) => void;
  onBackToTitle: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  player,
  roomId,
  muted,
  isRunning,
  cameraZoom,
  onClose,
  onToggleMute,
  onToggleRun,
  onChangeZoom,
  onChangeName,
  onChangeRoom,
  onChangeAppearance,
  onBackToTitle,
}) => {
  const [nameInput, setNameInput] = useState(player.playerName);
  const [roomInput, setRoomInput] = useState(roomId);

  const handleApplyRoom = (mapId: WorldMapId) => {
    const code = roomInput.includes('::') ? roomInput.split('::')[1] || 'sunvale-1' : roomInput || 'sunvale-1';
    const next = mapId === 'meadow' ? code : `${mapId}::${code}`;
    setRoomInput(next);
    onChangeRoom(next);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-label="ตั้งค่าเกม"
    >
      <div className="wood-panel w-full max-w-2xl max-h-[88vh] rounded-xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 bg-[#4d2c14] text-[#fdf3dc] border-b-2 border-[#8d5b34]">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-[#fde047]" />
            <h2 className="font-display text-lg font-bold">ตั้งค่าฟาร์ม การแสดงผล และเสียง</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างตั้งค่า"
            className="p-1.5 rounded-lg bg-[#6e3d19] hover:bg-[#8d5b34] text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto pixel-scroll space-y-4">
          {/* Audio & Movement */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-[#fffaf0] border-2 border-[#8d5b34] flex items-center justify-between gap-3">
              <div>
                <div className="font-display font-bold text-sm text-[#2f1f14]">เสียงประกอบเกม</div>
                <div className="text-xs text-[#6e4c2f]">เปิด/ปิดเสียงเอฟเฟกต์ทั้งหมด</div>
              </div>
              <button
                type="button"
                onClick={onToggleMute}
                className="wood-btn px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span>{muted ? 'ปิดเสียงอยู่' : 'เปิดเสียง'}</span>
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-[#fffaf0] border-2 border-[#8d5b34] flex items-center justify-between gap-3">
              <div>
                <div className="font-display font-bold text-sm text-[#2f1f14]">โหมดวิ่งอัตโนมัติ</div>
                <div className="text-xs text-[#6e4c2f]">หรือกด Shift ค้างเพื่อวิ่ง</div>
              </div>
              <button
                type="button"
                onClick={onToggleRun}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border-2 cursor-pointer ${
                  isRunning
                    ? 'bg-[#15803d] text-white border-[#14532d]'
                    : 'bg-[#eedec0] text-[#2f1f14] border-[#8d5b34]'
                }`}
              >
                {isRunning ? 'กำลังวิ่ง' : 'เดินปกติ'}
              </button>
            </div>
          </div>

          {/* Camera Zoom */}
          <div className="p-3.5 rounded-xl bg-[#fffaf0] border-2 border-[#8d5b34] flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-display font-bold text-sm text-[#2f1f14]">ระยะกล้องแผนที่ฟาร์ม</div>
              <div className="text-xs text-[#6e4c2f]">ปรับซูมเข้า-ออกให้เหมาะกับหน้าจอมือถือหรือคอมพิวเตอร์</div>
            </div>
            <div className="flex gap-1.5">
              {[0.85, 1, 1.2].map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => onChangeZoom(z)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono-num font-bold border-2 cursor-pointer ${
                    cameraZoom === z
                      ? 'bg-[#e89b3c] text-[#2c1708] border-[#5a3820]'
                      : 'bg-[#eedec0] text-[#4d2c14] border-[#b58b57]'
                  }`}
                >
                  {z.toFixed(2)}x
                </button>
              ))}
            </div>
          </div>

          {/* Farmer Name & Room Switcher */}
          <div className="p-4 rounded-xl bg-[#eedec0] border-2 border-[#b58b57] space-y-3">
            <h3 className="font-display font-bold text-sm text-[#2f1f14]">ข้อมูลผู้เล่นและห้องออนไลน์</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={20}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="flex-1 px-3 py-1.5 rounded-lg bg-[#fffdf7] border border-[#8d5b34] text-xs font-semibold"
                />
                <button
                  type="button"
                  onClick={() => onChangeName(nameInput.trim() || 'ต้นกล้า')}
                  className="wood-btn px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                >
                  บันทึกชื่อ
                </button>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={28}
                  value={roomInput}
                  onChange={(e) => setRoomInput(e.target.value)}
                  className="flex-1 px-3 py-1.5 rounded-lg bg-[#fffdf7] border border-[#8d5b34] text-xs font-mono-num"
                />
                <button
                  type="button"
                  onClick={() => onChangeRoom(roomInput.trim() || 'sunvale-1')}
                  className="wood-btn px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                >
                  ย้ายห้อง
                </button>
              </div>
            </div>

            <div>
              <div className="text-[11px] font-bold text-[#5a3820] mb-1.5">สลับภูมิประเทศแผนที่</div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {WORLD_MAPS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleApplyRoom(m.id)}
                    className="flex items-center gap-2 p-1.5 rounded-lg bg-[#fffaf0] border border-[#8d5b34] hover:bg-[#fff7d6] text-left cursor-pointer"
                  >
                    <img
                      src={m.sprite}
                      alt={m.nameTh}
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 object-contain pixelated shrink-0"
                    />
                    <span className="text-xs font-bold text-[#2f1f14] truncate">{m.nameTh}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#c89e64]">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-[#4d2c14]">สีชุดด่วน:</span>
                {['#e05646', '#3b82f6', '#10b981', '#d97706', '#8b5cf6'].map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`เปลี่ยนสีชุด ${c}`}
                    onClick={() => onChangeAppearance(c, player.hatStyle || 'straw')}
                    className="w-5 h-5 rounded border border-[#2c1708] cursor-pointer"
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={onBackToTitle}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#fffaf0] border-2 border-[#8d5b34] text-[#2f1f14] hover:bg-[#f6ebd5] cursor-pointer"
              >
                กลับหน้าหลัก
              </button>
            </div>
          </div>

          {/* Controls Summary */}
          <div className="p-3.5 rounded-xl bg-[#fffdf7] border border-[#bfa074] text-xs text-[#4d2c14] space-y-1">
            <div className="font-display font-bold text-sm">วิธีควบคุมเกม</div>
            <div>• เดิน: W A S D / ลูกศร / แตะหน้าจอเพื่อเดินอัตโนมัติ (กด Shift ค้างเพื่อวิ่ง)</div>
            <div>• ใช้งานอุปกรณ์ / เก็บเกี่ยว / คุย / เข้าอาคาร: Space, E หรือแตะบนหน้าจอ</div>
            <div>• แถบลัดกระเป๋า: กดเลข 1-9 · กินอาหารฟื้นพลัง: กด F · หยุดเกม: Esc</div>
          </div>
        </div>
      </div>
    </div>
  );
};
