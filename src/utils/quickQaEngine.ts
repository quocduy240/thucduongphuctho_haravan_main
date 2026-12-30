import type { QuickQaItem, QuickQaUnansweredItem } from '../types/quickQa';
import type { Product } from '../types/commerce';
import type { HealthArticleRecord } from '../data/healthArticles20';
import type { LibraryBook } from '../types/bookLibrary';

export interface SpellCorrectionEntry {
  from: string;
  to: string;
}

export interface CorrectedQueryResult {
  original: string;
  corrected: string;
  normalized: string;
  tokens: string[];
  wasCorrected: boolean;
  corrections: SpellCorrectionEntry[];
  detectedTopics: string[];
}

export interface QuickQaSearchIndex {
  items: QuickQaItem[];
  normalizedHaystackById: Map<string, string>;
  tokenToIds: Map<string, Set<string>>;
  bigramToIds: Map<string, Set<string>>;
  topicToIds: Map<string, Set<string>>;
  itemById: Map<string, QuickQaItem>;
}

export interface QuickQaResources {
  products?: Product[];
  articles?: HealthArticleRecord[];
  books?: LibraryBook[];
  searchIndex?: QuickQaSearchIndex;
}

export interface QuickQaAnswerResult {
  confidence: 'exact' | 'high' | 'composed' | 'guided';
  score: number;
  shouldLogGap: boolean;
  correction: CorrectedQueryResult;
  primaryItem: QuickQaItem | null;
  topic: string;
  headline: string;
  shortAnswer: string;
  fullAnswer: string;
  caution?: string;
  imageUrl?: string;
  imageAlt?: string;
  sourceLabel: string;
  relatedProducts: Product[];
  relatedArticles: HealthArticleRecord[];
  relatedBooks: LibraryBook[];
  followUps: string[];
  thinkingSteps: string[];
}

const VIETNAMESE_STOP_WORDS = new Set([
  'la', 'gi', 'cho', 'hoi', 've', 'cua', 'cac', 'nhung', 'nguoi', 'bi', 'co',
  'duoc', 'khong', 'ko', 'k', 'kh', 'dc', 'duoc', 'nen', 'an', 'uong', 'the',
  'nao', 'sao', 'de', 'va', 'hay', 'hoac', 'voi', 'trong', 'khi', 'ma', 'thi',
  'toi', 'minh', 'em', 'anh', 'chi', 'ban', 'nha', 'oi', 'a', 'nha', 'nhe',
  'giup', 'tu', 'van', 'xin', 'lam', 'cach', 'dung', 'su', 'nhu', 'ra', 'vao',
  'bao', 'nhieu', 'lau', 'o', 'dau', 'tai', 'vi', 'bi', 'nhieu', 'it', 'tot',
]);

/**
 * Multi-word domain phrase spell-correction & Vietnamese diacritic restoration dictionary.
 * Handles missing accents, regional phonetic swaps (l/n, ch/tr, s/x, d/gi/r),
 * Telex glitches, and common health synonyms.
 */
const PHRASE_CORRECTION_MAP: Array<[RegExp, string, string]> = [
  [/\b(gao\s*nut|gao\s*lut|gao\s*luc|gao\s*luyt|gaoj\s*luwts|gao\s*luwt)\b/gi, 'gạo lứt', 'gao lut'],
  [/\b(tieu\s*duong|tieu\s*duog|tieeur\s*dduowngf|dai\s*thao\s*duong|duong\s*huyet\s*cao)\b/gi, 'tiểu đường', 'tieu duong'],
  [/\b(duong\s*huyet|duog\s*huyet)\b/gi, 'đường huyết', 'duong huyet'],
  [/\b(thuc\s*duong|thuc\s*duog|thuwcj\s*duowngx|thuc\s*duowng)\b/gi, 'thực dưỡng', 'thuc duong'],
  [/\b(da\s*day|da\s*dey|daj\s*dayf|bao\s*tu)\b/gi, 'dạ dày', 'da day'],
  [/\b(trao\s*nguoc|chao\s*nguoc|trao\s*nguooc|gerd)\b/gi, 'trào ngược', 'trao nguoc'],
  [/\b(dai\s*trang|dai\s*chang)\b/gi, 'đại tràng', 'dai trang'],
  [/\b(ruot\s*kich\s*thich|ibs)\b/gi, 'hội chứng ruột kích thích IBS', 'ibs ruot kich thich'],
  [/\b(huyet\s*ap|huyeets\s*aps|tang\s*xong)\b/gi, 'huyết áp', 'huyet ap'],
  [/\b(tim\s*mach|tim\s*mac)\b/gi, 'tim mạch', 'tim mach'],
  [/\b(mo\s*mau|mau\s*nhiem\s*mo|choles?terol)\b/gi, 'mỡ máu', 'mo mau'],
  [/\b(gan\s*nhiem\s*mo|men\s*gan|nafld|masld)\b/gi, 'gan nhiễm mỡ', 'gan nhiem mo'],
  [/\b(benh\s*gut|benh\s*gout|axit\s*uric|acid\s*uric)\b/gi, 'bệnh gout', 'gout'],
  [/\b(suy\s*than|benh\s*than|than\s*man|ckd|egfr)\b/gi, 'bệnh thận mạn', 'suy than ckd'],
  [/\b(soi\s*than|oxalat|oxalate)\b/gi, 'sỏi thận oxalat', 'soi than oxalat'],
  [/\b(xuong\s*khop|suong\s*khop|xuong\s*khoc)\b/gi, 'xương khớp', 'xuong khop'],
  [/\b(viem\s*khop|thoai\s*hoa\s*khop|loang\s*xuong)\b/gi, 'viêm khớp loãng xương', 'viem khop loang xuong'],
  [/\b(suy\s*giap|hashimoto)\b/gi, 'suy giáp Hashimoto', 'suy giap hashimoto'],
  [/\b(cuong\s*giap|basedow)\b/gi, 'cường giáp Basedow', 'cuong giap basedow'],
  [/\b(tuyen\s*giap|i\s*ot|iot)\b/gi, 'tuyến giáp', 'tuyen giap'],
  [/\b(buong\s*trung\s*da\s*nang|pcos)\b/gi, 'PCOS buồng trứng đa nang', 'pcos'],
  [/\b(tien\s*man\s*kinh|man\s*kinh|boc\s*hoa)\b/gi, 'tiền mãn kinh', 'tien man kinh'],
  [/\b(dau\s*nua\s*dau|migraine|tyramine)\b/gi, 'đau nửa đầu Migraine', 'migraine dau nua dau'],
  [/\b(mat\s*ngu|kho\s*ngu)\b/gi, 'mất ngủ', 'mat ngu'],
  [/\b(ung\s*thu|hoa\s*tri|xa\s*tri)\b/gi, 'ung thư', 'ung thu'],
  [/\b(khang\s*dong|warfarin|dat\s*stent|stent)\b/gi, 'thuốc kháng đông Warfarin', 'warfarin stent'],
  [/\b(thieu\s*mau|thieu\s*sat|vitamin\s*b12|b12)\b/gi, 'thiếu máu vi chất B12', 'thieu mau b12'],
  [/\b(mat\s*co|teo\s*co|sarcopenia)\b/gi, 'mất cơ Sarcopenia', 'sarcopenia'],
  [/\b(asen|arsenic|phuong\s*phap\s*pba|nau\s*chan\s*pba)\b/gi, 'asen gạo lứt PBA', 'asen pba'],
  [/\b(xich\s*tieu\s*dau|dau\s*do\s*azuki|azuki)\b/gi, 'xích tiểu đậu', 'xich tieu dau'],
  [/\b(canh\s*duong\s*sinh|canh\s*duog\s*sinh)\b/gi, 'canh dưỡng sinh', 'canh duong sinh'],
  [/\b(tra\s*binh\s*minh|tra\s*bih\s*minh)\b/gi, 'trà bình minh', 'tra binh minh'],
  [/\b(bot\s*san\s*day|san\s*day|xan\s*day)\b/gi, 'bột sắn dây', 'bot san day'],
  [/\b(tuong\s*tamari|tamri|tamarri|nuoc\s*tuong\s*tamari)\b/gi, 'tương tamari', 'tuong tamari'],
  [/\b(tuong\s*miso|misso|sup\s*miso)\b/gi, 'tương miso', 'tuong miso'],
  [/\b(mo\s*muoi|mo\s*lau\s*nam|umeboshi)\b/gi, 'mơ muối Umeboshi', 'mo muoi umeboshi'],
  [/\b(cu\s*sen|tra\s*cu\s*sen)\b/gi, 'củ sen', 'cu sen'],
  [/\b(me\s*den|vung\s*den)\b/gi, 'mè đen', 'me den'],
  [/\b(rong\s*bien|pho\s*tai|wakame|kombu|hijiki|nori)\b/gi, 'rong biển', 'rong bien'],
  [/\b(nguu\s*bang|ngu\s*bang)\b/gi, 'ngưu bàng', 'nguu bang'],
  [/\b(nhai\s*ky|nhai\s*ki)\b/gi, 'nhai kỹ', 'nhai ky'],
  [/\b(thieu\s*chat|sut\s*can)\b/gi, 'thiếu chất', 'thieu chat'],
  [/\b(giam\s*can|beo\s*phi|thua\s*can)\b/gi, 'giảm cân béo phì', 'giam can beo phi'],
  [/\b(mo\s*noi\s*tang|mo\s*bung)\b/gi, 'mỡ nội tạng', 'mo noi tang'],
  [/\b(nhin\s*an\s*gian\s*doan|16\s*[:/]\s*8|14\s*[:/]\s*10)\b/gi, 'nhịn ăn gián đoạn 16:8', 'nhin an gian doan 16 8'],
  [/\b(khang\s*insulin|homa\s*[-]?\s*ir)\b/gi, 'kháng insulin HOMA-IR', 'khang insulin homa ir'],
  [/\b(sglt2i?|jardiance|forxiga)\b/gi, 'thuốc SGLT2i', 'sglt2i jardiance forxiga'],
  [/\b(glp\s*[-]?\s*1|ozempic|rybelsus)\b/gi, 'thuốc GLP-1 Ozempic', 'glp 1 ozempic rybelsus'],
  [/\b(chung\s*can|plateau)\b/gi, 'chững cân plateau', 'chung can plateau'],
  [/\b(bun\s*gao\s*lut)\b/gi, 'bún gạo lứt', 'bun gao lut'],
  [/\b(pho\s*gao\s*lut)\b/gi, 'phở gạo lứt', 'pho gao lut'],
  [/\b(statin|atorvastatin|rosuvastatin)\b/gi, 'thuốc mỡ máu Statin', 'statin atorvastatin rosuvastatin'],
  [/\b(doac|xarelto|eliquis|pradaxa)\b/gi, 'thuốc chống đông DOAC', 'doac xarelto eliquis pradaxa'],
  [/\b(clopidogrel|aspirin)\b/gi, 'thuốc kháng tiểu cầu', 'clopidogrel aspirin'],
  [/\b(acei|arb|losartan|valsartan|enalapril)\b/gi, 'thuốc huyết áp ACEi/ARB', 'acei arb losartan valsartan enalapril'],
  [/\b(amlodipine|nifedipine)\b/gi, 'thuốc chẹn kênh canxi Amlodipine', 'amlodipine nifedipine'],
  [/\b(coq10|coenzyme\s*q10)\b/gi, 'CoQ10', 'coq10'],
  [/\b(hs\s*[-]?\s*crp)\b/gi, 'chỉ số viêm hs-CRP', 'hs crp'],
  [/\b(dot\s*quy|tai\s*bien|thieu\s*mau\s*nao\s*thoang\s*qua|\btia\b)\b/gi, 'đột quỵ tai biến TIA', 'dot quy tia'],
  [/\b(suy\s*tim|rung\s*nhi|mach\s*vanh|xo\s*vua)\b/gi, 'suy tim rung nhĩ mạch vành', 'suy tim rung nhi mach vanh'],
  [/\b(men\s*gao\s*do|red\s*yeast\s*rice)\b/gi, 'men gạo đỏ', 'men gao do'],
  [/\b(tai\s*sach|sach\s*pdf|thu\s*vien\s*sach)\b/gi, 'sách PDF', 'sach pdf'],
];

