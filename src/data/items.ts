import { ComponentItemId, ConsumableItemId, ItemDef, ItemId, TraitId } from '../types/game';

export const BASE_COMPONENT_IDS: ComponentItemId[] = [
  'sword',
  'bow',
  'rod',
  'vest',
  'belt',
  'tear',
  'cloak',
  'glove',
];

export const EMBLEM_COMPONENT_IDS: ComponentItemId[] = ['spatula', 'pan'];

export const COMPONENT_IDS: ComponentItemId[] = [
  ...BASE_COMPONENT_IDS,
  ...EMBLEM_COMPONENT_IDS,
];

export const CONSUMABLE_IDS: ConsumableItemId[] = [
  'item_remover',
  'reforger',
  'champ_duplicator',
];

export const ITEMS: Record<ItemId, ItemDef> = {
  // === 10 OFFICIAL RIOT TFT CRAFTING COMPONENTS (8 Base + Spatula + Frying Pan) ===
  sword: {
    id: 'sword', name: 'Kiếm B.F.', shortName: 'Kiếm', isComponent: true,
    color: '#f59e0b', icon: '⚔️', riotIconFile: 'DA_Component_BFSword.png',
    stats: { adPct: 0.12 },
  },
  bow: {
    id: 'bow', name: 'Cung Gỗ', shortName: 'Cung', isComponent: true,
    color: '#38bdf8', icon: '🏹', riotIconFile: 'DA_Component_RecurveBow.png',
    stats: { as: 0.12 },
  },
  rod: {
    id: 'rod', name: 'Gậy Quá Khổ', shortName: 'Gậy', isComponent: true,
    color: '#a855f7', icon: '🪄', riotIconFile: 'DA_Component_NeedlesslyLargeRod.png',
    stats: { ap: 12 },
  },
  vest: {
    id: 'vest', name: 'Giáp Lưới', shortName: 'Giáp', isComponent: true,
    color: '#94a3b8', icon: '🛡️', riotIconFile: 'DA_Component_ChainVest.png',
    stats: { armor: 22 },
  },
  belt: {
    id: 'belt', name: 'Đai Khổng Lồ', shortName: 'Đai', isComponent: true,
    color: '#ef4444', icon: '❤️', riotIconFile: 'DA_Component_GiantsBelt.png',
    stats: { hp: 160 },
  },
  tear: {
    id: 'tear', name: 'Nước Mắt Nữ Thần', shortName: 'N.Mắt', isComponent: true,
    color: '#60a5fa', icon: '💧', riotIconFile: 'DA_Component_TearOfTheGoddess.png',
    stats: { mana: 15 },
  },
  cloak: {
    id: 'cloak', name: 'Áo Choàng Bạc', shortName: 'Áo Choàng', isComponent: true,
    color: '#22d3ee', icon: '🧥', riotIconFile: 'DA_Component_NegatronCloak.png',
    stats: { mr: 22 },
  },
  glove: {
    id: 'glove', name: 'Găng Đấu Tập', shortName: 'Găng', isComponent: true,
    color: '#fb7185', icon: '🥊', riotIconFile: 'DA_Component_SparringGloves.png',
    stats: { critChance: 0.2 },
  },
  spatula: {
    id: 'spatula', name: 'Xẻng Vàng', shortName: 'Xẻng', isComponent: true,
    color: '#facc15', icon: '🍳', riotIconFile: 'DA_Component_Spatula.png',
    stats: {},
    passive: 'Ghép với mảnh trang bị để tạo Ấn Ban Nhạc (Origin), hoặc ghép Xẻng/Chảo để nhận +1 Slot tướng!',
  },
  pan: {
    id: 'pan', name: 'Chảo Vàng', shortName: 'Chảo', isComponent: true,
    color: '#fbbf24', icon: '🥘', riotIconFile: 'DA_Component_FryingPan.png',
    stats: {},
    passive: 'Ghép với mảnh trang bị để tạo Ấn Hệ (Class), hoặc ghép Chảo/Xẻng để nhận +1 Slot tướng!',
  },

  // === 3 OFFICIAL TFT GAMEPLAY CONSUMABLES ===
  item_remover: {
    id: 'item_remover', name: 'Nam Châm Hủy Trang Bị', shortName: 'Nam Châm',
    isComponent: false, isConsumable: true,
    color: '#38bdf8', icon: '🧲', riotIconFile: 'DA_Consumable_ItemRemover.png',
    stats: {},
    passive: 'Dùng lên tướng để tháo toàn bộ trang bị về kho an toàn mà không phải bán tướng!',
  },
  reforger: {
    id: 'reforger', name: 'Búa Rèn', shortName: 'Búa Rèn',
    isComponent: false, isConsumable: true,
    color: '#f97316', icon: '🔨', riotIconFile: 'DA_Reforger.png',
    stats: {},
    passive: 'Dùng lên tướng để rèn lại toàn bộ trang bị của tướng đó thành trang bị mới cùng bậc!',
  },
  champ_duplicator: {
    id: 'champ_duplicator', name: 'Máy Sao Chép Tướng', shortName: 'Sao Chép',
    isComponent: false, isConsumable: true,
    color: '#facc15', icon: '💎', riotIconFile: 'DA_Consumable_ChampionDuplicator.png',
    stats: {},
    passive: 'Dùng lên tướng bất kỳ để tạo ngay 1 bản sao 1★ của tướng đó lên Hàng Chờ (tự nâng 2★/3★)!',
  },

  // === 36 OFFICIAL STANDARD COMPLETED ITEMS (Mobalytics / MetaTFT Accurate Stats & Passives!) ===
  deathblade: {
    id: 'deathblade', name: 'Kiếm Tử Thần', shortName: 'Kiếm TT', isComponent: false,
    recipe: ['sword', 'sword'], color: '#f59e0b', icon: '🗡️', riotIconFile: 'DA_Deathblade.png',
    stats: { adPct: 0.55, dmgAmp: 0.12 },
    passive: 'Tăng +55% SMCK và +12% Khuếch Đại Sát Thương tổng hợp từ mọi đòn đánh & kỹ năng.',
  },
  giant_slayer: {
    id: 'giant_slayer', name: 'Diệt Khổng Lồ', shortName: 'Diệt KL', isComponent: false,
    recipe: ['sword', 'bow'], color: '#fbbf24', icon: '🔱', riotIconFile: 'DA_GiantSlayer.png',
    stats: { adPct: 0.25, ap: 25, as: 0.2 },
    passive: 'Gây thêm +25% sát thương lên kẻ địch có từ 1400 Máu tối đa trở lên.',
  },
  hextech_gunblade: {
    id: 'hextech_gunblade', name: 'Kiếm Súng Hextech', shortName: 'Kiếm Súng', isComponent: false,
    recipe: ['sword', 'rod'], color: '#34d399', icon: '🔫', riotIconFile: 'DA_HextechGunblade.png',
    stats: { adPct: 0.2, ap: 25, omnivamp: 0.24 },
    passive: 'Hồi máu tương đương 24% sát thương gây ra cho bản thân và đồng minh thấp máu nhất.',
  },
  edge_of_night: {
    id: 'edge_of_night', name: 'Áo Choàng Bóng Tối', shortName: 'Bóng Tối', isComponent: false,
    recipe: ['sword', 'vest'], color: '#818cf8', icon: '🌑', riotIconFile: 'DA_EdgeOfNight.png',
    stats: { adPct: 0.2, armor: 25, as: 0.15 },
    passive: 'Khi tụt dưới 60% máu: xóa mục tiêu đang nhắm, nhận lá chắn 22% máu tối đa và +25% Tốc Đánh!',
  },
  sterak: {
    id: 'sterak', name: 'Móng Vuốt Sterak', shortName: 'Sterak', isComponent: false,
    recipe: ['sword', 'belt'], color: '#ea580c', icon: '🥊', riotIconFile: 'DA_SteraksGage.png',
    stats: { adPct: 0.25, hp: 300 },
    passive: 'Khi tụt dưới 60% máu: tăng +25% Máu tối đa (hồi tương ứng) và +30% SMCK suốt trận!',
  },
  spear_of_shojin: {
    id: 'spear_of_shojin', name: 'Ngọn Giáo Shojin', shortName: 'Shojin', isComponent: false,
    recipe: ['sword', 'tear'], color: '#38bdf8', icon: '⚡', riotIconFile: 'DA_SpearOfShojin.png',
    stats: { adPct: 0.2, ap: 20, mana: 20 },
    passive: 'Mỗi đòn đánh thường hồi thêm +6 Năng Lượng (cộng dồn nhiều trang bị).',
  },
  bloodthirster: {
    id: 'bloodthirster', name: 'Huyết Kiếm', shortName: 'Huyết Kiếm', isComponent: false,
    recipe: ['sword', 'cloak'], color: '#dc2626', icon: '🩸', riotIconFile: 'DA_Bloodthirster.png',
    stats: { adPct: 0.2, ap: 20, mr: 25, omnivamp: 0.22 },
    passive: '22% Hút Máu Toàn Phần. Khi tụt dưới 40% máu, nhận lá chắn bằng 25% máu tối đa!',
  },
  infinity_edge: {
    id: 'infinity_edge', name: 'Vô Cực Kiếm', shortName: 'Vô Cực', isComponent: false,
    recipe: ['sword', 'glove'], color: '#f59e0b', icon: '🗡️', riotIconFile: 'DA_InfinityEdge.png',
    stats: { adPct: 0.35, critChance: 0.35, critDamage: 0.25 },
    passive: 'Kỹ năng có thể Chí Mạng! Nếu kỹ năng đã có thể Chí Mạng, cộng thêm +15% ST Chí Mạng.',
  },
  red_buff: {
    id: 'red_buff', name: 'Bùa Đỏ', shortName: 'Bùa Đỏ', isComponent: false,
    recipe: ['bow', 'bow'], color: '#ef4444', icon: '🔥', riotIconFile: 'DA_RedBuff.png',
    stats: { as: 0.42, dmgAmp: 0.08 },
    passive: 'Đòn đánh và kỹ năng thiêu đốt kẻ địch trong 5 giây (giảm hồi máu) và tăng +8% Sát Thương.',
  },
  guinsoo: {
    id: 'guinsoo', name: 'Cuồng Đao Guinsoo', shortName: 'Cuồng Đao', isComponent: false,
    recipe: ['bow', 'rod'], color: '#f97316', icon: '🔥', riotIconFile: 'DA_GuinsoosRageblade.png',
    stats: { as: 0.15, ap: 15 },
    passive: 'Mỗi 1 giây trong giao tranh cộng dồn +7% Tốc Đánh vĩnh viễn (không giới hạn cộng dồn)!',
  },
  titan_resolve: {
    id: 'titan_resolve', name: 'Quyền Năng Khổng Lồ', shortName: 'Quyền Năng', isComponent: false,
    recipe: ['bow', 'vest'], color: '#fbbf24', icon: '🦾', riotIconFile: 'DA_TitansResolve.png',
    stats: { as: 0.15, armor: 25 },
    passive: 'Khi đánh hoặc nhận ST cộng dồn +2% SMCK & +2 SMPT (tối đa 25). Đủ 25 tầng: +20 Giáp/KP, +15% Máu & Miễn Khống Chế!',
  },
  rapid_firecannon: {
    id: 'rapid_firecannon', name: 'Nanh Nashor', shortName: 'Nanh Nashor', isComponent: false,
    recipe: ['bow', 'belt'], color: '#a855f7', icon: '🦷', riotIconFile: 'DA_NashorsTooth.png',
    stats: { as: 0.15, ap: 25, hp: 180 },
    passive: 'Sau khi tung kỹ năng tăng ngay +45% Tốc Đánh trong 5 giây!',
  },
  statikk: {
    id: 'statikk', name: 'Dao Điện Statikk', shortName: 'Dao Điện', isComponent: false,
    recipe: ['bow', 'tear'], color: '#38bdf8', icon: '🌩️', riotIconFile: 'DA_StatikkShiv.png',
    stats: { as: 0.22, ap: 18, mana: 15 },
    passive: 'Mỗi đòn đánh thứ 3 phóng tia sét lan sang 4 kẻ địch gây ST phép và giảm 30% Kháng Phép trong 5s.',
  },
  krakens_fury: {
    id: 'krakens_fury', name: 'Thịnh Nộ Thủy Quái', shortName: 'Thủy Quái', isComponent: false,
    recipe: ['bow', 'cloak'], color: '#22d3ee', icon: '🔱', riotIconFile: 'DA_KrakensFury.png',
    stats: { as: 0.2, mr: 20, adPct: 0.15 },
    passive: 'Mỗi đòn đánh cộng dồn +4% SMCK (tối đa 20 tầng). Đủ 20 tầng nhận ngay +30% Tốc Đánh!',
  },
  last_whisper: {
    id: 'last_whisper', name: 'Cung Xanh', shortName: 'Cung Xanh', isComponent: false,
    recipe: ['bow', 'glove'], color: '#4ade80', icon: '🏹', riotIconFile: 'DA_LastWhisper.png',
    stats: { adPct: 0.2, as: 0.25, critChance: 0.2 },
    passive: 'Đòn đánh và kỹ năng giảm 30% Giáp mục tiêu trong 4 giây.',
  },
  rabadon: {
    id: 'rabadon', name: 'Mũ Phù Thủy Rabadon', shortName: 'Mũ Phù Thủy', isComponent: false,
    recipe: ['rod', 'rod'], color: '#a855f7', icon: '🎩', riotIconFile: 'DA_RabadonsDeathcap.png',
    stats: { ap: 55, dmgAmp: 0.18 },
    passive: 'Cộng +55 SMPT và tăng +18% Khuếch Đại Sát Thương tổng hợp.',
  },
  crownguard: {
    id: 'crownguard', name: 'Vương Miện Hoàng Gia', shortName: 'Vương Miện', isComponent: false,
    recipe: ['rod', 'vest'], color: '#facc15', icon: '👑', riotIconFile: 'DA_Crownguard.png',
    stats: { ap: 25, armor: 25, hp: 150 },
    passive: 'Đầu trận nhận lá chắn 25% Máu tối đa; khi vỡ lá chắn hoặc sau 8 giây nhận thêm +35 SMPT!',
  },
  morello: {
    id: 'morello', name: 'Quỷ Thư Morello', shortName: 'Quỷ Thư', isComponent: false,
    recipe: ['rod', 'belt'], color: '#10b981', icon: '📖', riotIconFile: 'DA_Morellonomicon.png',
    stats: { ap: 32, hp: 220, as: 0.15 },
    passive: 'Kỹ năng thiêu đốt kẻ địch trong 5 giây gây sát thương chuẩn theo % Máu tối đa.',
  },
  archangel: {
    id: 'archangel', name: 'Quyền Trượng Thiên Thần', shortName: 'Thiên Thần', isComponent: false,
    recipe: ['rod', 'tear'], color: '#60a5fa', icon: '✨', riotIconFile: 'DA_ArchangelsStaff.png',
    stats: { ap: 25, mana: 20 },
    passive: 'Mỗi 4 giây trong giao tranh cộng dồn +20 Sức Mạnh Phép Thuật vĩnh viễn!',
  },
  ionic_spark_item: {
    id: 'ionic_spark_item', name: 'Nỏ Sét', shortName: 'Nỏ Sét', isComponent: false,
    recipe: ['rod', 'cloak'], color: '#c084fc', icon: '⚡', riotIconFile: 'DA_IonicSpark.png',
    stats: { ap: 20, mr: 30, hp: 180 },
    passive: 'Giảm 30% Kháng Phép kẻ địch trong 2 ô và giật sét gây 160% Mana tối đa thành ST phép khi chúng tung chiêu!',
  },
  jeweled_gauntlet: {
    id: 'jeweled_gauntlet', name: 'Găng Bảo Thạch', shortName: 'Găng Bảo Thạch', isComponent: false,
    recipe: ['rod', 'glove'], color: '#c084fc', icon: '💎', riotIconFile: 'DA_JeweledGauntlet.png',
    stats: { ap: 38, critChance: 0.35, critDamage: 0.25 },
    passive: 'Kỹ năng phép thuật có thể Chí Mạng cực mạnh (+25% ST Chí Mạng)!',
  },
  bramble_vest: {
    id: 'bramble_vest', name: 'Áo Choàng Gai', shortName: 'Giáp Gai', isComponent: false,
    recipe: ['vest', 'vest'], color: '#94a3b8', icon: '🦔', riotIconFile: 'DA_BrambleVest.png',
    stats: { armor: 65, hpPct: 0.07 },
    passive: 'Giảm 50% sát thương cộng thêm từ đòn Chí Mạng và mỗi 2 giây tỏa gai gây 95 ST phép xung quanh.',
  },
  sunfire_cape: {
    id: 'sunfire_cape', name: 'Áo Choàng Lửa', shortName: 'Giáp Lửa', isComponent: false,
    recipe: ['vest', 'belt'], color: '#f97316', icon: '☄️', riotIconFile: 'DA_SunfireCape.png',
    stats: { armor: 28, hp: 320 },
    passive: 'Mỗi 2 giây thiêu đốt kẻ địch trong 2 ô gây sát thương chuẩn theo % Máu tối đa.',
  },
  protectors_vow: {
    id: 'protectors_vow', name: 'Lời Thề Hộ Vệ', shortName: 'Hộ Vệ', isComponent: false,
    recipe: ['vest', 'tear'], color: '#38bdf8', icon: '🛡️', riotIconFile: 'DA_ProtectorsVow.png',
    stats: { armor: 25, mana: 30 },
    passive: 'Khi tụt dưới 45% máu nhận lá chắn 25% máu tối đa và +25 Giáp & +25 Kháng Phép!',
  },
  gargoyle: {
    id: 'gargoyle', name: 'Thú Tượng Thạch Giáp', shortName: 'Thạch Giáp', isComponent: false,
    recipe: ['vest', 'cloak'], color: '#cbd5e1', icon: '🗿', riotIconFile: 'DA_GargoyleStoneplate.png',
    stats: { armor: 35, mr: 35, hp: 150 },
    passive: 'Tăng +12 Giáp & +12 Kháng Phép cho mỗi kẻ địch đang nhắm đánh bản thân!',
  },
  steadfast_heart: {
    id: 'steadfast_heart', name: 'Trái Tim Kiên Định', shortName: 'Kiên Định', isComponent: false,
    recipe: ['vest', 'glove'], color: '#fb7185', icon: '💗', riotIconFile: 'DA_SteadfastHeart.png',
    stats: { armor: 25, hp: 260, critChance: 0.2, dmgReduction: 0.16 },
    passive: 'Giảm 16% mọi sát thương gánh chịu khi còn trên 50% máu (8% khi dưới 50%).',
  },
  warmog: {
    id: 'warmog', name: 'Giáp Máu Warmog', shortName: 'Giáp Máu', isComponent: false,
    recipe: ['belt', 'belt'], color: '#22c55e', icon: '💚', riotIconFile: 'DA_WarmogsArmor.png',
    stats: { hp: 600, hpPct: 0.12 },
    passive: 'Tăng +600 Máu & +12% Máu tối đa. Hồi 2.5% Máu tối đa mỗi giây trong suốt giao tranh!',
  },
  redemption: {
    id: 'redemption', name: 'Dây Chuyền Chuộc Tội', shortName: 'Chuộc Tội', isComponent: false,
    recipe: ['belt', 'tear'], color: '#4ade80', icon: '💚', riotIconFile: 'DA_Redemption.png',
    stats: { hp: 260, mana: 20 },
    passive: 'Mỗi 5 giây hồi 16% máu đã mất cho toàn bộ đồng minh trong 2 ô!',
  },
  evenshroud: {
    id: 'evenshroud', name: 'Giáp Vai Nguyệt Thần', shortName: 'Nguyệt Thần', isComponent: false,
    recipe: ['belt', 'cloak'], color: '#818cf8', icon: '🌙', riotIconFile: 'DA_Evenshroud.png',
    stats: { hp: 280, mr: 25, armor: 25 },
    passive: 'Giảm 30% Giáp kẻ địch trong 2 ô và nhận thêm +25 Giáp/Kháng Phép đầu trận!',
  },
  guardbreaker: {
    id: 'guardbreaker', name: 'Chùy Xuyên Phá', shortName: 'Xuyên Phá', isComponent: false,
    recipe: ['belt', 'glove'], color: '#facc15', icon: '🔨', riotIconFile: 'DA_Guardbreaker.png',
    stats: { hp: 220, as: 0.2, ap: 20, adPct: 0.2, critChance: 0.2 },
    passive: 'Gây thêm +25% sát thương lên mục tiêu đang có lá chắn!',
  },
  blue_buff: {
    id: 'blue_buff', name: 'Bùa Xanh', shortName: 'Bùa Xanh', isComponent: false,
    recipe: ['tear', 'tear'], color: '#2563eb', icon: '🔮', riotIconFile: 'DA_BlueBuff.png',
    stats: { mana: 40, ap: 20, adPct: 0.2 },
    passive: 'Giảm 10 Mana tối đa, hồi ngay +15 Mana sau khi tung chiêu & tăng +10% ST khi tham gia hạ gục!',
  },
  adaptive_helm: {
    id: 'adaptive_helm', name: 'Mũ Thích Nghi', shortName: 'Thích Nghi', isComponent: false,
    recipe: ['tear', 'cloak'], color: '#38bdf8', icon: '🪖', riotIconFile: 'DA_AdaptiveHelm.png',
    stats: { mana: 20, mr: 25, ap: 20 },
    passive: 'Hàng trên: +40 Giáp & +40 Kháng Phép. Hàng sau: +20 SMPT & hồi +10 Mana mỗi 3 giây!',
  },
  hand_of_justice: {
    id: 'hand_of_justice', name: 'Bàn Tay Công Lý', shortName: 'Công Lý', isComponent: false,
    recipe: ['tear', 'glove'], color: '#fbbf24', icon: '✋', riotIconFile: 'DA_HandOfJustice.png',
    stats: { mana: 15, critChance: 0.2, adPct: 0.22, ap: 22, omnivamp: 0.18 },
    passive: 'Tăng mạnh cả SMCK, SMPT lẫn 18% Hút Máu Toàn Phần cực linh hoạt!',
  },
  dragons_claw: {
    id: 'dragons_claw', name: 'Vuốt Rồng', shortName: 'Vuốt Rồng', isComponent: false,
    recipe: ['cloak', 'cloak'], color: '#22d3ee', icon: '🐉', riotIconFile: 'DA_DragonsClaw.png',
    stats: { mr: 75, hpPct: 0.09 },
    passive: 'Tăng +75 Kháng Phép & +9% Máu tối đa. Mỗi 2 giây hồi 3% Máu tối đa!',
  },
  quicksilver: {
    id: 'quicksilver', name: 'Áo Choàng Thủy Ngân', shortName: 'Thủy Ngân', isComponent: false,
    recipe: ['cloak', 'glove'], color: '#e2e8f0', icon: '🌪️', riotIconFile: 'DA_Quicksilver.png',
    stats: { mr: 25, as: 0.3, critChance: 0.2 },
    passive: 'Miễn nhiễm khống chế 15 giây đầu và cộng thêm +4% Tốc Đánh mỗi 2 giây!',
  },
  thiefs_gloves: {
    id: 'thiefs_gloves', name: 'Găng Đạo Tặc', shortName: 'Đạo Tặc', isComponent: false,
    recipe: ['glove', 'glove'], color: '#ec4899', icon: '🧤', riotIconFile: 'DA_ThiefsGloves.png',
    stats: { hp: 200, critChance: 0.25 },
    passive: 'Đầu mỗi giao tranh tự động trang bị thêm 2 trang bị hoàn chỉnh ngẫu nhiên cực mạnh!',
  },
  // Legacy alias kept for compatibility with existing saves/references
  frozen_heart: {
    id: 'frozen_heart', name: 'Băng Giáp Vĩnh Cửu', shortName: 'Băng Giáp', isComponent: false,
    color: '#0ea5e9', icon: '❄️', riotIconFile: 'DA_ProtectorsVow.png',
    stats: { armor: 28, mana: 30 },
    passive: 'Khi tụt dưới 45% máu nhận lá chắn lớn và +25 Giáp & Kháng Phép.',
  },

  // === 3 TACTICIAN +1 TEAM SIZE ITEMS (SPATULA / FRYING PAN COMBOS!) ===
  tacticians_crown: {
    id: 'tacticians_crown', name: 'Vương Miện Chiến Thuật Gia', shortName: 'V.Miện +1', isComponent: false,
    recipe: ['spatula', 'spatula'], grantsTeamSize: 1,
    color: '#facc15', icon: '👑', riotIconFile: 'DA_TacticiansCrown.png',
    stats: { hp: 100, ad: 10, ap: 10 },
    passive: 'Tăng ngay +1 GIỚI HẠN SỐ TƯỚNG trên bàn cờ! (Có tác dụng ngay khi mang trên tướng hoặc hàng chờ)',
  },
  tacticians_cape: {
    id: 'tacticians_cape', name: 'Áo Choàng Chiến Thuật Gia', shortName: 'Áo +1', isComponent: false,
    recipe: ['spatula', 'pan'], grantsTeamSize: 1,
    color: '#38bdf8', icon: '🧥', riotIconFile: 'DA_TacticiansCape.png',
    stats: { as: 0.18, hp: 120 },
    passive: 'Tăng ngay +1 GIỚI HẠN SỐ TƯỚNG trên bàn cờ & +18% Tốc Đánh!',
  },
  tacticians_shield: {
    id: 'tacticians_shield', name: 'Khiên Chiến Thuật Gia', shortName: 'Khiên +1', isComponent: false,
    recipe: ['pan', 'pan'], grantsTeamSize: 1,
    color: '#c084fc', icon: '🛡️', riotIconFile: 'DA_TacticiansShield.png',
    stats: { armor: 25, mr: 25, hp: 150 },
    passive: 'Tăng ngay +1 GIỚI HẠN SỐ TƯỚNG trên bàn cờ & +25 Giáp/Kháng Phép!',
  },

  // === 8 OFFICIAL SET 19 ORIGIN EMBLEMS (XẺNG VÀNG / SPATULA + 8 BASE COMPONENTS) ===
  emblem_pentakill: {
    id: 'emblem_pentakill', name: 'Ấn Pentakill', shortName: 'Ấn Penta', isComponent: false,
    recipe: ['spatula', 'sword'], grantsTrait: 'pentakill',
    color: '#ef4444', icon: '🎸', riotIconFile: 'DA_Pentakill19_Emblem.png',
    stats: { ad: 15, hp: 120 },
    passive: 'Người mang nhận thêm Tộc Pentakill! (Xẻng + Kiếm B.F.)',
  },
  emblem_classical: {
    id: 'emblem_classical', name: 'Ấn Cổ Điển', shortName: 'Ấn Cổ Điển', isComponent: false,
    recipe: ['spatula', 'bow'], grantsTrait: 'classical',
    color: '#facc15', icon: '🎻', riotIconFile: 'DA_Virtuosos19_Emblem.png',
    stats: { as: 0.18, hp: 100 },
    passive: 'Người mang nhận thêm Tộc Cổ Điển! (Xẻng + Cung Gỗ)',
  },
  emblem_kda: {
    id: 'emblem_kda', name: 'Ấn K/DA', shortName: 'Ấn K/DA', isComponent: false,
    recipe: ['spatula', 'rod'], grantsTrait: 'kda',
    color: '#e879f9', icon: '🎤', riotIconFile: 'DA_KDA19_Emblem.png',
    stats: { ap: 20, hp: 100 },
    passive: 'Người mang nhận thêm Tộc K/DA (tính đủ sao vào mốc K/DA)! (Xẻng + Gậy Quá Khổ)',
  },
  emblem_beachpop: {
    id: 'emblem_beachpop', name: 'Ấn Beach Pop', shortName: 'Ấn Beach', isComponent: false,
    recipe: ['spatula', 'tear'], grantsTrait: 'beachpop',
    color: '#06b6d4', icon: '🏖️', riotIconFile: 'DA_Oceansong19_Emblem.png',
    stats: { mana: 20, hp: 100 },
    passive: 'Người mang nhận thêm Tộc Beach Pop! (Xẻng + Nước Mắt)',
  },
  emblem_heartsteel: {
    id: 'emblem_heartsteel', name: 'Ấn HEARTSTEEL', shortName: 'Ấn H.Steel', isComponent: false,
    recipe: ['spatula', 'vest'], grantsTrait: 'heartsteel',
    color: '#fb7185', icon: '❤️', riotIconFile: 'DA_Heartsteel19_Emblem.png',
    stats: { armor: 24, hp: 120 },
    passive: 'Người mang nhận thêm Tộc HEARTSTEEL! (Xẻng + Giáp Lưới)',
  },
  emblem_ionicspark: {
    id: 'emblem_ionicspark', name: 'Ấn Ionic Spark', shortName: 'Ấn Ionic', isComponent: false,
    recipe: ['spatula', 'cloak'], grantsTrait: 'ionicspark',
    color: '#a855f7', icon: '⚡', riotIconFile: 'DA_IonicSpark19_Emblem.png',
    stats: { mr: 24, hp: 120 },
    passive: 'Người mang nhận thêm Tộc Ionic Spark! (Xẻng + Áo Choàng Bạc)',
  },
  emblem_illbeats: {
    id: 'emblem_illbeats', name: 'Ấn ILLBEATS', shortName: 'Ấn Illbeats', isComponent: false,
    recipe: ['spatula', 'belt'], grantsTrait: 'illbeats',
    color: '#c084fc', icon: '🎛️', riotIconFile: 'DA_Illbeats19_Emblem.png',
    stats: { hp: 240 },
    passive: 'Người mang nhận thêm Tộc ILLBEATS! (Xẻng + Đai Khổng Lồ)',
  },
  emblem_rock: {
    id: 'emblem_rock', name: 'Ấn Rock', shortName: 'Ấn Rock', isComponent: false,
    recipe: ['spatula', 'glove'], grantsTrait: 'rock',
    color: '#f97316', icon: '🤘', riotIconFile: 'DA_DemonVision19_Emblem.png',
    stats: { critChance: 0.22, hp: 120 },
    passive: 'Người mang nhận thêm Tộc Rock! (Xẻng + Găng Đấu Tập)',
  },

  // === 8 OFFICIAL SET 19 CLASS EMBLEMS (CHẢO VÀNG / FRYING PAN + 8 BASE COMPONENTS) ===
  emblem_hitmaker: {
    id: 'emblem_hitmaker', name: 'Ấn Hitmaker', shortName: 'Ấn Hitmaker', isComponent: false,
    recipe: ['pan', 'sword'], grantsTrait: 'hitmaker',
    color: '#fb923c', icon: '🎯', riotIconFile: 'DA_Hitmaker19_Emblem.png',
    stats: { ad: 18 },
    passive: 'Người mang nhận thêm Hệ Hitmaker! (Chảo + Kiếm B.F.)',
  },
  emblem_swiftstriker: {
    id: 'emblem_swiftstriker', name: 'Ấn Tốc Kích', shortName: 'Ấn Tốc Kích', isComponent: false,
    recipe: ['pan', 'bow'], grantsTrait: 'swiftstriker',
    color: '#38bdf8', icon: '💨', riotIconFile: 'DA_Swiftstriker19_Emblem.png',
    stats: { as: 0.22 },
    passive: 'Người mang nhận thêm Hệ Tốc Kích! (Chảo + Cung Gỗ)',
  },
  emblem_arcanist: {
    id: 'emblem_arcanist', name: 'Ấn Pháp Sư', shortName: 'Ấn Pháp Sư', isComponent: false,
    recipe: ['pan', 'rod'], grantsTrait: 'arcanist',
    color: '#a855f7', icon: '🔮', riotIconFile: 'DA_Arcanist19_Emblem.png',
    stats: { ap: 25 },
    passive: 'Người mang nhận thêm Hệ Pháp Sư! (Chảo + Gậy Quá Khổ)',
  },
  emblem_prodigy: {
    id: 'emblem_prodigy', name: 'Ấn Phi Thường', shortName: 'Ấn Phi Thường', isComponent: false,
    recipe: ['pan', 'tear'], grantsTrait: 'prodigy',
    color: '#60a5fa', icon: '✨', riotIconFile: 'DA_Prodigy19_Emblem.png',
    stats: { mana: 22 },
    passive: 'Người mang nhận thêm Hệ Phi Thường! (Chảo + Nước Mắt)',
  },
  emblem_bodyguard: {
    id: 'emblem_bodyguard', name: 'Ấn Vệ Sĩ', shortName: 'Ấn Vệ Sĩ', isComponent: false,
    recipe: ['pan', 'vest'], grantsTrait: 'bodyguard',
    color: '#94a3b8', icon: '🛡️', riotIconFile: 'DA_Bodyguard19_Emblem.png',
    stats: { armor: 28, hp: 120 },
    passive: 'Người mang nhận thêm Hệ Vệ Sĩ! (Chảo + Giáp Lưới)',
  },
  emblem_slayer: {
    id: 'emblem_slayer', name: 'Ấn Đồ Tể', shortName: 'Ấn Đồ Tể', isComponent: false,
    recipe: ['pan', 'cloak'], grantsTrait: 'slayer',
    color: '#f43f5e', icon: '⚔️', riotIconFile: 'DA_Mosher19_Emblem.png',
    stats: { mr: 24, omnivamp: 0.12 },
    passive: 'Người mang nhận thêm Hệ Đồ Tể! (Chảo + Áo Choàng Bạc)',
  },
  emblem_frontman: {
    id: 'emblem_frontman', name: 'Ấn Hát Chính', shortName: 'Ấn Hát Chính', isComponent: false,
    recipe: ['pan', 'belt'], grantsTrait: 'frontman',
    color: '#f59e0b', icon: '🎙️', riotIconFile: 'DA_Frontman19_Emblem.png',
    stats: { hp: 240 },
    passive: 'Người mang nhận thêm Hệ Hát Chính! (Chảo + Đai Khổng Lồ)',
  },
  emblem_renegade: {
    id: 'emblem_renegade', name: 'Ấn Ngoại Đạo', shortName: 'Ấn Ngoại Đạo', isComponent: false,
    recipe: ['pan', 'glove'], grantsTrait: 'renegade',
    color: '#ec4899', icon: '🗡️', riotIconFile: 'DA_Renegade19_Emblem.png',
    stats: { critChance: 0.22, ad: 12 },
    passive: 'Người mang nhận thêm Hệ Ngoại Đạo! (Chảo + Găng Đấu Tập)',
  },

  // === 6 SPECIAL SET 19 UNCRAFTABLE EMBLEMS (ONLY VIA AUGMENTS, CAROUSEL, GOLD ORBS, REFORGER) ===
  emblem_truedamage: {
    id: 'emblem_truedamage', name: 'Ấn True Damage', shortName: 'Ấn T.Dmg', isComponent: false,
    grantsTrait: 'truedamage',
    color: '#22d3ee', icon: '💎', riotIconFile: 'DA_TrueDamage19_Emblem.png',
    stats: { as: 0.18, hp: 150 },
    passive: 'Ấn đặc biệt (Không thể ghép): Người mang nhận thêm Tộc True Damage!',
  },
  emblem_jazz: {
    id: 'emblem_jazz', name: 'Ấn Jazz', shortName: 'Ấn Jazz', isComponent: false,
    grantsTrait: 'jazz',
    color: '#f59e0b', icon: '🎷', riotIconFile: 'DA_Jazz19_Emblem.png',
    stats: { hp: 180, ap: 15 },
    passive: 'Ấn đặc biệt (Không thể ghép): Người mang nhận thêm Tộc Jazz!',
  },
  emblem_hyperpop: {
    id: 'emblem_hyperpop', name: 'Ấn Hyperpop', shortName: 'Ấn Hyper', isComponent: false,
    grantsTrait: 'hyperpop',
    color: '#f472b6', icon: '🎉', riotIconFile: 'DA_Hyperpop19_Emblem.png',
    stats: { mana: 20, as: 0.18 },
    passive: 'Ấn đặc biệt (Không thể ghép): Người mang nhận thêm Tộc Hyperpop!',
  },
  emblem_choreographer: {
    id: 'emblem_choreographer', name: 'Ấn Biên Đạo', shortName: 'Ấn Biên Đạo', isComponent: false,
    grantsTrait: 'choreographer',
    color: '#38bdf8', icon: '💃', riotIconFile: 'DA_Choreographer19_Emblem.png',
    stats: { ap: 20, as: 0.15 },
    passive: 'Ấn đặc biệt (Không thể ghép): Người mang nhận thêm Hệ Biên Đạo!',
  },
  emblem_juggernaut: {
    id: 'emblem_juggernaut', name: 'Ấn Dũng Sĩ', shortName: 'Ấn Dũng Sĩ', isComponent: false,
    grantsTrait: 'juggernaut',
    color: '#22c55e', icon: '🦾', riotIconFile: 'DA_Juggernaut19_Emblem.png',
    stats: { hp: 250, armor: 20 },
    passive: 'Ấn đặc biệt (Không thể ghép): Người mang nhận thêm Hệ Dũng Sĩ!',
  },
  emblem_manager: {
    id: 'emblem_manager', name: 'Ấn Quản Lý', shortName: 'Ấn Quản Lý', isComponent: false,
    grantsTrait: 'manager',
    color: '#facc15', icon: '💼', riotIconFile: 'DA_Manager19_Emblem.png',
    stats: { hp: 180, ad: 12, ap: 12 },
    passive: 'Ấn đặc biệt (Không thể ghép): Người mang nhận thêm Hệ Quản Lý!',
  },
};

