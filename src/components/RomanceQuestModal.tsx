import React, { useState } from 'react';
import { BookHeart, Heart, Sparkles, X } from 'lucide-react';
import { GENERATED_ART } from '../game/assets';
import { ITEMS, SIDE_QUESTS, VILLAGERS } from '../game/catalog';
import { canProposeMarriage } from '../game/rules';
import type { PlayerProgress, Season } from '../game/types';
import { ItemIcon } from './ItemIcon';

interface RomanceQuestModalProps {
  initialVillagerId?: string;
  initialTab?: 'villagers' | 'quests';
  scheduleHint?: string;
  player: PlayerProgress;
  season: Season;
  onClose: () => void;
  onTalk: (villagerId: string) => string;
  onGift: (villagerId: string, itemId: string) => string;
  onPropose: (villagerId: string) => { ok: boolean; message: string };
  onAcceptQuest: (questId: string) => void;
  onCompleteQuest: (questId: string) => void;
}

export const RomanceQuestModal: React.FC<RomanceQuestModalProps> = ({
  initialVillagerId = 'mina',
  initialTab = 'villagers',
  scheduleHint,
  player,
  onClose,
  onTalk,
  onGift,
  onPropose,
  onAcceptQuest,
  onCompleteQuest,
}) => {
  const [tab, setTab] = useState<'villagers' | 'quests'>(initialTab);
  const [selectedId, setSelectedId] = useState<string>(initialVillagerId);
  const [dialogueText, setDialogueText] = useState<string>(() => {
    const v = VILLAGERS[initialVillagerId];
    return v ? v.dialogues[0] : '';
  });
  const [weddingBanner, setWeddingBanner] = useState<string | null>(null);

  const villager = VILLAGERS[selectedId] || VILLAGERS.mina;
  const hearts = player.hearts[villager.id] || 0;
  const memories = player.npcMemories?.[villager.id] || [];
  const hasBlueFeather = player.inventory.some((s) => s.itemId === 'blue_feather' && s.quantity > 0);
  const marriageCheck = canProposeMarriage(villager.id, player.hearts, hasBlueFeather, player.marriedTo);

  const giftableItems = player.inventory.filter((slot) => {
    const def = ITEMS[slot.itemId];
    return (
      slot.quantity > 0 &&
      def &&
      (def.category === 'produce' ||
        def.category === 'animal_product' ||
        def.category === 'gift' ||
        def.category === 'food' ||
        def.category === 'fish' ||
        def.category === 'mineral')
    );
  });

  const handleSelectVillager = (id: string) => {
    setSelectedId(id);
    const v = VILLAGERS[id];
    if (player.marriedTo === id) {
      setDialogueText(v.marriedDialogues[0]);
    } else if ((player.hearts[id] || 0) >= 5) {
      setDialogueText(v.highHeartDialogues[0]);
    } else {
      setDialogueText(v.dialogues[0]);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-label="ชาวบ้าน ความรัก และเควสเสริม"
    >
      <div className="wood-panel w-full max-w-4xl max-h-[88vh] rounded-xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3 bg-[#4d2c14] text-[#fdf3dc] border-b-2 border-[#8d5b34]">
          <div className="flex items-center gap-3">
            <h2 className="font-display text-lg font-bold">ความสัมพันธ์ชาวเมืองและเควสเสริม</h2>
            <div className="flex items-center gap-1 p-0.5 bg-[#2d180a] rounded-lg">
              <button
                type="button"
                onClick={() => setTab('villagers')}
                className={`px-3 py-1 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                  tab === 'villagers' ? 'bg-[#e89b3c] text-[#2c1708]' : 'text-[#e5d2ad] hover:text-white'
                }`}
              >
                จีบสาวและแต่งงาน
              </button>
              <button
                type="button"
                onClick={() => setTab('quests')}
                className={`px-3 py-1 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                  tab === 'quests' ? 'bg-[#e89b3c] text-[#2c1708]' : 'text-[#e5d2ad] hover:text-white'
                }`}
              >
                กระดานเควสชาวบ้าน ({SIDE_QUESTS.length - player.completedQuests.length})
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="p-1.5 rounded-lg bg-[#6e3d19] hover:bg-[#8d5b34] text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Wedding Celebration Banner */}
        {weddingBanner && (
          <div className="px-5 py-3 bg-[#ffe4ec] border-b-2 border-[#e11d48] flex items-center justify-between text-[#881337]">
            <div className="flex items-center gap-2 font-display font-bold">
              <Sparkles className="w-5 h-5 text-[#e11d48]" />
              <span>{weddingBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setWeddingBanner(null)}
              className="text-xs font-semibold underline cursor-pointer"
            >
              รับทราบ
            </button>
          </div>
        )}

        {tab === 'villagers' ? (
          <div className="grid grid-cols-1 sm:grid-cols-12 flex-1 min-h-0 overflow-hidden">
            {/* Villager Selector List */}
            <aside className="sm:col-span-4 border-b sm:border-b-0 sm:border-r-2 border-[#c89e64] p-2.5 sm:p-3 space-y-2 max-h-36 sm:max-h-none overflow-y-auto pixel-scroll bg-[#eedec0]">
              {Object.values(VILLAGERS).map((v) => {
                const h = player.hearts[v.id] || 0;
                const isMarried = player.marriedTo === v.id;
                const active = v.id === villager.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => handleSelectVillager(v.id)}
                    className={`w-full flex items-center gap-2.5 p-2 sm:p-2.5 rounded-lg border-2 text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#fff7e6] border-[#c26d1f]'
                        : 'bg-[#f6ebd5] border-[#bfa074] hover:bg-[#fffaf0]'
                    }`}
                  >
                    <img
                      src={GENERATED_ART.portraits[v.id]}
                      alt={v.nameTh}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 sm:w-14 sm:h-14 rounded-lg object-cover border-2 border-[#5a3820] pixelated shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-display font-bold text-sm text-[#2f1f14] truncate">
                          {v.nameTh}
                        </span>
                        {isMarried && (
                          <span className="text-xs font-bold text-[#be123c] whitespace-nowrap">คู่สมรส ♥</span>
                        )}
                      </div>
                      <p className="text-xs text-[#6e4c2f] truncate">{v.roleTh}</p>
                      <div className="flex items-center gap-1 mt-1 font-mono-num text-xs font-bold text-[#be123c]">
                        <Heart className="w-3.5 h-3.5 fill-[#e11d48] text-[#e11d48]" />
                        <span>{h.toFixed(1)} / 10</span>
                        {v.isBachelorette && (
                          <span className="text-[#785334] font-normal ml-1">· จีบได้</span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </aside>

            {/* Portrait & Romance Interaction Area */}
            <section className="sm:col-span-8 p-3.5 sm:p-5 overflow-y-auto pixel-scroll space-y-3 sm:space-y-4">
              <div className="flex flex-row gap-3 sm:gap-4 items-start">
                <img
                  src={GENERATED_ART.portraits[villager.id]}
                  alt={villager.nameTh}
                  referrerPolicy="no-referrer"
                  className="w-24 h-24 sm:w-32 sm:h-32 rounded-xl object-cover border-3 border-[#5a3820] pixelated shrink-0 shadow-md"
                />
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-display text-2xl font-bold text-[#2f1f14]">{villager.nameTh}</h3>
                      <p className="text-xs font-medium text-[#754f2f]">
                        {villager.roleTh} · {villager.personalityTh}
                      </p>
                      {scheduleHint && selectedId === initialVillagerId && (
                        <p className="text-[11px] font-semibold text-[#15803d] mt-0.5">
                          กิจกรรมตอนนี้: {scheduleHint}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1" aria-label={`หัวใจ ${hearts} ดวง`}>
                      {Array.from({ length: 10 }).map((_, idx) => (
                        <Heart
                          key={idx}
                          className={`w-4 h-4 ${
                            idx + 1 <= Math.floor(hearts)
                              ? 'fill-[#e11d48] text-[#be123c]'
                              : idx + 0.5 <= hearts
                                ? 'fill-[#fda4af] text-[#be123c]'
                                : 'text-[#bfa074]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Dialogue Box */}
                  <div className="p-3.5 rounded-lg bg-[#fffdf7] border-2 border-[#8d5b34] text-sm leading-relaxed text-[#2f1f14]">
                    “{dialogueText}”
                  </div>

                  <p className="text-xs text-[#6e4c2f]">
                    ของโปรด: {villager.lovedItems.map((id) => ITEMS[id]?.nameTh).join(' · ')}
                  </p>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setDialogueText(onTalk(villager.id))}
                  className="wood-btn px-4 py-2 rounded-lg text-sm font-bold cursor-pointer whitespace-nowrap"
                >
                  พูดคุยทักทาย {player.talkedToday[villager.id] ? '(คุยแล้ววันนี้)' : '(+หัวใจ)'}
                </button>

                {villager.isBachelorette && player.marriedTo !== villager.id && (
                  <button
                    type="button"
                    disabled={!marriageCheck.ok}
                    title={marriageCheck.reasonTh || 'ขอแต่งงานด้วยขนนกสีฟ้า'}
                    onClick={() => {
                      const res = onPropose(villager.id);
                      setDialogueText(res.message);
                      if (res.ok) {
                        setWeddingBanner(
                          `ยินดีด้วย! คุณและ${villager.nameTh}ได้เข้าพิธีแต่งงาน ณ จัตุรัสหุบเขาแสงตะวันแล้ว!`
                        );
                      }
                    }}
                    className="px-4 py-2 rounded-lg text-sm font-bold border-2 border-[#0c4a6e] bg-[#38bdf8] text-[#082f49] hover:bg-[#7dd3fc] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                  >
                    ขอแต่งงาน (ใช้ขนนกสีฟ้า · 6♥+)
                  </button>
                )}
              </div>

              {villager.isBachelorette && !marriageCheck.ok && player.marriedTo !== villager.id && (
                <p className="text-xs text-[#7c2d12]">{marriageCheck.reasonTh}</p>
              )}

              {/* Player Memory Timeline */}
              {memories.length > 0 && (
                <div className="p-3 rounded-lg bg-[#f6ebd5] border border-[#c89e64] space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-display font-bold text-[#4d2c14]">
                    <BookHeart className="w-3.5 h-3.5 text-[#be123c]" />
                    <span>บันทึกความทรงจำร่วมกับ{villager.nameTh}</span>
                  </div>
                  <div className="space-y-0.5 text-[11px] text-[#5a3820]">
                    {memories.slice(-3).reverse().map((mem, idx) => (
                      <div key={idx}>• {mem}</div>
                    ))}
                  </div>
                </div>
              )}

              {/* Give Gift Section */}
              <div className="pt-2 border-t border-[#c89e64]">
                <h4 className="font-display font-bold text-sm text-[#4d2c14] mb-2">
                  มอบของขวัญจากกระเป๋า {player.giftedToday[villager.id] ? '(มอบแล้ววันนี้)' : '(วันละ 1 ชิ้น)'}
                </h4>
                {giftableItems.length === 0 ? (
                  <p className="text-xs text-[#754f2f]">
                    ยังไม่มีผลผลิตหรือของขวัญในกระเป๋า ลองเก็บเกี่ยวผัก ไข่ไก่ หรือซื้อช่อดอกไม้จากร้านลุงสมชายดูสิ
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {giftableItems.map((slot) => {
                      const item = ITEMS[slot.itemId];
                      if (!item) return null;
                      const isLoved = villager.lovedItems.includes(item.id);
                      return (
                        <button
                          key={slot.itemId}
                          type="button"
                          disabled={Boolean(player.giftedToday[villager.id])}
                          onClick={() => setDialogueText(onGift(villager.id, slot.itemId))}
                          className="flex items-center gap-2 p-2 rounded-lg bg-[#fffaf0] border border-[#b58b57] hover:border-[#d97706] disabled:opacity-50 text-left cursor-pointer"
                        >
                          <ItemIcon itemId={slot.itemId} size={22} />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-[#2f1f14] truncate">{item.nameTh}</div>
                            <div className="text-[11px] font-mono-num text-[#754f2f]">
                              x{slot.quantity} {isLoved ? '· ของโปรด♥' : ''}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          </div>
        ) : (
          /* Side Quests Tab */
          <div className="p-5 overflow-y-auto pixel-scroll space-y-3">
            <p className="text-xs text-[#6e4c2f]">
              ทำเควสเสริมจากชาวบ้านเพื่อเพิ่มความสัมพันธ์อย่างรวดเร็วและปลดล็อกไอเทมพิเศษหายาก
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {SIDE_QUESTS.map((q) => {
                const v = VILLAGERS[q.villagerId];
                const reqItem = ITEMS[q.requiredItemId];
                const rewardItem = q.rewardItemId ? ITEMS[q.rewardItemId] : null;
                const completed = player.completedQuests.includes(q.id);
                const accepted = player.acceptedQuests.includes(q.id);
                const ownedQty = player.inventory.find((s) => s.itemId === q.requiredItemId)?.quantity || 0;
                const readyToTurnIn = !completed && ownedQty >= q.requiredQty;

                return (
                  <div
                    key={q.id}
                    className={`p-3.5 rounded-lg border-2 flex flex-col justify-between gap-3 ${
                      completed
                        ? 'bg-[#e7decb] border-[#a89270] opacity-75'
                        : 'bg-[#fffaf0] border-[#8d5b34]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <img
                        src={GENERATED_ART.portraits[v.id]}
                        alt={v.nameTh}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 rounded-lg object-cover border border-[#5a3820] pixelated shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-display font-bold text-sm text-[#2f1f14] truncate">{q.titleTh}</h4>
                          <span className="text-xs font-semibold text-[#754f2f] whitespace-nowrap">
                            จาก {v.nameTh}
                          </span>
                        </div>
                        <p className="text-xs text-[#5a3820] mt-0.5">{q.descriptionTh}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono-num text-[#4d2c14]">
                          <span>
                            ต้องการ: {reqItem?.nameTh} ({Math.min(ownedQty, q.requiredQty)}/{q.requiredQty})
                          </span>
                          <span>·</span>
                          <span>
                            รางวัล: {q.rewardGold}G / +{q.rewardHearts}♥
                            {rewardItem ? ` / ${rewardItem.nameTh} x${q.rewardItemQty || 1}` : ''}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end">
                      {completed ? (
                        <span className="text-xs font-bold text-[#15803d]">สำเร็จแล้ว ✓</span>
                      ) : readyToTurnIn ? (
                        <button
                          type="button"
                          onClick={() => onCompleteQuest(q.id)}
                          className="wood-btn px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap"
                        >
                          ส่งเควสรับรางวัล
                        </button>
                      ) : accepted ? (
                        <span className="text-xs font-semibold text-[#b45309]">
                          กำลังดำเนินการ (ขาดอีก {q.requiredQty - ownedQty})
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onAcceptQuest(q.id)}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#eedec0] border border-[#8d5b34] hover:bg-[#e5cfa4] text-[#2f1f14] cursor-pointer whitespace-nowrap"
                        >
                          รับเควส
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
