import { Globe, Flame, Shield, Swords, X } from 'lucide-react';

export default function InternationalCallUpModal({ callUp, onPlay, onDecline }) {
  if (!callUp) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-modal-backdrop">
      <div className="bg-white rounded-3xl border border-slate-200 max-w-lg w-full p-6 shadow-xl space-y-5 animate-modal-pop">
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Globe className="w-3.5 h-3.5" />
              หมายเรียกทีมชาติ • {callUp.dateFormatted}
            </span>
            <h3 className="text-xl font-extrabold text-slate-900 mt-2">
              {callUp.title}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              โค้ชทีมชาติ{callUp.playerNation.name} เรียกตัวคุณเข้าแคมป์เพื่อลงสนามพบกับทีมชาติ{callUp.opponentNation.name}!
            </p>
          </div>
          <button
            type="button"
            onClick={onDecline}
            className="p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
            title="ถอนตัวรอบนี้"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-2xl bg-slate-900 text-white p-4 flex items-center justify-between gap-3">
          <div className="text-center flex-1">
            <span className="text-3xl">{callUp.playerNation.flag}</span>
            <p className="text-xs font-extrabold mt-1">{callUp.playerNation.name}</p>
          </div>
          <span className="font-stat font-extrabold text-emerald-400">VS</span>
          <div className="text-center flex-1">
            <span className="text-3xl">{callUp.opponentNation.flag}</span>
            <p className="text-xs font-extrabold mt-1">{callUp.opponentNation.name}</p>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-bold text-slate-700">เลือกสไตล์การลงเล่นให้ทีมชาติ:</p>
          <button
            type="button"
            onClick={() => onPlay('ATTACKING')}
            className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-emerald-600 hover:bg-emerald-50/50 transition-all flex items-center gap-3 cursor-pointer"
          >
            <Flame className="w-5 h-5 text-amber-500 shrink-0" />
            <div>
              <p className="text-xs font-extrabold text-slate-900">บุกล่าประตูเต็มที่ (Attacking)</p>
              <p className="text-[11px] text-slate-500">ลุ้นยิงประตูและ Media Hype สูง (ความล้า +10)</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => onPlay('BALANCED')}
            className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-emerald-600 hover:bg-emerald-50/50 transition-all flex items-center gap-3 cursor-pointer"
          >
            <Swords className="w-5 h-5 text-emerald-600 shrink-0" />
            <div>
              <p className="text-xs font-extrabold text-slate-900">เล่นตามแท็คติกสมดุล (Balanced)</p>
              <p className="text-[11px] text-slate-500">มาตรฐานมั่นคง ช่วยทีมเก็บแต้มคัดบอลโลก (ความล้า +7)</p>
            </div>
          </button>
          <button
            type="button"
            onClick={() => onPlay('DISCIPLINED')}
            className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-emerald-600 hover:bg-emerald-50/50 transition-all flex items-center gap-3 cursor-pointer"
          >
            <Shield className="w-5 h-5 text-sky-600 shrink-0" />
            <div>
              <p className="text-xs font-extrabold text-slate-900">รัดกุมและเซฟแรง (Disciplined)</p>
              <p className="text-[11px] text-slate-500">เน้นเกมรับเหนียวแน่น รักษาความสด (ความล้า +7)</p>
            </div>
          </button>
        </div>

        <button
          type="button"
          onClick={onDecline}
          className="w-full py-2.5 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
        >
          ขอถอนตัวรอบนี้เพื่อพักร่างกาย
        </button>
      </div>
    </div>
  );
}
