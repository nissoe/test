// רקע מאחורי כל המסכים, כמו במקור (החלטה 80): תמונה של המותג עם לוגו ענק מטושטש וקרני אור.
// בתפריט הפתיחה רקע הליגה, בשבוע של אירוע שיא רקע האירוע, ובשאר הזמן רקע המותג של השחקן.
// התמונות נבנות מהלוגואים: python brand/build_backdrops.py && node brand/render_backdrops.mjs
import { Image, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { pleWeeks } from '../../../engine/src/ai.ts';
import { useStore } from '../store.tsx';

const BACKDROPS: Record<string, any> = {
  lwf: require('../../assets/backdrops/lwf.jpg'),
  ple: require('../../assets/backdrops/ple.jpg'),
  rage: require('../../assets/backdrops/rage.jpg'),
  throwdown: require('../../assets/backdrops/throwdown.jpg'),
  ignite: require('../../assets/backdrops/ignite.jpg'),
  breakout: require('../../assets/backdrops/breakout.jpg'),
  uproar: require('../../assets/backdrops/uproar.jpg'),
};

/** איזה רקע מתאים למסך הנוכחי */
export function backdropKey(phase: string, game: ReturnType<typeof useStore>['game']): string {
  if (!game || phase === 'setup') return 'lwf';
  const st = game.state;
  const ple = phase === 'results' ? !!game.lastResults[0]?.isPle : phase === 'hub' && pleWeeks(st).includes(st.week);
  if (ple) return 'ple';
  return BACKDROPS[game.playerId] ? game.playerId : 'lwf';
}

export function Arena() {
  const { phase, game } = useStore();
  const key = backdropKey(phase, game);
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} pointerEvents="none">
      <Image key={key} source={BACKDROPS[key]} resizeMode="cover" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' }} />
      {/* הצללה עדינה כדי שהטקסט יהיה קריא מעל הרקע */}
      <LinearGradient colors={['#000000aa', '#00000011', '#00000044', '#000000bb']} locations={[0, 0.25, 0.6, 1]} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
    </View>
  );
}