export const COMPLETED_ITEMS: ItemDef[] = Object.values(ITEMS).filter(
  (it) => !it.isComponent && !it.isConsumable && !it.grantsTrait && !it.grantsTeamSize && it.id !== 'frozen_heart'
);

export const EMBLEM_ITEMS: ItemDef[] = Object.values(ITEMS).filter((it) => Boolean(it.grantsTrait));
export const CRAFTABLE_EMBLEM_ITEMS: ItemDef[] = EMBLEM_ITEMS.filter((it) => Boolean(it.recipe));
export const SPECIAL_EMBLEM_ITEMS: ItemDef[] = EMBLEM_ITEMS.filter((it) => !it.recipe);
export const TACTICIAN_ITEMS: ItemDef[] = Object.values(ITEMS).filter((it) => Boolean(it.grantsTeamSize));

export function isComponentItem(id: ItemId): id is ComponentItemId {
  return ITEMS[id]?.isComponent ?? false;
}

export function isConsumableItem(id: ItemId): id is ConsumableItemId {
  return ITEMS[id]?.isConsumable ?? false;
}

export function getItemGrantedTrait(id: ItemId): TraitId | null {
  return ITEMS[id]?.grantsTrait ?? null;
}

export function combineComponents(a: ComponentItemId, b: ComponentItemId): ItemId | null {
  for (const item of Object.values(ITEMS)) {
    if (!item.recipe) continue;
    const [r1, r2] = item.recipe;
    if ((r1 === a && r2 === b) || (r1 === b && r2 === a)) {
      return item.id;
    }
  }
  return null;
}

