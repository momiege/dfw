/* 麽乜遊廣西 · 壯鄉妖王錄 — 關卡資料 */
window.MONIE_LEVELS = [
  {
    id: 1, city: '南寧', area: '武鳴', label: '南寧·武鳴', arena: '大明山雲海',
    monster: '漆黑狒', epithet: '偷鼓的夜啼山魈', mapPos: [0, 0],
    story: '武鳴大明山腳，每到三更便有黑毛巨狒潛入壯寨，偷走銅鼓上的靈珠，歌圩啞了聲。麽乜抱著龍珠出發，要讓鼓聲重新響徹駱越古道。',
    tip: '漆黑狒會朝你吐出黑風彈，向兩側跑動躲避，長按龍珠鍵反擊。',
    theme: { sky: 0x081b24, fog: 0x081b24, accent: 0xff7151, boss: 0x2b2637, glow: 0xff4433 },
    boss: { type: 'baboon', hp: 48, scale: 1.0, speed: 1.0, patterns: ['aimed'] },
    landmarks: ['伊嶺岩', '靈水', '大明山', '花花大世界', '武鳴檸檬鴨', '壯鄉歌圩', '銅鼓廣場', '駱越古道']
  },
  {
    id: 2, city: '柳州', area: '融水', label: '柳州·融水', arena: '貝江煙雨',
    monster: '神黑鯨', epithet: '自封江神的黑潮', mapPos: [0.12, -0.38],
    story: '融水貝江暴雨連綿，一頭黑鯨擱淺江心，張口便吞雲吐霧，苗寨的蘆笙被水霧淹沒。牠自稱「貝江之神」，要向山民收過路錢。',
    tip: '神黑鯨擅長扇形水彈，注意水花之間的空隙。',
    theme: { sky: 0x071826, fog: 0x071826, accent: 0x53b9ff, boss: 0x162b48, glow: 0x36a7ff },
    boss: { type: 'whale', hp: 54, scale: 1.05, speed: 1.05, patterns: ['fan', 'aimed'] },
    landmarks: ['貝江', '元寶山', '雨卜苗寨', '雙龍溝', '鬥馬場', '蘆笙廣場', '老君洞', '融水香鴨']
  },
  {
    id: 3, city: '桂林', area: '陽朔', label: '桂林·陽朔', arena: '漓江月影',
    monster: '多戳魚', epithet: '滿身尖刺的江底惡客', mapPos: [0.55, -0.1],
    story: '漓江水底鑽出一條滿身尖刺的怪魚，專戳竹筏、戳破倒影，連二十元紙幣上的山水都被牠戳皺了。船工說：這條魚，真的「多戳魚」。',
    tip: '多戳魚會從天上落下尖刺水柱，看準地面上的警示圈及時閃開。',
    theme: { sky: 0x08201f, fog: 0x08201f, accent: 0x62e8b8, boss: 0x1e3e3a, glow: 0x3affc3 },
    boss: { type: 'spikyFish', hp: 60, scale: 1.08, speed: 1.1, patterns: ['aimed', 'rain'] },
    landmarks: ['漓江', '遇龍河', '西街', '月亮山', '十里畫廊', '印象劉三姐', '興坪古鎮', '啤酒魚']
  },
  {
    id: 4, city: '賀州', area: '八步', label: '賀州·八步', arena: '姑婆山夜雨',
    monster: '丟那猩', epithet: '拿燈籠當果子的山大王', mapPos: [0.97, 0.05],
    story: '姑婆山的猩王把黃姚古鎮的紅燈籠當果子摘，啃一口就「丟那」扔下屋簷，石板街被砸得坑坑窪窪。古鎮的燈，一盞盞滅了。',
    tip: '丟那猩會搬起巨石砸向你，連續奔跑別停下；牠衝撞前眼睛會發紅。',
    theme: { sky: 0x1a130d, fog: 0x1a130d, accent: 0xffb454, boss: 0x3a2a22, glow: 0xff8a3d },
    boss: { type: 'gorilla', hp: 66, scale: 1.12, speed: 1.12, patterns: ['rain', 'charge'] },
    landmarks: ['黃姚古鎮', '姑婆山', '玉石林', '十八水', '賀街', '臨賀故城', '客家圍屋', '三華李']
  },
  {
    id: 5, city: '梧州', area: '岑溪', label: '梧州·岑溪', arena: '天龍頂霧海',
    monster: '心嗨鴨', epithet: '帶壞整條街的鴨老大', mapPos: [0.62, 0.62],
    story: '岑溪天龍頂飛來一隻嗨過頭的鴨妖，領著一群鴨仔佔據騎樓城，還把龜苓膏當泳池。牠嘎嘎笑著說：整條街，都是我的鴨。',
    tip: '心嗨鴨會叫來鴨仔助陣，看清每一顆水彈的軌跡。',
    theme: { sky: 0x211126, fog: 0x211126, accent: 0xffd35c, boss: 0x4b3a1b, glow: 0xffd23c },
    boss: { type: 'duck', hp: 72, scale: 1.1, speed: 1.15, patterns: ['fan'] },
    landmarks: ['騎樓城', '龍母廟', '白霜澗', '天龍頂', '岑溪古典雞', '石廟', '樟木古街', '龜苓膏']
  },
  {
    id: 6, city: '來賓', area: '合山', label: '來賓·合山', arena: '紅水河礦潭',
    monster: '多卵魚', epithet: '圓滾滾的礦坑霸主', mapPos: [0.3, 0.15],
    story: '合山廢棄礦坑積水成潭，一條圓滾滾的魚妖自封礦長，把紅水河的船都頂翻。牠最愛聽人說「多卵魚」，一聽就樂得翻白肚。',
    tip: '多卵魚會繞著場地打轉並放出環形水彈，找空隙鑽過去。',
    theme: { sky: 0x1c140c, fog: 0x1c140c, accent: 0xff9a4d, boss: 0x472d1a, glow: 0xff7b2e },
    boss: { type: 'carp', hp: 78, scale: 1.12, speed: 1.18, patterns: ['ring', 'aimed'] },
    landmarks: ['合山礦區', '紅水河', '裏仰湖', '莫土司衙署', '聖堂山', '忻城薰衣草', '百崖大峽谷', '五色糯米飯']
  },
  {
    id: 7, city: '貴港', area: '覃塘', label: '貴港·覃塘', arena: '荷塘月色',
    monster: '丟拿馬', epithet: '踢翻藕田的暴走馬', mapPos: [0.08, 0.42],
    story: '荷塘月色裡衝出一匹暴走的馬妖，踏爛蓮藕、踢翻藕農的竹籃，還自稱「荷塘霸主」。牠一邊跑一邊喊：「丟拿馬，這塘我包了！」',
    tip: '丟拿馬最愛正面衝撞，牠低頭刨蹄時立刻向側邊閃。',
    theme: { sky: 0x0b2018, fog: 0x0b2018, accent: 0xff89c2, boss: 0x39251c, glow: 0xff5fa8 },
    boss: { type: 'horse', hp: 84, scale: 1.15, speed: 1.22, patterns: ['charge', 'fan'] },
    landmarks: ['荷美覃塘', '九凌湖', '東湖', '南山寺', '桂平西山', '龍潭森林公園', '覃塘蓮藕', '平天山']
  },
  {
    id: 8, city: '玉林', area: '容縣', label: '玉林·容縣', arena: '都嶠山丹霞',
    monster: '冇卵鷹', epithet: '嘴硬爪利的偷柚賊', mapPos: [0.05, 0.78],
    story: '都嶠山頂盤旋著一隻專偷沙田柚的巨鷹，嘴裡喊著「冇卵用」，翅膀一扇就刮走半山果園。容縣的柚子樹，今年只剩光禿禿的枝。',
    tip: '冇卵鷹會俯衝投下羽刃，留意牠盤旋後突然收翅的動作。',
    theme: { sky: 0x23150c, fog: 0x23150c, accent: 0xffc857, boss: 0x3b2a17, glow: 0xffa62e },
    boss: { type: 'eagle', hp: 90, scale: 1.15, speed: 1.25, patterns: ['rain', 'aimed'] },
    landmarks: ['真武閣', '都嶠山', '容州古城', '沙田柚園', '大容山', '雲天文化城', '玉林牛巴', '銅石嶺']
  },
  {
    id: 9, city: '北海', area: '銀海', label: '北海·銀海', arena: '銀灘月潮',
    monster: '扮晒蟹', epithet: '橫行銀灘的鉗子大佬', mapPos: [-0.62, 0.85],
    story: '銀灘沙洞裡爬出一隻愛扮大佬的巨蟹，鉗著遊客的拖鞋橫行，把潿洲島的燈塔都夾歪了。牠逢人便舉鉗：「扮晒蟹，識做啦！」',
    tip: '扮晒蟹會張開鉗子砸地，震出一圈沙浪，跳起來或用衝刺躲開。',
    theme: { sky: 0x061d2a, fog: 0x061d2a, accent: 0x62d8ff, boss: 0x50231f, glow: 0xff6b52 },
    boss: { type: 'crab', hp: 96, scale: 1.18, speed: 1.28, patterns: ['ring', 'fan'] },
    landmarks: ['銀灘', '潿洲島', '僑港風情街', '北海老街', '冠頭嶺', '海底世界', '南珠宮', '海鮮大排檔']
  },
  {
    id: 10, city: '欽州', area: '三娘灣', label: '欽州·三娘灣', arena: '三娘灣潮聲',
    monster: '巴閉蝦', epithet: '吹牛吹到北部灣的巨蝦', mapPos: [-0.62, 0.4],
    story: '三娘灣的粉紅海豚被一隻吹牛的巨蝦追得不敢露頭。牠揮著長鬚，說整片北部灣都是牠的蝦塘，連月亮也得按時交租。',
    tip: '巴閉蝦的長鬚會甩出弧形水刃，貼著場邊移動更容易躲。',
    theme: { sky: 0x1c0f1c, fog: 0x1c0f1c, accent: 0xff8bb0, boss: 0x4a1e2c, glow: 0xff5f8e },
    boss: { type: 'shrimp', hp: 102, scale: 1.2, speed: 1.3, patterns: ['aimed', 'rain', 'charge'] },
    landmarks: ['三娘灣', '白海豚', '劉永福故居', '坭興陶', '八寨溝', '三墩海上公路', '欽州大蠔', '欽州老街']
  },
  {
    id: 11, city: '防城港', area: '東興', label: '防城港·東興', arena: '十萬大山霧洞',
    monster: '冇眼蝠', epithet: '閉眼亂撞的邊關夜客', mapPos: [-0.95, 0.12],
    story: '十萬大山深處的蝙蝠洞裡，住著一隻閉著眼也能撞翻貨船的蝠妖。東興口岸的風都帶著妖氣，連界碑都被牠撞得歪了三分。',
    tip: '冇眼蝠靠回聲定位，會連續放出音波環；牠尖叫時快離開原地。',
    theme: { sky: 0x0c0d1e, fog: 0x0c0d1e, accent: 0xa18cff, boss: 0x241c3b, glow: 0x8b6bff },
    boss: { type: 'bat', hp: 108, scale: 1.22, speed: 1.34, patterns: ['fan', 'ring'] },
    landmarks: ['金灘', '白浪灘', '東興口岸', '十萬大山', '京島', '怪石灘', '越南街', '海鮮粉']
  },
  {
    id: 12, city: '崇左', area: '憑祥', label: '崇左·憑祥', arena: '德天瀑布水簾',
    monster: '論盡猴', epithet: '手腳笨拙的瀑布潑猴', mapPos: [-0.8, -0.72],
    story: '德天瀑布的水簾後跳出一個手腳笨拙的猴妖，偷吃明仕田園的甘蔗，還把友誼關的匾額撞歪。牠拍拍屁股：「論盡啫，使乜驚？」',
    tip: '論盡猴會扔出連串果核，看似雜亂，其實都朝你上一次的位置飛。',
    theme: { sky: 0x08211a, fog: 0x08211a, accent: 0x64f0c4, boss: 0x2c2418, glow: 0x6fffcf },
    boss: { type: 'monkey', hp: 114, scale: 1.24, speed: 1.38, patterns: ['ring', 'rain'] },
    landmarks: ['德天瀑布', '友誼關', '明仕田園', '花山岩畫', '白頭葉猴', '太平古城', '憑祥水果', '左江斜塔']
  },
  {
    id: 13, city: '百色', area: '樂業', label: '百色·樂業', arena: '樂業天坑雲海',
    monster: '牙擦狐', epithet: '自封天坑大王的狐狸', mapPos: [0.55, -0.85],
    story: '樂業天坑底住著一隻牙擦擦的狐狸，自稱「天坑大王」，把天坑的雲海當成自己的披風。牠站在崖邊吹牛，說連太陽都要向牠請安。',
    tip: '牙擦狐會幻出多個身影同時撲來，注意只有真身帶著金色尾焰。',
    theme: { sky: 0x0b1d2c, fog: 0x0b1d2c, accent: 0xffa45e, boss: 0x4a2417, glow: 0xff7a35 },
    boss: { type: 'fox', hp: 120, scale: 1.25, speed: 1.42, patterns: ['charge', 'aimed'] },
    landmarks: ['大石圍天坑', '布柳河', '羅妹蓮花洞', '澄碧湖', '百色起義紀念館', '芒果園', '舊州古城', '凌雲茶山']
  },
  {
    id: 14, city: '河池', area: '巴馬', label: '河池·巴馬', arena: '盤陽河長壽谷',
    monster: '老懵龜', epithet: '記性唔好的千年龜', mapPos: [0.92, -0.42],
    story: '巴馬盤陽河裡浮起一隻活了千年的老龜，記性差、脾氣大，一張嘴就吸走半條河的長壽祕方。牠慢吞吞地說：「後生仔，你邊位？」',
    tip: '老懵龜縮殼時免疫傷害，等牠探頭再全力輸出；牠會召喚水柱從腳下升起。',
    theme: { sky: 0x0c211c, fog: 0x0c211c, accent: 0x8fe08a, boss: 0x263b2a, glow: 0x86ff8a },
    boss: { type: 'turtle', hp: 126, scale: 1.28, speed: 1.45, patterns: ['rain', 'fan', 'aimed'] },
    landmarks: ['百魔洞', '盤陽河', '長壽村', '水晶宮', '巴馬香豬', '賜福湖', '三門海', '火麻湯']
  },
  {
    id: 15, city: '南寧', area: '橫州', label: '南寧·橫州', arena: '平陸運河 0 公里',
    monster: '平陸蛟', epithet: '驚醒於零公里的千年蛟王', mapPos: [0.14, 0.05],
    story: '平陸運河 0 公里處，挖開的河床驚醒一條沉睡千年的蛟龍。牠要把運河變成自己的龍宮，讓八桂水路斷流。麽乜回到家鄉，懷中的龍珠最後一次亮起。',
    tip: '蛟王半血後會進入怒潮狀態，攻擊更密；善用衝刺與龍珠爆發，守住家鄉水路。',
    theme: { sky: 0x210b0c, fog: 0x210b0c, accent: 0xffcb55, boss: 0x3d1b18, glow: 0xff3b2f },
    boss: { type: 'dragon', hp: 150, scale: 1.4, speed: 1.5, patterns: ['fan', 'ring', 'rain', 'charge', 'spiral'] },
    landmarks: ['平陸運河 0 公里', '西津水庫', '橫州茉莉花', '伏波廟', '九龍瀑布', '鬱江', '寶華山', '橫州魚生']
  }
];

