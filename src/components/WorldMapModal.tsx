import React, { useEffect, useRef, useState } from 'react';
import { Compass, Lock, Map as MapIcon, MapPin, Navigation, Sprout, X } from 'lucide-react';
import { VILLAGERS } from '../game/catalog';
import {
  getConnectedWorldMaps,
  getPortalsForMap,
  isCaveMapId,
  REGION_PORTALS,
  WORLD_MAPS,
} from '../game/worldMaps';
import { isNpcPresentInMap } from '../game3d/npcSchedule';
import type { OnlinePlayer, OreType, RoomState, WorldMapId } from '../game/types';

interface WorldMapModalProps {
  room: RoomState | null;
  playerX: number;
  playerY: number;
  onlinePlayers: OnlinePlayer[];
  localPlayerId: string;
  currentRoomId: string;
  discoveredMaps?: WorldMapId[];
  onClose: () => void;
  onSwitchBiome: (mapId: WorldMapId) => void;
  onOpenPlantingGuide: () => void;
}

const ORE_DOT_COLORS: Record<OreType, string> = {
  stone: '#a8a29e',
  copper_ore: '#fb923c',
  iron_ore: '#cbd5e1',
  silver_ore: '#e2e8f0',
  gold_ore: '#facc15',
  amethyst_gem: '#c084fc',
  emerald_gem: '#34d399',
  diamond_gem: '#67e8f9',
};

const REGION_LANDMARKS: Partial<
  Record<WorldMapId, Array<{ name: string; tx: number; ty: number }>>
> = {
  meadow: [
    { name: 'บ้านไร่', tx: 3.5, ty: 3.2 },
    { name: 'โรงนาสัตว์', tx: 3.5, ty: 13.0 },
    { name: 'แปลงผัก', tx: 8.5, ty: 8.5 },
    { name: 'สวนผลไม้', tx: 24.0, ty: 14.2 },
    { name: 'โรงเก็บของ', tx: 22.0, ty: 3.2 },
  ],
  willowbrook: [
    { name: 'ร้านค้า', tx: 4.5, ty: 3.2 },
    { name: 'โรงตีเหล็ก', tx: 10.0, ty: 3.2 },
    { name: 'ร้านอาหาร', tx: 16.5, ty: 3.2 },
    { name: 'คลินิก', tx: 23.5, ty: 3.2 },
    { name: 'น้ำพุจัตุรัส', tx: 13.5, ty: 8.5 },
    { name: 'โรงแรม', tx: 4.5, ty: 13.2 },
    { name: 'ตลาดกิลด์', tx: 13.5, ty: 13.2 },
  ],
  whisperwood: [
    { name: 'ห้องสมบัติลับ', tx: 4.0, ty: 3.2 },
    { name: 'น้ำตกป่ากระซิบ', tx: 14.5, ty: 5.5 },
    { name: 'ลานสมุนไพร', tx: 19.5, ty: 11.5 },
  ],
  mountain_pass: [
    { name: 'ปากเหมืองแร่', tx: 14.0, ty: 3.2 },
    { name: 'น้ำตกหน้าผา', tx: 21.5, ty: 6.5 },
    { name: 'แคมป์นักขุด', tx: 10.5, ty: 11.0 },
  ],
  crystal_cave: [
    { name: 'ทางออกเชิงเขา', tx: 13.0, ty: 15.2 },
    { name: 'บันไดลงชั้น 2', tx: 24.0, ty: 3.5 },
  ],
  azure_grotto: [
    { name: 'ทะเลสาบใต้ดิน', tx: 14.0, ty: 9.0 },
    { name: 'บันไดขึ้นชั้น 1', tx: 3.0, ty: 14.8 },
    { name: 'บันไดลงชั้น 3', tx: 24.0, ty: 13.8 },
  ],
  deep_cavern: [
    { name: 'โถงสมบัติอัญมณี', tx: 22.5, ty: 4.0 },
    { name: 'ลิฟต์เหมือง', tx: 13.0, ty: 15.2 },
  ],
  suncoast: [
    { name: 'ประภาคาร', tx: 21.5, ty: 3.5 },
    { name: 'ท่าเรือ & เรือ', tx: 22.0, ty: 9.5 },
    { name: 'หาดเปลือกหอย', tx: 14.0, ty: 11.5 },
  ],
  starlight_island: [
    { name: 'ท่าเรือเกาะ', tx: 3.5, ty: 9.0 },
    { name: 'หีบสมบัติเกาะ', tx: 19.0, ty: 13.0 },
  ],
  frostpeak: [
    { name: 'ทะเลสาบน้ำแข็ง', tx: 10.5, ty: 7.5 },
    { name: 'ถ้ำน้ำแข็งลับ', tx: 19.0, ty: 3.2 },
  ],
  ice_cavern: [
    { name: 'คริสตัลน้ำแข็ง', tx: 14.0, ty: 8.5 },
    { name: 'สมบัติโบราณ', tx: 4.5, ty: 3.5 },
  ],
};