/**
 * Single-word vocabulary for Damerau-Levenshtein fuzzy correction on typos
 * like "tamri" -> "tamari", "luy" -> "lut", "duog" -> "duong", "khop" -> "khop".
 */
const DOMAIN_VOCABULARY: Array<{ normalized: string; display: string }> = [
  { normalized: 'gao', display: 'gạo' },
  { normalized: 'lut', display: 'lứt' },
  { normalized: 'thuc', display: 'thực' },
  { normalized: 'duong', display: 'dưỡng' },
  { normalized: 'tieu', display: 'tiểu' },
  { normalized: 'huyet', display: 'huyết' },
  { normalized: 'hba1c', display: 'HbA1c' },
  { normalized: 'insulin', display: 'insulin' },
  { normalized: 'trao', display: 'trào' },
  { normalized: 'nguoc', display: 'ngược' },
  { normalized: 'da', display: 'dạ' },
  { normalized: 'day', display: 'dày' },
  { normalized: 'dai', display: 'đại' },
  { normalized: 'trang', display: 'tràng' },
  { normalized: 'fodmap', display: 'FODMAP' },
  { normalized: 'mach', display: 'mạch' },
  { normalized: 'mau', display: 'máu' },
  { normalized: 'warfarin', display: 'Warfarin' },
  { normalized: 'stent', display: 'stent' },
  { normalized: 'gout', display: 'gout' },
  { normalized: 'uric', display: 'uric' },
  { normalized: 'purin', display: 'purin' },
  { normalized: 'than', display: 'thận' },
  { normalized: 'oxalat', display: 'oxalat' },
  { normalized: 'xuong', display: 'xương' },
  { normalized: 'khop', display: 'khớp' },
  { normalized: 'canxi', display: 'canxi' },
  { normalized: 'sarcopenia', display: 'Sarcopenia' },
  { normalized: 'giap', display: 'giáp' },
  { normalized: 'hashimoto', display: 'Hashimoto' },
  { normalized: 'basedow', display: 'Basedow' },
  { normalized: 'migraine', display: 'Migraine' },
  { normalized: 'ngu', display: 'ngủ' },
  { normalized: 'ung', display: 'ung' },
  { normalized: 'thu', display: 'thư' },
  { normalized: 'tamari', display: 'tamari' },
  { normalized: 'miso', display: 'miso' },
  { normalized: 'natto', display: 'natto' },
  { normalized: 'umeboshi', display: 'Umeboshi' },
  { normalized: 'bancha', display: 'bancha' },
  { normalized: 'wakame', display: 'Wakame' },
  { normalized: 'kombu', display: 'Kombu' },
  { normalized: 'hijiki', display: 'Hijiki' },
  { normalized: 'asen', display: 'asen' },
  { normalized: 'canh', display: 'canh' },
  { normalized: 'sinh', display: 'sinh' },
  { normalized: 'binh', display: 'bình' },
  { normalized: 'minh', display: 'minh' },
  { normalized: 'san', display: 'sắn' },
  { normalized: 'nguu', display: 'ngưu' },
  { normalized: 'bang', display: 'bàng' },
  { normalized: 'rong', display: 'rong' },
  { normalized: 'bien', display: 'biển' },
  { normalized: 'sen', display: 'sen' },
  { normalized: 'muoi', display: 'muối' },
  { normalized: 'nhai', display: 'nhai' },
  { normalized: 'metformin', display: 'Metformin' },
  { normalized: 'acarbose', display: 'Acarbose' },
  { normalized: 'ozempic', display: 'Ozempic' },
  { normalized: 'jardiance', display: 'Jardiance' },
  { normalized: 'stevia', display: 'Stevia' },
  { normalized: 'erythritol', display: 'Erythritol' },
  { normalized: 'quinoa', display: 'quinoa' },
  { normalized: 'kombucha', display: 'kombucha' },
  { normalized: 'plateau', display: 'plateau' },
  { normalized: 'gastroparesis', display: 'gastroparesis' },
  { normalized: 'statin', display: 'Statin' },
  { normalized: 'coq10', display: 'CoQ10' },
  { normalized: 'homocysteine', display: 'Homocysteine' },
  { normalized: 'nattokinase', display: 'Nattokinase' },
  { normalized: 'clopidogrel', display: 'Clopidogrel' },
  { normalized: 'aspirin', display: 'Aspirin' },
  { normalized: 'losartan', display: 'Losartan' },
  { normalized: 'amlodipine', display: 'Amlodipine' },
  { normalized: 'spironolactone', display: 'Spironolactone' },
  { normalized: 'furosemide', display: 'Furosemide' },
  { normalized: 'omeprazole', display: 'Omeprazole' },
  { normalized: 'sach', display: 'sách' },
  { normalized: 'pdf', display: 'PDF' },
];

