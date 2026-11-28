(function() {
  const monitoredTargets = window.__livestreamObserverEngine?.getActiveMonitorsMap ? 
    window.__livestreamObserverEngine.getActiveMonitorsMap() : new Map();

  function isSensitiveElement(el) {
    if (!el) return false;
    const tag = el.tagName ? el.tagName.toLowerCase() : '';
    const type = el.getAttribute ? (el.getAttribute('type') || '').toLowerCase() : '';
    if (tag === 'input' && (type === 'password' || type === 'hidden' || type === 'credit-card')) return true;
    const name = el.getAttribute ? (el.getAttribute('name') || el.getAttribute('id') || '') : '';
    if (/password|token|secret|credit|cvv|auth_token/i.test(name)) return true;
    return false;
  }

  function normalizeText(text) {
    if (text === null || text === undefined) return null;
    return String(text)
      .replace(/[\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function extractText(el) {
    if (!el || isSensitiveElement(el)) return null;
    // Prefer innerText for rendered text; fallback to textContent or value for inputs
    let text = el.innerText;
    if (text === undefined || text === null || text === '') {
      text = el.value || el.textContent || '';
    }
    return normalizeText(text);
  }

  function parseFieldValue(fieldName, rawText) {
    if (rawText === null || rawText === undefined) return null;
    const clean = normalizeText(rawText);
    if (!clean) return null;

    if (fieldName === 'runs') {
      // Matches "154/3" -> 154, or "Score: 154" -> 154, or "154"
      const slash = clean.match(/(\d+)\s*\/\s*\d+/);
      if (slash) return parseInt(slash[1], 10);
      const digitMatch = clean.match(/\b\d+\b/);
      if (digitMatch) return parseInt(digitMatch[0], 10);
      const p = parseInt(clean, 10);
      return isNaN(p) ? null : p;
    }

    if (fieldName === 'wickets') {
      // Matches "154/3" -> 3, or "3 wkts" -> 3, or "3"
      const slash = clean.match(/\d+\s*\/\s*(\d+)/);
      if (slash) return parseInt(slash[1], 10);
      const digitMatch = clean.match(/\b\d+\b/);
      if (digitMatch) return parseInt(digitMatch[0], 10);
      const p = parseInt(clean, 10);
      return isNaN(p) ? null : p;
    }

    if (fieldName === 'overs') {
      // Matches "16.4 ov" or "16.4" or "(16.4)"
      const overMatch = clean.match(/\b\d+(\.\d+)?\b/);
      return overMatch ? overMatch[0] : clean;
    }

    if (fieldName === 'run_rate') {
      // Matches "9.24" or "RR: 9.24"
      const rrMatch = clean.match(/\b\d+(\.\d+)?\b/);
      if (rrMatch) return parseFloat(rrMatch[0]);
      const p = parseFloat(clean);
      return isNaN(p) ? null : p;
    }

    // Default string fields (match_name, batting_team, bowling_team, match_status)
    return clean;
  }

  function reportChange(selector, fieldName, newValue, changeType = 'characterData') {
    const payload = {
      selector,
      fieldName,
      newValue,
      changeType,
      timestamp: new Date().toISOString()
    };
    console.log('__LIVESTREAM_DOM_MUTATION__', JSON.stringify(payload));
  }

  function startObservingTarget(targetConfig) {
    const { selector, fieldName, detectionMode = 'characterData' } = targetConfig;
    if (!selector) return;

    if (monitoredTargets.has(selector)) {
      stopObservingTarget(selector);
    }

    let element = null;
    try {
      element = document.querySelector(selector);
    } catch (e) {
      console.warn(`[ObserverEngine] Invalid selector: ${selector}`, e.message);
      return;
    }

    const initialText = element ? extractText(element) : null;

    const observer = new MutationObserver(() => {
      const currentTarget = monitoredTargets.get(selector);
      if (!currentTarget || currentTarget.paused) return;

      let el = null;
      try {
        el = document.querySelector(selector);
      } catch {}

      if (!el) {
        if (currentTarget.lastValue !== null) {
          currentTarget.lastValue = null;
          reportChange(selector, fieldName, null, 'element_removed');
        }
        return;
      }

      const newText = extractText(el);
      if (newText !== currentTarget.lastValue) {
        currentTarget.lastValue = newText;
        reportChange(selector, fieldName, newText, 'text_changed');
      }
    });

    const observerOptions = {
      characterData: true,
      characterDataOldValue: true,
      childList: true,
      subtree: true
    };

    if (detectionMode === 'attributes') {
      observerOptions.attributes = true;
      observerOptions.attributeFilter = ['class', 'data-status', 'title'];
    }

    if (element) {
      observer.observe(element, observerOptions);
    } else {
      // If element not rendered yet, observe document body for insertion
      const bodyObserver = new MutationObserver(() => {
        let found = null;
        try {
          found = document.querySelector(selector);
        } catch {}

        if (found) {
          bodyObserver.disconnect();
          observer.observe(found, observerOptions);
          const val = extractText(found);
          const current = monitoredTargets.get(selector);
          if (current) current.lastValue = val;
          reportChange(selector, fieldName, val, 'element_inserted');
        }
      });
      if (document.body) {
        bodyObserver.observe(document.body, { childList: true, subtree: true });
      }
    }

    monitoredTargets.set(selector, {
      selector,
      fieldName,
      observer,
      lastValue: initialText,
      paused: false
    });

    reportChange(selector, fieldName, initialText, 'initial');
  }

  function stopObservingTarget(selector) {
    const target = monitoredTargets.get(selector);
    if (target) {
      if (target.observer) target.observer.disconnect();
      monitoredTargets.delete(selector);
    }
  }

  function pauseTarget(selector, paused = true) {
    const target = monitoredTargets.get(selector);
    if (target) {
      target.paused = paused;
    }
  }

  function testSelector(selector) {
    if (!selector || typeof selector !== 'string') {
      return { valid: false, matched: false, matchCount: 0, previewText: null, error: 'Empty selector' };
    }
    try {
      const nodes = document.querySelectorAll(selector);
      const matchCount = nodes.length;
      const matched = matchCount > 0;
      let previewText = null;
      if (matched) {
        previewText = extractText(nodes[0]);
      }
      return {
        valid: true,
        matched,
        matchCount,
        previewText,
        error: matched ? null : `Selector "${selector}" matched 0 elements in current DOM`
      };
    } catch (err) {
      return {
        valid: false,
        matched: false,
        matchCount: 0,
        previewText: null,
        error: `Invalid CSS selector syntax: ${err.message}`
      };
    }
  }

  function extractCrexLiveScoreData() {
    const title = document.title || '';
    const fallback = {};

    // Pattern 1: Title: "Rocks 69-3 (10.1) ... vs Warriors 64th-Match | CSA Pro T20 Cup 2026 - CREX"
    const titleRegex = /^([A-Za-z0-9\s&-]+?)\s+(\d+)[\/-](\d+)\s*\(([\d.]+)\).*?vs\s+([A-Za-z0-9\s&-]+?)(?:\s+\d+(?:st|nd|rd|th)?-|\s*\||\s*$)/i;
    const match = title.match(titleRegex);

    if (match) {
      fallback.batting_team = normalizeText(match[1]);
      fallback.runs = parseInt(match[2], 10);
      fallback.wickets = parseInt(match[3], 10);
      fallback.overs = normalizeText(match[4]);
      fallback.bowling_team = normalizeText(match[5]);
      fallback.match_status = 'LIVE';
    } else {
      const simpleScore = title.match(/(\d+)[\/-](\d+)\s*\(([\d.]+)\)/);
      if (simpleScore) {
        fallback.runs = parseInt(simpleScore[1], 10);
        fallback.wickets = parseInt(simpleScore[2], 10);
        fallback.overs = normalizeText(simpleScore[3]);
        fallback.match_status = 'LIVE';
      }
    }

    const bodyText = document.body ? document.body.innerText : '';

    // Direct DOM extraction from CREX live-score-card if available
    const scoreRunsEl = document.querySelector('.team-score .runs span:first-child, .score-text');
    if (scoreRunsEl) {
      const sMatch = scoreRunsEl.innerText.match(/(\d+)[\/-](\d+)/);
      if (sMatch) {
        fallback.runs = parseInt(sMatch[1], 10);
        fallback.wickets = parseInt(sMatch[2], 10);
        fallback.match_status = 'LIVE';
      }
    }

    const scoreOverEl = document.querySelector('.team-score .runs .over-text, .overs-text');
    if (scoreOverEl) {
      fallback.overs = normalizeText(scoreOverEl.innerText);
    }

    // Search body text for scoreboard pattern if still missing: e.g. "127-5 18.4" or "127-5\n18.4"
    if (fallback.runs === undefined || fallback.runs === null) {
      const scoreOversMatch = bodyText ? bodyText.match(/\b(\d{1,3})[\/-](\d{1,2})\s+([\d.]+)\b/) : null;
      if (scoreOversMatch) {
        fallback.runs = parseInt(scoreOversMatch[1], 10);
        fallback.wickets = parseInt(scoreOversMatch[2], 10);
        fallback.overs = normalizeText(scoreOversMatch[3]);
        fallback.match_status = 'LIVE';
      }
    }

    const h1 = document.querySelector('h1')?.innerText;
    if (h1) {
      fallback.match_name = normalizeText(h1);
    } else if (title) {
      fallback.match_name = normalizeText(title.split('|')[0] || title);
    }

    // Enhanced CRR extraction
    const crrSelectors = [
      '.team-run-rate .data',
      '.team-run-rate span:last-child',
      '.team-run-rate',
      '.run-rate .data',
      '.run-rate',
      '[class*="run-rate"] .data',
      '[class*="run-rate"]',
      '.crr-val',
      '.crr'
    ];
    let foundCrr = null;
    for (const sel of crrSelectors) {
      try {
        const el = document.querySelector(sel);
        if (el) {
          const txt = el.innerText || el.textContent || '';
          const m = txt.match(/\b\d+\.\d{1,2}\b/);
          if (m && !isNaN(parseFloat(m[0]))) {
            foundCrr = parseFloat(m[0]);
            break;
          }
        }
      } catch {}
    }

    if (foundCrr !== null && foundCrr > 0) {
      fallback.run_rate = foundCrr;
    } else {
      const crrMatch = bodyText ? bodyText.match(/CRR\s*[:\s]*([\d.]+)/i) : null;
      if (crrMatch && !isNaN(parseFloat(crrMatch[1]))) {
        fallback.run_rate = parseFloat(crrMatch[1]);
      } else if (fallback.runs && fallback.overs) {
        const parts = String(fallback.overs).split('.');
        const totalBalls = (parseInt(parts[0], 10) || 0) * 6 + (parseInt(parts[1], 10) || 0);
        if (totalBalls > 0) {
          fallback.run_rate = Math.round(((fallback.runs / totalBalls) * 6) * 100) / 100;
        }
      }
    }

    if (!fallback.batting_team) {
      const t1 = document.querySelector('.team-1, .team-name, .bat-team');
      if (t1) fallback.batting_team = normalizeText(t1.innerText);
    }
    if (!fallback.bowling_team) {
      const t2 = document.querySelector('.team-2, .bowl-team');
      if (t2) fallback.bowling_team = normalizeText(t2.innerText);
    }

    // Extract central prominent indicator / ball event / special text (e.g. "4", "1", "W", "0", "Ball", "Over", "Innings Break", "Third Umpire")
    const resBox = document.querySelector('.team-result .result-box, .result-box, [class*="result-box"], .ball-outcome');
    if (resBox) {
      const special = normalizeText(resBox.innerText || resBox.textContent);
      if (special) {
        fallback.special_text = special;
        fallback.ball_event = special;
      }
    }

    // Extract situation / toss / trail by / lead by information from CREX right side container
    const situationSelectors = [
      '.team-run-rate ~ div',
      '.team-run-rate + div',
      '.team-run-rate ~ span',
      '.live-score-card .final-result',
      '.live-score-card .status-note',
      '.live-score-card .status-text',
      '.live-score-card .comment',
      '.live-score-card .note',
      '.live-score-card [class*="status"]',
      '.final-result.comment',
      '.final-result:not(.blinking2)',
      '.final-result',
      '.match-status-note',
      '.commentary-status'
    ];

    let foundSituation = null;
    for (const sel of situationSelectors) {
      try {
        const el = document.querySelector(sel);
        if (el) {
          const txt = normalizeText(el.innerText || el.textContent);
          if (txt && txt.length > 3 && !txt.includes('CRR') && !txt.includes('Rate')) {
            foundSituation = txt;
            break;
          }
        }
      } catch {}
    }

    if (foundSituation) {
      fallback.toss = foundSituation;
    } else if (bodyText) {
      // 1. Test match trail or lead: e.g. "SL trail by 393 runs" or "PAK lead by 434 runs"
      const trailLeadMatch = bodyText.match(/([A-Za-z0-9\s&-]+(?:trail|lead)s?\s+by\s+\d+\s+runs?(?:\s*\([^)]*\))?)/i);
      if (trailLeadMatch) {
        fallback.toss = normalizeText(trailLeadMatch[1]);
      } else {
        // 2. Need match: e.g. "SL need 45 runs in 32 balls"
        const needMatch = bodyText.match(/([A-Za-z0-9\s&-]+need\s+\d+\s+runs?(?:\s+in\s+\d+\s+balls?)?)/i);
        if (needMatch) {
          fallback.toss = normalizeText(needMatch[1]);
        } else {
          // 3. Toss match: e.g. "SL opt to Bat" / "NEP U19 opt to Bowl"
          const tossMatch = bodyText.match(/([A-Za-z0-9\s&-]+opt to (?:Bat|Bowl))/i);
          if (tossMatch) {
            fallback.toss = normalizeText(tossMatch[1]);
          } else {
            // 4. Session or Stumps match: e.g. "Day 2 - Session 2: SL trail by 393 runs"
            const sessionMatch = bodyText.match(/(Day\s+\d+\s*[-:]\s*Session\s+\d+[^.\n<]*|Innings [Bb]reak|Lunch [Bb]reak|Tea [Bb]reak|Drinks [Bb]reak|Stumps)/i);
            if (sessionMatch) {
              fallback.toss = normalizeText(sessionMatch[1]);
            }
          }
        }
      }
    }

    // Extract team crest logo URL
    const logoImg = document.querySelector('.live-score-card .team-img img, .tc-flag-img');
    if (logoImg && logoImg.src && !logoImg.src.includes('Team_Flags.png')) {
      fallback.team_logo = logoImg.src;
    }

    return fallback;
  }

  function extractDetailedValues(selectorsList = []) {
    const standardizedFields = [
      'match_name',
      'batting_team',
      'bowling_team',
      'runs',
      'wickets',
      'overs',
      'run_rate',
      'match_status',
      'special_text'
    ];

    const payload = {};
    const debug = [];
    const mappingMap = new Map();

    for (const item of selectorsList) {
      if (item && item.fieldName) {
        mappingMap.set(item.fieldName, item.selector);
      }
    }

    for (const field of standardizedFields) {
      const selector = mappingMap.get(field);
      if (!selector) {
        payload[field] = null;
        debug.push({
          fieldName: field,
          selector: '',
          matched: false,
          matchCount: 0,
          rawValue: null,
          parsedValue: null,
          error: 'No CSS selector configured for this field'
        });
        continue;
      }

      try {
        const nodes = document.querySelectorAll(selector);
        const matchCount = nodes.length;

        if (matchCount === 0) {
          payload[field] = null;
          debug.push({
            fieldName: field,
            selector,
            matched: false,
            matchCount: 0,
            rawValue: null,
            parsedValue: null,
            error: `Element not found in DOM with selector: "${selector}"`
          });
        } else {
          const rawText = extractText(nodes[0]);
          const parsed = parseFieldValue(field, rawText);
          payload[field] = parsed;
          debug.push({
            fieldName: field,
            selector,
            matched: true,
            matchCount,
            rawValue: rawText,
            parsedValue: parsed,
            error: null
          });
        }
      } catch (err) {
        payload[field] = null;
        debug.push({
          fieldName: field,
          selector,
          matched: false,
          matchCount: 0,
          rawValue: null,
          parsedValue: null,
          error: `DOM Query Error: ${err.message}`
        });
      }
    }

    // Also include any custom non-standard fields configured by user
    for (const [field, sel] of mappingMap.entries()) {
      if (!standardizedFields.includes(field)) {
        try {
          const nodes = document.querySelectorAll(sel);
          const rawText = nodes.length > 0 ? extractText(nodes[0]) : null;
          payload[field] = rawText;
          debug.push({
            fieldName: field,
            selector: sel,
            matched: nodes.length > 0,
            matchCount: nodes.length,
            rawValue: rawText,
            parsedValue: rawText,
            error: nodes.length > 0 ? null : `Element not found: "${sel}"`
          });
        } catch (e) {
          payload[field] = null;
        }
      }
    }

    // Check if on live cricket site like CREX with scoreboard in DOM/Title
    const crexData = extractCrexLiveScoreData();
    if (crexData && crexData.runs !== undefined && crexData.runs !== null) {
      for (const field of standardizedFields) {
        if ((payload[field] === null || payload[field] === undefined) && crexData[field] !== undefined) {
          payload[field] = crexData[field];
          const dIdx = debug.findIndex(d => d.fieldName === field);
          if (dIdx >= 0) {
            debug[dIdx].matched = true;
            debug[dIdx].parsedValue = crexData[field];
            debug[dIdx].error = null;
          }
        }
      }
      if (crexData.special_text !== undefined && crexData.special_text !== null) {
        payload.special_text = crexData.special_text;
        payload.ball_event = crexData.special_text;
      }
      if (crexData.toss) payload.toss = crexData.toss;
      if (crexData.team_logo) payload.team_logo = crexData.team_logo;
    }

    return {
      payload,
      debug,
      url: window.location.href,
      pageTitle: document.title,
      timestamp: new Date().toISOString()
    };
  }

  function extractAllValues(selectorsList = []) {
    const detailed = extractDetailedValues(selectorsList);
    return detailed.payload;
  }

  window.__livestreamObserverEngine = {
    startObservingTarget,
    stopObservingTarget,
    pauseTarget,
    testSelector,
    extractDetailedValues,
    extractAllValues,
    getActiveMonitorsMap: () => monitoredTargets,
    getActiveMonitors: () => Array.from(monitoredTargets.values()).map(t => ({
      selector: t.selector,
      fieldName: t.fieldName,
      lastValue: t.lastValue,
      paused: t.paused
    }))
  };
})();
