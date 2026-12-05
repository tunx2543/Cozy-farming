import React, { useEffect, useRef } from 'react';
import { Compass, MapPin, Sprout, X } from 'lucide-react';
import { VILLAGERS } from '../game/catalog';
import { getConnectedWorldMaps, isCaveMapId, type PortalDirection, WORLD_MAP_ROUTES, WORLD_MAPS } from '../game/worldMaps';
import type { OnlinePlayer, OreType, RoomState, WorldMapId } from '../game/types';

interface WorldMapModalProps {
  room: RoomState | null;
  playerX: number;
  playerY: number;
  onlinePlayers: OnlinePlayer[];
  localPlayerId: string;
  currentRoomId: string;
  onClose: () => void;
  onSwitchBiome: (mapId: WorldMapId) => void;
  onOpenPlantingGuide: () => void;
}

const LANDMARKS = [
  { name: 'บ้านไร่', tx: 3.5, ty: 3.5, color: '#ef4444' },
  { name: 'โรงนาสัตว์', tx: 3.5, ty: 13.5, color: '#f97316' },
  { name: 'แปลงผัก', tx: 8.5, ty: 8.5, color: '#22c55e' },
  { name: 'สระน้ำ', tx: 12.5, ty: 14.0, color: '#38bdf8' },
  { name: 'สะพาน', tx: 15.5, ty: 8.5, color: '#d97706' },
  { name: 'ร้านค้า', tx: 22.0, ty: 3.5, color: '#f59e0b' },
  { name: 'น้ำพุ', tx: 21.5, ty: 9.5, color: '#0ea5e9' },
  { name: 'ตลาดกิลด์', tx: 19.0, ty: 14.5, color: '#a855f7' },
];

const CAVE_LANDMARKS = [
  { name: 'โถงแร่เหนือ', tx: 8.0, ty: 5.5, color: '#c084fc' },
  { name: 'บ่อน้ำใต้ดิน', tx: 14.0, ty: 9.0, color: '#38bdf8' },
  { name: 'สายแร่อัญมณี', tx: 20.5, ty: 12.5, color: '#34d399' },
];

const PORTAL_COORDS: Record<PortalDirection, { tx: number; ty: number }> = {
  north: { tx: 13, ty: 1 },
  east: { tx: 26, ty: 9 },
  south: { tx: 13, ty: 16 },
  west: { tx: 1, ty: 9 },
};

