/**
 * Pure functions for Post-Match Media & Mixed Zone Interviews (Phase 2 Pack A).
 * Triggered after standout performances, big scorelines, or red cards.
 */

export const INTERVIEW_CHOICE_IDS = {
  TEAM_FIRST: 'TEAM_FIRST',
  CONFIDENT: 'CONFIDENT',
  BLUNT: 'BLUNT',
};

/**
 * Determines whether a post-match Mixed Zone press interview should trigger.
 * Restricted strictly to First Team (senior) matches only.
 * Triggers on MOTM, brace/hat-trick, heavy scoreline, red card, poor form (<= 5.8),
 * standout rating (>= 7.7), or notable goal/assist contribution (55% chance).
 */
export function shouldTriggerInterview(matchSummary) {
  if (!matchSummary || matchSummary.played === false || matchSummary.isFirstTeam === false) {
    return false;
  }

  const isMotm = Boolean(matchSummary.isMotm);
  const goals = matchSummary.goals ?? 0;
  const assists = matchSummary.assists ?? 0;
  const goalDiff = matchSummary.goalDiff ?? 0;
  const rating = matchSummary.rating ?? 6.5;
  const redCard = Boolean(matchSummary.redCard);

  if (isMotm || goals >= 2 || Math.abs(goalDiff) >= 3 || redCard || rating <= 5.8 || rating >= 7.7) {
    return true;
  }

  if (goals >= 1 || assists >= 1) {
    return Math.random() < 0.55;
  }

  return Math.random() < 0.25;
}

/**
 * Generates a contextual Thai Mixed Zone interview question with 3 distinct answer choices
 * (`TEAM_FIRST`, `CONFIDENT`, `BLUNT`).
 */