export const WorldMapModal: React.FC<WorldMapModalProps> = ({
  room,
  playerX,
  playerY,
  onlinePlayers,
  localPlayerId,
  discoveredMaps,
  onClose,
  onSwitchBiome,
  onOpenPlantingGuide,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const currentBiome: WorldMapId = room?.mapId || 'meadow';
  const isCave = isCaveMapId(currentBiome);
  const [tab, setTab] = useState<'atlas' | 'radar'>('atlas');
  const [selectedAtlasId, setSelectedAtlasId] = useState<WorldMapId>(currentBiome);

  const discoveredSet = new Set<WorldMapId>([
    'meadow',
    currentBiome,
    ...(discoveredMaps || []),
  ]);

  const connectedBiomeIds = getConnectedWorldMaps(currentBiome);

  useEffect(() => {
    if (tab !== 'radar') return;
    const canvas = canvasRef.current;
    if (!canvas || !room) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scale = 16;
    canvas.width = room.width * scale;
    canvas.height = room.height * scale;
    ctx.imageSmoothingEnabled = false;
    const mid = room.mapId || 'meadow';
    const caveRoom = isCaveMapId(mid);

    for (const t of room.tiles) {
      let color = caveRoom
        ? mid === 'deep_cavern'
          ? '#292238'
          : mid === 'azure_grotto'
            ? '#1e3a5f'
            : mid === 'ice_cavern'
              ? '#1e293b'
              : '#3b3347'
        : mid === 'suncoast' || mid === 'starlight_island'
          ? '#ebd09b'
          : mid === 'frostpeak' || room.season === 'winter'
            ? '#dbeafe'
            : mid === 'goldenfield' || room.season === 'autumn'
              ? '#c28d45'
              : '#6ab04c';

      if (t.kind === 'water') {
        color = caveRoom ? '#0284c7' : mid === 'frostpeak' ? '#7dd3fc' : '#2ea3e0';
      } else if (t.kind === 'bridge') color = '#b8763e';
      else if (t.kind === 'path') {
        color = caveRoom
          ? mid === 'azure_grotto'
            ? '#38bdf8'
            : mid === 'ice_cavern'
              ? '#7dd3fc'
              : '#5e556e'
          : '#e6c68f';
      } else if (t.kind === 'plaza') color = '#cfc0a7';
      else if (t.kind === 'cave_wall') {
        color = mid === 'deep_cavern' ? '#14101f' : mid === 'ice_cavern' ? '#0f172a' : '#211b2c';
      } else if (t.kind === 'farmable') {
        color = t.crop ? '#22c55e' : t.watered ? '#5c3c28' : t.tilled ? '#8d5b34' : '#be925f';
      } else if (t.kind === 'tree') {
        color =
          mid === 'frostpeak' || room.season === 'winter'
            ? '#476e65'
            : mid === 'goldenfield' || room.season === 'autumn'
              ? '#d97706'
              : '#2e692c';
      } else if (t.kind === 'building') {
        color = t.buildingId === 'fountain' ? '#7dd3fc' : '#d9534f';
      }
      ctx.fillStyle = color;
      ctx.fillRect(t.x * scale, t.y * scale, scale, scale);

      if (t.expandablePlot && !room.expandedFarmUnlocked) {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1;
        ctx.strokeRect(t.x * scale + 1, t.y * scale + 1, scale - 2, scale - 2);
      }

      if (t.ore) {
        ctx.fillStyle = ORE_DOT_COLORS[t.ore] || '#c084fc';
        ctx.beginPath();
        ctx.arc(t.x * scale + scale / 2, t.y * scale + scale / 2, 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#181224';
        ctx.lineWidth = 1;
        ctx.stroke();
      } else if (t.forage) {
        if (t.forage.kind === 'treasure_chest') {
          ctx.fillStyle = '#facc15';
          ctx.fillRect(t.x * scale + 3, t.y * scale + 3, scale - 6, scale - 6);
          ctx.strokeStyle = '#78350f';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(t.x * scale + 3, t.y * scale + 3, scale - 6, scale - 6);
        } else {
          ctx.fillStyle = '#f472b6';
          ctx.beginPath();
          ctx.arc(t.x * scale + scale / 2, t.y * scale + scale / 2, 3.6, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (t.rock && caveRoom) {
        ctx.fillStyle = '#9ca3af';
        ctx.fillRect(t.x * scale + 5, t.y * scale + 5, scale - 10, scale - 10);
      }
    }

    // Active region portals (gates, mine entrances, ladders, ferry docks)
    const portals = getPortalsForMap(mid);
    for (const p of portals) {
      ctx.fillStyle = p.kind === 'boat_dock' ? '#06b6d4' : p.kind === 'mine_entrance' || p.kind === 'ice_cave' ? '#f97316' : '#a855f7';
      ctx.beginPath();
      ctx.arc(p.tx * scale + scale / 2, p.ty * scale + scale / 2, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    if (!caveRoom) {
      for (const v of Object.values(VILLAGERS)) {
        if (!isNpcPresentInMap(v.id, mid)) continue;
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
      for (const a of room.animals) {
        ctx.fillStyle = '#fffaf0';
        ctx.beginPath();
        ctx.arc(a.x * scale + scale / 2, a.y * scale + scale / 2, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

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

    const landmarks = REGION_LANDMARKS[mid] || [];
    ctx.font = 'bold 10px "Noto Sans Thai", sans-serif';
    ctx.textAlign = 'center';
    for (const lm of landmarks) {
      const lx = lm.tx * scale;
      const ly = lm.ty * scale;
      const w = ctx.measureText(lm.name).width + 10;
      ctx.fillStyle = 'rgba(42, 24, 12, 0.86)';
      ctx.beginPath();
      ctx.roundRect(lx - w / 2, ly - 8, w, 15, 4);
      ctx.fill();
      ctx.strokeStyle = caveRoom ? '#c084fc' : '#f5d08a';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = '#fff9e6';
      ctx.fillText(lm.name, lx, ly + 3);
    }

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
  }, [tab, room, playerX, playerY, onlinePlayers, localPlayerId]);

  const activeBiomeDef = WORLD_MAPS.find((m) => m.id === currentBiome) || WORLD_MAPS[0];
  const selectedAtlasDef = WORLD_MAPS.find((m) => m.id === selectedAtlasId) || activeBiomeDef;
  const selectedConnected = connectedBiomeIds.includes(selectedAtlasDef.id);
  const selectedDiscovered = discoveredSet.has(selectedAtlasDef.id);
  const canTravelSelected =
    selectedAtlasDef.id !== currentBiome && (selectedConnected || selectedDiscovered);

  // Deduplicated undirected connection lines for SVG atlas
  const routeEdges: Array<{ a: WorldMapId; b: WorldMapId; isCaveLink: boolean; isBoat: boolean }> = [];
  const seenEdge = new Set<string>();
  for (const fromId of Object.keys(REGION_PORTALS) as WorldMapId[]) {
    for (const portal of REGION_PORTALS[fromId]) {
      const pair = [fromId, portal.targetMapId].sort().join('--');
      if (seenEdge.has(pair)) continue;
      seenEdge.add(pair);
      routeEdges.push({
        a: fromId,
        b: portal.targetMapId,
        isCaveLink:
          portal.kind === 'mine_entrance' ||
          portal.kind === 'ladder_down' ||
          portal.kind === 'ladder_up' ||
          portal.kind === 'ice_cave' ||
          portal.kind === 'mine_lift',
        isBoat: portal.kind === 'boat_dock',
      });
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-black/68"
      role="dialog"
      aria-label="แผนที่โลกและเส้นทางเชื่อมต่อ"
    >
      <div className="wood-panel w-full max-w-4xl max-h-[92dvh] rounded-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-2.5 bg-[#e6c999] border-b-2 border-[#6b3e1b] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Compass className="w-5 h-5 text-[#92400e] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display font-bold text-sm sm:text-lg text-[#3b200d] truncate">
                แผนที่โลกกรีนเวล & วิลโลว์บรู๊ค · {activeBiomeDef.nameTh}
              </h2>
              <p className="text-[11px] text-[#6e4c2f] truncate">
                ค้นพบแล้ว {discoveredSet.size}/{WORLD_MAPS.length} พื้นที่ · พิกัด ({playerX}, {playerY})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab('atlas')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer border ${
                tab === 'atlas'
                  ? 'bg-[#6b3e1b] text-[#fff8e6] border-[#3b200d]'
                  : 'bg-[#fff8e6] text-[#4d2c14] border-[#8d5b34]'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              <span>แผนที่โลกเชื่อมต่อ</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('radar')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer border ${
                tab === 'radar'
                  ? 'bg-[#6b3e1b] text-[#fff8e6] border-[#3b200d]'
                  : 'bg-[#fff8e6] text-[#4d2c14] border-[#8d5b34]'
              }`}
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>เรดาร์แผนที่นี้</span>
            </button>
            <button
              type="button"
              onClick={onOpenPlantingGuide}
              className="hidden sm:flex wood-btn px-2.5 py-1.5 rounded-lg text-xs font-bold items-center gap-1 cursor-pointer"
            >
              <Sprout className="w-3.5 h-3.5" />
              <span>คู่มือ</span>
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
        <div className="p-3 sm:p-4 overflow-y-auto pixel-scroll space-y-3">
          {tab === 'atlas' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              {/* Geographical Connected SVG Map */}
              <div className="lg:col-span-8 relative rounded-xl border-2 border-[#7c4d24] bg-gradient-to-br from-[#dff4d8] via-[#cce9c5] to-[#bae6fd] overflow-hidden min-h-[290px] sm:min-h-[360px] shadow-inner">
                {/* Subtle geography backdrops */}
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="absolute inset-0 w-full h-full"
                >
                  {/* Snowy northern highlands zone */}
                  <ellipse cx="52" cy="14" rx="28" ry="12" fill="#e0f2fe" opacity="0.72" />
                  {/* Underground cavern shadow zone */}
                  <ellipse cx="81" cy="29" rx="16" ry="17" fill="#312e81" opacity="0.16" />
                  {/* Ocean coast right/bottom */}
                  <path d="M 65 55 Q 82 52 100 60 L 100 100 L 42 100 Q 52 80 65 55 Z" fill="#7dd3fc" opacity="0.58" />

                  {/* Connection edges */}
                  {routeEdges.map((edge) => {
                    const mA = WORLD_MAPS.find((m) => m.id === edge.a);
                    const mB = WORLD_MAPS.find((m) => m.id === edge.b);
                    if (!mA || !mB) return null;
                    const activeTouch = edge.a === currentBiome || edge.b === currentBiome;
                    return (
                      <line
                        key={`${edge.a}-${edge.b}`}
                        x1={mA.mapX}
                        y1={mA.mapY}
                        x2={mB.mapX}
                        y2={mB.mapY}
                        stroke={
                          edge.isCaveLink
                            ? '#7c3aed'
                            : edge.isBoat
                              ? '#0284c7'
                              : activeTouch
                                ? '#b45309'
                                : '#8d5b34'
                        }
                        strokeWidth={activeTouch ? '1.35' : '0.85'}
                        strokeDasharray={edge.isCaveLink || edge.isBoat ? '2.2 1.4' : undefined}
                        opacity={activeTouch ? 0.95 : 0.6}
                      />
                    );
                  })}
                </svg>

                {/* Map Region Nodes */}
                {WORLD_MAPS.map((region) => {
                  const isCurrent = region.id === currentBiome;
                  const isSelected = region.id === selectedAtlasId;
                  const isDiscovered = discoveredSet.has(region.id);
                  const isNeighbor = connectedBiomeIds.includes(region.id);
                  return (
                    <button
                      key={region.id}
                      type="button"
                      onClick={() => setSelectedAtlasId(region.id)}
                      style={{
                        left: `${region.mapX}%`,
                        top: `${region.mapY}%`,
                      }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded-lg border-2 text-[9px] sm:text-[10px] font-display font-bold shadow-md transition-transform cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                        isCurrent
                          ? 'bg-[#fef08a] border-[#b45309] text-[#451a03] scale-110 z-20 ring-2 ring-[#ef4444]'
                          : isSelected
                            ? 'bg-white border-[#2563eb] text-[#1e3a8a] scale-105 z-10'
                            : isNeighbor
                              ? 'bg-[#fffbeb] border-[#15803d] text-[#14532d] z-10'
                              : isDiscovered
                                ? 'bg-[#fffaf0]/95 border-[#8d5b34] text-[#3b200d]'
                                : 'bg-[#e7e5e4]/85 border-[#78716c] text-[#57534e]'
                      }`}
                    >
                      {!isDiscovered && !isNeighbor && <Lock className="w-2.5 h-2.5 shrink-0" />}
                      {region.caveFloor ? (
                        <span className="px-1 rounded bg-[#6d28d9] text-white text-[8px]">
                          F{region.caveFloor}
                        </span>
                      ) : null}
                      <span>{region.nameEn.replace(' Farm', '').replace(' Village', '')}</span>
                    </button>
                  );
                })}
              </div>

              {/* Selected Region Details & Connected Portal Travel */}
              <div className="lg:col-span-4 rounded-xl bg-[#fffaf0] border-2 border-[#a87543] p-3 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-start gap-2.5">
                    <img
                      src={selectedAtlasDef.sprite}
                      alt={selectedAtlasDef.nameTh}
                      className="w-11 h-11 object-contain pixelated shrink-0 rounded-lg bg-[#f3e4c3] p-1 border border-[#c49a6c]"
                    />
                    <div className="min-w-0">
                      <div className="font-display font-bold text-sm text-[#2f1f14]">
                        {selectedAtlasDef.nameTh}
                      </div>
                      <div className="text-[11px] text-[#6e4c2f]">
                        {selectedAtlasDef.taglineTh}
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-[#4d2c14] leading-relaxed">
                    {selectedAtlasDef.descriptionTh}
                  </p>

                  <div className="flex flex-wrap gap-1">
                    {selectedAtlasDef.highlightsTh.map((hl) => (
                      <span
                        key={hl}
                        className="px-2 py-0.5 rounded-md bg-[#f5e7c9] border border-[#cfa874] text-[10px] font-semibold text-[#4d2c14]"
                      >
                        {hl}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-[#d8be98]">
                  {selectedAtlasDef.id === currentBiome ? (
                    <div className="text-xs font-bold text-[#15803d] flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>คุณกำลังอยู่ในพื้นที่นี้</span>
                    </div>
                  ) : canTravelSelected ? (
                    <button
                      type="button"
                      onClick={() => onSwitchBiome(selectedAtlasDef.id)}
                      className="wood-btn w-full py-2 rounded-xl text-xs font-bold cursor-pointer"
                    >
                      {selectedConnected
                        ? `เดินทางต่อไปยัง ${selectedAtlasDef.nameEn}`
                        : `เดินทางด่วนไปยัง ${selectedAtlasDef.nameEn}`}
                    </button>
                  ) : (
                    <div className="text-[11px] text-[#78716c] flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>ยังไม่ได้สำรวจ · เดินตามเส้นทางเชื่อมต่อเพื่อเปิดพื้นที่นี้</span>
                    </div>
                  )}

                  <div className="text-[10px] font-bold text-[#6e4c2f] pt-1">
                    ทางออก/ประตูจากพื้นที่ปัจจุบัน:
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {getPortalsForMap(currentBiome).map((pt) => (
                      <button
                        key={pt.id}
                        type="button"
                        onClick={() => onSwitchBiome(pt.targetMapId)}
                        className="px-2 py-1 rounded-lg bg-[#fff3d6] border border-[#a87543] text-[10px] font-bold text-[#4d2c14] hover:bg-[#fde68a] cursor-pointer"
                      >
                        → {pt.labelTh}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-[#3a2314] p-2.5 rounded-xl border-2 border-[#8d5b34] shadow-inner space-y-2">
              <canvas
                ref={canvasRef}
                className="w-full h-auto block rounded-lg border border-[#5a3820] pixelated"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#fdf3dc] px-1">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#fef08a] border border-[#2c1708]" />
                    คุณ
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#a855f7] border border-white" />
                    ประตูทางเชื่อม
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#f472b6]" />
                    ของป่า/ทรัพยากร
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#facc15] border border-[#78350f]" />
                    หีบสมบัติลับ
                  </span>
                  {isCave && (
                    <span className="inline-flex items-center gap-1">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#c084fc]" />
                      สายแร่
                    </span>
                  )}
                </div>
                <span className="text-[#f5d08a] font-semibold">{activeBiomeDef.taglineTh}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
