'use strict';

const STORAGE_KEY = 'ru-trainer-v1';

const CASE_FORMS = {
  nom: 'Nominative · кто? что?',
  gen: 'Genitive · кого? чего?',
  dat: 'Dative · кому? чему?',
  acc: 'Accusative · кого? что?',
  ins: 'Instrumental · кем? чем?',
  prep: 'Prepositional · о ком? о чём?',
};

// Word types. To add adjectives later, add another entry here.
const TYPES = {
  verb: {
    label: 'Verb', plural: 'Verbs', jsonKey: 'verbs',
    lemmaKey: 'infinitive', metaKey: 'aspect',
    metaOptions: { impf: 'imperfective', pf: 'perfective' },
    groups: {
      present: {
        title: 'Present / Future (pf)',
        label: w => (w.meta === 'pf' ? 'Future' : 'Present'),
        forms: { ya: 'я', ty: 'ты', on: 'он / она', my: 'мы', vy: 'вы', oni: 'они' },
      },
      past: { title: 'Past', label: 'Past', forms: { m: 'он', f: 'она', n: 'оно', pl: 'они' } },
      imperative: { title: 'Imperative', label: 'Imperative', forms: { ty: 'ты', vy: 'вы' } },
    },
  },
  noun: {
    label: 'Noun', plural: 'Nouns', jsonKey: 'nouns',
    lemmaKey: 'word', metaKey: 'gender', metaQuiz: 'Gender',
    metaOptions: { m: 'masculine', f: 'feminine', n: 'neuter' },
    groups: {
      singular: { title: 'Singular cases', label: 'Singular', forms: CASE_FORMS },
      plural: { title: 'Plural cases', label: 'Plural', forms: CASE_FORMS },
    },
  },
};

// ---------- helpers ----------

