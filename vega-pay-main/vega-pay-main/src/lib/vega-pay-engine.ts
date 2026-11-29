// @ts-nocheck
import { DENOMS, NOTE_COLOR, BREAK_MAP, QUESTION_BANK, FILTER_RANGES, FILTER_LABELS, EVERYDAY, ADMIN_USER, ADMIN_PASS } from "@/data/vega-pay";
import { mapUser, supabaseClient } from "@/lib/supabase-client";

// This module is imported only after hydration because it uses browser APIs.
const document: any = globalThis.document;
const window: any = globalThis.window;
let initialized = false;

  /* ================= App state (data itself lives in Supabase) ================= */
  let currentUser: any = null;
  let isAdminSession = false;
  let adminUsersCache: any[] = [];
  let otherUsersCache: any[] = [];
  let activityLog: any[] = [];

  /* ================= Preferences: animations + sound ================= */
  const prefs = { anim: true, sound: true };
  function loadPrefs(){
    try{
      const a = localStorage.getItem('vbanking_pref_anim'), s = localStorage.getItem('vbanking_pref_sound');
      if(a !== null) prefs.anim = a === '1';
      if(s !== null) prefs.sound = s === '1';
    }catch(e){}
    applyPrefs();
  }
  function applyPrefs(){
    document.body.classList.toggle('anim-off', !prefs.anim);
    document.getElementById('animToggle').classList.toggle('on', prefs.anim);
    document.getElementById('soundToggle').classList.toggle('on', prefs.sound);
  }
  function toggleAnimPref(){ prefs.anim = !prefs.anim; try{ localStorage.setItem('vbanking_pref_anim', prefs.anim?'1':'0'); }catch(e){} applyPrefs(); }
  function toggleSoundPref(){
    prefs.sound = !prefs.sound;
    try{ localStorage.setItem('vbanking_pref_sound', prefs.sound?'1':'0'); }catch(e){}
    applyPrefs();
    if(prefs.sound) playSuccessSound();
  }
  function toggleSettings(e: any){ e.stopPropagation(); document.getElementById('settingsPop').classList.toggle('open'); }

  /* ---- Success chime, synthesised with the Web Audio API (no audio file needed) ---- */
  let audioCtx: any = null;
  function playSuccessSound(){
    if(!prefs.sound) return;
    try{
      const AC = window.AudioContext || window.webkitAudioContext;
      if(!AC) return;
      if(!audioCtx) audioCtx = new AC();
      if(audioCtx.state === 'suspended') audioCtx.resume();
      const t0 = audioCtx.currentTime + 0.02;
      // A rising "coin then chime" figure: G5, B5, D6, G6 with a soft shimmer on the last note
      const notes = [
        {f:784.0,  t:0.00, d:0.22, v:0.18},
        {f:987.8,  t:0.09, d:0.24, v:0.18},
        {f:1174.7, t:0.18, d:0.28, v:0.18},
        {f:1568.0, t:0.30, d:0.80, v:0.20}
      ];
      notes.forEach(n=>{
        [[1,'triangle',1],[2,'sine',0.35]].forEach(([mult,type,amp])=>{
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = type;
          osc.frequency.value = n.f * mult;
          const start = t0 + n.t;
          gain.gain.setValueAtTime(0.0001, start);
          gain.gain.exponentialRampToValueAtTime(n.v * amp, start + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, start + n.d);
          osc.connect(gain); gain.connect(audioCtx.destination);
          osc.start(start); osc.stop(start + n.d + 0.05);
        });
      });
    }catch(e){ /* sound is a nicety; never block a payment on it */ }
  }

  /* ================= Row <-> app object mapping ================= */
  function rowToTxnHtml(t: any){
    const isCredit = t.type==='credit';
    const iconPath = isCredit ? 'M7 17L17 7M17 17V7H7' : 'M17 7L7 17M7 7v10h10';
    const tsLabel = new Date(t.created_at).toLocaleString('en-IN');
    const isVega = t.description.startsWith('[VEGA]');
    const cleanDesc = t.description.replace(/^\[VEGA\]\s*|^\[BANK\]\s*/, '');
    const badge = isVega ? '<span class="chan-badge chan-vega">VegaPay</span>' : '<span class="chan-badge chan-bank">Bank</span>';
    return `<div class="txn-row">
      <div class="txn-dot ${isCredit?'credit':'debit'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="${iconPath}"/></svg></div>
      <div class="txn-info"><div class="name">${escapeHtml(cleanDesc)}${badge}</div><div class="date">${tsLabel}</div></div>
      <div class="txn-amt ${isCredit?'credit':'debit'}">${isCredit?'+':'-'}${fmt(t.amount)}</div>
    </div>`;
  }

  /* ================= Local helpers ================= */
  function getCurrentUser(){ return currentUser; }
  function escapeHtml(s: any){ return String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
  function fmt(n: any){ return '₹' + Number(n).toLocaleString('en-IN', {minimumFractionDigits:2, maximumFractionDigits:2}); }
  function toast(msg: any){ const t=document.getElementById('toast'); t.textContent=msg; t.classList.add('show'); clearTimeout(t._timer); t._timer=setTimeout(()=>t.classList.remove('show'), 2400); }

  function loadActivityLog(){ try{ activityLog = JSON.parse(localStorage.getItem('vbanking_admin_log')||'[]'); }catch(e){ activityLog=[]; } }
  function saveActivityLog(){ try{ localStorage.setItem('vbanking_admin_log', JSON.stringify(activityLog)); }catch(e){} }
  function logAction(desc: any){ activityLog.unshift({ts:new Date().toLocaleString('en-IN'), desc}); if(activityLog.length>15) activityLog.length=15; saveActivityLog(); }

  function saveSession(){ if(currentUser){ try{ localStorage.setItem('vbanking_session_uid', String(currentUser.id)); }catch(e){} } }
  function clearSession(){ try{ localStorage.removeItem('vbanking_session_uid'); }catch(e){} }
  async function restoreSession(){
    let uid = null;
    try{ uid = localStorage.getItem('vbanking_session_uid'); }catch(e){}
    if(!uid) return false;
    const { data, error } = await supabaseClient.from('users').select('*').eq('id', uid).maybeSingle();
    if(error || !data){ clearSession(); return false; }
    currentUser = mapUser(data);
    return true;
  }

  /* ================= Screen routing ================= */
  function showScreen(name: any){
    ['view-auth','view-forgot','view-admin-login','view-admin-panel'].forEach(id=>{
      document.getElementById(id).classList.toggle('active', id==='view-'+name);
    });
    const dashboardNames = ['home','vega','send-pick','send','normal-send','load','history','everyday','manual'];
    const inDashboard = dashboardNames.includes(name);
    document.getElementById('appShell').classList.toggle('shown', inDashboard);
    document.getElementById('bottomTabsShell').style.display = inDashboard ? '' : 'none';
    if(inDashboard){
      document.querySelectorAll('#appShell .view').forEach(v=>v.classList.remove('active'));
      document.getElementById('view-'+name).classList.add('active');
    }
    window.scrollTo(0,0);
  }
  function setActiveNav(name: any){
    document.querySelectorAll('.side-link').forEach(l=>l.classList.remove('active'));
    document.querySelectorAll('[data-nav="'+name+'"]').forEach(l=>l.classList.add('active'));
  }
  function goHome(){ setActiveNav('home'); renderHomeTxns(); showScreen('home'); }
  function goVega(){ renderNotesGrid(); renderMyIdCard(); showScreen('vega'); }
  function goHistory(){ setActiveNav('history'); renderHistory(); showScreen('history'); }
  function openManual(){ setActiveNav('manual'); showScreen('manual'); }

  /* ================= Everyday services ================= */
  let everydayKey: any = null, everydayCatKey: any = null;
  function openEveryday(key: any){
    everydayKey = key; everydayCatKey = null;
    setActiveNav(key==='bills' ? 'bills' : 'home');
    renderEveryday();
    showScreen('everyday');
  }
  function renderEveryday(){
    const svc = EVERYDAY[everydayKey];
    const list = document.getElementById('everydayList');
    const chevron = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>';
    if(!everydayCatKey){
      document.getElementById('everydayTitle').textContent = svc.title;
      document.getElementById('everydayPrompt').textContent = svc.prompt;
      list.innerHTML = svc.categories.map((c,i)=>`
        <button class="pick-row" style="animation-delay:${i*0.05}s" onclick="pickEverydayCat('${c.key}')">
          <div><div>${escapeHtml(c.label)}</div><div class="pick-sub">${escapeHtml(c.sub)}</div></div>${chevron}
        </button>`).join('');
    } else {
      const cat = svc.categories.find(c=>c.key===everydayCatKey);
      document.getElementById('everydayTitle').textContent = cat.label;
      document.getElementById('everydayPrompt').textContent = cat.prompt;
      list.innerHTML = cat.providers.map((p,i)=>`
        <button class="pick-row" style="animation-delay:${i*0.05}s" onclick="openProvider(${i})">
          <div>${escapeHtml(p.name)}</div>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M8 7h9v9"/></svg>
        </button>`).join('');
    }
  }
  function pickEverydayCat(key: any){
    const svc = EVERYDAY[everydayKey];
    const cat = svc.categories.find(c=>c.key===key);
    if(cat.providers.length === 1){
      // Only one provider (e.g. IRCTC): go straight there
      goToProvider(cat.providers[0]);
      return;
    }
    everydayCatKey = key;
    renderEveryday();
  }
  function openProvider(i: any){
    const svc = EVERYDAY[everydayKey];
    const cat = svc.categories.find(c=>c.key===everydayCatKey);
    goToProvider(cat.providers[i]);
  }
  function goToProvider(p: any){
    toast('Opening ' + p.name + '…');
    window.open(p.url, '_blank', 'noopener,noreferrer');
  }
  function everydayBack(){
    if(everydayCatKey){ everydayCatKey = null; renderEveryday(); }
    else { goHome(); }
  }

  /* ================= Auth ================= */
  function populateQuestionSelects(){
    const q1 = document.getElementById('signupQ1'), q2 = document.getElementById('signupQ2');
    q1.innerHTML = QUESTION_BANK.map(q=>`<option value="${escapeHtml(q)}">${escapeHtml(q)}</option>`).join('');
    q2.innerHTML = QUESTION_BANK.map(q=>`<option value="${escapeHtml(q)}">${escapeHtml(q)}</option>`).join('');
    q2.selectedIndex = 1;
  }
  function switchAuthTab(tab: any){
    document.getElementById('tabLogin').classList.toggle('active', tab==='login');
    document.getElementById('tabSignup').classList.toggle('active', tab==='signup');
    document.getElementById('loginForm2').classList.toggle('active-form', tab==='login');
    document.getElementById('signupForm').classList.toggle('active-form', tab==='signup');
    document.getElementById('loginError').classList.remove('show');
    document.getElementById('signupError').classList.remove('show');
  }
  function showAuthError(id: any, msg: any){ const el=document.getElementById(id); el.textContent=msg; el.classList.add('show'); }

  async function handleLogin(e: any){
    e.preventDefault();
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    const { data, error } = await supabaseClient.from('users').select('*').ilike('username', username).eq('password', password).maybeSingle();
    if(error){ showAuthError('loginError','Connection error — check your Supabase setup'); return; }
    if(!data){ showAuthError('loginError','Invalid username or password'); return; }
    document.getElementById('loginError').classList.remove('show');
    currentUser = mapUser(data);
    saveSession();
    logAction(`${currentUser.name} logged in`);
    enterDashboard();
  }

  async function handleSignup(e: any){
    e.preventDefault();
    const name = document.getElementById('signupName').value.trim();
    const username = document.getElementById('signupUsername').value.trim();
    const password = document.getElementById('signupPassword').value;
    const password2 = document.getElementById('signupPassword2').value;
    const q1 = document.getElementById('signupQ1').value, a1 = document.getElementById('signupA1').value.trim();
    const q2 = document.getElementById('signupQ2').value, a2 = document.getElementById('signupA2').value.trim();
    if(!name || !username || !password || !password2 || !a1 || !a2){ showAuthError('signupError','Please fill in every field'); return; }
    if(password !== password2){ showAuthError('signupError','Passwords do not match'); return; }
    if(q1 === q2){ showAuthError('signupError','Please choose two different security questions'); return; }

    const { data: existing, error: checkErr } = await supabaseClient.from('users').select('id').ilike('username', username);
    if(checkErr){ showAuthError('signupError','Connection error — check your Supabase setup'); return; }
    if(existing && existing.length){ showAuthError('signupError','That username is already taken'); return; }

    const newRow = {
      name, username, password, balance:500,
      vega_notes:{}, vega_id: username.toLowerCase()+'@vegapay', vega_id_active:true, vega_pin:null,
      security_questions:[{q:q1,a:a1.toLowerCase()},{q:q2,a:a2.toLowerCase()}]
    };
    const { data: inserted, error: insErr } = await supabaseClient.from('users').insert(newRow).select().single();
    if(insErr || !inserted){ showAuthError('signupError','Could not create account — check your Supabase setup'); return; }
    document.getElementById('signupError').classList.remove('show');
    currentUser = mapUser(inserted);
    saveSession();
    logAction(`New account created: ${name} (@${username}) — ₹500 cashback applied`);
    toast('Account created — ₹500 cashback added!');
    enterDashboard();
  }

  function enterDashboard(){
    isAdminSession = false;
    homeHidden = true; vegaHidden = true;
    document.getElementById('greetName').textContent = currentUser.name.split(' ')[0] || currentUser.name;
    document.getElementById('avatarInitial').textContent = (currentUser.name[0]||'?').toUpperCase();
    refreshHomeBalance();
    goHome();
  }
  function logout(){
    logAction(`${currentUser ? currentUser.name : 'User'} logged out`);
    currentUser = null;
    clearSession();
    document.getElementById('loginUsername').value=''; document.getElementById('loginPassword').value='';
    switchAuthTab('login');
    showScreen('auth');
  }

  /* ================= Forgot password ================= */
  let fpUser: any = null;
  function goForgotPassword(){
    fpUser = null;
    document.getElementById('fpUsername').value='';
    document.getElementById('fpA1').value=''; document.getElementById('fpA2').value='';
    document.getElementById('fpNewPass').value=''; document.getElementById('fpNewPass2').value='';
    ['fpError1','fpError2','fpError3'].forEach(id=>document.getElementById(id).classList.remove('show'));
    document.getElementById('fpStage1').classList.add('active-stage');
    document.getElementById('fpStage2').classList.remove('active-stage');
    document.getElementById('fpStage3').classList.remove('active-stage');
    showScreen('forgot');
  }
  async function handleForgotStage1(){
    const username = document.getElementById('fpUsername').value.trim();
    const { data, error } = await supabaseClient.from('users').select('*').ilike('username', username).maybeSingle();
    if(error || !data){ showAuthError('fpError1','No account found with that username'); return; }
    const u = mapUser(data);
    if(!u.securityQuestions || u.securityQuestions.length < 2){ showAuthError('fpError1','No recovery info on file for this account. Contact admin.'); return; }
    document.getElementById('fpError1').classList.remove('show');
    fpUser = u;
    document.getElementById('fpQ1text').textContent = u.securityQuestions[0].q;
    document.getElementById('fpQ2text').textContent = u.securityQuestions[1].q;
    document.getElementById('fpStage1').classList.remove('active-stage');
    document.getElementById('fpStage2').classList.add('active-stage');
  }
  function handleForgotStage2(){
    const a1 = document.getElementById('fpA1').value.trim().toLowerCase();
    const a2 = document.getElementById('fpA2').value.trim().toLowerCase();
    if(a1 !== fpUser.securityQuestions[0].a || a2 !== fpUser.securityQuestions[1].a){
      showAuthError('fpError2','One or both answers are incorrect'); return;
    }
    document.getElementById('fpError2').classList.remove('show');
    document.getElementById('fpStage2').classList.remove('active-stage');
    document.getElementById('fpStage3').classList.add('active-stage');
  }
  async function handleForgotStage3(){
    const p1 = document.getElementById('fpNewPass').value, p2 = document.getElementById('fpNewPass2').value;
    if(!p1 || p1 !== p2){ showAuthError('fpError3','Passwords do not match'); return; }
    const { error } = await supabaseClient.from('users').update({ password: p1 }).eq('id', fpUser.id);
    if(error){ showAuthError('fpError3','Could not reset password — try again'); return; }
    logAction(`${fpUser.name} reset their password via security questions`);
    toast('Password reset — you can log in now');
    switchAuthTab('login');
    showScreen('auth');
  }

  /* ================= Admin ================= */
  function handleAdminLogin(e: any){
    e.preventDefault();
    const u = document.getElementById('adminUsername').value.trim();
    const p = document.getElementById('adminPassword').value;
    if(u===ADMIN_USER && p===ADMIN_PASS){
      document.getElementById('adminError').classList.remove('show');
      isAdminSession = true;
      logAction('Admin logged in');
      renderAdminPanel();
      showScreen('admin-panel');
    } else { showAuthError('adminError','Invalid admin credentials'); }
  }
  function adminLogout(){
    logAction('Admin logged out');
    isAdminSession = false;
    document.getElementById('adminUsername').value=''; document.getElementById('adminPassword').value='';
    showScreen('auth');
  }
  async function renderAdminPanel(){
    const tbody = document.getElementById('adminUsersBody');
    const { data, error } = await supabaseClient.from('users').select('*').order('id');
    if(error){ tbody.innerHTML = '<tr><td colspan="4">Could not load users — check your Supabase setup</td></tr>'; return; }
    adminUsersCache = data.map(mapUser);
    tbody.innerHTML = '';
    adminUsersCache.forEach(u=>{
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${escapeHtml(u.name)}</td><td>@${escapeHtml(u.username)}</td>
        <td><input type="number" class="admin-balance-input" id="bal-${u.id}" value="${u.balance}" step="0.01"></td>
        <td><button class="admin-mini-btn" onclick="saveBalance(${u.id})">Save</button><button class="admin-mini-btn danger" onclick="deleteUser(${u.id})">Delete</button></td>`;
      tbody.appendChild(tr);
    });
    const log = document.getElementById('adminLog');
    log.innerHTML = activityLog.length ? activityLog.map(l=>`<div class="log-row"><span class="log-time">${l.ts}</span><span>${escapeHtml(l.desc)}</span></div>`).join('') : '<p style="color:var(--ink-400); font-size:13px;">No activity yet.</p>';
  }
  async function saveBalance(id: any){
    const input = document.getElementById('bal-'+id);
    const val = Number(input.value);
    if(isNaN(val) || val<0){ toast('Enter a valid balance'); return; }
    const { error } = await supabaseClient.from('users').update({ balance: val }).eq('id', id);
    if(error){ toast('Could not update balance'); return; }
    const u = adminUsersCache.find(x=>x.id===id);
    logAction(`Admin updated balance for ${u?u.name:id} to ${fmt(val)}`);
    toast('Balance updated');
    renderAdminPanel();
  }
  async function deleteUser(id: any){
    const u = adminUsersCache.find(x=>x.id===id);
    if(!u) return;
    if(!confirm(`Delete ${u.name}'s account? This cannot be undone.`)) return;
    const { error } = await supabaseClient.from('users').delete().eq('id', id);
    if(error){ toast('Could not delete user'); return; }
    logAction(`Admin deleted account: ${u.name} (@${u.username})`);
    toast('User deleted');
    renderAdminPanel();
  }
  async function handleAdminAddUser(e: any){
    e.preventDefault();
    const name = document.getElementById('newUserName').value.trim();
    const username = document.getElementById('newUserUsername').value.trim();
    const password = document.getElementById('newUserPassword').value;
    const balance = Number(document.getElementById('newUserBalance').value) || 0;
    if(!name || !username || !password){ toast('Fill in every field'); return; }
    const { data: existing } = await supabaseClient.from('users').select('id').ilike('username', username);
    if(existing && existing.length){ toast('Username already exists'); return; }
    const { error } = await supabaseClient.from('users').insert({
      name, username, password, balance, vega_notes:{}, vega_id: username.toLowerCase()+'@vegapay', vega_id_active:true, vega_pin:null, security_questions:null
    });
    if(error){ toast('Could not add user'); return; }
    logAction(`Admin added user: ${name} (@${username}) with ${fmt(balance)}`);
    toast('User added');
    document.getElementById('adminAddForm').reset();
    renderAdminPanel();
  }

  /* ================= Home balance & recent txns ================= */
  let homeHidden = true;
  function refreshHomeBalance(){ document.getElementById('homeBalanceText').textContent = homeHidden ? '••••••' : fmt(currentUser?currentUser.balance:0); }
  function toggleHomeBalance(){ homeHidden = !homeHidden; refreshHomeBalance(); }
  async function renderHomeTxns(){
    const wrap = document.getElementById('homeTxnList');
    if(!currentUser) return;
    const { data, error } = await supabaseClient.from('transactions').select('*').eq('user_id', currentUser.id).order('created_at', {ascending:false}).limit(3);
    if(error || !data || !data.length){ wrap.innerHTML = '<p class="txn-empty">No transactions yet — try sending or loading VegaPay.</p>'; return; }
    wrap.innerHTML = data.map(rowToTxnHtml).join('');
  }

  /* ================= VegaPay wallet ================= */
  let vegaHidden = true;
  function calcBalance(notes: any){ return DENOMS.reduce((s,d)=> s + d*(notes[d]||0), 0); }
  function refreshVegaBalance(){ const bal=calcBalance(currentUser.vegaNotes); document.getElementById('vegaBalanceText').textContent = vegaHidden ? '••••••' : fmt(bal); }
  function toggleVegaBalance(){ vegaHidden = !vegaHidden; refreshVegaBalance(); }
  function toggleNotesPanel(){ document.getElementById('notesPanel').classList.toggle('open'); }
  function renderNotesGrid(){
    refreshVegaBalance();
    const grid = document.getElementById('notesGrid');
    grid.innerHTML = '';
    DENOMS.forEach(d=>{
      const count = currentUser.vegaNotes[d]||0;
      const chip = document.createElement('div');
      chip.className='note-chip'; chip.style.background=NOTE_COLOR[d];
      chip.innerHTML = `<span class="badge">×${count}</span><div class="amt">₹${d}</div>`;
      grid.appendChild(chip);
    });
  }

  /* ---- QR pattern generator (visual only, not a real scannable code) ---- */
  function qrPattern(seedStr: any){
    let hash = 0;
    for(let i=0;i<seedStr.length;i++){ hash = (hash*31 + seedStr.charCodeAt(i)) >>> 0; }
    const cells = [];
    for(let i=0;i<25;i++){ hash = (Math.imul(hash,1103515245) + 12345) >>> 0; cells.push((hash>>>16) % 2 === 0); }
    return cells;
  }
  function qrGridHtml(seedStr: any){
    return qrPattern(seedStr).map(c=>`<div style="background:${c?'var(--vega-600)':'transparent'}"></div>`).join('');
  }

  /* ---- Vega ID management ---- */
  function renderMyIdCard(){
    document.getElementById('myQrGrid').innerHTML = qrGridHtml(currentUser.vegaId);
    document.getElementById('myVegaIdText').textContent = currentUser.vegaId;
    document.getElementById('myVegaIdStatus').textContent = currentUser.vegaIdActive ? 'Active — others can pay you using this ID' : 'Inactive — this ID cannot receive payments right now';
    document.getElementById('vegaIdToggle').classList.toggle('on', currentUser.vegaIdActive);
    document.getElementById('idEditRow').classList.remove('open');
    document.getElementById('idAvailMsg').textContent = '';
  }
  async function toggleVegaIdActive(){
    const newVal = !currentUser.vegaIdActive;
    const { error } = await supabaseClient.from('users').update({ vega_id_active: newVal }).eq('id', currentUser.id);
    if(error){ toast('Could not update — try again'); return; }
    currentUser.vegaIdActive = newVal;
    logAction(`${currentUser.name} set their Vega ID to ${newVal?'active':'inactive'}`);
    renderMyIdCard();
  }
  function toggleIdEdit(){
    const row = document.getElementById('idEditRow');
    row.classList.toggle('open');
    document.getElementById('idEditInput').value = currentUser.vegaId;
    document.getElementById('idAvailMsg').textContent = '';
  }
  async function checkIdAvailability(){
    const val = document.getElementById('idEditInput').value.trim().toLowerCase();
    const msg = document.getElementById('idAvailMsg');
    if(!val){ msg.textContent='Enter an ID to check'; msg.className='id-avail-msg bad'; return; }
    const { data, error } = await supabaseClient.from('users').select('id').ilike('vega_id', val).neq('id', currentUser.id);
    if(error){ msg.textContent='Could not check — try again'; msg.className='id-avail-msg bad'; return; }
    if(data && data.length){ msg.textContent='Already taken — try another'; msg.className='id-avail-msg bad'; }
    else { msg.textContent='Available'; msg.className='id-avail-msg ok'; }
  }
  async function saveVegaId(){
    const val = document.getElementById('idEditInput').value.trim().toLowerCase();
    if(!val){ toast('Enter a Vega ID'); return; }
    const { data: taken } = await supabaseClient.from('users').select('id').ilike('vega_id', val).neq('id', currentUser.id);
    if(taken && taken.length){ toast('That Vega ID is already taken'); return; }
    const { error } = await supabaseClient.from('users').update({ vega_id: val }).eq('id', currentUser.id);
    if(error){ toast('Could not update — try again'); return; }
    currentUser.vegaId = val;
    logAction(`${currentUser.name} updated their Vega ID to ${val}`);
    toast('Vega ID updated');
    renderMyIdCard();
  }

  /* ================= Recipient picking ================= */
  let sendRecipientId: any = null;
  let sendPickMode = 'vega';
  async function openSendPick(defaultTab: any, mode: any){
    sendPickMode = mode || 'vega';
    switchRecipientTab(defaultTab);
    document.getElementById('userPickList').innerHTML = '<p class="txn-empty">Loading…</p>';
    document.getElementById('qrPickGrid').innerHTML = '';
    showScreen('send-pick');
    const { data, error } = await supabaseClient.from('users').select('*').neq('id', currentUser.id);
    otherUsersCache = (error || !data) ? [] : data.map(mapUser);
    renderUserPickList();
    renderQrPickGrid();
    document.getElementById('vegaidLookupInput').value = '';
    document.getElementById('vegaidLookupResult').classList.remove('show');
  }
  function switchRecipientTab(tab: any){
    document.getElementById('rtabUsername').classList.toggle('active', tab==='username');
    document.getElementById('rtabQr').classList.toggle('active', tab==='qr');
    document.getElementById('rtabVegaid').classList.toggle('active', tab==='vegaid');
    document.getElementById('paneUsername').classList.toggle('active', tab==='username');
    document.getElementById('paneQr').classList.toggle('active', tab==='qr');
    document.getElementById('paneVegaid').classList.toggle('active', tab==='vegaid');
  }
  function renderUserPickList(){
    const wrap = document.getElementById('userPickList');
    wrap.innerHTML = otherUsersCache.length ? otherUsersCache.map(u=>`
      <div class="user-pick-row" onclick="pickRecipient(${u.id})">
        <div class="user-pick-avatar">${(u.name[0]||'?').toUpperCase()}</div>
        <div><div>${escapeHtml(u.name)}</div><div class="uname">@${escapeHtml(u.username)}</div></div>
      </div>`).join('') : '<p class="txn-empty">No other users yet.</p>';
  }
  function renderQrPickGrid(){
    const wrap = document.getElementById('qrPickGrid');
    wrap.innerHTML = otherUsersCache.length ? otherUsersCache.map(u=>`
      <button class="qr-tile" onclick="pickRecipient(${u.id})">
        <div class="qr-grid">${qrGridHtml(u.vegaId)}</div>
        <span>${escapeHtml(u.name)}</span>
      </button>`).join('') : '<p class="txn-empty">No other users yet.</p>';
  }
  async function lookupVegaId(){
    const val = document.getElementById('vegaidLookupInput').value.trim().toLowerCase();
    const result = document.getElementById('vegaidLookupResult');
    if(!val){ toast('Enter a Vega ID'); return; }
    const { data, error } = await supabaseClient.from('users').select('*').ilike('vega_id', val).eq('vega_id_active', true).neq('id', currentUser.id).maybeSingle();
    if(error || !data){
      result.classList.add('show');
      result.innerHTML = `<span style="color:var(--debit); font-size:13.5px;">No active Vega ID found for "${escapeHtml(val)}"</span>`;
      return;
    }
    const found = mapUser(data);
    if(!otherUsersCache.some(u=>u.id===found.id)) otherUsersCache.push(found);
    result.classList.add('show');
    result.innerHTML = `<span>${escapeHtml(found.name)} — ${escapeHtml(found.vegaId)}</span><button class="id-mini-btn primary" onclick="pickRecipient(${found.id})">Send here</button>`;
  }
  function pickRecipient(id: any){
    sendRecipientId = id;
    const recipient = otherUsersCache.find(u=>u.id===id);
    if(sendPickMode === 'bank'){
      document.getElementById('normalSendToName').textContent = 'To: ' + (recipient?recipient.name:'—');
      openNormalSend();
    } else {
      document.getElementById('sendToName').textContent = 'To: ' + (recipient?recipient.name:'—');
      openSend();
    }
  }

  /* ================= Send flow (VegaPay) ================= */
  let sendMode = 'manual';
  let selected: Record<number, number> = {};
  let sendTarget = 100;
  function openSend(){
    selected = {};
    sendTarget = Number(document.getElementById('sendAmount').value) || 100;
    document.getElementById('sendSuccess').classList.remove('show');
    document.getElementById('sendFormArea').style.display = 'block';
    hidePinPanels();
    setSendMode('manual');
    showScreen('send');
  }
  function setSendMode(mode: any){
    sendMode = mode;
    document.getElementById('modeManualTab').classList.toggle('active', mode==='manual');
    document.getElementById('modeAutoTab').classList.toggle('active', mode==='auto');
    document.getElementById('sendNotesGrid').style.display = mode==='manual' ? 'grid' : 'none';
    document.getElementById('remainingBar').style.display = mode==='manual' ? 'flex' : 'none';
    document.getElementById('autoResultArea').style.display = mode==='auto' ? 'block' : 'none';
    selected = {};
    hideBreakSuggest(); hidePinPanels();
    if(mode==='auto'){ runAutoSelect(); } else { renderSendNotes(); }
  }
  function onSendAmountChange(){
    sendTarget = Number(document.getElementById('sendAmount').value) || 0;
    selected = {}; hideBreakSuggest(); hidePinPanels();
    if(sendMode==='manual'){ renderSendNotes(); } else { runAutoSelect(); }
  }
  function myNotes(){ return currentUser.vegaNotes; }
  function remaining(){ const used = DENOMS.reduce((s,d)=> s + d*(selected[d]||0), 0); return sendTarget - used; }
  function availableCount(d: any){ return (myNotes()[d]||0) - (selected[d]||0); }
  function canMakeExact(target: any, notesMap: any){
    const denoms = DENOMS.filter(d=> (notesMap[d]||0) > 0);
    function rec(i, rem){
      if(rem===0) return true;
      if(i>=denoms.length || rem<0) return false;
      const d = denoms[i], maxUse = notesMap[d]||0;
      for(let use=0; use<=maxUse; use++){ if(rec(i+1, rem - d*use)) return true; }
      return false;
    }
    return rec(0, target);
  }
  function renderSendNotes(){
    const grid = document.getElementById('sendNotesGrid');
    grid.innerHTML = '';
    const rem = remaining();
    document.getElementById('remainingVal').textContent = fmt(rem < 0 ? 0 : rem);
    DENOMS.forEach(d=>{
      const avail = availableCount(d);
      const usable = avail > 0 && d <= rem;
      const el = document.createElement('div');
      el.className = 'send-note' + (usable ? ' usable' : ' disabled');
      el.style.background = NOTE_COLOR[d];
      el.innerHTML = `<div class="amt">₹${d}</div><div class="avail">${avail} left${selected[d] ? ' · ' + selected[d] + ' used' : ''}</div>`;
      if(usable){ el.onclick = ()=> pickNote(d); }
      grid.appendChild(el);
    });
    document.getElementById('sendConfirmBtn').disabled = rem !== 0;
    hidePinPanels();
    if(rem > 0){
      const avail = {}; DENOMS.forEach(d=> avail[d] = availableCount(d));
      if(!canMakeExact(rem, avail)){
        const biggerAvail = DENOMS.filter(d=> avail[d] > 0 && d > rem);
        const target = biggerAvail.length ? Math.min(...biggerAvail) : DENOMS.find(d=> avail[d] > 0);
        if(target){ showBreakSuggest(rem, target); } else { hideBreakSuggest(); }
      } else { hideBreakSuggest(); }
    } else { hideBreakSuggest(); }
  }
  function pickNote(d: any){ selected[d] = (selected[d]||0) + 1; renderSendNotes(); }
  function showBreakSuggest(rem: any, denom: any){
    document.getElementById('breakMsg').textContent = `No exact match for ${fmt(rem)} with your current notes. Break a ₹${denom} note into smaller ones?`;
    document.getElementById('breakSuggest').dataset.denom = denom;
    document.getElementById('breakSuggest').classList.add('show');
  }
  function hideBreakSuggest(){ document.getElementById('breakSuggest').classList.remove('show'); }
  function acceptBreak(){
    const denom = Number(document.getElementById('breakSuggest').dataset.denom);
    const notes = myNotes();
    notes[denom] -= 1;
    BREAK_MAP[denom].forEach(([sd,cnt])=>{ notes[sd] = (notes[sd]||0) + cnt; });
    toast(`Broke a ₹${denom} note`);
    if(sendMode==='manual'){ renderSendNotes(); } else { runAutoSelect(); }
  }
  function resetSend(){ selected = {}; hideBreakSuggest(); hidePinPanels(); if(sendMode==='auto'){ runAutoSelect(); } else { renderSendNotes(); } }
  function findExactCombo(target: any, notesMap: any){
    const denoms = DENOMS.filter(d=> (notesMap[d]||0) > 0);
    let found = null;
    function rec(i, rem, chosen){
      if(found) return;
      if(rem===0){ found = {...chosen}; return; }
      if(i>=denoms.length || rem<0) return;
      const d = denoms[i], maxUse = notesMap[d]||0;
      for(let use=maxUse; use>=0; use--){ chosen[d]=use; rec(i+1, rem-d*use, chosen); if(found) return; }
      delete chosen[d];
    }
    rec(0, target, {});
    return found;
  }
  function runAutoSelect(){
    hideBreakSuggest(); hidePinPanels();
    const target = sendTarget;
    const notesMap = myNotes();
    const combo = findExactCombo(target, notesMap);
    const grid = document.getElementById('autoNotesGrid');
    grid.innerHTML = '';
    if(combo){
      selected = combo;
      DENOMS.forEach(d=>{
        if(combo[d] > 0){
          const chip = document.createElement('div');
          chip.className='note-chip'; chip.style.background=NOTE_COLOR[d];
          chip.innerHTML = `<span class="badge">×${combo[d]}</span><div class="amt">₹${d}</div>`;
          grid.appendChild(chip);
        }
      });
      document.getElementById('sendConfirmBtn').disabled = false;
    } else {
      selected = {};
      grid.innerHTML = '<p style="font-size:13px; color:var(--ink-400); grid-column:1/-1;">No exact combination found.</p>';
      document.getElementById('sendConfirmBtn').disabled = true;
      const avail = {}; DENOMS.forEach(d=> avail[d] = notesMap[d]||0);
      const biggerAvail = DENOMS.filter(d=> avail[d] > 0 && d > target);
      const bd = biggerAvail.length ? Math.min(...biggerAvail) : DENOMS.find(d=> avail[d] > 0);
      if(bd){ showBreakSuggest(target, bd); }
    }
  }

  /* ---- Vega PIN step ---- */
  function hidePinPanels(){
    document.getElementById('pinPanelCreate').classList.remove('show');
    document.getElementById('pinPanelEnter').classList.remove('show');
  }
  function beginPinStep(){
    hidePinPanels();
    if(!currentUser.vegaPin){
      document.getElementById('pinCreate1').value=''; document.getElementById('pinCreate2').value='';
      document.getElementById('pinCreateError').classList.remove('show');
      document.getElementById('pinPanelCreate').classList.add('show');
    } else {
      document.getElementById('pinEnter').value='';
      document.getElementById('pinEnterError').classList.remove('show');
      document.getElementById('pinPanelEnter').classList.add('show');
    }
  }
  async function submitPinCreate(){
    const p1 = document.getElementById('pinCreate1').value, p2 = document.getElementById('pinCreate2').value;
    if(!/^\d{4}$/.test(p1)){ showAuthError('pinCreateError','PIN must be exactly 4 digits'); return; }
    if(p1 !== p2){ showAuthError('pinCreateError','PINs do not match'); return; }
    const { error } = await supabaseClient.from('users').update({ vega_pin: p1 }).eq('id', currentUser.id);
    if(error){ showAuthError('pinCreateError','Could not save PIN — try again'); return; }
    currentUser.vegaPin = p1;
    logAction(`${currentUser.name} created their Vega PIN`);
    executeSend();
  }
  function submitPinEnter(){
    const p = document.getElementById('pinEnter').value;
    if(p !== currentUser.vegaPin){ showAuthError('pinEnterError','Incorrect Vega PIN'); return; }
    executeSend();
  }
  function celebrate(id: any){
    const el = document.getElementById(id);
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    playSuccessSound();
  }
  async function executeSend(){
    const recipient = otherUsersCache.find(u=>u.id===sendRecipientId);
    if(!recipient){ toast('Recipient not found'); return; }
    const newSenderNotes = { ...currentUser.vegaNotes };
    const newRecipientNotes = { ...recipient.vegaNotes };
    DENOMS.forEach(d=>{
      if(selected[d]){
        newSenderNotes[d] = (newSenderNotes[d]||0) - selected[d];
        newRecipientNotes[d] = (newRecipientNotes[d]||0) + selected[d];
      }
    });
    const { error: err1 } = await supabaseClient.from('users').update({ vega_notes: newSenderNotes }).eq('id', currentUser.id);
    const { error: err2 } = await supabaseClient.from('users').update({ vega_notes: newRecipientNotes }).eq('id', recipient.id);
    if(err1 || err2){ toast('Could not complete transfer — try again'); return; }
    await supabaseClient.from('transactions').insert([
      { user_id: currentUser.id, type:'debit', description:`[VEGA] Sent to ${recipient.name}`, amount: sendTarget },
      { user_id: recipient.id, type:'credit', description:`[VEGA] Received from ${currentUser.name}`, amount: sendTarget }
    ]);
    currentUser.vegaNotes = newSenderNotes;
    hidePinPanels();
    document.getElementById('sendFormArea').style.display = 'none';
    document.getElementById('sendSuccessMsg').textContent = `${fmt(sendTarget)} sent to ${recipient.name}`;
    celebrate('sendSuccess');
    setTimeout(()=>{ goVega(); }, 2000);
  }

  /* ================= Normal bank transfer (no VegaPay) ================= */
  function openNormalSend(){
    document.getElementById('normalSendAmount').value = 5;
    document.getElementById('normalSendSuccess').classList.remove('show');
    document.getElementById('normalSendFormArea').style.display = 'block';
    updateNormalSendError();
    showScreen('normal-send');
  }
  function updateNormalSendError(){
    const amt = Number(document.getElementById('normalSendAmount').value) || 0;
    const err = document.getElementById('normalSendError');
    if(amt <= 0){ err.textContent = 'Enter an amount greater than zero'; err.classList.add('show'); }
    else if(amt > currentUser.balance){ err.textContent = `Exceeds your main account balance of ${fmt(currentUser.balance)}`; err.classList.add('show'); }
    else { err.classList.remove('show'); }
  }
  async function executeNormalSend(){
    const amt = Number(document.getElementById('normalSendAmount').value) || 0;
    if(amt <= 0 || amt > currentUser.balance){ updateNormalSendError(); return; }
    const recipient = otherUsersCache.find(u=>u.id===sendRecipientId);
    if(!recipient){ toast('Recipient not found'); return; }
    const newSenderBalance = currentUser.balance - amt;
    const newRecipientBalance = recipient.balance + amt;
    const { error: err1 } = await supabaseClient.from('users').update({ balance: newSenderBalance }).eq('id', currentUser.id);
    const { error: err2 } = await supabaseClient.from('users').update({ balance: newRecipientBalance }).eq('id', recipient.id);
    if(err1 || err2){ toast('Could not complete transfer — try again'); return; }
    await supabaseClient.from('transactions').insert([
      { user_id: currentUser.id, type:'debit', description:`[BANK] Sent to ${recipient.name}`, amount: amt },
      { user_id: recipient.id, type:'credit', description:`[BANK] Received from ${currentUser.name}`, amount: amt }
    ]);
    currentUser.balance = newSenderBalance;
    document.getElementById('normalSendFormArea').style.display = 'none';
    document.getElementById('normalSendSuccessMsg').textContent = `${fmt(amt)} sent to ${recipient.name} from your main account`;
    celebrate('normalSendSuccess');
    refreshHomeBalance();
    setTimeout(()=>{ goHome(); }, 2000);
  }

  /* ================= Load flow ================= */
  let loadCounts: Record<number, number> = {};
  function openLoad(){
    loadCounts = {}; DENOMS.forEach(d=> loadCounts[d]=0);
    document.getElementById('loadSuccess').classList.remove('show');
    document.getElementById('loadFormArea').style.display = 'block';
    document.getElementById('loadError').classList.remove('show');
    renderLoadSteppers();
    showScreen('load');
  }
  function renderLoadSteppers(){
    const wrap = document.getElementById('loadSteppers');
    wrap.innerHTML = '';
    DENOMS.forEach(d=>{
      const row = document.createElement('div');
      row.className = 'stepper-row';
      row.innerHTML = `<div class="stepper-note"><div class="stepper-swatch" style="background:${NOTE_COLOR[d]}">₹${d}</div></div>
        <div class="stepper-controls"><button onclick="stepLoad(${d}, -1)" aria-label="Decrease">−</button><span class="stepper-count" id="loadCount-${d}">0</span><button onclick="stepLoad(${d}, 1)" aria-label="Increase">+</button></div>`;
      wrap.appendChild(row);
    });
    updateLoadTotal();
  }
  function stepLoad(d: any, delta: any){
    loadCounts[d] = Math.max(0, (loadCounts[d]||0) + delta);
    document.getElementById('loadCount-'+d).textContent = loadCounts[d];
    updateLoadTotal();
  }
  function updateLoadTotal(){
    const total = DENOMS.reduce((s,d)=> s + d*(loadCounts[d]||0), 0);
    document.getElementById('loadTotalVal').textContent = fmt(total);
    const err = document.getElementById('loadError');
    if(total > currentUser.balance){ err.textContent = `Exceeds your main account balance of ${fmt(currentUser.balance)}`; err.classList.add('show'); }
    else { err.classList.remove('show'); }
    document.getElementById('loadConfirmBtn').disabled = total <= 0 || total > currentUser.balance;
  }
  async function confirmLoad(){
    const total = DENOMS.reduce((s,d)=> s + d*(loadCounts[d]||0), 0);
    if(total <= 0 || total > currentUser.balance) return;
    const newBalance = currentUser.balance - total;
    const newNotes = { ...currentUser.vegaNotes };
    DENOMS.forEach(d=>{ if(loadCounts[d] > 0){ newNotes[d] = (newNotes[d]||0) + loadCounts[d]; } });
    const { error } = await supabaseClient.from('users').update({ balance: newBalance, vega_notes: newNotes }).eq('id', currentUser.id);
    if(error){ toast('Could not load wallet — try again'); return; }
    await supabaseClient.from('transactions').insert({ user_id: currentUser.id, type:'debit', description:'[VEGA] Loaded VegaPay wallet', amount: total });
    currentUser.balance = newBalance;
    currentUser.vegaNotes = newNotes;
    document.getElementById('loadFormArea').style.display = 'none';
    document.getElementById('loadSuccessMsg').textContent = `${fmt(total)} moved from your main account, kept as separate notes`;
    celebrate('loadSuccess');
    refreshHomeBalance();
    setTimeout(()=>{ goVega(); }, 2000);
  }

  /* ================= History ================= */
  let currentHistFilter: string = 'all';
  function renderHistFilters(){
    const wrap = document.getElementById('histFilters');
    wrap.innerHTML = Object.keys(FILTER_RANGES).map(key=>
      `<button class="hist-filter ${key===currentHistFilter?'active':''}" onclick="setHistFilter('${key}')">${FILTER_LABELS[key]}</button>`
    ).join('');
  }
  function setHistFilter(key: any){ currentHistFilter = key; renderHistory(); }
  async function renderHistory(){
    renderHistFilters();
    const list = document.getElementById('histList');
    const { data, error } = await supabaseClient.from('transactions').select('*').eq('user_id', currentUser.id).order('created_at', {ascending:false});
    if(error){ list.innerHTML = '<p class="txn-empty">Could not load history.</p>'; return; }
    const rangeMs = FILTER_RANGES[currentHistFilter];
    const now = Date.now();
    const filtered = data.filter(t=> rangeMs===Infinity || (now - new Date(t.created_at).getTime()) <= rangeMs);
    document.getElementById('histCount').textContent = filtered.length;
    const circulated = filtered.reduce((s,t)=> s + Math.abs(Number(t.amount)), 0);
    document.getElementById('histCirculated').textContent = fmt(circulated);
    document.getElementById('histBalance').textContent = fmt(currentUser.balance);
    list.innerHTML = filtered.length ? filtered.map(rowToTxnHtml).join('') : '<p class="txn-empty">No transactions in this period.</p>';
  }

  /* ================= Init ================= */
  async function init(){
    populateQuestionSelects();
    loadActivityLog();
    loadPrefs();
    const restored = await restoreSession();
    if(restored){
      document.getElementById('greetName').textContent = currentUser.name.split(' ')[0] || currentUser.name;
      document.getElementById('avatarInitial').textContent = (currentUser.name[0]||'?').toUpperCase();
      refreshHomeBalance();
      goHome();
    } else {
      showScreen('auth');
    }
  }
  /* ================= Landing effects ================= */
  let reduceMotion = false;
  const motionOk = () => prefs.anim && !reduceMotion;

  // Reveal on scroll (once per element)
  function setupReveal(){
    const els = document.querySelectorAll('.reveal');
    if(!motionOk() || !('IntersectionObserver' in window)){ els.forEach(e=>e.classList.add('in')); return; }
    const io = new IntersectionObserver(entries=>{
      entries.forEach(en=>{ if(en.isIntersecting){ en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.15 });
    els.forEach(e=>io.observe(e));
  }

  // Count-up numbers (once, when visible)
  function setupCounters(){
    const nums = document.querySelectorAll('[data-count]');
    const run = el => {
      const target = Number(el.dataset.count), prefix = el.dataset.prefix || '';
      if(!motionOk()){ el.textContent = prefix + target.toLocaleString('en-IN'); return; }
      const start = performance.now(), dur = 1200;
      const step = now => {
        const t = Math.min(1, (now - start) / dur), eased = 1 - Math.pow(1 - t, 3);
        el.textContent = prefix + Math.round(target * eased).toLocaleString('en-IN');
        if(t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    if(!('IntersectionObserver' in window)){ nums.forEach(run); return; }
    const io = new IntersectionObserver(entries=>{
      entries.forEach(en=>{ if(en.isIntersecting){ run(en.target); io.unobserve(en.target); } });
    }, { threshold: 0.5 });
    nums.forEach(n=>io.observe(n));
  }

  // Feature carousel: arrows, dots, auto-advance (paused on hover and focus)
  function setupCarousel(){
    const track = document.getElementById('carTrack');
    const cards = [...track.querySelectorAll('.car-card')];
    const dotsWrap = document.getElementById('carDots');
    dotsWrap.innerHTML = cards.map((_,i)=>`<button class="car-dot" data-i="${i}" aria-label="Show card ${i+1}"></button>`).join('');
    const dots = [...dotsWrap.querySelectorAll('.car-dot')];
    let idx = 0, timer = null;
    function go(i){
      idx = (i + cards.length) % cards.length;
      cards.forEach((c,k)=>c.classList.toggle('active', k===idx));
      dots.forEach((d,k)=>d.classList.toggle('active', k===idx));
      const c = cards[idx];
      track.scrollTo({ left: c.offsetLeft - track.offsetLeft, behavior: motionOk() ? 'smooth' : 'auto' });
    }
    function startAuto(){ if(!motionOk()) return; stopAuto(); timer = setInterval(()=>go(idx+1), 4500); }
    function stopAuto(){ if(timer){ clearInterval(timer); timer = null; } }
    document.getElementById('carPrev').onclick = ()=>{ go(idx-1); };
    document.getElementById('carNext').onclick = ()=>{ go(idx+1); };
    dots.forEach(d=>d.onclick = ()=>go(Number(d.dataset.i)));
    const wrap = document.querySelector('.car-wrap');
    wrap.addEventListener('mouseenter', stopAuto);
    wrap.addEventListener('focusin', stopAuto);
    wrap.addEventListener('mouseleave', startAuto);
    go(0);
    startAuto();
  }

  // Swapping panels: the panel nearest the middle of the screen is active
  function setupPanels(){
    const panels = [...document.querySelectorAll('[data-panel]')];
    panels[0].classList.add('active');
    if(!motionOk() || !('IntersectionObserver' in window)) { panels.forEach(p=>p.classList.add('active')); return; }
    const io = new IntersectionObserver(entries=>{
      entries.forEach(en=>{ if(en.isIntersecting){ panels.forEach(p=>p.classList.toggle('active', p===en.target)); } });
    }, { rootMargin: '-40% 0px -40% 0px', threshold: 0 });
    panels.forEach(p=>io.observe(p));
  }

  // Header gains a background once the page has scrolled
  function setupHeader(){
    const h = document.getElementById('landHeader');
    const onScroll = () => h.classList.toggle('is-stuck', window.scrollY > 80);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  // Enter-key fixes
  function setupEnterKeys(){
    const user = document.getElementById('loginUsername');
    const pass = document.getElementById('loginPassword');
    // Enter in username moves to password instead of submitting with an empty field
    user.addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); pass.focus(); } });
    // Enter in the Vega PIN boxes submits the payment
    document.getElementById('pinEnter').addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); submitPinEnter(); } });
    document.getElementById('pinCreate2').addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); submitPinCreate(); } });
    document.getElementById('pinCreate1').addEventListener('keydown', e => { if(e.key === 'Enter'){ e.preventDefault(); document.getElementById('pinCreate2').focus(); } });
  }

  function initLandingEffects(){
    setupReveal(); setupCounters(); setupCarousel(); setupPanels(); setupHeader(); setupEnterKeys();
  }


