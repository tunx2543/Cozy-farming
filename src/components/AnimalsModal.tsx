import React from 'react';
import { Heart, X } from 'lucide-react';
import { ANIMAL_PRICES, ITEMS } from '../game/catalog';
import type { AnimalEntity } from '../game/types';

interface AnimalsModalProps {
  animals: AnimalEntity[];
  onClose: () => void;
  onAnimalAction: (animalId: string, action: 'pet' | 'feed' | 'collect') => void;
}

export const AnimalsModal: React.FC<AnimalsModalProps> = ({
  animals,
  onClose,
  onAnimalAction,
}) => {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-label="สัตว์เลี้ยงและปศุสัตว์ในฟาร์ม"
    >
      <div className="wood-panel w-full max-w-2xl max-h-[82vh] rounded-xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 bg-[#4d2c14] text-[#fdf3dc] border-b-2 border-[#8d5b34]">
          <h2 className="font-display text-lg font-bold">
            คอกสัตว์และสัตว์เลี้ยงคู่ใจ ({animals.length})
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างสัตว์เลี้ยง"
            className="p-1.5 rounded-lg bg-[#6e3d19] hover:bg-[#8d5b34] text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto pixel-scroll space-y-3">
          <p className="text-xs text-[#6e4c2f]">
            ลูบหัวและให้อาหารสัตว์ทุกวันเพื่อเพิ่มความผูกพันและรับไข่ไก่ นมสด ขนแกะในเช้าวันถัดไป
          </p>

          <div className="space-y-2.5">
            {animals.map((a) => {
              const info = ANIMAL_PRICES[a.kind];
              const prodName = info.productId ? ITEMS[info.productId]?.nameTh : null;
              return (
                <div
                  key={a.id}
                  className="p-3.5 rounded-lg bg-[#fffaf0] border-2 border-[#8d5b34] flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-sm text-[#2f1f14]">{a.nameTh}</span>
                      <span className="text-xs text-[#754f2f]">
                        · {a.isPet ? 'สัตว์เลี้ยงคู่ใจ' : 'ปศุสัตว์'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-mono-num text-[#be123c] mt-1">
                      <Heart className="w-3.5 h-3.5 fill-[#e11d48] text-[#e11d48]" />
                      <span>ความรัก {a.affection.toFixed(1)} / 10</span>
                      {prodName && (
                        <span className={a.productReady ? 'text-[#15803d] font-bold' : 'text-[#754f2f]'}>
                          · {a.productReady ? `มี${prodName}พร้อมเก็บ!` : `ยังไม่ผลิต${prodName}`}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      disabled={a.pettedToday}
                      onClick={() => onAnimalAction(a.id, 'pet')}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#ffe4ec] border border-[#e11d48] text-[#881337] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                    >
                      {a.pettedToday ? 'ลูบแล้ว ♥' : 'ลูบหัว'}
                    </button>
                    <button
                      type="button"
                      disabled={a.fedToday}
                      onClick={() => onAnimalAction(a.id, 'feed')}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#eedec0] border border-[#8d5b34] text-[#2f1f14] disabled:opacity-50 cursor-pointer whitespace-nowrap"
                    >
                      {a.fedToday ? 'อิ่มแล้ว' : 'ให้อาหาร'}
                    </button>
                    {!a.isPet && (
                      <button
                        type="button"
                        disabled={!a.productReady}
                        onClick={() => onAnimalAction(a.id, 'collect')}
                        className="wood-btn px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        เก็บ{prodName}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