const ORE_DOT_COLORS: Record<OreType, string> = {
  stone: '#a8a29e',
  copper_ore: '#fb923c',
  iron_ore: '#cbd5e1',
  gold_ore: '#facc15',
  amethyst_gem: '#c084fc',
  emerald_gem: '#34d399',
  diamond_gem: '#67e8f9',
};

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  room,
  playerX,
  playerY,
  onlinePlayers,
  localPlayerId,
  onClose,
  onSwitchBiome,
  onOpenPlantingGuide,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const currentBiome = room?.mapId || 'meadow';
  const isCave = isCaveMapId(currentBiome);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !room) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scale = 16;
    canvas.width = room.width * scale;
    canvas.height = room.height * scale;
    ctx.imageSmoothingEnabled = false;
    const caveRoom = isCaveMapId(room.mapId);

    for (const t of room.tiles) {
      let color = caveRoom
        ? room.mapId === 'deep_cavern'
          ? '#292238'
          : '#3b3347'
        : room.season === 'winter'
          ? '#dbeafe'
          : room.season === 'autumn'
            ? '#c28d45'
            : '#6ab04c';
      if (t.kind === 'water') color = caveRoom ? '#0284c7' : '#2ea3e0';
      else if (t.kind === 'bridge') color = '#b8763e';
      else if (t.kind === 'path') color = caveRoom ? '#5e556e' : '#e6c68f';
      else if (t.kind === 'plaza') color = '#cfc0a7';
      else if (t.kind === 'cave_wall') color = room.mapId === 'deep_cavern' ? '#14101f' : '#211b2c';
      else if (t.kind === 'farmable') {
        color = t.crop ? '#22c55e' : t.watered ? '#5c3c28' : t.tilled ? '#8d5b34' : '#be925f';
      } else if (t.kind === 'tree') {
        color = room.season === 'winter' ? '#476e65' : room.season === 'autumn' ? '#d97706' : '#2e692c';
      } else if (t.kind === 'building') {
        color = t.buildingId === 'fountain' ? '#7dd3fc' : '#d9534f';
      }
      ctx.fillStyle = color;
      ctx.fillRect(t.x * scale, t.y * scale, scale, scale);

      if (t.ore) {
        ctx.fillStyle = ORE_DOT_COLORS[t.ore] || '#c084fc';
        ctx.beginPath();
        ctx.arc(t.x * scale + scale / 2, t.y * scale + scale / 2, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#181224';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else if (t.rock && caveRoom) {
        ctx.fillStyle = '#9ca3af';
        ctx.fillRect(t.x * scale + 5, t.y * scale + 5, scale - 10, scale - 10);
      }
    }

    // Connected Biome Portals (only directions active in WORLD_MAP_ROUTES)
    const routes = (room.mapId ? WORLD_MAP_ROUTES[room.mapId] : undefined) || WORLD_MAP_ROUTES.meadow;
    (Object.keys(routes) as PortalDirection[]).forEach((dir) => {
      if (!routes[dir]) return;
      const p = PORTAL_COORDS[dir];
      ctx.fillStyle = '#a855f7';
      ctx.beginPath();
      ctx.arc(p.tx * scale + scale / 2, p.ty * scale + scale / 2, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    if (!caveRoom) {
      // Villager markers
      for (const v of Object.values(VILLAGERS)) {
        const vx = v.homeX * scale + scale / 2;
        const vy = v.homeY * scale + scale / 2;
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(vx, vy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#4d2c14';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Livestock dots
      for (const a of room.animals) {
        ctx.fillStyle = '#fffaf0';
        ctx.beginPath();
        ctx.arc(a.x * scale + scale / 2, a.y * scale + scale / 2, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Co-op peers
    for (const peer of onlinePlayers) {
      if (peer.id === localPlayerId) continue;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(peer.x * scale, peer.y * scale, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0c4a6e';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Landmark pills
    ctx.font = 'bold 10px "Noto Sans Thai", sans-serif';
    ctx.textAlign = 'center';
    for (const lm of caveRoom ? CAVE_LANDMARKS : LANDMARKS) {
      const lx = lm.tx * scale;
      const ly = lm.ty * scale;
      const w = ctx.measureText(lm.name).width + 10;
      ctx.fillStyle = 'rgba(42, 24, 12, 0.84)';
      ctx.beginPath();
      ctx.roundRect(lx - w / 2, ly - 8, w, 15, 4);
      ctx.fill();
      ctx.strokeStyle = caveRoom ? '#c084fc' : '#f5d08a';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#fff9e6';
      ctx.fillText(lm.name, lx, ly + 3);
    }

    // Local Player Pin
    const px = Math.max(8, Math.min(canvas.width - 8, playerX * scale));
    const py = Math.max(8, Math.min(canvas.height - 8, playerY * scale));
    ctx.fillStyle = '#2c1708';
    ctx.beginPath();
    ctx.arc(px, py, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(px, py, 5, 0, Math.PI * 2);
    ctx.fill();
  }, [room, playerX, playerY, onlinePlayers, localPlayerId]);

  const activeBiomeDef = WORLD_MAPS.find((m) => m.id === currentBiome) || WORLD_MAPS[0];
  const connectedBiomeIds = getConnectedWorldMaps(currentBiome);
  const travelBiomes = WORLD_MAPS.filter((biome) => biome.id === currentBiome || connectedBiomeIds.includes(biome.id));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/65" role="dialog" aria-label="แผนที่โลกฟาร์ม">
      <div className="wood-panel w-full max-w-3xl max-h-[90vh] rounded-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 bg-[#e6c999] border-b-2 border-[#6b3e1b] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-[#92400e]" />
            <div>
              <h2 className="font-display font-bold text-base sm:text-lg text-[#3b200d] leading-tight">
                แผนที่หุบเขาแสงตะวัน 3D · {activeBiomeDef.nameTh}
              </h2>
              <p className="text-[11px] text-[#6e4c2f]">
                ตำแหน่งของคุณ: ({playerX}, {playerY}) · ออนไลน์ {onlinePlayers.length || 1} คน
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenPlantingGuide}
              className="wood-btn px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Sprout className="w-3.5 h-3.5" />
              <span>คู่มือปลูกผัก & ของแต่ง</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดแผนที่"
              className="w-8 h-8 rounded-lg bg-[#fff8e6] border-2 border-[#6b3e1b] flex items-center justify-center text-[#3b200d] hover:bg-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-3 sm:p-4 overflow-y-auto pixel-scroll space-y-4">
          {/* Interactive Farm Radar */}
          <div className="bg-[#3a2314] p-2 rounded-xl border-2 border-[#8d5b34] shadow-inner">
            <canvas
              ref={canvasRef}
              className="w-full h-auto block rounded-lg border border-[#5a3820] pixelated"
            />
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#fdf3dc] px-1">
              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#fef08a] border border-[#2c1708]" />
                  คุณ
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#38bdf8]" />
                  เพื่อน
                </span>
                {isCave ? (
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#c084fc] border border-[#181224]" />
                    สายแร่อัญมณี
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#fde047]" />
                    ชาวบ้าน
                  </span>
                )}
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#a855f7] border border-white" />
                  ประตูวาร์ป 3D
                </span>
                {!isCave && (
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#22c55e]" />
                    แปลงพืช
                  </span>
                )}
              </div>
              <span className="text-[#f5d08a] font-semibold">{activeBiomeDef.taglineTh}</span>
            </div>
          </div>

          {/* World Biome Travel Switcher */}
          <div>
            <div className="flex items-center gap-1.5 text-xs font-display font-bold text-[#4d2c14] mb-2">
              <MapPin className="w-4 h-4 text-[#b45309]" />
              <span>เส้นทางที่เชื่อมถึงจากพื้นที่นี้ · เลือกพื้นที่ปัจจุบันหรือพื้นที่ติดกัน</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {travelBiomes.map((biome) => {
                const isActive = biome.id === currentBiome;
                return (
                  <button
                    key={biome.id}
                    type="button"
                    onClick={() => onSwitchBiome(biome.id)}
                    className={`p-2 rounded-xl border-2 text-left flex items-center gap-2.5 transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#fff7d6] border-[#d97706] ring-2 ring-[#fde047]'
                        : 'bg-[#fffaf0] border-[#a87543] hover:bg-[#fff3d6]'
                    }`}
                  >
                    <img
                      src={biome.sprite}
                      alt={biome.nameTh}
                      className="w-10 h-10 object-contain pixelated shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-display font-bold text-xs text-[#2f1f14] truncate">
                        {biome.nameTh}
                      </div>
                      <div className="text-[10px] text-[#6e4c2f] truncate">
                        {isActive ? 'กำลังอยู่โซนนี้' : 'เส้นทางเชื่อมต่อ'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
