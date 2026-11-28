// כל המספרים שמכיילים את המשחק, במקום אחד.
// "מודל עבודה" = יכויל במחקר המספרים (החלטה 23) ובסימולטור האיזון.
import type { ClassName } from './types.ts';

export const CONFIG = {
  // ---- ציון קרב (מודל עבודה) ----
  rating: {
    base: 0.75,
    popWeight: 1.8, // לפי פופולריות ממוצעת / 100
    ringWeight: 1.0, // לפי רמת ניסיון ממוצעת / 30
    goodMatchup: 0.4, // ענק–קל-משקל, לוחם–מכתש, מומחה–כולם
    badMatchup: -0.2, // אותו סגנון (לא מומחה)
    faceVsHeel: 0.3,
    sameRole: -0.5,
    rivalryPerLevel: 0.15,
    titleBonus: 0.25,
    tagTeamBonus: 0.2, // צמד אמיתי
    staminaFloor: 50, // מתחת לזה הביצוע נפגע
    staminaPenalty: 1.0,
    noise: 0.4,
    min: 0.5,
    max: 5,
    step: 0.25,
  },
  // ---- ציון התוכנית ----
  show: {
    openerWeight: 0.3,
    mainWeight: 0.4,
    midWeight: 0.3,
  },
  // ---- סיבולת ----
  stamina: {
    cost: { 'נמוכה': 6, 'רגילה': 10, 'משתנה': 12, 'גבוהה': 15, 'גבוהה מאוד': 20, 'קיצונית': 25 } as Record<string, number>,
    titleExtra: 5,
    restRecovery: 12,
    promoRecovery: 6,
    injuryBelow: 40, // מאומת: מתחת ל-40 סיכון הפציעה עולה
    injuryMaxChance: 0.25,
    // מאומת (דוח 2K26): בעונה של 50 שבועות הפציעות ארוכות יותר. הטווחים עצמם מודל עבודה
    injuryWeeks: [1, 4] as [number, number], // עונה של 25 שבועות
    injuryWeeks50: [2, 6] as [number, number], // עונה של 50 שבועות
  },
  // ---- מורל ----
  morale: {
    idleWeeksBeforeDrop: 3,
    idleDrop: 5,
    mainEventGain: 3,
    winGain: 2,
    lossDrop: 1,
  },
  // ---- פופולריות ----
  popularity: {
    winBase: 0.5,
    winPerStar: 0.4, // לכל כוכב מעל 2.5
    badLossBelowStars: 2.5,
    badLoss: 0.5,
    max: 100,
    championBonus: 10,
  },
  // ---- יריבויות ----
  rivalry: {
    levelUpChance: 0.5,
    maxLevel: 4,
  },
  // ---- כלכלה: לפי דוח סוף השבוע של 2K26 (החלטה 78, docs/ui-original.md) ----
  economy: {
    startFans: 1_000_000, // מאומת: כל מותג מתחיל עם מיליון מעריצים
    networkPayout: 18_000, // מאומת: תשלום רשת קבוע בכל שבוע
    adRateBase: 0.035, // מאומת: תעריף פרסום במיליון מעריצים
    adRateDecay: 0.2, // מותאם לנתונים: התעריף יורד מעט ככל שיש יותר מעריצים (0.0334 ב-1.29 מיליון)
    retention: 0.98, // מאומת: שיעור שימור המעריצים
    fansPerPoint: 1000, // מותאם לנתונים: מעריצים חדשים = 1000 × (ציון רייטינג − 45)
    fansBaseline: 45,
    goHomeFansMult: 1.45, // מותאם לנתונים (נקודה אחת): תוכנית לפני אירוע שיא
    pleFansMult: 1.9, // מותאם לנתונים (נקודה אחת): אירוע שיא
    pleWinFans: 5000, // מאומת: ניצחון באירוע שיא
    pleShowBonus: 2, // נצפה: בונוס תוכנית באירוע שיא
    showQualityMax: 30, // מאומת: נקודות איכות = 30 × סכום אחוזי הלוגיסטיקה
    matchCardMax: 120, // מאומת: סולם איכות הכרטיס
    superstarPerLevel: 1.25, // מודל: בונוס רמת מתאבקים = 1.25 × רמת הזירה הממוצעת בכרטיס
    promoFansPerMic: 1000, // מודל: בונוס מעריצים מפרומו לפי המיקרופון
    reserve: 150_000, // המחשב לא יורד מתחת לזה בקניות
    avgStars: 2.5,
    stipCostPerTier: 5000,
    promoCost: { 'Self-Promo': 2500, 'Call-Out': 3000, 'Training': 5000 } as Record<string, number>, // מאומת (2K26)
    trainingXp: 1,
  },
  // ---- התאמות סגנון ----
  goodMatchups: [
    ['Giant', 'Cruiser'],
    ['Fighter', 'Bruiser'],
  ] as [ClassName, ClassName][],
  // ---- אירועי שיא: 16 בעונה של 50 שבועות ----
  pleWeeks50: [3, 6, 9, 12, 15, 18, 21, 25, 28, 31, 34, 37, 40, 43, 46, 50],
  pleWeeks25: [4, 8, 12, 16, 20, 25],
  pleNames: [
    'Rise of Legends', 'Warpath', 'Iron Will', 'Vendetta', 'Blood & Glory', 'Steel Storm', 'Throne Wars', 'Hostile Takeover',
    'Wildfire', 'Winter Wars', 'Full Throttle', 'Supremacy', 'Ironclad', 'Night of Legends', 'Last Legend Standing', 'Legends Forever',
  ],
  pleExtraSlots: 1, // מאומת: עוד קרב בתוכנית שלפני אירוע שיא
  pleExtraPromos: 1, // מאומת (NoobFeed, מקור יחיד): גם עוד פרומו בתוכנית שלפני אירוע שיא
  // ---- אמצע עונה (עונה של 50 שבועות) ----
  // מאומת (דוח 2K26): בשבוע 25 כל מותג בוחר עד 6 מתאבקים לחיזוק סיבולת ומורל. גודל החיזוק מודל עבודה
  midSeason: { week: 25, count: 6, stamina: 30, morale: 15 },
  // ---- תקציב פתיחה ----
  budgetOptions: [3_000_000, 4_000_000, 5_000_000, 6_000_000, 7_000_000], // מאומת, ברירת מחדל 5 מיליון
};
