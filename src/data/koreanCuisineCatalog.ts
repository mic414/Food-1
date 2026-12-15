import type {
  DishSpecialty,
  DistrictPreset,
  KoreanCategoryKey,
  TransitHubPreset,
} from '../types/gastronomy';

export const HERO_IMAGE_URL =
  '/src/assets/images/hero_korean_table_1796722579881.jpg';

export const CATEGORY_IMAGES: Record<Exclude<KoreanCategoryKey, 'all'>, string> = {
  bbq: '/src/assets/images/dish_korean_bbq_1796722579201.jpg',
  gejang: '/src/assets/images/dish_ganjang_gejang_1796722579854.jpg',
  samgyetang: '/src/assets/images/dish_samgyetang_1796722579402.jpg',
  market: '/src/assets/images/dish_gwangjang_market_1796722580786.jpg',
  chicken: '/src/assets/images/dish_korean_bbq_1796722579201.jpg',
  noodles: '/src/assets/images/hero_korean_table_1796722579881.jpg',
};

export const CUISINE_CATEGORIES: Array<{
  key: KoreanCategoryKey;
  label: string;
  koreanLabel: string;
  queryKeyword: string;
}> = [
  { key: 'all', label: '全部料理', koreanLabel: '전체', queryKeyword: 'popular Korean restaurant' },
  { key: 'bbq', label: '韓式烤肉', koreanLabel: '삼겹살 · 한우', queryKeyword: 'Korean BBQ samgyeopsal hanwoo' },
  { key: 'samgyetang', label: '蔘雞湯 · 湯飯', koreanLabel: '삼계탕 · 국밥', queryKeyword: 'samgyetang ginseng chicken soup' },
  { key: 'gejang', label: '醬油螃蟹', koreanLabel: '간장게장', queryKeyword: 'ganjang gejang marinated crab' },
  { key: 'market', label: '市場小吃', koreanLabel: '전통시장 먹거리', queryKeyword: 'Korean traditional market bindaetteok tteokbokki' },
  { key: 'chicken', label: '韓式炸雞', koreanLabel: '치킨', queryKeyword: 'Korean fried chicken chimaek' },
  { key: 'noodles', label: '冷麵 · 刀削麵', koreanLabel: '냉면 · 칼국수', queryKeyword: 'pyongyang naengmyeon kalguksu' },
];

export const DISTRICT_PRESETS: DistrictPreset[] = [
  {
    id: 'myeongdong',
    name: '明洞 · 乙支路',
    koreanName: '명동 · 을지로',
    city: '首爾',
    center: { lat: 37.5636, lng: 126.9845 },
    searchAnchor: 'Myeongdong Euljiro Seoul',
    summary: '百年老店蔘雞湯、炭火韓牛烤肉與巷弄老鋪雲集的首爾核心美食帶。',
  },
  {
    id: 'hongdae',
    name: '弘大 · 延南洞',
    koreanName: '홍대 · 연남동',
    city: '首爾',
    center: { lat: 37.5596, lng: 126.9248 },
    searchAnchor: 'Hongdae Yeonnam-dong Seoul',
    summary: '年輕主廚創意韓食、深夜韓式炸雞與手工五花肉燒烤的人氣街區。',
  },
  {
    id: 'gwangjang',
    name: '鐘路 · 廣藏市場',
    koreanName: '종로 · 광장시장',
    city: '首爾',
    center: { lat: 37.5701, lng: 126.9997 },
    searchAnchor: 'Jongno Gwangjang Market Seoul',
    summary: '百年傳統市場裡的綠豆煎餅、麻藥飯捲、生拌牛肉與手切刀削麵。',
  },
  {
    id: 'seongsu',
    name: '聖水 · 江南',
    koreanName: '성수 · 강남',
    city: '首爾',
    center: { lat: 37.5446, lng: 127.0562 },
    searchAnchor: 'Seongsu Gangnam Seoul',
    summary: '熟成豚肉專門店、頂級醬蟹名家與新派韓式餐酒館聚集地。',
  },
  {
    id: 'busan',
    name: '釜山 · 海雲台與南浦',
    koreanName: '부산 · 해운대',
    city: '釜山',
    center: { lat: 35.1631, lng: 129.1635 },
    searchAnchor: 'Haeundae Busan',
    summary: '海港直送海產料理、豬肉湯飯與炭烤盲鰻的代表性南方海味。',
  },
];