const TOPIC_SIGNAL_KEYWORDS: Array<{ topic: string; keywords: string[] }> = [
  {
    topic: 'Nền tảng Thực Dưỡng Hiện Đại',
    keywords: [
      'thuc duong hien dai', 'thuc duong so 7', 'am duong', 'homeostasis', 'nhai ky',
      'quy tac 80 20', 'dia an', 'kieng thit ca', 'nguoi moi', 'lo trinh 4 tuan', 'vegan', 'dia trung hai',
    ],
  },
  {
    topic: 'Tiểu đường & Đường huyết',
    keywords: [
      'tieu duong', 'duong huyet', 'dai thao duong', 'insulin', 'hba1c', 'chi so gi', 'tai luong duong huyet',
      'tinh bot khang', 'rs3', 'metformin', 'sglt2i', 'sglt2', 'jardiance', 'forxiga', 'glp 1', 'ozempic',
      'rybelsus', 'acarbose', 'thai ky', 'gdm', 'bua sang tieu duong', 'hien tuong binh minh', 'tuyp 1',
      'gastroparesis', 'loet ban chan', 'vong mac', 'te bi', 'remission', 'thuyen giam', 'stevia',
      'la han qua', 'erythritol', 'bun gao lut', 'pho gao lut', 'chuot rut', 'ha duong huyet',
    ],
  },
  {
    topic: 'Giảm cân & Chuyển hóa',
    keywords: [
      'giam can', 'beo phi', 'thua can', 'mo noi tang', 'mo bung', 'chung can', 'plateau',
      'tham hut calo', 'calo', 'nhin an gian doan', '16 8', '14 10', 'homa ir', 'khang insulin',
      'hoi chung chuyen hoa', 'metabolic syndrome', 'metabolic flexibility', 'linh hoat chuyen hoa',
      'bmi', 'whtr', 'vong eo', 'keto', 'low carb', 'them duong', 'them ngot', 'duong long',
      'osa', 'ngu ngay', 'ngung tho khi ngu', 'mo nau', 'mo trang', 'water fasting', 'tap khang luc',
    ],
  },
  {
    topic: 'Tim mạch, Huyết áp & Mỡ máu',
    keywords: [
      'huyet ap', 'tim mach', 'mo mau', 'cholesterol', 'ldl', 'hdl', 'triglyceride', 'xo vua',
      'tang xong', 'dash', 'natri', 'giam muoi', 'warfarin', 'stent', 'natto', 'nattokinase', 'dot quy',
      'tai bien', 'tia', 'suy tim', 'rung nhi', 'mach vanh', 'statin', 'atorvastatin', 'rosuvastatin',
      'men gao do', 'doac', 'xarelto', 'eliquis', 'pradaxa', 'clopidogrel', 'aspirin', 'acei', 'arb',
      'losartan', 'valsartan', 'amlodipine', 'nifedipine', 'furosemide', 'spironolactone', 'coq10',
      'tmao', 'hs crp', 'homocysteine', 'portfolio', 'tien san giat', 'cam thao', 'nsaid', 'ppi',
      'gian tinh mach', 'roi loan nuot', 'epa', 'dha',
    ],
  },
  {
    topic: 'Dạ dày & Tiêu hóa',
    keywords: [
      'da day', 'trao nguoc', 'gerd', 'bao tu', 'dai trang', 'ibs', 'ruot kich thich',
      'fodmap', 'tieu hoa', 'di ngoai', 'o chua', 'viem loet', 'tao bon', 'day bung', 'hp',
    ],
  },
  {
    topic: 'Gan, Thận & Gout',
    keywords: [
      'gan', 'gan nhiem mo', 'nafld', 'masld', 'men gan', 'gout', 'gut', 'acid uric',
      'purin', 'than', 'suy than', 'ckd', 'egfr', 'loc mau', 'chay than', 'soi than', 'oxalat', 'xich tieu dau',
    ],
  },
  {
    topic: 'Hỗ trợ Dinh dưỡng Ung thư & Miễn dịch',
    keywords: [
      'ung thu', 'hoa tri', 'xa tri', 'mien dich', 'khoi u', 'bo doi te bao', 'suy mon',
      'cachexia', 'canh duong sinh', 'fucoidan', 'nam dong co', 'phuc hoi sau dieu tri',
    ],
  },
  {
    topic: 'Xương khớp & Bệnh Tự miễn',
    keywords: [
      'xuong khop', 'viem khop', 'thoai hoa khop', 'loang xuong', 'tu mien', 'canxi',
      'omega 3', 'sarcopenia', 'khoi co', 'gay xuong', 'leaky gut', 'dau nhuc',
    ],
  },
  {
    topic: 'Nội tiết, Tuyến giáp & Giấc ngủ',
    keywords: [
      'tuyen giap', 'suy giap', 'cuong giap', 'hashimoto', 'basedow', 'goitrogen', 'iot',
      'mat ngu', 'kho ngu', 'stress', 'cortisol', 'tien man kinh', 'man kinh', 'pcos',
      'migraine', 'dau nua dau', 'tyramine', 'tri nho', 'nhip sinh hoc', 'gio an toi',
    ],
  },
  {
    topic: 'An toàn Dinh dưỡng & Vi chất',
    keywords: [
      'thieu chat', 'vi chat', 'vitamin b12', 'b12', 'asen', 'pba', 'hijiki', 'kim loai nang',
      'mang thai', 'me bau', 'tre nho', 'nguoi cao tuoi', 'sut can', 'thieu mau',
      'healing crisis', 'thai doc', 'xet nghiem',
    ],
  },
  {
    topic: 'Thực hành Bếp & Lối sống Thực Dưỡng',
    keywords: [
      'phan biet gao lut', 'cach nau com', 'tamari', 'miso', 'mo muoi', 'umeboshi',
      'tra gao lut', 'bancha', 'kukicha', 'dam thuc vat', 'dau ep lanh', 'van phong',
      '5 tru cot', 'loi song', 'san day', 'me den', 'rong bien',
    ],
  },
];

