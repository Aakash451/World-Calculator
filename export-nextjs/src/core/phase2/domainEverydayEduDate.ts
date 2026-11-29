import { compileCompactDomain } from './domainConstructionEng';
import { fmtNum, fmtRaw } from './toolFactory';

export function buildEverydayEduDateTools() {
  return compileCompactDomain(
    [
      {
        id: 'unix-epoch-converter', name: 'Unix Epoch Timestamp ↔ UTC Date', hiName: 'यूनिक्स एपॉक टाइमस्टैम्प ↔ UTC तिथि कन्वर्टर', cat: 'date-time', layout: 'date-time', sub: 'Timestamps & Clocks',
        desc: 'Convert any Unix Epoch timestamp (seconds) into ISO-8601 UTC date, day of week, and millisecond timestamp.',
        hiDesc: 'यूनिक्स टाइमस्टैम्प (सेकंड) को सटीक UTC दिनांक, ISO-8601 और सप्ताह के दिन में बदलें।',
        formula: 'UTC Date = 1970-01-01T00:00:00Z + Timestamp × 1000 ms',
        inputs: [{ name: 'epoch', label: 'Unix Timestamp (seconds)', def: 1795600000, min: -8.6e12, max: 8.6e12, int: true }],
        run: (v) => {
          const d = new Date(v.epoch * 1000);
          const iso = Number.isNaN(d.getTime()) ? 'Invalid Date' : d.toISOString();
          const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
          return {
            label: 'UTC ISO-8601 Date', val: iso, sub: `Day of Week: ${days[d.getUTCDay()] ?? 'N/A'}`,
            metrics: [['Milliseconds', String(v.epoch * 1000)], ['UTC String', d.toUTCString()], ['Days Since 1970', (v.epoch / 86400).toFixed(2)]],
            steps: [['Multiply Seconds × 1000', `${v.epoch} × 1000 ms`, iso]],
            note: 'Unix epoch starts at 1970-01-01T00:00:00Z.',
          };
        },
        ex1: { epoch: 1795600000 }, ex2: { epoch: 1700000000 },
        related: ['date-difference-calculator', 'age-calculator'],
      },
      {
        id: 'time-duration-calculator', name: 'Hours, Minutes & Seconds Duration Adder', hiName: 'घंटे, मिनट और सेकंड समय अवधि कैलकुलेटर', cat: 'date-time', layout: 'date-time', sub: 'Time Arithmetic',
        desc: 'Add two durations (H:M:S + H:M:S) accurately with carry-over into total hours, minutes, seconds, and decimal hours.',
        hiDesc: 'दो समय अवधियों (घंटे, मिनट, सेकंड) को जोड़ें और कुल दशमलव घंटे व मिनट निकालें।',
        formula: 'TotalSeconds = (h₁+h₂)×3600 + (m₁+m₂)×60 + (s₁+s₂)',
        inputs: [{ name: 'h1', label: 'Hours 1', def: 2, min: 0, int: true }, { name: 'm1', label: 'Minutes 1', def: 45, min: 0, int: true }, { name: 's1', label: 'Seconds 1', def: 30, min: 0, int: true }, { name: 'h2', label: 'Hours 2', def: 1, min: 0, int: true }, { name: 'm2', label: 'Minutes 2', def: 35, min: 0, int: true }, { name: 's2', label: 'Seconds 2', def: 45, min: 0, int: true }],
        run: (v) => {
          const tot = v.h1 * 3600 + v.m1 * 60 + v.s1 + v.h2 * 3600 + v.m2 * 60 + v.s2;
          const h = Math.floor(tot / 3600); const m = Math.floor((tot % 3600) / 60); const s = tot % 60;
          return {
            label: 'Combined Duration', val: `${h}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s`, sub: `Decimal Hours: ${(tot / 3600).toFixed(4)} hrs`,
            metrics: [['Total Minutes', (tot / 60).toFixed(2)], ['Total Seconds', tot.toLocaleString('en-US')]],
            steps: [['Sum Total Seconds', `${v.h1}h${v.m1}m${v.s1}s + ${v.h2}h${v.m2}m${v.s2}s`, `${tot} s`], ['Normalize H:M:S', `${tot}s → H:M:S`, `${h}h ${m}m ${s}s`]],
            note: 'Handles arbitrary minute/second overflow cleanly.',
          };
        },
        ex1: { h1: 2, m1: 45, s1: 30, h2: 1, m2: 35, s2: 45 }, ex2: { h1: 4, m1: 20, s1: 0, h2: 3, m2: 50, s2: 15 },
      },
      {
        id: 'work-hours-timesheet-calculator', name: 'Work Hours & Timesheet Gross Pay', hiName: 'कार्य घंटे और टाइमशीट वेतन कैलकुलेटर', cat: 'date-time', layout: 'date-time', sub: 'Work & Payroll',
        desc: 'Calculate net daily/weekly billable hours after unpaid lunch breaks and compute total gross pay including overtime.',
        hiDesc: 'शिफ्ट समय, लंच ब्रेक और प्रति घंटा दर से शुद्ध कार्य घंटे और कुल वेतन निकालें।',
        formula: 'NetHours = ((End − Start) − Break/60) × Days',
        inputs: [{ name: 'startHr', label: 'Start Hour (0–23.5)', def: 9, min: 0, max: 23.9 }, { name: 'endHr', label: 'End Hour (0–24)', def: 17.5, min: 0, max: 24 }, { name: 'breakMin', label: 'Unpaid Break (min)', def: 30, min: 0, max: 240 }, { name: 'days', label: 'Work Days', def: 5, min: 1, max: 31, int: true }, { name: 'rate', label: 'Hourly Rate ($)', def: 30, min: 0 }],
        run: (v) => {
          const span = v.endHr >= v.startHr ? v.endHr - v.startHr : 24 - v.startHr + v.endHr;
          const netDay = Math.max(0, span - v.breakMin / 60);
          const totalHrs = netDay * v.days;
          return {
            label: 'Total Net Work Hours', val: `${totalHrs.toFixed(2)} hrs`, sub: `Est. Gross Pay: $${(totalHrs * v.rate).toFixed(2)} (${netDay.toFixed(2)} hrs/day)`,
            metrics: [['Net Hours / Day', `${netDay.toFixed(2)} hrs`], ['Gross Earnings', `$${(totalHrs * v.rate).toFixed(2)}`]],
            steps: [['Daily Shift Net', `${span.toFixed(2)} − ${(v.breakMin / 60).toFixed(2)}`, `${netDay.toFixed(2)} hrs`]],
            note: 'Supports overnight shifts when End Hour < Start Hour.',
          };
        },
        ex1: { startHr: 9, endHr: 17.5, breakMin: 30, days: 5, rate: 30 }, ex2: { startHr: 8.5, endHr: 17, breakMin: 45, days: 5, rate: 45 },
      },
      {
        id: 'timezone-offset-calculator', name: 'UTC Time Zone Clock Converter', hiName: 'टाइम ज़ोन (UTC ऑफ़सेट) समय कन्वर्टर', cat: 'date-time', layout: 'date-time', sub: 'Timestamps & Clocks',
        desc: 'Convert meeting times cleanly between any two UTC offsets (such as UTC−5 New York to UTC+5.5 India IST).',
        hiDesc: 'किसी समय को एक UTC टाइम ज़ोन (जैसे न्यूयॉर्क) से दूसरे UTC ज़ोन (जैसे भारत IST +5.5) में बदलें।',
        formula: 'TargetHour = SourceHour + (TargetUTC − SourceUTC)',
        inputs: [{ name: 'hour', label: 'Source Hour (0–23)', def: 9, min: 0, max: 23, int: true }, { name: 'minute', label: 'Source Minute (0–59)', def: 0, min: 0, max: 59, int: true }, { name: 'fromUtc', label: 'Source UTC Offset (hrs, e.g. -5)', def: -5, min: -12, max: 14 }, { name: 'toUtc', label: 'Target UTC Offset (hrs, e.g. 5.5)', def: 5.5, min: -12, max: 14 }],
        run: (v) => {
          const srcMin = v.hour * 60 + v.minute;
          const deltaMin = Math.round((v.toUtc - v.fromUtc) * 60);
          const raw = srcMin + deltaMin;
          const dayShift = raw >= 1440 ? '+1 day' : raw < 0 ? '−1 day' : 'Same day';
          const mod = ((raw % 1440) + 1440) % 1440;
          const targetStr = `${String(Math.floor(mod / 60)).padStart(2, '0')}:${String(mod % 60).padStart(2, '0')}`;
          return {
            label: 'Converted Target Time', val: `${targetStr} (${dayShift})`, sub: `Offset difference: ${(v.toUtc - v.fromUtc) >= 0 ? '+' : ''}${v.toUtc - v.fromUtc} hours`,
            metrics: [['Target 24h Clock', targetStr], ['Day Shift', dayShift]],
            steps: [['Add Offset Difference', `${v.hour}:${String(v.minute).padStart(2, '0')} + (${v.toUtc - v.fromUtc}h)`, targetStr]],
            note: 'IST = +5.5, EST = −5, PST = −8, CET = +1, JST = +9.',
          };
        },
        ex1: { hour: 9, minute: 0, fromUtc: -5, toUtc: 5.5 }, ex2: { hour: 18, minute: 30, fromUtc: 5.5, toUtc: 0 },
      },
      {
        id: 'days-until-target-date', name: 'Countdown Days to Target Date', hiName: 'लक्ष्य तिथि तक शेष दिनों की गिनती कैलकुलेटर', cat: 'date-time', layout: 'date-time', sub: 'Calendar Projections',
        desc: 'Calculate exact remaining calendar days, weeks, hours, and minutes between a start date and target milestone date.',
        hiDesc: 'प्रारंभ तिथि और लक्ष्य तिथि के बीच शेष दिन, सप्ताह और कुल घंटे निकालें।',
        formula: 'Days = (TargetUTC − StartUTC) ÷ 86,400,000 ms',
        inputs: [{ name: 'sY', label: 'Start Year', def: 2026, min: 1900, max: 2200, int: true }, { name: 'sM', label: 'Start Month', def: 11, min: 1, max: 12, int: true }, { name: 'sD', label: 'Start Day', def: 25, min: 1, max: 31, int: true }, { name: 'tY', label: 'Target Year', def: 2027, min: 1900, max: 2200, int: true }, { name: 'tM', label: 'Target Month', def: 1, min: 1, max: 12, int: true }, { name: 'tD', label: 'Target Day', def: 1, min: 1, max: 31, int: true }],
        run: (v) => {
          const d1 = Date.UTC(v.sY, v.sM - 1, v.sD);
          const d2 = Date.UTC(v.tY, v.tM - 1, v.tD);
          const days = Math.round((d2 - d1) / 86400000);
          return {
            label: 'Days Until Target', val: `${days} days`, sub: `${(days / 7).toFixed(1)} weeks · ${(days * 24).toLocaleString('en-US')} hours`,
            metrics: [['Weeks + Days', `${Math.trunc(days / 7)}w ${Math.abs(days % 7)}d`], ['Total Hours', (days * 24).toLocaleString('en-US')]],
            steps: [['Subtract UTC Days', `${v.tY}-${v.tM}-${v.tD} − ${v.sY}-${v.sM}-${v.sD}`, `${days} days`]],
            note: 'Negative values indicate the target date has passed.',
          };
        },
        ex1: { sY: 2026, sM: 11, sD: 25, tY: 2027, tM: 1, tD: 1 }, ex2: { sY: 2026, sM: 6, sD: 1, tY: 2026, tM: 12, tD: 25 },
      },
      {
        id: 'iso-week-quarter-calculator', name: 'ISO Week Number, Quarter & Day of Year', hiName: 'ISO सप्ताह संख्या, तिमाही और वर्ष का दिन कैलकुलेटर', cat: 'date-time', layout: 'date-time', sub: 'Calendar Projections',
        desc: 'Determine exact ISO-8601 week number (1–53), calendar quarter (Q1–Q4), day of year (1–366), and days remaining in year.',
        hiDesc: 'किसी भी तारीख का ISO सप्ताह नंबर, तिमाही (Q1–Q4) और वर्ष का कौन-सा दिन है, जानें।',
        formula: 'ISO Week 1 contains the first Thursday of the Gregorian year',
        inputs: [{ name: 'year', label: 'Year', def: 2026, min: 1900, max: 2200, int: true }, { name: 'month', label: 'Month (1–12)', def: 11, min: 1, max: 12, int: true }, { name: 'day', label: 'Day (1–31)', def: 25, min: 1, max: 31, int: true }],
        run: (v) => {
          const dt = new Date(Date.UTC(v.year, v.month - 1, v.day));
          const startYr = Date.UTC(v.year, 0, 1);
          const doy = Math.floor((dt.getTime() - startYr) / 86400000) + 1;
          const quarter = Math.ceil(v.month / 3);
          const tmp = new Date(dt.getTime());
          tmp.setUTCDate(tmp.getUTCDate() + 4 - (tmp.getUTCDay() || 7));
          const yrStart = new Date(Date.UTC(tmp.getUTCFullYear(), 0, 1));
          const isoWeek = Math.ceil(((tmp.getTime() - yrStart.getTime()) / 86400000 + 1) / 7);
          const isLeap = (v.year % 4 === 0 && v.year % 100 !== 0) || v.year % 400 === 0;
          return {
            label: `ISO Week ${isoWeek} · Q${quarter}`, val: `Day ${doy} of ${isLeap ? 366 : 365}`, sub: `Days remaining in ${v.year}: ${(isLeap ? 366 : 365) - doy}`,
            metrics: [['ISO-8601 Week', `W${String(isoWeek).padStart(2, '0')}`], ['Fiscal Quarter', `Q${quarter}`], ['Leap Year?', isLeap ? 'Yes (366d)' : 'No (365d)']],
            steps: [['Day of Year', `Date − Jan 1 + 1`, `Day ${doy}`]],
            note: 'Follows international ISO-8601 Monday-start week standard.',
          };
        },
        ex1: { year: 2026, month: 11, day: 25 }, ex2: { year: 2024, month: 2, day: 29 },
      },
      {
        id: 'business-days-calculator', name: 'Add Business Days (Weekday Only) Calculator', hiName: 'कार्यदिवस (Business Days) जोड़ कैलकुलेटर', cat: 'date-time', layout: 'date-time', sub: 'Calendar Projections',
        desc: 'Project a future deadline date by adding N business days (automatically skipping Saturdays and Sundays).',
        hiDesc: 'शनिवार और रविवार को छोड़कर किसी तिथि में N कार्यदिवस जोड़ने पर अंतिम तारीख जानें।',
        formula: 'Iterate Gregorian calendar skipping weekday 0 (Sun) and 6 (Sat)',
        inputs: [{ name: 'year', label: 'Start Year', def: 2026, min: 1900, max: 2200, int: true }, { name: 'month', label: 'Month', def: 11, min: 1, max: 12, int: true }, { name: 'day', label: 'Day', def: 25, min: 1, max: 31, int: true }, { name: 'bizDays', label: 'Business Days to Add', def: 15, min: 1, max: 2000, int: true }],
        run: (v) => {
          const cur = new Date(Date.UTC(v.year, v.month - 1, v.day));
          const startMs = cur.getTime();
          let rem = v.bizDays;
          while (rem > 0) {
            cur.setUTCDate(cur.getUTCDate() + 1);
            const dow = cur.getUTCDay();
            if (dow !== 0 && dow !== 6) rem--;
          }
          const calDays = Math.round((cur.getTime() - startMs) / 86400000);
          return {
            label: 'Projected Business Date', val: cur.toISOString().slice(0, 10), sub: `Spans ${calDays} total calendar days (${calDays - v.bizDays} weekend days skipped)`,
            metrics: [['Calendar Days Elapsed', String(calDays)], ['Weekend Days Skipped', String(calDays - v.bizDays)]],
            steps: [['Walk Forward Skipping Sat/Sun', `+${v.bizDays} business days`, cur.toISOString().slice(0, 10)]],
            note: 'Public/bank holidays vary by jurisdiction and are not excluded automatically.',
          };
        },
        ex1: { year: 2026, month: 11, day: 25, bizDays: 15 }, ex2: { year: 2026, month: 1, day: 5, bizDays: 30 },
      },
      {
        id: 'pomodoro-session-planner', name: 'Pomodoro Deep Work Session Planner', hiName: 'पोमोडोरो फोकस सत्र योजनाकार कैलकुलेटर', cat: 'everyday-lifestyle', layout: 'date-time', sub: 'Productivity',
        desc: 'Calculate total study/work elapsed time, break intervals, and completion clock for Pomodoro focus blocks.',
        hiDesc: 'कार्य समय और ब्रेक के अनुसार पोमोडोरो अध्ययन चक्र और कुल समय की योजना बनाएं।',
        formula: 'TotalMin = Cycles × FocusMin + Breaks',
        inputs: [{ name: 'cycles', label: 'Pomodoro Focus Cycles', def: 6, min: 1, max: 24, int: true }, { name: 'focusMin', label: 'Focus Length (min)', def: 25, min: 10, max: 90, int: true }, { name: 'shortBrk', label: 'Short Break (min)', def: 5, min: 1, max: 30, int: true }, { name: 'longBrk', label: 'Long Break every 4th (min)', def: 15, min: 5, max: 60, int: true }],
        run: (v) => {
          const focusTot = v.cycles * v.focusMin;
          let brkTot = 0;
          for (let i = 1; i < v.cycles; i++) brkTot += i % 4 === 0 ? v.longBrk : v.shortBrk;
          const total = focusTot + brkTot;
          return {
            label: 'Total Session Duration', val: `${Math.floor(total / 60)}h ${total % 60}m`, sub: `${focusTot}m pure deep work + ${brkTot}m recovery breaks`,
            metrics: [['Pure Focus Time', `${(focusTot / 60).toFixed(2)} hrs`], ['Total Break Time', `${brkTot} min`]],
            steps: [['Focus + Breaks', `${focusTot} + ${brkTot}`, `${total} min`]],
            note: 'Classic Pomodoro uses 25m focus / 5m short break / 15m long break after 4 sets.',
          };
        },
        ex1: { cycles: 6, focusMin: 25, shortBrk: 5, longBrk: 15 }, ex2: { cycles: 4, focusMin: 50, shortBrk: 10, longBrk: 20 },
      },
      {
        id: 'reading-time-book-planner', name: 'Book Reading Timeline & Daily Pages', hiName: 'पुस्तक पठन समय और दैनिक पृष्ठ कैलकुलेटर', cat: 'education', layout: 'date-time', sub: 'Study Planning',
        desc: 'Calculate days to finish a book and daily minutes required from total pages, reading speed, and daily page goal.',
        hiDesc: 'पुस्तक के कुल पृष्ठ, पढ़ने की गति और दैनिक लक्ष्य से किताब पूरी करने के दिन जानें।',
        formula: 'Days = Ceil(TotalPages ÷ PagesPerDay)',
        inputs: [{ name: 'pages', label: 'Total Book Pages', def: 320, gtZero: true, int: true }, { name: 'pagesDay', label: 'Pages per Day', def: 20, gtZero: true, int: true }, { name: 'minPerPage', label: 'Minutes per Page', def: 2, gtZero: true }],
        run: (v) => {
          const days = Math.ceil(v.pages / v.pagesDay);
          const totalHrs = (v.pages * v.minPerPage) / 60;
          return {
            label: 'Days to Finish Book', val: `${days} days`, sub: `${v.pagesDay * v.minPerPage} min/day · ${totalHrs.toFixed(1)} total reading hours`,
            metrics: [['Daily Reading Time', `${(v.pagesDay * v.minPerPage).toFixed(0)} min/day`], ['Total Book Hours', `${totalHrs.toFixed(1)} hrs`]],
            steps: [['Divide Pages', `ceil(${v.pages} ÷ ${v.pagesDay})`, `${days} days`]],
            note: 'Typical non-fiction reading speed is 1.5–2.5 minutes per page.',
          };
        },
        ex1: { pages: 320, pagesDay: 20, minPerPage: 2 }, ex2: { pages: 600, pagesDay: 30, minPerPage: 1.5 },
      },
      {
        id: 'typing-speed-wpm-calculator', name: 'Typing Speed (Gross WPM, Net WPM & Accuracy)', hiName: 'टाइपिंग स्पीड (WPM और सटीकता) कैलकुलेटर', cat: 'everyday-lifestyle', layout: 'statistics', sub: 'Productivity',
        desc: 'Compute Gross WPM, Net WPM (penalizing uncorrected errors), keystrokes/min (CPM), and typing accuracy %.',
        hiDesc: 'कुल टाइप किए गए अक्षर, त्रुटियों और समय से Gross WPM, Net WPM और सटीकता % निकालें।',
        formula: 'Gross WPM = (Chars / 5) ÷ Min; Net WPM = Gross − (Errors ÷ Min)',
        inputs: [{ name: 'chars', label: 'Total Characters Typed', def: 1500, gtZero: true, int: true }, { name: 'errors', label: 'Uncorrected Errors', def: 8, min: 0, int: true }, { name: 'mins', label: 'Test Duration (minutes)', def: 5, gtZero: true }],
        run: (v) => {
          const gross = (v.chars / 5) / v.mins;
          const net = Math.max(0, gross - v.errors / v.mins);
          const acc = Math.max(0, ((v.chars - v.errors * 5) / Math.max(1, v.chars)) * 100);
          return {
            label: 'Net Typing Speed', val: `${net.toFixed(1)} WPM`, sub: `Gross: ${gross.toFixed(1)} WPM · Accuracy: ${acc.toFixed(1)}%`,
            metrics: [['Gross WPM', gross.toFixed(1)], ['Characters/Min (CPM)', (v.chars / v.mins).toFixed(0)], ['Accuracy %', `${acc.toFixed(1)}%`]],
            steps: [['Standard 5-Char Words', `${v.chars} ÷ 5 = ${v.chars / 5}`, `${gross.toFixed(1)} Gross WPM`], ['Subtract Error Penalty', `${gross.toFixed(1)} − ${v.errors}/${v.mins}`, `${net.toFixed(1)} Net WPM`]],
            note: 'International typing standard treats 5 characters (including spaces) as 1 word.',
          };
        },
        ex1: { chars: 1500, errors: 8, mins: 5 }, ex2: { chars: 400, errors: 1, mins: 1 },
      },
      {
        id: 'meeting-cost-calculator', name: 'Team Meeting Salary Cost Calculator', hiName: 'टीम मीटिंग लागत कैलकुलेटर', cat: 'finance', layout: 'financial', sub: 'Productivity & Ops',
        desc: 'Calculate true payroll cost of any team meeting from attendee count, average hourly compensation, and duration.',
        hiDesc: 'प्रतिभागियों की संख्या, औसत प्रति घंटा वेतन और अवधि से किसी मीटिंग की कुल लागत निकालें।',
        formula: 'Cost = Attendees × HourlyRate × (Minutes ÷ 60)',
        inputs: [{ name: 'people', label: 'Attendees', def: 8, min: 1, int: true }, { name: 'hourly', label: 'Avg Hourly Cost ($)', def: 65, gtZero: true }, { name: 'mins', label: 'Meeting Duration (min)', def: 60, gtZero: true }],
        run: (v) => {
          const cost = v.people * v.hourly * (v.mins / 60);
          const personHrs = v.people * (v.mins / 60);
          return {
            label: 'Total Meeting Cost', val: `$${cost.toFixed(2)}`, sub: `${personHrs.toFixed(1)} collective person-hours consumed`,
            metrics: [['Cost per Minute', `$${(cost / v.mins).toFixed(2)}/min`], ['Weekly Cost (if recurring)', `$${(cost * 52).toLocaleString('en-US')}/yr`]],
            steps: [['Multiply People × Rate × Hrs', `${v.people} × $${v.hourly} × ${(v.mins / 60).toFixed(2)}`, `$${cost.toFixed(2)}`]],
            note: 'Consider async updates if recurring annual cost exceeds expected decision value.',
          };
        },
        ex1: { people: 8, hourly: 65, mins: 60 }, ex2: { people: 12, hourly: 80, mins: 90 },
      },
      {
        id: 'gpa-4-scale-calculator', name: 'College GPA Calculator (4.0 Weighted Scale)', hiName: 'कॉलेज GPA (4.0 स्केल) कैलकुलेटर', cat: 'education', layout: 'statistics', sub: 'Grades & Academic',
        desc: 'Compute semester weighted Grade Point Average (GPA) across up to 4 courses using course credits and grade points (0.0–4.0).',
        hiDesc: '4 विषयों के क्रेडिट और ग्रेड पॉइंट्स (0–4.0) से सेमेस्टर भारित GPA निकालें।',
        formula: 'GPA = Σ(Creditᵢ × GradePointᵢ) ÷ Σ(Creditᵢ)',
        inputs: [
          { name: 'c1', label: 'Course 1 Credits', def: 4, gtZero: true }, { name: 'g1', label: 'Course 1 Grade Pt (0–4.0)', def: 4.0, min: 0, max: 4.0 },
          { name: 'c2', label: 'Course 2 Credits', def: 3, gtZero: true }, { name: 'g2', label: 'Course 2 Grade Pt', def: 3.7, min: 0, max: 4.0 },
          { name: 'c3', label: 'Course 3 Credits', def: 3, min: 0 }, { name: 'g3', label: 'Course 3 Grade Pt', def: 3.3, min: 0, max: 4.0 },
          { name: 'c4', label: 'Course 4 Credits', def: 2, min: 0 }, { name: 'g4', label: 'Course 4 Grade Pt', def: 3.0, min: 0, max: 4.0 },
        ],
        run: (v) => {
          const pts = v.c1 * v.g1 + v.c2 * v.g2 + v.c3 * v.g3 + v.c4 * v.g4;
          const creds = v.c1 + v.c2 + v.c3 + v.c4;
          const gpa = pts / creds;
          return {
            label: 'Semester Weighted GPA', val: gpa.toFixed(3), sub: `Total Quality Points: ${pts.toFixed(2)} across ${creds} credits`,
            metrics: [['Total Credits', String(creds)], ['Quality Points', pts.toFixed(2)], ['Standing', gpa >= 3.5 ? 'Dean’s List / Honors' : gpa >= 2.0 ? 'Good Standing' : 'Academic Review']],
            steps: [['Weighted Sum ÷ Credits', `${pts.toFixed(2)} ÷ ${creds}`, gpa.toFixed(3)]],
            note: 'A=4.0, A−=3.7, B+=3.3, B=3.0, B−=2.7, C+=2.3, C=2.0.',
          };
        },
        ex1: { c1: 4, g1: 4.0, c2: 3, g2: 3.7, c3: 3, g3: 3.3, c4: 2, g4: 3.0 }, ex2: { c1: 4, g1: 3.5, c2: 4, g2: 3.0, c3: 3, g3: 4.0, c4: 0, g4: 0 },
      },
      {
        id: 'final-exam-grade-calculator', name: 'Final Exam Grade Needed Calculator', hiName: 'फाइनल परीक्षा आवश्यक अंक कैलकुलेटर', cat: 'education', layout: 'mathematics', sub: 'Grades & Academic',
        desc: 'Calculate exact score needed on your final exam to achieve your desired overall course grade.',
        hiDesc: 'कोर्स में लक्षित अंतिम ग्रेड पाने के लिए फाइनल परीक्षा में कितने प्रतिशत अंक चाहिए, जानें।',
        formula: 'Needed = (Target − Current × (1 − Weight)) ÷ Weight',
        inputs: [{ name: 'current', label: 'Current Course Grade (%)', def: 84, min: 0, max: 120 }, { name: 'target', label: 'Desired Final Grade (%)', def: 90, min: 0, max: 100 }, { name: 'weight', label: 'Final Exam Weight (%)', def: 30, min: 1, max: 99 }],
        run: (v) => {
          const w = v.weight / 100;
          const needed = (v.target - v.current * (1 - w)) / w;
          const maxPossible = v.current * (1 - w) + 100 * w;
          return {
            label: 'Final Exam Score Needed', val: `${needed.toFixed(2)}%`, sub: needed > 100 ? `Max achievable without extra credit is ${maxPossible.toFixed(1)}%` : 'Achievable within 0–100% range',
            metrics: [['Max Possible Course %', `${maxPossible.toFixed(2)}%`], ['Min Possible (if 0% on final)', `${(v.current * (1 - w)).toFixed(2)}%`]],
            steps: [['Weighted Target Solver', `(${v.target} − ${v.current}×${(1 - w).toFixed(2)}) ÷ ${w}`, `${needed.toFixed(2)}%`]],
            note: needed <= 0 ? 'You have already secured your target grade!' : 'Verify syllabus extra-credit rules if needed > 100%.',
          };
        },
        ex1: { current: 84, target: 90, weight: 30 }, ex2: { current: 78, target: 80, weight: 25 },
      },
      {
        id: 'percentage-to-cgpa-converter', name: 'CGPA (10-Point) ↔ Percentage Converter', hiName: 'CGPA और प्रतिशत (CBSE/कॉलेज) कन्वर्टर', cat: 'education', layout: 'unit-conversion', sub: 'Grades & Academic',
        desc: 'Convert 10-point CGPA (India CBSE/AICTE/University) to equivalent percentage using the standard 9.5× factor.',
        hiDesc: '10-पॉइंट स्केल CGPA को मानक 9.5 सूत्र से प्रतिशत (%) में बदलें।',
        formula: 'Percentage ≈ CGPA × 9.5 (CBSE Standard)',
        inputs: [{ name: 'cgpa', label: 'CGPA (0.0 – 10.0)', def: 8.6, min: 0, max: 10 }],
        run: (v) => {
          const cbse = v.cgpa * 9.5;
          const univ10 = (v.cgpa - 0.75) * 10;
          const gpa4 = (v.cgpa / 10) * 4;
          return {
            label: 'Equivalent Percentage (CBSE 9.5×)', val: `${cbse.toFixed(2)}%`, sub: `Approx 4.0 US GPA: ${gpa4.toFixed(2)}`,
            metrics: [['CBSE Formula (×9.5)', `${cbse.toFixed(2)}%`], ['AICTE / VTU ((CGPA−0.75)×10)', `${Math.max(0, univ10).toFixed(2)}%`], ['Linear (×10)', `${(v.cgpa * 10).toFixed(1)}%`], ['4.0 Scale Equivalent', gpa4.toFixed(2)]],
            steps: [['Multiply by 9.5', `${v.cgpa} × 9.5`, `${cbse.toFixed(2)}%`]],
            note: 'Individual universities publish official transcript conversion multipliers—verify yours for applications.',
          };
        },
        ex1: { cgpa: 8.6 }, ex2: { cgpa: 9.2 },
      },
      {
        id: 'attendance-percentage-calculator', name: 'Class Attendance & Safe Bunks Calculator', hiName: 'कक्षा उपस्थिति (%) और सेफ बंक कैलकुलेटर', cat: 'education', layout: 'mathematics', sub: 'Grades & Academic',
        desc: 'Check current class attendance %, how many classes you can safely skip, or consecutive classes needed to reach 75%.',
        hiDesc: 'वर्तमान उपस्थिति % जांचें और जानें कि 75% बनाए रखने के लिए कितनी कक्षाएँ छोड़नी या लेनी होंगी।',
        formula: 'Attendance% = (Attended ÷ Total) × 100',
        inputs: [{ name: 'attended', label: 'Classes Attended', def: 38, min: 0, int: true }, { name: 'total', label: 'Total Classes Held', def: 45, min: 1, int: true }, { name: 'targetPct', label: 'Required Threshold (%)', def: 75, min: 1, max: 99 }],
        run: (v) => {
          const att = Math.min(v.attended, v.total);
          const pct = (att / v.total) * 100;
          const t = v.targetPct / 100;
          const canSkip = pct >= v.targetPct ? Math.floor(att / t - v.total) : 0;
          const mustAttend = pct < v.targetPct ? Math.ceil((t * v.total - att) / (1 - t)) : 0;
          return {
            label: 'Current Attendance', val: `${pct.toFixed(2)}%`, sub: pct >= v.targetPct ? `Safe! You can miss up to ${canSkip} next class(es)` : `Attend ${mustAttend} consecutive class(es) to hit ${v.targetPct}%`,
            metrics: [['Can Safely Skip', String(canSkip)], ['Must Attend Next', String(mustAttend)]],
            steps: [['Current Percentage', `(${att} ÷ ${v.total}) × 100`, `${pct.toFixed(2)}%`]],
            note: `Evaluated against ${v.targetPct}% attendance policy.`,
          };
        },
        ex1: { attended: 38, total: 45, targetPct: 75 }, ex2: { attended: 20, total: 32, targetPct: 75 },
      },
      {
        id: 'fuel-trip-cost-calculator', name: 'Road Trip Fuel Usage & Cost Calculator', hiName: 'सड़क यात्रा ईंधन खपत और लागत कैलकुलेटर', cat: 'everyday-lifestyle', layout: 'financial', sub: 'Travel & Auto',
        desc: 'Calculate total fuel liters/gallons needed, fuel expense, and per-person split cost for any driving trip.',
        hiDesc: 'यात्रा दूरी, वाहन माइलेज और ईंधन कीमत से कुल ईंधन खपत और खर्च की गणना करें।',
        formula: 'Fuel = Distance ÷ Economy; Cost = Fuel × FuelPrice',
        inputs: [{ name: 'distKm', label: 'Trip Distance (km)', def: 450, gtZero: true }, { name: 'kmPerL', label: 'Vehicle Mileage (km/L)', def: 16, gtZero: true }, { name: 'priceL', label: 'Fuel Price per Liter', def: 100, min: 0 }, { name: 'riders', label: 'Passengers Splitting Cost', def: 3, min: 1, int: true }],
        run: (v) => {
          const liters = v.distKm / v.kmPerL;
          const cost = liters * v.priceL;
          return {
            label: 'Total Trip Fuel Cost', val: fmtNum(cost, 2), sub: `${liters.toFixed(2)} Liters needed · ${fmtNum(cost / v.riders, 2)} per person`,
            metrics: [['Fuel Required', `${liters.toFixed(2)} L`], ['Cost per Kilometer', (cost / v.distKm).toFixed(2)], ['Cost per Rider', fmtNum(cost / v.riders, 2)]],
            steps: [['Fuel Consumed', `${v.distKm} ÷ ${v.kmPerL}`, `${liters.toFixed(2)} L`], ['Total Cost', `${liters.toFixed(2)} × ${v.priceL}`, fmtNum(cost, 2)]],
            note: 'Highway speeds and AC usage affect real mileage.',
          };
        },
        ex1: { distKm: 450, kmPerL: 16, priceL: 100, riders: 3 }, ex2: { distKm: 600, kmPerL: 14, priceL: 1.8, riders: 2 },
      },
      {
        id: 'ev-charging-cost-time', name: 'EV Charging Time & Electricity Cost', hiName: 'इलेक्ट्रिक वाहन (EV) चार्जिंग समय और लागत कैलकुलेटर', cat: 'everyday-lifestyle', layout: 'financial', sub: 'Travel & Auto',
        desc: 'Estimate electric vehicle charging duration (hours) and total electricity cost from battery kWh, charge %, and charger kW.',
        hiDesc: 'बैटरी क्षमता (kWh), चार्जर पावर (kW) और बिजली दर से EV चार्जिंग समय व खर्च निकालें।',
        formula: 'Time_hr = ((Target% − Start%) × kWh) ÷ (Charger_kW × Efficiency)',
        inputs: [{ name: 'batKwh', label: 'Battery Capacity (kWh)', def: 60, gtZero: true }, { name: 'startPct', label: 'Start SoC (%)', def: 20, min: 0, max: 99 }, { name: 'endPct', label: 'Target SoC (%)', def: 80, min: 1, max: 100 }, { name: 'chargerKw', label: 'Charger Power (kW)', def: 7.4, gtZero: true }, { name: 'rate', label: 'Electricity Cost ($/kWh)', def: 0.15, min: 0 }],
        run: (v) => {
          const pctDelta = Math.max(1, v.endPct - v.startPct) / 100;
          const kwhAdded = v.batKwh * pctDelta;
          const gridKwh = kwhAdded / 0.9;
          const hrs = gridKwh / v.chargerKw;
          return {
            label: 'Estimated Charging Time', val: `${Math.floor(hrs)}h ${Math.round((hrs % 1) * 60)}m`, sub: `${kwhAdded.toFixed(1)} kWh added (${gridKwh.toFixed(1)} kWh drawn) · Cost: $${(gridKwh * v.rate).toFixed(2)}`,
            metrics: [['Energy to Battery', `${kwhAdded.toFixed(2)} kWh`], ['Grid Energy (90% eff)', `${gridKwh.toFixed(2)} kWh`], ['Charging Cost', `$${(gridKwh * v.rate).toFixed(2)}`]],
            steps: [['Energy Needed', `${v.batKwh} × ${pctDelta.toFixed(2)} ÷ 0.9`, `${gridKwh.toFixed(2)} kWh`], ['Divide Charger kW', `${gridKwh.toFixed(2)} ÷ ${v.chargerKw}`, `${hrs.toFixed(2)} hrs`]],
            note: 'DC fast chargers taper power above 80% State of Charge.',
          };
        },
        ex1: { batKwh: 60, startPct: 20, endPct: 80, chargerKw: 7.4, rate: 0.15 }, ex2: { batKwh: 75, startPct: 10, endPct: 80, chargerKw: 150, rate: 0.4 },
      },
      {
        id: 'travel-eta-speed-calculator', name: 'Travel Time, Speed & ETA Calculator', hiName: 'यात्रा समय और आगमन अनुमान (ETA) कैलकुलेटर', cat: 'date-time', layout: 'date-time', sub: 'Travel & Auto',
        desc: 'Calculate total driving/flight duration, break overhead, and speed required to meet a scheduled arrival.',
        hiDesc: 'दूरी, औसत गति और ब्रेक समय से कुल यात्रा अवधि और पहुँचने का समय निकालें।',
        formula: 'Time = (Distance ÷ Speed) + Breaks',
        inputs: [{ name: 'dist', label: 'Distance (km or miles)', def: 320, gtZero: true }, { name: 'speed', label: 'Average Speed (km/h or mph)', def: 80, gtZero: true }, { name: 'breaksMin', label: 'Planned Rest Stops (min)', def: 20, min: 0 }],
        run: (v) => {
          const driveHrs = v.dist / v.speed;
          const totMin = Math.round(driveHrs * 60 + v.breaksMin);
          return {
            label: 'Total Trip Duration', val: `${Math.floor(totMin / 60)}h ${totMin % 60}m`, sub: `Pure Moving Time: ${(driveHrs * 60).toFixed(0)} min + ${v.breaksMin}m stops`,
            metrics: [['Moving Time Only', `${driveHrs.toFixed(2)} hrs`], ['Effective Speed (w/ stops)', `${(v.dist / (totMin / 60)).toFixed(1)}`]],
            steps: [['Distance ÷ Speed', `${v.dist} ÷ ${v.speed}`, `${driveHrs.toFixed(2)} hrs`]],
            note: 'Traffic congestion and elevation gains reduce average speed.',
          };
        },
        ex1: { dist: 320, speed: 80, breaksMin: 20 }, ex2: { dist: 540, speed: 90, breaksMin: 45 },
      },
      {
        id: 'haversine-flight-distance', name: 'Great-Circle Earth Distance (Haversine)', hiName: 'पृथ्वी पर दो अक्षांश-देशांतर के बीच दूरी (Haversine)', cat: 'mathematics', layout: 'mathematics', sub: 'Geography & Navigation',
        desc: 'Compute shortest great-circle distance (km, miles, nautical miles) between two latitude/longitude GPS coordinates.',
        hiDesc: 'दो GPS अक्षांश और देशांतर बिंदुओं के बीच पृथ्वी की सतह पर सीधी हवाई दूरी निकालें।',
        formula: 'd = 2R × asin(√(sin²(Δφ/2) + cos φ₁ cos φ₂ sin²(Δλ/2)))',
        inputs: [{ name: 'lat1', label: 'Origin Lat (°)', def: 28.6139, min: -90, max: 90 }, { name: 'lon1', label: 'Origin Lon (°)', def: 77.2090, min: -180, max: 180 }, { name: 'lat2', label: 'Dest Lat (°)', def: 19.0760, min: -90, max: 90 }, { name: 'lon2', label: 'Dest Lon (°)', def: 72.8777, min: -180, max: 180 }],
        run: (v) => {
          const rad = (x: number) => (x * Math.PI) / 180;
          const R = 6371;
          const dLat = rad(v.lat2 - v.lat1); const dLon = rad(v.lon2 - v.lon1);
          const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(v.lat1)) * Math.cos(rad(v.lat2)) * Math.sin(dLon / 2) ** 2;
          const km = 2 * R * Math.asin(Math.sqrt(a));
          return {
            label: 'Great-Circle Distance', val: `${fmtNum(km, 2)} km`, sub: `${fmtNum(km * 0.621371, 2)} miles · ${fmtNum(km / 1.852, 1)} nmi`,
            metrics: [['Statute Miles', `${fmtNum(km * 0.621371, 2)} mi`], ['Nautical Miles', `${fmtNum(km / 1.852, 2)} nmi`], ['Est. Jet Flight (~850 km/h)', `${(km / 850).toFixed(2)} hrs`]],
            steps: [['Haversine Central Angle', `2 × asin(√${a.toFixed(6)})`, `${(km / R).toFixed(5)} rad`], ['Multiply Earth Radius 6371 km', `6371 × angle`, `${fmtNum(km, 2)} km`]],
            note: 'Default coordinates compute New Delhi to Mumbai great-circle distance (~1,148 km).',
          };
        },
        ex1: { lat1: 28.6139, lon1: 77.2090, lat2: 19.0760, lon2: 72.8777 }, ex2: { lat1: 40.7128, lon1: -74.0060, lat2: 51.5074, lon2: -0.1278 },
      },
      {
        id: 'recipe-serving-scaler', name: 'Cooking Recipe Serving Scaler', hiName: 'रेसिपी सर्विंग और सामग्री स्केलर कैलकुलेटर', cat: 'everyday-lifestyle', layout: 'unit-conversion', sub: 'Cooking & Kitchen',
        desc: 'Scale any ingredient quantity proportionally from original recipe servings to target party servings.',
        hiDesc: 'मूल सर्विंग और वांछित सर्विंग के अनुसार किसी भी व्यंजन की सामग्री की सटीक मात्रा बदलें।',
        formula: 'ScaledAmount = OriginalAmount × (TargetServings ÷ OriginalServings)',
        inputs: [{ name: 'origServ', label: 'Original Servings', def: 4, gtZero: true }, { name: 'targetServ', label: 'Target Servings', def: 10, gtZero: true }, { name: 'amount', label: 'Original Ingredient Amount (g/mL/cups)', def: 250, gtZero: true }],
        run: (v) => {
          const factor = v.targetServ / v.origServ;
          const res = v.amount * factor;
          return {
            label: 'Scaled Ingredient Amount', val: fmtRaw(res, 2), sub: `Recipe Scale Factor: ${factor.toFixed(3)}× (${v.origServ} → ${v.targetServ} servings)`,
            metrics: [['Scale Multiplier', `${factor.toFixed(3)}×`], ['Half-Batch (0.5×)', fmtRaw(v.amount * 0.5, 2)], ['Double-Batch (2×)', fmtRaw(v.amount * 2, 2)]],
            steps: [['Compute Ratio', `${v.targetServ} ÷ ${v.origServ}`, `${factor.toFixed(3)}×`], ['Scale Amount', `${v.amount} × ${factor.toFixed(3)}`, fmtRaw(res, 2)]],
            note: 'Seasonings and leaveners often scale slightly less than linearly above 3×.',
          };
        },
        ex1: { origServ: 4, targetServ: 10, amount: 250 }, ex2: { origServ: 6, targetServ: 2, amount: 300 },
      },
      {
        id: 'bakers-hydration-percentage', name: 'Baker’s Percentage & Dough Hydration', hiName: 'ब्रेड आटा हाइड्रेशन (Baker’s %) कैलकुलेटर', cat: 'everyday-lifestyle', layout: 'mathematics', sub: 'Cooking & Kitchen',
        desc: 'Compute artisan bread dough hydration %, salt %, yeast %, and total dough ball weight from flour and water grams.',
        hiDesc: 'आटे, पानी, नमक और यीस्ट के वजन से ब्रेड डो का हाइड्रेशन % और कुल वजन निकालें।',
        formula: 'Hydration% = (Water_g ÷ Flour_g) × 100',
        inputs: [{ name: 'flourG', label: 'Total Flour (g)', def: 500, gtZero: true }, { name: 'waterG', label: 'Water (g)', def: 350, min: 0 }, { name: 'saltG', label: 'Salt (g)', def: 10, min: 0 }, { name: 'yeastG', label: 'Yeast / Starter (g)', def: 5, min: 0 }],
        run: (v) => {
          const hyd = (v.waterG / v.flourG) * 100;
          const saltPct = (v.saltG / v.flourG) * 100;
          const tot = v.flourG + v.waterG + v.saltG + v.yeastG;
          return {
            label: 'Dough Hydration', val: `${hyd.toFixed(1)}%`, sub: `Total Dough Weight: ${tot} g · Salt: ${saltPct.toFixed(1)}%`,
            metrics: [['Total Dough Weight', `${tot} g`], ['Salt Baker’s %', `${saltPct.toFixed(2)}%`], ['Yeast/Starter %', `${((v.yeastG / v.flourG) * 100).toFixed(2)}%`]],
            steps: [['Water ÷ Flour × 100', `(${v.waterG} ÷ ${v.flourG}) × 100`, `${hyd.toFixed(1)}%`]],
            note: 'Bagels ≈ 55–60%, Sandwich loaves ≈ 65%, Sourdough/Ciabatta ≈ 72–82%.',
          };
        },
        ex1: { flourG: 500, waterG: 350, saltG: 10, yeastG: 5 }, ex2: { flourG: 1000, waterG: 780, saltG: 20, yeastG: 150 },
      },
      {
        id: 'baking-pan-volume-scaler', name: 'Baking Pan Area & Batter Multiplier', hiName: 'बेकिंग पैन आकार और बैटर गुणक कैलकुलेटर', cat: 'everyday-lifestyle', layout: 'mathematics', sub: 'Cooking & Kitchen',
        desc: 'Convert cake/brownie batter quantities cleanly between different round or square baking pan sizes.',
        hiDesc: 'एक बेकिंग पैन के आकार से दूसरे आकार के पैन के लिए बैटर और सामग्री का गुणक निकालें।',
        formula: 'Scale = Area_new ÷ Area_orig (Round: πr², Rect: L×W)',
        inputs: [{ name: 'origAreaIn2', label: 'Original Pan Area (in², 8×8=64, 9"rnd=63.6)', def: 64, gtZero: true }, { name: 'newAreaIn2', label: 'New Pan Area (in², 9×13=117)', def: 117, gtZero: true }],
        run: (v) => {
          const ratio = v.newAreaIn2 / v.origAreaIn2;
          return {
            label: 'Batter Scale Multiplier', val: `${ratio.toFixed(2)}×`, sub: `${ratio > 1 ? 'Increase' : 'Reduce'} recipe ingredients by ${((ratio - 1) * 100).toFixed(0)}%`,
            metrics: [['Area Change', `${ratio > 1 ? '+' : ''}${((ratio - 1) * 100).toFixed(1)}%`], ['Reverse Scale', `${(1 / ratio).toFixed(2)}×`]],
            steps: [['Divide Pan Areas', `${v.newAreaIn2} ÷ ${v.origAreaIn2}`, `${ratio.toFixed(3)}×`]],
            note: 'Common areas: 8" round = 50.3 in², 9" round = 63.6 in², 8×8 = 64 in², 9×13 = 117 in².',
          };
        },
        ex1: { origAreaIn2: 64, newAreaIn2: 117 }, ex2: { origAreaIn2: 50.3, newAreaIn2: 63.6 },
      },
      {
        id: 'household-carbon-footprint', name: 'Monthly Household CO₂ Emissions Calculator', hiName: 'घरेलू कार्बन फुटप्रिंट (CO₂) कैलकुलेटर', cat: 'everyday-lifestyle', layout: 'statistics', sub: 'Environment & Energy',
        desc: 'Estimate monthly and annual CO₂ emissions (kg CO₂e) from home electricity kWh, natural gas, and car mileage.',
        hiDesc: 'बिजली खपत (kWh), ईंधन और वाहन उपयोग से मासिक व वार्षिक CO₂ उत्सर्जन निकालें।',
        formula: 'CO₂ = (kWh × 0.42) + (LitersPetrol × 2.31) + (LPG_kg × 2.98)',
        inputs: [{ name: 'kwh', label: 'Monthly Electricity (kWh)', def: 350, min: 0 }, { name: 'petrolL', label: 'Monthly Petrol/Gasoline (L)', def: 80, min: 0 }, { name: 'lpgKg', label: 'Monthly Cooking Gas / LPG (kg)', def: 14.2, min: 0 }],
        run: (v) => {
          const elec = v.kwh * 0.42; const fuel = v.petrolL * 2.31; const gas = v.lpgKg * 2.98;
          const mo = elec + fuel + gas;
          return {
            label: 'Monthly Carbon Footprint', val: `${mo.toFixed(1)} kg CO₂e/mo`, sub: `Annualized: ${(mo * 12 / 1000).toFixed(2)} metric tonnes CO₂e/yr`,
            metrics: [['Electricity Share', `${elec.toFixed(1)} kg`], ['Transport Fuel Share', `${fuel.toFixed(1)} kg`], ['Cooking Gas Share', `${gas.toFixed(1)} kg`], ['Trees Needed (~21kg/yr)', String(Math.ceil((mo * 12) / 21))]],
            steps: [['Apply EPA/IPCC Factors', `${elec.toFixed(1)}+${fuel.toFixed(1)}+${gas.toFixed(1)}`, `${mo.toFixed(1)} kg CO₂e`]],
            note: 'Grid carbon intensity varies by region (~0.42 kg CO₂/kWh world avg).',
          };
        },
        ex1: { kwh: 350, petrolL: 80, lpgKg: 14.2 }, ex2: { kwh: 600, petrolL: 120, lpgKg: 20 },
      },
      {
        id: 'commute-co2-emissions', name: 'Daily Commute CO₂ Emissions Comparison', hiName: 'दैनिक यात्रा कार्बन उत्सर्जन तुलना कैलकुलेटर', cat: 'everyday-lifestyle', layout: 'statistics', sub: 'Environment & Energy',
        desc: 'Compare annual commuting carbon emissions for a solo gasoline car vs. public bus/metro transit.',
        hiDesc: 'प्रतिदिन कार बनाम सार्वजनिक बस/मेट्रो से यात्रा करने पर वार्षिक CO₂ उत्सर्जन की तुलना करें।',
        formula: 'Annual_CO₂ = RoundTrip_km × WorkDays × EmissionFactor_kg_km',
        inputs: [{ name: 'roundKm', label: 'Daily Round-Trip Distance (km)', def: 24, gtZero: true }, { name: 'daysYr', label: 'Commute Days / Year', def: 240, min: 1, max: 365, int: true }],
        run: (v) => {
          const totKm = v.roundKm * v.daysYr;
          const carKg = totKm * 0.171;
          const metroKg = totKm * 0.035;
          return {
            label: 'Annual Car Commute CO₂', val: `${Math.round(carKg).toLocaleString('en-US')} kg CO₂/yr`, sub: `Transit/Metro: ${Math.round(metroKg)} kg/yr (saves ${Math.round(carKg - metroKg)} kg/yr)`,
            metrics: [['Annual Distance', `${totKm.toLocaleString('en-US')} km`], ['Electric Vehicle (grid avg)', `${Math.round(totKm * 0.065)} kg`], ['Savings via Transit', `${Math.round(carKg - metroKg)} kg CO₂`]],
            steps: [['Multiply km × 0.171 kg/km', `${totKm} × 0.171`, `${Math.round(carKg)} kg`]],
            note: 'Average medium ICE car ≈ 171 g CO₂/km; electric metro ≈ 35 g CO₂/km.',
          };
        },
        ex1: { roundKm: 24, daysYr: 240 }, ex2: { roundKm: 40, daysYr: 250 },
      },
      {
        id: 'electricity-appliance-kwh', name: 'Appliance Electricity Usage & Bill Estimator', hiName: 'उपकरण बिजली खपत (kWh) और बिल कैलकुलेटर', cat: 'everyday-lifestyle', layout: 'financial', sub: 'Environment & Energy',
        desc: 'Calculate daily, monthly, and annual kilowatt-hours (kWh) and electricity cost for any home or office appliance.',
        hiDesc: 'किसी उपकरण के वाट (Watts) और दैनिक उपयोग के घंटों से मासिक यूनिट (kWh) और बिजली बिल निकालें।',
        formula: 'Monthly_kWh = (Watts × HoursPerDay × 30) ÷ 1000',
        inputs: [{ name: 'watts', label: 'Appliance Power (Watts)', def: 1500, gtZero: true }, { name: 'hrsDay', label: 'Daily Usage (hours)', def: 6, min: 0.1, max: 24 }, { name: 'rate', label: 'Unit Rate ($ or ₹ / kWh)', def: 8, min: 0 }],
        run: (v) => {
          const dayKwh = (v.watts * v.hrsDay) / 1000;
          const moKwh = dayKwh * 30;
          const moCost = moKwh * v.rate;
          return {
            label: 'Monthly Energy Consumed', val: `${moKwh.toFixed(1)} kWh/mo`, sub: `Est. Monthly Bill: ${fmtNum(moCost, 2)} (${dayKwh.toFixed(2)} kWh/day)`,
            metrics: [['Daily kWh', `${dayKwh.toFixed(2)} kWh`], ['Annual kWh', `${(dayKwh * 365).toFixed(0)} kWh`], ['Annual Cost', fmtNum(dayKwh * 365 * v.rate, 2)]],
            steps: [['Convert W·h to kWh', `(${v.watts}×${v.hrsDay}×30) ÷ 1000`, `${moKwh.toFixed(1)} kWh`]],
            note: '1 kWh = 1,000 Watt-hours = 1 standard residential electricity unit.',
          };
        },
        ex1: { watts: 1500, hrsDay: 6, rate: 8 }, ex2: { watts: 400, hrsDay: 24, rate: 0.15 },
      },
      {
        id: 'led-bulb-savings-calculator', name: 'LED vs Incandescent Bulb Cost Savings', hiName: 'LED बल्ब बिजली और पैसे की बचत कैलकुलेटर', cat: 'everyday-lifestyle', layout: 'financial', sub: 'Environment & Energy',
        desc: 'Calculate annual kWh saved and utility bill reduction when upgrading incandescent or halogen bulbs to LED.',
        hiDesc: 'साधारण बल्ब को LED से बदलने पर प्रति वर्ष बचने वाली बिजली (kWh) और राशि निकालें।',
        formula: 'Saved_kWh = Bulbs × ((OldW − LedW) × Hrs × 365) ÷ 1000',
        inputs: [{ name: 'bulbs', label: 'Number of Bulbs', def: 10, min: 1, int: true }, { name: 'oldW', label: 'Old Bulb Wattage (W)', def: 60, gtZero: true }, { name: 'ledW', label: 'LED Wattage (W)', def: 9, gtZero: true }, { name: 'hrs', label: 'Hours On / Day', def: 5, min: 0.5, max: 24 }, { name: 'rate', label: 'Rate per kWh', def: 0.16, min: 0 }],
        run: (v) => {
          const savedKwh = (v.bulbs * (v.oldW - v.ledW) * v.hrs * 365) / 1000;
          const savedMoney = savedKwh * v.rate;
          return {
            label: 'Annual Electricity Savings', val: `${savedKwh.toFixed(1)} kWh/yr`, sub: `Annual Cost Saved: ${fmtNum(savedMoney, 2)} · CO₂ Avoided: ${(savedKwh * 0.42).toFixed(1)} kg/yr`,
            metrics: [['Power Reduction', `${(((v.oldW - v.ledW) / v.oldW) * 100).toFixed(1)}%`], ['5-Year Total Savings', fmtNum(savedMoney * 5, 2)]],
            steps: [['Compute Saved Watt-Hours', `${v.bulbs}×(${v.oldW}−${v.ledW})×${v.hrs}×365 ÷ 1000`, `${savedKwh.toFixed(1)} kWh`]],
            note: '9W LED delivers comparable ~800 lumens to a 60W incandescent bulb.',
          };
        },
        ex1: { bulbs: 10, oldW: 60, ledW: 9, hrs: 5, rate: 0.16 }, ex2: { bulbs: 20, oldW: 100, ledW: 14, hrs: 6, rate: 7 },
      },
      {
        id: 'rainwater-harvesting-calculator', name: 'Roof Rainwater Harvesting Volume Calculator', hiName: 'छत वर्षा जल संचयन (Rainwater Harvesting) कैलकुलेटर', cat: 'construction', layout: 'mathematics', sub: 'Environment & Energy',
        desc: 'Calculate annual harvestable rainwater in liters and gallons from roof area, annual rainfall (mm), and runoff coefficient.',
        hiDesc: 'छत के क्षेत्रफल और वार्षिक वर्षा (mm) से संचित होने वाले वर्षा जल (लीटर) की गणना करें।',
        formula: 'Liters = RoofArea(m²) × Rainfall(mm) × RunoffCoeff',
        inputs: [{ name: 'areaM2', label: 'Roof Catchment Area (m²)', def: 120, gtZero: true }, { name: 'rainMm', label: 'Annual Rainfall (mm)', def: 900, gtZero: true }, { name: 'coeff', label: 'Runoff Coefficient (0.7–0.9)', def: 0.85, min: 0.3, max: 0.98 }],
        run: (v) => {
          const liters = v.areaM2 * v.rainMm * v.coeff;
          const gal = liters * 0.264172;
          return {
            label: 'Annual Harvestable Rainwater', val: `${fmtNum(liters, 0)} Liters/yr`, sub: `${fmtNum(gal, 0)} US Gallons · ${(liters / 365).toFixed(0)} L/day average`,
            metrics: [['Cubic Meters', `${(liters / 1000).toFixed(1)} m³`], ['Avg Daily Supply', `${(liters / 365).toFixed(1)} L/day`]],
            steps: [['1 mm Rain on 1 m² = 1 Liter', `${v.areaM2} × ${v.rainMm} × ${v.coeff}`, `${fmtNum(liters, 0)} L`]],
            note: 'Concrete/metal roofs yield 0.80–0.90 runoff efficiency after first-flush diversion.',
          };
        },
        ex1: { areaM2: 120, rainMm: 900, coeff: 0.85 }, ex2: { areaM2: 200, rainMm: 1200, coeff: 0.8 },
      },
      {
        id: 'moon-phase-calculator', name: 'Lunar Moon Phase & Illumination Calculator', hiName: 'चंद्रमा कला (Moon Phase) और प्रकाश प्रतिशत कैलकुलेटर', cat: 'date-time', layout: 'date-time', sub: 'Astronomy & Calendar',
        desc: 'Calculate approximate lunar synodic age (0–29.53 days), moon phase name, and illuminated fraction % for any date.',
        hiDesc: 'किसी भी तारीख के लिए चंद्रमा की कला (अमावस्या/पूर्णिमा/शुक्ल-कृष्ण पक्ष) और प्रकाश % जानें।',
        formula: 'Synodic Period = 29.53058867 days since New Moon 2000-01-06',
        inputs: [{ name: 'year', label: 'Year', def: 2026, min: 1900, max: 2150, int: true }, { name: 'month', label: 'Month (1–12)', def: 11, min: 1, max: 12, int: true }, { name: 'day', label: 'Day (1–31)', def: 25, min: 1, max: 31, int: true }],
        run: (v) => {
          const synodic = 29.53058867;
          const ref = Date.UTC(2000, 0, 6, 18, 14);
          const target = Date.UTC(v.year, v.month - 1, v.day, 12, 0);
          const age = (((target - ref) / 86400000) % synodic + synodic) % synodic;
          const illum = ((1 - Math.cos((2 * Math.PI * age) / synodic)) / 2) * 100;
          const names = ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous', 'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent'];
          const idx = Math.floor((age / synodic) * 8 + 0.5) % 8;
          return {
            label: names[idx], val: `${illum.toFixed(1)}% Illuminated`, sub: `Lunar Age: ${age.toFixed(2)} / 29.53 days`,
            metrics: [['Phase Name', names[idx]], ['Days Since New Moon', `${age.toFixed(2)} days`], ['Days to Next New Moon', `${(synodic - age).toFixed(2)} days`]],
            steps: [['Synodic Modulo', `Elapsed days mod 29.5306`, `${age.toFixed(2)} d`], ['Cosine Illumination', `50% × (1 − cos θ)`, `${illum.toFixed(1)}%`]],
            note: 'Astronomical approximation accurate within a few hours.',
          };
        },
        ex1: { year: 2026, month: 11, day: 25 }, ex2: { year: 2026, month: 12, day: 25 },
      },
      {
        id: 'sunrise-solar-elevation', name: 'Solar Day Length & Declination by Latitude', hiName: 'अक्षांश के अनुसार दिन की लंबाई और सूर्य अवनति कैलकुलेटर', cat: 'engineering-physics', layout: 'mathematics', sub: 'Astronomy & Solar',
        desc: 'Estimate solar declination angle, theoretical daylight duration (hours), and solar noon elevation for any latitude and day of year.',
        hiDesc: 'अक्षांश (Latitude) और वर्ष के दिन से दिन की अवधि (घंटे) और सूर्य की ऊंचाई निकालें।',
        formula: 'δ = 23.44° × sin(360°×(284+N)/365); DayLen = (2/15) × acos(−tan φ tan δ)',
        inputs: [{ name: 'lat', label: 'Latitude (°N positive, °S negative)', def: 28.6, min: -66.5, max: 66.5 }, { name: 'doy', label: 'Day of Year (1–365)', def: 172, min: 1, max: 365, int: true }],
        run: (v) => {
          const declDeg = 23.44 * Math.sin(((2 * Math.PI) / 365) * (284 + v.doy));
          const phi = (v.lat * Math.PI) / 180; const delta = (declDeg * Math.PI) / 180;
          const cosH = Math.max(-1, Math.min(1, -Math.tan(phi) * Math.tan(delta)));
          const dayHrs = (2 / 15) * ((Math.acos(cosH) * 180) / Math.PI);
          const noonElev = 90 - Math.abs(v.lat - declDeg);
          return {
            label: 'Theoretical Daylight Length', val: `${Math.floor(dayHrs)}h ${Math.round((dayHrs % 1) * 60)}m`, sub: `Solar Declination: ${declDeg.toFixed(2)}° · Noon Altitude: ${noonElev.toFixed(1)}°`,
            metrics: [['Daylight Hours', `${dayHrs.toFixed(2)} hrs`], ['Solar Noon Altitude', `${noonElev.toFixed(2)}°`]],
            steps: [['Cooper Declination', `23.44° sin(...)`, `${declDeg.toFixed(2)}°`], ['Hour Angle Formula', `(2/15) acos(−tan φ tan δ)`, `${dayHrs.toFixed(2)} hrs`]],
            note: 'Day 172 (~June 21) is Summer Solstice in Northern Hemisphere.',
          };
        },
        ex1: { lat: 28.6, doy: 172 }, ex2: { lat: 51.5, doy: 355 },
      },
      {
        id: 'age-gap-calculator', name: 'Two-Person Age Gap Calculator', hiName: 'दो व्यक्तियों की आयु का अंतर कैलकुलेटर', cat: 'date-time', layout: 'date-time', sub: 'Calendar Projections',
        desc: 'Calculate exact years, months, and days separating two birthdays regardless of chronological order.',
        hiDesc: 'दो जन्मतिथियों के बीच वर्षों, महीनों और दिनों का सटीक अंतर निकालें।',
        formula: 'Exact Gregorian calendar difference between DOB₁ and DOB₂',
        inputs: [
          { name: 'y1', label: 'Person 1 Year', def: 1995, min: 1900, max: 2100, int: true }, { name: 'm1', label: 'Person 1 Month', def: 5, min: 1, max: 12, int: true }, { name: 'd1', label: 'Person 1 Day', def: 12, min: 1, max: 31, int: true },
          { name: 'y2', label: 'Person 2 Year', def: 2000, min: 1900, max: 2100, int: true }, { name: 'm2', label: 'Person 2 Month', def: 10, min: 1, max: 12, int: true }, { name: 'd2', label: 'Person 2 Day', def: 20, min: 1, max: 31, int: true },
        ],
        run: (v) => {
          const a = new Date(Date.UTC(v.y1, v.m1 - 1, v.d1));
          const b = new Date(Date.UTC(v.y2, v.m2 - 1, v.d2));
          const [s, e] = a <= b ? [a, b] : [b, a];
          let yrs = e.getUTCFullYear() - s.getUTCFullYear();
          let mos = e.getUTCMonth() - s.getUTCMonth();
          let dys = e.getUTCDate() - s.getUTCDate();
          if (dys < 0) { mos--; dys += new Date(Date.UTC(e.getUTCFullYear(), e.getUTCMonth(), 0)).getUTCDate(); }
          if (mos < 0) { yrs--; mos += 12; }
          const totDays = Math.round((e.getTime() - s.getTime()) / 86400000);
          return {
            label: 'Exact Age Gap', val: `${yrs} yrs, ${mos} mos, ${dys} days`, sub: `Total Difference: ${totDays.toLocaleString('en-US')} days (${(totDays / 7).toFixed(1)} weeks)`,
            metrics: [['Total Months', String(yrs * 12 + mos)], ['Total Days', totDays.toLocaleString('en-US')]],
            steps: [['Order Chronologically & Borrow Months', `${s.toISOString().slice(0, 10)} → ${e.toISOString().slice(0, 10)}`, `${yrs}y ${mos}m ${dys}d`]],
            note: 'Uses exact Gregorian month lengths including leap years.',
          };
        },
        ex1: { y1: 1995, m1: 5, d1: 12, y2: 2000, m2: 10, d2: 20 }, ex2: { y1: 1988, m1: 1, d1: 1, y2: 1992, m2: 3, d2: 15 },
      },
      {
        id: 'leap-year-checker', name: 'Gregorian Leap Year Checker', hiName: 'लीप वर्ष (Leap Year) जांच कैलकुलेटर', cat: 'date-time', layout: 'date-time', sub: 'Calendar Projections',
        desc: 'Check whether any year is a Gregorian leap year (366 days) and find previous and next leap years.',
        hiDesc: 'जांचें कि कोई वर्ष लीप वर्ष (366 दिन) है या नहीं, और पिछला/अगला लीप वर्ष देखें।',
        formula: '(Year % 4 === 0 && Year % 100 !== 0) || (Year % 400 === 0)',
        inputs: [{ name: 'year', label: 'Year (1–9999)', def: 2028, min: 1, max: 9999, int: true }],
        run: (v) => {
          const isL = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
          const leap = isL(v.year);
          let next = v.year + 1; while (!isL(next)) next++;
          let prev = v.year - 1; while (prev > 0 && !isL(prev)) prev--;
          return {
            label: `${v.year} Status`, val: leap ? 'Leap Year (366 Days)' : 'Common Year (365 Days)', sub: `Previous Leap Year: ${prev} · Next Leap Year: ${next}`,
            metrics: [['February Days', leap ? '29' : '28'], ['Divisible by 4?', v.year % 4 === 0 ? 'Yes' : 'No'], ['Century Exception?', v.year % 100 === 0 && v.year % 400 !== 0 ? 'Yes (Skipped)' : 'No']],
            steps: [['Apply Gregorian Rules', `mod 4, mod 100, mod 400`, leap ? 'True' : 'False']],
            note: 'Century years like 1900 and 2100 are NOT leap years; 2000 and 2400 are.',
          };
        },
        ex1: { year: 2028 }, ex2: { year: 2100 },
      },
      {
        id: 'half-birthday-calculator', name: 'Half-Birthday & Quarter-Year Milestone', hiName: 'अर्ध-जन्मदिन (Half-Birthday) कैलकुलेटर', cat: 'date-time', layout: 'date-time', sub: 'Calendar Projections',
        desc: 'Find your exact 6-month Half-Birthday and 3-month / 9-month milestone dates.',
        hiDesc: 'अपनी जन्मतिथि से सटीक 6-महीने का अर्ध-जन्मदिन (Half-Birthday) जानें।',
        formula: 'Half-Birthday ≈ BirthDate + 6 calendar months',
        inputs: [{ name: 'month', label: 'Birth Month (1–12)', def: 4, min: 1, max: 12, int: true }, { name: 'day', label: 'Birth Day (1–31)', def: 15, min: 1, max: 31, int: true }],
        run: (v) => {
          const base = new Date(Date.UTC(2026, v.month - 1, v.day));
          const half = new Date(Date.UTC(2026, v.month - 1 + 6, v.day));
          const plus182 = new Date(base.getTime() + 182.5 * 86400000);
          return {
            label: 'Calendar Half-Birthday', val: half.toISOString().slice(5, 10), sub: `MM-DD format · 182.5-day midpoint: ${plus182.toISOString().slice(5, 10)}`,
            metrics: [['6-Month Date', half.toISOString().slice(5, 10)], ['Exact Day-Count Midpoint', plus182.toISOString().slice(5, 10)]],
            steps: [['Add 6 Months', `Month ${v.month} Day ${v.day} + 6 mos`, half.toISOString().slice(5, 10)]],
            note: 'Useful for school cutoff ages and retirement 59½ planning.',
          };
        },
        ex1: { month: 4, day: 15 }, ex2: { month: 11, day: 25 },
      },
      {
        id: 'semester-credit-load-planner', name: 'University Study Hours per Credit Load', hiName: 'कॉलेज क्रेडिट और साप्ताहिक अध्ययन घंटे कैलकुलेटर', cat: 'education', layout: 'date-time', sub: 'Study Planning',
        desc: 'Plan weekly lecture + independent study hours from university credit hours using the 2:1 Carnegie rule.',
        hiDesc: 'कुल क्रेडिट घंटों से साप्ताहिक कक्षा और स्व-अध्ययन (Self-Study) घंटों की योजना बनाएं।',
        formula: 'TotalWeeklyHours = Credits × (1 Lecture + StudyRatio)',
        inputs: [{ name: 'credits', label: 'Enrolled Credits', def: 15, min: 1, max: 30, int: true }, { name: 'ratio', label: 'Out-of-Class Hours / Credit (2 std, 3 STEM)', def: 2, min: 1, max: 4 }],
        run: (v) => {
          const lec = v.credits; const study = v.credits * v.ratio; const total = lec + study;
          return {
            label: 'Weekly Academic Workload', val: `${total} hrs/week`, sub: `${lec}h lectures + ${study}h self-study (${(total / 7).toFixed(1)} hrs/day)`,
            metrics: [['In-Class Lecture Hours', `${lec} hrs/wk`], ['Recommended Self-Study', `${study} hrs/wk`], ['Daily Study Pace (6d/wk)', `${(study / 6).toFixed(1)} hrs/day`]],
            steps: [['Apply Study Ratio', `${v.credits} + (${v.credits}×${v.ratio})`, `${total} hrs/wk`]],
            note: 'Standard Carnegie unit expects 2–3 hours outside prep per credit hour.',
          };
        },
        ex1: { credits: 15, ratio: 2 }, ex2: { credits: 18, ratio: 2.5 },
      },
      {
        id: 'shoe-size-converter', name: 'US, UK, EU & CM Shoe Size Converter', hiName: 'जूते का आकार (US, UK, EU, CM) कन्वर्टर', cat: 'unit-conversion', layout: 'unit-conversion', sub: 'Apparel & Sizing',
        desc: 'Convert adult foot length in centimeters (Mondopoint) to approximate US Men’s, US Women’s, UK, and EU shoe sizes.',
        hiDesc: 'पैर की लंबाई (cm) से US, UK और EU मानक जूते का आकार जानें।',
        formula: 'EU ≈ (cm + 1.5) × 1.5; UK ≈ EU − 33',
        inputs: [{ name: 'cm', label: 'Foot Length (cm)', def: 26.5, min: 18, max: 34 }],
        run: (v) => {
          const eu = Math.round((v.cm + 1.5) * 1.5);
          const usM = (v.cm / 2.54) * 3 - 22;
          const usW = usM + 1.5;
          const uk = usM - 1;
          return {
            label: 'EU / UK / US Equivalent', val: `EU ${eu} · UK ${uk.toFixed(1)} · US(M) ${usM.toFixed(1)}`, sub: `US Women’s: ~${usW.toFixed(1)} · Foot Length: ${v.cm} cm`,
            metrics: [['EU Size', String(eu)], ['UK Size', uk.toFixed(1)], ['US Men’s', usM.toFixed(1)], ['US Women’s', usW.toFixed(1)]],
            steps: [['Mondopoint Last Allowance', `(${v.cm} + 1.5) × 1.5`, `EU ${eu}`]],
            note: 'Brand lasts vary ±0.5 sizes; measure longest foot standing up.',
          };
        },
        ex1: { cm: 26.5 }, ex2: { cm: 24.0 },
      },
      {
        id: 'ring-size-converter', name: 'Ring Diameter to US, UK & India Ring Size', hiName: 'अंगूठी का आकार (US, UK, भारत) कैलकुलेटर', cat: 'unit-conversion', layout: 'unit-conversion', sub: 'Apparel & Sizing',
        desc: 'Convert inner ring diameter (mm) or finger circumference to US, India/ISO millimeter circumference, and UK letter sizes.',
        hiDesc: 'अंगुली के व्यास (mm) से US, भारतीय/ISO और UK अंगूठी का आकार निकालें।',
        formula: 'Circumference = π × Diameter; US Size ≈ (Diam_mm − 11.63) / 0.8128',
        inputs: [{ name: 'diamMm', label: 'Inner Ring Diameter (mm)', def: 18.1, min: 13, max: 24 }],
        run: (v) => {
          const circ = Math.PI * v.diamMm;
          const us = (v.diamMm - 11.63) / 0.8128;
          const india = Math.round(circ - 40);
          return {
            label: 'US & India Ring Size', val: `US ${us.toFixed(1)} · India ${india}`, sub: `Inner Circumference (ISO 8653): ${circ.toFixed(1)} mm`,
            metrics: [['Inner Circumference', `${circ.toFixed(1)} mm`], ['US Ring Size', us.toFixed(1)], ['India Ring Size', String(india)]],
            steps: [['Circumference', `π × ${v.diamMm}`, `${circ.toFixed(1)} mm`], ['US Scale Linear Fit', `(${v.diamMm}−11.63)/0.8128`, us.toFixed(1)]],
            note: 'Measure finger at room temperature in the evening for best fit.',
          };
        },
        ex1: { diamMm: 18.1 }, ex2: { diamMm: 16.5 },
      },
    ],
    ['age-calculator', 'date-difference-calculator']
  );
}
