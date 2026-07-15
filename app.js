(function(){
  var STORAGE_KEY = 'mazi-oyunu-progress-v1';
  var MODE_KEY = 'mazi-oyunu-mode-v1';

  // Traditional sarf order (Emsile/Bina 14 sîga): gaib(3) → gaibe(3) → muhatab(3) → muhataba(3) → mütekellim(2)
  var persons = [
    { key:'howa',      ar:'هُوَ',      gloss:'(he)',           note:'kalıp olduğu gibi kalır, ek yok' },
    { key:'huma_m',    ar:'هُمَا',     gloss:'(they two, m.)', note:'kalıba ا eklenir' },
    { key:'hum',       ar:'هُمْ',      gloss:'(they, m.)',     note:'kalıba ُوا eklenir' },
    { key:'hiya',      ar:'هِيَ',      gloss:'(she)',          note:'kalıba تْ eklenir' },
    { key:'huma_f',    ar:'هُمَا',     gloss:'(they two, f.)', note:'kalıba تَا eklenir' },
    { key:'hunna',     ar:'هُنَّ',     gloss:'(they, f.)',     note:'kalıba ْنَ eklenir' },
    { key:'anta',      ar:'أَنْتَ',    gloss:'(you, m.)',      note:'kalıba تَ eklenir' },
    { key:'antuma_m',  ar:'أَنْتُمَا', gloss:'(you two, m.)',  note:'kalıba تُمَا eklenir' },
    { key:'antum',     ar:'أَنْتُمْ',  gloss:'(you pl., m.)',  note:'kalıba تُمْ eklenir' },
    { key:'anti',      ar:'أَنْتِ',    gloss:'(you, f.)',      note:'kalıba تِ eklenir' },
    { key:'antuma_f',  ar:'أَنْتُمَا', gloss:'(you two, f.)',  note:'kalıba تُمَا eklenir (muhatabda ikil şahısta cinsiyet ayrımı yok)' },
    { key:'antunna',   ar:'أَنْتُنَّ', gloss:'(you pl., f.)',  note:'kalıba تُنَّ eklenir' },
    { key:'ana',       ar:'أَنَا',     gloss:'(I)',            note:'kalıba تُ eklenir' },
    { key:'nahnu',     ar:'نَحْنُ',    gloss:'(we)',           note:'kalıba نَا eklenir' }
  ];
  var templateLetters = ['ف','ع','ل'];
  var verbs = window.VERBS || [];

  var BADGES = [
    { id:'mastery-1',   type:'mastery', threshold:1,   title:'İlk kök',     desc:'İlk fiili tüm şahıslarıyla öğrendin' },
    { id:'mastery-10',  type:'mastery', threshold:10,  title:'10 kök',      desc:'10 fiil tam öğrenildi' },
    { id:'mastery-25',  type:'mastery', threshold:25,  title:'25 kök',      desc:'25 fiil tam öğrenildi' },
    { id:'mastery-50',  type:'mastery', threshold:50,  title:'50 kök',      desc:'50 fiil tam öğrenildi' },
    { id:'mastery-100', type:'mastery', threshold:100, title:'100 kök',     desc:'100 fiil tam öğrenildi' },
    { id:'mastery-200', type:'mastery', threshold:200, title:'200 kök',     desc:'200 fiil tam öğrenildi' },
    { id:'mastery-350', type:'mastery', threshold:350, title:'350 kök',     desc:'350 fiil tam öğrenildi' },
    { id:'mastery-500', type:'mastery', threshold:500, title:'Tam liste',   desc:'Havuzdaki 500 fiilin tümü öğrenildi' },
    { id:'streak-5',    type:'streak',  threshold:5,   title:'5’lik seri',   desc:'Üst üste 5 doğru cevap' },
    { id:'streak-10',   type:'streak',  threshold:10,  title:'10’luk seri',  desc:'Üst üste 10 doğru cevap' },
    { id:'streak-25',   type:'streak',  threshold:25,  title:'25’lik seri',  desc:'Üst üste 25 doğru cevap' },
    { id:'streak-50',   type:'streak',  threshold:50,  title:'50’lik seri',  desc:'Üst üste 50 doğru cevap' },
    { id:'streak-100',  type:'streak',  threshold:100, title:'100’lük seri', desc:'Üst üste 100 doğru cevap' }
  ];

  function loadProgress(){
    try{
      var raw = localStorage.getItem(STORAGE_KEY);
      if(raw){
        var p = JSON.parse(raw);
        if(!p.badges) p.badges = {};
        return p;
      }
    }catch(e){}
    return { correct:{}, totalAttempts:0, totalCorrect:0, streak:0, bestStreak:0, badges:{} };
  }
  function saveProgress(){
    try{ localStorage.setItem(STORAGE_KEY, JSON.stringify(progress)); }catch(e){}
  }

  function loadMode(){
    try{ return localStorage.getItem(MODE_KEY) || 'choice'; }catch(e){ return 'choice'; }
  }
  function saveMode(){
    try{ localStorage.setItem(MODE_KEY, mode); }catch(e){}
  }

  var progress = loadProgress();
  var mode = loadMode();
  var current = null; // { vi, pi, correct }

  function pairKey(vi, pi){ return vi + ':' + pi; }

  function masteredVerbCount(){
    var count = 0;
    for(var vi = 0; vi < verbs.length; vi++){
      var allDone = true;
      for(var pi = 0; pi < persons.length; pi++){
        if(!progress.correct[pairKey(vi, pi)]){ allDone = false; break; }
      }
      if(allDone) count++;
    }
    return count;
  }

  function shuffle(arr){
    for(var i = arr.length - 1; i > 0; i--){
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
    }
    return arr;
  }

  function pickRound(){
    for(var tries = 0; tries < 40; tries++){
      var vi = Math.floor(Math.random() * verbs.length);
      var pi = Math.floor(Math.random() * persons.length);
      var mastered = !!progress.correct[pairKey(vi, pi)];
      if(!mastered) return { vi:vi, pi:pi };
      if(Math.random() < 0.12) return { vi:vi, pi:pi }; // occasional review of mastered items
    }
    return { vi: Math.floor(Math.random() * verbs.length), pi: Math.floor(Math.random() * persons.length) };
  }

  // Distractors are drawn only from the SAME verb's other persons, never other verbs —
  // the drill is about recognizing which person the ending marks, not which verb is which.
  function pickDistractors(v, correct, count){
    var seen = {};
    var pool = persons
      .map(function(p){ return v.forms[p.key]; })
      .filter(function(f){
        if(f === correct || seen[f]) return false;
        seen[f] = true;
        return true;
      });
    return shuffle(pool).slice(0, count);
  }

  // Lets typed answers skip full tashkil (كتبت) while still accepting the fully voweled form (كَتَبْتُ).
  function normalizeArabic(s){
    return (s || '')
      .normalize('NFC')
      .replace(/[\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
      .replace(/\s+/g, '')
      .trim();
  }

  function renderSkeleton(root){
    var skeleton = document.getElementById('skeleton');
    skeleton.innerHTML = '';
    templateLetters.forEach(function(t, i){
      var cell = document.createElement('div');
      cell.className = 'cell';
      cell.innerHTML = '<div class="root">' + root[i] + '</div><div class="tmpl">' + t + '</div>';
      skeleton.appendChild(cell);
    });
  }

  function renderTable(v, vi){
    var table = document.getElementById('conjTable');
    table.innerHTML = '';
    persons.forEach(function(p, pi){
      var tr = document.createElement('tr');
      var got = progress.correct[pairKey(vi, pi)];
      if(got) tr.className = 'mastered';
      if(!got){
        tr.innerHTML = '<td class="pn" dir="rtl" lang="ar">' + p.ar + '</td><td class="ar">—</td>';
      } else {
        tr.innerHTML = '<td class="pn" dir="rtl" lang="ar">' + p.ar + '</td><td class="ar" dir="rtl" lang="ar">' + v.forms[p.key] + '</td>';
      }
      table.appendChild(tr);
    });
  }

  function renderStats(){
    document.getElementById('masteredCount').textContent = masteredVerbCount();
    document.getElementById('totalVerbs').textContent = verbs.length;
    document.getElementById('streak').textContent = progress.streak;
    document.getElementById('bestStreak').textContent = progress.bestStreak;
    document.getElementById('scoreCorrect').textContent = progress.totalCorrect;
    document.getElementById('scoreTotal').textContent = progress.totalAttempts;
    document.getElementById('progressFill').style.width = (masteredVerbCount() / verbs.length * 100) + '%';
    var earned = BADGES.filter(function(b){ return progress.badges[b.id]; }).length;
    document.getElementById('badgesToggle').textContent = 'Rozetlerim (' + earned + '/' + BADGES.length + ')';
  }

  function renderAnswerUI(){
    var v = verbs[current.vi];
    var correct = current.correct;
    var optWrap = document.getElementById('options');
    var typeForm = document.getElementById('typeAnswer');
    var typeInput = document.getElementById('typeInput');
    var typeHint = document.getElementById('typeHint');

    typeInput.value = '';
    typeInput.disabled = false;
    typeInput.className = '';

    if(mode === 'type'){
      optWrap.style.display = 'none';
      typeForm.classList.add('active');
      typeHint.classList.add('active');
      optWrap.innerHTML = '';
      setTimeout(function(){ typeInput.focus(); }, 0);
    } else {
      optWrap.style.display = '';
      typeForm.classList.remove('active');
      typeHint.classList.remove('active');

      var distractors = pickDistractors(v, correct, 3);
      var options = shuffle(distractors.concat([correct]));
      optWrap.innerHTML = '';
      options.forEach(function(opt){
        var btn = document.createElement('button');
        btn.className = 'opt';
        btn.type = 'button';
        btn.dir = 'rtl';
        btn.lang = 'ar';
        btn.textContent = opt;
        btn.addEventListener('click', function(){ handleChoiceAnswer(btn, opt); });
        optWrap.appendChild(btn);
      });
    }
  }

  function renderRound(){
    var round = pickRound();
    var v = verbs[round.vi];
    var person = persons[round.pi];
    var correct = v.forms[person.key];
    current = { vi: round.vi, pi: round.pi, correct: correct };

    document.getElementById('verbWord').textContent = v.word;
    document.getElementById('verbMeaning').textContent = v.meaning;
    document.getElementById('pronounAr').textContent = person.ar;
    document.getElementById('pronounGloss').textContent = person.gloss + ' — maziye çevir';
    document.getElementById('feedback').textContent = '';
    document.getElementById('feedback').className = 'feedback';
    document.getElementById('nextBtn').classList.remove('show');

    renderSkeleton(v.root);
    document.getElementById('hintNote').textContent = person.ar + ' ' + person.note + ': ' + correct;
    document.getElementById('hintPanel').classList.remove('open');
    document.getElementById('hintToggle').textContent = 'İpucu: kalıbı göster';

    renderAnswerUI();
    renderTable(v, round.vi);
    renderStats();
  }

  // Shared scoring/mastery/badge bookkeeping for both answer modes.
  function recordAnswer(isCorrect){
    var vi = current.vi, pi = current.pi;
    progress.totalAttempts++;
    if(isCorrect){
      progress.totalCorrect++;
      progress.streak++;
      if(progress.streak > progress.bestStreak) progress.bestStreak = progress.streak;
      progress.correct[pairKey(vi, pi)] = true;
    } else {
      progress.streak = 0;
    }
    var newlyEarned = checkBadges();
    saveProgress();
    renderTable(verbs[vi], vi);
    renderStats();
    document.getElementById('nextBtn').classList.add('show');
    if(newlyEarned.length) announceBadges(newlyEarned);
  }

  function handleChoiceAnswer(btn, chosen){
    var buttons = document.querySelectorAll('.opt');
    buttons.forEach(function(b){ b.disabled = true; });
    var correct = current.correct;
    var v = verbs[current.vi];
    var isCorrect = chosen === correct;

    if(isCorrect){
      btn.classList.add('correct');
      document.getElementById('feedback').textContent = 'Doğru — “' + v.meaning + '” fiilinin bu şahıstaki mazi hali bu.';
      document.getElementById('feedback').className = 'feedback ok';
    } else {
      btn.classList.add('wrong');
      buttons.forEach(function(b){ if(b.textContent === correct) b.classList.add('correct'); });
      document.getElementById('feedback').textContent = 'Yanlış — doğrusu işaretlenen seçenek.';
      document.getElementById('feedback').className = 'feedback bad';
    }
    recordAnswer(isCorrect);
  }

  function handleTypeAnswer(e){
    e.preventDefault();
    var input = document.getElementById('typeInput');
    if(input.disabled) return;
    var typed = input.value;
    var correct = current.correct;
    var v = verbs[current.vi];
    var isCorrect = normalizeArabic(typed) === normalizeArabic(correct) && typed.trim().length > 0;

    input.disabled = true;
    if(isCorrect){
      input.className = 'correct';
      document.getElementById('feedback').textContent = 'Doğru — “' + v.meaning + '” fiilinin bu şahıstaki mazi hali bu.';
      document.getElementById('feedback').className = 'feedback ok';
    } else {
      input.className = 'wrong';
      document.getElementById('feedback').textContent = 'Yanlış — doğrusu: ' + correct;
      document.getElementById('feedback').className = 'feedback bad';
    }
    recordAnswer(isCorrect);
  }

  function checkBadges(){
    var mastered = masteredVerbCount();
    var best = progress.bestStreak;
    var newlyEarned = [];
    BADGES.forEach(function(b){
      if(progress.badges[b.id]) return;
      var reached = b.type === 'mastery' ? mastered >= b.threshold : best >= b.threshold;
      if(reached){
        progress.badges[b.id] = true;
        newlyEarned.push(b);
      }
    });
    return newlyEarned;
  }

  var toastTimer = null;
  function announceBadges(list){
    var toast = document.getElementById('toast');
    var text = document.getElementById('toastText');
    var b = list[0];
    text.textContent = 'Rozet kazandın — ' + b.title;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ toast.classList.remove('show'); }, list.length > 1 ? 4200 : 3000);
    if(list.length > 1){
      setTimeout(function(){ announceBadges(list.slice(1)); }, 2600);
    }
  }

  function badgeMarkSvg(){
    return '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2" transform="rotate(45 12 12)" fill="currentColor"/></svg>';
  }

  function renderBadgeGrid(){
    var grid = document.getElementById('badgeGrid');
    grid.innerHTML = '';
    BADGES.forEach(function(b){
      var earned = !!progress.badges[b.id];
      var tile = document.createElement('div');
      tile.className = 'badge-tile' + (earned ? '' : ' locked');
      tile.innerHTML =
        '<div class="mark" style="color:' + (earned ? 'var(--gold)' : '#9a917a') + '">' + badgeMarkSvg() + '</div>' +
        '<div class="title">' + b.title + '</div>' +
        '<div class="desc">' + b.desc + '</div>';
      grid.appendChild(tile);
    });
  }

  document.getElementById('hintToggle').addEventListener('click', function(){
    var panel = document.getElementById('hintPanel');
    panel.classList.toggle('open');
    this.textContent = panel.classList.contains('open') ? 'İpucu: gizle' : 'İpucu: kalıbı göster';
  });

  document.getElementById('nextBtn').addEventListener('click', renderRound);

  document.getElementById('typeAnswer').addEventListener('submit', handleTypeAnswer);

  function syncModeButtons(){
    document.getElementById('modeChoice').classList.toggle('active', mode === 'choice');
    document.getElementById('modeType').classList.toggle('active', mode === 'type');
  }
  function setMode(next){
    mode = next;
    saveMode();
    syncModeButtons();
    renderAnswerUI();
  }
  document.getElementById('modeChoice').addEventListener('click', function(){ setMode('choice'); });
  document.getElementById('modeType').addEventListener('click', function(){ setMode('type'); });

  // Bina/Emsile usulü tam çekim tablosu: mevcut fiilin 14 sîgasını tek seferde,
  // geleneksel sarf tablosu düzeninde (satır: gaib/gaibe/muhatab/muhataba/mütekellim,
  // sütun: müfred/tesniye/cemi) gösterir — ilerlemeden bağımsız, sadece referans amaçlı.
  var BINA_ROWS = [
    { label:'الغائب',   mufrad:'howa', tathniya:'huma_m',   jam:'hum' },
    { label:'الغائبة',  mufrad:'hiya', tathniya:'huma_f',   jam:'hunna' },
    { label:'المخاطب',  mufrad:'anta', tathniya:'antuma_m', jam:'antum' },
    { label:'المخاطبة', mufrad:'anti', tathniya:'antuma_f', jam:'antunna' },
    { label:'المتكلم',  mufrad:'ana',  tathniya:null,        jam:'nahnu' }
  ];

  function renderBinaTable(v){
    var table = document.getElementById('binaTable');
    table.innerHTML = '';
    var thead = document.createElement('thead');
    thead.innerHTML = '<tr><th></th><th>مفرد</th><th>تثنية</th><th>جمع</th></tr>';
    table.appendChild(thead);

    var tbody = document.createElement('tbody');
    BINA_ROWS.forEach(function(row){
      var tr = document.createElement('tr');
      var mufradForm = v.forms[row.mufrad];
      var jamForm = v.forms[row.jam];
      var tathniyaCell = row.tathniya
        ? '<td dir="rtl" lang="ar">' + v.forms[row.tathniya] + '</td>'
        : '<td class="empty">—</td>';
      tr.innerHTML =
        '<th>' + row.label + '</th>' +
        '<td dir="rtl" lang="ar">' + mufradForm + '</td>' +
        tathniyaCell +
        '<td dir="rtl" lang="ar">' + jamForm + '</td>';
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
  }

  function openBinaTable(){
    var v = verbs[current.vi];
    document.getElementById('binaVerbWord').textContent = v.word;
    document.getElementById('binaVerbMeaning').textContent = v.meaning;
    renderBinaTable(v);
    document.getElementById('binaOverlay').classList.add('open');
    document.getElementById('binaClose').focus();
  }
  function closeBinaTable(){
    document.getElementById('binaOverlay').classList.remove('open');
    document.getElementById('binaToggle').focus();
  }
  document.getElementById('binaToggle').addEventListener('click', openBinaTable);
  document.getElementById('binaClose').addEventListener('click', closeBinaTable);
  document.getElementById('binaOverlay').addEventListener('click', function(e){
    if(e.target === this) closeBinaTable();
  });

  function openBadges(){
    renderBadgeGrid();
    document.getElementById('badgesOverlay').classList.add('open');
    document.getElementById('badgesClose').focus();
  }
  function closeBadges(){
    document.getElementById('badgesOverlay').classList.remove('open');
    document.getElementById('badgesToggle').focus();
  }
  document.getElementById('badgesToggle').addEventListener('click', openBadges);
  document.getElementById('badgesClose').addEventListener('click', closeBadges);
  document.getElementById('badgesOverlay').addEventListener('click', function(e){
    if(e.target === this) closeBadges();
  });

  document.addEventListener('keydown', function(e){
    if(e.key !== 'Escape') return;
    if(document.getElementById('binaOverlay').classList.contains('open')) closeBinaTable();
    if(document.getElementById('badgesOverlay').classList.contains('open')) closeBadges();
  });

  syncModeButtons();
  renderRound();

  if('serviceWorker' in navigator){
    window.addEventListener('load', function(){
      navigator.serviceWorker.register('sw.js').catch(function(){});
    });
  }
})();
