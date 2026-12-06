import React, { useEffect, useRef } from 'react';
import { VILLAGERS } from '../game/catalog';
import { isCaveMapId } from '../game/worldMaps';
import type { OnlinePlayer, RoomState } from '../game/types';

interface FarmMiniMapProps {
  room: RoomState | null;
  playerX: number;
  playerY: number;
  onlinePlayers: OnlinePlayer[];
  localPlayerId: string;
}

export const FarmMiniMap: React.FC<FarmMiniMapProps> = ({
  room,
  playerX,
  playerY,
  onlinePlayers,
  localPlayerId,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !room) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scale = 3;
    canvas.width = room.width * scale;
    canvas.height = room.height * scale;
    ctx.imageSmoothingEnabled = false;
    const caveRoom = isCaveMapId(room.mapId);
    const mid = room.mapId || 'meadow';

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
            ? '#d8eaf2'
            : mid === 'goldenfield' || room.season === 'autumn'
              ? '#c28d45'
              : '#6ab04c';
      if (t.kind === 'water') color = caveRoom ? '#0284c7' : mid === 'frostpeak' ? '#7dd3fc' : '#38bdf8';
      else if (t.kind === 'bridge') color = '#b8763e';
      else if (t.kind === 'path') color = caveRoom ? (mid === 'azure_grotto' ? '#38bdf8' : mid === 'ice_cavern' ? '#7dd3fc' : '#5e556e') : '#e6c68f';
      else if (t.kind === 'plaza') color = '#cfc0a7';
      else if (t.kind === 'cave_wall') color = mid === 'deep_cavern' ? '#14101f' : mid === 'ice_cavern' ? '#0f172a' : '#211b2c';
      else if (t.kind === 'farmable') {
        color = t.crop ? '#22c55e' : t.watered ? '#5c3c28' : t.tilled ? '#8d5b34' : '#b88b58';
      } else if (t.kind === 'tree') {
        color = mid === 'frostpeak' || room.season === 'winter' ? '#5e887e' : mid === 'goldenfield' || room.season === 'autumn' ? '#d97706' : '#356e31';
      } else if (t.kind === 'building') {
        color = t.buildingId === 'fountain' ? '#7dd3fc' : '#d9534f';
      }
      ctx.fillStyle = color;
      ctx.fillRect(t.x * scale, t.y * scale, scale, scale);
      if (t.ore) {
        ctx.fillStyle =
          t.ore === 'diamond_gem'
            ? '#67e8f9'
            : t.ore === 'emerald_gem'
              ? '#34d399'
              : t.ore === 'gold_ore'
                ? '#facc15'
                : t.ore === 'silver_ore'
                  ? '#e2e8f0'
                  : t.ore === 'amethyst_gem'
                    ? '#c084fc'
                    : t.ore === 'iron_ore'
                      ? '#cbd5e1'
                      : '#fb923c';
        ctx.fillRect(t.x * scale, t.y * scale, scale, scale);
      } else if (t.forage) {
        ctx.fillStyle = t.forage.kind === 'treasure_chest' ? '#facc15' : '#f472b6';
        ctx.fillRect(t.x * scale, t.y * scale, scale, scale);
      }
    }

    // Villager dots (surface town/farm maps only)
    if (!caveRoom && (mid === 'meadow' || mid === 'willowbrook' || mid === 'suncoast')) {
      for (const v of Object.values(VILLAGERS)) {
        ctx.fillStyle = '#fde047';
        ctx.fillRect(Math.floor(v.homeX) * scale, Math.floor(v.homeY) * scale, scale, scale);
      }
    }

    // Remote peers
    for (const peer of onlinePlayers) {
      if (peer.id === localPlayerId) continue;
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(Math.floor(peer.x) * scale, Math.floor(peer.y) * scale, scale, scale);
    }

    // Local player marker
    const px = Math.floor(playerX) * scale + 1;
    const py = Math.floor(playerY) * scale + 1;
    ctx.fillStyle = '#2c1708';
    ctx.fillRect(px - 2, py - 2, 5, 5);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(px - 1, py - 1, 3, 3);
  }, [room, playerX, playerY, onlinePlayers, localPlayerId]);

  if (!room) return null;

  return (
    <div className="wood-panel rounded-lg p-1 shadow-md overflow-hidden">
      <canvas
        ref={canvasRef}
        className="w-[84px] h-[54px] block pixelated rounded-sm border border-[#5a3820]"
        aria-label="แผนที่ย่อฟาร์ม"
      />
    </div>
  );
};
