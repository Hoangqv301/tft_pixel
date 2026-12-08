import { ChampionDef, CostTier, DamageType, TraitId } from '../types/game';

// Portraits & wide splash arts are resolved dynamically via src/engine/portraitGenerator.ts (Official Riot HD + Local HD).

interface ChampSeed {
  id: string;
  name: string;
  cost: CostTier;
  traits: TraitId[];
  role: string;
  effects?: string[];
  locked?: boolean;
  unlockReqText?: string;
  unlockMinLevel?: number;
  teamSlots?: number;
  skillName: string;
  skillDesc: string;
  accent: string;
  portraitAlias?: string;
}

function buildChamp(s: ChampSeed): ChampionDef {
  const isTank = s.role.includes('Tank');
  const isMarksman = s.role.includes('Marksman');
  const isCaster = s.role.includes('Caster') || s.role.includes('Specialist');
  const isAssassin = s.role.includes('Assassin');
  const isMagic = s.role.startsWith('Magic');

  const costHp = { 1: 630, 2: 740, 3: 860, 4: 1020, 5: 1220, 7: 1650 }[s.cost];
  const costAd = { 1: 50, 2: 58, 3: 68, 4: 80, 5: 94, 7: 120 }[s.cost];
  const costSkill = { 1: 185, 2: 245, 3: 305, 4: 375, 5: 485, 7: 680 }[s.cost];

  const maxHp = Math.round(
    costHp * (isTank ? 1.24 : isAssassin ? 0.96 : isMarksman || isCaster ? 0.88 : 1.06) * (s.teamSlots === 2 ? 1.75 : 1)
  );
  const ad = Math.round(costAd * (isMarksman || isAssassin ? 1.12 : isTank ? 0.88 : 1));
  const armor = isTank ? 42 + s.cost * 6 : 22 + s.cost * 4;
  const mr = isTank ? 40 + s.cost * 6 : 22 + s.cost * 4;
  const attackSpeed = isMarksman
    ? 0.78 + s.cost * 0.03
    : isAssassin
    ? 0.8 + s.cost * 0.03
    : isTank
    ? 0.64 + s.cost * 0.015
    : 0.7 + s.cost * 0.025;
  const range = isMarksman ? 4 : isCaster ? (s.id === 'swain' ? 2 : 4) : 1;
  const maxMana = isTank ? 75 : isAssassin ? 50 : isMarksman ? 60 : 65;
  const startMana = Math.round(maxMana * 0.35);
  const dmgType: DamageType = isMagic ? 'magic' : s.id === 'vayne' ? 'true' : 'physical';

  const portraitUrl = '';

  return {
    id: s.id,
    name: s.name,
    title: s.role,
    role: s.role,
    cost: s.cost,
    traits: s.traits,
    effects: s.effects,
    locked: s.locked,
    unlockReqText: s.unlockReqText,
    unlockMinLevel: s.unlockMinLevel,
    teamSlots: s.teamSlots,
    maxHp,
    ad,
    ap: 100,
    armor,
    mr,
    attackSpeed: Number(Math.min(1.15, attackSpeed).toFixed(2)),
    range,
    maxMana,
    startMana,
    critChance: isAssassin || isMarksman ? 0.3 : 0.25,
    critMult: isAssassin ? 1.5 : 1.4,
    skillName: s.skillName,
    skillDesc: s.skillDesc,
    skillDamageType: dmgType,
    skillValues: [
      costSkill,
      Math.round(costSkill * 1.55),
      Math.round(costSkill * (s.cost >= 5 ? 4.2 : 2.6)),
    ],
    portraitUrl,
    accentColor: s.accent,
  };
}

