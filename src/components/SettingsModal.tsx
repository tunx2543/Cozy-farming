import React, { useEffect, useState } from 'react';
import { Gamepad2, Maximize2, Minimize2, Settings, Volume2, VolumeX, X } from 'lucide-react';
import type {
  AccessoryStyle,
  AuraStyle,
  EyewearStyle,
  HatStyle,
  OutfitStyle,
  PlayerProgress,
} from '../game/types';
import { FASHION_COLOR_SWATCHES } from '../game/fashionCatalog';

interface SettingsModalProps {
  player: PlayerProgress;
  roomId: string;
  muted: boolean;
  isRunning: boolean;
  cameraZoom: number;
  showMobileControls: boolean;
  isFullscreen?: boolean;
  onClose: () => void;
  onToggleMute: () => void;
  onToggleRun: () => void;
  onToggleMobileControls: () => void;
  onToggleLandscapeFullscreen?: () => void;
  onChangeZoom: (zoom: number) => void;
  onChangeName: (name: string) => void;
  onChangeRoom: (nextRoom: string) => void;
  onChangeAppearance: (
    color: string,
    hatStyle: HatStyle,
    outfitStyle: OutfitStyle,
    accessory: AccessoryStyle,
    eyewear: EyewearStyle,
    aura: AuraStyle
  ) => void;
  onOpenWardrobe?: () => void;
  onBackToTitle: () => void;
  onCloudLoad: (save: PlayerProgress) => void;
}



const CLOUD_TOKEN_KEY = 'cozy_farming_supabase_access_token_v1';
const CLOUD_REFRESH_TOKEN_KEY = 'cozy_farming_supabase_refresh_token_v1';

