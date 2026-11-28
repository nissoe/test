// סוגי הנתונים של המנוע. שמות השדות תואמים לקבצים ב-content/.

export type ClassName = 'Giant' | 'Cruiser' | 'Bruiser' | 'Fighter' | 'Specialist';
export type Role = 'Face' | 'Heel';
export type Pool = 'active' | 'legend' | 'former' | 'free' | 'local';

/** מתאבק כפי שהוא בקובץ roster.json */
export interface WrestlerData {
  id: string;
  name: string;
  nameHe: string;
  gender: 'M' | 'F';
  tier: string;
  pool: Pool;
  class: ClassName;
  classHe?: string;
  role: Role;
  roleHe?: string;
  popularity: number;
  ringLevel: number;
  mic: number;
  micGrowth: number;
  stamina: number;
  morale: number;
  salary: number;
  finisher: string;
  tagTeam: string | null;
}

/** מתאבק במשחק: הנתונים, ועוד המצב שמשתנה לאורך העונה */
export interface Wrestler extends WrestlerData {
  maxStamina: number;
  brand: string | null;
  injuredWeeks: number;
  weeksSinceBooked: number;
  wins: number;
  losses: number;
}

export interface Stipulation {
  name: string;
  nameHe?: string;
  costTier: number;
  stamina: string;
  starBonus: number;
  rivalry: string;
  unlock: string;
}

export interface VenueTier {
  tier: string;
  tierHe?: string;
  cost: number;
  capacity: number;
  ticket: number;
  quality: number;
  /** נכסים שצריך כדי לקנות את השכבה */
  assets: number;
}

/** שכבה בתחום לוגיסטיקה (צוות, אפקטים, פרסום). נקנית פעם אחת ונשארת פעילה */
export interface LogisticsTier {
  tier: number;
  name: string;
  nameHe?: string;
  assets: number;
  cost: number;
  quality: number;
  /** החזר מעלות התוכנית, באחוזים */
  costComp: number;
  /** מעריצים נוספים בכל שבוע */
  fanBonus: number;
}

export type LogisticsCategory = 'arena' | 'crew' | 'effects' | 'advertising';
export const LOGISTICS_CATEGORIES: LogisticsCategory[] = ['arena', 'crew', 'effects', 'advertising'];

export interface DifficultyLevel {
  name: string;
  nameHe?: string;
  matches: number;
  promos: number;
}

export interface Content {
  roster: WrestlerData[];
  stipulations: Stipulation[];
  venues: VenueTier[];
  logistics: Record<Exclude<LogisticsCategory, 'arena'>, LogisticsTier[]>;
  difficulty: DifficultyLevel[];
}

export interface Title {
  id: string;
  name: string;
  gender: 'M' | 'F';
  kind: 'world' | 'secondary';
  holder: string | null;
  weeksHeld: number;
}

export interface Rivalry {
  a: string;
  b: string;
  level: number;
}

export interface Brand {
  id: string;
  name: string;
  controller: 'ai' | 'local' | 'remote';
  cash: number;
  fans: number;
  /** נכסים לקניית לוגיסטיקה: אחד בכל שבוע */
  assets: number;
  /** השכבה הפעילה בכל תחום, מ-0 (שכבה 1) עד 5 (שכבה 6) */
  logistics: Record<LogisticsCategory, number>;
  roster: string[];
  titles: Title[];
  rivalries: Rivalry[];
  showRatings: number[];
  trophies: number;
}

export type Slot = 'opener' | 'midcard' | 'main';

export interface BookedMatch {
  slot: Slot;
  sides: string[][];
  stipulation: string;
  titleId: string | null;
}

export interface BookedPromo {
  kind: 'Self-Promo' | 'Call-Out' | 'Training';
  wrestlers: string[];
}

export interface ShowPlan {
  matches: BookedMatch[];
  promos: BookedPromo[];
  /** שדרוגי לוגיסטיקה לקנות השבוע (כל אחד מעלה את התחום בשכבה אחת) */
  purchases?: LogisticsCategory[];
  /** באירוע שיא: לקנות את תוספת האולם (נכס אחד ו-50,000) */
  pleBoost?: boolean;
}

/** דוח סוף שבוע, באותם סעיפים כמו במקור */
export interface WeekReport {
  showQualityPct: number;
  showQuality: number;
  matchCardQuality: number;
  superstarBonus: number;
  showBonus: number;
  ratingsScore: number;
  promoFans: number;
  logisticFans: number;
  pleFans: number;
  newFans: number;
  lastWeekFans: number;
  retention: number;
  totalFans: number;
  startingCash: number;
  showCost: number;
  networkPayout: number;
  arenaCrowd: number;
  ticketPrice: number;
  ticketSales: number;
  adRate: number;
  adRevenue: number;
  grossRevenue: number;
  profit: number;
  /** כסף שהושקע בלוגיסטיקה השבוע (לא חלק מעלות התוכנית) */
  investments: number;
}

export interface MatchResult {
  match: BookedMatch;
  stars: number;
  winnerSide: number;
  winners: string[];
  finisher: string;
  newChampion: string | null;
}

export interface ShowResult {
  brand: string;
  week: number;
  isPle: boolean;
  pleName: string | null;
  matches: MatchResult[];
  rating: number;
  attendance: number;
  revenue: number;
  costs: number;
  fansGained: number;
  injuries: string[];
  report: WeekReport;
}

export interface Settings {
  seed: number;
  seasonWeeks: 50 | 25;
  difficulty: string;
  budget: number;
  brands: { id: string; name: string; controller: Brand['controller'] }[];
  rosterTarget: number;
}

export interface GameState {
  settings: Settings;
  week: number;
  season: number;
  wrestlers: Record<string, Wrestler>;
  brands: Brand[];
  history: ShowResult[];
}
