/**
 * Maps PitchPath trophy objects (from awardsEngine, continentalCupEngine, worldCupEngine)
 * to extracted, meshopt-compressed 3D .glb files in /public/models/trophies/.
 */

export const TROPHY_3D_MODELS = {
  UCL: '/models/trophies/ucl.glb',
  ACL: '/models/trophies/acl.glb',
  LIBERTADORES: '/models/trophies/copa-libertadores.glb',
  CONCACAF: '/models/trophies/concacaf.glb',
  CAF_CL: '/models/trophies/caf-cl.glb',
  OFC_CL: '/models/trophies/ofc-cl.glb',
  PREMIER_LEAGUE: '/models/trophies/premier-league.glb',
  LA_LIGA: '/models/trophies/la-liga.glb',
  SERIE_A: '/models/trophies/serie-a.glb',
  BUNDESLIGA: '/models/trophies/bundesliga.glb',
  LIGUE_1: '/models/trophies/ligue-1.glb',
  THAI_LEAGUE: '/models/trophies/thai-league.glb',
  J1_LEAGUE: '/models/trophies/j1-league.glb',
  K_LEAGUE: '/models/trophies/k-league.glb',
  SAUDI_PRO: '/models/trophies/saudi-pro-league.glb',
  BRASILEIRAO: '/models/trophies/brasileirao.glb',
  ARGENTINA_PRIMERA: '/models/trophies/argentina-primera.glb',
  MLS: '/models/trophies/mls.glb',
  LIGA_MX: '/models/trophies/liga-mx.glb',
  EGYPT_PREMIER: '/models/trophies/egypt-premier.glb',
  MOROCCO_BOTOLA: '/models/trophies/morocco-botola.glb',
  WORLD_CUP: '/models/trophies/world-cup.glb',
  CLUB_WORLD_CUP: '/models/trophies/club-world-cup.glb',
  DOMESTIC_CUP: '/models/trophies/domestic-cup.glb',
  YOUTH_CUP: '/models/trophies/youth-cup.glb',
  CHAMPIONSHIP: '/models/trophies/championship.glb',
};

/**
 * Resolves the best matching 3D .glb model URL for a given trophy item.
 * Returns null for individual awards (which use bespoke metallic sculptures).
 */
export function resolveTrophyModelUrl(item, category = 'club') {
  if (!item) return null;

  const code = String(item.code || item.id || '').toUpperCase();
  const title = String(item.title || item.name || '').toLowerCase();
  const club = String(item.clubName || '').toLowerCase();
  const combined = `${code} ${title} ${club}`;

  // Individual awards keep their dedicated bespoke sculptures (Ballon d'Or, Golden Boot, etc.)
  if (category === 'individual') {
    return null;
  }

  // International / World Cup
  if (
    category === 'international' ||
    combined.includes('world_cup') ||
    combined.includes('world cup') ||
    combined.includes('ฟุตบอลโลก')
  ) {
    return TROPHY_3D_MODELS.WORLD_CUP;
  }

  // Continental Cups
  if (code.includes('UCL') || combined.includes('champions league') || combined.includes('ยูฟ่า')) {
    if (combined.includes('afc') || combined.includes('เอเชีย')) return TROPHY_3D_MODELS.ACL;
    if (combined.includes('caf') || combined.includes('แอฟริกา')) return TROPHY_3D_MODELS.CAF_CL;
    if (combined.includes('ofc') || combined.includes('โอเชียเนีย')) return TROPHY_3D_MODELS.OFC_CL;
    return TROPHY_3D_MODELS.UCL;
  }
  if (code.includes('ACL') || combined.includes('afc champions')) return TROPHY_3D_MODELS.ACL;
  if (code.includes('LIBERTADORES') || combined.includes('libertadores')) return TROPHY_3D_MODELS.LIBERTADORES;
  if (code.includes('CONCACAF') || combined.includes('concacaf')) return TROPHY_3D_MODELS.CONCACAF;
  if (code.includes('CAF') || combined.includes('caf')) return TROPHY_3D_MODELS.CAF_CL;
  if (code.includes('OFC') || combined.includes('ofc')) return TROPHY_3D_MODELS.OFC_CL;

  // Youth leagues & Youth cups
  if (
    combined.includes('เยาวชน') ||
    combined.includes('youth') ||
    combined.includes('u18') ||
    combined.includes('u19') ||
    combined.includes('u17') ||
    combined.includes('dhj')
  ) {
    return TROPHY_3D_MODELS.YOUTH_CUP;
  }

  // Domestic Cups
  if (code.includes('DOMESTIC_CUP') || combined.includes('ฟุตบอลถ้วย') || combined.includes('fa cup')) {
    return TROPHY_3D_MODELS.DOMESTIC_CUP;
  }

  // Specific National Leagues
  if (combined.includes('premier') || combined.includes('พรีเมียร์ลีก') || combined.includes('(epl)') || combined.includes('(pl)')) {
    return TROPHY_3D_MODELS.PREMIER_LEAGUE;
  }
  if (combined.includes('la liga') || combined.includes('laliga') || combined.includes('ลาลีกา')) {
    return TROPHY_3D_MODELS.LA_LIGA;
  }
  if (combined.includes('serie a') || combined.includes('กัลโช่')) {
    return TROPHY_3D_MODELS.SERIE_A;
  }
  if (combined.includes('bundesliga') || combined.includes('บุนเดสลีกา')) {
    return TROPHY_3D_MODELS.BUNDESLIGA;
  }
  if (combined.includes('ligue 1') || combined.includes('ลีกเอิง')) {
    return TROPHY_3D_MODELS.LIGUE_1;
  }
  if (combined.includes('thai') || combined.includes('ไทยลีก') || combined.includes('(t1)')) {
    return TROPHY_3D_MODELS.THAI_LEAGUE;
  }
  if (combined.includes('j1') || combined.includes('เจลีก') || combined.includes('j-league')) {
    return TROPHY_3D_MODELS.J1_LEAGUE;
  }
  if (combined.includes('k league') || combined.includes('เคลีก') || combined.includes('(k1)')) {
    return TROPHY_3D_MODELS.K_LEAGUE;
  }
  if (combined.includes('saudi') || combined.includes('ซาอุ') || combined.includes('(spl)')) {
    return TROPHY_3D_MODELS.SAUDI_PRO;
  }
  if (combined.includes('brasil') || combined.includes('บราซิล')) {
    return TROPHY_3D_MODELS.BRASILEIRAO;
  }
  if (combined.includes('argentina') || combined.includes('อาร์เจนตินา')) {
    return TROPHY_3D_MODELS.ARGENTINA_PRIMERA;
  }
  if (combined.includes('mls')) {
    return TROPHY_3D_MODELS.MLS;
  }
  if (combined.includes('liga mx') || combined.includes('เม็กซิโก')) {
    return TROPHY_3D_MODELS.LIGA_MX;
  }
  if (combined.includes('egypt') || combined.includes('อียิปต์')) {
    return TROPHY_3D_MODELS.EGYPT_PREMIER;
  }
  if (combined.includes('morocco') || combined.includes('โมร็อกโก')) {
    return TROPHY_3D_MODELS.MOROCCO_BOTOLA;
  }
  if (
    combined.includes('championship') ||
    combined.includes('division 2') ||
    combined.includes('division 3') ||
    combined.includes('ลีกรอง')
  ) {
    return TROPHY_3D_MODELS.CHAMPIONSHIP;
  }

  // Fallback for any other club trophy
  return TROPHY_3D_MODELS.DOMESTIC_CUP;
}
