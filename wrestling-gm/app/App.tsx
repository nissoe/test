// LWF GM — אב-טיפוס: פתיחה, דראפט, תוכנית שבועית, תוצאות וסוף עונה.
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useFonts } from 'expo-font';
import { Anton_400Regular } from '@expo-google-fonts/anton/400Regular';
import { SecularOne_400Regular } from '@expo-google-fonts/secular-one/400Regular';
import { Rubik_400Regular } from '@expo-google-fonts/rubik/400Regular';
import { Rubik_700Bold } from '@expo-google-fonts/rubik/700Bold';
import { Rubik_800ExtraBold } from '@expo-google-fonts/rubik/800ExtraBold';
import { BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed/700Bold';
import { BarlowCondensed_800ExtraBold } from '@expo-google-fonts/barlow-condensed/800ExtraBold';
import { BarlowCondensed_800ExtraBold_Italic } from '@expo-google-fonts/barlow-condensed/800ExtraBold_Italic';
import { Arena } from './src/arena/Arena.tsx';
import { arena } from './src/arena/arena.ts';
import { Draft } from './src/screens/Draft.tsx';
import { Hub } from './src/screens/Hub.tsx';
import { Results, SeasonEnd } from './src/screens/Results.tsx';
import { Setup } from './src/screens/Setup.tsx';
import { GameProvider, useStore } from './src/store.tsx';
import { C, Head } from './src/ui.tsx';
import * as sfx from './src/sfx.ts';
import * as music from './src/music.ts';
import { pleWeeks } from '../engine/src/ai.ts';

// שוליים בטוחים (מגרעת ופס תחתון) – פעם אחת בלבד, כאן
const SAFE_TOP = Platform.OS === 'web' ? 'max(8px, env(safe-area-inset-top))' : 8;

// מסך מלא (איפה שהדפדפן מאפשר), ונעילה לרוחב (באנדרואיד)
const canFullscreen = Platform.OS === 'web' && typeof document !== 'undefined' && !!(document.documentElement as any).requestFullscreen && (document as any).fullscreenEnabled !== false;
async function toggleFullscreen() {
  try {
    if (document.fullscreenElement) { await document.exitFullscreen(); return; }
    await document.documentElement.requestFullscreen({ navigationUI: 'hide' } as any);
    await (screen.orientation as any)?.lock?.('landscape').catch(() => {});
  } catch {}
}

/** בטלפון שמוחזק לאורך: בקשה לסובב (החלטה 64, המשחק לרוחב בלבד) */
function RotatePrompt({ lang }: { lang: 'en' | 'he' }) {
  return (
    <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#06070Bf5', alignItems: 'center', justifyContent: 'center', gap: 18, padding: 24, zIndex: 100 }}>
      <Text style={{ fontSize: 64, color: C.gold }}>⟲</Text>
      <Text style={{ fontFamily: lang === 'he' ? 'SecularOne_400Regular' : 'Anton_400Regular', fontSize: 26, color: '#fff', textAlign: 'center', letterSpacing: lang === 'he' ? 0 : 1 }}>
        {lang === 'he' ? 'סובבו את המכשיר לרוחב' : 'ROTATE YOUR DEVICE'}
      </Text>
      <Text style={{ fontFamily: 'Rubik_400Regular', fontSize: 15, color: C.steel, textAlign: 'center', maxWidth: 300 }}>
        {lang === 'he' ? 'המשחק בנוי למסך לרוחב, כמו בקונסולה.' : 'LWF GM is built for landscape, like on a console.'}
      </Text>
      {canFullscreen ? (
        <Pressable onPress={toggleFullscreen} style={{ borderWidth: 1.5, borderColor: C.gold, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 3 }}>
          <Text style={{ fontFamily: 'BarlowCondensed_800ExtraBold', fontSize: 16, color: C.gold, letterSpacing: 1.5 }}>{lang === 'he' ? 'מסך מלא' : 'FULL SCREEN'}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function Logo({ small = false }: { small?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
      <Text style={{ fontFamily: 'Anton_400Regular', fontSize: small ? 18 : 24, color: C.gold, fontStyle: 'italic', letterSpacing: 2, textShadowColor: '#E2B84B88', textShadowRadius: 12 }}>LWF</Text>
      <Text style={{ fontFamily: 'BarlowCondensed_800ExtraBold_Italic', fontSize: small ? 13 : 16, color: C.steel, letterSpacing: 3 }}>GM</Text>
    </View>
  );
}

function Shell() {
  const { phase, lang, setLang, t, game } = useStore();
  const [muted, setMuted] = useState(sfx.isMuted());
  const [musicOn, setMusicOn] = useState(music.isMusicOn());
  const { width: W, height: H } = useWindowDimensions();
  const short = H < 520;
  // טלפון או טאבלט שמוחזק לאורך (מסך מגע צר וגבוה)
  const portraitDevice = W < H && W < 820;
  useEffect(() => sfx.onMute(setMuted), []);
  useEffect(() => music.onMusic(setMusicOn), []);
  // מוזיקת רקע לפי המסך. בשבוע של אירוע שיא: מנגינה אפית
  const pleWeek = !!game && (phase === 'results' ? !!game.lastResults[0]?.isPle : pleWeeks(game.state).includes(game.state.week));
  useEffect(() => {
    const mood: music.Mood = phase === 'setup' ? 'menu' : phase === 'draft' ? 'draft' : phase === 'hub' ? (pleWeek ? 'ple' : 'hub') : phase === 'results' ? (pleWeek ? 'ple' : 'results') : 'seasonEnd';
    music.setMood(mood);
  }, [phase, pleWeek]);
  useEffect(() => { arena.side(lang === 'he' ? 'start' : 'end'); }, [lang]);
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      {/* הזירה החיה מאחורי כל המסכים */}
      <Arena />
      <View style={{ flex: 1 }}>
        <View style={{ flex: 1, direction: lang === 'he' ? 'rtl' : 'ltr' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingBottom: short ? 3 : 8, paddingTop: (short ? 'max(3px, env(safe-area-inset-top))' : SAFE_TOP) as any, borderBottomWidth: 1, borderBottomColor: '#ffffff12', backgroundColor: '#05060Acc' }}>
            <Logo small={short} />
            <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
              {canFullscreen ? (
                <Pressable onPress={toggleFullscreen} hitSlop={8} accessibilityLabel={lang === 'he' ? 'מסך מלא' : 'Full screen'}>
                  <Text style={{ fontSize: 18, color: C.steel }}>⛶</Text>
                </Pressable>
              ) : null}
              <Pressable onPress={() => { sfx.click(); music.setMusicOn(!musicOn); }} hitSlop={8} accessibilityLabel={t('music')}>
                <Text style={{ fontSize: 18, color: musicOn && !muted ? C.gold : C.muted, opacity: musicOn ? 1 : 0.45 }}>♫</Text>
              </Pressable>
              <Pressable onPress={() => sfx.setMuted(!muted)} hitSlop={8}>
                <Text style={{ fontSize: 18, color: muted ? C.muted : C.gold }}>{muted ? '🔇' : '🔊'}</Text>
              </Pressable>
              <Pressable onPress={() => { sfx.click(); setLang(lang === 'en' ? 'he' : 'en'); }} hitSlop={8}>
                <Head size={14} color={C.steel}>{t('language')}</Head>
              </Pressable>
            </View>
          </View>
          {phase === 'setup' ? <Setup /> : phase === 'draft' ? <Draft /> : phase === 'hub' ? <Hub /> : phase === 'results' ? <Results /> : <SeasonEnd />}
        </View>
      </View>
      {portraitDevice ? <RotatePrompt lang={lang} /> : null}
      <StatusBar style="light" />
    </View>
  );
}

export default function App() {
  const [loaded] = useFonts({
    Anton_400Regular,
    SecularOne_400Regular,
    Rubik_400Regular,
    Rubik_700Bold,
    Rubik_800ExtraBold,
    BarlowCondensed_700Bold,
    BarlowCondensed_800ExtraBold,
    BarlowCondensed_800ExtraBold_Italic,
  });
  if (!loaded) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={C.gold} />
      </View>
    );
  }
  return (
    <GameProvider>
      <Shell />
    </GameProvider>
  );
}
