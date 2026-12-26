import { Dices } from 'lucide-react';
import PlayerAvatar, {
  ACCESSORIES,
  EXPRESSIONS,
  FACIAL_HAIR,
  HAIR_COLORS,
  HAIR_STYLES,
  SKIN_TONES,
  generateRandomAvatar,
} from './PlayerAvatar';
import { playClick } from '../../lib/soundEngine';

/**
 * Reusable Interactive Footballer Appearance Customizer.
 * Used in YouthCreation (Step 1) and in PlayerProfile (Mid-career Barber/Style modal).
 */
export default function AvatarCustomizer({
  value,
  onChange,
  club = null,
  seedName = 'Player',
  compact = false,
}) {
  const update = (key, val) => {
    playClick();
    onChange({ ...value, [key]: val });
  };

  const handleRandomize = () => {
    playClick();
    onChange(generateRandomAvatar());
  };

  return (
    <div className={`grid grid-cols-1 ${compact ? 'sm:grid-cols-12' : 'md:grid-cols-12'} gap-4 items-start`}>
      {/* Left: Live Portrait Stage */}
      <div className={`${compact ? 'sm:col-span-4' : 'md:col-span-4'} flex flex-col items-center gap-3 rounded-2xl bg-slate-900/95 border border-slate-700/80 p-4 text-center`}>
        <PlayerAvatar
          avatar={value}
          seedName={seedName}
          club={club}
          size={compact ? 112 : 132}
          rounded="rounded-2xl"
        />
        <button
          type="button"
          onClick={handleRandomize}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-extrabold text-white transition-colors cursor-pointer"
        >
          
          <span>สุ่มหน้าตา</span>
        </button>
      </div>

      {/* Right: Selector Controls */}
      <div className={`${compact ? 'sm:col-span-8' : 'md:col-span-8'} space-y-3`}>
        {/* Skin Tone + Hair Color Swatches */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <p className="text-[11px] font-extrabold text-slate-600 mb-1.5">สีผิว</p>
            <div className="flex flex-wrap items-center gap-1.5">
              {SKIN_TONES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  title={s.label}
                  onClick={() => update('skin', s.id)}
                  className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                    value.skin === s.id
                      ? 'border-emerald-500 scale-110 ring-2 ring-emerald-400/40'
                      : 'border-slate-300 hover:scale-105'
                  }`}
                  style={{ backgroundColor: s.base }}
                />
              ))}
            </div>
          </div>

          <div>
            <p className="text-[11px] font-extrabold text-slate-600 mb-1.5">สีผม</p>
            <div className="flex flex-wrap items-center gap-1.5">
              {HAIR_COLORS.map((h) => (
                <button
                  key={h.id}
                  type="button"
                  title={h.label}
                  onClick={() => update('hairColor', h.id)}
                  className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                    value.hairColor === h.id
                      ? 'border-emerald-500 scale-110 ring-2 ring-emerald-400/40'
                      : 'border-slate-300 hover:scale-105'
                  }`}
                  style={{ backgroundColor: h.hex }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Hair Style */}
        <div>
          <p className="text-[11px] font-extrabold text-slate-600 mb-1.5">ทรงผม</p>
          <div className="flex flex-wrap gap-1.5">
            {HAIR_STYLES.map((hs) => (
              <button
                key={hs.id}
                type="button"
                onClick={() => update('hairStyle', hs.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                  value.hairStyle === hs.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-400'
                }`}
              >
                {hs.label}
              </button>
            ))}
          </div>
        </div>

        {/* Facial Hair + Expression + Accessory */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <p className="text-[11px] font-extrabold text-slate-600 mb-1.5">หนวดเครา</p>
            <div className="flex flex-wrap gap-1.5">
              {FACIAL_HAIR.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => update('facialHair', f.id)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                    value.facialHair === f.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-400'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-[11px] font-extrabold text-slate-600 mb-1.5">แววตา & ไอเทม</p>
            <div className="flex flex-wrap gap-1.5">
              {EXPRESSIONS.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => update('expression', ex.id)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                    value.expression === ex.id
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-400'
                  }`}
                >
                  {ex.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              {ACCESSORIES.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => update('accessory', acc.id)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                    value.accessory === acc.id
                      ? 'bg-amber-500 text-slate-950 border-amber-500'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-emerald-400'
                  }`}
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
