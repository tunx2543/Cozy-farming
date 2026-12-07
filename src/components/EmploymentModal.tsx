import React, { useState } from 'react';
import { BriefcaseBusiness, X, Users, Coins, Check, Clock3 } from 'lucide-react';
import type { FarmEmploymentJob, FarmJobTask } from '../game/types';

interface Props {
  playerId: string;
  playerName: string;
  roomId: string;
  jobs: FarmEmploymentJob[];
  onClose: () => void;
  onCreate: (input: { title: string; task: FarmJobTask; targetActions: number; wage: number; maxWorkers: number }) => void;
  onApply: (jobId: string) => void;
  onDecide: (jobId: string, applicantId: string, accept: boolean) => void;
  onCancel: (jobId: string) => void;
}

const TASKS: Array<{ value: FarmJobTask; label: string }> = [
  { value: 'any', label: 'ช่วยงานทั่วไป' },
  { value: 'water', label: 'รดน้ำพืช' },
  { value: 'harvest', label: 'เก็บเกี่ยวผลผลิต' },
  { value: 'animal_care', label: 'ดูแลสัตว์ / ให้อาหาร / เก็บผลผลิต' },
];

export const EmploymentModal: React.FC<Props> = ({ playerId, playerName, roomId, jobs, onClose, onCreate, onApply, onDecide, onCancel }) => {
  const [title, setTitle] = useState('ช่วยดูแลฟาร์ม');
  const [task, setTask] = useState<FarmJobTask>('any');
  const [targetActions, setTargetActions] = useState(10);
  const [wage, setWage] = useState(100);
  const [maxWorkers, setMaxWorkers] = useState(1);
  const [tab, setTab] = useState<'board' | 'mine'>('board');
  const available = jobs.filter(j => j.status === 'open' || j.status === 'in_progress');
  const mine = jobs.filter(j => j.employerId === playerId || j.acceptedWorkers.some(w => w.playerId === playerId));
  const statusLabel = (j: FarmEmploymentJob) => j.status === 'open' ? 'เปิดรับสมัคร' : j.status === 'in_progress' ? 'กำลังทำงาน' : j.status === 'completed' ? 'เสร็จแล้ว' : 'ยกเลิก';
  const taskLabel = (t: FarmJobTask) => TASKS.find(x => x.value === t)?.label || 'งานทั่วไป';

  return <div className="fixed inset-0 z-[70] bg-black/70 flex items-center justify-center p-3" role="dialog" aria-label="ตลาดแรงงานผู้เล่น">
    <div className="w-full max-w-4xl max-h-[92vh] overflow-hidden rounded-2xl border-2 border-[#9b7044] bg-[#fff8e9] shadow-2xl flex flex-col">
      <header className="flex items-center justify-between gap-3 px-4 py-3 bg-[#4d2c14] text-[#fff4df]">
        <div className="flex items-center gap-2"><BriefcaseBusiness className="w-5 h-5"/><div><h2 className="font-bold">ตลาดแรงงานชาวฟาร์ม</h2><p className="text-[11px] text-[#e8cda6]">จ้างผู้เล่นจริง · ทำงานร่วมกันในโลกออนไลน์</p></div></div>
        <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10" aria-label="ปิด"><X className="w-5 h-5"/></button>
      </header>
      <div className="flex gap-2 p-3 border-b border-[#d7bd92]">
        <button onClick={()=>setTab('board')} className={`px-4 py-2 rounded-lg text-sm font-bold ${tab==='board'?'bg-[#a65d25] text-white':'bg-[#ead9ba] text-[#59391e]'}`}>ประกาศงาน ({available.length})</button>
        <button onClick={()=>setTab('mine')} className={`px-4 py-2 rounded-lg text-sm font-bold ${tab==='mine'?'bg-[#a65d25] text-white':'bg-[#ead9ba] text-[#59391e]'}`}>งานของฉัน ({mine.length})</button>
      </div>
      <main className="p-4 overflow-y-auto space-y-4">
        {tab === 'board' && <section className="p-4 rounded-xl bg-[#f0dfbf] border border-[#c6a477] space-y-3">
          <h3 className="font-bold text-[#54351d]">ลงประกาศรับสมัครคนงานในฟาร์ม</h3>
          <form onSubmit={e=>{e.preventDefault(); if(title.trim()) onCreate({title:title.trim(),task,targetActions,wage,maxWorkers});}} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="text-xs font-semibold text-[#65472b]">ชื่องาน<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={48} className="mt-1 w-full rounded-lg border border-[#b99568] bg-white px-3 py-2 text-sm"/></label>
            <label className="text-xs font-semibold text-[#65472b]">ประเภทงาน<select value={task} onChange={e=>setTask(e.target.value as FarmJobTask)} className="mt-1 w-full rounded-lg border border-[#b99568] bg-white px-3 py-2 text-sm">{TASKS.map(x=><option key={x.value} value={x.value}>{x.label}</option>)}</select></label>
            <label className="text-xs font-semibold text-[#65472b]">จำนวนงานที่ต้องทำ<input type="number" min={1} max={100} value={targetActions} onChange={e=>setTargetActions(Math.max(1,Math.min(100,Number(e.target.value)||1)))} className="mt-1 w-full rounded-lg border border-[#b99568] bg-white px-3 py-2 text-sm"/></label>
            <label className="text-xs font-semibold text-[#65472b]">ค่าจ้างต่อคน (G)<input type="number" min={1} max={100000} value={wage} onChange={e=>setWage(Math.max(1,Math.min(100000,Number(e.target.value)||1)))} className="mt-1 w-full rounded-lg border border-[#b99568] bg-white px-3 py-2 text-sm"/></label>
            <label className="text-xs font-semibold text-[#65472b]">จำนวนคนที่รับ<input type="number" min={1} max={5} value={maxWorkers} onChange={e=>setMaxWorkers(Math.max(1,Math.min(5,Number(e.target.value)||1)))} className="mt-1 w-full rounded-lg border border-[#b99568] bg-white px-3 py-2 text-sm"/></label>
            <div className="flex items-end"><button type="submit" disabled={!title.trim()} className="w-full rounded-lg bg-[#7a3f1c] px-4 py-2.5 text-sm font-bold text-white disabled:opacity-40">ลงประกาศรับสมัคร</button></div>
          </form>
          <p className="text-[11px] text-[#775638]">หมายเหตุ: ค่าจ้างเป็นรางวัลในเกม ระบบจะจ่ายเมื่อผู้เล่นทำจำนวนงานที่กำหนดครบ</p>
        </section>}
        {(tab==='board'?available:mine).length===0 && <div className="py-12 text-center text-sm text-[#866b4d]">ยังไม่มีประกาศงานในขณะนี้</div>}
        {(tab==='board'?available:mine).map(job=><article key={job.id} className="rounded-xl border border-[#d0b58a] bg-white p-4 space-y-3">
          <div className="flex flex-wrap justify-between gap-2"><div><h3 className="font-bold text-[#50321b]">{job.title}</h3><p className="text-xs text-[#876646]">ผู้ว่าจ้าง: {job.employerName} · {taskLabel(job.task)}</p></div><span className="text-xs rounded-full bg-[#f4e6ce] px-3 py-1 text-[#77441e] h-fit">{statusLabel(job)}</span></div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-[#68482b]">
            <div className="rounded-lg bg-[#fbf4e7] p-2"><Coins className="inline w-4 h-4 mr-1"/>ค่าจ้าง {job.wage}G</div>
            <div className="rounded-lg bg-[#fbf4e7] p-2"><Clock3 className="inline w-4 h-4 mr-1"/>เป้าหมาย {job.targetActions} ครั้ง</div>
            <div className="rounded-lg bg-[#fbf4e7] p-2"><Users className="inline w-4 h-4 mr-1"/>คนงาน {job.acceptedWorkers.length}/{job.maxWorkers}</div>
            <div className="rounded-lg bg-[#fbf4e7] p-2">ห้อง {job.roomId}</div>
          </div>
          {job.employerId===playerId && job.status==='open' && job.acceptedWorkers.length===0 && <button onClick={()=>onCancel(job.id)} className="rounded-md bg-[#9f3b2d] px-3 py-1.5 text-xs font-bold text-white">ยกเลิกประกาศ / คืนเงิน</button>}
          {job.employerId===playerId && job.applicants.length>0 && <div className="space-y-2 border-t pt-2"><p className="text-xs font-bold text-[#68482b]">ผู้สมัครงาน</p>{job.applicants.map(a=><div key={a.playerId} className="flex items-center justify-between gap-2 text-sm"><span>{a.playerName}</span><div className="flex gap-2"><button onClick={()=>onDecide(job.id,a.playerId,true)} className="rounded-md bg-[#287747] px-3 py-1.5 text-xs font-bold text-white">รับเข้าทำงาน</button><button onClick={()=>onDecide(job.id,a.playerId,false)} className="rounded-md bg-[#ead9ba] px-3 py-1.5 text-xs font-bold text-[#65472b]">ปฏิเสธ</button></div></div>)}</div>}
          {job.acceptedWorkers.length>0 && <div className="space-y-2 border-t pt-2"><p className="text-xs font-bold text-[#68482b]">ความคืบหน้าคนงาน</p>{job.acceptedWorkers.map(w=><div key={w.playerId} className="text-xs text-[#68482b]"><div className="flex justify-between"><span>{w.playerName}</span><span>{w.paid?'จ่ายแล้ว':`${w.progress}/${job.targetActions}`}</span></div><div className="mt-1 h-2 rounded-full bg-[#eadfce] overflow-hidden"><div className="h-full bg-[#6a9b58]" style={{width:`${Math.min(100,w.progress/job.targetActions*100)}%`}}/></div></div>)}</div>}
          {job.employerId!==playerId && !job.acceptedWorkers.some(w=>w.playerId===playerId) && !job.applicants.some(a=>a.playerId===playerId) && (job.status==='open' || job.status==='in_progress') && job.acceptedWorkers.length < job.maxWorkers && <button onClick={()=>onApply(job.id)} className="rounded-lg bg-[#a65d25] px-4 py-2 text-sm font-bold text-white">สมัครงานนี้</button>}
          {job.applicants.some(a=>a.playerId===playerId) && <p className="text-xs font-semibold text-[#986323]">ส่งใบสมัครแล้ว · รอเจ้าของฟาร์มตอบรับ</p>}
          {job.acceptedWorkers.some(w=>w.playerId===playerId) && <p className="text-xs font-semibold text-[#287747]"><Check className="inline w-4 h-4"/> คุณได้รับเข้าทำงานแล้ว ทำภารกิจในฟาร์มเดียวกันเพื่อสะสมความคืบหน้า</p>}
        </article>)}
      </main>
    </div>
  </div>;
};