const CloudSavePanel: React.FC<{ player: PlayerProgress; onLoadSave: (save: PlayerProgress) => void }> = ({ player, onLoadSave }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState(() => { try { return localStorage.getItem(CLOUD_TOKEN_KEY) || ''; } catch { return ''; } });
  const [message, setMessage] = useState('เซฟในเครื่องยังทำงานตามปกติ');
  const [busy, setBusy] = useState(false);
  const [cloudHasSave, setCloudHasSave] = useState<boolean | null>(null);
  const [accountType, setAccountType] = useState<'guest' | 'registered'>(() => { try { return localStorage.getItem('cozy_farming_account_type_v1') === 'guest' ? 'guest' : 'registered'; } catch { return 'registered'; } });

  useEffect(() => { if (token) void checkCloud(token); }, []);

  useEffect(() => {
    const syncToken = () => {
      try { setToken(localStorage.getItem(CLOUD_TOKEN_KEY) || ''); } catch { setToken(''); }
    };
    window.addEventListener('cozy-auth-changed', syncToken);
    return () => window.removeEventListener('cozy-auth-changed', syncToken);
  }, []);

  const authenticate = async (mode: 'login' | 'signup') => {
    if (!email.trim() || password.length < 8) { setMessage('กรอกอีเมลและรหัสผ่านอย่างน้อย 8 ตัวอักษร'); return; }
    setBusy(true);
    try {
      const response = await fetch('/api/auth/' + mode, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.trim(), password }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'สมัครหรือเข้าสู่ระบบไม่สำเร็จ');

      // Supabase returns a successful user object without a session when email confirmation is required.
      // Treat that as a successful signup, not as a failed login.
      if (mode === 'signup' && !data.access_token) {
        setMessage('สมัครบัญชีสำเร็จแล้ว · กรุณายืนยันอีเมลจากกล่องจดหมาย แล้วกลับมาเข้าสู่ระบบ');
        return;
      }
      if (!data.access_token) throw new Error(data.message || 'เข้าสู่ระบบไม่สำเร็จ');

      localStorage.setItem(CLOUD_TOKEN_KEY, data.access_token);
      localStorage.setItem('cozy_farming_account_type_v1', 'registered');
      setAccountType('registered');
      if (data.refresh_token) localStorage.setItem(CLOUD_REFRESH_TOKEN_KEY, data.refresh_token);
      window.dispatchEvent(new Event('cozy-auth-changed'));
      setToken(data.access_token);
      setMessage(mode === 'signup' ? 'สมัครและเข้าสู่ระบบแล้ว · กำลังตรวจสอบเซฟคลาวด์' : 'เข้าสู่ระบบแล้ว · ตรวจสอบเซฟบนคลาวด์');
      await checkCloud(data.access_token);
    } catch (error) { setMessage(error instanceof Error ? error.message : 'เกิดข้อผิดพลาด'); }
    finally { setBusy(false); }
  };

  const continueAsGuest = async () => {
    setBusy(true);
    try {
      const response = await fetch('/api/auth/guest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = await response.json();
      if (!response.ok || !data.access_token) throw new Error(data.message || 'เข้าเล่นแบบ Guest ไม่สำเร็จ');
      localStorage.setItem(CLOUD_TOKEN_KEY, data.access_token);
      if (data.refresh_token) localStorage.setItem(CLOUD_REFRESH_TOKEN_KEY, data.refresh_token);
      localStorage.setItem('cozy_farming_account_type_v1', 'guest');
      window.dispatchEvent(new Event('cozy-auth-changed'));
      setToken(data.access_token);
      setAccountType('guest');
      setMessage('เข้าเล่นแบบ Guest สำเร็จ · บัญชีนี้มีเซฟคลาวด์แยกของตัวเอง');
      await checkCloud(data.access_token);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'เข้าเล่นแบบ Guest ไม่สำเร็จ');
    } finally {
      setBusy(false);
    }
  };

  const checkCloud = async (accessToken = token) => {
    if (!accessToken) return;
    setBusy(true);
    try {
      const response = await fetch('/api/player/save', { headers: { Authorization: 'Bearer ' + accessToken } });
      const data = await response.json();
      if (!response.ok) throw new Error('เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่');
      setCloudHasSave(Boolean(data.save?.save_data));
      setMessage(data.save?.save_data ? 'พบเซฟบนคลาวด์ · เลือกโหลดหรือสำรองเซฟเครื่องได้' : 'ยังไม่มีเซฟบนคลาวด์ · เซฟเครื่องยังปลอดภัย');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'ตรวจสอบเซฟไม่สำเร็จ'); }
    finally { setBusy(false); }
  };

  const loadCloud = async () => {
    setBusy(true);
    try {
      const response = await fetch('/api/player/save', { headers: { Authorization: 'Bearer ' + token } });
      const data = await response.json();
      const save = data.save?.save_data as PlayerProgress | undefined;
      if (!response.ok || !save || !save.playerId || !Array.isArray(save.inventory)) throw new Error('ไม่พบเซฟคลาวด์ที่ถูกต้อง');
      onLoadSave(save); setCloudHasSave(true); setMessage('โหลดเซฟคลาวด์แล้ว · เกมจะบันทึกสำเนาไว้ในเครื่องด้วย');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'โหลดเซฟไม่สำเร็จ'); }
    finally { setBusy(false); }
  };

  const saveCloud = async () => {
    if (!window.confirm('สำรองเซฟปัจจุบันจากเครื่องนี้ขึ้นคลาวด์ใช่ไหม? เซฟคลาวด์เดิมจะถูกแทนที่')) return;
    setBusy(true);
    try {
      const response = await fetch('/api/player/save', { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify({ saveData: player }) });
      if (!response.ok) throw new Error('สำรองเซฟไม่สำเร็จ');
      setCloudHasSave(true); setMessage('สำรองเซฟปัจจุบันขึ้นคลาวด์แล้ว');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'สำรองเซฟไม่สำเร็จ'); }
    finally { setBusy(false); }
  };

  const signOut = () => { localStorage.removeItem('cozy_farming_account_type_v1'); localStorage.removeItem(CLOUD_TOKEN_KEY); localStorage.removeItem(CLOUD_REFRESH_TOKEN_KEY); window.dispatchEvent(new Event('cozy-auth-changed')); setToken(''); setCloudHasSave(null); setMessage('ออกจากบัญชีคลาวด์แล้ว · เซฟในเครื่องไม่ถูกลบ'); };

  return <section className="p-4 rounded-xl bg-[#e8f3e4] border-2 border-[#73966a] space-y-3">
    <div className="flex items-center justify-between gap-2"><h3 className="font-display font-bold text-sm text-[#24432b]">บัญชีและเซฟข้ามอุปกรณ์</h3><span className="text-[10px] font-bold text-[#386641]">SUPABASE CLOUD</span></div>
    {!token ? <>
      <p className="text-[11px] text-[#38533a]">เลือกเข้าเล่นทันทีแบบ Guest หรือใช้บัญชีอีเมลเพื่อย้ายเซฟข้ามอุปกรณ์ · เซฟเครื่องเดิมจะไม่ถูกลบ</p>\n      <button disabled={busy} onClick={()=>void continueAsGuest()} className="w-full rounded-lg bg-[#d97706] text-white py-2.5 text-sm font-bold shadow-sm disabled:opacity-50">เข้าเล่นแบบ Guest · ไม่ต้องสมัคร</button>
      <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="อีเมล" autoComplete="email" className="w-full px-3 py-2 rounded-lg border border-[#8ca984] bg-white text-sm" />
      <input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="รหัสผ่านอย่างน้อย 8 ตัว" autoComplete="current-password" className="w-full px-3 py-2 rounded-lg border border-[#8ca984] bg-white text-sm" />
      <div className="grid grid-cols-2 gap-2"><button disabled={busy} onClick={()=>void authenticate('login')} className="rounded-lg bg-[#386641] text-white py-2 text-xs font-bold disabled:opacity-50">เข้าสู่ระบบ</button><button disabled={busy} onClick={()=>void authenticate('signup')} className="rounded-lg bg-white border border-[#73966a] text-[#24432b] py-2 text-xs font-bold disabled:opacity-50">สมัครบัญชี</button></div>
    </> : <>
      <p className="text-[11px] text-[#38533a]">{accountType === 'guest' ? 'เข้าเล่นด้วยบัญชี Guest · เซฟคลาวด์แยกตามผู้เล่น' : 'เชื่อมบัญชีอีเมลแล้ว'} · เซฟเครื่องนี้ยังคงอยู่</p>
      <div className="grid grid-cols-2 gap-2"><button disabled={busy} onClick={()=>void checkCloud()} className="rounded-lg bg-white border border-[#73966a] py-2 text-xs font-bold">ตรวจเซฟคลาวด์</button><button disabled={busy} onClick={signOut} className="rounded-lg bg-white border border-[#73966a] py-2 text-xs font-bold">ออกจากบัญชี</button></div>
      {cloudHasSave && <button disabled={busy} onClick={()=>void loadCloud()} className="w-full rounded-lg bg-[#386641] text-white py-2 text-xs font-bold">โหลดเซฟจากคลาวด์มาเล่น</button>}
      <button disabled={busy} onClick={()=>void saveCloud()} className="w-full rounded-lg bg-[#fffaf0] border-2 border-[#8d5b34] text-[#4d2c14] py-2 text-xs font-bold">สำรองเซฟเครื่องขึ้นคลาวด์</button>
    </>}
    <p aria-live="polite" className="text-[11px] text-[#38533a]">{busy ? 'กำลังดำเนินการ…' : message}</p>
  </section>;
};

