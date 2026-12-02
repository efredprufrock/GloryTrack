/* GloryTrack — maç skoru penceresine isteğe bağlı penaltı girişi (match.penHome / match.penAway) */
(function () {
    'use strict';
    const L = (tr, en) => (typeof currentLang !== 'undefined' && currentLang === 'en') ? en : tr;
    const css = document.createElement('style');
    css.textContent = `.gtp-wrap{display:flex;flex-direction:column;align-items:center;gap:4px;margin-top:2px}
.gtp-tg{display:inline-flex;align-items:center;gap:5px;font-size:9px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#94a3b8;cursor:pointer;user-select:none}
.gtp-tg input{accent-color:#f59e0b;width:12px;height:12px;margin:0}
.gtp-row{display:none;align-items:center;gap:4px;background:#0f172a;border:1px solid #334155;border-radius:8px;padding:2px 8px}
.gtp-row.on{display:inline-flex}
.gtp-row b{font-size:9px;color:#f59e0b;letter-spacing:.08em}
.gtp-row input{width:30px;background:transparent;border:0;outline:0;text-align:center;font-weight:900;font-size:14px;color:#fff;-moz-appearance:textfield}
.gtp-row input::-webkit-outer-spin-button,.gtp-row input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}
.gtp-row span{color:#64748b;font-weight:900}
.score-display,.hlt-sc{position:relative}
.fev-add.pen{background:rgba(245,158,11,.1);color:#fbbf24;border-color:rgba(245,158,11,.45)}
.fev-add.pen.on{background:rgba(245,158,11,.9);color:#1c1203;border-style:solid;border-color:#fbbf24}

.fev-add.ico{padding:7px 11px;font-size:14px;gap:2px;line-height:1;min-width:40px;justify-content:center}
.fev-add.ico svg{display:block}
.gtic-sm{font-size:8px;margin-left:-1px;align-self:flex-start}
.gtbar-l{display:flex;align-items:center;gap:6px}
.gtmenu{position:relative}
.gtmenu-pop{position:absolute;left:0;bottom:calc(100% + 8px);display:flex;flex-direction:column;gap:6px;padding:7px;border-radius:12px;background:#0f172a;border:1px solid #334155;box-shadow:0 10px 26px rgba(0,0,0,.55);opacity:0;visibility:hidden;transform:translateY(8px) scale(.96);transform-origin:bottom left;transition:.16s;z-index:60}
.gtmenu.open .gtmenu-pop{opacity:1;visibility:visible;transform:none}
.gtburger{background:rgba(148,163,184,.1)!important;color:#cbd5e1!important;border:1px solid #475569!important}
.gtmenu.open .gtburger{background:#334155!important;color:#fff!important}
.fev-add.ogo{background:rgba(168,85,247,.1);color:#c084fc;border-color:rgba(168,85,247,.45)}
.fev-card.ogo{--fc:#a855f7}.fev-bub.ogo{border-color:#a855f7}.fev-bub.ogo input{color:#c084fc}
.gtp-tag{font-size:8px;font-weight:800;color:#fbbf24;margin-left:3px;white-space:nowrap}`;
    document.head.appendChild(css);

    const cur = () => (typeof fixtureData !== 'undefined' && fixtureData[activeFixtureSeason] || []).find(m => m.id === activeFixtureMatchId);
    const $ = id => document.getElementById(id);

    window.gtPenToggle = function (on) {
        const r = $('gtp-row'); if (!r) return;
        setTimeout(() => { try { updateMatchResultColor(); } catch (e) {} }, 0);
        r.classList.toggle('on', !!on);
        if (on) setTimeout(() => { const h = $('gtp-h'); if (h && h.value === '') h.focus(); }, 30);
    };

    const GOAL_SVG = '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20V7h18v13"/><path d="M3 7l2-3h14l2 3"/><path d="M8 7v13M12 7v13M16 7v13M3 12h18M3 16h18" stroke-width="1" opacity=".55"/></svg>';
    // Alt buton satırı: Bizim gol · Rakip gol · Kendi kalesine · Penaltılar · Efsane
    // Alt şerit (sol altta): [☰ menü: efsane · kendi kalesine (biz) · rakip kendi kalesine · penaltı] [rakip gol] [bizim gol]   ...   [iptal][kaydet]
    window.gtBtnRow = function () {
        const save = document.querySelector('button[onclick="saveMatchResult()"]'), strip = save && save.parentNode; if (!strip) return null;
        let bar = $('gtbar-l');
        if (!bar) {
            strip.style.justifyContent = 'space-between'; strip.style.alignItems = 'center';
            bar = document.createElement('div'); bar.id = 'gtbar-l'; bar.className = 'gtbar-l';
            bar.innerHTML = '<div class="gtmenu" id="gtmenu"><button type="button" class="fev-add ico gtburger" id="gtburger" title="' + L('Diğer seçenekler', 'More options') + '"><i class="fa-solid fa-bars"></i></button><div class="gtmenu-pop" id="gtmenu-pop"></div></div>';
            const rt = document.createElement('div'); rt.style.cssText = 'display:flex;align-items:center;gap:8px;margin-left:auto';
            Array.from(strip.children).forEach(c => { if (c.tagName === 'BUTTON') { c.style.marginRight = '0'; rt.appendChild(c); } });
            strip.appendChild(rt);
            strip.insertBefore(bar, strip.firstChild);
            $('gtburger').onclick = function (e) { e.stopPropagation(); $('gtmenu').classList.toggle('open'); };
            document.addEventListener('click', function (e) { const m = $('gtmenu'); if (m && !m.contains(e.target)) m.classList.remove('open'); });
            const old = document.querySelector("button[onclick=\"addFixtureEvent('OPP')\"]"); if (old && old.parentNode) old.parentNode.style.display = 'none';
        }
        return bar;
    };
    window.gtBtnOrder = function () {
        const bar = window.gtBtnRow(); if (!bar) return;
        const pop = $('gtmenu-pop'), q = k => document.querySelector("button[onclick=\"addFixtureEvent('" + k + "')\"]");
        const us = q('US'), opp = q('OPP');
        if (us && !us.dataset.ic) { us.dataset.ic = 1; us.innerHTML = '<i class="fa-solid fa-futbol"></i>'; us.title = L('Bizim gol', 'Our goal'); }
        if (opp && !opp.dataset.ic) { opp.dataset.ic = 1; opp.innerHTML = '<i class="fa-solid fa-futbol"></i>'; opp.title = L('Rakip gol', 'Opponent goal'); }
        // menü içi (aşağıdan yukarıya doğru açılır): efsane, kendi kalesine (biz), rakip kendi kalesine, penaltı
        [$('gtl-btn'), $('gtog-btn'), $('gtogo-btn'), $('gtp-btn')].forEach(b => { if (b) { b.classList.add('ico'); b.setAttribute('aria-label', b.title || ''); pop.appendChild(b); } });
        // menünün sağı: rakip gol (ortada), bizim gol (sağda)
        [opp, us].forEach(b => { if (b) { b.classList.add('ico'); b.setAttribute('aria-label', b.title || ''); bar.appendChild(b); } });
    };
    window.gtMenuClose = function () { const m = $('gtmenu'); if (m) m.classList.remove('open'); };
    window.gtAddOgo = function () {
        try { syncFixtureEvents(); fixtureEventsTemp.push({ min: '', type: 'US', og: true, scorer: '', assist: '', ogName: '' }); renderFixtureEvents(); setTimeout(() => { const el = $('fev_min_' + (fixtureEventsTemp.length - 1)); if (el) el.focus(); }, 40); } catch (e) { console.warn('gt-pens ogo:', e); }
    };
    window.gtPenBtn = function () {
        const b = $('gtp-btn'), c = $('gtp-on'); if (!b || !c) return;
        c.checked = !c.checked; b.classList.toggle('on', c.checked); window.gtPenToggle(c.checked); window.gtMenuClose();
    };
    function inject() {
        const box = $('mr-score-container'); if (!box || !box.parentNode) return;
        let w = $('gtp-wrap');
        if (!w) {
            w = document.createElement('div'); w.id = 'gtp-wrap'; w.className = 'gtp-wrap';
            w.innerHTML = `<input type="checkbox" id="gtp-on" style="display:none">
<div class="gtp-row" id="gtp-row"><b>${L('PEN', 'PEN')}</b><input type="number" id="gtp-h" min="0" max="30" placeholder="-" oninput="updateMatchResultColor()"><span>:</span><input type="number" id="gtp-a" min="0" max="30" placeholder="-" oninput="updateMatchResultColor()"></div>`;
            box.parentNode.appendChild(w);
        }
        const row = window.gtBtnRow();
        if (row) {
            if (!$('gtog-btn')) { const og = document.createElement('button'); og.type = 'button'; og.id = 'gtog-btn'; og.className = 'fev-add og'; og.setAttribute('onclick', "addFixtureEvent('OG');gtMenuClose()"); og.title = L('Kendi kalesine gol (bizim oyuncu)', 'Own goal (our player)'); og.innerHTML = '<i class="fa-solid fa-futbol"></i><i class="fa-solid fa-rotate-left gtic-sm"></i>'; row.appendChild(og); }
            if (!$('gtogo-btn')) { const og = document.createElement('button'); og.type = 'button'; og.id = 'gtogo-btn'; og.className = 'fev-add ogo'; og.setAttribute('onclick', "gtAddOgo();gtMenuClose()"); og.title = L('Rakip kendi kalesine gol (bizim lehimize)', 'Opponent own goal (in our favour)'); og.innerHTML = '<i class="fa-solid fa-futbol"></i><i class="fa-solid fa-rotate-right gtic-sm"></i>'; row.appendChild(og); }
            if (!$('gtp-btn')) { const pb = document.createElement('button'); pb.type = 'button'; pb.id = 'gtp-btn'; pb.className = 'fev-add pen'; pb.onclick = window.gtPenBtn; pb.title = L('Penaltı atışları', 'Penalty shootout'); pb.innerHTML = GOAL_SVG; row.appendChild(pb); }
        }
        const m = cur(), has = v => v !== undefined && v !== null && v !== '';
        const on = !!(m && (has(m.penHome) || has(m.penAway)));
        $('gtp-on').checked = on; $('gtp-h').value = on && has(m.penHome) ? m.penHome : ''; $('gtp-a').value = on && has(m.penAway) ? m.penAway : '';
        $('gtp-row').classList.toggle('on', on);
        const pb = $('gtp-btn'); if (pb) pb.classList.toggle('on', on);
        window.gtBtnOrder();
    }

    if (typeof window.openMatchResultModal === 'function') {
        const o = window.openMatchResultModal;
        window.openMatchResultModal = function () { const r = o.apply(this, arguments); try { inject(); } catch (e) { console.warn('gt-pens:', e); } return r; };
    }
    if (typeof window.saveMatchResult === 'function') {
        const o = window.saveMatchResult;
        window.saveMatchResult = function () {
            try {
                const m = cur();
                if (m) {
                    const on = $('gtp-on') && $('gtp-on').checked, h = $('gtp-h') && $('gtp-h').value, a = $('gtp-a') && $('gtp-a').value;
                    if (on && h !== '' && a !== '') { m.penHome = parseInt(h); m.penAway = parseInt(a); }
                    else { delete m.penHome; delete m.penAway; }
                }
            } catch (e) { console.warn('gt-pens:', e); }
            return o.apply(this, arguments);
        };
    }

    const ourName = n => { try { return n && (n === managedTeams.kulup.name || n === managedTeams.milli.name); } catch (e) { return false; } };
    const has2 = v => v !== '' && v !== null && v !== undefined && !isNaN(parseInt(v));
    // Berabere (D) sonucu penaltı kazananına göre W/L'ye çevirir. homeIsUs verilmezse takım adlarından bulunur.
    window.gtPenRes = (m, letter, homeIsUs) => {
        if (letter !== 'D' || !m || !has2(m.penHome) || !has2(m.penAway)) return letter;
        const ph = parseInt(m.penHome), pa = parseInt(m.penAway); if (ph === pa) return letter;
        const us = homeIsUs !== undefined ? !!homeIsUs : (ourName(m.home) ? true : (ourName(m.away) ? false : null));
        if (us === null) return letter;
        return (ph > pa) === us ? 'W' : 'L';
    };
    // Modal açıkken kutulardaki anlık penaltıya göre
    window.gtPenLive = (m, letter) => {
        const on = $('gtp-on'); if (!on || !on.checked) return letter;
        return window.gtPenRes(Object.assign({}, m, { penHome: $('gtp-h').value, penAway: $('gtp-a').value }), letter);
    };
    // Eski rozet işlevleri artık boş (rozet kaldırıldı)
    window.gtPenBadge = () => ''; window.gtPenBadgeKo = () => '';
    // Maç istatistikleri deposundaki (matchDataStore) sonucu penaltıya göre güncel tut
    function resync() {
        try {
            if (typeof fixtureData === 'undefined' || typeof matchDataStore === 'undefined' || typeof syncFixtureToMatches !== 'function') return;
            const stored = {};
            Object.keys(matchDataStore || {}).forEach(c => Object.keys(matchDataStore[c] || {}).forEach(se => Object.keys(matchDataStore[c][se] || {}).forEach(o => (matchDataStore[c][se][o] || []).forEach(e => { if (e && e.fixtureId) stored[e.fixtureId] = e; }))));
            let ch = false;
            Object.keys(fixtureData || {}).forEach(se => (fixtureData[se] || []).forEach(m => {
                if (!m || !has2(m.homeScore) || !has2(m.awayScore)) return;
                const e = stored[m.id]; if (!e) return;
                const base = parseInt(m.homeScore) === parseInt(m.awayScore) ? 'D' : '', want = base ? window.gtPenRes(m, 'D') : '';
                if (base && e.result !== want && (want === 'W' || want === 'L' || has2(m.penHome) === false)) { try { syncFixtureToMatches(m, se); ch = true; } catch (x) {} }
            }));
            if (ch) { try { saveToLocalStorage(); } catch (x) {} }
        } catch (e) { console.warn('gt-pens resync:', e); }
    }
    window.gtPenResync = resync;
    if (typeof window.applyLoadedData === 'function') { const o = window.applyLoadedData; window.applyLoadedData = function () { const r = o.apply(this, arguments); setTimeout(resync, 300); return r; }; }
    window.addEventListener('load', () => setTimeout(resync, 1200));
    // (Eskiden maç listesindeki skor hücresine "(p 4-3)" etiketi eklenirdi; artık eklenmiyor)
    window.gtPenTag = () => '';   // fikstür listesinde penaltı sonucu gösterilmez (skor penaltı girişinde ve maç kartında durur)
})();
