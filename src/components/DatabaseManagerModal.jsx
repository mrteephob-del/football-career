import { useState, useEffect, useRef } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  Download,
  FileJson,
  Globe,
  RotateCcw,
  Terminal,
  Upload,
  X,
} from 'lucide-react';
import {
  getActiveDatabase,
  getStorageEngineLabel,
  mergeCustomPack,
  saveCustomPack,
  resetCustomPack,
  exportActivePackJson,
  validateCustomPack,
} from '../data/databaseLoader';

const COUNTRY_FLAGS = {
  ENG: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
  ESP: '🇪🇸',
  GER: '🇩🇪',
  ITA: '🇮🇹',
  FRA: '🇫🇷',
  THA: '🇹🇭',
  JPN: '🇯🇵',
  KOR: '🇰🇷',
  KSA: '🇸🇦',
  BRA: '🇧🇷',
  ARG: '🇦🇷',
  USA: '🇺🇸',
  MEX: '🇲🇽',
  EGY: '🇪🇬',
  MAR: '🇲🇦',
  NZL: '🇳🇿',
};

const CLI_COMMANDS = [
  {
    id: 'batch',
    title: 'Mode 1 (ใหม่!): ดึงหลายลีก & หลาย Division จาก API-Football v3 รวมเป็นแพ็กเดียว',
    command:
      'API_FOOTBALL_KEY=your_api_key node scripts/importFootballPack.mjs --batch-world --region UEFA --season 2024 --out uefa-multidiv-pack.json',
  },
  {
    id: 'merge',
    title: 'Mode 2 (ใหม่!): รวมหลายไฟล์ JSON Pack เข้าด้วยกันเป็นฐานข้อมูลโลก',
    command:
      'node scripts/importFootballPack.mjs --merge epl-real-pack.json,championship-pack.json --out merged-world-pack.json',
  },
  {
    id: 'api',
    title: 'Mode 3: ดึงเฉพาะ 1 ลีก + ระบุ Division Tier จาก API-Football v3',
    command:
      'API_FOOTBALL_KEY=your_api_key node scripts/importFootballPack.mjs --api-football --league-id 40 --tier 2 --limit 24 --season 2024 --country ENG --out eng-tier2-pack.json',
  },
  {
    id: 'csv',
    title: 'Mode 4: นำเข้าจากไฟล์ Kaggle EA FC / Transfermarkt CSV',
    command:
      'node scripts/importFootballPack.mjs --csv players.csv --country ENG --tier 1 --league "Premier League" --out my-epl-pack.json',
  },
];

/**
 * Thai Minimalist Database Pack Manager Modal.
 * Props: { isOpen, onClose, onPackChanged }
 */
