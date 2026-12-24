import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  CloudDownload,
  CloudUpload,
  LogOut,
  ShieldCheck,
  Trophy,
  X,
} from 'lucide-react';
import { useGame } from '../context/GameContext';
import PitchPathLogo from './ui/PitchPathLogo';

function GoogleLogoIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.29v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.94 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.95 6.72-4.95z"
      />
    </svg>
  );
}

export default function AuthModal() {
  const {
    authModalOpen,
    setAuthModalOpen,
    authUser,
    cloudSyncStatus,
    lastCloudSyncedAt,
    signInWithGoogle,
    signOutAccount,
    syncNow,
    restoreFromCloud,
  } = useGame();

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null); // { type: 'error' | 'success', text: string }

  if (!authModalOpen) return null;

  const handleClose = () => {
    setMessage(null);
    setAuthModalOpen(false);
  };

  const handleGoogleLogin = async () => {
    setBusy(true);
    setMessage(null);
    const res = await signInWithGoogle();
    if (!res?.ok) {
      setBusy(false);
      setMessage({
        type: 'error',
        text: res?.error || 'ไม่สามารถเชื่อมต่อ Google Sign-In ได้ กรุณาตรวจสอบการตั้งค่า Google Provider บน Supabase',
      });
    }
  };

  const handleManualSync = async () => {
    setBusy(true);
    setMessage(null);
    const res = await syncNow();
    setBusy(false);
    if (res?.ok) {
      setMessage({ type: 'success', text: 'ซิงก์ข้อมูลขึ้นเซิร์ฟเวอร์กลางและ Leaderboard เรียบร้อยแล้ว!' });
    } else {
      setMessage({ type: 'error', text: res?.error || res?.reason || 'ซิงก์ข้อมูลไม่สำเร็จ' });
    }
  };

  const handleRestore = async () => {
    setBusy(true);
    setMessage(null);
    const res = await restoreFromCloud();
    setBusy(false);
    if (res?.ok) {
      setMessage({ type: 'success', text: 'ดึงเซฟล่าสุดจาก Cloud กลับมาเรียบร้อยแล้ว!' });
    } else {
      setMessage({ type: 'error', text: res?.error || 'ไม่พบเซฟบน Cloud สำหรับบัญชีนี้' });
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    await signOutAccount();
    setBusy(false);
    setMessage({ type: 'success', text: 'ออกจากระบบเรียบร้อยแล้ว' });
  };

  const avatarUrl = authUser?.user_metadata?.avatar_url;
  const displayName =
    authUser?.user_metadata?.full_name || authUser?.user_metadata?.name || authUser?.email;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 animate-modal-backdrop"
      onClick={handleClose}
    >
      <div
        className="bg-white rounded-2xl border border-slate-200 max-w-md w-full overflow-hidden shadow-2xl animate-modal-pop"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="pitch-hero px-5 py-5 text-white border-b border-white/10 flex items-center justify-between gap-3">
          <PitchPathLogo size={36} subtitle="SHARED SERVER ACCOUNT" />
          <button
            type="button"
            onClick={handleClose}
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          {message && (
            <div
              className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold flex items-start gap-2 ${
                message.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {message.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              )}
              <span>{message.text}</span>
            </div>
          )}

          {authUser ? (
            /* Signed-in Google Cloud Account Panel */
            <div className="space-y-4">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 flex items-center gap-3.5">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    className="w-12 h-12 rounded-full border-2 border-emerald-500 object-cover shrink-0"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-emerald-600 text-white font-extrabold flex items-center justify-center text-lg shrink-0">
                    {(displayName || 'P')[0].toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-[10px] font-extrabold text-emerald-700">
                      <Cloud className="w-3.5 h-3.5" />
                      เชื่อมต่อ Google แล้ว
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                      {cloudSyncStatus === 'syncing' ? 'กำลังซิงก์...' : 'Online'}
                    </span>
                  </div>
                  <p className="text-sm font-extrabold text-slate-900 truncate mt-0.5">
                    {displayName}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">{authUser.email}</p>
                  {lastCloudSyncedAt && (
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      ซิงก์ล่าสุด: {new Date(lastCloudSyncedAt).toLocaleTimeString('th-TH')}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleManualSync}
                  className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CloudUpload className="w-4 h-4" />
                  <span>ซิงก์ขึ้นบอร์ดเลย</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleRestore}
                  className="py-2.5 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <CloudDownload className="w-4 h-4" />
                  <span>โหลดเซฟ Cloud</span>
                </button>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleSignOut}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-slate-700 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>ออกจากระบบ</span>
              </button>
            </div>
          ) : (
            /* Google Sign-In Screen */
            <div className="space-y-4">
              <div className="text-center space-y-1.5">
                <h3 className="text-lg font-extrabold text-slate-900">
                  เข้าสู่เซิร์ฟเวอร์กลางด้วย Google
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  เชื่อมต่อบัญชี Google เพียงคลิกเดียว เพื่อเซฟอาชีพขึ้น Cloud และแข่งอันดับกับผู้เล่นทุกคนบน Global Leaderboard
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-500 shrink-0" />
                  <span className="font-bold text-slate-700">ขึ้นบอร์ด Leaderboard</span>
                </div>
                <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-bold text-slate-700">Cloud Save ข้ามเครื่อง</span>
                </div>
              </div>

              <button
                type="button"
                disabled={busy}
                onClick={handleGoogleLogin}
                className="w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-900 text-sm font-extrabold inline-flex items-center justify-center gap-2.5 cursor-pointer"
              >
                <GoogleLogoIcon />
                <span>{busy ? 'กำลังพาไปหน้า Google...' : 'ดำเนินการต่อด้วย Google'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