export const TRANSIT_HUB_PRESETS: TransitHubPreset[] = [
  {
    id: 'seoul-station',
    label: '首爾站',
    koreanLabel: '서울역',
    location: { lat: 37.5547, lng: 126.9707 },
  },
  {
    id: 'myeongdong-stn',
    label: '明洞站',
    koreanLabel: '명동역',
    location: { lat: 37.5609, lng: 126.9863 },
  },
  {
    id: 'hongik-stn',
    label: '弘大入口站',
    koreanLabel: '홍대입구역',
    location: { lat: 37.5575, lng: 126.9245 },
  },
  {
    id: 'gangnam-stn',
    label: '江南站',
    koreanLabel: '강남역',
    location: { lat: 37.4979, lng: 127.0276 },
  },
  {
    id: 'busan-stn',
    label: '釜山站',
    koreanLabel: '부산역',
    location: { lat: 35.1152, lng: 129.0422 },
  },
];

export const SIGNATURE_DISH_CATALOG: DishSpecialty[] = [
  {
    id: 'bbq-samgyeopsal',
    category: 'bbq',
    name: '熟成厚切豬五花',
    koreanName: '숙성 통삼겹살',
    priceRangeKrw: '₩17,000 – ₩21,000 / 人份',
    spiceLevel: '不辣',
    description: '經 14 天濕式熟成的厚切五花肉在白炭高溫下逼出油脂焦香，外皮微脆、內裡保留肉汁。',
    pairingTip: '建議搭配新鮮芝麻葉、烤泡菜與少許粗海鹽，或蘸蒜蓉包飯醬享用。',
    image: CATEGORY_IMAGES.bbq,
  },
  {
    id: 'bbq-hanwoo',
    category: 'bbq',
    name: '1++ 韓牛雪花里脊',
    koreanName: '한우 꽃등심',
    priceRangeKrw: '₩48,000 – ₩68,000 / 150g',
    spiceLevel: '不辣',
    description: '韓國最高等級 1++ 韓牛，大理石油花分佈細密，炙烤至五分熟即入口即化、帶有淡雅奶香。',
    pairingTip: '搭配生山葵與紫蘇鹽最能突顯肉甜，餐後適合點一碗大醬湯拌飯解膩。',
    image: CATEGORY_IMAGES.bbq,
  },
  {
    id: 'samgyetang-classic',
    category: 'samgyetang',
    name: '高麗人蔘全雞湯',
    koreanName: '전통 삼계탕',
    priceRangeKrw: '₩18,000 – ₩22,000',
    spiceLevel: '不辣',
    description: '選用 45 天幼雞塞入圓糯米、高麗水蔘、紅棗與銀杏慢燉數小時，石鍋滾燙上桌、湯色清潤溫補。',
    pairingTip: '隨桌附贈的人蔘酒可先小酌半杯暖胃，雞胸肉蘸粗鹽與黑胡椒風味最佳。',
    image: CATEGORY_IMAGES.samgyetang,
  },
  {
    id: 'samgyetang-gukbap',
    category: 'samgyetang',
    name: '釜山式濃郁豬肉湯飯',
    koreanName: '돼지국밥',
    priceRangeKrw: '₩10,000 – ₩13,000',
    spiceLevel: '微辣',
    description: '豬骨長時熬煮成乳白高湯，鋪滿軟嫩五花與前腿肉片，附帶蝦醬與辣韭菜自行調整鹹鮮層次。',
    pairingTip: '加入一小匙蝦醬提鮮與半匙辣醬，將白飯泡入滾燙石鍋中大口品嚐。',
    image: CATEGORY_IMAGES.samgyetang,
  },
  {
    id: 'gejang-soy',
    category: 'gejang',
    name: '秘製醬油生醃花蟹',
    koreanName: '간장게장',
    priceRangeKrw: '₩35,000 – ₩49,000',
    spiceLevel: '不辣',
    description: '嚴選飽滿抱卵母梭子蟹，以昆布、蘋果、韓藥材熬製的陳年醬油低溫漬熟，蟹黃如凝脂般濃郁甘醇。',
    pairingTip: '韓國人稱「偷飯賊」，務必將熱白飯拌入蟹殼黃金蟹膏中，再用烤海苔捲起品嚐。',
    image: CATEGORY_IMAGES.gejang,
  },
  {
    id: 'gejang-spicy',
    category: 'gejang',
    name: '韓式辣醬生拌蟹',
    koreanName: '양념게장',
    priceRangeKrw: '₩32,000 – ₩42,000',
    spiceLevel: '中辣',
    description: '生鮮蟹肉裹上蘋果泥、辣椒粉與蒜蓉調和的紅亮辣醬，鮮甜滑順中帶著清爽辛香。',
    pairingTip: '搭配涼拌豆芽與海帶湯，能完美平衡辣醬的濃郁刺激。',
    image: CATEGORY_IMAGES.gejang,
  },
  {
    id: 'market-bindaetteok',
    category: 'market',
    name: '石磨現煎綠豆煎餅',
    koreanName: '맷돌 빈대떡',
    priceRangeKrw: '₩5,000 – ₩10,000',
    spiceLevel: '不辣',
    description: '泡水去皮綠豆現磨成漿，拌入脆口豆芽、蕨菜與豬肉末以厚油半煎炸至金黃酥脆。',
    pairingTip: '搭配醋漬洋蔥辣椒片解膩，再配一碗冰鎮生米馬格利酒最道地。',
    image: CATEGORY_IMAGES.market,
  },
  {
    id: 'market-yukhoe',
    category: 'market',
    name: '麻油香拌生牛肉與活章魚',
    koreanName: '육회 탕탕이',
    priceRangeKrw: '₩22,000 – ₩35,000',
    spiceLevel: '不辣',
    description: '新鮮韓牛臀肉切絲拌入炒芝麻、香油與水梨絲，頂端打上生蛋黃，口感柔嫩清甜。',
    pairingTip: '水梨的爽脆甜度與牛肉的鮮味相輔相成，推薦拌勻後立即享用。',
    image: CATEGORY_IMAGES.market,
  },
  {
    id: 'chicken-yangnyeom',
    category: 'chicken',
    name: '雙拼脆皮甜辣炸雞',
    koreanName: '반반치킨 (후라이드·양념)',
    priceRangeKrw: '₩20,000 – ₩24,000',
    spiceLevel: '微辣',
    description: '二次高溫油炸鎖住鮮嫩雞汁，一半保留蒜香原味脆皮，一半裹上蜂蜜辣椒糖漿與碎花生。',
    pairingTip: '韓式「雞啤」黃金組合：搭配冰涼生啤酒與酸甜蘿蔔塊。',
    image: CATEGORY_IMAGES.bbq,
  },
  {
    id: 'noodles-naengmyeon',
    category: 'noodles',
    name: '平壤式蕎麥冷麵',
    koreanName: '평양냉면',
    priceRangeKrw: '₩14,000 – ₩17,000',
    spiceLevel: '不辣',
    description: '手工蕎麥麵條彈韌帶有穀物清香，浸泡在澄清冰鎮牛骨冬泡菜高湯中，滋味淡雅回甘。',
    pairingTip: '先喝一口原味清湯感受牛骨鮮香，再依喜好酌加少許黃芥末與白醋。',
    image: HERO_IMAGE_URL,
  },
];