export const SettingsModal: React.FC<SettingsModalProps> = ({
  player,
  roomId,
  muted,
  isRunning,
  cameraZoom,
  showMobileControls,
  isFullscreen = false,
  onClose,
  onToggleMute,
  onToggleRun,
  onToggleMobileControls,
  onToggleLandscapeFullscreen,
  onChangeZoom,
  onChangeName,
  onChangeRoom,
  onChangeAppearance,
  onOpenWardrobe,
  onBackToTitle,
  onCloudLoad,
}) => {
  const [nameInput, setNameInput] = useState(player.playerName);
  const [roomInput, setRoomInput] = useState(roomId);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/65"
      role="dialog"
      aria-label="ตั้งค่าเกม"
    >
      <div className="wood-panel w-full max-w-2xl max-h-[88vh] rounded-xl flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3 bg-[#4d2c14] text-[#fdf3dc] border-b-2 border-[#8d5b34]">
          <div className="flex items-center gap-2">
            <Settings className="w-5 h-5 text-[#fde047]" />
            <h2 className="font-display text-lg font-bold">ตั้งค่าฟาร์ม 3D กล้อง และการควบคุม</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่างตั้งค่า"
            className="p-1.5 rounded-lg bg-[#6e3d19] hover:bg-[#8d5b34] text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto pixel-scroll space-y-4">\n          <CloudSavePanel player={player} onLoadSave={onCloudLoad} />


          {/* Audio, Run, Mobile Controls & Fullscreen Landscape */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-[#fffaf0] border-2 border-[#8d5b34] flex items-center justify-between gap-2">
              <div>
                <div className="font-display font-bold text-xs text-[#2f1f14]">เสียงเอฟเฟกต์</div>
                <div className="text-[11px] text-[#6e4c2f]">เปิด/ปิดเสียง</div>
              </div>
              <button
                type="button"
                onClick={onToggleMute}
                className="wood-btn px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span>{muted ? 'ปิด' : 'เปิด'}</span>
              </button>
            </div>

            <div className="p-3 rounded-xl bg-[#fffaf0] border-2 border-[#8d5b34] flex items-center justify-between gap-2">
              <div>
                <div className="font-display font-bold text-xs text-[#2f1f14]">วิ่งอัตโนมัติ</div>
                <div className="text-[11px] text-[#6e4c2f]">หรือกด Shift</div>
              </div>
              <button
                type="button"
                onClick={onToggleRun}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border-2 cursor-pointer ${
                  isRunning
                    ? 'bg-[#15803d] text-white border-[#14532d]'
                    : 'bg-[#eedec0] text-[#2f1f14] border-[#8d5b34]'
                }`}
              >
                {isRunning ? 'วิ่งอยู่' : 'เดิน'}
              </button>
            </div>

            <div className="p-3 rounded-xl bg-[#fffaf0] border-2 border-[#8d5b34] flex items-center justify-between gap-2">
              <div>
                <div className="font-display font-bold text-xs text-[#2f1f14]">จอยมือถือบนจอ</div>
                <div className="text-[11px] text-[#6e4c2f]">Virtual Pad</div>
              </div>
              <button
                type="button"
                onClick={onToggleMobileControls}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border-2 inline-flex items-center gap-1 cursor-pointer ${
                  showMobileControls
                    ? 'bg-[#0284c7] text-white border-[#0c4a6e]'
                    : 'bg-[#eedec0] text-[#2f1f14] border-[#8d5b34]'
                }`}
              >
                <Gamepad2 className="w-3.5 h-3.5" />
                <span>{showMobileControls ? 'แสดง' : 'ซ่อน'}</span>
              </button>
            </div>

            {onToggleLandscapeFullscreen && (
              <div className="p-3 rounded-xl bg-[#fffaf0] border-2 border-[#8d5b34] flex items-center justify-between gap-2">
                <div>
                  <div className="font-display font-bold text-xs text-[#2f1f14]">เต็มจอแนวนอน</div>
                  <div className="text-[11px] text-[#6e4c2f]">Fullscreen</div>
                </div>
                <button
                  type="button"
                  onClick={onToggleLandscapeFullscreen}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border-2 inline-flex items-center gap-1 cursor-pointer ${
                    isFullscreen
                      ? 'bg-[#c2410c] text-white border-[#7c2d12]'
                      : 'bg-[#15803d] text-white border-[#14532d]'
                  }`}
                >
                  {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  <span>{isFullscreen ? 'ออก' : 'เปิด'}</span>
                </button>
              </div>
            )}
          </div>

          {/* Camera Zoom */}
          <div className="p-3.5 rounded-xl bg-[#fffaf0] border-2 border-[#8d5b34] flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-display font-bold text-sm text-[#2f1f14]">ระยะกล้องบุคคลที่ 3 (3D Follow Cam)</div>
              <div className="text-xs text-[#6e4c2f]">ปรับซูมใกล้-ไกล หรือใช้ล้อเมาส์ / ปุ่ม Q, R เพื่อหมุนกล้อง</div>
            </div>
            <div className="flex gap-1.5">
              {[0.75, 1, 1.3].map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => onChangeZoom(z)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-mono-num font-bold border-2 cursor-pointer ${
                    Math.abs(cameraZoom - z) < 0.08
                      ? 'bg-[#e89b3c] text-[#2c1708] border-[#5a3820]'
                      : 'bg-[#eedec0] text-[#4d2c14] border-[#b58b57]'
                  }`}
                >
                  {z.toFixed(2)}x
                </button>
              ))}
            </div>
          </div>

          {/* Farmer Name & Room Switcher */}
          <div className="p-4 rounded-xl bg-[#eedec0] border-2 border-[#b58b57] space-y-3">
            <h3 className="font-display font-bold text-sm text-[#2f1f14]">ข้อมูลผู้เล่นและห้องออนไลน์</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={20}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="flex-1 px-3 py-1.5 rounded-lg bg-[#fffdf7] border border-[#8d5b34] text-xs font-semibold"
                />
                <button
                  type="button"
                  onClick={() => onChangeName(nameInput.trim() || 'ต้นกล้า')}
                  className="wood-btn px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                >
                  บันทึกชื่อ
                </button>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={28}
                  value={roomInput}
                  onChange={(e) => setRoomInput(e.target.value)}
                  className="flex-1 px-3 py-1.5 rounded-lg bg-[#fffdf7] border border-[#8d5b34] text-xs font-mono-num"
                />
                <button
                  type="button"
                  onClick={() => onChangeRoom(roomInput.trim() || 'sunvale-1')}
                  className="wood-btn px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                >
                  ย้ายห้อง
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#c89e64]">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-bold text-[#4d2c14]">สีชุดด่วน:</span>
                {FASHION_COLOR_SWATCHES.slice(0, 6).map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    aria-label={`เปลี่ยนสีชุด ${c.nameTh}`}
                    title={c.nameTh}
                    onClick={() =>
                      onChangeAppearance(
                        c.hex,
                        player.hatStyle || 'straw',
                        player.outfitStyle || 'overalls',
                        player.accessory || 'none',
                        player.eyewear || 'none',
                        player.aura || 'none'
                      )
                    }
                    className={`w-5 h-5 rounded border cursor-pointer ${
                      player.avatarColor.toLowerCase() === c.hex.toLowerCase()
                        ? 'border-[#2c1708] ring-2 ring-[#f59e0b]'
                        : 'border-[#2c1708]'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
                {onOpenWardrobe && (
                  <button
                    type="button"
                    onClick={onOpenWardrobe}
                    className="ml-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-[#fff7d6] border border-[#d97706] text-[#92400e] hover:bg-[#fde68a] cursor-pointer"
                  >
                    ตู้เสื้อผ้า 3D
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={onBackToTitle}
                className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#fffaf0] border-2 border-[#8d5b34] text-[#2f1f14] hover:bg-[#f6ebd5] cursor-pointer"
              >
                กลับหน้าหลัก
              </button>
            </div>
          </div>

          {/* Controls Summary */}
          <div className="p-3.5 rounded-xl bg-[#fffdf7] border border-[#bfa074] text-xs text-[#4d2c14] space-y-1">
            <div className="font-display font-bold text-sm">วิธีควบคุมเกม 3 มิติ</div>
            <div>• เดิน: W A S D / ลูกศร / จอยสติ๊กมือถือ (กด Shift ค้างเพื่อวิ่ง) · กระโดด: Space</div>
            <div>• หมุนกล้อง: Q / R หรือลากเมาส์ขวาบนฉาก · ซูมกล้อง: สกอลล์เมาส์</div>
            <div>• ใช้งานอุปกรณ์ / เก็บเกี่ยว / เข้า-ออกบ้าน / คุย / ตกปลา: กด E หรือคลิกเป้าหมาย</div>
            <div>• แถบลัดกระเป๋า: กดเลข 1-9 · กินอาหารฟื้นพลัง: กด F · หยุดเกม: Esc</div>
          </div>
        </div>
      </div>
    </div>
  );
};
