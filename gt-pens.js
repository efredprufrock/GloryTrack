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
.gtp-b{position:absolute;top:-6px;left:-6px;min-width:11px;height:11px;padding:0 2px;border-radius:4px;display:flex;align-items:center;justify-content:center;font:900 7px/1 system-ui,sans-serif;font-style:normal;color:#fff;border:1px solid rgba(255,255,255,.55);box-shadow:0 1px 3px rgba(0,0,0,.5);z-index:3;pointer-events:none}
.gtp-b.w{background:#16a34a}.gtp-b.l{background:#dc2626}
.score-display,.hlt-sc{position:relative}
.gtp-tag{font-size:8px;font-weight:800;color:#fbbf24;margin-left:3px;white-space:nowrap}`;
    document.head.appendChild(css);

    const cur = () => (typeof fixtureData !== 'undefined' && fixtureData[activeFixtureSeason] || []).find(m => m.id === activeFixtureMatchId);
    const $ = id => document.getElementById(id);

    window.gtPenToggle = function (on) {
        const r = $('gtp-row'); if (!r) return;
        r.classList.toggle('on', !!on);
        if (on) setTimeout(() => { const h = $('gtp-h'); if (h && h.value === '') h.focus(); }, 30);
    };

    function inject() {
        const box = $('mr-score-container'); if (!box || !box.parentNode) return;
        let w = $('gtp-wrap');
        if (!w) {
            w = document.createElement('div'); w.id = 'gtp-wrap'; w.className = 'gtp-wrap';
            w.innerHTML = `<label class="gtp-tg"><input type="checkbox" id="gtp-on" onchange="gtPenToggle(this.checked)"><span>${L('Penaltılar', 'Penalties')}</span></label>
<div class="gtp-row" id="gtp-row"><b>${L('PEN', 'PEN')}</b><input type="number" id="gtp-h" min="0" max="30" placeholder="-"><span>:</span><input type="number" id="gtp-a" min="0" max="30" placeholder="-"></div>`;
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
    const mk = l => l ? `<i class="gtp-b ${l.toLowerCase()}" title="${L('Penaltılarla', 'On penalties')}">${l}</i>` : '';
    // Berabere biten + penaltısı girilmiş maçta bizim takım için W/L (yoksa '')
    window.gtPenLetter = m => {
        if (!m) return '';
        const n = v => (v === '' || v === null || v === undefined || isNaN(parseInt(v))) ? null : parseInt(v);
        const h = n(m.homeScore), a = n(m.awayScore), ph = n(m.penHome), pa = n(m.penAway);
        if (h === null || a === null || ph === null || pa === null || h !== a || ph === pa) return '';
        const homeWon = ph > pa;
        if (ourName(m.home)) return homeWon ? 'W' : 'L';
        if (ourName(m.away)) return homeWon ? 'L' : 'W';
        return '';
    };
    window.gtPenBadge = m => mk(window.gtPenLetter(m));
    // Müsabakalar (eleme) satırı: iki ayak toplamı berabereyse penaltı kazananına göre
    window.gtPenBadgeKo = (k, our) => {
        if (!k) return '';
        const n = v => (v === '' || v === null || v === undefined || isNaN(parseInt(v))) ? null : parseInt(v);
        const h1 = n(k.homeScore), a1 = n(k.awayScore), h2 = n(k.homeScore2), a2 = n(k.awayScore2), ph = n(k.penHome), pa = n(k.penAway);
        if (h1 === null || a1 === null || ph === null || pa === null || ph === pa) return '';
        const l2 = h2 !== null && a2 !== null;
        if (h1 + (l2 ? a2 : 0) !== a1 + (l2 ? h2 : 0)) return '';
        const hw = ph > pa, nm = x => String(x || '').trim().toLowerCase(), o = nm(our);
        if (o && nm(k.home) === o) return mk(hw ? 'W' : 'L');
        if (o && nm(k.away) === o) return mk(hw ? 'L' : 'W');
        return '';
    };
    // Maç listesindeki skor hücresine "(p 4-3)" etiketi: render sonrası eklenir
    window.gtPenTag = m => (m && m.penHome !== undefined && m.penHome !== '' && m.penAway !== undefined && m.penAway !== '') ? `<span class="gtp-tag" title="${L('Penaltılar', 'Penalties')}">(${m.penHome}-${m.penAway}p)</span>` : '';
})();
