import React, { useRef, useState } from 'react';
import { ArrowUp, Footprints, MessageCircle, RotateCcw, RotateCw, Sparkles } from 'lucide-react';

interface MobileControlsProps {
  isRunning: boolean;
  isShortLandscape?: boolean;
  actionLabel?: string;
  onJoystickMove: (x: number, y: number) => void;
  onAction: () => void;
  onJump: () => void;
  onToggleRun: () => void;
  onRotateCamera: (deltaYaw: number) => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  isRunning,
  isShortLandscape = false,
  actionLabel = 'ใช้งาน',
  onJoystickMove,
  onAction,
  onJump,
  onToggleRun,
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
    <div
      className={`fixed inset-x-0 z-30 pointer-events-none flex items-end justify-between select-none pl-[max(0.5rem,var(--sal))] pr-[max(0.5rem,var(--sar))] ${
        isShortLandscape
          ? 'bottom-1.5 pb-[max(0.2rem,var(--sab))]'
          : 'bottom-[74px] sm:bottom-[82px] px-3 sm:px-6'
      }`}
    >
      {/* Left Virtual Thumbstick */}
      <div className="pointer-events-auto flex flex-col items-center gap-1">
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
          className={`relative rounded-full bg-[#2c1708]/72 border-[3px] border-[#d8be90] shadow-xl touch-none flex items-center justify-center ${
            isShortLandscape ? 'w-[94px] h-[94px]' : 'w-26 h-26 sm:w-30 sm:h-30'
          }`}
        >
          <div
            className={`rounded-full border border-dashed border-[#f5d08a]/35 pointer-events-none ${
              isShortLandscape ? 'w-14 h-14' : 'w-18 h-18'
            }`}
          />
          <div
            className={`absolute rounded-full bg-gradient-to-b from-[#fce09b] to-[#d97706] border-2 border-[#4d2c14] shadow-lg pointer-events-none ${
              isShortLandscape ? 'w-10 h-10' : 'w-11 h-11 sm:w-12 sm:h-12'
            }`}
            style={{
              transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
            }}
          />
        </div>
        {!isShortLandscape && (
          <span className="text-[10px] font-bold text-[#fff8e1] bg-[#2c1708]/80 px-2 py-0.5 rounded-full border border-[#8d5b34]">
            ลากเพื่อเดิน
          </span>
        )}
      </div>

      {/* Right Action Cluster + Camera Turn (compact so it never overlaps dock or hotbar) */}
      <div className={`pointer-events-auto flex flex-col items-end ${isShortLandscape ? 'gap-1.5' : 'gap-2'}`}>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onRotateCamera(-0.45)}
            aria-label="หมุนกล้องซ้าย"
            className={`rounded-full bg-[#3b2210]/88 border-2 border-[#d8be90] text-[#fff8e1] flex items-center justify-center active:scale-95 shadow-md touch-manipulation cursor-pointer ${
              isShortLandscape ? 'w-8 h-8' : 'w-9 h-9'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onRotateCamera(0.45)}
            aria-label="หมุนกล้องขวา"
            className={`rounded-full bg-[#3b2210]/88 border-2 border-[#d8be90] text-[#fff8e1] flex items-center justify-center active:scale-95 shadow-md touch-manipulation cursor-pointer ${
              isShortLandscape ? 'w-8 h-8' : 'w-9 h-9'
            }`}
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex items-end gap-1.5">
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={onToggleRun}
              aria-label="สลับวิ่ง/เดิน"
              className={`rounded-full border-[2.5px] flex flex-col items-center justify-center shadow-lg active:scale-95 touch-manipulation cursor-pointer ${
                isShortLandscape ? 'w-10 h-10' : 'w-11 h-11'
              } ${
                isRunning
                  ? 'bg-[#16a34a] border-[#14532d] text-white'
                  : 'bg-[#f4dbb0] border-[#6b3e1b] text-[#3b200d]'
              }`}
            >
              <Footprints className="w-3.5 h-3.5" />
              <span className="text-[8px] font-bold leading-none mt-0.5">
                {isRunning ? 'วิ่ง' : 'เดิน'}
              </span>
            </button>

            <button
              type="button"
              onClick={onJump}
              aria-label="กระโดด"
              className={`rounded-full bg-[#38bdf8] border-[2.5px] border-[#0c4a6e] text-[#082f49] flex flex-col items-center justify-center shadow-lg active:scale-95 touch-manipulation cursor-pointer ${
                isShortLandscape ? 'w-10 h-10' : 'w-11 h-11'
              }`}
            >
              <ArrowUp className="w-3.5 h-3.5" />
              <span className="text-[8px] font-bold leading-none mt-0.5">โดด</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onAction}
            aria-label={actionLabel}
            className={`rounded-full bg-gradient-to-b from-[#fde047] to-[#d97706] border-[3px] border-[#4d2c14] text-[#2c1708] flex flex-col items-center justify-center shadow-xl active:scale-95 touch-manipulation cursor-pointer ${
              isShortLandscape ? 'w-[60px] h-[60px]' : 'w-16 h-16'
            }`}
          >
            {actionLabel.includes('คุย') ? (
              <MessageCircle className={isShortLandscape ? 'w-4 h-4' : 'w-5 h-5'} />
            ) : (
              <Sparkles className={isShortLandscape ? 'w-4 h-4' : 'w-5 h-5'} />
            )}
            <span className="text-[9px] font-display font-bold leading-tight mt-0.5 text-center px-1 truncate max-w-[54px]">
              {actionLabel}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
