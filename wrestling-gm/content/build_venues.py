"""בונה את האולמות של LWF (החלטה 53): 6 שכבות כמו במקור, ובכל שכבה 4 אולמות בדיוניים בערים שונות.
פלט: content/venues.json, docs/venues.md
מספרי השכבות לפי מדריכי 2K26. מחירי השכבות 3–6 מהמשתמש, מהמשחק (החלטה 77).
"""
import json
import os

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

# שכבה, בעברית, מחיר לתוכנית, האם המחיר מאומת, קיבולת, מחיר כרטיס, בונוס איכות
TIERS = [
    ('High School Gym', 'אולם ספורט של בית ספר', 0, True, 2000, 1.5, 5),
    ('Concert Hall', 'אולם קונצרטים', 100000, True, 5000, 2.0, 8),
    ('Wrestling Center', 'מרכז היאבקות', 250000, True, 10000, 2.5, 11),
    ('Arena', 'ארנה', 350000, True, 20000, 3.0, 14),
    ('Stadium', 'אצטדיון', 450000, True, 30000, 3.5, 17),
    ('Colosseum', 'קולוסיאום', 500000, True, 50000, 4.0, 20),
]
PLE_BONUS = {'cost': 50000, 'assets': 1, 'capacity': 5000, 'ticket': 2.0, 'quality': 5}

# נכסים (Assets) לקניית כל שכבת אולם: מאומת לשכבה 2 (3 נכסים, S5 14:06). השאר מודל עבודה
ARENA_ASSETS = [0, 3, 4, 5, 6, 7]

# שלושת תחומי הלוגיסטיקה האחרים (מסך SHOW LOGISTICS). כל שכבה נקנית פעם אחת ונשארת פעילה.
# מאומת: שכבה 1 בכל תחום חינם ו-+5% איכות; צוות שכבה 2 (Backstage Crew): 2 נכסים, 50,000, +8%, +1% החזר עלות.
# מחירים מאומתים מהמשתמש (החלטה 79): בכל שלושת התחומים 50, 100, 150, 200 ו-250 אלף לשכבות 2–6.
# מודל עבודה: איכות כמו באולמות (+3% לשכבה), נכסים (נכס אחד פחות מהאולם), החזר העלות ובונוס המעריצים.
# שדות: שם, בעברית, נכסים, מחיר, איכות, החזר עלות תוכנית (%), בונוס מעריצים שבועי, מאומת
LOGISTICS = {
    'crew': ('צוות', [
        ('Road Crew', 'צוות דרכים', 0, 0, 5, 0, 0, True),
        ('Backstage Crew', 'צוות מאחורי הקלעים', 2, 50000, 8, 1, 0, True),
        ('Production Crew', 'צוות הפקה', 3, 100000, 11, 2, 0, False),
        ('Event Crew', 'צוות אירועים', 4, 150000, 14, 3, 0, False),
        ('Broadcast Crew', 'צוות שידור', 5, 200000, 17, 4, 0, False),
        ('Elite Crew', 'צוות עילית', 6, 250000, 20, 5, 0, False),
    ]),
    'effects': ('אפקטים', [
        ('Basic Effects', 'אפקטים בסיסיים', 0, 0, 5, 0, 0, True),
        ('Light Show', 'מופע אורות', 2, 50000, 8, 0, 0, False),
        ('Pyrotechnics', 'זיקוקים', 3, 100000, 11, 0, 0, False),
        ('LED Stage', 'במת לדים', 4, 150000, 14, 0, 0, False),
        ('Laser Show', 'מופע לייזרים', 5, 200000, 17, 0, 0, False),
        ('Spectacular', 'מופע ענק', 6, 250000, 20, 0, 0, False),
    ]),
    'advertising': ('פרסום', [
        ('Local Signage', 'שלטים מקומיים', 0, 0, 5, 0, 0, True),
        ('Radio Spots', 'תשדירי רדיו', 2, 50000, 8, 0, 500, False),
        ('Billboards', 'שלטי חוצות', 3, 100000, 11, 0, 1000, False),
        ('TV Commercials', 'פרסומות בטלוויזיה', 4, 150000, 14, 0, 1500, False),
        ('Online Campaign', 'קמפיין ברשת', 5, 200000, 17, 0, 2000, False),
        ('National Campaign', 'קמפיין ארצי', 6, 250000, 20, 0, 2500, False),
    ]),
}

