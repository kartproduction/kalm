// Kalm extras: history and streak, backup, saved mixes, keep-awake, reminder,
// background playback, voice guidance and the festival / Ekadashi list.
// Loaded after the main script in index.html and builds on its functions.
(() => {
  const $ = id => document.getElementById(id);
  const tr = (en, ne) => state.lang === 'en' ? en : ne;
  const isNative = !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform());
  const plugin = name => (isNative && Capacitor.Plugins && Capacitor.Plugins[name]) || null;
  const load = (key, fallback) => { try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch (e) { return fallback; } };
  const save = (key, v) => { try { localStorage.setItem(key, JSON.stringify(v)); } catch (e) {} };
  const npNum = v => String(v).replace(/\d/g, d => '०१२३४५६७८९'[d]);
  const num = v => state.lang === 'en' ? String(v) : npNum(v);
  const dayKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
  const CHIP = 'px-3 py-1.5 rounded-full bg-white/80 dark:bg-nightBg border border-sand dark:border-nightBorder text-[11.5px] font-medium hover:border-sage';
  // run our code after one of the app's own functions
  const after = (name, fn) => { const orig = window[name]; window[name] = function (...a) { const r = orig.apply(this, a); fn(...a); return r; }; };

  /* ---------- History, streak and mood over time ---------- */
  const HISTORY = 'kalm_history';
  const MOODS = { Calm: '🌿', Anxious: '🌊', Restless: '🍃', Tired: '🌙', Grounded: '⛰️' };
  let history = load(HISTORY, {});
  const today = () => (history[dayKey(new Date())] ||= { m: 0 });

  function streak() {
    let d = new Date(), n = 0;
    if (!(history[dayKey(d)]?.m > 0)) d = addDays(d, -1);   // today may still be ahead of you
    while (history[dayKey(d)]?.m > 0) { n++; d = addDays(d, -1); }
    return n;
  }

  function renderHistory() {
    if (!$('history-bars')) return;
    const days = [...Array(7)].map((_, i) => addDays(new Date(), i - 6));
    const mins = days.map(d => history[dayKey(d)]?.m || 0);
    const max = Math.max(1, ...mins);
    const name = d => state.lang === 'en' ? d.toLocaleDateString('en-US', { weekday: 'narrow' }) : ['आ', 'सो', 'मं', 'बु', 'बि', 'शु', 'श'][d.getDay()];
    $('stat-streak').textContent = num(streak());
    $('stat-week').textContent = num(mins.reduce((a, b) => a + b, 0));
    $('stat-total').textContent = num(state.mindfulMinutes);
    $('history-bars').innerHTML = days.map((d, i) => `
      <div class="flex flex-col items-center justify-end gap-1 h-24">
        <span class="text-[10px] text-muted">${mins[i] ? num(mins[i]) : ''}</span>
        <div class="w-full rounded-md bg-sage" style="height:${mins[i] ? Math.max(6, mins[i] / max * 60) : 2}px;opacity:${mins[i] ? 1 : .3}"></div>
        <span class="text-[10px] text-muted">${name(d)}</span>
      </div>`).join('');
    const two = [...Array(14)].map((_, i) => addDays(new Date(), i - 13));
    $('history-moods').innerHTML = two.map(d => {
      const list = history[dayKey(d)]?.moods || [];
      return `<span class="text-center text-[13px] py-1 rounded-md bg-white/60 dark:bg-nightBg/60" title="${dayKey(d)}: ${list.join(', ')}">${MOODS[list[list.length - 1]] || '·'}</span>`;
    }).join('');
  }

  after('addMindfulMinute', () => { today().m += 1; save(HISTORY, history); renderHistory(); });
  after('selectMood', mood => {
    const t = today(); t.moods = [...(t.moods || []), mood].slice(-10);
    save(HISTORY, history); renderHistory();
  });

  /* ---------- Saved sound mixes ---------- */
  const MIXES = 'kalm_mixes';
  let mixes = load(MIXES, []);

  function renderMixes() {
    const box = $('mix-list');
    if (!box) return;
    box.innerHTML = '';
    mixes.forEach((mix, i) => {
      const row = document.createElement('div');
      row.className = 'flex items-center gap-1';
      const play = document.createElement('button');
      play.className = CHIP;
      play.textContent = '▶ ' + mix.name;          // textContent: names are typed by the user
      play.onclick = () => {
        stopAllSounds();
        Object.entries(mix.channels).forEach(([k, v]) => {
          if (!state.channels[k]) return;
          state.channels[k].volume = Math.min(1, Math.max(0, Number(v) || 0));
          startSoundNode(k);
        });
        renderSoundChannels(); syncSoundUI();
      };
      const del = document.createElement('button');
      del.className = 'text-[11px] text-muted px-1';
      del.textContent = '✕';
      del.setAttribute('aria-label', tr('Delete mix', 'मिश्रण मेटाउने'));
      del.onclick = () => {
        if (!confirm(tr('Delete this mix?', 'यो मिश्रण मेटाउने?'))) return;
        mixes.splice(i, 1); save(MIXES, mixes); renderMixes();
      };
      row.append(play, del);
      box.append(row);
    });
    $('mix-name').placeholder = tr('Name this mix', 'मिश्रणको नाम');
  }

  window.saveMix = () => {
    const on = Object.entries(state.channels).filter(([, c]) => c.active);
    const name = $('mix-name').value.trim().slice(0, 40);
    if (!on.length || !name) {
      $('mix-status').textContent = !on.length ? tr('Turn on at least one sound first.', 'पहिले कम्तीमा एउटा ध्वनि चलाउनुहोस्।') : tr('Type a name first.', 'पहिले नाम लेख्नुहोस्।');
      return;
    }
    mixes = mixes.filter(m => m.name !== name);
    mixes.push({ name, channels: Object.fromEntries(on.map(([k, c]) => [k, c.volume])) });
    save(MIXES, mixes);
    $('mix-name').value = '';
    $('mix-status').textContent = tr('Saved ✓', 'सुरक्षित भयो ✓');
    renderMixes();
  };

  /* ---------- Journal backup: export and import ---------- */
  window.exportBackup = async () => {
    const data = JSON.stringify({
      app: 'kalm', version: 1, exported: new Date().toISOString(),
      journal: state.journalEntries, history, minutes: state.mindfulMinutes, mixes
    }, null, 2);
    const name = `kalm-backup-${dayKey(new Date())}.json`;
    try {
      const fs = plugin('Filesystem'), share = plugin('Share');
      if (fs && share) {
        const { uri } = await fs.writeFile({ path: name, data, directory: 'CACHE', encoding: 'utf8' });
        await share.share({ title: name, url: uri });
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
        a.download = name;
        document.body.append(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      }
    } catch (e) {
      if (!/cancel/i.test(e?.message || '')) $('backup-status').textContent = tr('Could not export.', 'निर्यात हुन सकेन।');
    }
  };

  window.importBackup = async input => {
    const file = input.files[0];
    input.value = '';
    if (!file) return;
    try {
      const b = JSON.parse(await file.text());
      if (b.app !== 'kalm' || !Array.isArray(b.journal)) throw new Error('not a Kalm backup');
      const ids = new Set(state.journalEntries.map(e => e.id));
      const notes = b.journal
        .filter(e => e && Number.isFinite(e.id) && typeof e.text === 'string' && !ids.has(e.id))
        .map(e => ({ id: e.id, text: e.text, tag: String(e.tag || ''), date: String(e.date || '') }));
      state.journalEntries = [...state.journalEntries, ...notes].sort((a, c) => c.id - a.id);
      save(STORAGE_KEY, state.journalEntries);
      Object.entries(b.history || {}).forEach(([k, v]) => {
        if (!/^\d{4}-\d\d-\d\d$/.test(k) || !v) return;
        const mine = history[k] || { m: 0 };
        const moods = [...new Set([...(mine.moods || []), ...(Array.isArray(v.moods) ? v.moods.filter(x => MOODS[x]) : [])])];
        history[k] = { m: Math.max(mine.m, Number(v.m) || 0), ...(moods.length && { moods }) };
      });
      save(HISTORY, history);
      state.mindfulMinutes = Math.max(state.mindfulMinutes, Number(b.minutes) || 0);
      save('kalm_mindful_minutes', state.mindfulMinutes);
      $('streak-counter').textContent = `${state.mindfulMinutes}m`;
      (Array.isArray(b.mixes) ? b.mixes : []).forEach(m => {
        if (m && typeof m.name === 'string' && m.channels && !mixes.some(x => x.name === m.name)) mixes.push({ name: m.name, channels: m.channels });
      });
      save(MIXES, mixes);
      renderJournalEntries(); renderHistory(); renderMixes();
      $('backup-status').textContent = tr(`Imported ${notes.length} new notes ✓`, `${npNum(notes.length)} नयाँ टिपोट आयात भयो ✓`);
    } catch (e) {
      $('backup-status').textContent = tr('That file is not a Kalm backup.', 'यो Kalm को ब्याकअप फाइल होइन।');
    }
  };

  /* ---------- Daily reminder ---------- */
  const REMINDER = 'kalm_reminder';
  const reminder = load(REMINDER, { time: '07:00', on: false });
  const reminderText = () => ({ title: 'Kalm', body: tr('Time for a quiet moment.', 'शान्तिको एक क्षण लिने बेला भयो।') });

  async function applyReminder() {
    const ln = plugin('LocalNotifications');
    if (!ln) return true;
    await ln.cancel({ notifications: [{ id: 1 }] });
    if (!reminder.on) return true;
    if ((await ln.requestPermissions()).display !== 'granted') return false;
    const [hour, minute] = reminder.time.split(':').map(Number);
    await ln.schedule({ notifications: [{ id: 1, ...reminderText(), smallIcon: 'ic_stat_kalm', schedule: { on: { hour, minute }, allowWhileIdle: true } }] });
    return true;
  }

  function renderReminder() {
    if (!$('reminder-time')) return;
    $('reminder-time').value = reminder.time;
    $('reminder-native').hidden = !isNative;
    $('reminder-web').hidden = isNative;
    $('reminder-toggle').textContent = reminder.on ? tr('On ✓ (tap to stop)', 'चालू ✓ (बन्द गर्न थिच्नुहोस्)') : tr('Turn on', 'चालू गर्नुहोस्');
  }

  window.setReminder = async (toggle) => {
    reminder.time = $('reminder-time').value || reminder.time;
    if (toggle) reminder.on = !reminder.on;
    let ok = false;
    try { ok = await applyReminder(); } catch (e) {}
    if (!ok) reminder.on = false;
    $('reminder-status').textContent = ok ? '' : tr('Allow notifications for Kalm in your phone settings.', 'फोनको सेटिङमा Kalm को सूचना अनुमति दिनुहोस्।');
    save(REMINDER, reminder); renderReminder();
  };

  // Browsers and Windows cannot wake a closed page, so hand the reminder to the calendar app.
  window.reminderToCalendar = () => {
    const [h, m] = ($('reminder-time').value || reminder.time).split(':');
    const start = dayKey(new Date()).replace(/-/g, '') + 'T' + h + m + '00';
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kart Production//Kalm//EN', 'BEGIN:VEVENT',
      'UID:kalm-daily-reminder@kartproduction', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]|\.\d+/g, ''),
      'DTSTART:' + start, 'DURATION:PT10M', 'RRULE:FREQ=DAILY', 'SUMMARY:Kalm: ' + reminderText().body,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Kalm', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = 'kalm-reminder.ics';
    document.body.append(a); a.click(); a.remove();
  };

  /* ---------- Keep the screen awake (breathing and mala) ---------- */
  let wakeWanted = false, wakeLock = null, malaUntil = 0, malaTimer = null;

  async function updateWake() {
    const want = state.breathRunning || Date.now() < malaUntil;
    if (want === wakeWanted) return;
    wakeWanted = want;
    try {
      const ka = plugin('KeepAwake');
      if (ka) await (want ? ka.keepAwake() : ka.allowSleep());
      else if (want && navigator.wakeLock) {
        const lock = await navigator.wakeLock.request('screen');
        if (wakeWanted) wakeLock = lock; else lock.release();
      } else if (wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch (e) {}
  }
  after('startBreathingLoop', updateWake);
  after('stopBreathingLoop', updateWake);
  after('incrementMalaBead', () => {
    malaUntil = Date.now() + 120000;            // 2 minutes after the last bead
    clearTimeout(malaTimer); malaTimer = setTimeout(updateWake, 120500);
    updateWake();
  });
  document.addEventListener('visibilitychange', () => {
    // browsers drop the lock when the page is hidden, so ask again on return
    if (document.visibilityState === 'visible' && wakeWanted && !plugin('KeepAwake')) { wakeWanted = false; updateWake(); }
  });

  /* ---------- Voice guidance (AI voices, see voice/CREDITS.txt) ---------- */
  let voiceOn = load('kalm_voice', true);
  const voice = new Audio(), cue = new Audio();
  let guide = null;            // { id, story, next, started }
  const src = clip => `voice/${state.lang === 'en' ? 'en' : 'ne'}/${clip}.mp3`;

  function duck(down) {
    if (!state.audioCtx) return;
    Object.values(state.channels).forEach(c => {
      if (!c.active || !c.gain) return;
      const g = c.gain.gain, t = state.audioCtx.currentTime, now = g.value;
      g.cancelScheduledValues(t);            // drop a fade-in that is still running
      g.setValueAtTime(Math.max(0.001, now), t);
      g.setTargetAtTime(Math.max(0.001, c.volume * (down ? 0.15 : 0.45)), t, 0.4);
    });
  }
  voice.onplaying = () => { duck(true); updateMedia(); };
  voice.onended = voice.onpause = () => { duck(false); updateMedia(); };

  function speak(clip) {
    if (!voiceOn) return;
    voice.src = src(clip);
    voice.play().catch(() => {});
  }
  function stopVoice() { voice.pause(); voice.removeAttribute('src'); }

  function guideTick() {
    if (!guide || !state.sessionPlaying) return;
    const done = (state.sessionTotalSec - state.sessionRemainingSec) / state.sessionTotalSec;
    const marks = [0.25, 0.5, 0.75];
    if (guide.next < marks.length && done >= marks[guide.next]) {
      if (!guide.story) speak('mid' + (guide.next + 1));   // sleep stories stay quiet after the story
      guide.next++;
    }
  }

  const startGuide = (id, story) => {
    stopVoice();
    guide = { id, story, next: 0 };
    speak(id);
  };
  after('launchMeditationById', id => startGuide(MEDITATIONS.find(m => m.id === id)?.id || MEDITATIONS[0].id, false));
  after('launchSleepStory', id => startGuide(SLEEP_STORIES.find(s => s.id === id)?.id || SLEEP_STORIES[0].id, true));
  after('updateSessionTimerUI', guideTick);
  after('pauseSessionCountdown', () => { voice.pause(); updateMedia(); });
  after('startSessionCountdown', () => { if (voiceOn && voice.paused && voice.getAttribute('src') && !voice.ended) voice.play().catch(() => {}); updateMedia(); });
  after('finishSession', () => { if (guide) speak(guide.story ? 'end_story' : 'end_med'); guide = null; });
  after('closeSessionPlayer', () => { guide = null; stopVoice(); updateMedia(); });

  // spoken breathing cues
  const CUES = { 'Inhale': 'in', 'Hold': 'hold', 'Retain': 'hold', 'Exhale': 'out', 'Inhale Left': 'in_left', 'Inhale Right': 'in_right', 'Exhale Left': 'out_left', 'Exhale Right': 'out_right' };
  after('playSoftBreathCue', () => {
    // the phase text on screen is already updated when the chime plays
    if (!voiceOn) return;
    const shown = $('breath-phase').textContent;
    const step = BREATH_PATTERNS[state.breathPattern].find(s => s.labelEn === shown || s.labelNe === shown);
    if (step) { cue.src = src(CUES[step.labelEn]); cue.play().catch(() => {}); }
  });

  function renderVoice() {
    document.querySelectorAll('.voice-toggle').forEach(b => {
      b.textContent = voiceOn ? tr('🗣️ Voice On', '🗣️ आवाज चालू') : tr('🔇 Voice Off', '🔇 आवाज बन्द');
    });
  }
  window.toggleVoice = () => {
    voiceOn = !voiceOn; save('kalm_voice', voiceOn);
    if (!voiceOn) { stopVoice(); cue.pause(); }
    renderVoice();
  };

  /* ---------- Background playback and lock-screen controls ---------- */
  let held = false;            // paused from the lock screen or headset
  let silent = null, mediaState = 'none', heldSession = false;

  // browsers only show media controls while an <audio> element plays, so loop 10 s of silence
  function silentAudio() {
    if (silent) return silent;
    const rate = 8000, n = rate * 10, b = new DataView(new ArrayBuffer(44 + n));
    const text = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0)));
    text(0, 'RIFF'); b.setUint32(4, 36 + n, true); text(8, 'WAVEfmt ');
    b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true);
    b.setUint32(24, rate, true); b.setUint32(28, rate, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true);
    text(36, 'data'); b.setUint32(40, n, true);
    for (let i = 0; i < n; i++) b.setUint8(44 + i, 128);
    silent = new Audio(URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' })));
    silent.loop = true;
    return silent;
  }

  function mediaTitle() {
    if (!$('session-modal').classList.contains('hidden')) return $('session-modal-title').textContent;
    return Object.keys(state.channels).filter(k => state.channels[k].active)
      .map(k => SOUND_DEFINITIONS.find(s => s.key === k)[state.lang].name).join(' + ') || 'Kalm';
  }

  function updateMedia() {
    const playing = Object.values(state.channels).some(c => c.active) || state.sessionPlaying || !voice.paused;
    if (!playing) held = false;
    const next = held ? 'paused' : playing ? 'playing' : 'none';
    const title = mediaTitle();
    const native = plugin('MediaSession');
    if (native) {
      native.setMetadata({ title, artist: 'Kalm', album: 'Kalm', artwork: [] }).catch(() => {});
      if (next !== mediaState) native.setPlaybackState({ playbackState: next }).catch(() => {});
    } else if ('mediaSession' in navigator && !isNative) {
      if (next !== 'none') {
        navigator.mediaSession.metadata = new MediaMetadata({ title, artist: 'Kalm' });
        if (next === 'playing') silentAudio().play().catch(() => {}); else silent?.pause();
      } else silent?.pause();
      navigator.mediaSession.playbackState = next;
    }
    mediaState = next;
  }

  function mediaPause() {
    held = true;
    heldSession = state.sessionPlaying;
    if (heldSession) pauseSessionCountdown();
    voice.pause();
    state.audioCtx?.suspend();
    updateMedia();
  }
  function mediaPlay() {
    held = false;
    state.audioCtx?.resume();
    if (heldSession && !state.sessionPlaying) toggleSessionPlayback();
    heldSession = false;
    updateMedia();
  }
  function mediaStop() {
    held = false; heldSession = false;
    if (state.sessionPlaying) pauseSessionCountdown();
    stopVoice();
    stopAllSounds();
    state.audioCtx?.resume();
    updateMedia();
  }
  const actions = { play: mediaPlay, pause: mediaPause, stop: mediaStop };
  Object.entries(actions).forEach(([action, fn]) => {
    const native = plugin('MediaSession');
    if (native) native.setActionHandler({ action }, fn);
    else if ('mediaSession' in navigator && !isNative) { try { navigator.mediaSession.setActionHandler(action, fn); } catch (e) {} }
  });
  after('syncSoundUI', updateMedia);
  // touching anything that makes sound ends a lock-screen pause
  after('ensureAudioContext', () => { if (held) { held = false; setTimeout(updateMedia); } });

  /* ---------- Festivals and Ekadashi in the calendar pop-up ---------- */
  // Dates to April 2027 follow the published holiday list for BS 2083.
  // Later dates are expected ones (marked ≈) until the official BS 2084 calendar is out.
  const FESTIVALS = [
    ['2026-12-24', 'Udhauli / Yomari Punhi', 'उधौली / योमरी पुन्हि'], ['2026-12-30', 'Tamu Lhosar', 'तमु ल्होसार'],
    ['2027-01-11', 'Prithvi Jayanti', 'पृथ्वी जयन्ती'], ['2027-01-15', 'Maghe Sankranti', 'माघे सङ्क्रान्ति'],
    ['2027-01-30', 'Martyrs’ Day', 'सहिद दिवस'], ['2027-02-07', 'Sonam Lhosar', 'सोनाम ल्होसार'],
    ['2027-02-11', 'Basanta Panchami', 'वसन्त पञ्चमी'], ['2027-02-19', 'Democracy Day', 'प्रजातन्त्र दिवस'],
    ['2027-03-06', 'Maha Shivaratri', 'महाशिवरात्रि'], ['2027-03-09', 'Gyalpo Lhosar', 'ग्याल्पो ल्होसार'],
    ['2027-03-21', 'Fagu Purnima (Holi), hills', 'फागु पूर्णिमा (पहाड)'], ['2027-03-22', 'Holi, Terai', 'होली (तराई)'],
    ['2027-04-06', 'Ghode Jatra', 'घोडे जात्रा'], ['2027-04-14', 'Nepali New Year 2084', 'नयाँ वर्ष २०८४'],
    ['2027-05-20', 'Buddha Jayanti', 'बुद्ध जयन्ती'], ['2027-08-17', 'Janai Purnima', 'जनै पूर्णिमा', true],
    ['2027-08-18', 'Gai Jatra', 'गाईजात्रा', true], ['2027-09-03', 'Haritalika Teej', 'हरितालिका तीज', true],
    ['2027-09-30', 'Ghatasthapana (Dashain begins)', 'घटस्थापना', true], ['2027-10-09', 'Vijaya Dashami', 'विजया दशमी', true],
    ['2027-10-29', 'Laxmi Puja (Tihar)', 'लक्ष्मी पूजा', true], ['2027-11-04', 'Chhath', 'छठ', true]
  ];

  function nextEkadashis(from, count) {
    const out = [];
    let prev = lunarInfo(addDays(from, -1));
    for (let i = 0; i < 200 && out.length < count; i++) {
      const d = addDays(from, i), l = lunarInfo(d);
      // the 11th day at sunrise; also catch a month where it starts and ends between two sunrises
      if ((l.t === 11 && prev.t !== 11) || (l.t === 12 && prev.t === 10)) out.push({ date: d, shukla: l.shukla });
      prev = l;
    }
    return out;
  }

  function renderCalendar() {
    if (!$('festival-list')) return;
    const now = new Date();
    const short = d => {
      const bs = state.lang === 'ne' && bsToday(d);
      return bs ? bs.short.split(' ').slice(1).join(' ') : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };
    const row = (name, when) => `<li class="flex justify-between gap-3"><span>${name}</span><span class="text-muted whitespace-nowrap">${when}</span></li>`;
    const coming = FESTIVALS.filter(f => f[0] >= dayKey(now)).slice(0, 8);
    $('festival-list').innerHTML = coming.map(f => row(tr(f[1], f[2]), (f[3] ? '≈ ' : '') + short(new Date(f[0] + 'T12:00')))).join('')
      || row(tr('No more dates in this version', 'थप मिति उपलब्ध छैन'), '');
    $('ekadashi-list').innerHTML = nextEkadashis(addDays(now, 0), 5)
      .map(e => row(e.shukla ? tr('Shukla Ekadashi', 'शुक्ल एकादशी') : tr('Krishna Ekadashi', 'कृष्ण एकादशी'), '≈ ' + short(e.date))).join('');
  }

  after('toggleNepaliCalendarModal', () => { if (!$('nepali-modal').classList.contains('hidden')) renderCalendar(); });

  // the lunar line in the pop-up, in Nepali too
  after('updateClockAndGreeting', () => {
    if (state.lang !== 'ne') return;
    const l = lunarInfo(new Date());
    $('lunar-title').textContent = `${l.shukla ? 'शुक्ल पक्ष' : 'कृष्ण पक्ष'} · ${l.name}`;
    $('lunar-note').textContent = l.n === 15 ? 'पूर्णिमा: कृतज्ञता र श्वास अभ्यासको उज्यालो रात।' : l.n === 30 ? 'औंसी: विश्राम र नयाँ सङ्कल्पको शान्त रात।'
      : l.t === 11 ? 'एकादशी: हल्का भोजन र थप स्थिरताको दिन।' : l.shukla ? 'बढ्दो चन्द्रमा: सङ्कल्प र कोमल अभ्यास थाल्ने राम्रो समय।' : 'घट्दो चन्द्रमा: छोड्ने, आराम गर्ने र चाँडै सुत्ने समय।';
  });

  /* ---------- Start and language changes ---------- */
  const renderAll = () => { renderHistory(); renderMixes(); renderReminder(); renderVoice(); renderCalendar(); };
  after('applyLanguageUI', () => { renderAll(); if (guide) { stopVoice(); } });
  window.addEventListener('DOMContentLoaded', () => {
    renderAll();
    if (reminder.on) applyReminder().catch(() => {});
  });
})();
