import React, { useState } from 'react';
import { Shield, Store, X } from 'lucide-react';
import { SPRITE_BASE } from '../game/assets';
import { ITEMS } from '../game/catalog';
import type { ChatMessage, GuildData, MarketListing, PlayerProgress } from '../game/types';
import { ItemIcon } from './ItemIcon';

interface GuildMarketModalProps {
  initialTab?: 'guild' | 'market';
  player: PlayerProgress;
  guilds: GuildData[];
  market: MarketListing[];
  guildChats: ChatMessage[];
  onClose: () => void;
  onCreateGuild: (name: string, emblem: GuildData['emblem']) => void;
  onJoinGuild: (guildId: string) => void;
  onContributeGuild: (guildId: string, goldAmount: number, cropItemId?: string) => void;
  onSendGuildChat: (guildId: string, text: string) => void;
  onCreateMarketListing: (
    itemId: string,
    qty: number,
    priceGold: number,
    barterItemId?: string,
    barterQty?: number
  ) => void;
  onBuyMarketListing: (listing: MarketListing) => void;
}

const GUILD_EMBLEMS: Record<GuildData['emblem'], { sprite: string; label: string }> = {
  sun: { sprite: `${SPRITE_BASE}/crop_moonflower_stage3.png`, label: 'ตราแสงตะวัน' },
  leaf: { sprite: `${SPRITE_BASE}/tree_oak.png`, label: 'ตราใบไม้งาม' },
  wheat: { sprite: `${SPRITE_BASE}/item_corn.png`, label: 'ตรารวงข้าว' },
  moon: { sprite: `${SPRITE_BASE}/item_blue_feather.png`, label: 'ตราจันทรา' },
};