const RAW_SET19_CHAMPIONS: ChampSeed[] = [
  // ================= BẬC 1 VÀNG (15 TƯỚNG) =================
  { id: 'elise', name: 'Elise', cost: 1, traits: ['ionicspark', 'frontman'], role: 'Magic Tank', effects: ['Choáng', 'Hồi máu'], skillName: 'Kén Nhện Sân Khấu', skillDesc: 'Hóa nhện làm choáng mục tiêu 1.5s, gây sát thương phép và hồi máu.', accent: '#c084fc' },
  { id: 'gnar', name: 'Gnar', cost: 1, traits: ['pentakill', 'trickshot'], role: 'Hybrid Specialist', skillName: 'Boomerang Pentakill', skillDesc: 'Ném boomerang xương xuyên kẻ địch gây STVL và tăng giáp.', accent: '#ea580c' },
  { id: 'katarina', name: 'Katarina', cost: 1, traits: ['classical', 'slayer'], role: 'Magic Fighter', skillName: 'Bông Sen Tử Thần', skillDesc: 'Xoay người tung cơn bão phi tiêu phép vào kẻ địch xung quanh.', accent: '#f43f5e' },
  { id: 'kayn', name: 'Kayn', cost: 1, traits: ['heartsteel', 'slayer'], role: 'Attack Fighter', skillName: 'Trảm Hồn Lưỡi Hái', skillDesc: 'Xoay lưỡi hái quét vòng tròn gây sát thương vật lý diện rộng.', accent: '#e11d48' },
  { id: 'kennen', name: 'Kennen', cost: 1, traits: ['truedamage', 'bodyguard'], role: 'Magic Tank', skillName: 'Bão Sấm Sét', skillDesc: 'Tạo lá chắn điện và giật sét phép lên toàn bộ kẻ địch xung quanh.', accent: '#22d3ee' },
  { id: 'kobuko', name: 'Kobuko', cost: 1, traits: ['hyperpop', 'frontman'], role: 'Magic Tank', effects: ['Hồi máu'], locked: true, unlockReqText: 'Ziggs 2 sao cầm 1 trang bị', skillName: 'Vũ Điệu Kim Tiền', skillDesc: 'Nhảy múa hồi máu bản thân và đấm sóng âm gây ST phép.', accent: '#f59e0b' },
  { id: 'lillia', name: 'Lillia', cost: 1, traits: ['kda', 'bodyguard'], role: 'Magic Tank', effects: ['Hồi máu'], skillName: 'Khúc Ru Mộng Mơ', skillDesc: 'Quay trượng tỏa sóng nhạc hồi máu và gây ST phép xung quanh.', accent: '#e879f9' },
  { id: 'neeko', name: 'Neeko', cost: 1, traits: ['kda', 'encore', 'prodigy'], role: 'Magic Caster', skillName: 'Nở Hoa Sân Khấu', skillDesc: 'Tạo lá chắn pha lê K/DA và bung sóng hoa gây ST phép diện rộng.', accent: '#c084fc' },
  { id: 'olaf', name: 'Olaf', cost: 1, traits: ['pentakill', 'rock', 'juggernaut'], role: 'Attack Tank', effects: ['Hồi máu'], skillName: 'Bổ Rìu Cuồng Nộ', skillDesc: 'Bổ đôi rìu gây STVL diện rộng, hồi máu và tăng tốc đánh.', accent: '#f97316' },
  { id: 'sett', name: 'Sett', cost: 1, traits: ['heartsteel', 'frontman'], role: 'Attack Tank', effects: ['Hồi máu'], skillName: 'Cuồng Thú Quyền', skillDesc: 'Tạo khiên, hồi máu và tung cú đấm nón gây sát thương cực mạnh.', accent: '#ef4444' },
  { id: 'taric', name: 'Taric', cost: 1, traits: ['beachpop', 'juggernaut'], role: 'Magic Tank', skillName: 'Pháo Đài Pha Lê', skillDesc: 'Tạo lá chắn pha lê lớn cho bản thân và đồng minh thấp máu.', accent: '#2dd4bf' },
  { id: 'varus', name: 'Varus', cost: 1, traits: ['rock', 'encore'], role: 'Attack Caster', effects: ['Làm chậm'], skillName: 'Mưa Tên Rock', skillDesc: 'Bắn mưa tên xuyên phá gây STVL diện rộng và làm chậm tốc đánh địch.', accent: '#f97316' },
  { id: 'yunara', name: 'Yunara', cost: 1, traits: ['ionicspark', 'swiftstriker'], role: 'Attack Marksman', skillName: 'Liên Hoàn Khí Kình', skillDesc: 'Phóng chuỗi năng lượng tăng tốc đánh và gây STVL dồn dập.', accent: '#a855f7' },
  { id: 'ziggs', name: 'Ziggs', cost: 1, traits: ['hyperpop', 'arcanist', 'swiftstriker'], role: 'Magic Marksman', skillName: 'Siêu Bom Nhạc Hội', skillDesc: 'Ném quả bom neon nổ lan gây ST phép và giảm Kháng Phép.', accent: '#ec4899' },
  { id: 'zoe', name: 'Zoe', cost: 1, traits: ['beachpop', 'arcanist'], role: 'Magic Caster', skillName: 'Bong Bóng Nghịch Sao', skillDesc: 'Bắn ngôi sao bãi biển nảy sang kẻ địch kế bên gây ST phép.', accent: '#f472b6' },

  // ================= BẬC 2 VÀNG (18 TƯỚNG) =================
  { id: 'annie', name: 'Annie', cost: 2, traits: ['ionicspark', 'arcanist', 'juggernaut'], role: 'Magic Tank', effects: ['Thiêu đốt'], skillName: 'Thiêu Cháy Sân Khấu', skillDesc: 'Phun sóng lửa gây ST phép, Thiêu Đốt và tạo khiên lửa.', accent: '#f97316' },
  { id: 'ashe', name: 'Ashe', cost: 2, traits: ['beachpop', 'swiftstriker'], role: 'Attack Marksman', locked: true, unlockReqText: 'Một tướng Beach Pop có 2 trang bị', skillName: 'Đại Băng Tiễn', skillDesc: 'Bắn loạt tên băng xuyên bản đồ gây STVL cực nhanh.', accent: '#38bdf8' },
  { id: 'camille', name: 'Camille', cost: 2, traits: ['rock', 'slayer'], role: 'Attack Fighter', skillName: 'Đá Quét Chiến Thuật', skillDesc: 'Đá quét lưỡi dao tạo khiên và gây STVL lên kẻ địch xung quanh.', accent: '#fb923c' },
  { id: 'ezreal', name: 'Ezreal', cost: 2, traits: ['heartsteel', 'encore'], role: 'Attack Caster', skillName: 'Cung Ánh Sáng', skillDesc: 'Bắn làn sóng năng lượng hoàng kim xuyên thẳng hàng kẻ địch.', accent: '#38bdf8' },
  { id: 'gragas', name: 'Gragas', cost: 2, traits: ['kda', 'juggernaut'], role: 'Magic Tank', effects: ['Hồi máu'], skillName: 'Say Quá Hóa Cuồng', skillDesc: 'Uống hồi máu lớn và đập thùng nổ gây ST phép xung quanh.', accent: '#c084fc' },
  { id: 'illaoi', name: 'Illaoi', cost: 2, traits: ['illbeats', 'frontman'], role: 'Magic Tank', effects: ['Hồi máu'], skillName: 'Xúc Tu Bass Drop', skillDesc: 'Đập xúc tu gây ST phép diện rộng và hồi máu theo kẻ địch trúng.', accent: '#a855f7' },
  { id: 'jax', name: 'Jax', cost: 2, traits: ['edm', 'bodyguard', 'swiftstriker'], role: 'Magic Fighter', effects: ['Hồi máu'], skillName: 'Phản Công EDM', skillDesc: 'Quay đèn tích sét giáng xuống gây ST phép diện rộng và hồi máu.', accent: '#38bdf8' },
  { id: 'karthus', name: 'Karthus', cost: 2, traits: ['pentakill', 'arcanist'], role: 'Magic Caster', skillName: 'Khúc Cầu Hồn Metal', skillDesc: 'Giáng 3 tia sét đỏ tử thần xuống 3 kẻ địch thấp máu nhất.', accent: '#dc2626' },
  { id: 'lucian', name: 'Lucian', cost: 2, traits: ['jazz', 'hitmaker', 'encore'], role: 'Attack Caster', skillName: 'Thanh Trừng Jazz', skillDesc: 'Xả loạt đạn ánh sáng liên hoàn gây STVL cực mạnh.', accent: '#f59e0b' },
  { id: 'lulu', name: 'Lulu', cost: 2, traits: ['hyperpop', 'choreographer'], role: 'Magic Caster', locked: true, unlockReqText: 'Tướng Hyperpop thi triển 10 lần khi tộc kích hoạt', skillName: 'Ngọn Giáo Lấp Lánh', skillDesc: 'Bắn tia phép xuyên 2 địch và tăng tốc đánh đồng minh.', accent: '#c084fc' },
  { id: 'lux', name: 'Lux', cost: 2, traits: ['ionicspark', 'prodigy'], role: 'Magic Caster', skillName: 'Cầu Vồng Tối Thượng', skillDesc: 'Bắn tia laser cầu vồng xuyên thẳng bản đồ gây ST phép lớn.', accent: '#facc15' },
  { id: 'nasus', name: 'Nasus', cost: 2, traits: ['classical', 'bodyguard'], role: 'Magic Tank', effects: ['Hồi máu'], locked: true, unlockReqText: 'Gắn 2 trang bị lên tướng Classical', skillName: 'Cơn Cuồng Nộ Cổ Điển', skillDesc: 'Hóa khổng lồ tăng Máu tối đa, hồi máu và hút sinh lực xung quanh.', accent: '#fbbf24' },
  { id: 'qiyana', name: 'Qiyana', cost: 2, traits: ['truedamage', 'renegade'], role: 'Attack Fighter', effects: ['Hồi máu'], skillName: 'Nhát Chém Nguyên Tố', skillDesc: 'Đẩy sóng nguyên tố gây STVL mạnh và hồi máu bản thân.', accent: '#22d3ee' },
  { id: 'renata', name: 'Renata Glasc', cost: 2, traits: ['classical', 'choreographer'], role: 'Magic Caster', locked: true, unlockReqText: 'Gắn 2 trang bị lên Classical hoặc Choreographer', skillName: 'Hóa Chất Giao Hưởng', skillDesc: 'Bắn sóng độc làm yếu sát thương địch và gây ST phép diện rộng.', accent: '#fbbf24' },
  { id: 'renekton', name: 'Renekton', cost: 2, traits: ['beachpop', 'frontman'], role: 'Attack Tank', skillName: 'Vũ Điệu Cá Sấu', skillDesc: 'Xoay lưỡi đao gây STVL diện rộng và nhận lá chắn bãi biển.', accent: '#2dd4bf' },
  { id: 'samira', name: 'Samira', cost: 2, traits: ['classical', 'renegade', 'trickshot'], role: 'Attack Caster', locked: true, unlockReqText: '2 trang bị trên Classical, Renegade hoặc Trickshot', skillName: 'Hỏa Ngục Liên Xạ', skillDesc: 'Xoay người xả đạn hồng tâm chí mạng vào tối đa 3 kẻ địch.', accent: '#e11d48' },
  { id: 'seraphine', name: 'Seraphine', cost: 2, traits: ['indie'], role: 'Magic Caster', locked: true, unlockReqText: 'Làm mới shop 4 lần trước vòng 2-4', skillName: 'Khúc Ca Ngôi Sao Indie', skillDesc: 'Phóng sóng âm gây ST phép & hồi máu đồng minh; sau mỗi trận tặng 1 tướng!', accent: '#f472b6' },
  { id: 'tristana', name: 'Tristana', cost: 2, traits: ['hyperpop', 'hitmaker'], role: 'Attack Caster', locked: true, unlockReqText: '5 mạng hạ khi Hyperpop đang kích hoạt', skillName: 'Đại Bác Bùng Nổ', skillDesc: 'Bắn đạn pháo nổ lan gây STVL cực mạnh vào cụm kẻ địch.', accent: '#ec4899' },

  // ================= BẬC 3 VÀNG (16 TƯỚNG) =================
  { id: 'amumu', name: 'Amumu', cost: 3, traits: ['emo'], role: 'Magic Tank', effects: ['Choáng', 'Hồi máu'], skillName: 'Lời Nguyền Emo', skillDesc: 'Bùng nổ vòng cảm xúc làm choáng 1.6s diện rộng và hồi máu.', accent: '#6366f1' },
  { id: 'bard', name: 'Bard', cost: 3, traits: ['jazz', 'swiftstriker'], role: 'Magic Marksman', skillName: 'Khúc Ngẫu Hứng Jazz', skillDesc: 'Thổi Saxophone tung 4 nốt nhạc phép & hồi máu đồng minh.', accent: '#facc15' },
  { id: 'braum', name: 'Braum', cost: 3, traits: ['illbeats', 'juggernaut'], role: 'Magic Tank', effects: ['Choáng'], skillName: 'Băng Địa Chấn', skillDesc: 'Giương khiên lớn rồi đập đất làm choáng 1.8s đường thẳng.', accent: '#60a5fa' },
  { id: 'briar', name: 'Briar', cost: 3, traits: ['ionicspark', 'slayer'], role: 'Attack Assassin', effects: ['Hồi máu'], skillName: 'Cơn Đói Cuồng Loạn', skillDesc: 'Lao vào tuyến sau cắn xé gây STVL chí mạng & hồi máu lớn.', accent: '#ef4444' },
  { id: 'draven', name: 'Draven', cost: 3, traits: ['illbeats', 'trickshot'], role: 'Attack Caster', skillName: 'Rìu Xoay Sân Khấu', skillDesc: 'Ném cặp rìu xoay cực mạnh gây STVL chí mạng xuyên mục tiêu.', accent: '#f97316' },
  { id: 'ekko', name: 'Ekko', cost: 3, traits: ['truedamage', 'juggernaut', 'prodigy'], role: 'Magic Tank', effects: ['Hồi máu'], skillName: 'Đột Phá Thời Gian', skillDesc: 'Bật cầu thời gian hồi máu bản thân và gây ST phép diện rộng.', accent: '#22d3ee' },
  { id: 'evelynn', name: 'Evelynn', cost: 3, traits: ['kda', 'renegade'], role: 'Magic Fighter', locked: true, unlockReqText: '3 tướng khác nhau thuộc K/DA hoặc Renegade', skillName: 'Hắc Ám Bùng Nổ', skillDesc: 'Quất roi bóng tối gây ST phép kết liễu kẻ địch thấp máu.', accent: '#e879f9' },
  { id: 'galio', name: 'Galio', cost: 3, traits: ['jazz', 'frontman'], role: 'Magic Tank', effects: ['Choáng'], locked: true, unlockReqText: 'Kích hoạt mốc Bodyguard, Juggernaut hoặc Frontman (Cấp 7)', unlockMinLevel: 7, skillName: 'Siêu Hùng Giáng Thế', skillDesc: 'Đập cánh tạo địa chấn làm choáng 1.8s diện rộng & nhận khiên.', accent: '#facc15' },
  { id: 'ksante', name: "K'Sante", cost: 3, traits: ['heartsteel', 'bodyguard'], role: 'Attack Tank', effects: ['Choáng', 'Khiêu khích'], skillName: 'Mở Đường Heartsteel', skillDesc: 'Khiêu khích kẻ địch, tạo khiên dày và húc làm choáng 1.5s.', accent: '#fb7185' },
  { id: 'kaisa', name: "Kai'Sa", cost: 3, traits: ['kda', 'trickshot'], role: 'Attack Marksman', skillName: 'Cơn Mưa Icathia', skillDesc: 'Phóng loạt tên lửa pha lê K/DA bắn phá nhiều kẻ địch.', accent: '#c084fc' },
  { id: 'malzahar', name: 'Malzahar', cost: 3, traits: ['composer', 'prodigy'], role: 'Magic Caster', effects: ['Giảm kháng'], skillName: 'Kiệt Tác Hư Không', skillDesc: 'Gieo sóng âm giảm Kháng Phép và gây ST phép lan truyền cực mạnh.', accent: '#a855f7' },
  { id: 'senna', name: 'Senna', cost: 3, traits: ['truedamage', 'hitmaker'], role: 'Attack Caster', skillName: 'Ánh Sáng Xuyên Thấu', skillDesc: 'Bắn chùm tia ánh sáng xuyên hàng địch gây STVL diện rộng.', accent: '#22d3ee' },
  { id: 'swain', name: 'Swain', cost: 3, traits: ['rock', 'arcanist', 'frontman'], role: 'Magic Tank', effects: ['Hồi máu'], skillName: 'Hóa Quỷ Đỏ', skillDesc: 'Tăng máu tối đa và hút sinh lực toàn bộ kẻ địch xung quanh.', accent: '#991b1b' },
  { id: 'syndra', name: 'Syndra', cost: 3, traits: ['beachpop', 'choreographer'], role: 'Magic Caster', locked: true, unlockReqText: 'Đạt 4 mốc sao Beach Pop hoặc Choreographer', skillName: 'Bùng Nổ Năng Lượng', skillDesc: 'Triệu hồi loạt quả cầu bãi biển bắn phá mục tiêu gây ST phép lớn.', accent: '#2dd4bf' },
  { id: 'tibbers', name: 'Tibbers', cost: 3, traits: ['ionicspark', 'bodyguard'], role: 'Attack Tank', locked: true, unlockReqText: 'Annie 2 sao cầm 1 trang bị', skillName: 'Gấu Lửa Nổi Giận', skillDesc: 'Gầm rú tạo vòng lửa thiêu đốt & đấm chấn động cực mạnh.', accent: '#ea580c' },
  { id: 'viego', name: 'Viego', cost: 3, traits: ['pentakill', 'choreographer', 'slayer'], role: 'Attack Fighter', skillName: 'Tuyệt Mệnh Kiếm', skillDesc: 'Nhảy bổ đại kiếm suy vong xuống cụm kẻ địch gây STVL cực lớn.', accent: '#14b8a6' },

  // ================= BẬC 4 VÀNG (22 TƯỚNG) =================
  { id: 'ahri', name: 'Ahri', cost: 4, traits: ['kda', 'choreographer'], role: 'Magic Caster', skillName: 'Quả Cầu Hồ Ly K/DA', skillDesc: 'Phóng quả cầu tinh quang phát nổ gây ST phép cực lớn.', accent: '#f472b6' },
  { id: 'alistar', name: 'Alistar', cost: 4, traits: ['country'], role: 'Magic Tank', effects: ['Hất tung', 'Hồi máu'], locked: true, unlockReqText: 'Lắp Giáp Lưới lên tướng Caster/Marksman (Cấp 7)', unlockMinLevel: 7, skillName: 'Nghiền Nát Country', skillDesc: 'Dậm đất hất tung 1.8s diện rộng và hồi máu đồng minh xung quanh.', accent: '#d97706' },
  { id: 'alune', name: 'Alune', cost: 4, traits: ['heartsteel', 'manager', 'prodigy'], role: 'Magic Caster', locked: true, unlockReqText: '4 tướng khác nhau Heartsteel hoặc Prodigy (Cấp 7)', unlockMinLevel: 7, skillName: 'Ánh Trăng Heartsteel', skillDesc: 'Giáng chùm tia ánh trăng xuyên hàng địch gây ST phép diện rộng.', accent: '#fb7185' },
  { id: 'aurora', name: 'Aurora', cost: 4, traits: ['ionicspark', 'renegade'], role: 'Magic Caster', skillName: 'Cổng Không Gian Neon', skillDesc: 'Nhảy bước tinh linh nổ sóng phép lan rộng xuyên nhiều kẻ địch.', accent: '#a855f7' },
  { id: 'garen', name: 'Garen', cost: 4, traits: ['synthwave', 'choreographer'], role: 'Attack Tank', effects: ['Hồi máu'], skillName: 'Phán Quyết Synthwave', skillDesc: 'Xoay đại kiếm hoàng kim gây STVL diện rộng, hồi máu & tạo khiên.', accent: '#e879f9' },
  { id: 'graves', name: 'Graves', cost: 4, traits: ['beachpop', 'renegade'], role: 'Attack Fighter', skillName: 'Đạn Nổ Bãi Biển', skillDesc: 'Bắn phát súng shotgun nổ hình nón gây STVL cực khủng.', accent: '#2dd4bf' },
  { id: 'jhin', name: 'Jhin', cost: 4, traits: ['classical', 'encore'], role: 'Attack Specialist', skillName: 'Sân Khấu Tử Thần (Phát 4)', skillDesc: 'Bắn phát súng đại bác xuyên màn hình chí mạng 100%!', accent: '#fbbf24' },
  { id: 'jinx', name: 'Jinx', cost: 4, traits: ['ionicspark', 'hitmaker'], role: 'Attack Marksman', locked: true, unlockReqText: '3 trang bị trên Ionic Spark hoặc Hitmaker (Cấp 7)', unlockMinLevel: 7, skillName: 'Tên Lửa Đạn Đạo', skillDesc: 'Bắn siêu tên lửa neon nổ diện rộng bùng nổ lên cụm kẻ địch.', accent: '#ec4899' },
  { id: 'kayle', name: 'Kayle', cost: 4, traits: ['pentakill', 'swiftstriker'], role: 'Magic Marksman', locked: true, unlockReqText: '4 tướng khác nhau Pentakill hoặc Swiftstriker (Cấp 7)', unlockMinLevel: 7, skillName: 'Kiếm Lửa Thiên Thần', skillDesc: 'Thăng hoa tung sóng kiếm lửa diện rộng gây ST phép cực nhanh.', accent: '#facc15' },
  { id: 'leona', name: 'Leona', cost: 4, traits: ['kda', 'bodyguard', 'manager'], role: 'Magic Tank', effects: ['Giảm kháng phép'], skillName: 'Thái Dương Hạ San', skillDesc: 'Triệu hồi cột sáng mặt trời giảm Kháng Phép & làm choáng diện rộng.', accent: '#f59e0b' },
  { id: 'locke', name: 'Locke', cost: 4, traits: ['rock', 'swiftstriker'], role: 'Magic Assassin', skillName: 'Âm Vang Sấm Sét', skillDesc: 'Lướt bóng âm nhạc chém phép chí mạng vào hàng sau kẻ địch.', accent: '#f97316' },
  { id: 'mel', name: 'Mel', cost: 4, traits: ['rnb', 'arcanist'], role: 'Magic Caster', skillName: 'Phản Chiếu Hoàng Kim', skillDesc: 'Dựng khiên vàng và nổ chùm ánh sáng R&B gây ST phép cực mạnh.', accent: '#fbbf24' },
  { id: 'shyvana', name: 'Shyvana', cost: 4, traits: ['ionicspark', 'frontman'], role: 'Magic Tank', skillName: 'Hóa Rồng Điện Quang', skillDesc: 'Hóa rồng tăng Máu lớn và khạc lửa sét hình nón diện rộng.', accent: '#dc2626' },
  { id: 'thresh', name: 'Thresh', cost: 4, traits: ['classical', 'frontman'], role: 'Magic Tank', effects: ['Hồi máu'], locked: true, unlockReqText: 'Địch bị Classical Captivate tổng 275s (hoặc 4 Classical)', skillName: 'Đóng Hộp Giao Hưởng', skillDesc: 'Dựng lồng linh hồn gây ST phép diện rộng & hồi máu mạnh.', accent: '#14b8a6' },
  { id: 'vayne', name: 'Vayne', cost: 4, traits: ['rock', 'trickshot'], role: 'Attack Marksman', locked: true, unlockReqText: '5 mốc sao khác nhau của Rock hoặc Trickshot (Cấp 7)', unlockMinLevel: 7, skillName: 'Mũi Tên Bạc Tối Thượng', skillDesc: 'Bắn mũi tên bạc cường hóa gây Sát Thương Chuẩn xuyên mọi giáp.', accent: '#6366f1' },
  { id: 'wukong', name: 'Wukong', cost: 4, traits: ['gufeng'], role: 'Attack Tank', effects: ['Đánh cắp giáp/KP', 'Hồi máu'], locked: true, unlockReqText: 'Đội gây 25.000 ST khi có Xayah trên sân', skillName: 'Lốc Xoáy Cổ Phong', skillDesc: 'Xoay thiết bảng đánh cắp Giáp/KP, hồi máu và gây STVL diện rộng.', accent: '#10b981' },
  { id: 'xayah', name: 'Xayah', cost: 4, traits: ['gufeng', 'hitmaker'], role: 'Attack Caster', effects: ['Giảm giáp'], skillName: 'Bão Tố Lông Vũ', skillDesc: 'Rải quạt lông vũ ngọc bích giảm Giáp và xuyên 4 kẻ địch.', accent: '#10b981' },
  { id: 'yasuo', name: 'Yasuo', cost: 4, traits: ['truedamage', 'slayer'], role: 'Attack Fighter', effects: ['Hất tung'], locked: true, unlockReqText: '6 mốc sao True Damage hoặc Slayer (Cấp 7)', unlockMinLevel: 7, skillName: 'Bão Kiếm True Damage', skillDesc: 'Tung lốc xoáy xuyên mục tiêu gây STVL & hất tung 1.5s.', accent: '#06b6d4' },
  { id: 'yone', name: 'Yone', cost: 4, traits: ['heartsteel', 'slayer'], role: 'Attack Fighter', skillName: 'Đoạt Mệnh Song Kiếm', skillDesc: 'Lướt chém chữ X song kiếm gây STVL chí mạng & tạo khiên.', accent: '#e11d48' },
  { id: 'yorick', name: 'Yorick', cost: 4, traits: ['pentakill', 'juggernaut'], role: 'Magic Tank', effects: ['Làm chậm', 'Hồi máu'], skillName: 'Triệu Hồi Ma Sương', skillDesc: 'Gọi ma sương làm chậm địch, gây ST phép & hồi máu mạnh.', accent: '#14b8a6' },
  { id: 'yuumi', name: 'Yuumi', cost: 4, traits: ['illbeats', 'encore'], role: 'Magic Caster', effects: ['Giảm kháng phép'], skillName: 'Sóng Nhạc Mèo DJ', skillDesc: 'Bắn sóng nhạc giảm Kháng Phép và hồi máu cho đồng minh.', accent: '#c084fc' },
  { id: 'zac', name: 'Zac', cost: 4, traits: ['beachpop', 'juggernaut'], role: 'Magic Tank', effects: ['Hất tung', 'Hồi máu'], locked: true, unlockReqText: '5 tướng khác nhau Beach Pop hoặc Juggernaut (Cấp 7)', unlockMinLevel: 7, skillName: 'Nảy Bóng Bãi Biển', skillDesc: 'Nhảy dậm 3 nhịp hất tung 1.5s diện rộng và hồi máu cực lớn.', accent: '#22c55e' },

  // ================= BẬC 5 VÀNG (19 TƯỚNG) =================
  { id: 'akali_kda', name: 'Akali (K/DA)', cost: 5, traits: ['kda'], role: 'Attack Assassin', locked: true, unlockReqText: '12 mốc sao K/DA (loại trừ Akali TD)', portraitAlias: 'akali', skillName: 'Sơn Neon K/DA', skillDesc: 'Sơn lên kẻ địch tăng sát thương nhận vào; mỗi lần thứ 3 đốt nổ toàn bộ lớp sơn!', accent: '#e879f9' },
  { id: 'akali_td', name: 'Akali (True Damage)', cost: 5, traits: ['truedamage', 'freestyle'], role: 'Magic Fighter', locked: true, unlockReqText: 'Kiếm 320 Bling True Damage (loại trừ Akali K/DA)', portraitAlias: 'akali', skillName: 'Freestyle True Damage', skillDesc: 'Lướt chém neon gây ST phép cực lớn và kích hoạt thưởng đĩa True Damage!', accent: '#22d3ee' },
  { id: 'aphelios', name: 'Aphelios', cost: 5, traits: ['heartsteel'], role: 'Attack Marksman', locked: true, unlockReqText: 'Sở hữu Alune hoặc Yone 2 sao', skillName: 'Ánh Trăng Dẫn Lối', skillDesc: 'Bắn sóng ánh trăng khổng lồ nổ mưa Chakram diệt sạch tuyến địch!', accent: '#38bdf8' },
  { id: 'dr_mundo', name: 'Dr. Mundo', cost: 5, traits: ['recordmogul', 'manager'], role: 'Magic Tank', effects: ['Hồi máu'], skillName: 'Hợp Đồng Bất Tử', skillDesc: 'Hồi lượng máu khổng lồ và phát nổ sóng điện diện rộng.', accent: '#22c55e' },
  { id: 'gwen', name: 'Gwen', cost: 5, traits: ['ionicspark', 'melodicheart'], role: 'Magic Fighter', locked: true, unlockReqText: 'Fan Ionic Spark cổ vũ 250 lần (hoặc 5 Ionic Spark)', skillName: 'Xoẹt Xoẹt Sương Mù', skillDesc: 'Nhấp kéo cực nhanh hình nón gây ST phép & Sương Mù giảm sát thương.', accent: '#38bdf8' },
  { id: 'janna', name: 'Janna', cost: 5, traits: ['windblessed', 'gufeng', 'prodigy'], role: 'Magic Caster', effects: ['Hất tung'], locked: true, unlockReqText: 'Nhận 25 lãi suất khi có Xayah trên sân', skillName: 'Gió Mùa Cổ Phong', skillDesc: 'Hất tung đường thẳng đầu trận, tạo khiên lớn & hồi máu cả đội!', accent: '#67e8f9' },
  { id: 'leesin', name: 'Lee Sin', cost: 5, traits: ['gufeng'], role: 'Attack Fighter', effects: ['Hất tung'], locked: true, unlockReqText: 'Gây 40 sát thương lên người chơi khi có Xayah', skillName: 'Nộ Long Cước Cổ Phong', skillDesc: 'Tung cú đá sóng rồng vàng hất tung 2s và thổi bay cụm kẻ địch!', accent: '#10b981' },
  { id: 'miss_fortune', name: 'Miss Fortune', cost: 5, traits: ['eightbit', 'hitmaker'], role: 'Attack Caster', skillName: 'Bão Đạn 8-Bit', skillDesc: 'Xả cơn mưa đạn pixel diện rộng gây STVL khổng lồ (điểm 8-Bit x3)!', accent: '#ec4899' },
  { id: 'mordekaiser', name: 'Mordekaiser', cost: 5, traits: ['pentakill'], role: 'Magic Fighter', effects: ['Kéo', 'Hút máu toàn phần'], locked: true, unlockReqText: '9 mốc sao khác nhau của Pentakill', skillName: 'Chùy Hủy Diệt Pentakill', skillDesc: 'Kéo kẻ địch, đập chùy âm phủ gây ST phép lớn & nhận khiên khổng lồ!', accent: '#14b8a6' },
  { id: 'nidalee', name: 'Nidalee', cost: 5, traits: ['mariachi', 'choreographer'], role: 'Magic Fighter', effects: ['Hồi máu'], skillName: 'Vũ Điệu Báo Đốm', skillDesc: 'Vồ nhảy cực nhanh giữa dạng Báo/Người gây ST phép & hồi máu.', accent: '#f97316' },
  { id: 'nunu', name: 'Nunu & Willump', cost: 5, traits: ['disco', 'frontman'], role: 'Magic Specialist', effects: ['Hồi máu'], skillName: 'Quả Cầu Disco', skillDesc: 'Lăn quả cầu cầu vồng khổng lồ nghiền nát địch & kích hoạt Disco Fever!', accent: '#38bdf8' },
  { id: 'pyke', name: 'Pyke', cost: 5, traits: ['rock', 'renegade'], role: 'Attack Fighter', locked: true, unlockReqText: 'Có từ 85 vàng trở lên cuối trận (Cấp 7)', unlockMinLevel: 7, skillName: 'Tử Thần Đáy Sâu', skillDesc: 'Nhảy chữ X kết liễu kẻ thấp máu và nhảy liên hoàn sang mục tiêu kế!', accent: '#ef4444' },
  { id: 'rell', name: 'Rell', cost: 5, traits: ['rnb', 'beatmaster'], role: 'Magic Tank', effects: ['Hồi máu'], skillName: 'Chiến Mã R&B', skillDesc: 'Cưỡi chiến mã hồi đầy máu, tạo khiên và đâm thương xuyên đường thẳng.', accent: '#f59e0b' },
  { id: 'taliyah', name: 'Taliyah', cost: 5, traits: ['beachpop', 'encore'], role: 'Magic Caster', effects: ['Hất tung'], locked: true, unlockReqText: 'Có đủ tướng Beach Pop bậc 1–4 trên sân', skillName: 'Sóng Đá Bãi Biển', skillDesc: 'Hất tung kẻ địch bằng mặt đất chấn động & xả phi thạch phép cực lớn.', accent: '#2dd4bf' },
  { id: 'teemo', name: 'Teemo', cost: 5, traits: ['hyperpop', 'hypeman'], role: 'Magic Caster', locked: true, unlockReqText: 'Thu đủ 900 Hype của Hyperpop (hoặc 4 Hyperpop)', skillName: 'Mưa Nấm Hyperpop', skillDesc: 'Rải 4 quả nấm độc phát nổ gây sát thương phép & thiêu đốt diện rộng!', accent: '#facc15' },
  { id: 'twisted_fate', name: 'Twisted Fate', cost: 5, traits: ['tango', 'trickshot'], role: 'Magic Marksman', effects: ['Thiêu đốt'], skillName: 'Vũ Điệu Lá Bài Tango', skillDesc: 'Phóng 9 lá bài rực lửa gây ST phép & Thiêu Đốt; bốc bài thưởng đầu vòng!', accent: '#ef4444' },
  { id: 'vi', name: 'Vi', cost: 5, traits: ['edm', 'juggernaut'], role: 'Attack Fighter', effects: ['Hồi máu'], skillName: 'Cú Đấm Siêu Thanh EDM', skillDesc: 'Lao thẳng đấm nổ sóng bass diện rộng gây STVL & hồi máu lớn.', accent: '#38bdf8' },
  { id: 'vladimir', name: 'Vladimir', cost: 5, traits: ['classical', 'arcanist'], role: 'Magic Fighter', effects: ['Hút máu toàn phần'], locked: true, unlockReqText: 'Chỉ có đúng 1 tướng ở 2 hàng đầu (Cấp 8)', unlockMinLevel: 8, skillName: 'Huyết Hải Giao Hưởng', skillDesc: 'Nổ sóng máu diện rộng gây ST phép cực lớn và hút máu toàn phần!', accent: '#dc2626' },
  { id: 'zeri', name: 'Zeri', cost: 5, traits: ['goth', 'swiftstriker'], role: 'Attack Caster', skillName: 'Tia Sét Goth', skillDesc: 'Bắn chùm sét điện giật xuyên 4 mục tiêu và hút SMCK từ địch!', accent: '#a855f7' },

  // ================= BẬC 7 VÀNG (4 TƯỚNG HUYỀN THOẠI — ĐỀU BỊ KHÓA) =================
  { id: 'baron_nashor', name: 'Baron Nashor', cost: 7, traits: ['onemonsterband'], role: 'Attack Fighter', effects: ['Hất tung'], locked: true, unlockReqText: 'Gây 60.000 ST bằng Malzahar (hoặc Malzahar 3★)', teamSlots: 2, skillName: 'Sân Khấu Quái Vật (2 Ô)', skillDesc: 'Chiếm 2 ô, MIỄN KHỐNG CHẾ! Đánh cắp AD/AP/AS/CM toàn bộ địch & hất tung toàn sàn!', accent: '#c084fc' },
  { id: 'rakan', name: 'Rakan', cost: 7, traits: ['boyband', 'choreographer'], role: 'Magic Assassin', effects: ['Hất tung'], locked: true, unlockReqText: 'Thắng 4 trận liên tiếp hoặc thua 3 trận liên tiếp ở Cấp 8+', unlockMinLevel: 8, skillName: 'Xuất Hiện Huyền Thoại', skillDesc: 'Lướt xuyên toàn bộ kẻ địch hất tung 2s diện rộng & tạo khiên Boy Band!', accent: '#f472b6' },
  { id: 'smeech', name: 'Smeech', cost: 7, traits: ['jazz', 'slayer'], role: 'Attack Specialist', locked: true, unlockReqText: 'Kích hoạt từ 9 tộc không độc nhất trở lên (Cấp 9)', unlockMinLevel: 9, skillName: 'Nhịp Điệu Hỗn Loạn', skillDesc: 'Nhảy chém liên hoàn tích Nhịp, gây STVL chí mạng & tăng sức mạnh Jazz!', accent: '#f59e0b' },
  { id: 'sona', name: 'Sona', cost: 7, traits: ['producer', 'collab'], role: 'Magic Specialist', effects: ['Choáng'], locked: true, unlockReqText: 'Đạt Cấp 10 (hoặc 20 lần truyền cảm hứng Collab)', unlockMinLevel: 10, skillName: 'Khúc Cao Trào Muôn Màu', skillDesc: 'Không đánh thường; đổi toàn bộ AD & AS thành SMPT, tạo Khiên cả đội & Làm Choáng toàn bộ địch!', accent: '#38bdf8' },
];