function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k in el) el[k] = v;
    else el.setAttribute(k, v);
  }
  for (const c of kids.flat()) {
    if (c != null && c !== false) el.append(c instanceof Node ? c : String(c));
  }
  return el;
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const stripStress = s => String(s).normalize('NFC').toLowerCase().replace(/[\u0300\u0301'’]/g, '').replace(/\s+/g, ' ').trim();
// "чита'ть" -> "чита́ть": an apostrophe after a vowel marks stress, as U+0301 is hard to type.
const markStress = s => String(s).replace(/([аеёиоуыэюяАЕЁИОУЫЭЮЯ])['’]/g, '$1\u0301');
const normalize = s => stripStress(s).replace(/ё/g, 'е');
const byLemma = (a, b) => stripStress(a.lemma).localeCompare(stripStress(b.lemma), 'ru');

function setActive(words, on) {
  for (const w of words) {
    if (on) delete w.inactive;
    else w.inactive = true;
  }
  save();
}

// Answers may contain alternatives separated by "/", "," or ";".
function isCorrect(input, answer) {
  const given = normalize(input);
  return answer.split(/[\/,;]/).map(normalize).filter(Boolean).includes(given);
}

function groupLabel(w, g) {
  const l = TYPES[w.type].groups[g].label;
  return typeof l === 'function' ? l(w) : l;
}

function accuracy(w) {
  let r = 0, x = 0;
  for (const s of Object.values(w.stats || {})) { r += s.r; x += s.x; }
  return r + x ? Math.round((100 * r) / (r + x)) + '%' : '';
}

// ---------- storage ----------

function defaultSettings() {
  const groups = {};
  for (const [t, def] of Object.entries(TYPES)) {
    if (def.metaQuiz) groups[`${t}.meta`] = true;
    for (const g of Object.keys(def.groups)) groups[`${t}.${g}`] = true;
  }
  return { groups, mode: 'random' };
}

function load() {
  try {
    const d = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (d && Array.isArray(d.words)) {
      return {
        words: d.words,
        settings: {
          groups: { ...defaultSettings().groups, ...d.settings?.groups },
          mode: d.settings?.mode === 'seq' ? 'seq' : 'random',
        },
      };
    }
  } catch { /* fall through to empty db */ }
  return { words: [], settings: defaultSettings() };
}

const db = load();
const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(db));

// ---------- JSON import / export ----------

function fromJson(type, o) {
  const def = TYPES[type];
  if (!def || !o || typeof o !== 'object') return null;
  const lemma = markStress(String(o[def.lemmaKey] ?? o.lemma ?? '').trim());
  if (!lemma) return null;

  const forms = {};
  for (const [g, gd] of Object.entries(def.groups)) {
    const src = o[g];
    if (!src || typeof src !== 'object') continue;
    for (const f of Object.keys(gd.forms)) {
      const v = Array.isArray(src[f]) ? src[f].join(' / ') : src[f];
      if (v != null && String(v).trim()) (forms[g] ||= {})[f] = markStress(String(v).trim());
    }
  }

  const w = {
    type,
    lemma,
    translation: String(o.translation ?? '').trim(),
    meta: Object.hasOwn(def.metaOptions, o[def.metaKey]) ? o[def.metaKey] : '',
    forms,
  };
  if (o.stats && typeof o.stats === 'object') {
    w.stats = {};
    for (const [k, s] of Object.entries(o.stats)) {
      if (Number.isFinite(s?.r) && Number.isFinite(s?.x)) w.stats[k] = { r: s.r, x: s.x };
    }
  }
  return w;
}

function toJson(w) {
  const def = TYPES[w.type];
  const o = { [def.lemmaKey]: w.lemma, translation: w.translation };
  if (w.meta) o[def.metaKey] = w.meta;
  Object.assign(o, w.forms);
  if (Object.keys(w.stats || {}).length) o.stats = w.stats;
  return o;
}

function importJson(data) {
  const items = [];
  if (Array.isArray(data)) {
    items.push(...data.map(o => [o?.type, o]));
  } else if (data && typeof data === 'object') {
    for (const [t, def] of Object.entries(TYPES)) {
      if (Array.isArray(data[def.jsonKey])) items.push(...data[def.jsonKey].map(o => [t, o]));
    }
  }
  if (!items.length) throw new Error('No "verbs" or "nouns" arrays found.');

  let added = 0, updated = 0, skipped = 0;
  for (const [t, o] of items) {
    const w = fromJson(t, o);
    if (!w) { skipped++; continue; }
    const ex = db.words.find(x => x.type === w.type && stripStress(x.lemma) === stripStress(w.lemma));
    if (ex) {
      ex.lemma = w.lemma;
      ex.translation = w.translation || ex.translation;
      ex.meta = w.meta || ex.meta;
      ex.forms = w.forms;
      if (w.stats) ex.stats = w.stats;
      updated++;
    } else {
      db.words.push({ id: uid(), ...w, stats: w.stats || {} });
      added++;
    }
  }
  save();
  return { added, updated, skipped };
}

async function exportJson() {
  const data = {};
  for (const [t, def] of Object.entries(TYPES)) {
    data[def.jsonKey] = db.words.filter(w => w.type === t).map(toJson);
  }
  const name = `russian-words-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([JSON.stringify(data, null, 2)], name, { type: 'application/json' });

  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = h('a', { href: URL.createObjectURL(file), download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- navigation ----------

const $main = document.getElementById('main');
const setTitle = t => { document.getElementById('title').textContent = t; };

function show(view, arg) {
  const tab = view === 'edit' ? 'words' : view;
  document.querySelectorAll('.tabs button').forEach(b => b.classList.toggle('active', b.dataset.view === tab));
  $main.replaceChildren();
  window.scrollTo(0, 0);
  VIEWS[view](arg);
}

// ---------- practice ----------

// right/total: whole sitting, all modes. seq: the current in-order round.
const session = { right: 0, total: 0, seq: { keys: null, i: 0, right: 0, total: 0 } };

// Ordered by type, then alphabetically, then group/form order, so "in order" mode walks each word's forms.
function buildPool() {
  const pool = [];
  for (const [t, def] of Object.entries(TYPES)) {
    const words = db.words.filter(w => w.type === t && !w.inactive).sort(byLemma);
    for (const w of words) {
      if (def.metaQuiz && w.meta && db.settings.groups[`${t}.meta`]) pool.push({ w, g: 'meta', f: def.metaKey });
      for (const [g, gd] of Object.entries(def.groups)) {
        if (!db.settings.groups[`${t}.${g}`]) continue;
        for (const f of Object.keys(gd.forms)) {
          if (w.forms[g]?.[f]) pool.push({ w, g, f });
        }
      }
    }
  }
  return pool;
}

const itemKey = p => `${p.w.id}.${p.g}.${p.f}`;

function resetRound() {
  Object.assign(session.seq, { i: 0, right: 0, total: 0 });
}

// When the selection changes mid-round, continue from the next item that is still in the pool.
function syncRound(pool) {
  const seq = session.seq;
  const keys = pool.map(itemKey);
  if (seq.keys && keys.join('|') === seq.keys.join('|')) return;
  const k = (seq.keys || []).slice(seq.i).find(x => keys.includes(x));
  if (k) seq.i = keys.indexOf(k);
  else resetRound();
  seq.keys = keys;
}

// Weighted random pick: forms you get wrong come up more often.
function pick(pool, prev) {
  let cands = pool;
  if (prev) {
    const otherWords = pool.filter(p => p.w !== prev.w);
    cands = otherWords.length ? otherWords : pool.filter(p => p.g !== prev.g || p.f !== prev.f);
    if (!cands.length) cands = pool;
  }
  const weights = cands.map(({ w, g, f }) => {
    const s = w.stats?.[`${g}.${f}`];
    return s ? (2 * s.x + 1) / (s.r + 1) : 2;
  });
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < cands.length; i++) {
    r -= weights[i];
    if (r <= 0) return cands[i];
  }
  return cands[cands.length - 1];
}

// hideAfter: don't reveal forms that are still to come in "in order" mode.
function formTable(w, g, hiForm, hideAfter) {
  const gd = TYPES[w.type].groups[g];
  const keys = Object.keys(gd.forms);
  const hiIdx = keys.indexOf(hiForm);
  return h('table', { class: 'forms' },
    h('caption', null, groupLabel(w, g)),
    Object.entries(gd.forms).map(([k, label], i) =>
      h('tr', { class: k === hiForm ? 'hi' : '' },
        h('th', null, label),
        h('td', { lang: 'ru' }, hideAfter && i > hiIdx ? '…' : w.forms[g]?.[k] || '—'))));
}

function renderPractice() {
  setTitle('Practice');
  let current = null;

  const groupToggle = (key, title) => h('label', { class: 'check' },
    h('input', {
      type: 'checkbox',
      checked: !!db.settings.groups[key],
      onchange: e => { db.settings.groups[key] = e.target.checked; save(); next(); },
    }),
    title);

  const activeCount = db.words.filter(w => !w.inactive).length;
  const settings = h('details', { class: 'card settings' },
    h('summary', null, 'What to practise'),
    h('fieldset', null,
      h('legend', null, 'Mode'),
      [['random', 'Random (weak forms more often)'], ['seq', 'In order (all forms of each word)']].map(([m, label]) =>
        h('label', { class: 'check' },
          h('input', {
            type: 'radio', name: 'mode', value: m,
            checked: db.settings.mode === m,
            onchange: () => { db.settings.mode = m; save(); next(); },
          }),
          label))),
    h('fieldset', null,
      h('legend', null, 'Words'),
      h('div', { class: 'row' },
        h('span', { class: 'grow' }, `${activeCount} of ${db.words.length} active`),
        h('button', { type: 'button', onclick: () => show('words') }, 'Choose words'))),
    Object.entries(TYPES).map(([t, def]) =>
      h('fieldset', null,
        h('legend', null, def.plural),
        def.metaQuiz ? groupToggle(`${t}.meta`, def.metaQuiz) : null,
        Object.entries(def.groups).map(([g, gd]) => groupToggle(`${t}.${g}`, gd.title)))));

  const progress = h('span');
  const sessionScore = h('span');
  const restartBtn = h('button', { type: 'button', class: 'small', onclick: () => { resetRound(); next(); } }, 'Restart round');
  const score = h('div', { class: 'score' }, progress, restartBtn, sessionScore);
  const info = h('div', { class: 'info' });
  const lemma = h('div', { class: 'lemma', lang: 'ru' });
  const translation = h('div', { class: 'translation' });
  const prompt = h('div', { class: 'prompt', lang: 'ru' });
  const choices = h('div', { class: 'row choices' });
  const input = h('input', {
    type: 'text', lang: 'ru', autocomplete: 'off', autocapitalize: 'off',
    autocorrect: 'off', spellcheck: false, enterkeyhint: 'go', placeholder: 'Type the form…',
  });
  const checkBtn = h('button', { type: 'submit', class: 'primary' }, 'Check');
  const revealBtn = h('button', { type: 'button', onclick: () => current && !current.answered && check(true) }, 'Show answer');
  const feedback = h('div', { class: 'feedback' });
  const form = h('form', {
    class: 'answer',
    onsubmit: e => {
      e.preventDefault();
      if (!current) return;
      current.answered ? next() : check(false);
    },
  }, input, h('div', { class: 'row' }, revealBtn, checkBtn));

  const rule = h('div', { class: 'feedback' });
  const card = h('div', { class: 'card' }, info, lemma, translation, prompt, choices, form, feedback, rule);
  const empty = h('div', { class: 'card' });

  let pool = [];
  const updateScore = () => {
    sessionScore.textContent = session.total ? `Session: ${session.right} / ${session.total}` : '';
    const seqMode = db.settings.mode === 'seq' && pool.length > 0;
    restartBtn.hidden = !seqMode;
    progress.textContent = '';
    if (!seqMode) return;
    const { i, right, total } = session.seq;
    const ids = [...new Set(pool.map(p => p.w.id))];
    const wordNo = i < pool.length ? ids.indexOf(pool[i].w.id) + 1 : ids.length;
    progress.textContent = `Word ${wordNo}/${ids.length} · ${Math.min(i + 1, pool.length)}/${pool.length}` +
      (total ? ` · Round: ${right} / ${total}` : '');
  };

  function next() {
    pool = buildPool();
    updateScore();
    if (!pool.length) {
      current = null;
      card.hidden = true;
      empty.hidden = false;
      empty.replaceChildren(db.words.length
        ? h('p', null, 'Nothing to practise with the current selection. Choose more categories or activate more words above, or add forms to your words.')
        : h('div', null,
            h('p', null, 'No words yet. Add some yourself or load the sample list.'),
            h('div', { class: 'row' },
              h('button', { onclick: () => show('words') }, 'Words'),
              h('button', { class: 'primary', onclick: () => show('data') }, 'Import'))));
      return;
    }
    if (db.settings.mode === 'seq') {
      syncRound(pool);
      updateScore();
      const seq = session.seq;
      if (seq.i >= pool.length) {
        current = null;
        card.hidden = true;
        empty.hidden = false;
        empty.replaceChildren(
          h('h2', null, 'Round complete'),
          h('p', null, `${seq.right} of ${seq.total} correct.`),
          h('div', { class: 'row end' },
            h('button', { class: 'primary', onclick: () => { resetRound(); next(); } }, 'Start again')));
        return;
      }
      current = { ...pool[seq.i], answered: false, seq: true };
    } else {
      current = { ...pick(pool, current), answered: false };
    }
    const { w, g, f } = current;
    const def = TYPES[w.type];
    const isMeta = g === 'meta';

    card.hidden = false;
    empty.hidden = true;
    info.textContent = isMeta
      ? `${def.label} · ${def.metaQuiz}`
      : [def.label, def.metaOptions[w.meta], groupLabel(w, g)].filter(Boolean).join(' · ');
    lemma.textContent = w.lemma;
    translation.textContent = w.translation;
    prompt.replaceChildren(
      isMeta
        ? h('span', null, h('b', null, def.metaQuiz), ' ?')
        : w.type === 'verb'
          ? h('span', null, h('b', null, def.groups[g].forms[f]), ' …')
          : h('span', null, h('b', null, def.groups[g].forms[f]), ` (${groupLabel(w, g).toLowerCase()})`));
    choices.replaceChildren(...(isMeta
      ? Object.entries(def.metaOptions).map(([k, v]) =>
          h('button', { type: 'button', value: k, onclick: () => !current.answered && check(false, k) }, v))
      : []));
    choices.hidden = !isMeta;
    input.hidden = isMeta;
    checkBtn.hidden = isMeta;
    input.value = '';
    feedback.replaceChildren();
    rule.replaceChildren(ruleSection(w, isMeta ? undefined : [g]));
    checkBtn.textContent = 'Check';
    revealBtn.hidden = false;
    if (isMeta) input.blur();
    else input.focus();
  }

  function check(giveUp, choice) {
    const { w, g, f } = current;
    const isMeta = g === 'meta';
    if (!giveUp && !isMeta && !input.value.trim()) return;
    const answer = isMeta ? w.meta : w.forms[g][f];
    const ok = !giveUp && (isMeta ? choice === answer : isCorrect(input.value, answer));

    w.stats ||= {};
    const s = (w.stats[`${g}.${f}`] ||= { r: 0, x: 0 });
    ok ? s.r++ : s.x++;
    save();
    session.total++;
    if (ok) session.right++;
    if (current.seq) {
      session.seq.total++;
      if (ok) session.seq.right++;
      session.seq.i++;
    }
    updateScore();

    current.answered = true;
    checkBtn.textContent = 'Next';
    checkBtn.hidden = false;
    revealBtn.hidden = true;
    const verdict = h('div', { class: `verdict ${ok ? 'ok' : 'err'}` }, ok ? '✓ Correct' : giveUp ? 'Answer:' : '✗ Not quite');
    if (isMeta) {
      for (const b of choices.children) {
        b.disabled = true;
        b.classList.toggle('ok', b.value === answer);
        b.classList.toggle('err', b.value === choice && !ok);
      }
      feedback.replaceChildren(verdict,
        ok ? null : h('div', { class: 'correct' }, h('span', { lang: 'ru' }, w.lemma), ` — ${TYPES[w.type].metaOptions[answer]}`));
      checkBtn.focus();
      return;
    }
    feedback.replaceChildren(
      verdict,
      ok ? null : h('div', { class: 'correct', lang: 'ru' }, answer),
      formTable(w, g, f, current.seq));
  }

  $main.append(settings, score, card, empty);
  updateScore();
  next();
}

// ---------- word list ----------

function renderWords() {
  setTitle('Words');
  const search = h('input', { type: 'search', placeholder: 'Search…', oninput: () => fill() });
  const list = h('div');

  function fill() {
    const q = normalize(search.value);
    list.replaceChildren();
    for (const [t, def] of Object.entries(TYPES)) {
      const words = db.words
        .filter(w => w.type === t && (!q || normalize(w.lemma).includes(q) || normalize(w.translation).includes(q)))
        .sort(byLemma);
      const active = words.filter(w => !w.inactive).length;
      list.append(h('div', { class: 'row list-head' },
        h('h2', null, `${def.plural} (${active}/${words.length} active)`),
        words.length ? h('button', { class: 'small', onclick: () => { setActive(words, true); fill(); } }, 'All') : null,
        words.length ? h('button', { class: 'small', onclick: () => { setActive(words, false); fill(); } }, 'None') : null));
      if (!words.length) {
        list.append(h('p', { class: 'muted' }, 'None'));
        continue;
      }
      list.append(h('ul', { class: 'list' }, words.map(w =>
        h('li', { class: w.inactive ? 'inactive' : '', onclick: () => show('edit', w.id) },
          h('input', {
            type: 'checkbox', checked: !w.inactive, 'aria-label': `Practise ${w.lemma}`,
            onclick: e => e.stopPropagation(),
            onchange: e => { setActive([w], e.target.checked); fill(); },
          }),
          h('span', { class: 'lemma-sm', lang: 'ru' }, w.lemma),
          h('span', { class: 'tr' }, w.translation),
          h('span', { class: 'acc' }, accuracy(w))))));
    }
  }

  $main.append(
    h('div', { class: 'row' }, search, h('button', { class: 'primary', onclick: () => show('edit') }, '+ Add')),
    h('p', { class: 'muted' }, 'Ticked words are practised. All / None apply to the words shown (respects search).'),
    list);
  fill();
}

// ---------- add / edit ----------

function renderEdit(id) {
  const existing = db.words.find(w => w.id === id);
  setTitle(existing ? 'Edit word' : 'Add word');
  let type = existing?.type || 'verb';
  const host = h('div');

  const field = (label, control) => h('label', { class: 'field' }, h('span', null, label), control);
  const ruInput = (name, value) => h('input', {
    type: 'text', name, value: value || '', lang: 'ru',
    autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: false,
  });

  function build() {
    const def = TYPES[type];
    const w = existing || { lemma: '', translation: '', meta: '', forms: {} };

    const form = h('form', { class: 'card', onsubmit: e => { e.preventDefault(); submit(form); } },
      existing
        ? null
        : field('Type', h('select', { onchange: e => { type = e.target.value; build(); } },
            Object.entries(TYPES).map(([t, d]) => h('option', { value: t, selected: t === type }, d.label)))),
      field(def.lemmaKey === 'infinitive' ? 'Infinitive' : 'Nominative singular', ruInput('lemma', w.lemma)),
      field('Translation', h('input', { type: 'text', name: 'translation', value: w.translation })),
      field(def.metaKey[0].toUpperCase() + def.metaKey.slice(1),
        h('select', { name: 'meta' },
          h('option', { value: '' }, '—'),
          Object.entries(def.metaOptions).map(([k, v]) => h('option', { value: k, selected: k === w.meta }, v)))),
      Object.entries(def.groups).map(([g, gd]) =>
        h('fieldset', { class: 'group' },
          h('legend', null, gd.title),
          Object.entries(gd.forms).map(([f, label]) => field(label, ruInput(`${g}.${f}`, w.forms[g]?.[f]))))),
      h('p', { class: 'muted' }, 'Tip: separate alternative answers with "/". Mark stress with an apostrophe after the vowel (чита\'ть → чита́ть). Stress marks are shown but never required when answering.'),
      existing ? ruleSection(existing) : null,
      h('div', { class: 'row end' },
        existing ? h('button', { type: 'button', class: 'danger', onclick: remove }, 'Delete') : null,
        h('button', { type: 'button', onclick: () => show('words') }, 'Cancel'),
        h('button', { type: 'submit', class: 'primary' }, 'Save')));

    host.replaceChildren(form);
  }

  function submit(form) {
    const fd = new FormData(form);
    const lemma = markStress(String(fd.get('lemma') || '').trim());
    if (!lemma) { alert('Please enter the dictionary form.'); return; }

    const forms = {};
    for (const [g, gd] of Object.entries(TYPES[type].groups)) {
      for (const f of Object.keys(gd.forms)) {
        const v = markStress(String(fd.get(`${g}.${f}`) || '').trim());
        if (v) (forms[g] ||= {})[f] = v;
      }
    }
    const data = { type, lemma, translation: String(fd.get('translation') || '').trim(), meta: String(fd.get('meta') || ''), forms };

    if (existing) Object.assign(existing, data);
    else db.words.push({ id: uid(), stats: {}, ...data });
    save();
    show('words');
  }

  function remove() {
    if (!confirm(`Delete "${existing.lemma}"?`)) return;
    db.words = db.words.filter(w => w !== existing);
    save();
    show('words');
  }

  $main.append(host);
  build();
}

// ---------- import / export ----------

const FORMAT_EXAMPLE = `{
  "verbs": [
    {
      "infinitive": "читать",
      "translation": "to read",
      "aspect": "impf",
      "present": { "ya": "читаю", "ty": "читаешь", "on": "читает",
                   "my": "читаем", "vy": "читаете", "oni": "читают" },
      "past": { "m": "читал", "f": "читала", "n": "читало", "pl": "читали" },
      "imperative": { "ty": "читай", "vy": "читайте" }
    }
  ],
  "nouns": [
    {
      "word": "книга",
      "translation": "book",
      "gender": "f",
      "singular": { "nom": "книга", "gen": "книги", "dat": "книге",
                    "acc": "книгу", "ins": "книгой", "prep": "книге" },
      "plural":   { "nom": "книги", "gen": "книг", "dat": "книгам",
                    "acc": "книги", "ins": "книгами", "prep": "книгах" }
    }
  ]
}`;

const AI_EXAMPLES = {
  verb: { "infinitive": "писа'ть", "translation": "to write", "aspect": "impf", "present": { "ya": "пишу'", "ty": "пи'шешь", "on": "пи'шет", "my": "пи'шем", "vy": "пи'шете", "oni": "пи'шут" }, "past": { "m": "писа'л", "f": "писа'ла", "n": "писа'ло", "pl": "писа'ли" }, "imperative": { "ty": "пиши'", "vy": "пиши'те" } },
  noun: { "word": "дверь", "translation": "door", "gender": "f", "singular": { "nom": "дверь", "gen": "две'ри", "dat": "две'ри", "acc": "дверь", "ins": "две'рью", "prep": "две'ри" }, "plural": { "nom": "две'ри", "gen": "двере'й", "dat": "дверя'м", "acc": "две'ри", "ins": "дверя'ми / дверьми'", "prep": "дверя'х" } },
};

function aiPrompt(type, words) {
  const def = TYPES[type];
  const list = words.split(/[\n,;]+/).map(s => s.trim()).filter(Boolean);
  const meta = type === 'verb'
    ? '- "aspect" is "impf" or "pf". For perfective verbs "present" holds the future forms.'
    : '- "gender" is "m", "f" or "n". Use the same form in all cases for indeclinable nouns and leave out "plural" if there is none.';
  return [
    `Given this JSON snippet for a Russian ${def.label.toLowerCase()}, produce the corresponding snippets for: ${list.join(', ')}.`,
    '',
    '- Use exactly the same keys and structure.',
    '- Mark the stressed vowel with an apostrophe right after it (две\'ри). Don\'t mark ё or one-syllable words.',
    '- Separate alternative forms with " / ".',
    meta,
    '- Leave out forms that don\'t exist.',
    `- Reply only with valid JSON of the form {"${def.jsonKey}": [ ... ]}.`,
    '',
    JSON.stringify(AI_EXAMPLES[type]),
  ].join('\n');
}

// Prompt asking an AI which rule (and exceptions) the word's conjugation/declension follows.
function rulePrompt(w, groups = Object.keys(TYPES[w.type].groups)) {
  const def = TYPES[w.type];
  const isVerb = w.type === 'verb';
  const kind = isVerb ? 'conjugation' : 'declension';
  const desc = [w.translation && `"${w.translation}"`, def.metaOptions[w.meta]].filter(Boolean).join(', ');
  const forms = groups.filter(g => w.forms[g]).map(g =>
    `${groupLabel(w, g)}: ` + Object.entries(def.groups[g].forms)
      .filter(([f]) => w.forms[g][f])
      .map(([f, label]) => `${label} ${w.forms[g][f]}`).join(', '));
  const questions = isVerb
    ? [
        '- Which conjugation (1st or 2nd) and which verb class/pattern does it follow?',
        '- Is it fully regular, regular with exceptions, or irregular? Name the rule and point out exactly which forms deviate and why.',
        '- Stem changes or consonant alternations (e.g. с→ш, б→бл), and the stress pattern (fixed or shifting).',
        '- How the past tense and imperative are formed, and anything unusual about them.',
      ]
    : [
        '- Which declension (1st, 2nd or 3rd) and stem type (hard, soft, mixed) does it follow?',
        '- Is it fully regular, regular with exceptions, or irregular? Name the rule and point out exactly which forms deviate and why.',
        '- Relevant spelling rules, fleeting vowels, animacy (accusative), and the stress pattern (fixed or shifting).',
        '- Anything special about the plural (irregular stem, genitive plural ending).',
      ];
  return [
    `Explain the ${kind} of the Russian ${def.label.toLowerCase()} "${w.lemma}"${desc ? ` (${desc})` : ''}` +
      (groups.length === 1 ? `, focusing on the ${groupLabel(w, groups[0]).toLowerCase()} forms.` : '.'),
    '',
    'Forms (stress marked):',
    ...forms,
    '',
    'Please explain:',
    ...questions,
    '- A few common words that follow the same pattern, as a memory aid.',
    '- If any of the forms above look wrong, say so.',
    '',
    'Answer in English, concisely, with short examples.',
  ].join('\n');
}

// Copy (or share) an AI prompt; falls back to showing it in a textarea.
function promptButtons(getText, msg) {
  const copy = async () => {
    const text = getText();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      msg.textContent = 'Prompt copied. Paste it into your AI.';
      msg.className = 'msg ok';
    } catch {
      msg.replaceChildren(h('textarea', { rows: 8, readOnly: true, value: text }));
      msg.className = 'msg';
    }
  };
  const share = async () => {
    const text = getText();
    if (!text) return;
    try { await navigator.share({ text }); } catch { /* cancelled */ }
  };
  return h('div', { class: 'row end' },
    navigator.share ? h('button', { type: 'button', onclick: share }, 'Share prompt') : null,
    h('button', { type: 'button', onclick: copy }, 'Copy prompt'));
}

function ruleSection(w, groups) {
  const msg = h('p', { class: 'msg' });
  return h('div', { class: 'stack' },
    h('p', { class: 'muted' }, `Ask an AI which rule this ${w.type === 'verb' ? 'conjugation' : 'declension'} follows, and any exceptions:`),
    promptButtons(() => rulePrompt(w, groups), msg),
    msg);
}

// AI replies are often wrapped in ```json fences or surrounded by text.
function extractJson(text) {
  const start = text.search(/[\[{]/);
  const end = Math.max(text.lastIndexOf('}'), text.lastIndexOf(']'));
  return start >= 0 && end > start ? text.slice(start, end + 1) : text;
}

function renderData() {
  setTitle('Import / Export');
  const msg = h('p', { class: 'msg' });
  const report = (text, ok) => { msg.textContent = text; msg.className = `msg ${ok ? 'ok' : 'err'}`; };

  function doImport(text) {
    try {
      const r = importJson(JSON.parse(extractJson(text)));
      report(`Imported: ${r.added} new, ${r.updated} updated${r.skipped ? `, ${r.skipped} skipped (missing word)` : ''}.`, true);
    } catch (err) {
      report(`Import failed: ${err.message}`, false);
    }
  }

  const file = h('input', {
    type: 'file', accept: '.json,application/json',
    onchange: async () => {
      const f = file.files[0];
      if (f) doImport(await f.text());
      file.value = '';
    },
  });
  const paste = h('textarea', { rows: 8, placeholder: 'Paste JSON here…', spellcheck: false, autocapitalize: 'off', autocorrect: 'off' });
  const pasteAndImport = async () => {
    try {
      paste.value = await navigator.clipboard.readText();
    } catch {
      report('Could not read the clipboard. Long-press the box above and choose Paste instead.', false);
      return;
    }
    doImport(paste.value);
  };

  const aiType = h('select', null, Object.entries(TYPES).map(([t, d]) => h('option', { value: t }, d.plural)));
  const aiWords = h('input', {
    type: 'text', lang: 'ru', placeholder: 'e.g. лёд, соль, путь',
    autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: false,
  });
  const aiMsg = h('p', { class: 'msg' });
  const aiText = () => {
    if (!aiWords.value.trim()) { aiMsg.textContent = 'Enter one or more words first.'; aiMsg.className = 'msg err'; return null; }
    return aiPrompt(aiType.value, aiWords.value);
  };

  $main.append(
    h('div', { class: 'card stack' },
      h('h2', null, 'Import'),
      h('p', { class: 'muted' }, 'Words with the same dictionary form are updated, others are added.'),
      file,
      paste,
      h('div', { class: 'row end' },
        h('button', { onclick: pasteAndImport }, 'Paste & import'),
        h('button', { class: 'primary', onclick: () => doImport(paste.value) }, 'Import pasted JSON')),
      msg),
    h('div', { class: 'card stack' },
      h('h2', null, 'Ask an AI'),
      h('p', { class: 'muted' }, 'Creates a prompt with an example word, so an AI (e.g. Google AI mode, ChatGPT) can produce JSON you can paste above.'),
      h('div', { class: 'row' }, aiType, aiWords),
      promptButtons(aiText, aiMsg),
      h('p', { class: 'muted' }, 'Paste the AI\'s answer into the Import box above.'),
      aiMsg),
    h('div', { class: 'card stack' },
      h('h2', null, 'Export / backup'),
      h('p', { class: 'muted' }, 'Exports all words incl. your practice statistics in the same JSON format.'),
      h('button', { onclick: exportJson }, 'Export JSON')),
    h('div', { class: 'card stack' },
      h('h2', null, 'Sample words'),
      h('button', {
        onclick: async () => {
          try { doImport(await (await fetch('sample-words.json')).text()); }
          catch (err) { report(`Could not load samples: ${err.message}`, false); }
        },
      }, 'Load sample verbs & nouns')),
    h('div', { class: 'card stack' },
      h('h2', null, 'Reset'),
      h('div', { class: 'row' },
        h('button', {
          onclick: () => {
            if (!confirm('Reset all practice statistics?')) return;
            db.words.forEach(w => { w.stats = {}; });
            save();
            report('Statistics reset.', true);
          },
        }, 'Reset statistics'),
        h('button', {
          class: 'danger',
          onclick: () => {
            if (!confirm('Delete ALL words? Export a backup first if unsure.')) return;
            db.words = [];
            save();
            report('All words deleted.', true);
          },
        }, 'Delete all words'))),
    h('div', { class: 'card' },
      h('h2', null, 'JSON format'),
      h('p', { class: 'muted' }, 'aspect: impf | pf · gender: m | f | n · every form is optional. A form can be a string ("годом / годами") or an array. Mark stress with U+0301 or an apostrophe after the vowel ("чита\'ть").'),
      h('pre', null, FORMAT_EXAMPLE)));
}

// ---------- init ----------

const VIEWS = { practice: renderPractice, words: renderWords, edit: renderEdit, data: renderData };

document.querySelectorAll('.tabs button').forEach(b => b.addEventListener('click', () => show(b.dataset.view)));
show('practice');

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