export function initializeVegaPay() {
  if (initialized) return;
  initialized = true;
  reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  Object.assign(window, {
    loadPrefs,
    applyPrefs,
    toggleAnimPref,
    toggleSoundPref,
    toggleSettings,
    playSuccessSound,
    rowToTxnHtml,
    getCurrentUser,
    escapeHtml,
    fmt,
    toast,
    loadActivityLog,
    saveActivityLog,
    logAction,
    saveSession,
    clearSession,
    restoreSession,
    showScreen,
    setActiveNav,
    goHome,
    goVega,
    goHistory,
    openManual,
    openEveryday,
    renderEveryday,
    pickEverydayCat,
    openProvider,
    goToProvider,
    everydayBack,
    populateQuestionSelects,
    switchAuthTab,
    showAuthError,
    handleLogin,
    handleSignup,
    enterDashboard,
    logout,
    goForgotPassword,
    handleForgotStage1,
    handleForgotStage2,
    handleForgotStage3,
    handleAdminLogin,
    adminLogout,
    renderAdminPanel,
    saveBalance,
    deleteUser,
    handleAdminAddUser,
    refreshHomeBalance,
    toggleHomeBalance,
    renderHomeTxns,
    calcBalance,
    refreshVegaBalance,
    toggleVegaBalance,
    toggleNotesPanel,
    renderNotesGrid,
    qrPattern,
    qrGridHtml,
    renderMyIdCard,
    toggleVegaIdActive,
    toggleIdEdit,
    checkIdAvailability,
    saveVegaId,
    openSendPick,
    switchRecipientTab,
    renderUserPickList,
    renderQrPickGrid,
    lookupVegaId,
    pickRecipient,
    openSend,
    setSendMode,
    onSendAmountChange,
    myNotes,
    remaining,
    availableCount,
    canMakeExact,
    renderSendNotes,
    pickNote,
    showBreakSuggest,
    hideBreakSuggest,
    acceptBreak,
    resetSend,
    findExactCombo,
    runAutoSelect,
    hidePinPanels,
    beginPinStep,
    submitPinCreate,
    submitPinEnter,
    celebrate,
    executeSend,
    openNormalSend,
    updateNormalSendError,
    executeNormalSend,
    openLoad,
    renderLoadSteppers,
    stepLoad,
    updateLoadTotal,
    confirmLoad,
    renderHistFilters,
    setHistFilter,
    renderHistory,
    init,
    setupReveal,
    setupCounters,
    setupCarousel,
    setupPanels,
    setupHeader,
    setupEnterKeys,
    initLandingEffects
  });
  document.addEventListener('click', () => { const p=document.getElementById('settingsPop'); if(p) p.classList.remove('open'); });
  initLandingEffects();
  void init();
}