export const GuildMarketModal: React.FC<GuildMarketModalProps> = ({
  initialTab = 'guild',
  player,
  guilds,
  market,
  guildChats,
  onClose,
  onCreateGuild,
  onJoinGuild,
  onContributeGuild,
  onSendGuildChat,
  onCreateMarketListing,
  onBuyMarketListing,
}) => {
  const [tab, setTab] = useState<'guild' | 'market'>(initialTab);
  const [newGuildName, setNewGuildName] = useState('');
  const [newEmblem, setNewEmblem] = useState<GuildData['emblem']>('sun');
  const [guildChatText, setGuildChatText] = useState('');

  // Market listing form
  const tradeableInventory = player.inventory.filter((s) => {
    const def = ITEMS[s.itemId];
    return (
      s.quantity > 0 &&
      def &&
      (def.category === 'produce' ||
        def.category === 'animal_product' ||
        def.category === 'gadget' ||
        def.category === 'food' ||
        def.category === 'mineral')
    );
  });

  const [sellItemId, setSellItemId] = useState<string>(tradeableInventory[0]?.itemId || '');
  const [sellQty, setSellQty] = useState(1);
  const [tradeMode, setTradeMode] = useState<'gold' | 'barter'>('gold');
  const [sellPrice, setSellPrice] = useState(100);
  const [barterItemId, setBarterItemId] = useState('milk');
  const [barterQty, setBarterQty] = useState(1);

  const myGuild = guilds.find((g) => g.id === player.guildId) || null;
  const activeSellItem = sellItemId || tradeableInventory[0]?.itemId || '';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-label="ระบบกิลด์และตลาดกลางผู้เล่น"
    >
      <div className="wood-panel w-full max-w-4xl max-h-[88vh] rounded-xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 bg-[#4d2c14] text-[#fdf3dc] border-b-2 border-[#8d5b34]">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-lg font-bold">สมาคมกิลด์และตลาดกลางออนไลน์</h2>
            <div className="flex items-center gap-1 p-0.5 bg-[#2d180a] rounded-lg">
              <button
                type="button"
                onClick={() => setTab('guild')}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                  tab === 'guild' ? 'bg-[#e89b3c] text-[#2c1708]' : 'text-[#e5d2ad]'
                }`}
              >
                <Shield className="w-3.5 h-3.5" />
                <span>กิลด์ชาวไร่</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('market')}
                className={`flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md whitespace-nowrap cursor-pointer ${
                  tab === 'market' ? 'bg-[#e89b3c] text-[#2c1708]' : 'text-[#e5d2ad]'
                }`}
              >
                <Store className="w-3.5 h-3.5" />
                <span>ตลาดกลาง ({market.length})</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างกิลด์และตลาดกลาง"
            className="p-1.5 rounded-lg bg-[#6e3d19] hover:bg-[#8d5b34] text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto pixel-scroll flex-1 space-y-5">
          {tab === 'guild' ? (
            <>
              {/* Active Guild Detail */}
              {myGuild && (
                <div className="p-4 rounded-xl bg-[#fffaf0] border-2 border-[#c26d1f] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-lg bg-[#eedec0] border-2 border-[#c26d1f] flex items-center justify-center shrink-0">
                        <img
                          src={(GUILD_EMBLEMS[myGuild.emblem] || GUILD_EMBLEMS.sun).sprite}
                          alt={(GUILD_EMBLEMS[myGuild.emblem] || GUILD_EMBLEMS.sun).label}
                          referrerPolicy="no-referrer"
                          className="w-9 h-9 object-contain pixelated"
                        />
                      </div>
                      <div>
                        <h3 className="font-display text-xl font-bold text-[#2f1f14]">
                          {myGuild.name} · Lv.{myGuild.level}
                        </h3>
                        <p className="text-xs text-[#6e4c2f]">
                          หัวหน้ากิลด์: {myGuild.leaderName} · สมาชิก {myGuild.members.length} คน (
                          {myGuild.members.join(', ')})
                        </p>
                      </div>
                    </div>
                    <div className="text-right font-mono-num text-xs text-[#5a3820]">
                      <div>XP กิลด์: {myGuild.xp}</div>
                      <div>คลังกิลด์: {myGuild.treasuryGold}G · ผลผลิต {myGuild.cropsContributed} ชิ้น</div>
                    </div>
                  </div>

                  <div className="text-xs text-[#15803d] font-semibold">
                    สิทธิพิเศษกิลด์ปัจจุบัน: {myGuild.buffsTh.join(' · ')}
                  </div>

                  {/* Contribute Actions */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      disabled={player.gold < 100}
                      onClick={() => onContributeGuild(myGuild.id, 100)}
                      className="wood-btn px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap"
                    >
                      สมทบทุนกิลด์ 100G (+50 XP)
                    </button>
                    {tradeableInventory[0] && (
                      <button
                        type="button"
                        onClick={() => onContributeGuild(myGuild.id, 0, tradeableInventory[0].itemId)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#15803d] text-white hover:bg-[#166534] cursor-pointer whitespace-nowrap inline-flex items-center gap-1.5"
                      >
                        <ItemIcon itemId={tradeableInventory[0].itemId} size={16} />
                        <span>ส่ง {ITEMS[tradeableInventory[0].itemId]?.nameTh} เข้าคลังกิลด์ (+25 XP)</span>
                      </button>
                    )}
                  </div>

                  {/* Guild Chat */}
                  <div className="pt-2 border-t border-[#d8be90]">
                    <div className="text-xs font-bold text-[#5a3820] mb-1">ห้องสนทนากิลด์</div>
                    <div className="h-24 overflow-y-auto bg-[#f6ebd5] border border-[#bfa074] rounded-lg p-2 space-y-1 text-xs pixel-scroll">
                      {guildChats.filter((c) => c.guildId === myGuild.id).length === 0 ? (
                        <div className="text-[#785334]">ยังไม่มีข้อความในกิลด์ ทักทายเพื่อนร่วมกิลด์ได้เลย!</div>
                      ) : (
                        guildChats
                          .filter((c) => c.guildId === myGuild.id)
                          .map((c) => (
                            <div key={c.id}>
                              <span className="font-bold text-[#8d4b18]">{c.senderName}: </span>
                              <span>{c.text}</span>
                            </div>
                          ))
                      )}
                    </div>
                    <form
                      className="flex gap-2 mt-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!guildChatText.trim()) return;
                        onSendGuildChat(myGuild.id, guildChatText);
                        setGuildChatText('');
                      }}
                    >
                      <input
                        type="text"
                        value={guildChatText}
                        onChange={(e) => setGuildChatText(e.target.value)}
                        placeholder="ส่งข้อความถึงสมาชิกกิลด์..."
                        className="flex-1 px-3 py-1.5 rounded-lg bg-white border border-[#8d5b34] text-xs"
                      />
                      <button type="submit" className="wood-btn px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer">
                        ส่ง
                      </button>
                    </form>
                  </div>
                </div>
              )}

              {/* Create Guild */}
              <div className="p-4 rounded-xl bg-[#eedec0] border-2 border-[#b58b57] space-y-2.5">
                <h4 className="font-display font-bold text-sm text-[#2f1f14]">ก่อตั้งกิลด์ใหม่</h4>
                <form
                  className="flex flex-wrap gap-2 items-center"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!newGuildName.trim()) return;
                    onCreateGuild(newGuildName, newEmblem);
                    setNewGuildName('');
                  }}
                >
                  <input
                    type="text"
                    value={newGuildName}
                    onChange={(e) => setNewGuildName(e.target.value)}
                    placeholder="ตั้งชื่อกิลด์ (เช่น ชาวสวนรุ่งอรุณ)"
                    className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-[#fffdf7] border border-[#8d5b34] text-xs"
                  />
                  <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="ตราสัญลักษณ์กิลด์">
                    {(Object.keys(GUILD_EMBLEMS) as GuildData['emblem'][]).map((emb) => {
                      const info = GUILD_EMBLEMS[emb];
                      const selected = newEmblem === emb;
                      return (
                        <button
                          key={emb}
                          type="button"
                          onClick={() => setNewEmblem(emb)}
                          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border-2 text-xs font-semibold cursor-pointer ${
                            selected
                              ? 'bg-[#fff7d6] border-[#d97706] text-[#2f1f14]'
                              : 'bg-[#fffaf0] border-[#bfa074] text-[#5a3820]'
                          }`}
                        >
                          <img
                            src={info.sprite}
                            alt={info.label}
                            referrerPolicy="no-referrer"
                            className="w-5 h-5 object-contain pixelated"
                          />
                          <span>{info.label}</span>
                        </button>
                      );
                    })}
                  </div>
                  <button
                    type="submit"
                    disabled={!newGuildName.trim()}
                    className="wood-btn px-4 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    สร้างกิลด์
                  </button>
                </form>
              </div>

              {/* All Guilds Directory */}
              <div className="space-y-2">
                <h4 className="font-display font-bold text-sm text-[#4d2c14]">รายชื่อกิลด์ทั้งหมดบนเซิร์ฟเวอร์</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {guilds.map((g) => {
                    const isMember = g.id === player.guildId;
                    const embInfo = GUILD_EMBLEMS[g.emblem] || GUILD_EMBLEMS.sun;
                    return (
                      <div
                        key={g.id}
                        className="p-3.5 rounded-lg bg-[#fffaf0] border-2 border-[#8d5b34] flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-lg bg-[#eedec0] border border-[#b58b57] flex items-center justify-center shrink-0">
                            <img
                              src={embInfo.sprite}
                              alt={embInfo.label}
                              referrerPolicy="no-referrer"
                              className="w-8 h-8 object-contain pixelated"
                            />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-sm text-[#2f1f14] truncate">
                              {g.name} · Lv.{g.level}
                            </div>
                            <div className="text-xs text-[#6e4c2f]">
                              สมาชิก {g.members.length} คน · XP {g.xp}
                            </div>
                            <div className="text-[11px] text-[#15803d] mt-0.5 truncate">
                              {g.buffsTh[g.buffsTh.length - 1]}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isMember}
                          onClick={() => onJoinGuild(g.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer shrink-0 ${
                            isMember
                              ? 'bg-[#dcfce7] text-[#15803d] border border-[#15803d]'
                              : 'wood-btn'
                          }`}
                        >
                          {isMember ? 'กิลด์ของคุณ' : 'เข้าร่วม'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            /* Central Marketplace Tab */
            <>
              {/* Post New Market Listing */}
              <div className="p-4 rounded-xl bg-[#eedec0] border-2 border-[#b58b57] space-y-3">
                <h4 className="font-display font-bold text-sm text-[#2f1f14]">
                  ลงประกาศขาย / แลกเปลี่ยนผลผลิตในตลาดกลาง
                </h4>
                {tradeableInventory.length === 0 ? (
                  <p className="text-xs text-[#6e4c2f]">
                    ยังไม่มีผลผลิตหรืออาหารในกระเป๋าสำหรับลงตลาดกลาง
                  </p>
                ) : (
                  <form
                    className="flex flex-wrap items-end gap-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!activeSellItem) return;
                      onCreateMarketListing(
                        activeSellItem,
                        sellQty,
                        tradeMode === 'gold' ? sellPrice : 0,
                        tradeMode === 'barter' ? barterItemId : undefined,
                        tradeMode === 'barter' ? barterQty : undefined
                      );
                    }}
                  >
                    <div>
                      <label className="block text-[11px] font-semibold text-[#5a3820] mb-1">สินค้าของคุณ</label>
                      <select
                        value={activeSellItem}
                        onChange={(e) => setSellItemId(e.target.value)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#fffdf7] border border-[#8d5b34] text-xs"
                      >
                        {tradeableInventory.map((s) => (
                          <option key={s.itemId} value={s.itemId}>
                            {ITEMS[s.itemId]?.nameTh} (มี {s.quantity})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#5a3820] mb-1">จำนวน</label>
                      <input
                        type="number"
                        min={1}
                        max={
                          tradeableInventory.find((s) => s.itemId === activeSellItem)?.quantity || 1
                        }
                        value={sellQty}
                        onChange={(e) => setSellQty(Math.max(1, Number(e.target.value)))}
                        className="w-16 px-2.5 py-1.5 rounded-lg bg-[#fffdf7] border border-[#8d5b34] text-xs font-mono-num"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#5a3820] mb-1">รูปแบบ</label>
                      <select
                        value={tradeMode}
                        onChange={(e) => setTradeMode(e.target.value as 'gold' | 'barter')}
                        className="px-2.5 py-1.5 rounded-lg bg-[#fffdf7] border border-[#8d5b34] text-xs"
                      >
                        <option value="gold">ขายเป็นเงิน (G)</option>
                        <option value="barter">แลกเปลี่ยนผลผลิต</option>
                      </select>
                    </div>

                    {tradeMode === 'gold' ? (
                      <div>
                        <label className="block text-[11px] font-semibold text-[#5a3820] mb-1">ราคาทั้งหมด (G)</label>
                        <input
                          type="number"
                          min={10}
                          step={10}
                          value={sellPrice}
                          onChange={(e) => setSellPrice(Math.max(10, Number(e.target.value)))}
                          className="w-24 px-2.5 py-1.5 rounded-lg bg-[#fffdf7] border border-[#8d5b34] text-xs font-mono-num"
                        />
                      </div>
                    ) : (
                      <>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#5a3820] mb-1">แลกกับไอเทม</label>
                          <select
                            value={barterItemId}
                            onChange={(e) => setBarterItemId(e.target.value)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#fffdf7] border border-[#8d5b34] text-xs"
                          >
                            {[
                              'turnip',
                              'strawberry',
                              'corn',
                              'tomato',
                              'pumpkin',
                              'egg',
                              'duck_egg',
                              'milk',
                              'wool',
                              'truffle',
                            ].map((id) => (
                              <option key={id} value={id}>
                                {ITEMS[id]?.nameTh}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-[#5a3820] mb-1">จำนวนที่ขอ</label>
                          <input
                            type="number"
                            min={1}
                            max={20}
                            value={barterQty}
                            onChange={(e) => setBarterQty(Math.max(1, Number(e.target.value)))}
                            className="w-16 px-2.5 py-1.5 rounded-lg bg-[#fffdf7] border border-[#8d5b34] text-xs font-mono-num"
                          />
                        </div>
                      </>
                    )}

                    <button type="submit" className="wood-btn px-4 py-2 rounded-lg text-xs font-bold cursor-pointer">
                      ลงประกาศตลาดกลาง
                    </button>
                  </form>
                )}
              </div>

              {/* Listings Grid */}
              <div className="space-y-2">
                <h4 className="font-display font-bold text-sm text-[#4d2c14]">
                  รายการแลกเปลี่ยนจากผู้เล่นทั้งหมด ({market.length})
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {market.map((m) => {
                    const item = ITEMS[m.itemId];
                    const barterItem = m.barterItemId ? ITEMS[m.barterItemId] : null;
                    const ownedBarter = m.barterItemId
                      ? player.inventory.find((s) => s.itemId === m.barterItemId)?.quantity || 0
                      : 0;
                    const canAfford = m.barterItemId
                      ? ownedBarter >= (m.barterQty || 1)
                      : player.gold >= m.priceGold;
                    const isSelf = m.sellerId === player.playerId;

                    return (
                      <div
                        key={m.id}
                        className="p-3.5 rounded-lg bg-[#fffaf0] border-2 border-[#8d5b34] flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="p-2 rounded-lg bg-[#eedec0] border border-[#b58b57]">
                            <ItemIcon itemId={m.itemId} size={26} />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display font-bold text-sm text-[#2f1f14] truncate">
                              {item?.nameTh || m.itemId}{' '}
                              <span className="font-mono-num">x{m.quantity}</span>
                            </div>
                            <div className="text-xs text-[#6e4c2f] truncate">ผู้ลงขาย: {m.sellerName}</div>
                            <div className="text-xs font-mono-num font-bold text-[#c26d1f] mt-0.5 flex items-center gap-1">
                              {barterItem && m.barterItemId ? (
                                <>
                                  <ItemIcon itemId={m.barterItemId} size={14} />
                                  <span>
                                    แลกกับ {barterItem.nameTh} x{m.barterQty}
                                  </span>
                                </>
                              ) : (
                                <span>ราคา {m.priceGold}G</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!isSelf && !canAfford}
                          onClick={() => onBuyMarketListing(m)}
                          className="wood-btn px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer shrink-0"
                        >
                          {isSelf ? 'ถอนรายการ' : barterItem ? 'แลกเปลี่ยน' : 'ซื้อเลย'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