# 4 אולמות בדיוניים לכל שכבה: שם, בעברית, עיר, עיר בעברית
VENUES = {
    'High School Gym': [
        ('Northside High Gym', 'אולם תיכון נורת\'סייד', 'Chicago', 'שיקגו'),
        ('Riverbend Academy Gym', 'אולם אקדמיית ריברבנד', 'Nashville', 'נאשוויל'),
        ('St. Brennan\'s Gym', 'אולם סנט ברנן', 'Dublin', 'דבלין'),
        ('Eastgate College Hall', 'אולם קולג\' איסטגייט', 'Manchester', 'מנצ\'סטר'),
    ],
    'Concert Hall': [
        ('The Copper Room', 'חדר הנחושת', 'Detroit', 'דטרויט'),
        ('Harborlight Hall', 'אולם הארבורלייט', 'Glasgow', 'גלזגו'),
        ('The Velvet Theater', 'תיאטרון הקטיפה', 'Paris', 'פריז'),
        ('Lantern Music Hall', 'אולם המוזיקה לנטרן', 'Osaka', 'אוסקה'),
    ],
    'Wrestling Center': [
        ('Ironworks Center', 'מרכז איירונוורקס', 'Philadelphia', 'פילדלפיה'),
        ('The Foundry Dome', 'כיפת היציקה', 'Berlin', 'ברלין'),
        ('Sunset Fight Center', 'מרכז הקרבות סאנסט', 'Las Vegas', 'לאס וגאס'),
        ('Southern Cross Center', 'מרכז סאות\'רן קרוס', 'Sydney', 'סידני'),
    ],
    'Arena': [
        ('Lakeshore Arena', 'ארנת לייקשור', 'Toronto', 'טורונטו'),
        ('Granite Bay Arena', 'ארנת גרניט ביי', 'Houston', 'יוסטון'),
        ('Royal Docks Arena', 'ארנת רויאל דוקס', 'London', 'לונדון'),
        ('Azteca Norte Arena', 'ארנת אסטקה נורטה', 'Mexico City', 'מקסיקו סיטי'),
    ],
    'Stadium': [
        ('Liberty Field', 'אצטדיון ליברטי', 'Atlanta', 'אטלנטה'),
        ('Rising Sun Stadium', 'אצטדיון השמש העולה', 'Tokyo', 'טוקיו'),
        ('Copacabana Stadium', 'אצטדיון קופקבנה', 'São Paulo', 'סאו פאולו'),
        ('Golden Bay Stadium', 'אצטדיון גולדן ביי', 'Auckland', 'אוקלנד'),
    ],
    'Colosseum': [
        ('The Grand Colosseum', 'הקולוסיאום הגדול', 'Rome', 'רומא'),
        ('Legends Dome', 'כיפת האגדות', 'Las Vegas', 'לאס וגאס'),
        ('Empire Field', 'שדה האימפריה', 'Madrid', 'מדריד'),
        ('Pacific Crown Stadium', 'אצטדיון כתר הפסיפיק', 'Honolulu', 'הונולולו'),
    ],
}

data = {
    'tiers': [{'tier': t[0], 'tierHe': t[1], 'cost': t[2], 'costVerified': t[3], 'capacity': t[4], 'ticket': t[5], 'quality': t[6],
               'venues': [{'name': v[0], 'nameHe': v[1], 'city': v[2], 'cityHe': v[3]} for v in VENUES[t[0]]]} for t in TIERS],
    'pleBonus': PLE_BONUS,
    'logistics': {k: {'nameHe': v[0], 'tiers': [{'tier': i + 1, 'name': t[0], 'nameHe': t[1], 'assets': t[2], 'cost': t[3], 'quality': t[4],
                                                  'costComp': t[5], 'fanBonus': t[6], 'verified': t[7]} for i, t in enumerate(v[1])]}
                  for k, v in LOGISTICS.items()},
}
for i, t in enumerate(data['tiers']):
    t['assets'] = ARENA_ASSETS[i]
