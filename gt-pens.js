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

    function inject() {
        const box = $('mr-score-container'); if (!box || !box.parentNode) return;
        let w = $('gtp-wrap');
        if (!w) {
            w = document.createElement('div'); w.id = 'gtp-wrap'; w.className = 'gtp-wrap';
            w.innerHTML = `<label class="gtp-tg"><input type="checkbox" id="gtp-on" onchange="gtPenToggle(this.checked)"><span>${L('Penaltılar', 'Penalties')}</span></label>
<div class="gtp-row" id="gtp-row"><b>${L('PEN', 'PEN')}</b><input type="number" id="gtp-h" min="0" max="30" placeholder="-" oninput="updateMatchResultColor()"><span>:</span><input type="number" id="gtp-a" min="0" max="30" placeholder="-" oninput="updateMatchResultColor()"></div>`;
            box.parentNode.appendChild(w);
        }
        const m = cur(), has = v => v !== undefined && v !== null && v !== '';
        const on = !!(m && (has(m.penHome) || has(m.penAway)));
        $('gtp-on').checked = on; $('gtp-h').value = on && has(m.penHome) ? m.penHome : ''; $('gtp-a').value = on && has(m.penAway) ? m.penAway : '';
        $('gtp-row').classList.toggle('on', on);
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
    // Maç listesindeki skor hücresine "(p 4-3)" etiketi: render sonrası eklenir
    window.gtPenTag = m => (m && m.penHome !== undefined && m.penHome !== '' && m.penAway !== undefined && m.penAway !== '') ? `<span class="gtp-tag" title="${L('Penaltılar', 'Penalties')}">(${m.penHome}-${m.penAway}p)</span>` : '';
})();
