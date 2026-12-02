/* GloryTrack — "Efsane Maçlar": skor penceresindeki ★ rozeti ile işaretlenen maçlar Kariyer > Genel sayfasındaki İç saha/Deplasman kartının altında kart olarak listelenir.
   (match.legend = true). gt-pens.js ve gt-career.js'ten SONRA yüklenir. */
(function () {
    'use strict';
    if (window.__gtLegend) return; window.__gtLegend = 1;
    const L = (tr, en) => (typeof currentLang !== 'undefined' && currentLang === 'en') ? en : tr;
    const E = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const $ = id => document.getElementById(id);
    const css = document.createElement('style');
    css.textContent = `
.fev-add.lgd{background:rgba(250,204,21,.1);color:#facc15;border-color:rgba(250,204,21,.5)}
.fev-add.lgd.on{background:linear-gradient(135deg,#fde047,#f59e0b);color:#1c1203;border-style:solid;border-color:#fbbf24;box-shadow:0 0 10px rgba(245,158,11,.5)}
.gtl-chip{display:inline-flex;align-items:center;gap:5px;font-size:9px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#94a3b8;background:transparent;border:1px solid #334155;border-radius:999px;padding:2px 9px;cursor:pointer;transition:.18s;margin-top:2px}
.gtl-chip i{font-size:10px}
.gtl-chip:hover{color:#fbbf24;border-color:#a16207}
.gtl-chip.on{color:#1c1203;background:linear-gradient(135deg,#fde047,#f59e0b);border-color:#fbbf24;box-shadow:0 0 10px rgba(245,158,11,.55)}
.gtlg{margin-top:14px;padding-top:12px;border-top:1px solid rgba(148,163,184,.14);display:flex;flex-direction:column;gap:8px;min-height:0}
.gtlg-h{display:flex;align-items:center;gap:7px;font-size:11px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#fcd34d}
.gtlg-h em{margin-left:auto;font-style:normal;font-size:10px;color:#94a3b8;letter-spacing:.04em;text-transform:none;font-weight:700}
.gtlg-l{display:flex;flex-direction:column;gap:7px;min-height:0;overflow-y:auto;padding-right:2px}
.gtlgc{position:relative;display:grid;grid-template-columns:auto minmax(0,1fr);gap:2px 10px;align-items:center;padding:9px 11px 9px 10px;border-radius:12px;cursor:pointer;background:linear-gradient(135deg,rgba(250,204,21,.13),rgba(2,6,23,.55) 62%);border:1px solid rgba(250,204,21,.3);transition:.18s}
.gtlgc:hover{border-color:rgba(250,204,21,.7);transform:translateY(-1px);box-shadow:0 6px 18px -8px rgba(250,204,21,.45)}
.gtlgc .lg-r{grid-row:1/span 3;width:22px;height:22px;border-radius:7px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:900;color:#fff}
.gtlgc .lg-r.W{background:#16a34a}.gtlgc .lg-r.D{background:#ca8a04}.gtlgc .lg-r.L{background:#dc2626}
.gtlgc .lg-m{display:flex;align-items:center;gap:6px;min-width:0}
.gtlgc .lg-m img{width:20px;height:20px;object-fit:contain;flex:none}
.gtlgc .lg-s{font-weight:900;font-size:15px;color:#fff;letter-spacing:.02em;white-space:nowrap}
.gtlgc .lg-s small{font-size:9px;font-weight:800;color:#fbbf24;margin-left:3px}
.gtlgc .lg-o{font-size:11px;font-weight:700;color:#cbd5e1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gtlgc .lg-t{font-size:9.5px;font-weight:700;color:#94a3b8;display:flex;align-items:center;gap:5px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gtlgc .lg-t img{width:12px;height:12px;object-fit:contain}
.gtlgc .lg-g{font-size:9.5px;font-weight:700;color:#e2e8f0;opacity:.85;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gtlgc .lg-st{position:absolute;top:7px;right:9px;font-size:10px;color:#facc15}
.gtlg-e{font-size:11px;font-weight:600;color:#64748b;line-height:1.45;padding:6px 2px}
.gtlg-e i{color:#facc15}
@media (min-width:1024px){.p-ozet .k-ha{display:flex;flex-direction:column}.p-ozet .k-ha .gtlg{flex:1 1 auto}}
body.theme-light .gtlgc{background:linear-gradient(135deg,rgba(250,204,21,.22),rgba(255,255,255,.75) 62%)}
body.theme-light .gtlgc .lg-s{color:#2c2420}body.theme-light .gtlgc .lg-o,body.theme-light .gtlgc .lg-g{color:#4a3f39}`;
    document.head.appendChild(css);

    // ---------- Skor penceresi rozeti ----------
    const cur = () => (typeof fixtureData !== 'undefined' && fixtureData[activeFixtureSeason] || []).find(m => m.id === activeFixtureMatchId);
    window.gtLegendToggle = function () { const b = $('gtl-btn'); if (b) b.classList.toggle('on'); };
    function inject() {
        const box = $('mr-score-container'); if (!box || !box.parentNode) return;
        const row = typeof window.gtBtnRow === 'function' ? window.gtBtnRow() : null; if (!row) return;
        let b = $('gtl-btn');
        if (!b) {
            b = document.createElement('button'); b.type = 'button'; b.id = 'gtl-btn'; b.className = 'fev-add lgd'; b.onclick = window.gtLegendToggle;
            b.title = L('Efsane maçlar listesine ekle', 'Add to Legendary Matches');
            b.innerHTML = '<i class="fa-solid fa-star"></i>';
            row.appendChild(b);
        }
        const m = cur(); b.classList.toggle('on', !!(m && m.legend));
        if (typeof window.gtBtnOrder === 'function') window.gtBtnOrder();
    }
    if (typeof window.openMatchResultModal === 'function') {
        const o = window.openMatchResultModal;
        window.openMatchResultModal = function () { const r = o.apply(this, arguments); try { inject(); } catch (e) { console.warn('gt-legend:', e); } return r; };
    }
    if (typeof window.saveMatchResult === 'function') {
        const o = window.saveMatchResult;
        window.saveMatchResult = function () {
            try { const m = cur(), b = $('gtl-btn'); if (m && b) { if (b.classList.contains('on')) m.legend = true; else delete m.legend; } } catch (e) { console.warn('gt-legend:', e); }
            return o.apply(this, arguments);
        };
    }

    // ---------- Kariyer > Genel: kartlar ----------
    const num = v => (v === '' || v === null || v === undefined || isNaN(parseInt(v))) ? null : parseInt(v);
    function legends(ctx) {
        const out = [], team = String((managedTeams[ctx] || {}).name || '').trim();
        (seasonsList || []).forEach((s, si) => (fixtureData[s] || []).forEach((m, i) => {
            if (!m || !m.legend) return;
            let c; try { c = getFixtureMatchContext(m); } catch (e) { c = 'kulup'; }
            if (c !== ctx) return;
            out.push({ s, si, i, m, no: parseInt(m.matchNo) || 900 + i });
        }));
        return out.sort((a, b) => b.si - a.si || b.no - a.no);
    }
    const sur = n => { try { return typeof homeSurname === 'function' ? homeSurname(n) : String(n).split(' ').slice(-1)[0]; } catch (e) { return n; } };
    function card(x) {
        const m = x.m, hs = num(m.homeScore), as = num(m.awayScore);
        const clubs = [managedTeams.kulup && managedTeams.kulup.name, managedTeams.milli && managedTeams.milli.name].filter(Boolean);
        const homeUs = clubs.includes(m.home) || (!clubs.includes(m.away) && true);
        let r = '';
        if (hs !== null && as !== null) { r = homeUs ? (hs > as ? 'W' : hs < as ? 'L' : 'D') : (as > hs ? 'W' : as < hs ? 'L' : 'D'); if (window.gtPenRes) r = window.gtPenRes(m, r, homeUs); }
        const logo = n => { let u = ''; try { u = getTeamLogoByName(n) || ''; } catch (e) {} return u ? `<img src="${E(u)}" alt="" onerror="this.style.visibility='hidden'">` : ''; };
        let tl = ''; try { const t = (tournamentsList || []).find(t => tourCanon(t.name) === tourCanon(m.tournament || '')); const u = t && t.logoUrl; tl = u ? `<img src="${E(u)}" alt="">` : ''; } catch (e) {}
        const pen = (num(m.penHome) !== null && num(m.penAway) !== null) ? `<small>(${m.penHome}-${m.penAway}p)</small>` : '';
        const goals = (m.events || []).filter(ev => ev && ev.type !== 'OPP' && ev.scorer).map(ev => sur(ev.scorer) + (ev.min ? ` ${ev.min}'` : '')).slice(0, 4).join(' · ');
        const opp = homeUs ? m.away : m.home;
        const rnd = m.round ? ` · ${E(m.round)}` : '';
        return `<div class="gtlgc" onclick="gtLegendOpen('${E(x.s)}','${E(m.id)}')" title="${E(L('Maçı aç', 'Open match'))}">
<i class="lg-r ${r}">${r || '–'}</i><i class="fa-solid fa-star lg-st"></i>
<div class="lg-m">${logo(m.home)}<span class="lg-s">${hs === null ? '-' : hs}:${as === null ? '-' : as}${pen}</span>${logo(m.away)}<span class="lg-o">${E(opp || '')}</span></div>
<div class="lg-t">${tl}<span>${E(x.s)} · ${E(m.tournament || L('Diğer', 'Other'))}${rnd}</span></div>
${goals ? `<div class="lg-g">⚽ ${E(goals)}</div>` : ''}</div>`;
    }
    window.gtLegendOpen = function (s, id) { try { openMatchResultModal(s, id); } catch (e) { console.warn(e); } };
    function block() {
        const ctx = (typeof matchContext !== 'undefined' && matchContext === 'milli') ? 'milli' : 'kulup', list = legends(ctx);
        return `<div class="gtlg"><div class="gtlg-h"><i class="fa-solid fa-star"></i>${L('Efsane maçlar', 'Legendary matches')}<em>${list.length}</em></div>` +
            (list.length ? `<div class="gtlg-l custom-scrollbar">${list.map(card).join('')}</div>`
                : `<div class="gtlg-e"><i class="fa-solid fa-star"></i> ${L('Skor penceresindeki “Efsane maç” rozetini açtığın maçlar burada görünür.', 'Matches you flag with the “Legendary” badge in the score window appear here.')}</div>`) + `</div>`;
    }
    function wrapRender() {
        if (typeof window.gtCrRender !== 'function' || window.gtCrRender.__lg) return;
        const o = window.gtCrRender;
        window.gtCrRender = function () {
            const h = o.apply(this, arguments);
            try {
                if (typeof h !== 'string') return h;
                const a = h.indexOf('class="cr-card k-ha"'); if (a < 0) return h;
                const z = h.indexOf('</section>', a); if (z < 0) return h;
                return h.slice(0, z) + block() + h.slice(z);
            } catch (e) { console.warn('gt-legend:', e); return h; }
        };
        window.gtCrRender.__lg = 1;
    }
    wrapRender();
})();