json.dump(data, open(os.path.join(HERE, 'venues.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

rows = ['| שכבה | מחיר קנייה (פעם אחת) | נכסים | קיבולת | מחיר כרטיס | בונוס איכות | הכנסה מכרטיסים בשבוע |', '| --- | --- | --- | --- | --- | --- | --- |']
for i, t in enumerate(TIERS):
    cost = 'חינם' if t[2] == 0 else f"${t[2]:,}" + ('' if t[3] else ' [[לאמת]]')
    assets = ARENA_ASSETS[i] if i != 1 else '3'
    assets = f"{assets}" + ('' if i <= 1 else ' (מודל)')
    rows.append(f"| {i + 1}. {t[1]} ({t[0]}) | {cost} | {assets} | {t[4]:,} | ${t[5]:.2f} | +{t[6]}% | ${int(t[4] * t[5]):,} |")

log_rows = []
for k, v in LOGISTICS.items():
    log_rows += [f"### {v[0]} ({k.capitalize()})", '', '| שכבה | מחיר קנייה | נכסים | בונוס איכות | השפעה נוספת |', '| --- | --- | --- | --- | --- |']
    for i, t in enumerate(v[1]):
        extra = f"החזר {t[5]}% מעלות התוכנית" if t[5] else (f"+{t[6]:,} מעריצים בשבוע" if t[6] else '')
        mark = '' if t[7] else ' (בונוס ונכסים: מודל)'
        log_rows.append(f"| {i + 1}. {t[1]} ({t[0]}){mark} | {'חינם' if not t[3] else f'${t[3]:,}'} | {t[2]} | +{t[4]}% | {extra} |")
    log_rows.append('')

venue_rows = ['| שכבה | אולמות |', '| --- | --- |']
for t in TIERS:
    venue_rows.append(f"| {t[1]} | " + ' · '.join(f"{v[1]} ({v[0]}), {v[3]}" for v in VENUES[t[0]]) + ' |')

doc = f'''---
title: האולמות
kind: נתוני תוכן
version: 0.2
date: 2026-11-28
status: מחירי האולמות מאומתים. נכסים ושאר תחומי הלוגיסטיקה בחלקם מודל עבודה
lead: הלוגיסטיקה כמו במקור. 4 תחומים (אולם, צוות, אפקטים, פרסום), 6 שכבות בכל אחד. כל שכבה נקנית פעם אחת בכסף ובנכסים, ונשארת פעילה. באולמות 4 אולמות בדיוניים לכל שכבה, 24 בסך הכול.
---

## בקצרה

- **כמו במקור (החלטות 53, 78):** אותן 6 שכבות ואותם מספרים: קיבולת, מחיר כרטיס ובונוס איכות לתוכנית.
- **קנייה חד-פעמית:** שכבה נקנית פעם אחת, בכסף ובנכסים (Assets), ומאז היא פעילה בכל תוכנית בלי תשלום נוסף. כל מותג מקבל נכס אחד בכל שבוע, לא יותר ולא פחות. אי אפשר לדלג על שכבה.
- **איכות התוכנית:** הבונוסים של 4 התחומים מצטברים. נקודות איכות התוכנית בדוח השבועי = 30 × סכום האחוזים (4 שכבות ראשונות: 20% = ‏6/30, כמו במקור).
- **אולמות בדיוניים:** בכל שכבה 4 אולמות בערים שונות, כך שהתוכנית מסתובבת בעולם כמו סיבוב אמיתי. בתוך השכבה ההבדל רק בשם ובעיר, לא במספרים.
- **אירוע שיא:** באירוע שיא אפשר לקנות תוספת לאולם: נכס אחד ו-50 אלף דולר, ותמורתם 5,000 מקומות, 2 דולר לכרטיס ו-5% איכות לאותו אירוע, כמו במקור.
- **ההחלטה:** שדרוג עולה הרבה פעם אחת, ומחזיר את עצמו לאורך העונה בכרטיסים ובאיכות. השאלה היא מה לקנות קודם עם הנכסים המעטים.

## השכבות

{chr(10).join(rows)}

> [!הערה]
> המחירים של אולם הספורט (חינם) ושל אולם הקונצרטים (100 אלף דולר) מאומתים מהמדריכים ומהסרטונים. השכבות 3–6 (250, 350, 450 ו-500 אלף דולר) מהמשתמש, מהמשחק עצמו (החלטה 77). כל המחירים מאומתים. "הכנסה מלאה" היא קיבולת כפול מחיר כרטיס, כשהאולם מלא.

## שאר תחומי הלוגיסטיקה

{chr(10).join(log_rows)}
> [!לאמת]
> מאומת: שכבה 1 בכל תחום (חינם, +5%), צוות שכבה 2 (2 נכסים, +8%, +1% החזר עלות), והמחירים של כל השכבות בשלושת התחומים: 50, 100, 150, 200 ו-250 אלף דולר (מהמשתמש, החלטה 79). מודל עבודה עד שיימצאו: בונוס האיכות וההשפעות של שכבות 3–6, וכמות הנכסים לשכבות 3–6 בכל התחומים.

## האולמות

{chr(10).join(venue_rows)}

## מקורות

- [מדריך מצב המנהל ב-2K26 – The SmackDown Hotel](https://www.thesmackdownhotel.com/news/wwe2k26/wwe-2k26-mygm-mode-full-guide-all-features-tips-tricks)
- [מדריך מצב המנהל ב-2K26 – NoobFeed](https://www.noobfeed.com/articles/wwe-2k26-mygm-mode)
- [מדריך מצב המנהל ב-2K26 – games.gg](https://games.gg/wwe-2k26/guides/wwe-2-k26-my-gm-mode-guide/)
'''
open(os.path.join(ROOT, 'docs', 'venues.md'), 'w', encoding='utf-8').write(doc)
print(len(TIERS), 'שכבות,', sum(len(v) for v in VENUES.values()), 'אולמות')