export function getRiotItemIconUrl(itemId: ItemId): string | null {
  const f = ITEMS[itemId]?.riotIconFile;
  return f ? `https://ddragon.leagueoflegends.com/cdn/16.23.1/img/tft-item/${f}` : null;
}

export interface ItemMetaInfo {
  tier: 'S' | 'A' | 'B';
  avgPlace: string;
  bestFor: string;
  category: string;
}

const ITEM_META_TABLE: Partial<Record<ItemId, ItemMetaInfo>> = {
  guinsoo: { tier: 'S', avgPlace: '#3.95', bestFor: 'Xạ Thủ & Đánh Tay (Kai\'Sa, Jinx, Aphelios, Ashe)', category: 'Chủ lực Tốc Đánh' },
  spear_of_shojin: { tier: 'S', avgPlace: '#3.98', bestFor: 'Pháp Sư & Xả Chiêu (Ahri, Seraphine, Lux, Ezreal)', category: 'Hồi Năng Lượng' },
  infinity_edge: { tier: 'S', avgPlace: '#4.02', bestFor: 'Chủ lực SMCK (Samira, Caitlyn, Kayn, Viego)', category: 'Sát thương Vật lý' },
  jeweled_gauntlet: { tier: 'S', avgPlace: '#4.05', bestFor: 'Pháp Sư Dồn Sát Thương (Ahri, Karthus, Lux, Zoe)', category: 'Sát thương Phép' },
  warmog: { tier: 'S', avgPlace: '#4.04', bestFor: 'Chống Chịu Chính (Garen, Braum, Sett, Illaoi)', category: 'Chống chịu Máu' },
  gargoyle: { tier: 'S', avgPlace: '#4.06', bestFor: 'Đỡ Đòn Đơn Tuyến Đầu (Braum, Taric, K\'Sante)', category: 'Chống chịu Song Giáp' },
  bloodthirster: { tier: 'S', avgPlace: '#3.99', bestFor: 'Đấu Sĩ Cận Chiến (Yone, Olaf, Viego, Briar, Sett)', category: 'Hồi phục & Khiên' },
  titan_resolve: { tier: 'S', avgPlace: '#4.03', bestFor: 'Đấu Sĩ Cộng Dồn (Yone, Mordekaiser, Olaf, Kayn)', category: 'Đấu sĩ Công/Thủ' },
  blue_buff: { tier: 'S', avgPlace: '#3.96', bestFor: 'Tướng Mana Thấp (Ahri, Ezreal, Akali, Sona)', category: 'Hồi Năng Lượng' },
  red_buff: { tier: 'S', avgPlace: '#4.01', bestFor: 'Áp Dụng Giảm Hồi Máu & Tốc Đánh (Jinx, Twitch, Xayah)', category: 'Thiêu Đốt & Tốc Đánh' },
  sunfire_cape: { tier: 'A', avgPlace: '#4.14', bestFor: 'Đỡ Đòn Đầu Trận (Garen, Lillia, Amumu, Rell)', category: 'Thiêu Đốt Tuyến Đầu' },
  morello: { tier: 'S', avgPlace: '#4.05', bestFor: 'Pháp Sư Diện Rộng (Seraphine, Karthus, Malzahar, Sona)', category: 'Thiêu Đốt Diện Rộng' },
  last_whisper: { tier: 'A', avgPlace: '#4.11', bestFor: 'Phá Giáp Đội Hình SMCK (Samira, Caitlyn, Twitch, Xayah)', category: 'Xuyên Giáp Vật Lý' },
  ionic_spark_item: { tier: 'A', avgPlace: '#4.10', bestFor: 'Giảm Kháng Phép Tuyến Đầu (Neeko, Ekko, Mordekaiser)', category: 'Xuyên Kháng Phép' },
  evenshroud: { tier: 'A', avgPlace: '#4.12', bestFor: 'Đỡ Đòn Phá Giáp (Sett, Braum, Tahm Kench)', category: 'Xuyên Giáp Tuyến Đầu' },
  rapid_firecannon: { tier: 'A', avgPlace: '#4.13', bestFor: 'Pháp Sư Cần Tốc Đánh (Ahri, Azir, Twisted Fate, Kai\'Sa)', category: 'Tốc Đánh & SMPT' },
  hand_of_justice: { tier: 'A', avgPlace: '#4.09', bestFor: 'Sát Thủ & Đấu Sĩ Linh Hoạt (Akali, Katarina, Rakan)', category: 'Linh Hoạt Hút Máu' },
  sterak: { tier: 'A', avgPlace: '#4.11', bestFor: 'Đấu Sĩ Sống Sót (Sett, Olaf, Vi, Darius)', category: 'Đấu Sĩ Máu & SMCK' },
  crownguard: { tier: 'A', avgPlace: '#4.15', bestFor: 'Đỡ Đòn Phép Thuật (Neeko, Ekko, Kennen, Swain)', category: 'Lá Chắn & SMPT' },
  archangel: { tier: 'A', avgPlace: '#4.12', bestFor: 'Pháp Sư Đánh Kéo Dài (Karthus, Sona, Seraphine, Lux)', category: 'Tăng Tiến SMPT' },
  rabadon: { tier: 'A', avgPlace: '#4.14', bestFor: 'Pháp Sư Thuần Sát Thương (Ahri, Lux, Zoe, Karthus)', category: 'Khuếch Đại Phép' },
  deathblade: { tier: 'A', avgPlace: '#4.16', bestFor: 'Xạ Thủ SMCK Thuần (Caitlyn, Jhin, Aphelios, Draven)', category: 'Khuếch Đại Vật Lý' },
  giant_slayer: { tier: 'A', avgPlace: '#4.13', bestFor: 'Diệt Chống Chịu Nhiều Máu (Kai\'Sa, Ezreal, Jinx)', category: 'Diệt Tank' },
  hextech_gunblade: { tier: 'A', avgPlace: '#4.08', bestFor: 'Hồi Máu Cho Tuyến Đầu (Ahri, Kai\'Sa, Malzahar)', category: 'Hút Máu Đồng Đội' },
  edge_of_night: { tier: 'A', avgPlace: '#4.07', bestFor: 'Sát Thủ / Cận Chiến (Viego, Kayn, Yone, Akali)', category: 'Sinh Tồn Chủ Lực' },
  bramble_vest: { tier: 'A', avgPlace: '#4.18', bestFor: 'Khắc Chế Đội Hình Chí Mạng (Braum, Garen, Amumu)', category: 'Kháng Vật Lý' },
  dragons_claw: { tier: 'A', avgPlace: '#4.16', bestFor: 'Khắc Chế Đội Hình Phép (Taric, Braum, Illaoi)', category: 'Kháng Phép & Hồi Máu' },
  redemption: { tier: 'S', avgPlace: '#4.04', bestFor: 'Đỡ Đòn Hồi Máu Diện Rộng (Braum, Taric, Amumu)', category: 'Hồi Máu & Giảm ST' },
  protectors_vow: { tier: 'A', avgPlace: '#4.10', bestFor: 'Đỡ Đòn Tung Chiêu Sớm (Sejuani, Amumu, Rell, Braum)', category: 'Khởi Động & Lá Chắn' },
  steadfast_heart: { tier: 'A', avgPlace: '#4.17', bestFor: 'Đỡ Đòn Giảm Sát Thương (Sett, Tahm Kench, Garen)', category: 'Chống Chịu Giảm ST' },
  adaptive_helm: { tier: 'A', avgPlace: '#4.11', bestFor: 'Linh Hoạt Hồi Mana / Tank (Ekko, Seraphine, Illaoi)', category: 'Đa Dụng Hồi Mana' },
  guardbreaker: { tier: 'A', avgPlace: '#4.15', bestFor: 'Phá Lá Chắn (Samira, Kai\'Sa, Ezreal, Akali)', category: 'Khuếch Đại ST' },
  statikk: { tier: 'A', avgPlace: '#4.16', bestFor: 'Phá Kháng Phép Từ Xa (Twisted Fate, Zeri, Seraphine)', category: 'Xuyên Kháng Phép' },
  krakens_fury: { tier: 'A', avgPlace: '#4.14', bestFor: 'Xạ Thủ Đánh Lâu Dài (Aphelios, Jinx, Twitch, Ashe)', category: 'Cộng Dồn Vật Lý' },
  quicksilver: { tier: 'B', avgPlace: '#4.24', bestFor: 'Chủ Lực Cận Chiến Né Khống Chế (Olaf, Yone, Kayn)', category: 'Miễn Khống Chế' },
  thiefs_gloves: { tier: 'S', avgPlace: '#3.94', bestFor: 'Tướng Phụ Đa Năng / 5 Vàng (Rakan, Smeech, Qiyana)', category: 'Đa Dụng Giá Trị Cao' },
  tacticians_crown: { tier: 'S', avgPlace: '#3.35', bestFor: 'Mọi Đội Hình (+1 Slot Tướng)', category: 'Chiến Thuật Gia +1' },
  tacticians_cape: { tier: 'S', avgPlace: '#3.32', bestFor: 'Mọi Đội Hình (+1 Slot Tướng & Tốc Đánh)', category: 'Chiến Thuật Gia +1' },
  tacticians_shield: { tier: 'S', avgPlace: '#3.34', bestFor: 'Mọi Đội Hình (+1 Slot Tướng & Song Giáp)', category: 'Chiến Thuật Gia +1' },
};