export function normalizeVietnameseText(input: string): string {
  return (input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const PROTECTED_MEDICAL_TOKENS = new Set([
  'gout', 'stress', 'pdf', 'miso', 'natto', 'pcos', 'ibs', 'ckd', 'egfr',
  'gerd', 'hba1c', 'masld', 'nafld', 'fodmap', 'dash', 'pba', 'b12', 'rs3', 'ldl', 'hdl',
  'glp1', 'sglt2', 'sglt2i', 'homa', 'whtr', 'bmi', 'osa', 'gdm', 'cgm', 'scfa', 'cck', 'pyy',
  'glut4', 'keto', 'acarbose', 'metformin', 'ozempic', 'rybelsus', 'jardiance', 'forxiga',
  'gastroparesis', 'remission', 'plateau', 'stevia', 'erythritol', 'quinoa', 'kombucha',
  'statin', 'doac', 'xarelto', 'eliquis', 'pradaxa', 'acei', 'arb', 'losartan', 'valsartan',
  'enalapril', 'amlodipine', 'nifedipine', 'furosemide', 'indapamide', 'spironolactone',
  'clopidogrel', 'aspirin', 'coq10', 'tmao', 'hscrp', 'homocysteine', 'nattokinase', 'tia',
  'nsaid', 'ibuprofen', 'diclofenac', 'omeprazole', 'ppi', 'epa', 'dha', 'kcl', 'hctz', 'aha', 'esc',
]);

/**
 * Strips stray uncomposed Vietnamese Telex suffixes on mis-typed words
 * e.g. "gaoj" -> "gao", "luwts" -> "lut", "duowngf" -> "duong", "thuwcj" -> "thuc".
 */
function repairTelexGlitchToken(token: string): string {
  if (token.length < 3 || token.length > 10 || PROTECTED_MEDICAL_TOKENS.has(token)) {
    return token;
  }
  let repaired = token
    .replace(/dd/g, 'd')
    .replace(/aa/g, 'a')
    .replace(/ee/g, 'e')
    .replace(/oo/g, 'o')
    .replace(/uw/g, 'u')
    .replace(/ow/g, 'o')
    .replace(/aw/g, 'a');

  // Strip trailing stray Telex tone keys (s/f/r/x/j) when preceded by a consonant or vowel cluster
  if (/[aeiou][a-z]*[fsrxj]$/.test(repaired) && !PROTECTED_MEDICAL_TOKENS.has(repaired)) {
    const candidate = repaired.slice(0, -1);
    if (candidate.length >= 2) {
      repaired = candidate;
    }
  }
  return repaired;
}

export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  if (Math.abs(m - n) > 2) return 99;

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[m][n];
}

function tokenizeMeaningful(normalized: string): string[] {
  return normalized
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !VIETNAMESE_STOP_WORDS.has(w));
}

/**
 * Pure-code Vietnamese spelling & typo correction tailored to Thực Dưỡng & chronic conditions.
 */
export function correctVietnameseQuery(rawQuery: string): CorrectedQueryResult {
  const original = (rawQuery || '').replace(/\s+/g, ' ').trim();
  if (!original) {
    return {
      original: '',
      corrected: '',
      normalized: '',
      tokens: [],
      wasCorrected: false,
      corrections: [],
      detectedTopics: [],
    };
  }

  const corrections: SpellCorrectionEntry[] = [];
  const rawWords = original.split(/\s+/);
  const repairedWords: string[] = [];

  // Step 1: Repair Telex glitches and fuzzy single-word typos against domain vocabulary
  for (const word of rawWords) {
    const cleanNorm = normalizeVietnameseText(word);
    if (!cleanNorm || cleanNorm.length < 3) {
      repairedWords.push(word);
      continue;
    }

    const telexFixed = repairTelexGlitchToken(cleanNorm);
    const exactVocab = DOMAIN_VOCABULARY.find((v) => v.normalized === telexFixed);
    if (exactVocab) {
      if (telexFixed !== cleanNorm) {
        corrections.push({ from: word, to: exactVocab.display });
        repairedWords.push(exactVocab.display);
      } else {
        repairedWords.push(word);
      }
      continue;
    }

    // Check Damerau-Levenshtein distance against domain words (length >= 4 to avoid false positives)
    if (telexFixed.length >= 4 && !VIETNAMESE_STOP_WORDS.has(telexFixed)) {
      let bestMatch: { normalized: string; display: string; dist: number } | null = null;
      const maxAllowed = telexFixed.length >= 6 ? 2 : 1;

      for (const vocab of DOMAIN_VOCABULARY) {
        if (vocab.normalized.length < 4) continue;
        // Require same first letter or transposition of first 2 letters to prevent wild drift
        const firstMatches =
          vocab.normalized[0] === telexFixed[0] ||
          (vocab.normalized[0] === telexFixed[1] && vocab.normalized[1] === telexFixed[0]) ||
          (vocab.normalized[0] === 'l' && telexFixed[0] === 'n') ||
          (vocab.normalized[0] === 'n' && telexFixed[0] === 'l') ||
          (vocab.normalized[0] === 'x' && telexFixed[0] === 's') ||
          (vocab.normalized[0] === 's' && telexFixed[0] === 'x');
        if (!firstMatches) continue;

        const dist = damerauLevenshtein(telexFixed, vocab.normalized);
        if (dist > 0 && dist <= maxAllowed && (!bestMatch || dist < bestMatch.dist)) {
          bestMatch = { ...vocab, dist };
        }
      }

      if (bestMatch) {
        corrections.push({ from: word, to: bestMatch.display });
        repairedWords.push(bestMatch.display);
        continue;
      }
    }

    repairedWords.push(word);
  }

  let workingText = repairedWords.join(' ');
  const workingNormalized = normalizeVietnameseText(workingText);

  // Step 2: Apply multi-word phrase restorations (e.g. "gao nut" -> "gạo lứt", "chao nguoc" -> "trào ngược")
  for (const [pattern, displayPhrase, normalizedTarget] of PHRASE_CORRECTION_MAP) {
    if (pattern.test(workingNormalized)) {
      // Replace matching normalized span inside workingText cleanly when accents/typos differ
      const rawNormBefore = normalizeVietnameseText(workingText);
      const replaced = workingText.replace(pattern, (matched) => {
        if (matched.toLowerCase() !== displayPhrase.toLowerCase()) {
          corrections.push({ from: matched, to: displayPhrase });
        }
        return displayPhrase;
      });
      if (replaced !== workingText) {
        workingText = replaced;
      } else if (
        rawNormBefore.includes(normalizedTarget) &&
        !workingText.toLowerCase().includes(displayPhrase.toLowerCase())
      ) {
        // Restore missing Vietnamese diacritics on exact ASCII phrase match
        const asciiRegex = new RegExp(`\\b${normalizedTarget.replace(/\s+/g, '\\s+')}\\b`, 'gi');
        workingText = workingText.replace(asciiRegex, (matched) => {
          if (matched.toLowerCase() !== displayPhrase.toLowerCase()) {
            corrections.push({ from: matched, to: displayPhrase });
          }
          return displayPhrase;
        });
      }
    }
  }

  const finalNormalized = normalizeVietnameseText(workingText);
  const tokens = tokenizeMeaningful(finalNormalized);

  const detectedTopics = TOPIC_SIGNAL_KEYWORDS.filter((entry) =>
    entry.keywords.some((kw) => finalNormalized.includes(kw)),
  ).map((entry) => entry.topic);

  const dedupedCorrections = corrections.filter(
    (entry, idx, arr) =>
      entry.from.toLowerCase() !== entry.to.toLowerCase() &&
      arr.findIndex((other) => other.from.toLowerCase() === entry.from.toLowerCase()) === idx,
  );

  return {
    original,
    corrected: workingText,
    normalized: finalNormalized,
    tokens,
    wasCorrected:
      dedupedCorrections.length > 0 &&
      workingText.toLowerCase() !== original.toLowerCase(),
    corrections: dedupedCorrections,
    detectedTopics,
  };
}

