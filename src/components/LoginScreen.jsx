import { useState } from 'react';
import {
  Cloud,
  Globe,
  Moon,
  ShieldCheck,
  Sun,
  Trophy,
  UserRound,
} from 'lucide-react';
import { useGame } from '../context/GameContext';
import { isSupabaseConfigured } from '../lib/supabaseClient';
import PitchPathLogo from './ui/PitchPathLogo';

export default function LoginScreen() {
  const { signInWithGoogle, enterAsGuest, theme, toggleTheme } = useGame();
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const isDark = theme === 'dark';

  const handleGoogleLogin = async () => {
    setErrorMsg(null);
    setBusy(true);
    const res = await signInWithGoogle();
    if (!res?.ok) {
      setErrorMsg(res?.error || 'ไม่สามารถเข้าสู่ระบบด้วย Google ได้ในขณะนี้');
      setBusy(false);
    }
  };

  return (
    <div
      className={`min-h-screen w-full relative overflow-hidden flex flex-col justify-between transition-colors duration-200 ${
        isDark ? 'bg-[#071019] text-white' : 'bg-[#EEF2F0] text-slate-900'
      }`}
    >
      {/* Stadium Floodlight Atmospheric Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: isDark
            ? 'radial-gradient(ellipse 65% 45% at 50% 0%, rgba(16,185,129,0.22), transparent 70%), radial-gradient(ellipse 45% 40% at 85% 90%, rgba(245,158,11,0.12), transparent 70%)'
            : 'radial-gradient(ellipse 65% 45% at 50% 0%, rgba(16,185,129,0.16), transparent 70%), radial-gradient(ellipse 45% 40% at 85% 90%, rgba(245,158,11,0.10), transparent 70%)',
        }}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 ${isDark ? 'opacity-[0.06]' : 'opacity-[0.04]'}`}
        style={{
          backgroundImage: isDark
            ? 'repeating-linear-gradient(90deg, #fff 0, #fff 1px, transparent 1px, transparent 64px)'
            : 'repeating-linear-gradient(90deg, #0f172a 0, #0f172a 1px, transparent 1px, transparent 64px)',
        }}
      />

      {/* Top Bar */}
      <header className="relative z-10 w-full px-6 py-4 flex items-center justify-between">
        <PitchPathLogo size={36} subtitle="FOOTBALL CAREER SIMULATOR" darkSurface={isDark} />
        <button
          type="button"
          onClick={toggleTheme}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer ${
            isDark
              ? 'bg-white/10 hover:bg-white/15 border-white/15 text-slate-200'
              : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700 shadow-xs'
          }`}
          title="สลับโหมดสว่าง / มืด"
        >
          {isDark ? (
            <Sun className="w-3.5 h-3.5 text-amber-300" />
          ) : (
            <Moon className="w-3.5 h-3.5 text-slate-600" />
          )}
          <span>{isDark ? 'โหมดสว่าง' : 'โหมดมืด'}</span>
        </button>
      </header>

      {/* Main Centered Login Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-8">
        <div
          className={`w-full max-w-md rounded-2xl border overflow-hidden backdrop-blur-md transition-colors ${
            isDark
              ? 'bg-[#0E1726]/95 border-white/12 shadow-[0_28px_70px_rgba(0,0,0,0.6)]'
              : 'bg-white border-slate-200/90 shadow-[0_20px_50px_rgba(15,23,42,0.1)]'
          }`}
        >
          {/* Card Hero Banner */}
          <div
            className={`px-6 pt-7 pb-5 text-center border-b ${
              isDark
                ? 'border-white/10 bg-gradient-to-b from-emerald-500/12 to-transparent'
                : 'border-slate-100 bg-gradient-to-b from-emerald-50/80 to-transparent'
            }`}
          >
            <div className="flex justify-center mb-3">
              <PitchPathLogo size={64} showWordmark={false} darkSurface={isDark} />
            </div>
            <h1
              className={`font-display text-2xl sm:text-3xl font-extrabold tracking-tight ${
                isDark ? 'text-white' : 'text-slate-900'
              }`}
            >
              PITCH<span className="text-emerald-500">PATH</span>
            </h1>
            <p
              className={`text-xs font-bold uppercase tracking-[0.22em] mt-1 ${
                isDark ? 'text-emerald-400' : 'text-emerald-700'
              }`}
            >
              FOOTBALL CAREER SIMULATOR
            </p>
          </div>

          {/* Login Options */}
          <div className="p-6 space-y-4">
            <div className="text-center">
              <h2
                className={`text-base font-extrabold ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                เข้าสู่ระบบเพื่อเริ่มเส้นทางค้าแข้ง
              </h2>
            </div>

            {errorMsg && (
              <div
                className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                  isDark
                    ? 'bg-rose-500/15 border-rose-400/35 text-rose-200'
                    : 'bg-rose-50 border-rose-200 text-rose-700'
                }`}
              >
                {errorMsg}
              </div>
            )}

            {/* Option 1: Google Sign-In */}
            <div className="space-y-2">
              <button
                type="button"
                disabled={busy || !isSupabaseConfigured}
                onClick={handleGoogleLogin}
                className={`w-full py-3.5 px-4 rounded-xl font-extrabold text-sm flex items-center justify-center gap-3 shadow-md transition-all cursor-pointer disabled:opacity-50 active:scale-[0.99] ${
                  isDark
                    ? 'bg-white hover:bg-slate-100 text-slate-900'
                    : 'bg-slate-900 hover:bg-slate-800 text-white'
                }`}
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.29v3.1A12 12 0 0 0 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.29v-3.1H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.39l3.99-3.1z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.29 6.61l3.99 3.1c.95-2.84 3.6-4.95 6.72-4.95z"
                  />
                </svg>
                <span>{busy ? 'กำลังเชื่อมต่อ Google...' : 'เข้าสู่ระบบด้วย Google'}</span>
              </button>

              <div
                className={`grid grid-cols-3 gap-1.5 text-[10.5px] font-bold ${
                  isDark ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                <div
                  className={`rounded-lg border px-2 py-1.5 flex items-center justify-center gap-1 ${
                    isDark ? 'bg-white/[0.05] border-white/10' : 'bg-slate-50 border-slate-200/80'
                  }`}
                >
                  <Cloud className="w-3 h-3 text-emerald-500 shrink-0" />
                  <span>เซฟ Cloud 1 ช่อง</span>
                </div>
                <div
                  className={`rounded-lg border px-2 py-1.5 flex items-center justify-center gap-1 ${
                    isDark ? 'bg-white/[0.05] border-white/10' : 'bg-slate-50 border-slate-200/80'
                  }`}
                >
                  
                  <span>Leaderboard</span>
                </div>
                <div
                  className={`rounded-lg border px-2 py-1.5 flex items-center justify-center gap-1 ${
                    isDark ? 'bg-white/[0.05] border-white/10' : 'bg-slate-50 border-slate-200/80'
                  }`}
                >
                  
                  <span>เล่นต่อได้ทุกเครื่อง</span>
                </div>
              </div>
            </div>

            {/* Divider */}
            <div className="relative flex items-center py-1">
              <div className={`flex-1 border-t ${isDark ? 'border-white/10' : 'border-slate-200'}`} />
              <span className="px-3 text-[11px] font-bold text-slate-400">หรือ</span>
              <div className={`flex-1 border-t ${isDark ? 'border-white/10' : 'border-slate-200'}`} />
            </div>

            {/* Option 2: Guest Mode */}
            <div>
              <button
                type="button"
                onClick={enterAsGuest}
                className={`w-full py-3 px-4 rounded-xl border font-extrabold text-sm flex items-center justify-center gap-2.5 transition-all cursor-pointer active:scale-[0.99] ${
                  isDark
                    ? 'bg-white/[0.07] hover:bg-white/[0.12] border-white/15 text-white'
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-800'
                }`}
              >
                <UserRound className={`w-4 h-4 ${isDark ? 'text-slate-300' : 'text-slate-500'}`} />
                <span>เข้าเล่นแบบ Guest (ผู้เยี่ยมชม)</span>
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer
        className={`relative z-10 px-6 py-4 text-center text-[11px] flex items-center justify-center gap-2 ${
          isDark ? 'text-slate-500' : 'text-slate-500'
        }`}
      >
        
        <span>50 ลีกทั่วโลก • 6 ทวีป • ถ้วยทวีป & ฟุตบอลโลก</span>
      </footer>
    </div>
  );
}