export function getItemMetaInfo(itemId: ItemId): ItemMetaInfo | null {
  const def = ITEMS[itemId];
  if (!def || def.isComponent || def.isConsumable) return null;
  if (ITEM_META_TABLE[itemId]) return ITEM_META_TABLE[itemId]!;
  if (def.grantsTrait) {
    return {
      tier: 'S',
      avgPlace: '#3.72',
      bestFor: 'Kích mốc cao Tộc/Hệ Mùa 19 (Nhạc Hội Muôn Màu)',
      category: def.recipe ? 'Ấn Ghép (Xẻng/Chảo)' : 'Ấn Đặc Biệt',
    };
  }
  return { tier: 'A', avgPlace: '#4.15', bestFor: 'Đa dụng theo đội hình', category: 'Trang bị Hoàn chỉnh' };
}

export function formatItemStatsList(itemId: ItemId): string[] {
  const def = ITEMS[itemId];
  if (!def) return [];
  const out: string[] = [];
  const s = def.stats;
  if (s.ad) out.push(`+${s.ad} SMCK`);
  if (s.adPct) out.push(`+${Math.round(s.adPct * 100)}% SMCK`);
  if (s.ap) out.push(`+${s.ap} SMPT`);
  if (s.as) out.push(`+${Math.round(s.as * 100)}% Tốc Đánh`);
  if (s.hp) out.push(`+${s.hp} Máu`);
  if (s.hpPct) out.push(`+${Math.round(s.hpPct * 100)}% Máu Tối Đa`);
  if (s.armor) out.push(`+${s.armor} Giáp`);
  if (s.mr) out.push(`+${s.mr} Kháng Phép`);
  if (s.mana) out.push(`+${s.mana} Mana`);
  if (s.critChance) out.push(`+${Math.round(s.critChance * 100)}% Chí Mạng`);
  if (s.critDamage) out.push(`+${Math.round(s.critDamage * 100)}% ST Chí Mạng`);
  if (s.omnivamp) out.push(`+${Math.round(s.omnivamp * 100)}% Hút Máu`);
  if (s.dmgAmp) out.push(`+${Math.round(s.dmgAmp * 100)}% Khuếch Đại ST`);
  if (s.dmgReduction) out.push(`-${Math.round(s.dmgReduction * 100)}% ST Nhận`);
  if (s.range) out.push(`+${s.range} Tầm Đánh`);
  return out;
}
