import React, { useRef, useState } from 'react';
import { Backpack, Footprints, MessageCircle, RotateCcw, RotateCw, Sparkles, ArrowUp } from 'lucide-react';

interface MobileControlsProps {
  isRunning: boolean;
  actionLabel?: string;
  onJoystickMove: (x: number, y: number) => void;
  onAction: () => void;
  onJump: () => void;
  onToggleRun: () => void;
  onOpenBag: () => void;
  onRotateCamera: (deltaYaw: number) => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  isRunning,
  actionLabel = 'ใช้งาน',
  onJoystickMove,
  onAction,
  onJump,
  onToggleRun,
  onOpenBag,
  onRotateCamera,
}) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxRadius = rect.width * 0.38;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }

    setKnobOffset({ x: dx, y: dy });
    const nx = Math.abs(dx / maxRadius) < 0.14 ? 0 : dx / maxRadius;
    const ny = Math.abs(dy / maxRadius) < 0.14 ? 0 : dy / maxRadius;
    onJoystickMove(nx, ny);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnobOffset({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  return (
    <div className="fixed inset-x-0 bottom-20 sm:bottom-24 z-30 pointer-events-none flex items-end justify-between px-3 sm:px-6 select-none">
      {/* Left Virtual Thumbstick */}
      <div className="pointer-events-auto flex flex-col items-center gap-1.5">
        <div
          ref={baseRef}
          onPointerDown={(e) => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            pointerIdRef.current = e.pointerId;
            updateStick(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (pointerIdRef.current !== e.pointerId) return;
            updateStick(e.clientX, e.clientY);
          }}
          onPointerUp={(e) => {
            if (pointerIdRef.current === e.pointerId) resetStick();
          }}
          onPointerCancel={(e) => {
            if (pointerIdRef.current === e.pointerId) resetStick();
          }}
          aria-label="จอยสติ๊กเดิน"
          className="relative w-28 h-28 sm:w-32 sm:h-32 rounded-full bg-[#2c1708]/75 border-[3px] border-[#d8be90] shadow-xl touch-none flex items-center justify-center"
        >
          <div className="w-20 h-20 rounded-full border border-dashed border-[#f5d08a]/35 pointer-events-none" />
          <div
            className="absolute w-12 h-12 rounded-full bg-gradient-to-b from-[#fce09b] to-[#d97706] border-2 border-[#4d2c14] shadow-lg pointer-events-none"
            style={{
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
          />
        </div>
        <span className="text-[10px] font-bold text-[#fff8e1] bg-[#2c1708]/80 px-2 py-0.5 rounded-full border border-[#8d5b34]">
          ลากเพื่อเดิน
        </span>
      </div>

      {/* Right Action Cluster + Camera Turn */}
      <div className="pointer-events-auto flex flex-col items-end gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onRotateCamera(-0.45)}
            aria-label="หมุนกล้องซ้าย"
            className="w-10 h-10 rounded-full bg-[#3b2210]/90 border-2 border-[#d8be90] text-[#fff8e1] flex items-center justify-center active:scale-95 shadow-md touch-manipulation cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onRotateCamera(0.45)}
            aria-label="หมุนกล้องขวา"
            className="w-10 h-10 rounded-full bg-[#3b2210]/90 border-2 border-[#d8be90] text-[#fff8e1] flex items-center justify-center active:scale-95 shadow-md touch-manipulation cursor-pointer"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2 items-end">
          <button
            type="button"
            onClick={onOpenBag}
            aria-label="เปิดกระเป๋า"
            className="w-12 h-12 rounded-full bg-[#f4dbb0] border-[3px] border-[#6b3e1b] text-[#3b200d] flex flex-col items-center justify-center shadow-lg active:scale-95 touch-manipulation cursor-pointer"
          >
            <Backpack className="w-4 h-4" />
            <span className="text-[9px] font-bold leading-none mt-0.5">กระเป๋า</span>
          </button>

          <button
            type="button"
            onClick={onToggleRun}
            aria-label="สลับวิ่ง/เดิน"
            className={`w-12 h-12 rounded-full border-[3px] flex flex-col items-center justify-center shadow-lg active:scale-95 touch-manipulation cursor-pointer ${
              isRunning
                ? 'bg-[#16a34a] border-[#14532d] text-white'
                : 'bg-[#f4dbb0] border-[#6b3e1b] text-[#3b200d]'
            }`}
          >
            <Footprints className="w-4 h-4" />
            <span className="text-[9px] font-bold leading-none mt-0.5">
              {isRunning ? 'วิ่ง' : 'เดิน'}
            </span>
          </button>

          <button
            type="button"
            onClick={onJump}
            aria-label="กระโดด"
            className="w-12 h-12 rounded-full bg-[#38bdf8] border-[3px] border-[#0c4a6e] text-[#082f49] flex flex-col items-center justify-center shadow-lg active:scale-95 touch-manipulation cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
            <span className="text-[9px] font-bold leading-none mt-0.5">โดด</span>
          </button>

          <button
            type="button"
            onClick={onAction}
            aria-label={actionLabel}
            className="w-16 h-16 rounded-full bg-gradient-to-b from-[#fde047] to-[#d97706] border-[3px] border-[#4d2c14] text-[#2c1708] flex flex-col items-center justify-center shadow-xl active:scale-95 touch-manipulation cursor-pointer"
          >
            {actionLabel.includes('คุย') ? (
              <MessageCircle className="w-5 h-5" />
            ) : (
              <Sparkles className="w-5 h-5" />
            )}
            <span className="text-[10px] font-display font-bold leading-tight mt-0.5 text-center px-1 truncate max-w-[58px]">
              {actionLabel}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