export default function DatabaseManagerModal({ isOpen, onClose, onPackChanged }) {
  const [activeDb, setActiveDb] = useState(() => getActiveDatabase());
  const [pendingPack, setPendingPack] = useState(null);
  const [validationResult, setValidationResult] = useState(null);
  const [statusBanner, setStatusBanner] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [cliOpen, setCliOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  const fileInputRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      setActiveDb(getActiveDatabase());
      setPendingPack(null);
      setValidationResult(null);
      setStatusBanner(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const playableCountries = (activeDb?.countries || []).filter((c) => c.playable);
  const totalLeagues = activeDb?.leagues?.length || 0;
  const totalClubs = activeDb?.clubs?.length || 0;

  const inspectFile = async (file) => {
    if (!file) return;
    setStatusBanner(null);

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const check = validateCustomPack(parsed);
      setValidationResult(check);
      if (check.valid) {
        setPendingPack({ fileName: file.name, data: parsed });
      } else {
        setPendingPack(null);
      }
    } catch {
      setPendingPack(null);
      setValidationResult({
        valid: false,
        errors: ['ไม่สามารถอ่านไฟล์ JSON ได้ กรุณาตรวจสอบรูปแบบไฟล์ให้ถูกต้อง (.json)'],
        summary: null,
      });
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) inspectFile(file);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) inspectFile(file);
  };

  const handleApplyPack = (mode = 'MERGE') => {
    if (!pendingPack?.data) return;
    const res =
      mode === 'MERGE' ? mergeCustomPack(pendingPack.data) : saveCustomPack(pendingPack.data);
    if (res?.ok) {
      const updated = getActiveDatabase();
      setActiveDb(updated);
      setPendingPack(null);
      setValidationResult(null);
      setStatusBanner({
        type: 'SUCCESS',
        message:
          mode === 'MERGE'
            ? `ผสานชุดข้อมูลเข้ากับฐานข้อมูลโลกเรียบร้อย! (เก็บใน ${getStorageEngineLabel()})`
            : `ใช้งานชุดข้อมูล "${res.meta?.name || updated.meta?.name}" เรียบร้อยแล้ว!`,
      });
      if (typeof onPackChanged === 'function') {
        onPackChanged(updated);
      }
    } else {
      setValidationResult({
        valid: false,
        errors: res?.errors || ['เกิดข้อผิดพลาดระหว่างบันทึกชุดข้อมูล'],
        summary: null,
      });
    }
  };

  const handleResetDefault = () => {
    resetCustomPack();
    const updated = getActiveDatabase();
    setActiveDb(updated);
    setPendingPack(null);
    setValidationResult(null);
    setStatusBanner({
      type: 'INFO',
      message: 'รีเซ็ตกลับเป็นชุดข้อมูลมาตรฐาน European Pro Pack เรียบร้อยแล้ว',
    });
    if (typeof onPackChanged === 'function') {
      onPackChanged(updated);
    }
  };

  const handleExportCurrent = () => {
    try {
      const jsonStr = exportActivePackJson();
      const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'pitchpath-database-pack.json';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setStatusBanner({
        type: 'SUCCESS',
        message: 'ดาวน์โหลดไฟล์ pitchpath-database-pack.json สำเร็จแล้ว',
      });
    } catch {
      setStatusBanner({
        type: 'ERROR',
        message: 'ไม่สามารถส่งออกไฟล์ JSON ได้ในขณะนี้',
      });
    }
  };

  const handleCopyCommand = async (id, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="db-manager-title"
    >
      <div className="w-full max-w-2xl bg-white rounded-2xl border border-slate-200/90 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="bg-[#0F172A] text-white px-5 py-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="db-manager-title"
                className="text-base sm:text-lg font-extrabold leading-tight truncate"
              >
                จัดการฐานข้อมูลลีก & สโมสร (Database Manager)
              </h2>
              <p className="text-xs text-slate-400 truncate mt-0.5">
                นำเข้า Custom Data Pack ลีกยุโรป ชื่อนักเตะ และโลโก้สโมสรจริง (.json)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าต่าง"
            className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 sm:p-6 space-y-5 overflow-y-auto bg-[#FAF9F6]">
          {/* Status Notification */}
          {statusBanner && (
            <div
              className={`rounded-xl border p-3.5 flex items-center gap-2.5 text-xs sm:text-sm font-semibold ${
                statusBanner.type === 'ERROR'
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : statusBanner.type === 'INFO'
                    ? 'bg-sky-50 border-sky-200 text-sky-900'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-900'
              }`}
            >
              {statusBanner.type === 'ERROR' ? (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              )}
              <span>{statusBanner.message}</span>
            </div>
          )}

          {/* 1. Active Pack Summary Card */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                      activeDb?.isCustom
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    }`}
                  >
                    {activeDb?.isCustom ? 'Custom Pack' : 'Built-in Default'}
                  </span>
                  {activeDb?.meta?.version && (
                    <span className="font-stat text-[11px] font-semibold text-slate-400">
                      v{activeDb.meta.version}
                    </span>
                  )}
                </div>
                <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                  {activeDb?.meta?.name || 'European Pro Pack'}
                </h3>
              </div>

              {activeDb?.isCustom && (
                <button
                  type="button"
                  onClick={handleResetDefault}
                  className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>รีเซ็ตเป็นแพ็กมาตรฐาน</span>
                </button>
              )}
            </div>

            {/* Playable Countries Pills */}
            <div className="flex flex-wrap gap-1.5">
              {playableCountries.map((country) => (
                <span
                  key={country.id}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/80 text-slate-700"
                >
                  <span>{COUNTRY_FLAGS[country.id] || '🌍'}</span>
                  <span>{country.name}</span>
                  <span className="font-stat text-[10px] font-bold text-slate-400">
                    ({country.id} • {country.currency_symbol})
                  </span>
                </span>
              ))}
            </div>

            {/* Counts */}
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
                <p className="text-[10px] font-semibold text-slate-400">ประเทศที่เล่นได้</p>
                <p className="font-stat font-extrabold text-lg text-slate-900 mt-0.5">
                  {playableCountries.length}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
                <p className="text-[10px] font-semibold text-slate-400">ลีกทั้งหมด</p>
                <p className="font-stat font-extrabold text-lg text-slate-900 mt-0.5">
                  {totalLeagues}
                </p>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 p-2.5">
                <p className="text-[10px] font-semibold text-slate-400">สโมสรทั้งหมด</p>
                <p className="font-stat font-extrabold text-lg text-emerald-700 mt-0.5">
                  {totalClubs}
                </p>
              </div>
            </div>
          </section>

          {/* 2. Upload / Import Custom JSON Pack */}
          <section className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs space-y-3.5">
            <div className="flex items-center gap-2">
              <Upload className="w-4 h-4 text-[#059669]" />
              <h3 className="text-sm font-extrabold text-slate-900">
                นำเข้าชุดข้อมูลกำหนดเอง (Import Custom .json Pack)
              </h3>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`rounded-xl border-2 border-dashed p-5 text-center transition-all cursor-pointer ${
                isDragging
                  ? 'border-[#059669] bg-emerald-50/60'
                  : 'border-slate-300 bg-slate-50/70 hover:border-[#059669] hover:bg-emerald-50/20'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
              <FileJson className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
              <p className="text-xs sm:text-sm font-bold text-slate-800">
                คลิกเพื่อเลือกไฟล์ .json หรือลากไฟล์มาวางที่นี่
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                รองรับไฟล์จากสคริปต์ importFootballPack.mjs หรือไฟล์ที่แก้ไขจาก Template
              </p>
            </div>

            {/* Validation Error List */}
            {validationResult && !validationResult.valid && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-extrabold text-rose-800">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>ไฟล์ไม่ผ่านการตรวจสอบโครงสร้าง (Validation Failed)</span>
                </div>
                <ul className="list-disc list-inside text-xs text-rose-700 space-y-1 pl-1">
                  {(validationResult.errors || []).map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Valid Preview + Confirm Apply */}
            {validationResult?.valid && pendingPack && (
              <div className="rounded-xl bg-emerald-50/80 border border-emerald-200 p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs sm:text-sm font-extrabold text-emerald-950">
                        ตรวจสอบผ่าน! พร้อมนำเข้า:{' '}
                        {pendingPack.data.meta?.name || pendingPack.fileName}
                      </p>
                      <p className="text-[11px] text-emerald-800 mt-0.5 font-stat">
                        ประเทศ:{' '}
                        {validationResult.summary?.playableCountries ??
                          pendingPack.data.countries?.length ??
                          0}{' '}
                        • ลีก:{' '}
                        {validationResult.summary?.leagues ??
                          pendingPack.data.leagues?.length ??
                          0}{' '}
                        • สโมสร:{' '}
                        {validationResult.summary?.clubs ??
                          pendingPack.data.clubs?.length ??
                          0}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPendingPack(null);
                      setValidationResult(null);
                    }}
                    className="text-xs font-semibold text-emerald-700 hover:underline cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleApplyPack('MERGE')}
                    className="w-full inline-flex items-center justify-center gap-2 bg-[#059669] hover:bg-[#047857] text-white font-bold text-xs py-2.5 px-4 rounded-xl shadow-xs transition-colors cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>ผสานเข้าฐานข้อมูลโลก (Merge — แนะนำ)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyPack('REPLACE')}
                    className="w-full inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-2.5 px-4 rounded-xl shadow-xs transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>แทนที่ฐานข้อมูลทั้งหมด (Replace)</span>
                  </button>
                </div>
                <p className="text-[11px] text-emerald-800">
                  ระบบจัดเก็บ: <strong>IndexedDB</strong> (รองรับไฟล์ขนาดใหญ่หลายพันสโมสรโดยไม่ติดลิมิต 5MB)
                </p>
              </div>
            )}

            {/* Export & Template Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleExportCurrent}
                className="inline-flex items-center justify-center gap-2 py-2.5 px-3.5 rounded-xl border border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 text-xs font-bold text-slate-800 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-emerald-600" />
                <span>ส่งออกชุดข้อมูลปัจจุบัน (.json)</span>
              </button>

              <a
                href="/sample-europe-pack.json"
                download="sample-europe-pack.json"
                className="inline-flex items-center justify-center gap-2 py-2.5 px-3.5 rounded-xl border border-slate-200 bg-white hover:border-emerald-400 hover:bg-emerald-50/40 text-xs font-bold text-emerald-800 transition-colors"
              >
                <Globe className="w-3.5 h-3.5 text-emerald-600" />
                <span>ดาวน์โหลดไฟล์ตัวอย่างยุโรป (Template)</span>
              </a>
            </div>
          </section>

          {/* 3. CLI Quick-Start Accordion */}
          <section className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-2xs">
            <button
              type="button"
              onClick={() => setCliOpen((prev) => !prev)}
              className="w-full px-4 py-3.5 sm:px-5 flex items-center justify-between gap-2 text-left hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Terminal className="w-4 h-4 text-slate-700" />
                <span className="text-xs sm:text-sm font-extrabold text-slate-900">
                  คู่มือ CLI ดึงข้อมูลจริง (Kaggle EA FC CSV & API-Football v3)
                </span>
              </div>
              {cliOpen ? (
                <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
              )}
            </button>

            {cliOpen && (
              <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-1 border-t border-slate-100 space-y-3.5">
                <p className="text-xs text-slate-600 leading-relaxed">
                  รันคำสั่งด้านล่างใน Terminal เพื่อสร้างไฟล์ <code>.json</code>{' '}
                  จากฐานข้อมูลนักเตะจริงหรือซิงก์โลโก้สโมสรจริง แล้วอัปโหลดในช่องด้านบน:
                </p>

                {CLI_COMMANDS.map((item) => (
                  <div key={item.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-700">
                        {item.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyCommand(item.id, item.command)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                      >
                        {copiedId === item.id ? (
                          <>
                            <Check className="w-3 h-3" />
                            <span>คัดลอกแล้ว!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>คัดลอก</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="rounded-xl bg-[#0F172A] text-emerald-300 text-[11px] font-mono p-3 overflow-x-auto leading-relaxed">
                      {item.command}
                    </pre>
                  </div>
                ))}

                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[11px] font-bold text-slate-500 mr-1">
                    API-Football League IDs:
                  </span>
                  {[
                    '39 Premier League',
                    '140 La Liga',
                    '78 Bundesliga',
                    '135 Serie A',
                    '296 Thai League',
                  ].map((tag) => (
                    <span
                      key={tag}
                      className="font-stat text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