export function inferCategoryFromPlace(
  displayName: string,
  primaryType: string,
  activeFilter: KoreanCategoryKey,
): Exclude<KoreanCategoryKey, 'all'> {
  if (activeFilter !== 'all') return activeFilter;
  const text = `${displayName} ${primaryType}`.toLowerCase();
  if (
    text.includes('bbq') ||
    text.includes('烤肉') ||
    text.includes('燒烤') ||
    text.includes('豬') ||
    text.includes('韓牛') ||
    text.includes('갈비') ||
    text.includes('삼겹') ||
    text.includes('고기')
  ) {
    return 'bbq';
  }
  if (
    text.includes('蔘雞') ||
    text.includes('雞湯') ||
    text.includes('湯飯') ||
    text.includes('삼계탕') ||
    text.includes('국밥') ||
    text.includes('설렁탕')
  ) {
    return 'samgyetang';
  }
  if (
    text.includes('蟹') ||
    text.includes('海鮮') ||
    text.includes('게장') ||
    text.includes('crab') ||
    text.includes('seafood')
  ) {
    return 'gejang';
  }
  if (
    text.includes('炸雞') ||
    text.includes('chicken') ||
    text.includes('치킨')
  ) {
    return 'chicken';
  }
  if (
    text.includes('麵') ||
    text.includes('冷麵') ||
    text.includes('刀削') ||
    text.includes('noodle') ||
    text.includes('냉면') ||
    text.includes('칼국수')
  ) {
    return 'noodles';
  }
  return 'market';
}