/* 棋盤 16 格的固定結構：地產 / 事件 / 靈珠 / 寶箱 / 妖風 / 起點 / 妖巢 */
window.BOARD_LAYOUT = [
  { type: 'start' },
  { type: 'property', slot: 0 },
  { type: 'event' },
  { type: 'seal' },
  { type: 'property', slot: 1 },
  { type: 'chest', slot: 6 },
  { type: 'property', slot: 2 },
  { type: 'event' },
  { type: 'seal' },
  { type: 'property', slot: 3 },
  { type: 'tax', slot: 7 },
  { type: 'property', slot: 4 },
  { type: 'seal' },
  { type: 'property', slot: 5 },
  { type: 'event' },
  { type: 'boss' }
];

window.BOSS_INDEX = 15;
window.SEAL_INDICES = [3, 8, 12];
window.EVENT_NAMES = ['山歌對唱', '五色糯米飯', '竹竿舞', '繡球招親', '銅鼓回響', '風雨橋'];

window.MG = window.MG || {};
MG.MONIE_LEVELS = window.MONIE_LEVELS;
MG.BOARD_LAYOUT = window.BOARD_LAYOUT;
MG.BOSS_INDEX = window.BOSS_INDEX;
MG.SEAL_INDICES = window.SEAL_INDICES;
MG.EVENT_NAMES = window.EVENT_NAMES;