export function generateInterviewEvent(player, fixture, matchSummary = {}) {
  const playerName = player?.name || 'นักเตะ';
  const clubShort = fixture?.isHome
    ? fixture?.homeClub?.short_name || 'ทีม'
    : fixture?.awayClub?.short_name || 'ทีม';
  const oppName = fixture?.opponentClub?.name || 'คู่แข่ง';
  const oppShort = fixture?.opponentClub?.short_name || 'คู่แข่ง';

  const homeScore = matchSummary.homeScore ?? 0;
  const awayScore = matchSummary.awayScore ?? 0;
  const scoreText = `${homeScore}-${awayScore}`;
  const goals = matchSummary.goals ?? 0;
  const assists = matchSummary.assists ?? 0;
  const goalDiff = matchSummary.goalDiff ?? 0;
  const rating = typeof matchSummary.rating === 'number' ? matchSummary.rating.toFixed(1) : '7.0';
  const redCard = Boolean(matchSummary.redCard);
  const isMotm = Boolean(matchSummary.isMotm);

  // Scenario 1: Red Card
  if (redCard) {
    return {
      id: `MEDIA_RED_${fixture?.round ?? 0}_${Date.now()}`,
      scenario: 'RED_CARD',
      journalist: 'ผู้สื่อข่าวสยามฟุตบอล • Mixed Zone',
      badgeLabel: '🟥 สัมภาษณ์ด่วนหลังใบแดง',
      question: `คุณ${playerName} จังหวะใบแดงวันนี้ทำให้ ${clubShort} ต้องเล่นด้วยผู้เล่นน้อยกว่าจนจบสกอร์ ${scoreText} กับ ${oppShort} คุณอยากพูดอะไรกับโค้ชและแฟนบอลไหมครับ?`,
      choices: [
        {
          id: INTERVIEW_CHOICE_IDS.TEAM_FIRST,
          toneLabel: 'ถ่อมตัว / ยอมรับผิดเพื่อทีม',
          label: '“ผมต้องขอโทษโค้ช เพื่อนร่วมทีม และแฟนบอลทุกคนครับ เป็นความผิดพลาดของผมเอง และจะนำมาปรับปรุงวินัยให้ดีกว่าเดิม”',
          trustDelta: 3,
          chemistryDelta: 4,
          hypeDelta: 1,
          moraleDelta: 2,
          headline: `“${playerName}” ออกโรงขอโทษแฟนบอล ${clubShort} หลังโดนไล่ออก ยันพร้อมแก้ไขวินัย`,
          reactionText: 'โค้ชและรุ่นพี่ในห้องแต่งตัวชื่นชมความรับผิดชอบของคุณ ช่วยลดแรงตึงเครียดหลังเกมได้มาก',
        },
        {
          id: INTERVIEW_CHOICE_IDS.CONFIDENT,
          toneLabel: 'มั่นใจ / ยืนยันสไตล์ดุดัน',
          label: '“ฟุตบอลต้องสู้ทุกจังหวะครับ ผมทุ่มเทเต็มร้อยเพื่อตราสโมสร พ้นโทษแบนเมื่อไรผมจะกลับมาแกร่งกว่าเดิมแน่นอน”',
          trustDelta: -1,
          chemistryDelta: 1,
          hypeDelta: 5,
          moraleDelta: 4,
          headline: `แข้งใจเด็ด! “${playerName}” ลั่นไม่เสียใจที่สู้สุดตัว พร้อมคัมแบ็กให้ ${clubShort}`,
          reactionText: 'แฟนบอลสายฮาร์ดคอร์ชอบความห้าวของคุณและพูดถึงในโซเชียล แต่โค้ชแอบกังวลเรื่องอารมณ์ในสนาม',
        },
        {
          id: INTERVIEW_CHOICE_IDS.BLUNT,
          toneLabel: 'พูดตรง / วิจารณ์ผู้ตัดสิน',
          label: '“ผมคิดว่าใบแดงมันรุนแรงเกินไปมากครับ จังหวะนั้นผมเข้าบอลก่อนแท้ๆ ผู้ตัดสินควรดูเกมให้ละเอียดกว่านี้”',
          trustDelta: -4,
          chemistryDelta: -2,
          hypeDelta: 6,
          moraleDelta: 1,
          headline: `เดือดหลังเกม! “${playerName}” จวกเปาแจกแดงเกินเหตุเกมดวล ${oppShort}`,
          reactionText: 'คำให้สัมภาษณ์กลายเป็นพาดหัวไวรัลทันที แต่สโมสรไม่พอใจที่อาจโดนสมาคมฯ เพ่งเล็ง',
        },
      ],
    };
  }

  // Scenario 2: Brace or Hat-trick (goals >= 2)
  if (goals >= 2) {
    const goalPhrase = goals >= 3 ? `แฮตทริก ${goals} ประตู` : `เหมาคนเดียว ${goals} ประตู`;
    return {
      id: `MEDIA_GOALS_${fixture?.round ?? 0}_${Date.now()}`,
      scenario: goals >= 3 ? 'HATTRICK' : 'BRACE',
      journalist: 'ผู้สื่อข่าวภาคสนาม • Mixed Zone',
      badgeLabel: goals >= 3 ? '🔥 สัมภาษณ์ฮีโร่แฮตทริก' : '⚽ สัมภาษณ์ดาวยิงประจำเกม',
      question: `ฟอร์มระเบิดมากครับคุณ${playerName}! วันนี้${goalPhrase} (เรตติ้ง ${rating}) ช่วยให้เกมกับ ${oppName} จบลงที่ ${scoreText} อะไรคือเคล็ดลับความคมในนัดนี้?`,
      choices: [
        {
          id: INTERVIEW_CHOICE_IDS.TEAM_FIRST,
          toneLabel: 'ถ่อมตัว / ยกเครดิตให้ทีม',
          label: '“ต้องยกเครดิตให้เพื่อนร่วมทีมและแท็คติกของโค้ชทั้งหมดครับ ผมแค่ทำหน้าที่จบสกอร์ในจังหวะที่ทุกคนช่วยกันสร้างขึ้นมา”',
          trustDelta: 4,
          chemistryDelta: 5,
          hypeDelta: 2,
          moraleDelta: 3,
          headline: `ถ่อมตัวแต่คมกริบ! “${playerName}” กด ${goals} ตุง ยกเครดิตให้ระบบทีม ${clubShort}`,
          reactionText: 'บรรยากาศในห้องแต่งตัวสุดยอดมาก เพื่อนร่วมทีมและโค้ชต่างประทับใจในความเป็นมืออาชีพของคุณ',
        },
        {
          id: INTERVIEW_CHOICE_IDS.CONFIDENT,
          toneLabel: 'มั่นใจ / สร้างกระแส',
          label: '“ผมซ้อมจบสกอร์หนักทุกสัปดาห์และมั่นใจว่าถ้ามีโอกาส ผมไม่พลาดแน่ นี่แค่จุดเริ่มต้นของฤดูกาลนี้ครับ!”',
          trustDelta: 1,
          chemistryDelta: 0,
          hypeDelta: 7,
          moraleDelta: 5,
          headline: `จับตาให้ดี! “${playerName}” ซัด ${goals} ลูก ลั่นนี่แค่จุดเริ่มต้นของฟอร์มโหด`,
          reactionText: 'สื่อกีฬาและเพจฟุตบอลแห่แชร์คำพูดของคุณ กระแสความนิยมและสายตาแมวมองพุ่งขึ้นทันที!',
        },
        {
          id: INTERVIEW_CHOICE_IDS.BLUNT,
          toneLabel: 'พูดตรง / ท้าทายคู่แข่ง',
          label: '“แนวรับของคู่แข่งเปิดพื้นที่ให้ผมเยอะเกินไปครับ เอาจริงๆ วันนี้ผมควรยิงได้มากกว่านี้ด้วยซ้ำ”',
          trustDelta: -2,
          chemistryDelta: -3,
          hypeDelta: 6,
          moraleDelta: 2,
          headline: `ปากแจ๋วแต่ของจริง! “${playerName}” ชี้แนวรับ ${oppShort} หลวมเองหลังเหมา ${goals} ตุง`,
          reactionText: 'กลายเป็นดราม่าเดือดในโลกออนไลน์ ชื่อของคุณติดเทรนด์แต่โค้ชเตือนว่าอย่าประมาทคู่แข่ง',
        },
      ],
    };
  }

  // Scenario 3: Man of the Match
  if (isMotm) {
    const contribText =
      goals > 0 || assists > 0 ? ` (${goals} ประตู ${assists} แอสซิสต์)` : '';
    return {
      id: `MEDIA_MOTM_${fixture?.round ?? 0}_${Date.now()}`,
      scenario: 'MOTM',
      journalist: 'ผู้สื่อข่าวสยามฟุตบอล • Mixed Zone',
      badgeLabel: '⭐ สัมภาษณ์ Man of the Match',
      question: `ยินดีกับรางวัล Man of the Match เรตติ้ง ${rating}${contribText} ในเกมพบ ${oppName} ครับ! คุณรู้สึกอย่างไรกับการถูกยกให้เป็นผู้เล่นยอดเยี่ยมในวันนี้?`,
      choices: [
        {
          id: INTERVIEW_CHOICE_IDS.TEAM_FIRST,
          toneLabel: 'ถ่อมตัว / ยกเครดิตให้ทีม',
          label: '“รางวัลนี้เป็นของทุกคนในทีมครับ ถ้าไม่มีเพื่อนช่วยวิ่งช่วยซ้อน ผมคงเล่นได้ไม่ดีขนาดนี้ ผมจะโฟกัสนัดต่อไปทันที”',
          trustDelta: 3,
          chemistryDelta: 4,
          hypeDelta: 2,
          moraleDelta: 3,
          headline: `แข้งหัวใจทีม! “${playerName}” ซิว MOTM เกมดวล ${oppShort} มอบรางวัลให้เพื่อนทุกคน`,
          reactionText: 'โค้ชพยักหน้าด้วยความพอใจและชมคุณต่อหน้าสื่อว่ามีทัศนคติระดับนักเตะอาชีพ',
        },
        {
          id: INTERVIEW_CHOICE_IDS.CONFIDENT,
          toneLabel: 'มั่นใจ / โชว์ความทะเยอทะยาน',
          label: '“ผมรู้ศักยภาพตัวเองดีครับ เมื่อโค้ชให้ความเชื่อใจ ผมก็พร้อมแบกเกมใหญ่และพิสูจน์ว่าผมคู่ควรกับระดับที่สูงขึ้น”',
          trustDelta: 0,
          chemistryDelta: 0,
          hypeDelta: 6,
          moraleDelta: 5,
          headline: `ดาวรุ่งพุ่งแรง! “${playerName}” โชว์ฟอร์ม MOTM ลั่นพร้อมก้าวสู่เวทีที่ใหญ่กว่า`,
          reactionText: 'ความมั่นใจของคุณจุดกระแสในหมู่แฟนบอลและเริ่มมีเสียงพูดถึงโอกาสก้าวขึ้นชุดใหญ่/ทีมชาติ',
        },
        {
          id: INTERVIEW_CHOICE_IDS.BLUNT,
          toneLabel: 'พูดตรง / วิจารณ์มาตรฐานทีม',
          label: '“ส่วนตัวผมพอใจฟอร์มตัวเองครับ แต่บางช่วงทีมเรายังเสียบอลง่ายเกินไป ถ้าอยากลุ้นแชมป์ทุกคนต้องตื่นตัวกว่านี้”',
          trustDelta: -3,
          chemistryDelta: -4,
          hypeDelta: 5,
          moraleDelta: 1,
          headline: `เด็ดขาดเกินวัย! “${playerName}” คว้า MOTM แต่เตือนเพื่อน ${clubShort} ห้ามแผ่ว`,
          reactionText: 'สื่อมองว่าคุณมีความเป็นผู้นำที่ดุดัน แต่เพื่อนร่วมทีมบางคนไม่ค่อยพอใจที่ถูกพาดพิงออกสื่อ',
        },
      ],
    };
  }

  // Scenario 4: Heavy Win (goalDiff >= 3)
  if (goalDiff >= 3) {
    return {
      id: `MEDIA_BIGWIN_${fixture?.round ?? 0}_${Date.now()}`,
      scenario: 'HEAVY_WIN',
      journalist: 'ผู้สื่อข่าวภาคสนาม • Mixed Zone',
      badgeLabel: '🏆 สัมภาษณ์หลังชัยชนะถล่มทลาย',
      question: `${clubShort} โชว์ฟอร์มดุถล่ม ${oppName} ไปด้วยสกอร์ ${scoreText}! ชัยชนะขาดลอยนัดนี้ส่งสัญญาณอะไรถึงคู่แข่งร่วมลีกบ้างครับ?`,
      choices: [
        {
          id: INTERVIEW_CHOICE_IDS.TEAM_FIRST,
          toneLabel: 'ถ่อมตัว / โฟกัสทีละนัด',
          label: '“เป็น 3 แต้มที่ยอดเยี่ยมจากความมุ่งมั่นของทุกคนครับ แต่ฤดูกาลยังอีกยาว เราจะไม่เหลิงและซ้อมหนักเพื่อเกมหน้า”',
          trustDelta: 3,
          chemistryDelta: 4,
          hypeDelta: 1,
          moraleDelta: 2,
          headline: `ไม่ประมาท! “${playerName}” ชูสปิริต ${clubShort} หลังถล่ม ${oppShort} ${scoreText}`,
          reactionText: 'คำตอบนิ่งและมีวุฒิภาวะ ช่วยรักษาสมาธิและความสามัคคีในทีมได้อย่างดีเยี่ยม',
        },
        {
          id: INTERVIEW_CHOICE_IDS.CONFIDENT,
          toneLabel: 'มั่นใจ / ประกาศศักดา',
          label: '“วันนี้เราพิสูจน์ให้ทั้งลีกเห็นแล้วว่าเมื่อ ${clubShort} เล่นตามแท็คติกของเรา ไม่มีทีมไหนหยุดพวกเราได้ครับ!”'.replace(
            '${clubShort}',
            clubShort
          ),
          trustDelta: 1,
          chemistryDelta: 2,
          hypeDelta: 5,
          moraleDelta: 4,
          headline: `ส่งสารถึงทั้งลีก! “${playerName}” ลั่นไม่มีใครหยุด ${clubShort} ได้หลังไล่ถล่ม ${scoreText}`,
          reactionText: 'กองเชียร์เฮลั่นกับคำพูดปลุกใจของคุณ บรรยากาศความมั่นใจของทีมพุ่งทะยาน!',
        },
        {
          id: INTERVIEW_CHOICE_IDS.BLUNT,
          toneLabel: 'พูดตรง / เรียกร้องบทบาทเพิ่ม',
          label: '“ทีมชนะขาดก็ดีใจครับ แต่ผมคิดว่าถ้าเพื่อนส่งบอลให้ผมบ่อยกว่านี้ สกอร์น่าจะขาดยิ่งกว่านี้อีก”',
          trustDelta: -3,
          chemistryDelta: -5,
          hypeDelta: 4,
          moraleDelta: 1,
          headline: `สะกิดเบาๆ! “${playerName}” หวังได้บอลมากขึ้นแม้ ${clubShort} ชนะขาด ${scoreText}`,
          reactionText: 'สื่อหยิบไปขยายความเป็นประเด็นร้อน เพื่อนร่วมทีมแอบมองแรงในห้องแต่งตัว',
        },
      ],
    };
  }

  // Scenario 5: Poor Individual Form (rating <= 5.8)
  if (typeof matchSummary.rating === 'number' && matchSummary.rating <= 5.8 && goalDiff > -3) {
    return {
      id: `MEDIA_POOR_${fixture?.round ?? 0}_${Date.now()}`,
      scenario: 'POOR_FORM',
      journalist: 'ผู้สื่อข่าวภาคสนาม • Mixed Zone',
      badgeLabel: '📉 สัมภาษณ์หลังเกมฟอร์มฝืด',
      question: `วันนี้ดูเหมือนคุณ${playerName} ยังหาจังหวะของตัวเองไม่ค่อยเจอ (เรตติ้ง ${rating}) ในเกมพบ ${oppName} แฟนบอลในโซเชียลเริ่มตั้งคำถามถึงฟอร์มของคุณ คุณอยากฝากอะไรถึงพวกเขาไหม?`,
      choices: [
        {
          id: INTERVIEW_CHOICE_IDS.TEAM_FIRST,
          toneLabel: 'ถ่อมตัว / ยอมรับและขอซ้อมหนักขึ้น',
          label: '“ผมยอมรับว่าวันนี้เล่นไม่ดีพอครับ ขอบคุณแฟนบอลที่ยังคอยให้กำลังใจ ผมจะกลับไปซ้อมหนักกว่าเดิมเพื่อตอบแทนทุกคนในเกมหน้า”',
          trustDelta: 3,
          chemistryDelta: 3,
          hypeDelta: 1,
          moraleDelta: 2,
          headline: `ใจสู้! “${playerName}” ยอมรับฟอร์มฝืดเกมเจอ ${oppShort} ลั่นขอซ้อมหนักกู้ศรัทธาแฟนบอล`,
          reactionText: 'แฟนบอลชื่นชมความจริงใจและไม่แก้ตัว ช่วยรักษาฐานผู้ติดตามและชื่อเสียงไว้ได้',
        },
        {
          id: INTERVIEW_CHOICE_IDS.CONFIDENT,
          toneLabel: 'มั่นใจ / ไม่แคร์เสียงวิจารณ์',
          label: '“นักฟุตบอลทุกคนมีวันที่ไม่เป็นใจได้ครับ เสียงวิจารณ์ในโซเชียลไม่ได้ทำให้ผมสั่นคลอน เดี๋ยวเกมหน้าผมจะตอบด้วยผลงานในสนามเอง”',
          trustDelta: 0,
          chemistryDelta: 0,
          hypeDelta: 4,
          moraleDelta: 3,
          headline: `ไม่สนดราม่า! “${playerName}” เมินเสียงวิจารณ์ในโซเชียลหลังฟอร์มเงียบเกมดวล ${oppShort}`,
          reactionText: 'คำตอบดูมั่นใจแต่แฟนบอลบางส่วนมองว่ายังไม่ยอมรับข้อผิดพลาด ทำให้ยอดผู้ติดตามแกว่งตัว',
        },
        {
          id: INTERVIEW_CHOICE_IDS.BLUNT,
          toneLabel: 'พูดตรง / โทษจังหวะบอลจากเพื่อน',
          label: '“วันนี้แทบไม่มีบอลมาถึงเท้าผมเลยครับ จะให้สร้างความแตกต่างยังไงในเมื่อเกมรุกเราต่อบอลกันไม่ติด”',
          trustDelta: -4,
          chemistryDelta: -5,
          hypeDelta: 5,
          moraleDelta: -1,
          headline: `งานเข้า! “${playerName}” โทษเพื่อนร่วมทีมป้อนบอลไม่ถึงหลังฟอร์มเงียบเกม ${oppShort}`,
          reactionText: 'แฟนบอลและสื่อรุมถล่มอย่างหนักเรื่องการโยนความผิดให้เพื่อนร่วมทีม ยอดผู้ติดตามลดลงทันที!',
        },
      ],
    };
  }

  // Scenario 6: Heavy Loss (goalDiff <= -3) or fallback
  const isLoss = goalDiff < 0;
  if (!isLoss && goalDiff >= 0 && goalDiff < 3) {
    return {
      id: `MEDIA_STD_${fixture?.round ?? 0}_${Date.now()}`,
      scenario: 'GOOD_WIN',
      journalist: 'ผู้สื่อข่าวภาคสนาม • Mixed Zone',
      badgeLabel: '🎙️ สัมภาษณ์หลังจบเกม',
      question: `จบเกม ${clubShort} ${scoreText} ${oppShort} โดยคุณ${playerName} ทำเรตติ้งได้ ${rating} วันนี้รู้สึกอย่างไรกับฟอร์มของตัวเองและทีมครับ?`,
      choices: [
        {
          id: INTERVIEW_CHOICE_IDS.TEAM_FIRST,
          toneLabel: 'ถ่อมตัว / ขอบคุณทีมและแฟนบอล',
          label: '“ดีใจที่ช่วยทีมได้ครับ ทุกคนทำงานหนักร่วมกันตลอดสัปดาห์ ขอบคุณแฟนบอลที่ตามเชียร์ทั้งในสนามและทางบ้านครับ”',
          trustDelta: 2,
          chemistryDelta: 3,
          hypeDelta: 2,
          moraleDelta: 2,
          headline: `ขวัญใจแฟนบอล! “${playerName}” ขอบคุณกองเชียร์ ${clubShort} หลังเกมดวล ${oppShort}`,
          reactionText: 'คำตอบอบอุ่นและเป็นกันเอง ช่วยเพิ่มทั้งชื่อเสียงและยอดผู้ติดตามอย่างต่อเนื่อง',
        },
        {
          id: INTERVIEW_CHOICE_IDS.CONFIDENT,
          toneLabel: 'มั่นใจ / ปลุกกระแสแฟนคลับ',
          label: '“ผมรู้สึกว่าฟอร์มกำลังเข้าฝักสุดๆ ครับ เป้าหมายของผมคือยกระดับตัวเองให้สูงขึ้นทุกนัด ฝากแฟนบอลติดตามกันต่อไปได้เลย!”',
          trustDelta: 1,
          chemistryDelta: 0,
          hypeDelta: 5,
          moraleDelta: 4,
          headline: `มั่นใจเต็มร้อย! “${playerName}” ลั่นฟอร์มกำลังเข้าฝัก ฝากแฟนบอลจับตานัดต่อไป`,
          reactionText: 'คลิปสัมภาษณ์ถูกแชร์ต่อในโซเชียลอย่างรวดเร็ว ดึงดูดผู้ติดตามหน้าใหม่เพียบ!',
        },
        {
          id: INTERVIEW_CHOICE_IDS.BLUNT,
          toneLabel: 'พูดตรง / ท้าทายมาตรฐานลีก',
          label: '“เกมนี้คู่แข่งไม่ได้สร้างปัญหาให้ผมเท่าไรครับ ผมคิดว่าลีกนี้ยังมีบททดสอบที่หนักกว่านี้รออยู่”',
          trustDelta: -2,
          chemistryDelta: -2,
          hypeDelta: 5,
          moraleDelta: 1,
          headline: `แรงไม่เบา! “${playerName}” ชี้ ${oppShort} ยังไม่ตึงมือพอสำหรับตัวเอง`,
          reactionText: 'สร้างเสียงฮือฮาและดราม่าในหมู่แฟนบอลคู่แข่ง ยอดคนติดตามขยับขึ้นแต่ชื่อเสียงด้านความนอบน้อมลดลง',
        },
      ],
    };
  }

  return {
    id: `MEDIA_LOSS_${fixture?.round ?? 0}_${Date.now()}`,
    scenario: 'HEAVY_LOSS',
    journalist: 'ผู้สื่อข่าวสยามฟุตบอล • Mixed Zone',
    badgeLabel: '🎙️ สัมภาษณ์หลังความพ่ายแพ้หนัก',
    question: `เป็นเกมที่ยากลำบากมากครับ หลัง ${clubShort} พ่าย ${oppName} ไปด้วยสกอร์ ${scoreText} ห้องแต่งตัวตอนนี้เป็นอย่างไรบ้าง และทีมจะแก้ตัวอย่างไร?`,
    choices: [
      {
        id: INTERVIEW_CHOICE_IDS.TEAM_FIRST,
        toneLabel: 'ถ่อมตัว / ร่วมรับผิดชอบทั้งทีม',
        label: '“ทุกคนผิดหวังมากครับ แต่เราชนะด้วยกันและแพ้ด้วยกัน เราจะกลับไปดูวิดีโอแก้ไขข้อผิดพลาดและสู้ใหม่ในนัดหน้า”',
        trustDelta: 3,
        chemistryDelta: 4,
        hypeDelta: 1,
        moraleDelta: 3,
        headline: `แพ้ด้วยกันสู้ด้วยกัน! “${playerName}” ปลุกใจ ${clubShort} เร่งแก้จุดอ่อนหลังพ่าย ${oppShort}`,
        reactionText: 'ความเป็นน้ำหนึ่งใจเดียวของคุณช่วยดึงกำลังใจเพื่อนร่วมทีมและโค้ชขึ้นมาได้หลังเกมหนัก',
      },
      {
        id: INTERVIEW_CHOICE_IDS.CONFIDENT,
        toneLabel: 'มั่นใจ / สัญญาจะคัมแบ็ก',
        label: '“ความพ่ายแพ้วันนี้จะเป็นเชื้อไฟให้ผมครับ แฟนบอลจำคำผมไว้ได้เลย นัดหน้าเราจะกลับมาคว้าชัยชนะให้ได้แน่นอน!”',
        trustDelta: 0,
        chemistryDelta: 1,
        hypeDelta: 5,
        moraleDelta: 4,
        headline: `ลั่นวาจาคัมแบ็ก! “${playerName}” ขอนำ ${clubShort} กู้ศรัทธาเกมหน้าทันที`,
        reactionText: 'แฟนบอลชื่นชมหัวใจนักสู้ของคุณ แต่แรงจับตามองในเกมถัดไปจะเข้มข้นขึ้นเป็นเท่าตัว',
      },
      {
        id: INTERVIEW_CHOICE_IDS.BLUNT,
        toneLabel: 'พูดตรง / โทษแท็คติกและฟอร์มทีม',
        label: '“พูดตามตรง แผนการเล่นวันนี้เราสู้เขาไม่ได้เลยครับ หลายจังหวะเราเสียสมาธิกันเองจนเกมพังตั้งแต่ต้น”',
        trustDelta: -5,
        chemistryDelta: -4,
        hypeDelta: 5,
        moraleDelta: -1,
        headline: `วิจารณ์ตรงเป้า! “${playerName}” สับแผน ${clubShort} สู้ ${oppShort} ไม่ได้เลยหลังพ่ายยับ`,
        reactionText: 'โค้ชไม่พอใจอย่างหนักที่คุณวิจารณ์แท็คติกออกสื่อ และบรรยากาศในทีมตึงเครียดขึ้น',
      },
    ],
  };
}

/**
 * Resolves the player's selected interview choice and returns concrete stat deltas + headline.
 */
export function resolveInterviewChoice(player, event, choiceId) {
  const choices = event?.choices || [];
  const selected =
    choices.find((c) => c.id === choiceId) ||
    choices[0] || {
      id: INTERVIEW_CHOICE_IDS.TEAM_FIRST,
      toneLabel: 'ถ่อมตัว / ยกเครดิตให้ทีม',
      trustDelta: 2,
      chemistryDelta: 2,
      hypeDelta: 1,
      moraleDelta: 2,
      headline: `“${player?.name || 'นักเตะ'}” ให้สัมภาษณ์หลังเกมอย่างมืออาชีพ`,
      reactionText: 'การให้สัมภาษณ์ผ่านไปด้วยดี',
    };

  return {
    scenario: event?.scenario || 'STANDARD',
    choiceId: selected.id,
    toneLabel: selected.toneLabel,
    trustDelta: selected.trustDelta ?? 0,
    chemistryDelta: selected.chemistryDelta ?? 0,
    hypeDelta: selected.hypeDelta ?? 0,
    moraleDelta: selected.moraleDelta ?? 0,
    headline: selected.headline,
    reactionText: selected.reactionText,
  };
}
