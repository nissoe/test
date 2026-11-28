// לשעבר: זירה תלת-ממדית חיה (החלטה 63). הוחלפה ברקעים של תמונות, כמו במקור (החלטה 80).
// הממשק נשאר כדי שהמסכים לא ישתנו, והקריאות לא עושות כלום. הקוד הישן נמצא בהיסטוריית ה-git.
type Shot = 'wide' | 'stage' | 'ring' | 'high' | 'ringside' | 'entrance';
interface ScreenContent { kicker?: string; title: string; subtitle?: string; color: string }

const noop = () => {};

export const arena = {
  brand: (_color: string, _name: string) => noop(),
  shot: (_s: Shot) => noop(),
  screen: (_c: ScreenContent) => noop(),
  hype: (_h: number) => noop(),
  pop: (_i?: number) => noop(),
  pyro: () => noop(),
  side: (_side: 'start' | 'end') => noop(),
};