function scoreQaItem(item: QuickQaItem, corrected: CorrectedQueryResult): number {
  if (!item.is_active) return 0;

  const qNorm = normalizeVietnameseText(item.question);
  const aliasNorms = (item.aliases || []).map((a) => normalizeVietnameseText(a)).filter(Boolean);
  const topicNorm = normalizeVietnameseText(item.topic);
  const shortNorm = normalizeVietnameseText(item.short_answer);
  const bodyNorm = normalizeVietnameseText(item.answer);

  let score = 0;

  // Exact or near-exact full-phrase match (raw 1000 always outranks partial matches)
  if (qNorm === corrected.normalized || aliasNorms.includes(corrected.normalized)) {
    return 1000;
  }

  let exactOrAliasHit = false;
  if (
    corrected.normalized.length >= 6 &&
    (qNorm.includes(corrected.normalized) ||
      aliasNorms.some(
        (a) =>
          a.length >= 6 &&
          (a.includes(corrected.normalized) ||
            (a.length >= 8 && corrected.normalized.includes(a))),
      ))
  ) {
    exactOrAliasHit = true;
    score += 55;
  }

  // Generic structural words that occur across many medical queries shouldn't alone force a high match
  const LOW_SIGNAL_TOKENS = new Set([
    'hoi', 'chung', 'benh', 'anh', 'huong', 'chi', 'so', 'van', 'de', 'cach', 'dung', 'mon', 'thuc', 'duong',
  ]);

  // Bigram overlap for strong Vietnamese compound words ("gao lut", "tieu duong", "da day", "trao nguoc")
  const queryWords = corrected.normalized.split(/\s+/).filter(Boolean);
  const bigrams: string[] = [];
  for (let i = 0; i < queryWords.length - 1; i++) {
    bigrams.push(`${queryWords[i]} ${queryWords[i + 1]}`);
  }

  const combinedTitleAliases = `${qNorm} ${aliasNorms.join(' ')} ${topicNorm}`;
  let bigramHits = 0;
  for (const bg of bigrams) {
    const [w1, w2] = bg.split(' ');
    const bothLowSignal = LOW_SIGNAL_TOKENS.has(w1) && LOW_SIGNAL_TOKENS.has(w2);
    if (combinedTitleAliases.includes(bg)) {
      bigramHits += 1;
      score += bothLowSignal ? 5 : 18;
    } else if (shortNorm.includes(bg)) {
      score += bothLowSignal ? 2 : 8;
    }
  }

  // Meaningful token overlap with fuzzy token matching
  const itemTitleTokens = new Set(tokenizeMeaningful(combinedTitleAliases));
  const itemBodyTokens = new Set(tokenizeMeaningful(`${shortNorm} ${bodyNorm}`));
  let matchedTokenCount = 0;
  let strongMatchedCount = 0;

  for (const tok of corrected.tokens) {
    const isLowSignal = LOW_SIGNAL_TOKENS.has(tok) || tok.length <= 2;
    if (itemTitleTokens.has(tok)) {
      matchedTokenCount += isLowSignal ? 0.35 : 1;
      if (!isLowSignal) strongMatchedCount += 1;
      score += isLowSignal ? 4 : 14;
    } else if (itemBodyTokens.has(tok)) {
      matchedTokenCount += isLowSignal ? 0.2 : 0.6;
      if (!isLowSignal) strongMatchedCount += 0.5;
      score += isLowSignal ? 2 : 5;
    } else if (tok.length >= 4 && !isLowSignal) {
      // Fuzzy check against item title tokens
      for (const candidate of itemTitleTokens) {
        if (candidate.length >= 4 && damerauLevenshtein(tok, candidate) <= 1) {
          matchedTokenCount += 0.85;
          strongMatchedCount += 0.85;
          score += 11;
          break;
        }
      }
    }
  }

  const coverageRatio =
    corrected.tokens.length > 0
      ? Math.min(1, matchedTokenCount / corrected.tokens.length)
      : 0;
  if (corrected.tokens.length > 0) {
    score += Math.round(coverageRatio * 26);
  }

  // Topic alignment bonus
  if (corrected.detectedTopics.includes(item.topic)) {
    score += 12;
  }

  // Slight tie-breaker bonus for Google Sheet items and higher editorial priority
  if (item.source === 'google_sheet' && score >= 25) {
    score += 3;
  }
  if (bigramHits > 0 && item.priority > 0) {
    score += Math.min(4, Math.floor(item.priority / 25));
  }

  // Guardrail: prevent unrelated multi-word queries with weak token coverage from falsely crossing Tier 1 (>= 52)
  if (!exactOrAliasHit && corrected.tokens.length >= 4 && (coverageRatio < 0.35 || strongMatchedCount < 1.2)) {
    score = Math.min(score, 44);
  }

  // Return unclamped raw score so specific high-overlap questions strictly outrank generic pillar items
  return Math.round(score);
}

const PRODUCT_HANDLE_ALIASES: Record<string, string> = {
  'gao-lut-do-huu-co': 'gao-lut-dinh-duong-phuc-tho-1kg',
  'gao-lut-tim-than': 'gao-lut-tim-than-export-1kg',
  'gao-lut-st25': 'gao-lut-st25-export-tui-2kg',
  'gao-lut-nay-mam': 'gao-lut-den-huyen-ngoc-2kg',
  'bun-gao-lut-huyet-rong': 'bun-gao-lut-do',
  'pho-gao-lut': 'pho-lut-do-500g',
  'tuong-tamari-lau-nam': 'nuoc-tuong-dau-den-huu-co-joyspring-210ml',
  'tuong-miso-huu-co': 'nuoc-tuong-huu-co-it-muoi-joyspring-210ml',
  'dau-me-ep-lanh': 'dau-dua-duong-sanh-ep-thu-cong-500ml',
  'muoi-me-gomasio': 'muoi-hong-himalaya-xay-nhuyen-vipep-hu-nhua-500g',
  'tra-bancha-lau-nam': 'tra-rau-cu-tui-loc-canh-duong-sinh-tui-loc',
  'tra-binh-minh-thuc-duong': 'bot-san-day-460gr',
  'tra-gao-lut-rang': 'tra-la-sen-20-goi',
  'tra-dau-den-xanh-long': 'tra-la-sen-20-goi',
  'bot-ngu-coc-dinh-duong': 'bot-ngu-coc-tami-khong-duong-900g-18-g-x-50-goi',
  'bot-san-day-nguyen-chat': 'bot-san-day-460gr',
  'rong-bien-wakame': 'canh-rong-bien-1-2-3-ngon-55g',
  'rong-bien-kombu': 'bot-nem-tao-bien-hu-350gr',
  'xich-tieu-dau': 'xich-tieu-dau-song-1-kg',
  'dau-den-xanh-long': 'dau-do-azuki-huu-co-c-lavie-vn-xich-tieu-dau-200g',
  'me-vang-nguyen-vo': 'hat-me-vang-huu-co-c-lavie-200g',
  'me-den-nguyen-vo': 'me-den-huu-co-c-lavie-vn-200g',
  'mo-muoi-lau-nam': 'giam-tao-huu-co-bragg-473ml',
  'canh-duong-sinh-hoa-tan': 'chiet-xuat-rau-cu-hon-hop-vegetable-drink-canh-duong-sinh-hoa-tan-h-60-goi',
  'nam-dong-co-huu-co': 'bot-nem-nguu-bang-450g',
};

function resolveRelatedProducts(
  allProducts: Product[],
  explicitHandles: string[],
  searchKeywords: string[],
  limit = 3,
): Product[] {
  const activeProducts = allProducts.filter((p) => p.status === 'active');
  if (activeProducts.length === 0) return [];

  const picked: Product[] = [];
  const seenIds = new Set<number>();

  // 1. Explicit handle / alias / keyword matches specified by the Q&A entry (supports Google Sheet shorthand handles)
  for (const rawHint of explicitHandles) {
    const rawSlug = normalizeVietnameseText(rawHint).replace(/\s+/g, '-');
    const resolvedHint = PRODUCT_HANDLE_ALIASES[rawSlug] || rawHint;
    const normHint = normalizeVietnameseText(resolvedHint).replace(/\s+/g, '-');
    const normWords = normalizeVietnameseText(resolvedHint);
    if (!normWords) continue;

    const match = activeProducts.find((p) => {
      if (seenIds.has(p.id)) return false;
      const handleNorm = normalizeVietnameseText(p.handle).replace(/\s+/g, '-');
      const titleNorm = normalizeVietnameseText(`${p.title} ${p.tags || ''}`);
      return (
        handleNorm === normHint ||
        handleNorm.includes(normHint) ||
        titleNorm.includes(normWords)
      );
    });

    if (match) {
      seenIds.add(match.id);
      picked.push(match);
      if (picked.length >= limit) return picked;
    }
  }

  // 2. Smart contextual fallback scoring using query & topic keywords
  const scored = activeProducts
    .filter((p) => !seenIds.has(p.id))
    .map((p) => {
      const hay = normalizeVietnameseText(
        `${p.title} ${p.product_type} ${p.tags || ''} ${p.vendor}`,
      );
      let s = 0;
      for (const kw of searchKeywords) {
        if (kw.length >= 2 && hay.includes(kw)) {
          s += kw.includes(' ') ? 12 : 4;
        }
      }
      if (p.is_best_seller) s += 1;
      return { product: p, score: s };
    })
    .filter((entry) => entry.score >= 4)
    .sort((a, b) => b.score - a.score);

  for (const entry of scored) {
    picked.push(entry.product);
    if (picked.length >= limit) break;
  }

  return picked;
}

