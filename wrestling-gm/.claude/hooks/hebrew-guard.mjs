#!/usr/bin/env node
// אכיפת עברית בתשובות של Claude (דרישה קבועה של המשתמש, CLAUDE.md: "כלל מספר 1").
// prompt: בכל הודעה של המשתמש מזריק תזכורת לענות בעברית בלבד.
// stop:   כש-Claude מסיים תשובה, בודק את הטקסט. אם רובו באנגלית, חוסם ומחייב לכתוב מחדש בעברית.
import { readFileSync } from 'node:fs';

const mode = process.argv[2];
let input = {};
try { input = JSON.parse(readFileSync(0, 'utf8') || '{}'); } catch {}

const RULE =
  'כלל מספר 1 של המשתמש: כל טקסט שמוצג לו נכתב בעברית בלבד, מההתחלה עד הסוף. ' +
  'כולל תשובות, סיכומים, עדכוני התקדמות בין פעולות, תיאורי פעולות (description), שאלות ואפשרויות בחירה, ' +
  'הודעות שמירה ותיאורי דפים. אנגלית מותרת רק לשמות (מותגים, קבצים, פקודות) ולנתוני המשחק. ' +
  'גם אחרי עבודה ארוכה עם קוד באנגלית, וגם אחרי סיכום של השיחה: עברית.';

if (mode === 'prompt') {
  process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: RULE } }));
  process.exit(0);
}

if (mode !== 'stop') process.exit(0);
// כבר חסמנו פעם אחת בתור הזה: לא נכנסים ללולאה
if (input.stop_hook_active) process.exit(0);

/** הטקסט של התור האחרון של Claude: מהודעת המשתמש האחרונה ועד הסוף */
function lastTurnText() {
  if (typeof input.last_assistant_message === 'string') return input.last_assistant_message;
  if (!input.transcript_path) return '';
  let lines;
  try { lines = readFileSync(input.transcript_path, 'utf8').split('\n').filter(Boolean); } catch { return ''; }
  const parts = [];
  for (let i = lines.length - 1; i >= 0; i--) {
    let e; try { e = JSON.parse(lines[i]); } catch { continue; }
    const msg = e.message ?? {};
    const content = msg.content;
    if (e.type === 'user') {
      // תוצאת כלי היא חלק מהתור; הודעה אמיתית של המשתמש מסיימת את החיפוש
      const isToolResult = Array.isArray(content) && content.some((c) => c?.type === 'tool_result');
      if (!isToolResult && !e.isMeta) break;
      continue;
    }
    if (e.type !== 'assistant') continue;
    if (typeof content === 'string') parts.unshift(content);
    else if (Array.isArray(content)) {
      for (const c of content) {
        if (c?.type === 'text') parts.unshift(c.text);
        // גם תיאורי פעולות ושאלות מוצגים למשתמש
        if (c?.type === 'tool_use' && c.input) {
          if (typeof c.input.description === 'string') parts.unshift(c.input.description);
          if (Array.isArray(c.input.questions)) parts.unshift(JSON.stringify(c.input.questions));
        }
      }
    }
  }
  return parts.join('\n');
}

const raw = lastTurnText();
const prose = raw
  .replace(/```[\s\S]*?```/g, ' ') // בלוקי קוד
  .replace(/`[^`]*`/g, ' ') // קוד בתוך שורה
  .replace(/https?:\/\/\S+/g, ' ') // קישורים
  .replace(/\S+@\S+\.\S+/g, ' ')
  .replace(/(?:[\w.-]+\/)+[\w.-]+/g, ' ') // נתיבים
  .replace(/\b[\w-]+\.(?:md|ts|tsx|js|mjs|json|py|html|css|txt)\b/g, ' '); // שמות קבצים

const hebrew = (prose.match(/[֐-׿]/g) ?? []).length;
const latin = (prose.match(/[A-Za-z]/g) ?? []).length;
const share = latin / Math.max(1, latin + hebrew);

if (latin >= 15 && share > 0.5) {
  process.stdout.write(JSON.stringify({
    decision: 'block',
    reason:
      `התשובה שלך נכתבה ברובה באנגלית (${Math.round(share * 100)}% אותיות לטיניות). ` +
      RULE + ' כתוב עכשיו את אותה תשובה מחדש, בעברית בלבד, בלי להתנצל באריכות ובלי לחזור על פעולות.',
  }));
}
process.exit(0);
