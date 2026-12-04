import React, { useState } from 'react';
import { Calendar, CloudRain, Sparkles, X } from 'lucide-react';
import { GENERATED_ART } from '../game/assets';
import { FESTIVALS, ITEMS, SEASON_INFO, VILLAGERS, WEATHER_CATALOG } from '../game/catalog';
import { getFestivalForDay } from '../game/rules';
import type { PlayerProgress, RoomState, Season, WeatherType } from '../game/types';

interface FestivalCalendarModalProps {
  room: RoomState;
  player: PlayerProgress;
  onClose: () => void;
  onJoinFestival: (partnerId?: string) => void;
}

export const FestivalCalendarModal: React.FC<FestivalCalendarModalProps> = ({
  room,
  player,
  onClose,
  onJoinFestival,
}) => {
  const [partnerId, setPartnerId] = useState('mina');
  const todayFestival = getFestivalForDay(room.season, room.day);
  const festivalKey = `${room.year}-${room.season}-${room.day}`;
  const alreadyAttended = player.festivalAttendedKeys.includes(festivalKey);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-label="ปฏิทินเทศกาลและสภาพอากาศ"
    >
      <div className="wood-panel w-full max-w-4xl max-h-[88vh] rounded-xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 bg-[#4d2c14] text-[#fdf3dc] border-b-2 border-[#8d5b34]">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#fde047]" />
            <h2 className="font-display text-lg font-bold">
              ปฏิทินฤดูกาล เทศกาลเมือง และสารานุกรมสภาพอากาศ
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างเทศกาล"
            className="p-1.5 rounded-lg bg-[#6e3d19] hover:bg-[#8d5b34] text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto pixel-scroll space-y-5">
          {/* Illustrated Pixel Festival Plaza Banner */}
          <div className="relative rounded-xl overflow-hidden border-2 border-[#5a3820] h-48 flex items-end">
            <img
              src={GENERATED_ART.festivalBg}
              alt="ลานเทศกาลหุบเขาแสงตะวัน"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover pixelated"
            />
            <div
              className="absolute inset-0"
              style={{
                background: 'linear-gradient(to top, rgba(24,13,6,0.92) 0%, rgba(24,13,6,0.35) 60%, transparent 100%)',
              }}
            />
            <div className="relative z-10 p-4 w-full flex flex-col sm:flex-row sm:items-end justify-between gap-3 text-[#fdf3dc]">
              <div>
                <div className="text-xs font-mono-num text-[#fde047]">
                  ปีที่ {room.year} · {SEASON_INFO[room.season].nameTh} วันที่ {room.day}/10
                </div>
                <h3 className="font-display text-xl font-bold">
                  {todayFestival
                    ? `วันนี้มี ${todayFestival.nameTh}!`
                    : 'เทศกาลจัดขึ้นทุกวันที่ 4 ของทุกฤดูกาล'}
                </h3>
                <p className="text-xs text-[#e5d2ad]">
                  {todayFestival
                    ? todayFestival.descriptionTh
                    : `ผู้ร่วมงานออนไลน์ในห้อง: ${room.festivalAttendees.length} คน`}
                </p>
              </div>

              {todayFestival && (
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <select
                    value={partnerId}
                    onChange={(e) => setPartnerId(e.target.value)}
                    aria-label="เลือกคู่ร่วมกิจกรรมเทศกาล"
                    className="px-2.5 py-1.5 rounded-lg bg-[#fffdf7] text-[#2f1f14] border border-[#8d5b34] text-xs font-semibold"
                  >
                    {Object.values(VILLAGERS)
                      .filter((v) => v.isBachelorette)
                      .map((v) => (
                        <option key={v.id} value={v.id}>
                          ชวน {v.nameTh} ร่วมงาน
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    disabled={alreadyAttended}
                    onClick={() => onJoinFestival(partnerId)}
                    className="wood-btn px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{alreadyAttended ? 'ร่วมงานวันนี้แล้ว ✓' : 'เข้าร่วมเทศกาล!'}</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 4 Seasons Festival Schedule */}
          <div>
            <h4 className="font-display font-bold text-sm text-[#4d2c14] mb-2">
              ตารางเทศกาลประจำปี (ทั้ง 4 ฤดูกาล)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {FESTIVALS.map((f) => {
                const isToday = room.season === f.season && room.day === f.day;
                const sInfo = SEASON_INFO[f.season];
                return (
                  <div
                    key={f.id}
                    className={`p-3.5 rounded-lg border-2 ${
                      isToday
                        ? 'bg-[#fff7d6] border-[#d97706]'
                        : 'bg-[#fffaf0] border-[#8d5b34]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-[#754f2f]">
                      <span>
                        {sInfo.nameTh} · วันที่ {f.day}
                      </span>
                      {isToday && <span className="text-[#c2410c] font-bold">วันนี้!</span>}
                    </div>
                    <h5 className="font-display font-bold text-sm text-[#2f1f14] mt-0.5">{f.nameTh}</h5>
                    <p className="text-xs text-[#5a3820] mt-1">{f.descriptionTh}</p>
                    <div className="text-[11px] font-mono-num text-[#15803d] mt-1.5">
                      รางวัล: {f.rewardGold}G / +{f.rewardHearts}♥ / {ITEMS[f.rewardItemId]?.nameTh}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Realistic Weather Effects Almanac */}
          <div>
            <h4 className="font-display font-bold text-sm text-[#4d2c14] mb-2 flex items-center gap-1.5">
              <CloudRain className="w-4 h-4 text-[#0284c7]" />
              <span>ผลกระทบของสภาพอากาศต่อผลผลิตโดยตรง</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {(Object.keys(WEATHER_CATALOG) as WeatherType[]).map((wKey) => {
                const w = WEATHER_CATALOG[wKey];
                const isCurrent = room.weather === wKey;
                return (
                  <div
                    key={wKey}
                    className={`p-3 rounded-lg border ${
                      isCurrent
                        ? 'bg-[#e0f2fe] border-2 border-[#0284c7]'
                        : 'bg-[#fffdf7] border-[#bfa074]'
                    }`}
                  >
                    <div className="font-display font-bold text-xs text-[#2f1f14]">
                      {w.labelTh} {isCurrent ? '· วันนี้' : room.tomorrowWeather === wKey ? '· พยากรณ์พรุ่งนี้' : ''}
                    </div>
                    <p className="text-xs text-[#5a3820] mt-1">{w.effectSummaryTh}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