function resolveRelatedArticles(
  allArticles: HealthArticleRecord[],
  explicitSlugs: string[],
  searchKeywords: string[],
  limit = 2,
): HealthArticleRecord[] {
  if (!allArticles || allArticles.length === 0) return [];

  const picked: HealthArticleRecord[] = [];
  const seenIds = new Set<number>();

  for (const hint of explicitSlugs) {
    const normHint = normalizeVietnameseText(hint);
    if (!normHint) continue;
    const match = allArticles.find((a) => {
      if (seenIds.has(a.id)) return false;
      const slugNorm = normalizeVietnameseText(a.slug);
      const titleNorm = normalizeVietnameseText(a.title);
      return slugNorm === normHint || slugNorm.includes(normHint) || titleNorm.includes(normHint);
    });
    if (match) {
      seenIds.add(match.id);
      picked.push(match);
      if (picked.length >= limit) return picked;
    }
  }

  const scored = allArticles
    .filter((a) => !seenIds.has(a.id))
    .map((a) => {
      const hay = normalizeVietnameseText(
        `${a.title} ${a.cluster_name} ${a.meta_description} ${(a.summary_points || []).join(' ')}`,
      );
      let s = 0;
      for (const kw of searchKeywords) {
        if (kw.length >= 2 && hay.includes(kw)) {
          s += kw.includes(' ') ? 14 : 4;
        }
      }
      return { article: a, score: s };
    })
    .filter((entry) => entry.score >= 4)
    .sort((a, b) => b.score - a.score);

  for (const entry of scored) {
    picked.push(entry.article);
    if (picked.length >= limit) break;
  }

  return picked;
}

function resolveRelatedBooks(
  allBooks: LibraryBook[],
  explicitSlugs: string[],
  searchKeywords: string[],
  limit = 2,
): LibraryBook[] {
  if (!allBooks || allBooks.length === 0) return [];

  const picked: LibraryBook[] = [];
  const seenIds = new Set<string>();

  for (const hint of explicitSlugs) {
    const normHint = normalizeVietnameseText(hint);
    if (!normHint) continue;
    const match = allBooks.find((b) => {
      if (seenIds.has(b.id)) return false;
      return (
        normalizeVietnameseText(b.slug).includes(normHint) ||
        normalizeVietnameseText(b.title).includes(normHint)
      );
    });
    if (match) {
      seenIds.add(match.id);
      picked.push(match);
      if (picked.length >= limit) return picked;
    }
  }

  const scored = allBooks
    .filter((b) => !seenIds.has(b.id))
    .map((b) => {
      const hay = normalizeVietnameseText(`${b.title} ${b.category} ${b.description} ${b.author}`);
      let s = 0;
      for (const kw of searchKeywords) {
        if (kw.length >= 2 && hay.includes(kw)) {
          s += kw.includes(' ') ? 12 : 3;
        }
      }
      return { book: b, score: s };
    })
    .sort((a, b) => b.score - a.score || a.book.book_number - b.book.book_number);

  for (const entry of scored) {
    if (entry.score > 0 || picked.length === 0) {
      picked.push(entry.book);
    }
    if (picked.length >= limit) break;
  }

  return picked;
}

/**
 * Pure-code Instant Q&A Search & Answer Synthesizer.
 * Guarantees EVERY user question receives a clear, empathetic, structured Thực Dưỡng answer
 * with smart links to products, articles, and free PDF books.
 */
export function answerQuickQuestion(
  rawQuery: string,
  items: QuickQaItem[],
  resources: QuickQaResources = {},
): QuickQaAnswerResult {
  const correction = correctVietnameseQuery(rawQuery);
  const candidateItems =
    resources.searchIndex && resources.searchIndex.items.length > 80
      ? queryQuickQaIndexCandidates(resources.searchIndex, correction, 60)
      : items.filter((item) => item.is_active);

  const ranked = candidateItems
    .map((item) => ({ item, score: scoreQaItem(item, correction) }))
    .sort((a, b) => b.score - a.score || b.item.priority - a.item.priority);

  const top = ranked[0];
  const second = ranked[1];

  // Collect bigrams + tokens + detected topic names to power cross-linking
  const queryWords = correction.normalized.split(/\s+/).filter(Boolean);
  const bigrams: string[] = [];
  for (let i = 0; i < queryWords.length - 1; i++) {
    bigrams.push(`${queryWords[i]} ${queryWords[i + 1]}`);
  }
  const searchKeywords = Array.from(
    new Set([
      ...bigrams,
      ...correction.tokens,
      ...correction.detectedTopics.map((t) => normalizeVietnameseText(t)),
    ]),
  );

  const detectedTopic =
    top && top.score >= 30
      ? top.item.topic
      : correction.detectedTopics[0] || 'Thực Dưỡng Hiện Đại';

  const thinkingSteps = [
    correction.wasCorrected
      ? `Đang chuẩn hóa từ khóa "${correction.corrected}"...`
      : `Đang phân tích câu hỏi về ${detectedTopic}...`,
    'Đang tra cứu kho tri thức Thực Dưỡng Hiện Đại Phúc Thọ...',
    'Đang tổng hợp hướng dẫn & chọn lọc bài viết, sách PDF, thực phẩm phù hợp...',
  ];

  // TIER 1: Exact / High Confidence Match
  if (top && top.score >= 52) {
    const item = top.item;
    const relatedProducts = resolveRelatedProducts(
      resources.products || [],
      item.product_handles || [],
      [...searchKeywords, normalizeVietnameseText(item.question)],
      3,
    );
    const relatedArticles = resolveRelatedArticles(
      resources.articles || [],
      item.article_slugs || [],
      [...searchKeywords, normalizeVietnameseText(item.topic)],
      2,
    );
    const relatedBooks = resolveRelatedBooks(
      resources.books || [],
      item.book_slugs || [],
      [...searchKeywords, normalizeVietnameseText(item.topic)],
      2,
    );

    const followUps =
      item.follow_ups.length > 0
        ? item.follow_ups.slice(0, 3)
        : ranked
            .slice(1, 4)
            .map((r) => r.item.question);

    return {
      confidence: top.score >= 82 ? 'exact' : 'high',
      score: Math.min(100, top.score),
      shouldLogGap: false,
      correction,
      primaryItem: item,
      topic: item.topic,
      headline: item.question,
      shortAnswer: item.short_answer,
      fullAnswer: item.answer,
      caution: item.caution,
      imageUrl: item.image_url,
      imageAlt: item.image_alt || item.question,
      sourceLabel:
        item.source === 'google_sheet'
          ? `Kho tri thức Phúc Thọ (${item.source_sheet_name || 'Google Sheets'})`
          : 'Kho tri thức Thực Dưỡng Hiện Đại Phúc Thọ',
      relatedProducts,
      relatedArticles,
      relatedBooks,
      followUps,
      thinkingSteps,
    };
  }

  // TIER 2: Composed Multi-Source Answer (Medium match: combines top 2 insights + real articles/products)
  if (top && top.score >= 28) {
    const primary = top.item;
    const extraBullets: string[] = [];
    if (second && second.score >= 24) {
      extraBullets.push(
        `Góc nhìn bổ sung (${second.item.topic}): ${second.item.short_answer}`,
      );
    }

    const composedAnswer = [
      primary.answer,
      ...(extraBullets.length > 0 ? ['', ...extraBullets] : []),
      '',
      'Ghi nhận bổ sung: Câu hỏi chi tiết của bạn đã được lưu lại để đội ngũ Thực Dưỡng Phúc Thọ biên soạn thêm mục giải đáp chuyên sâu trong bản cập nhật tiếp theo.',
    ].join('\n');

    const relatedProducts = resolveRelatedProducts(
      resources.products || [],
      [...(primary.product_handles || []), ...(second?.item.product_handles || [])],
      searchKeywords,
      3,
    );
    const relatedArticles = resolveRelatedArticles(
      resources.articles || [],
      [...(primary.article_slugs || []), ...(second?.item.article_slugs || [])],
      searchKeywords,
      2,
    );
    const relatedBooks = resolveRelatedBooks(
      resources.books || [],
      [...(primary.book_slugs || []), ...(second?.item.book_slugs || [])],
      searchKeywords,
      2,
    );

    return {
      confidence: 'composed',
      score: top.score,
      shouldLogGap: top.score < 45,
      correction,
      primaryItem: primary,
      topic: primary.topic,
      headline: `Gợi ý gần nhất cho: "${correction.corrected}"`,
      shortAnswer: primary.short_answer,
      fullAnswer: composedAnswer,
      caution: primary.caution,
      imageUrl: primary.image_url,
      imageAlt: primary.image_alt || primary.question,
      sourceLabel: 'Tổng hợp từ Kho tri thức Thực Dưỡng Phúc Thọ',
      relatedProducts,
      relatedArticles,
      relatedBooks,
      followUps: [
        primary.question,
        ...(second ? [second.item.question] : []),
        'Người mới bắt đầu ăn Thực Dưỡng Hiện Đại nên bắt đầu từ đâu?',
      ].slice(0, 3),
      thinkingSteps,
    };
  }

  // TIER 3: Guided Universal Fallback (Guarantees EVERY question receives helpful guidance + logs gap)
  const relatedProducts = resolveRelatedProducts(
    resources.products || [],
    ['gao-lut-st25', 'canh-duong-sinh', 'tra-binh-minh'],
    searchKeywords,
    3,
  );
  const relatedArticles = resolveRelatedArticles(
    resources.articles || [],
    [],
    searchKeywords,
    2,
  );
  const relatedBooks = resolveRelatedBooks(resources.books || [], [], searchKeywords, 2);

  const guidedShort = `Với câu hỏi "${correction.corrected}", Thực Dưỡng Hiện Đại khuyến nghị ưu tiên nền tảng ăn sạch 5 Không, tinh bột nguyên cám dễ tiêu và điều chỉnh gia vị theo đúng thể trạng hiện tại.`;
  const guidedBody = `Hiện kho Hỏi nhanh chưa có mục giải đáp riêng biệt khớp 100% với tình huống cụ thể này, nhưng bạn có thể áp dụng ngay 3 nguyên tắc an toàn của Thực Dưỡng Hiện Đại Phúc Thọ:

1. Chọn nguyên liệu nguyên bản, sạch chuẩn 5 Không: Giảm đường tinh luyện, bột ngọt, thực phẩm công nghiệp và dầu chiên lại; chuyển dần sang gạo lứt nấu mềm, rau củ theo mùa và gia vị lên men tự nhiên.
2. Lắng nghe phản ứng cơ thể & nhai kỹ: Ăn vừa no (khoảng 75–80%), nhai kỹ mỗi miếng và theo dõi chỉ số sức khỏe thực tế nếu đang có bệnh nền mạn tính.
3. Tra cứu thêm & hỏi chuyên gia 1-1: Hệ thống đã tự động ghi nhận câu hỏi của bạn vào danh sách biên soạn bổ sung. Bạn có thể xem thêm bài viết, sách PDF miễn phí đính kèm bên dưới hoặc bấm nhắn Zalo để Phúc Thọ tư vấn trực tiếp theo hồ sơ sức khỏe của bạn.`;

  return {
    confidence: 'guided',
    score: top?.score || 0,
    shouldLogGap: true,
    correction,
    primaryItem: null,
    topic: detectedTopic,
    headline: `Gợi ý Thực Dưỡng cho: "${correction.corrected}"`,
    shortAnswer: guidedShort,
    fullAnswer: guidedBody,
    caution:
      'Nếu bạn đang điều trị bệnh mạn tính hoặc dùng thuốc kê đơn, hãy giữ phác đồ của bác sĩ và tham vấn thêm trước khi thay đổi chế độ ăn.',
    sourceLabel: 'Hướng dẫn nền tảng Thực Dưỡng Hiện Đại Phúc Thọ',
    relatedProducts,
    relatedArticles,
    relatedBooks,
    followUps: [
      'Người mới bắt đầu ăn Thực Dưỡng Hiện Đại nên bắt đầu từ đâu?',
      'Người bị tiểu đường ăn gạo lứt có ổn định đường huyết không?',
      'Người bị đau dạ dày, trào ngược ăn gạo lứt thế nào?',
    ],
    thinkingSteps,
  };
}

