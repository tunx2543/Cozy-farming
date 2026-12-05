import React from 'react';
import { Flame, Utensils, X } from 'lucide-react';
import { COOKING_RECIPES, ITEMS } from '../game/catalog';
import type { PlayerProgress } from '../game/types';
import { ItemIcon } from './ItemIcon';

interface CookingModalProps {
  player: PlayerProgress;
  onClose: () => void;
  onCookRecipe: (recipeId: string) => void;
}

export const CookingModal: React.FC<CookingModalProps> = ({
  player,
  onClose,
  onCookRecipe,
}) => {
  const getOwnedQty = (itemId: string) =>
    player.inventory.find((s) => s.itemId === itemId)?.quantity || 0;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-label="ครัวบ้านไร่สำหรับทำอาหาร"
    >
      <div className="wood-panel w-full max-w-2xl max-h-[86vh] rounded-xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 bg-[#4d2c14] text-[#fdf3dc] border-b-2 border-[#8d5b34]">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-[#fb923c]" />
            <h2 className="font-display text-lg font-bold">ครัวบ้านไร่ · ปรุงอาหารฟาร์ม</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างทำอาหาร"
            className="p-1.5 rounded-lg bg-[#6e3d19] hover:bg-[#8d5b34] text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto pixel-scroll space-y-3">
          <p className="text-xs text-[#6e4c2f]">
            นำปลาที่ตกได้ พืชผัก ไข่ และนมสดมาปรุงเป็นอาหารจานเด็ด ใช้กินฟื้นฟูพลังงาน มอบเป็นของขวัญ หรือขายได้ราคาดี!
          </p>

          <div className="space-y-3">
            {COOKING_RECIPES.map((recipe) => {
              const canCook = recipe.ingredients.every(
                (ing) => getOwnedQty(ing.itemId) >= ing.qty
              );

              return (
                <div
                  key={recipe.id}
                  className={`p-3.5 rounded-xl border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    canCook
                      ? 'bg-[#fffaf0] border-[#8d5b34]'
                      : 'bg-[#eee3cd] border-[#b8a382] opacity-85'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="p-2 rounded-lg bg-[#eedec0] border border-[#b58b57] shrink-0">
                      <ItemIcon itemId={recipe.resultItemId} size={32} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display font-bold text-sm text-[#2f1f14]">
                          {recipe.nameTh}
                        </h3>
                        <span className="text-[11px] font-mono-num font-bold text-[#15803d]">
                          +{recipe.staminaRestore} พลัง
                        </span>
                        <span className="text-[11px] font-mono-num text-[#9a4d09]">
                          · ขาย {recipe.sellPrice}G
                        </span>
                      </div>
                      <p className="text-xs text-[#6e4c2f] mt-0.5">{recipe.descriptionTh}</p>

                      <div className="flex flex-wrap items-center gap-2 mt-2">
                        {recipe.ingredients.map((ing) => {
                          const owned = getOwnedQty(ing.itemId);
                          const ok = owned >= ing.qty;
                          const itemDef = ITEMS[ing.itemId];
                          return (
                            <span
                              key={ing.itemId}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono-num border ${
                                ok
                                  ? 'bg-[#dcfce7] border-[#22c55e] text-[#14532d]'
                                  : 'bg-[#fee2e2] border-[#ef4444] text-[#7f1d1d]'
                              }`}
                            >
                              <ItemIcon itemId={ing.itemId} size={14} />
                              <span>{itemDef?.nameTh || ing.itemId}</span>
                              <span className="font-bold">
                                {owned}/{ing.qty}
                              </span>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canCook}
                    onClick={() => onCookRecipe(recipe.id)}
                    className="wood-btn px-4 py-2 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Utensils className="w-3.5 h-3.5" />
                    <span>ปรุงอาหาร</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