export const CHAMPIONS: Record<string, ChampionDef> = {
  ...Object.fromEntries(RAW_SET19_CHAMPIONS.map((s) => [s.id, buildChamp(s)])),
  // === PvE MONSTERS (OFFICIAL SET 19 PRISMATIC TOUR ROUNDS) ===
  pve_minion: {
    id: 'pve_minion', name: 'Lính Cận Chiến', title: 'Quái Vòng 1', role: 'Monster', cost: 1, traits: [],
    maxHp: 310, ad: 24, ap: 100, armor: 14, mr: 14, attackSpeed: 0.64, range: 1,
    maxMana: 120, startMana: 0, critChance: 0.1, critMult: 1.3,
    skillName: 'Đập Khiên', skillDesc: 'Gây sát thương nhẹ.', skillDamageType: 'physical',
    skillValues: [42, 42, 42], portraitUrl: '', accentColor: '#ef4444', isMonster: true,
  },
  pve_minion_caster: {
    id: 'pve_minion_caster', name: 'Lính Đánh Xa', title: 'Quái Vòng 1', role: 'Monster', cost: 1, traits: [],
    maxHp: 245, ad: 28, ap: 100, armor: 10, mr: 12, attackSpeed: 0.68, range: 3,
    maxMana: 120, startMana: 0, critChance: 0.1, critMult: 1.3,
    skillName: 'Tia Phép Nhỏ', skillDesc: 'Bắn tia phép tầm xa.', skillDamageType: 'magic',
    skillValues: [44, 44, 44], portraitUrl: '', accentColor: '#f59e0b', isMonster: true,
  },
  pve_krug: {
    id: 'pve_krug', name: 'Người Đá Krug', title: 'Quái 2-7', role: 'Monster', cost: 2, traits: [],
    maxHp: 820, ad: 52, ap: 100, armor: 34, mr: 26, attackSpeed: 0.58, range: 1,
    maxMana: 100, startMana: 0, critChance: 0.15, critMult: 1.3,
    skillName: 'Đá Hồi Sinh', skillDesc: 'Khi 1 Người Đá bị hạ gục, các Người Đá còn lại hồi ĐẦY MÁU!', skillDamageType: 'physical',
    skillValues: [100, 120, 140], portraitUrl: '', accentColor: '#d97706', isMonster: true,
  },
  pve_wolf: {
    id: 'pve_wolf', name: 'Sói Hắc Ám', title: 'Quái 3-7', role: 'Monster', cost: 3, traits: ['slayer'],
    maxHp: 880, ad: 72, ap: 100, armor: 28, mr: 28, attackSpeed: 0.86, range: 1,
    maxMana: 90, startMana: 0, critChance: 0.25, critMult: 1.4,
    skillName: 'Săn Hậu Tuyến', skillDesc: 'Tàng hình lao thẳng vào hàng sau để cắn xé chủ lực!', skillDamageType: 'physical',
    skillValues: [145, 175, 210], portraitUrl: '', accentColor: '#7c3aed', isMonster: true,
  },
  pve_raptor: {
    id: 'pve_raptor', name: 'Chim Biến Dị', title: 'Quái 4-7', role: 'Monster', cost: 4, traits: [],
    maxHp: 1120, ad: 84, ap: 100, armor: 34, mr: 34, attackSpeed: 0.88, range: 2,
    maxMana: 85, startMana: 0, critChance: 0.25, critMult: 1.4,
    skillName: 'Mỏ Sắc', skillDesc: 'Phóng lông sắc gây ST phép.', skillDamageType: 'magic',
    skillValues: [175, 220, 260], portraitUrl: '', accentColor: '#ea580c', isMonster: true,
  },
  pve_elder_dragon: {
    id: 'pve_elder_dragon', name: 'Rồng Ngàn Tuổi', title: 'Quái Sử Thi 5-7+', role: 'Monster', cost: 5, traits: [],
    maxHp: 4800, ad: 145, ap: 120, armor: 55, mr: 55, attackSpeed: 0.78, range: 3,
    maxMana: 90, startMana: 20, critChance: 0.25, critMult: 1.4,
    skillName: 'Hơi Thở Ngàn Tuổi', skillDesc: 'Khạc lửa rồng diện rộng; hạ gục rơi Đe Trang Bị Hoàn Chỉnh!', skillDamageType: 'magic',
    skillValues: [320, 420, 520], portraitUrl: '', accentColor: '#14b8a6', isMonster: true,
  },
  pve_rift_herald: {
    id: 'pve_rift_herald', name: 'Sứ Giả Khe Nứt', title: 'Quái Sử Thi 5-7+', role: 'Monster', cost: 5, traits: [],
    maxHp: 5200, ad: 150, ap: 100, armor: 65, mr: 50, attackSpeed: 0.72, range: 1,
    maxMana: 85, startMana: 25, critChance: 0.2, critMult: 1.4,
    skillName: 'Húc Hư Không', skillDesc: 'Húc mạnh gây choáng; hạ gục rơi Đe Trang Bị Hoàn Chỉnh!', skillDamageType: 'physical',
    skillValues: [340, 440, 540], portraitUrl: '', accentColor: '#a855f7', isMonster: true,
  },
  pve_baron_boss: {
    id: 'pve_baron_boss', name: 'Baron Nashor', title: 'Quái Sử Thi 5-7+', role: 'Monster', cost: 7, traits: [],
    maxHp: 5600, ad: 160, ap: 120, armor: 60, mr: 60, attackSpeed: 0.75, range: 2,
    maxMana: 95, startMana: 20, critChance: 0.25, critMult: 1.4,
    skillName: 'Phun Axit Hư Không', skillDesc: 'Trùm Sử Thi cực mạnh; hạ gục rơi Đe Trang Bị Hoàn Chỉnh!', skillDamageType: 'magic',
    skillValues: [360, 460, 560], portraitUrl: '', accentColor: '#c084fc', isMonster: true,
  },
  pve_scuttle: {
    id: 'pve_scuttle', name: 'Cua Kỳ Cục', title: 'Tiệc Cua Kỳ Cục', role: 'Monster', cost: 1, traits: [],
    maxHp: 340, ad: 10, ap: 100, armor: 15, mr: 15, attackSpeed: 0.5, range: 1,
    maxMana: 200, startMana: 0, critChance: 0.05, critMult: 1.2,
    skillName: 'Nhảy Múa Theo Nhạc', skillDesc: 'Nhảy múa vui nhộn và rơi cực nhiều báu vật!', skillDamageType: 'physical',
    skillValues: [15, 20, 25], portraitUrl: '', accentColor: '#2dd4bf', isMonster: true,
  },
  // === SET 19 SUMMONED ENTITIES (Rock Idol, Pentakill Ghoul, Rakan Boy Band Clone) ===
  rock_idol: {
    id: 'rock_idol', name: 'Thần Tượng Hỏa Ngục', title: 'Triệu Hồi Rock', role: 'Attack Tank', cost: 4, traits: ['rock'],
    maxHp: 1450, ad: 92, ap: 120, armor: 55, mr: 55, attackSpeed: 0.72, range: 1,
    maxMana: 65, startMana: 25, critChance: 0.2, critMult: 1.4,
    skillName: 'Sóng Xung Kích Hỏa Ngục', skillDesc: 'Bắn sóng xung kích rực lửa diện rộng và hồi máu!', skillDamageType: 'magic',
    skillValues: [220, 360, 560], portraitUrl: '', accentColor: '#f97316', isMonster: true,
  },
  pentakill_ghoul: {
    id: 'pentakill_ghoul', name: 'Bóng Ma Pentakill', title: 'Triệu Hồi Pentakill', role: 'Attack Fighter', cost: 2, traits: ['pentakill'],
    maxHp: 580, ad: 72, ap: 100, armor: 28, mr: 28, attackSpeed: 0.95, range: 1,
    maxMana: 90, startMana: 0, critChance: 0.25, critMult: 1.4,
    skillName: 'Trảo Bóng Ma', skillDesc: 'Cào rách mục tiêu gây sát thương chuẩn.', skillDamageType: 'physical',
    skillValues: [140, 210, 300], portraitUrl: '', accentColor: '#ef4444', isMonster: true,
  },
  rakan_clone: {
    id: 'rakan_clone', name: 'Bản Sao Boy Band', title: 'Triệu Hồi Rakan', role: 'Magic Assassin', cost: 7, traits: ['boyband', 'choreographer'],
    maxHp: 1280, ad: 95, ap: 120, armor: 42, mr: 42, attackSpeed: 0.92, range: 1,
    maxMana: 60, startMana: 30, critChance: 0.3, critMult: 1.5,
    skillName: 'Vũ Điệu Boy Band', skillDesc: 'Lao tới hất tung kẻ địch và tạo lá chắn cho bản thân!', skillDamageType: 'magic',
    skillValues: [320, 480, 900], portraitUrl: '', accentColor: '#f472b6', isMonster: true,
  },
};

export const PLAYABLE_CHAMPIONS: ChampionDef[] = Object.values(CHAMPIONS).filter((c) => !c.isMonster);

export const UNLOCKABLE_CHAMPIONS: ChampionDef[] = PLAYABLE_CHAMPIONS.filter((c) => c.locked);

export const CHAMPIONS_BY_COST: Record<number, ChampionDef[]> = {
  1: PLAYABLE_CHAMPIONS.filter((c) => c.cost === 1),
  2: PLAYABLE_CHAMPIONS.filter((c) => c.cost === 2),
  3: PLAYABLE_CHAMPIONS.filter((c) => c.cost === 3),
  4: PLAYABLE_CHAMPIONS.filter((c) => c.cost === 4),
  5: PLAYABLE_CHAMPIONS.filter((c) => c.cost === 5),
  7: PLAYABLE_CHAMPIONS.filter((c) => c.cost === 7),
};