/**
 * Pure RFC-4180 CSV parser supporting UTF-8 Vietnamese, BOM removal, and quoted multiline cells.
 */
export function parseCsvRows(csvText: string): string[][] {
  const clean = (csvText || '').replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows.filter((r) => r.some((c) => c.trim() !== ''));
}

function splitListField(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(/[|;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function splitCommaOrPipe(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(/[,|;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function normalizeHeaderName(header: string): string {
  return normalizeVietnameseText(header).replace(/\s+/g, '_');
}

const HEADER_ALIAS_MAP: Record<string, string> = {
  id: 'id',
  ma: 'id',
  ma_cau_hoi: 'id',
  topic: 'topic',
  chu_de: 'topic',
  nhom_benh: 'topic',
  danh_muc: 'topic',
  question: 'question',
  cau_hoi: 'question',
  aliases: 'aliases',
  cau_hoi_tuong_tu: 'aliases',
  tu_khoa: 'aliases',
  keywords: 'aliases',
  short_answer: 'short_answer',
  tom_tat: 'short_answer',
  tra_loi_ngan: 'short_answer',
  answer: 'answer',
  cau_tra_loi: 'answer',
  noi_dung: 'answer',
  caution: 'caution',
  luu_y: 'caution',
  luu_y_y_khoa: 'caution',
  image: 'image',
  image_url: 'image',
  hinh_anh: 'image',
  anh: 'image',
  product_handles: 'product_handles',
  san_pham_lien_quan: 'product_handles',
  san_pham: 'product_handles',
  article_slugs: 'article_slugs',
  bai_viet_lien_quan: 'article_slugs',
  bai_viet: 'article_slugs',
  book_slugs: 'book_slugs',
  sach_lien_quan: 'book_slugs',
  sach: 'book_slugs',
  follow_ups: 'follow_ups',
  cau_hoi_tiep_theo: 'follow_ups',
  goi_y_tiep: 'follow_ups',
  priority: 'priority',
  do_uu_tien: 'priority',
  status: 'status',
  trang_thai: 'status',
};

export interface ParsedSheetQaOptions {
  sheetName: string;
  defaultTopic?: string;
  resolveImage?: (rawImageField: string) => string | undefined;
}

export function parseQuickQaCsvToItems(
  csvText: string,
  options: ParsedSheetQaOptions,
): QuickQaItem[] {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) return [];

  const headers = rows[0].map((h) => HEADER_ALIAS_MAP[normalizeHeaderName(h)] || normalizeHeaderName(h));
  const colIndex = new Map<string, number>();
  headers.forEach((h, idx) => {
    if (h && !colIndex.has(h)) colIndex.set(h, idx);
  });

  if (!colIndex.has('question') || (!colIndex.has('answer') && !colIndex.has('short_answer'))) {
    return [];
  }

  const getVal = (r: string[], key: string): string => {
    const idx = colIndex.get(key);
    return idx !== undefined ? (r[idx] || '').trim() : '';
  };

  const nowIso = new Date().toISOString();
  const parsedItems: QuickQaItem[] = [];

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const question = getVal(r, 'question');
    const answer = getVal(r, 'answer');
    const shortAnswer = getVal(r, 'short_answer');
    if (!question || (!answer && !shortAnswer)) continue;

    const statusRaw = normalizeVietnameseText(getVal(r, 'status'));
    const isActive = !['draft', 'nhap', 'an', 'inactive', '0', 'false'].includes(statusRaw);

    const rawId = getVal(r, 'id');
    const sheetSlug = normalizeVietnameseText(options.sheetName).replace(/\s+/g, '-') || 'sheet';
    const safeId = rawId
      ? rawId.replace(/[^a-zA-Z0-9_-]/g, '-')
      : `sheet-${sheetSlug}-${String(i).padStart(3, '0')}`;

    const rawImage = getVal(r, 'image');
    const resolvedImage = rawImage
      ? options.resolveImage
        ? options.resolveImage(rawImage)
        : rawImage
      : undefined;

    const parsedPriority = Number.parseInt(getVal(r, 'priority'), 10);

    parsedItems.push({
      id: safeId,
      topic: getVal(r, 'topic') || options.defaultTopic || 'Thực Dưỡng Hiện Đại',
      question,
      aliases: splitListField(getVal(r, 'aliases')),
      short_answer: shortAnswer || answer.split(/\n/)[0].slice(0, 220),
      answer: answer || shortAnswer,
      caution: getVal(r, 'caution') || undefined,
      image_url: resolvedImage,
      image_alt: question,
      product_handles: splitCommaOrPipe(getVal(r, 'product_handles')),
      article_slugs: splitCommaOrPipe(getVal(r, 'article_slugs')),
      book_slugs: splitCommaOrPipe(getVal(r, 'book_slugs')),
      follow_ups: splitListField(getVal(r, 'follow_ups')),
      priority: Number.isFinite(parsedPriority) ? parsedPriority : 80,
      source: 'google_sheet',
      source_sheet_name: options.sheetName,
      hit_count: 0,
      updated_at: nowIso,
      is_active: isActive,
    });
  }

  return parsedItems;
}

function escapeCsvCell(val: string | number | undefined): string {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildQuickQaCsvTemplate(): string {
  const headers = [
    'id',
    'topic',
    'question',
    'aliases',
    'short_answer',
    'answer',
    'caution',
    'image',
    'product_handles',
    'article_slugs',
    'book_slugs',
    'follow_ups',
    'priority',
    'status',
  ];

  const sampleRows = [
    [
      'td-001',
      'Tiểu đường & Đường huyết',
      'Người tiểu đường uống sữa hạt hay bột ngũ cốc thực dưỡng được không?',
      'tieu duong uong sua hat|bot ngu coc cho nguoi tieu duong|sua hat khong duong',
      'Được, miễn là chọn sữa hạt hoặc bột ngũ cốc nguyên chất KHÔNG ĐƯỜNG, uống lượng vừa phải sau bữa rau/đạm hoặc vào bữa phụ.',
      'Người tiểu đường có thể dùng sữa hạt thực dưỡng (mè đen, hạnh nhân, đậu gà, hạt bí) không đường tinh luyện.\n• Ưu tiên loại xay nguyên cám, không thêm đường mía hay sữa đặc.\n• Uống mỗi lần 150–200ml vào bữa phụ sáng/chiều và theo dõi đường huyết sau 2 giờ.',
      'Không thay thế bữa chính cân bằng hoặc thuốc điều trị tiểu đường của bác sĩ.',
      'sua-hat-thuc-duong.jpg',
      'bot-ngu-coc,me-den',
      'thuc-don-7-ngay-kiem-soat-duong-huyet',
      '',
      'Người tiểu đường nên ăn sáng món thực dưỡng gì?|Người tiểu đường ăn gạo lứt có ổn định đường huyết không?',
      '90',
      'active',
    ],
  ];

  return [
    headers.join(','),
    ...sampleRows.map((row) => row.map((cell) => escapeCsvCell(cell)).join(',')),
  ].join('\n');
}

export function buildUnansweredExportCsv(unanswered: QuickQaUnansweredItem[]): string {
  const headers = [
    'id',
    'topic',
    'question',
    'aliases',
    'short_answer',
    'answer',
    'caution',
    'image',
    'product_handles',
    'article_slugs',
    'book_slugs',
    'follow_ups',
    'priority',
    'status',
  ];

  const rows = unanswered
    .filter((u) => u.status === 'pending')
    .map((u, idx) => [
      `qa-gap-${String(idx + 1).padStart(3, '0')}`,
      u.matched_topic || 'Thực Dưỡng Hiện Đại',
      u.corrected_query || u.original_query,
      u.original_query !== u.corrected_query ? u.original_query : '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      '',
      String(Math.min(100, 70 + u.hit_count * 5)),
      'draft',
    ]);

  return [
    headers.join(','),
    ...rows.map((row) => row.map((cell) => escapeCsvCell(cell)).join(',')),
  ].join('\n');
}

export function computeCoveragePercent(
  totalItems: number,
  pendingUnanswered: number,
): number {
  if (totalItems <= 0) return 0;
  if (pendingUnanswered <= 0) return 100;
  const ratio = totalItems / (totalItems + pendingUnanswered);
  return Math.max(10, Math.min(99, Math.round(ratio * 100)));
}

/**
 * Pure-code client-side inverted token + bigram + topic index.
 * Enables <1ms candidate narrowing even as the Google Sheets Q&A library
 * scales to 500–5,000+ entries, with ZERO backend/D1 search queries.
 */
export function buildQuickQaSearchIndex(items: QuickQaItem[]): QuickQaSearchIndex {
  const activeItems = items.filter((item) => item.is_active);
  const normalizedHaystackById = new Map<string, string>();
  const tokenToIds = new Map<string, Set<string>>();
  const bigramToIds = new Map<string, Set<string>>();
  const topicToIds = new Map<string, Set<string>>();
  const itemById = new Map<string, QuickQaItem>();

  const addPosting = (map: Map<string, Set<string>>, key: string, id: string) => {
    if (!key) return;
    let set = map.get(key);
    if (!set) {
      set = new Set<string>();
      map.set(key, set);
    }
    set.add(id);
  };

  for (const item of activeItems) {
    itemById.set(item.id, item);
    const hay = normalizeVietnameseText(
      `${item.question} ${(item.aliases || []).join(' ')} ${item.topic} ${item.short_answer}`,
    );
    normalizedHaystackById.set(item.id, hay);

    const topicNorm = normalizeVietnameseText(item.topic);
    if (topicNorm) addPosting(topicToIds, topicNorm, item.id);

    const words = hay.split(/\s+/).filter((w) => w.length >= 2 && !VIETNAMESE_STOP_WORDS.has(w));
    const uniqueWords = Array.from(new Set(words));
    for (const w of uniqueWords) {
      addPosting(tokenToIds, w, item.id);
      if (w.length >= 4) {
        addPosting(tokenToIds, w.slice(0, 4), item.id);
      }
    }
    for (let i = 0; i < words.length - 1; i++) {
      addPosting(bigramToIds, `${words[i]} ${words[i + 1]}`, item.id);
    }
  }

  return {
    items: activeItems,
    normalizedHaystackById,
    tokenToIds,
    bigramToIds,
    topicToIds,
    itemById,
  };
}

export function queryQuickQaIndexCandidates(
  index: QuickQaSearchIndex,
  correction: CorrectedQueryResult,
  maxCandidates = 60,
): QuickQaItem[] {
  if (index.items.length <= maxCandidates) {
    return index.items;
  }

  const hits = new Map<string, number>();
  const bump = (ids: Set<string> | undefined, weight: number) => {
    if (!ids) return;
    for (const id of ids) {
      hits.set(id, (hits.get(id) || 0) + weight);
    }
  };

  const words = correction.normalized.split(/\s+/).filter((w) => w.length >= 2);
  for (let i = 0; i < words.length - 1; i++) {
    bump(index.bigramToIds.get(`${words[i]} ${words[i + 1]}`), 6);
  }
  for (const tok of correction.tokens) {
    bump(index.tokenToIds.get(tok), 3);
    if (tok.length >= 4) {
      bump(index.tokenToIds.get(tok.slice(0, 4)), 1);
    }
  }
  for (const topic of correction.detectedTopics) {
    bump(index.topicToIds.get(normalizeVietnameseText(topic)), 4);
  }

  if (hits.size === 0) {
    return index.items.slice(0, maxCandidates);
  }

  const sortedIds = Array.from(hits.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxCandidates)
    .map(([id]) => id);

  const out: QuickQaItem[] = [];
  for (const id of sortedIds) {
    const item = index.itemById.get(id);
    if (item) out.push(item);
  }
  return out;
}
