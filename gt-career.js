// =====================================================================
// GloryTrack · Kariyer İstatistikleri paneli (Maçlar sayfası → "Kariyer" görünümü)
// script.js'ten SONRA yüklenir. Maçlar sayfasındaki tüm maç kayıtlarından
// (matchDataStore) kariyer boyu istatistikleri hesaplar; veri yazmaz, yalnızca okur.
// =====================================================================
const GTCR = (() => { let s = {}; try { s = JSON.parse(localStorage.getItem('gt_cr_ui') || '{}') || {}; } catch (e) {} return Object.assign({ on: false, tour: 'all', tab: 'ozet' }, s); })();
function gtCrL(tr, en) { return (typeof currentLang !== 'undefined' && currentLang === 'en') ? en : tr; }
function gtCrSave() { try { localStorage.setItem('gt_cr_ui', JSON.stringify(GTCR)); } catch (e) {} }
function gtCrE(s) { return escapeHtml(String(s == null ? '' : s)); }
function gtCrNum(v) { if (v === '' || v === null || v === undefined) return null; const n = parseInt(v); return isNaN(n) ? null : n; }
function gtCrSetView(on) { GTCR.on = !!on; gtCrSave(); renderMatchesGrid(); }
// Fikstür sayfasından açıldıysa (GTCR.fx) panel yerinde yenilenir, değilse Maçlar sayfası çizilir
function gtCrRefresh() { gtCrShowFx(); }
function gtCrShowFx() {
    GTCR.fx = true; window.__gtCrOwn = true; try { updateContentArea(gtCrRender()); } finally { window.__gtCrOwn = false; }
    if (typeof activeMain !== 'undefined' && activeMain === 'kariyer') { const ca = document.getElementById('content-area'); if (ca) ca.classList.remove('items-center', 'justify-center'); }
}
function gtCrCloseFx() { GTCR.fx = false; if (typeof renderFixturePanel === 'function') renderFixturePanel(); }
function gtCrSetTab(t) { GTCR.tab = t; gtCrSave(); gtCrRefresh(); }
function gtCrSetTour(t) { GTCR.tour = t; gtCrSave(); gtCrRefresh(); }
function gtCrSetCtx(c) { matchContext = c; GTCR.tour = 'all'; gtCrSave(); gtCrRefresh(); }

// ---------------- Veri ----------------
function gtCrMatches(ctx) {
    const cfg = opponentsConfig[ctx] || {}, oppMap = {};
    [cfg.domestic].concat(cfg.foreign || []).forEach(g => ((g && g.teams) || []).forEach(t => { if (t && t.id) oppMap[t.id] = t; }));
    const out = [];
    seasonsList.forEach((s, si) => {
        const sd = (matchDataStore[ctx] || {})[s] || {}, no = {};
        (fixtureData[s] || []).forEach(f => { if (f && f.id) no[f.id] = parseInt(f.matchNo) || 800; });
        Object.keys(sd).forEach(oid => (sd[oid] || []).forEach((m, i) => {
            if (!m) return;
            const tn = String(m.tournament || '');
            if (/pre-?season|hazırlık|friendly/i.test(tn)) return;
            const gf = gtCrNum(m.teamScore), ga = gtCrNum(m.oppScore);
            const r = (m.result === 'W' || m.result === 'D' || m.result === 'L') ? m.result : (gf !== null && ga !== null ? (gf > ga ? 'W' : gf < ga ? 'L' : 'D') : '');
            if (!r) return;
            const o = oppMap[oid] || {};
            let t = tn; try { t = tourCanon(tn) || tn; } catch (e) {}
            out.push({ s, si, ord: no[m.fixtureId] !== undefined ? no[m.fixtureId] : 900 + i, oid, opp: o.name || '?', gf, ga, r, loc: m.location === 'H' ? 'H' : m.location === 'A' ? 'A' : 'N', t: t || gtCrL('Diğer', 'Other'), ev: Array.isArray(m.events) ? m.events : [], lg: m.goals, la: m.assists });
        }));
    });
    return out.sort((a, b) => a.si - b.si || a.ord - b.ord);
}
function gtCrRec(a) {
    const w = a.filter(x => x.r === 'W').length, d = a.filter(x => x.r === 'D').length, l = a.filter(x => x.r === 'L').length, n = a.length, sc = a.filter(x => x.gf !== null && x.ga !== null);
    const gf = sc.reduce((s, x) => s + x.gf, 0), ga = sc.reduce((s, x) => s + x.ga, 0);
    return { n, w, d, l, gf, ga, gd: gf - ga, sn: sc.length, wp: n ? w * 100 / n : 0, ppg: n ? (3 * w + d) / n : 0, cs: sc.filter(x => x.ga === 0).length, fts: sc.filter(x => x.gf === 0).length, btts: sc.filter(x => x.gf > 0 && x.ga > 0).length };
}
function gtCrStreak(M, ok) {
    let best = 0, cur = 0, bestEnd = -1;
    M.forEach((x, i) => { cur = ok(x) ? cur + 1 : 0; if (cur > best) { best = cur; bestEnd = i; } });
    return { best, cur, from: best ? M[bestEnd - best + 1] : null, to: best ? M[bestEnd] : null };
}
function gtCrData(ctx, tour) {
    const team = String((managedTeams[ctx] || {}).name || '').trim(), all = gtCrMatches(ctx);
    const tours = [...new Set(all.map(x => x.t))];
    const M = tour && tour !== 'all' ? all.filter(x => x.t === tour) : all;
    const D = { team, tours, M, rec: gtCrRec(M) };
    // Sezonlar
    D.seasons = seasonsList.map(s => { const a = M.filter(x => x.s === s); return a.length ? Object.assign({ s }, gtCrRec(a)) : null; }).filter(Boolean);
    // İç saha / deplasman
    D.home = gtCrRec(M.filter(x => x.loc === 'H')); D.away = gtCrRec(M.filter(x => x.loc === 'A'));
    // Turnuvalar
    D.byTour = tours.map(t => Object.assign({ t }, gtCrRec(M.filter(x => x.t === t)))).filter(x => x.n).sort((a, b) => b.n - a.n);
    // Seriler
    D.st = {
        win: gtCrStreak(M, x => x.r === 'W'), unb: gtCrStreak(M, x => x.r !== 'L'), cs: gtCrStreak(M, x => x.ga === 0),
        sco: gtCrStreak(M, x => x.gf > 0), now: gtCrStreak(M, x => x.r !== 'W'), lose: gtCrStreak(M, x => x.r === 'L')
    };
    // Rekorlar
    const sc = M.filter(x => x.gf !== null && x.ga !== null), top = (a, f) => a.length ? a.slice().sort((x, y) => f(y) - f(x))[0] : null;
    D.records = {
        bigWin: top(sc.filter(x => x.r === 'W'), x => (x.gf - x.ga) * 100 + x.gf),
        bigLoss: top(sc.filter(x => x.r === 'L'), x => (x.ga - x.gf) * 100 + x.ga),
        goalFest: top(sc, x => (x.gf + x.ga) * 100 + x.gf),
        mostFor: top(sc, x => x.gf * 100 - x.ga)
    };
    // Rakipler
    const O = {};
    M.forEach(x => { (O[x.oid] = O[x.oid] || { opp: x.opp, a: [] }).a.push(x); });
    D.opps = Object.values(O).map(o => Object.assign({ opp: o.opp }, gtCrRec(o.a)));
    D.oppMost = D.opps.slice().sort((a, b) => b.n - a.n || b.w - a.w).slice(0, 8);
    D.oppFav = top(D.opps.filter(o => o.w > 0), o => o.w * 1000 + o.gd);
    D.oppNight = top(D.opps.filter(o => o.l > 0), o => o.l * 1000 - o.gd);
    D.oppPerfect = D.opps.filter(o => o.n >= 3 && o.w === o.n).sort((a, b) => b.n - a.n).slice(0, 3);
    // Gol / asist
    const HT = {}, BR = {}, OS = {}; let ev_us_total = 0, ev_us_ast = 0;
    const G = {}, A = {}, PA = {}, hats = [], BK = [0, 0, 0, 0, 0, 0].map(() => ({ f: 0, a: 0 }));
    const bIdx = b => b <= 15 ? 0 : b <= 30 ? 1 : b <= 45 ? 2 : b <= 60 ? 3 : b <= 75 ? 4 : 5;
    let goalNo = 0, winNo = 0; const GM = [1, 50, 100, 250, 500, 1000], WM = [1, 50, 100, 250, 500], miles = [];
    M.forEach(x => {
        const per = {}, us = x.ev.filter(ev => ev && ev.type === 'US');
        const add = (s, a) => { s = String(s || '').trim(); a = String(a || '').trim(); if (s) { G[s] = (G[s] || 0) + 1; per[s] = (per[s] || 0) + 1; } if (a) A[a] = (A[a] || 0) + 1; if (s && a) { const k = a + ' → ' + s; PA[k] = (PA[k] || 0) + 1; } };
        if (us.length) us.forEach(ev => add(ev.scorer, ev.assist)); else { (x.lg || []).forEach(g => add(g, '')); (x.la || []).forEach(a => add('', a)); }
        Object.keys(per).forEach(n => { if (per[n] >= 3) { hats.push({ n, c: per[n], x }); HT[n] = (HT[n] || 0) + 1; } else if (per[n] === 2) BR[n] = (BR[n] || 0) + 1; });
        ev_us_total += us.length; ev_us_ast += us.filter(ev => String(ev.assist || '').trim()).length;
        x.ev.forEach(ev => { if (ev && ev.type === 'OPP' && String(ev.scorer || '').trim()) { const k = String(ev.scorer).trim(); OS[k] = (OS[k] || 0) + 1; } });
        x.ev.forEach(ev => { if (!ev || !/^(US|OPP|OG)$/.test(ev.type)) return; const m = String(ev.min == null ? '' : ev.min).match(/(\d+)/); if (m) BK[bIdx(parseInt(m[1]))][ev.type === 'US' ? 'f' : 'a']++; });
        if (x.gf) { const before = goalNo; goalNo += x.gf; GM.forEach(k => { if (before < k && goalNo >= k) { const ev = us.length === x.gf ? us[k - before - 1] : null; miles.push({ k, type: 'g', x, who: ev && ev.scorer }); } }); }
        if (x.r === 'W') { winNo++; if (WM.indexOf(winNo) !== -1) miles.push({ k: winNo, type: 'w', x }); }
    });
    const rank = (o, n) => Object.keys(o).map(k => ({ n: k, v: o[k] })).sort((a, b) => b.v - a.v).slice(0, n);
    D.scorers = rank(G, 8); D.assists = rank(A, 8); D.duos = rank(PA, 3); D.hats = hats; D.BK = BK; D.miles = miles;
    const GA = {}; Object.keys(G).forEach(k => GA[k] = (GA[k] || 0) + G[k]); Object.keys(A).forEach(k => GA[k] = (GA[k] || 0) + A[k]);
    D.contrib = rank(GA, 4).map(x => Object.assign(x, { g: G[x.n] || 0, a: A[x.n] || 0 }));
    D.nScorers = Object.keys(G).length;

    // ---- Yeni istatistikler ----
    D.last = M.slice(-8).reverse();
    D.trend = []; if (M.length >= 4) { const w = Math.min(5, M.length); for (let i = w - 1; i < M.length; i++) { const a = M.slice(i - w + 1, i + 1); D.trend.push({ v: a.reduce((q, y) => q + (y.r === 'W' ? 3 : y.r === 'D' ? 1 : 0), 0) / w, x: M[i] }); } D.trendW = w; }
    const mg = { w3: 0, w2: 0, w1: 0, d: 0, l1: 0, l2: 0, l3: 0 };
    sc.forEach(x => { const d = x.gf - x.ga; if (d === 0) mg.d++; else if (d > 0) mg['w' + Math.min(3, d)]++; else mg['l' + Math.min(3, -d)]++; });
    D.margins = mg;
    const SR = D.seasons.filter(q => q.n >= 2), best = (f, hi) => SR.length ? SR.slice().sort((a, b) => hi ? f(b) - f(a) : f(a) - f(b))[0] : null;
    D.sRec = { ppg: best(q => q.ppg, true), gf: best(q => q.gf / (q.sn || 1), true), ga: best(q => q.ga / (q.sn || 1), false), w: best(q => q.w, true) };
    D.gsrc = { tot: ev_us_total, ast: ev_us_ast, h1: BK[0].f + BK[1].f + BK[2].f, h2: BK[3].f + BK[4].f + BK[5].f, late: BK[5].f, lateA: BK[5].a, h1a: BK[0].a + BK[1].a + BK[2].a, h2a: BK[3].a + BK[4].a + BK[5].a };
    D.oppScorers = rank(OS, 6);
    const brNames = Array.from(new Set(Object.keys(BR).concat(Object.keys(HT))));
    D.brace = brNames.map(n => ({ n, b: BR[n] || 0, h: HT[n] || 0 })).sort((a, b) => b.h - a.h || b.b - a.b).slice(0, 6);
    const OL = D.opps;
    D.oppFav5 = OL.filter(o => o.w > 0).sort((a, b) => b.w - a.w || b.gd - a.gd || b.n - a.n).slice(0, 5);
    D.oppNight5 = OL.filter(o => o.l > 0).sort((a, b) => b.l - a.l || a.gd - b.gd).slice(0, 5);
    D.oppGF = OL.filter(o => o.gf > 0).sort((a, b) => b.gf - a.gf).slice(0, 4); D.oppGA = OL.filter(o => o.ga > 0).sort((a, b) => b.ga - a.ga).slice(0, 4);
    // Skor dağılımı
    const SL = {}; sc.forEach(x => { const k = x.gf + '-' + x.ga; (SL[k] = SL[k] || { k, n: 0, r: x.r }).n++; });
    D.scores = Object.values(SL).sort((a, b) => b.n - a.n).slice(0, 8);
    // Kupalar
    D.trophies = []; D.runner = 0;
    try {
        const our = team.toLowerCase();
        (tournamentsList || []).forEach(t => {
            const won = [];
            seasonsList.forEach(s => { const c = trophyData[s] && trophyData[s][t.id]; if (!c) return; if (c.champion && homeIsUs(c.champion.name, our)) won.push(s); else if (c.runnerUp && homeIsUs(c.runnerUp.name, our)) D.runner++; });
            if (won.length) D.trophies.push({ name: t.name, logo: t.logoUrl, color: t.colorHex, seasons: won });
        });
        D.trophies.sort((a, b) => b.seasons.length - a.seasons.length);
    } catch (e) {}
    D.nTrophy = D.trophies.reduce((s, t) => s + t.seasons.length, 0);

    // Eleme turları (kendi takımının oynadığı eleme maçları) + kupa takvimi + transfer rekorları
    D.ko = [];
    try {
        const our = team.toLowerCase(), W = k => { const n = v => (v === '' || v == null || isNaN(parseInt(v))) ? null : parseInt(v), h1 = n(k.homeScore), a1 = n(k.awayScore), h2 = n(k.homeScore2), a2 = n(k.awayScore2); if (h1 === null || a1 === null) return ''; const l2 = h2 !== null && a2 !== null, H = h1 + (l2 ? a2 : 0), A = a1 + (l2 ? h2 : 0); if (H !== A) return H > A ? 'h' : 'a'; const ph = n(k.penHome), pa = n(k.penAway); return (ph !== null && pa !== null && ph !== pa) ? (ph > pa ? 'h' : 'a') : ''; };
        const ST = [['Final', gtCrL('Final', 'Finals')], ['Yarı Final', gtCrL('Yarı final', 'Semi-finals')], ['Çeyrek Final', gtCrL('Çeyrek final', 'Quarter-finals')], ['Son 16', gtCrL('Son 16', 'Round of 16')], ['Son 32', gtCrL('Son 32', 'Round of 32')]], acc = {};
        Object.keys(customTournamentsData || {}).forEach(se => (customTournamentsData[se] || []).forEach(t => (t.knockouts || []).forEach(k => {
            if (!k || !ST.some(q => q[0] === k.stage)) return; const hu = homeIsUs(k.home, our), au = homeIsUs(k.away, our); if (!hu && !au) return;
            const a = acc[k.stage] = acc[k.stage] || { n: 0, w: 0, l: 0 }, w = W(k); a.n++; if (w === (hu ? 'h' : 'a')) a.w++; else if (w) a.l++;
        })));
        D.ko = ST.filter(q => acc[q[0]]).map(q => Object.assign({ k: q[1] }, acc[q[0]]));
    } catch (e) {}
    D.cal = seasonsList.map(se => ({ s: se, t: D.trophies.filter(t => t.seasons.indexOf(se) !== -1) })).filter(q => q.t.length);
    if (ctx === 'kulup' && typeof transferData !== 'undefined') {
        const top = a => (a || []).filter(t => (parseInt(t.fee) || 0) > 0).slice().sort((x, y) => (y.fee || 0) - (x.fee || 0)).slice(0, 4);
        D.trk = { in: top(transferData.in), out: top(transferData.out) };
    }
    // Transferler (yalnızca kulüp)
    if (ctx === 'kulup' && typeof transferData !== 'undefined') {
        const sum = a => (a || []).reduce((s, t) => s + (parseInt(t.fee) || 0), 0), big = a => (a || []).slice().sort((x, y) => (y.fee || 0) - (x.fee || 0))[0];
        D.tr = { inN: (transferData.in || []).length, outN: (transferData.out || []).length, spent: sum(transferData.in), earned: sum(transferData.out), bigIn: big(transferData.in), bigOut: big(transferData.out) };
    }
    // Finans (yalnızca kulüp): transfer verisinden
    if (ctx === 'kulup' && typeof transferData !== 'undefined' && ((transferData.in || []).length || (transferData.out || []).length)) {
        const ins = transferData.in || [], outs = transferData.out || [], fee = t => parseInt(t && t.fee) || 0, sum = a => a.reduce((s, t) => s + fee(t), 0), avg = (a, f) => { const v = a.map(f).filter(x => x > 0); return v.length ? v.reduce((s, x) => s + x, 0) / v.length : 0; };
        const nk = x => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
        const same = (a, b) => { a = nk(a); b = nk(b); if (!a || !b) return false; if (a === b) return true; const x = a.split(' '), y = b.split(' '); return x.length > 1 && y.length > 1 && x[x.length - 1] === y[y.length - 1] && x[0][0] === y[0][0]; };
        const contrib = n => { let g = 0, a = 0; Object.keys(G).forEach(k => { if (same(k, n)) g += G[k]; }); Object.keys(A).forEach(k => { if (same(k, n)) a += A[k]; }); return { g, a, ga: g + a }; };
        const kindOf = t => t.kind === 'loan' ? 'loan' : fee(t) > 0 ? 'paid' : 'free';
        const F = { spent: sum(ins), earned: sum(outs), nIn: ins.length, nOut: outs.length };
        F.net = F.earned - F.spent;
        F.avgIn = avg(ins.filter(t => kindOf(t) === 'paid'), fee); F.avgOut = avg(outs.filter(t => kindOf(t) === 'paid'), fee);
        const pts = M.reduce((s, x) => s + (x.r === 'W' ? 3 : x.r === 'D' ? 1 : 0), 0);
        F.perPt = pts && F.spent ? F.spent / pts : 0; F.pts = pts;
        const ss = [...new Set([].concat(seasonsList, ins.map(t => t.season), outs.map(t => t.season)))].filter(Boolean).sort();
        F.seasons = ss.map(se => { const i = ins.filter(t => t.season === se), o = outs.filter(t => t.season === se); return { s: se, spent: sum(i), earned: sum(o), net: sum(o) - sum(i), nIn: i.length, nOut: o.length }; }).filter(q => q.nIn || q.nOut);
        F.kinds = ['paid', 'free', 'loan'].map(k => ({ k, in: ins.filter(t => kindOf(t) === k).length, out: outs.filter(t => kindOf(t) === k).length }));
        const paid = ins.filter(t => kindOf(t) === 'paid').map(t => Object.assign({ name: t.name, fee: fee(t), season: t.season }, contrib(t.name)));
        F.roiGood = paid.filter(x => x.ga > 0).sort((a, b) => a.fee / a.ga - b.fee / b.ga).slice(0, 3);
        F.roiBad = paid.filter(x => x.ga === 0).sort((a, b) => b.fee - a.fee).slice(0, 3);
        F.pl = outs.map(o => { const i = ins.filter(t => same(t.name, o.name) && kindOf(t) !== 'loan'); if (!i.length || kindOf(o) === 'loan') return null; const b = i.slice().sort((x, y) => String(x.season).localeCompare(String(y.season)))[0]; return { name: o.name, buy: fee(b), sell: fee(o), p: fee(o) - fee(b), s1: b.season, s2: o.season }; }).filter(Boolean).sort((a, b) => Math.abs(b.p) - Math.abs(a.p)).slice(0, 4);
        const C = {}, addC = (t, dir) => { const k = String(t.team || '').trim(); if (!k || /^unknown$|^bilinmiyor$/i.test(k)) return; const c = C[k] = C[k] || { c: k, in: 0, out: 0, nIn: 0, nOut: 0 }; if (dir === 'in') { c.in += fee(t); c.nIn++; } else { c.out += fee(t); c.nOut++; } };
        ins.forEach(t => addC(t, 'in')); outs.forEach(t => addC(t, 'out'));
        F.clubs = Object.values(C).sort((a, b) => (b.in + b.out) - (a.in + a.out) || (b.nIn + b.nOut) - (a.nIn + a.nOut)).slice(0, 4);
        F.age = { in: avg(ins, t => parseInt(t.age) || 0), out: avg(outs, t => parseInt(t.age) || 0) }; F.ovr = { in: avg(ins, t => parseInt(t.ovr) || 0), out: avg(outs, t => parseInt(t.ovr) || 0) };
        const pi = ins.filter(t => kindOf(t) === 'paid' && (parseInt(t.ovr) || 0) > 0); F.perOvr = pi.length ? pi.reduce((s, t) => s + fee(t), 0) / pi.reduce((s, t) => s + (parseInt(t.ovr) || 0), 0) : 0;
        const fr = ins.filter(t => kindOf(t) === 'free').map(t => contrib(t.name)), ln = ins.filter(t => kindOf(t) === 'loan').map(t => contrib(t.name));
        F.free = { n: fr.length, g: fr.reduce((s, x) => s + x.g, 0), a: fr.reduce((s, x) => s + x.a, 0) }; F.loan = { n: ln.length, g: ln.reduce((s, x) => s + x.g, 0), a: ln.reduce((s, x) => s + x.a, 0) };
        D.fin = F;
    }

    // Oyuncu değerleri (yalnızca kulüp): kadro sayfasındaki sözleşme & finans kayıtlarından
    if (ctx === 'kulup' && typeof squadData !== 'undefined' && typeof gtfKeys === 'function') {
        const nk = x => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
        const same = (a, b) => { a = nk(a); b = nk(b); if (!a || !b) return false; if (a === b) return true; const x = a.split(' '), y = b.split(' '); return x.length > 1 && y.length > 1 && x[x.length - 1] === y[y.length - 1] && x[0][0] === y[0][0]; };
        const contrib = n => { let g = 0, a = 0; Object.keys(G).forEach(k => { if (same(k, n)) g += G[k]; }); Object.keys(A).forEach(k => { if (same(k, n)) a += A[k]; }); return { g, a, ga: g + a }; };
        const pls = (squadData.astakim || []).filter(p => p && p.name && !p.isArchived && p.fin && gtfKeys(p).length);
        if (pls.length) {
            const rows = pls.map(p => { const k = gtfLatestKey(p), d = p.fin[k] || {}; return Object.assign({ name: p.name, pos: p.pos || '', key: k, v: d.value, w: d.wage, chg: d.valueChg, left: d.contractLeft, clause: d.clause }, contrib(p.name)); });
            const sm = (a, f) => a.reduce((s, x) => s + (f(x) || 0), 0), hv = rows.filter(r => r.v > 0), hw = rows.filter(r => r.w > 0);
            const P = { n: rows.length, nV: hv.length, nW: hw.length, totV: sm(hv, r => r.v), totW: sm(hw, r => r.w) };
            P.avgV = hv.length ? P.totV / hv.length : 0; P.avgW = hw.length ? P.totW / hw.length : 0; P.clause = sm(rows, r => r.clause);
            P.topV = hv.slice().sort((a, b) => b.v - a.v).slice(0, 4); P.topW = hw.slice().sort((a, b) => b.w - a.w).slice(0, 4);
            P.rise = rows.filter(r => r.chg > 0).sort((a, b) => b.chg - a.chg).slice(0, 3); P.fall = rows.filter(r => r.chg < 0).sort((a, b) => a.chg - b.chg).slice(0, 3);
            P.exp = rows.filter(r => r.left != null && r.left <= 12).sort((a, b) => a.left - b.left).slice(0, 4);
            P.effGood = hw.filter(r => r.ga > 0).sort((a, b) => a.w / a.ga - b.w / b.ga).slice(0, 3); P.effBad = hw.filter(r => r.ga === 0).sort((a, b) => b.w - a.w).slice(0, 3);
            const keys = [...new Set([].concat(...pls.map(p => gtfKeys(p))))].sort((a, b) => gtfKeyOrder(a) - gtfKeyOrder(b)).slice(-8);
            P.trend = keys.map(k => { let v = 0, w = 0; pls.forEach(p => { const ks = gtfKeys(p).filter(x => gtfKeyOrder(x) <= gtfKeyOrder(k)); if (!ks.length) return; const d = p.fin[ks[ks.length - 1]]; v += d.value || 0; w += d.wage || 0; }); return { k, v, w }; });
            if (P.nV || P.nW) D.pv = P;
        }
    }
    return D;
}

// ---------------- Görünüm yardımcıları ----------------
function gtCrLogo(name, cls) { let u = ''; try { u = getTeamLogoByName(name) || ''; } catch (e) {} return u ? `<img class="${cls || 'cr-lg'}" src="${gtCrE(u)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">` : ''; }
function gtCrFace(name) { let u = ''; try { u = getPlayerPhotoByName(name) || ''; } catch (e) {} return u && !/ui-avatars/.test(u) ? `<img class="cr-face" src="${gtCrE(u)}" alt="" loading="lazy" onerror="this.outerHTML='<span class=&quot;cr-face&quot;>${gtCrE(String(name).charAt(0))}</span>'">` : `<span class="cr-face">${gtCrE(String(name).charAt(0))}</span>`; }
function gtCrMoney(n) { n = n || 0; const a = Math.abs(n), t = x => String(x).replace(/\.0$/, ''); return (n < 0 ? '-' : '') + '€' + (a >= 1e9 ? t((a / 1e9).toFixed(2).replace(/0$/, '')) + 'B' : a >= 1e6 ? t((a / 1e6).toFixed(a >= 1e7 ? 0 : 1)) + 'M' : a >= 1e4 ? Math.round(a / 1e3) + 'K' : a >= 1e3 ? t((a / 1e3).toFixed(1)) + 'K' : Math.round(a)); }
function gtCrWdl(r, h) { const n = r.n || 1; return `<span class="cr-wdl" style="height:${h || 6}px"><i class="w" style="width:${r.w * 100 / n}%"></i><i class="d" style="width:${r.d * 100 / n}%"></i><i class="l" style="width:${r.l * 100 / n}%"></i></span>`; }
function gtCrMatchLine(x) { return x ? `<span class="cr-ml">${gtCrLogo(x.opp)}<b>${gtCrE(x.opp)}</b><em>${gtCrE(x.s)} · ${x.loc === 'H' ? gtCrL('İç saha', 'Home') : x.loc === 'A' ? gtCrL('Deplasman', 'Away') : gtCrL('Tarafsız', 'Neutral')}</em></span>` : ''; }
function gtCrDonut(r) {
    const C = 2 * Math.PI * 42, n = r.n || 1; let off = 0;
    const seg = (v, c) => { const len = v / n * C, s = `<circle cx="50" cy="50" r="42" fill="none" stroke="${c}" stroke-width="11" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-off}" transform="rotate(-90 50 50)"/>`; off += len; return v ? s : ''; };
    return `<svg class="cr-donut" viewBox="0 0 100 100"><circle cx="50" cy="50" r="42" fill="none" stroke="rgba(148,163,184,.14)" stroke-width="11"/>${seg(r.w, '#22c55e')}${seg(r.d, '#eab308')}${seg(r.l, '#ef4444')}<text x="50" y="49" text-anchor="middle" class="cr-dn">${Math.round(r.wp)}%</text><text x="50" y="63" text-anchor="middle" class="cr-dl">${gtCrL('GALİBİYET', 'WIN RATE')}</text></svg>`;
}
function gtCrSeasonChart(S) {
    if (S.length < 2) return '';
    const W = 560, H = 150, pl = 26, pr = 12, pt = 14, pb = 24, iw = W - pl - pr, ih = H - pt - pb, mx = Math.max(1, ...S.map(s => Math.max(s.gf, s.ga)));
    const x = i => pl + (S.length === 1 ? iw / 2 : i * iw / (S.length - 1)), y = v => pt + ih - v / 3 * ih, bw = Math.min(16, iw / S.length / 3);
    let g = '';
    [0, 1, 2, 3].forEach(v => { g += `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" class="cr-gl"/><text x="${pl - 6}" y="${y(v) + 3}" text-anchor="end" class="cr-ax">${v}</text>`; });
    S.forEach((s, i) => {
        const hf = s.gf / mx * ih * .55, ha = s.ga / mx * ih * .55;
        g += `<rect x="${x(i) - bw - 1}" y="${pt + ih - hf}" width="${bw}" height="${hf}" rx="2" class="cr-bf"><title>${s.s}: ${s.gf} ${gtCrL('attı', 'for')}</title></rect><rect x="${x(i) + 1}" y="${pt + ih - ha}" width="${bw}" height="${ha}" rx="2" class="cr-ba"><title>${s.s}: ${s.ga} ${gtCrL('yedi', 'against')}</title></rect>`;
        g += `<text x="${x(i)}" y="${H - 7}" text-anchor="middle" class="cr-ax">${gtCrE(s.s)}</text>`;
    });
    g += `<polyline points="${S.map((s, i) => x(i) + ',' + y(s.ppg)).join(' ')}" class="cr-ln"/>`;
    S.forEach((s, i) => { g += `<circle cx="${x(i)}" cy="${y(s.ppg)}" r="4" class="cr-pt"><title>${s.s}: ${s.ppg.toFixed(2)} ${gtCrL('puan/maç', 'pts/match')}</title></circle><text x="${x(i)}" y="${y(s.ppg) - 8}" text-anchor="middle" class="cr-pv">${s.ppg.toFixed(2)}</text>`; });
    return `<svg class="cr-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">${g}</svg><div class="cr-leg"><span><i class="ln"></i>${gtCrL('Maç başı puan', 'Points per match')}</span><span><i class="bf"></i>${gtCrL('Atılan gol', 'Goals for')}</span><span><i class="ba"></i>${gtCrL('Yenen gol', 'Goals against')}</span></div>`;
}
function gtCrMinutes(BK) {
    const L = ["1–15'", "16–30'", "31–45'", "46–60'", "61–75'", "76–90+'"], mx = Math.max(1, ...BK.map(b => Math.max(b.f, b.a)));
    if (!BK.some(b => b.f || b.a)) return `<p class="cr-none">${gtCrL('Gol dakikası girilmiş maç yok.', 'No matches with goal minutes yet.')}</p>`;
    return `<div class="cr-min">${BK.map((b, i) => `<div><span class="f" style="height:${b.f / mx * 100}%"><b>${b.f || ''}</b></span><span class="a" style="height:${b.a / mx * 100}%"><b>${b.a || ''}</b></span><em>${L[i]}</em></div>`).join('')}</div><div class="cr-leg"><span><i class="bf"></i>${gtCrL('Attığımız', 'Scored')}</span><span><i class="ba"></i>${gtCrL('Yediğimiz', 'Conceded')}</span></div>`;
}


function gtCrTrendChart(T) {
    if (!T || T.length < 2) return `<p class="cr-none">${gtCrL('Form grafiği için en az 4 maç gerekli.', 'At least 4 matches are needed.')}</p>`;
    const W = 420, H = 130, pl = 24, pr = 10, pt = 14, pb = 12, iw = W - pl - pr, ih = H - pt - pb, x = i => pl + i * iw / (T.length - 1), y = v => pt + ih - v / 3 * ih;
    let g = ''; [0, 1, 2, 3].forEach(v => { g += `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" class="cr-gl"/><text x="${pl - 6}" y="${y(v) + 3}" text-anchor="end" class="cr-ax">${v}</text>`; });
    const avg = T.reduce((q, t) => q + t.v, 0) / T.length;
    g += `<line x1="${pl}" x2="${W - pr}" y1="${y(avg)}" y2="${y(avg)}" class="cr-avg"/>`;
    g += `<polygon points="${pl},${y(0)} ${T.map((t, i) => x(i) + ',' + y(t.v)).join(' ')} ${x(T.length - 1)},${y(0)}" class="cr-area"/><polyline points="${T.map((t, i) => x(i) + ',' + y(t.v)).join(' ')}" class="cr-ln"/>`;
    T.forEach((t, i) => { if (T.length <= 24 || i === T.length - 1) g += `<circle cx="${x(i)}" cy="${y(t.v)}" r="3.2" class="cr-pt"><title>${gtCrE(t.x.s + ' · ' + t.x.opp)}: ${t.v.toFixed(2)}</title></circle>`; });
    const last = T[T.length - 1];
    return `<svg class="cr-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">${g}</svg><div class="cr-leg"><span><i class="ln"></i>${gtCrL('Son 5 maç puan ortalaması', 'Points avg., last 5')}</span><span>${gtCrL('Şu an', 'Now')}: <b class="cr-nowv">${last.v.toFixed(2)}</b></span><span>${gtCrL('Ortalama', 'Average')}: ${avg.toFixed(2)}</span></div>`;
}

function gtCrCumChart(M) {
    const sc = M.filter(x => x.gf !== null && x.ga !== null); if (sc.length < 3) return `<p class="cr-none">${gtCrL('Grafik için en az 3 skorlu maç gerekli.', 'At least 3 scored matches needed.')}</p>`;
    const W = 640, H = 170, pl = 28, pr = 10, pt = 12, pb = 20, iw = W - pl - pr, ih = H - pt - pb, n = sc.length;
    let cum = 0; const cs = sc.map(x => (cum += x.gf - x.ga)), ds = sc.map(x => x.gf - x.ga);
    const hi = Math.max(1, ...cs, ...ds), lo = Math.min(0, ...cs, ...ds), rng = (hi - lo) || 1, y = v => pt + ih - (v - lo) / rng * ih, bw = Math.max(2, Math.min(18, iw / n * .6)), x = i => pl + (i + .5) * iw / n;
    let g = `<line x1="${pl}" x2="${W - pr}" y1="${y(0)}" y2="${y(0)}" class="cr-gl" style="stroke:rgba(148,163,184,.35)"/>`;
    [hi, lo].forEach(v => { g += `<text x="${pl - 5}" y="${y(v) + 3}" text-anchor="end" class="cr-ax">${v > 0 ? '+' : ''}${v}</text>`; });
    let prevS = null;
    sc.forEach((m, i) => {
        const d = ds[i], top = Math.min(y(0), y(d)), h = Math.max(2, Math.abs(y(d) - y(0)));
        g += `<rect x="${x(i) - bw / 2}" y="${d === 0 ? y(0) - 1 : top}" width="${bw}" height="${d === 0 ? 2 : h}" rx="2" class="cr-cb ${m.r}"><title>${gtCrE(m.s + ' · ' + m.opp + ' ' + m.gf + '–' + m.ga)}</title></rect>`;
        if (m.s !== prevS) { g += `<line x1="${x(i) - iw / n / 2}" x2="${x(i) - iw / n / 2}" y1="${pt}" y2="${pt + ih}" class="cr-sep"/><text x="${x(i) - iw / n / 2 + 4}" y="${H - 6}" class="cr-ax">${gtCrE(m.s)}</text>`; prevS = m.s; }
    });
    g += `<polyline points="${cs.map((v, i) => x(i) + ',' + y(v)).join(' ')}" class="cr-ln"/><circle cx="${x(n - 1)}" cy="${y(cs[n - 1])}" r="3.6" class="cr-pt"/>`;
    return `<svg class="cr-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">${g}</svg><div class="cr-leg"><span><i class="ln"></i>${gtCrL('Toplam averaj', 'Cumulative goal difference')}</span><span><i class="gw"></i>${gtCrL('Maç farkı (galibiyet)', 'Match margin (win)')}</span><span><i class="gl"></i>${gtCrL('Yenilgi', 'Defeat')}</span></div>`;
}

function gtCrFinChart(rows) {
    if (!rows.length) return `<p class="cr-none">${gtCrL('Henüz transfer yok.', 'No transfers yet.')}</p>`;
    const W = 640, H = 190, pl = 40, pr = 10, pt = 14, pb = 34, iw = W - pl - pr, ih = H - pt - pb, n = rows.length;
    const mx = Math.max(1, ...rows.map(r => Math.max(r.spent, r.earned))), y0 = pt + ih / 2, k = (ih / 2 - 4) / mx, bw = Math.max(8, Math.min(34, iw / n * .3));
    let g = `<line x1="${pl}" x2="${W - pr}" y1="${y0}" y2="${y0}" style="stroke:rgba(148,163,184,.35)"/><text x="${pl - 6}" y="${pt + 8}" text-anchor="end" class="cr-ax">${gtCrMoney(mx)}</text><text x="${pl - 6}" y="${pt + ih}" text-anchor="end" class="cr-ax">${gtCrMoney(mx)}</text>`;
    rows.forEach((r, i) => {
        const cx = pl + (i + .5) * iw / n, he = r.earned * k, hs = r.spent * k;
        g += `<rect x="${cx - bw - 1}" y="${y0 - he}" width="${bw}" height="${Math.max(r.earned ? 2 : 0, he)}" rx="3" class="cr-fb e"><title>${gtCrE(r.s)} · ${gtCrL('Gelir', 'Income')} ${gtCrMoney(r.earned)}</title></rect>`;
        g += `<rect x="${cx + 1}" y="${y0}" width="${bw}" height="${Math.max(r.spent ? 2 : 0, hs)}" rx="3" class="cr-fb s"><title>${gtCrE(r.s)} · ${gtCrL('Harcama', 'Spent')} ${gtCrMoney(r.spent)}</title></rect>`;
        g += `<text x="${cx}" y="${H - 18}" text-anchor="middle" class="cr-ax">${gtCrE(r.s)}</text><text x="${cx}" y="${H - 5}" text-anchor="middle" class="cr-ax ${r.net >= 0 ? 'p' : 'n'}">${r.net > 0 ? '+' : ''}${gtCrMoney(r.net)}</text>`;
    });
    return `<svg class="cr-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">${g}</svg><div class="cr-leg"><span><i class="gw"></i>${gtCrL('Satış geliri', 'Sales income')}</span><span><i class="gl"></i>${gtCrL('Transfer harcaması', 'Transfer spend')}</span></div>`;
}
function gtCrValChart(rows) {
    const rs = rows.filter(r => r.v > 0); if (rs.length < 1) return `<p class="cr-none">${gtCrL('Henüz piyasa değeri kaydı yok.', 'No market value records yet.')}</p>`;
    const ph = { t1: gtCrL('Yaz', 'Sum'), s1: gtCrL('Ara', 'Mid'), t2: gtCrL('Kış', 'Win'), s2: gtCrL('Haz', 'End') };
    const W = 640, H = 190, pl = 40, pr = 10, pt = 22, pb = 34, iw = W - pl - pr, ih = H - pt - pb, n = rs.length, mx = Math.max(1, ...rs.map(r => r.v)), bw = Math.max(10, Math.min(46, iw / n * .55));
    let g = `<line x1="${pl}" x2="${W - pr}" y1="${pt + ih}" y2="${pt + ih}" style="stroke:rgba(148,163,184,.35)"/>`, pts = [];
    rs.forEach((r, i) => {
        const cx = pl + (i + .5) * iw / n, h = Math.max(2, r.v / mx * ih), pr0 = i ? rs[i - 1].v : 0, up = r.v >= pr0;
        g += `<rect x="${cx - bw / 2}" y="${pt + ih - h}" width="${bw}" height="${h}" rx="3" class="cr-fb ${i && !up ? 's' : 'e'}"><title>${gtCrE(r.k.replace('|', ' · '))} · ${gtCrMoney(r.v)}</title></rect>`;
        g += `<text x="${cx}" y="${pt + ih - h - 5}" text-anchor="middle" class="cr-ax">${gtCrMoney(r.v)}</text>`;
        const p = r.k.split('|'); g += `<text x="${cx}" y="${H - 18}" text-anchor="middle" class="cr-ax">${gtCrE(p[0])}</text><text x="${cx}" y="${H - 5}" text-anchor="middle" class="cr-ax">${gtCrE(ph[p[1]] || p[1] || '')}</text>`;
    });
    return `<svg class="cr-chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">${g}</svg><div class="cr-leg"><span><i class="gw"></i>${gtCrL('Kadro değeri arttı', 'Squad value up')}</span><span><i class="gl"></i>${gtCrL('Düştü', 'Down')}</span></div>`;
}
function gtCrMargins(m) {
    const rows = [['w3', gtCrL('3+ farkla galibiyet', 'Win by 3+'), 'W'], ['w2', gtCrL('2 farkla galibiyet', 'Win by 2'), 'W'], ['w1', gtCrL('1 farkla galibiyet', 'Win by 1'), 'W'], ['d', gtCrL('Beraberlik', 'Draw'), 'D'], ['l1', gtCrL('1 farkla yenilgi', 'Lose by 1'), 'L'], ['l2', gtCrL('2 farkla yenilgi', 'Lose by 2'), 'L'], ['l3', gtCrL('3+ farkla yenilgi', 'Lose by 3+'), 'L']];
    const mx = Math.max(1, ...rows.map(r => m[r[0]]));
    return rows.map(r => `<div class="cr-mg ${r[2]}"><span>${r[1]}</span><i><u style="width:${m[r[0]] * 100 / mx}%"></u></i><b>${m[r[0]]}</b></div>`).join('');
}
function gtCrRk(o, key, cls) { return `<div class="cr-rk">${gtCrLogo(o.opp)}<span>${gtCrE(o.opp)}</span><small>${o.w}-${o.d}-${o.l}</small><b class="${cls || ''}">${key}</b></div>`; }

// ---------------- Panel ----------------
function gtCrRender() {
    const ctx = matchContext === 'milli' ? 'milli' : 'kulup', L = gtCrL;
    let D; try { D = gtCrData(ctx, GTCR.tour); } catch (e) { console.error(e); return `<div class="cr"><p class="cr-none">${L('İstatistikler hesaplanamadı.', 'Stats could not be calculated.')}</p></div>`; }
    if (GTCR.tour !== 'all' && D.tours.indexOf(GTCR.tour) === -1) { GTCR.tour = 'all'; D = gtCrData(ctx, 'all'); }
    const R = D.rec, f1 = n => (Math.round(n * 10) / 10).toFixed(1), f2 = n => n.toFixed(2), per = (a, b) => b ? f2(a / b) : '–';
    const head = `<div class="cr-top">
        <div class="cr-id">${gtCrLogo(D.team, 'cr-crest')}<div><span>${L('Kariyer istatistikleri', 'Career statistics')}</span><h2>${gtCrE(D.team || L('Takım seçilmedi', 'No team set'))}</h2></div></div>
        <div class="cr-ctl">
            <select onchange="gtCrSetTour(this.value)" title="${L('Turnuva filtresi', 'Competition filter')}"><option value="all">${L('Tüm turnuvalar', 'All competitions')}</option>${D.tours.map(t => `<option value="${gtCrE(t)}"${GTCR.tour === t ? ' selected' : ''}>${gtCrE(t)}</option>`).join('')}</select>
            <div class="cr-seg"><button type="button" class="${ctx === 'kulup' ? 'on' : ''}" onclick="gtCrSetCtx('kulup')">${L('Kulüp', 'Club')}</button><button type="button" class="${ctx === 'milli' ? 'on' : ''}" onclick="gtCrSetCtx('milli')">${L('Milli', 'National')}</button></div>
        </div></div>`;
    if (!R.n) return `<div class="cr">${head}<div class="cr-empty"><i class="fa-solid fa-chart-line"></i><b>${L('Henüz oynanmış maç yok', 'No played matches yet')}</b><span>${L('Fikstürden ya da Maçlar sayfasından skor girdikçe bu panel dolacak.', 'This panel fills up as you enter results from the fixtures or the Matches page.')}</span></div></div>`;

    const st = D.st, stCard = (ic, lbl, s, unit) => `<div class="cr-st"><i class="fa-solid ${ic}"></i><b>${s.best}</b><span>${lbl}</span><em>${s.best && s.from ? gtCrE(s.from.s === s.to.s ? s.from.s : s.from.s + ' → ' + s.to.s) : '–'}${s.cur > 1 && s.cur === s.best ? ` · <u>${L('sürüyor', 'ongoing')}</u>` : ''}</em></div>`;
    const cur = st.win.cur ? [st.win.cur, L('maçtır kazanıyor', 'wins in a row'), 'w'] : st.unb.cur ? [st.unb.cur, L('maçtır yenilmiyor', 'unbeaten'), 'd'] : [st.lose.cur, L('maçtır kaybediyor', 'losses in a row'), 'l'];
    const last = D.M.slice(-12), rc = D.records;
    const recRow = (ic, lbl, x, cls) => x ? `<div class="cr-rr"><i class="fa-solid ${ic} ${cls}"></i><div><span>${lbl}</span>${gtCrMatchLine(x)}</div><b class="${x.r}">${x.gf}–${x.ga}</b></div>` : '';
    const split = (lbl, ic, r) => `<div class="cr-sp"><h4><i class="fa-solid ${ic}"></i>${lbl}<em>${r.n} ${L('maç', 'matches')}</em></h4>${r.n ? `${gtCrWdl(r, 8)}<div class="cr-sp3"><span><b class="W">${r.w}</b>${L('G', 'W')}</span><span><b class="D">${r.d}</b>${L('B', 'D')}</span><span><b class="L">${r.l}</b>${L('M', 'L')}</span></div><div class="cr-kv"><span>${L('Galibiyet', 'Win rate')}<b>%${Math.round(r.wp)}</b></span><span>${L('Puan/maç', 'Pts/match')}<b>${f2(r.ppg)}</b></span><span>${L('Gol', 'Goals')}<b>${r.gf}–${r.ga}</b></span><span>${L('Gol yemeden', 'Clean sheets')}<b>${r.cs}</b></span></div>` : `<p class="cr-none">–</p>`}</div>`;
    const bar = (list, cls) => { const mx = Math.max(1, ...list.map(x => x.v)); return list.length ? list.map((x, i) => `<div class="cr-pl"><em>${i + 1}</em>${gtCrFace(x.n)}<span>${gtCrE(x.n)}</span><i><u class="${cls}" style="width:${x.v * 100 / mx}%"></u></i><b>${x.v}</b></div>`).join('') : `<p class="cr-none">${L('Kayıt yok.', 'No records.')}</p>`; };
    const mileTxt = m => m.type === 'g' ? `<b>${m.k}.</b> ${L('gol', m.k === 1 ? 'st goal' : 'th goal')}${m.who ? ' · ' + gtCrE(m.who) : ''}` : `<b>${m.k}.</b> ${L('galibiyet', m.k === 1 ? 'st win' : 'th win')}`;

    const S = {};
    S.hero = `<section class="cr-hero">
        <div class="cr-hd">${gtCrDonut(R)}<div class="cr-hw"><div><b class="W">${R.w}</b><span>${L('Galibiyet', 'Wins')}</span></div><div><b class="D">${R.d}</b><span>${L('Beraberlik', 'Draws')}</span></div><div><b class="L">${R.l}</b><span>${L('Mağlubiyet', 'Losses')}</span></div></div></div>
        <div class="cr-kpis">
            <div class="cr-kpi"><span>${L('Maç', 'Matches')}</span><b>${R.n}</b><em>${D.seasons.length} ${L('sezon', 'seasons')}</em></div>
            <div class="cr-kpi"><span>${L('Maç başı puan', 'Points per match')}</span><b>${f2(R.ppg)}</b><em>${3 * R.w + R.d} ${L('puan', 'points')}</em></div>
            <div class="cr-kpi"><span>${L('Atılan gol', 'Goals for')}</span><b>${R.gf}</b><em>${per(R.gf, R.sn)} ${L('maç başı', 'per match')}</em></div>
            <div class="cr-kpi"><span>${L('Yenen gol', 'Goals against')}</span><b>${R.ga}</b><em>${per(R.ga, R.sn)} ${L('maç başı', 'per match')}</em></div>
            <div class="cr-kpi"><span>${L('Averaj', 'Goal difference')}</span><b class="${R.gd > 0 ? 'W' : R.gd < 0 ? 'L' : ''}">${R.gd > 0 ? '+' : ''}${R.gd}</b><em>${L('gol farkı', 'goal diff.')}</em></div>
            <div class="cr-kpi"><span>${L('Gol yemeden', 'Clean sheets')}</span><b>${R.cs}</b><em>%${R.sn ? Math.round(R.cs * 100 / R.sn) : 0} ${L('maçların', 'of matches')}</em></div>
            <div class="cr-kpi"><span>${L('Gol atamadan', 'Failed to score')}</span><b>${R.fts}</b><em>%${R.sn ? Math.round(R.fts * 100 / R.sn) : 0} ${L('maçların', 'of matches')}</em></div>
            <div class="cr-kpi gold"><span>${L('Kupa', 'Trophies')}</span><b>${D.nTrophy}</b><em>${D.runner} ${L('ikincilik', 'runner-up')}</em></div>
        </div>
    </section>`;
    S.season = `<section class="cr-card k-season"><h3><i class="fa-solid fa-chart-line"></i>${L('Sezon sezon', 'Season by season')}</h3>${gtCrSeasonChart(D.seasons)}
            <div class="cr-tw"><table class="cr-tb"><thead><tr><th>${L('Sezon', 'Season')}</th><th>${L('M', 'P')}</th><th>${L('G', 'W')}</th><th>${L('B', 'D')}</th><th>${L('M', 'L')}</th><th>${L('A', 'GF')}</th><th>${L('Y', 'GA')}</th><th>±</th><th>%</th><th>${L('P/M', 'PPG')}</th><th></th></tr></thead><tbody>
            ${D.seasons.slice().reverse().map(s => `<tr><td class="s">${gtCrE(s.s)}</td><td>${s.n}</td><td class="W">${s.w}</td><td class="D">${s.d}</td><td class="L">${s.l}</td><td>${s.gf}</td><td>${s.ga}</td><td class="${s.gd > 0 ? 'W' : s.gd < 0 ? 'L' : ''}">${s.gd > 0 ? '+' : ''}${s.gd}</td><td>${Math.round(s.wp)}</td><td><b>${f2(s.ppg)}</b></td><td class="b">${gtCrWdl(s)}</td></tr>`).join('')}</tbody></table></div></section>`;
    S.streaks = `<section class="cr-card k-streaks"><h3><i class="fa-solid fa-fire"></i>${L('Seriler ve form', 'Streaks and form')}</h3>
            <div class="cr-now ${cur[2]}"><b>${cur[0]}</b><span>${cur[1]}</span><div class="cr-form">${last.map(x => `<i class="${x.r}" title="${gtCrE(x.s + ' · ' + x.opp + (x.gf !== null ? ' ' + x.gf + '–' + x.ga : ''))}">${x.r === 'W' ? L('G', 'W') : x.r === 'D' ? L('B', 'D') : L('M', 'L')}</i>`).join('')}</div></div>
            <div class="cr-sts">${stCard('fa-trophy', L('Galibiyet serisi', 'Winning run'), st.win)}${stCard('fa-shield-halved', L('Yenilmezlik serisi', 'Unbeaten run'), st.unb)}${stCard('fa-lock', L('Gol yemeden seri', 'Clean-sheet run'), st.cs)}${stCard('fa-futbol', L('Üst üste gol atılan maç', 'Scoring run'), st.sco)}${stCard('fa-hourglass-half', L('Galibiyetsiz seri', 'Winless run'), st.now)}${stCard('fa-arrow-trend-down', L('Mağlubiyet serisi', 'Losing run'), st.lose)}</div></section>`;
    S.records = `<section class="cr-card k-records"><h3><i class="fa-solid fa-medal"></i>${L('Rekor maçlar', 'Record matches')}</h3>
            ${recRow('fa-bolt', L('En farklı galibiyet', 'Biggest win'), rc.bigWin, 'W')}${recRow('fa-skull', L('En ağır yenilgi', 'Heaviest defeat'), rc.bigLoss, 'L')}${recRow('fa-fire-flame-curved', L('En gollü maç', 'Highest-scoring match'), rc.goalFest, 'D')}${rc.mostFor && rc.mostFor !== rc.bigWin ? recRow('fa-futbol', L('Bir maçta en çok gol', 'Most goals in a match'), rc.mostFor, 'W') : ''}
            ${(rc.bigWin || rc.bigLoss) ? '' : `<p class="cr-none">${L('Skoru girilmiş maç yok.', 'No matches with scores.')}</p>`}</section>`;
    S.homeaway = `<section class="cr-card k-ha"><h3><i class="fa-solid fa-house"></i>${L('İç saha / deplasman', 'Home / away')}</h3><div class="cr-sps">${split(L('İç saha', 'Home'), 'fa-house', D.home)}${split(L('Deplasman', 'Away'), 'fa-plane', D.away)}</div></section>`;
    S.minutes = `<section class="cr-card k-min"><h3><i class="fa-solid fa-clock"></i>${L('Gol dakikaları', 'Goal minutes')}</h3>${gtCrMinutes(D.BK)}</section>`;
    S.scorers = `<section class="cr-card k-sc"><h3><i class="fa-solid fa-futbol"></i>${L('Gol krallığı', 'Top scorers')}<em>${D.nScorers} ${L('farklı oyuncu', 'different scorers')}</em></h3>${bar(D.scorers, 'g')}</section>`;
    S.assists = `<section class="cr-card k-as"><h3><i class="fa-solid fa-shoe-prints"></i>${L('Asist krallığı', 'Top assists')}</h3>${bar(D.assists, 'a')}</section>`;
    S.contrib = `<section class="cr-card k-co"><h3><i class="fa-solid fa-star"></i>${L('Gol katkısı ve ikililer', 'Goal involvement and duos')}</h3>
            ${D.contrib.length ? D.contrib.map(x => `<div class="cr-pl"><em></em>${gtCrFace(x.n)}<span>${gtCrE(x.n)}</span><small>${x.g}G + ${x.a}A</small><b>${x.v}</b></div>`).join('') : `<p class="cr-none">${L('Kayıt yok.', 'No records.')}</p>`}
            ${D.duos.length ? `<h5>${L('En verimli ikililer (asist → gol)', 'Best duos (assist → goal)')}</h5>${D.duos.map(d => `<div class="cr-duo"><span>${gtCrE(d.n)}</span><b>${d.v}</b></div>`).join('')}` : ''}
            ${D.hats.length ? `<h5>${L('Hat-trick', 'Hat-tricks')} · ${D.hats.length}</h5>${D.hats.slice(-3).reverse().map(h => `<div class="cr-duo"><span>${gtCrE(h.n)} <em>${gtCrE(h.x.s)} · ${gtCrE(h.x.opp)}</em></span><b>${h.c}</b></div>`).join('')}` : ''}</section>`;
    S.opps = `<section class="cr-card k-opp"><h3><i class="fa-solid fa-people-arrows"></i>${L('Rakipler', 'Opponents')}<em>${D.opps.length} ${L('farklı rakip', 'different opponents')}</em></h3>
            <div class="cr-ops">${D.oppFav ? `<div class="cr-op w"><span>${L('En çok yendiğin', 'Favourite opponent')}</span>${gtCrLogo(D.oppFav.opp)}<b>${gtCrE(D.oppFav.opp)}</b><em>${D.oppFav.w} ${L('galibiyet', 'wins')} · ${D.oppFav.n} ${L('maç', 'matches')}</em></div>` : ''}${D.oppNight ? `<div class="cr-op l"><span>${L('Kâbus rakip', 'Bogey team')}</span>${gtCrLogo(D.oppNight.opp)}<b>${gtCrE(D.oppNight.opp)}</b><em>${D.oppNight.l} ${L('yenilgi', 'losses')} · ${D.oppNight.n} ${L('maç', 'matches')}</em></div>` : ''}${D.oppPerfect[0] ? `<div class="cr-op p"><span>${L('Kusursuz kayıt', 'Perfect record')}</span>${gtCrLogo(D.oppPerfect[0].opp)}<b>${gtCrE(D.oppPerfect[0].opp)}</b><em>${D.oppPerfect[0].n}/${D.oppPerfect[0].n} ${L('galibiyet', 'wins')}</em></div>` : ''}</div>
            <div class="cr-tw"><table class="cr-tb"><thead><tr><th>${L('En çok oynanan', 'Most played')}</th><th>${L('M', 'P')}</th><th>${L('G', 'W')}</th><th>${L('B', 'D')}</th><th>${L('M', 'L')}</th><th>${L('Gol', 'Goals')}</th><th>%</th><th></th></tr></thead><tbody>
            ${D.oppMost.map(o => `<tr><td class="s t">${gtCrLogo(o.opp)}${gtCrE(o.opp)}</td><td>${o.n}</td><td class="W">${o.w}</td><td class="D">${o.d}</td><td class="L">${o.l}</td><td>${o.gf}–${o.ga}</td><td>${Math.round(o.wp)}</td><td class="b">${gtCrWdl(o)}</td></tr>`).join('')}</tbody></table></div></section>`;
    S.tours = `<section class="cr-card k-tour"><h3><i class="fa-solid fa-layer-group"></i>${L('Turnuvalar', 'Competitions')}</h3>
            ${D.byTour.map(t => { let lg = ''; try { lg = tourLogoOf(t.t) || ''; } catch (e) {} return `<div class="cr-tr">${lg ? `<img src="${gtCrE(lg)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">` : '<i class="fa-solid fa-trophy"></i>'}<div><b>${gtCrE(t.t)}</b>${gtCrWdl(t)}<em>${t.n} ${L('maç', 'matches')} · ${t.w}-${t.d}-${t.l} · ${t.gf}–${t.ga}</em></div><strong>%${Math.round(t.wp)}</strong></div>`; }).join('')}</section>`;
    S.scores = `<section class="cr-card k-scr"><h3><i class="fa-solid fa-table-cells"></i>${L('En sık skorlar', 'Most common scores')}</h3>
            ${D.scores.length ? `<div class="cr-scs">${D.scores.map(s => `<div class="${s.r}"><b>${s.k.replace('-', '–')}</b><span>${s.n}×</span></div>`).join('')}</div><div class="cr-kv"><span>${L('İki takım da gol attı', 'Both teams scored')}<b>${R.btts}</b></span><span>${L('Maç başı toplam gol', 'Goals per match')}<b>${per(R.gf + R.ga, R.sn)}</b></span></div>` : `<p class="cr-none">${L('Skoru girilmiş maç yok.', 'No matches with scores.')}</p>`}</section>`;
    S.troph = `<section class="cr-card k-troph gold"><h3><i class="fa-solid fa-trophy"></i>${L('Kupa dolabı', 'Trophy cabinet')}<em>${D.nTrophy}</em></h3>
            ${D.trophies.length ? D.trophies.map(t => `<div class="cr-tr">${t.logo ? `<img src="${gtCrE(t.logo)}" alt="" loading="lazy" onerror="this.style.visibility='hidden'">` : '<i class="fa-solid fa-trophy"></i>'}<div><b>${gtCrE(t.name)}</b><em>${t.seasons.map(gtCrE).join(' · ')}</em></div><strong>${t.seasons.length}×</strong></div>`).join('') : `<p class="cr-none">${L('Henüz kupa yok. İlki yolda.', 'No trophies yet. The first one is on its way.')}</p>`}</section>`;
    S.miles = `<section class="cr-card k-mil"><h3><i class="fa-solid fa-flag-checkered"></i>${L('Kilometre taşları', 'Milestones')}</h3>
            ${D.miles.length ? `<div class="cr-mls">${D.miles.slice(-7).reverse().map(m => `<div class="cr-mi ${m.type}"><i class="fa-solid ${m.type === 'g' ? 'fa-futbol' : 'fa-check'}"></i><div><span>${mileTxt(m)}</span><em>${gtCrE(m.x.s)} · ${gtCrE(m.x.opp)}${m.x.gf !== null ? ' ' + m.x.gf + '–' + m.x.ga : ''}</em></div></div>`).join('')}</div>` : `<p class="cr-none">–</p>`}</section>`;
    S.tr = D.tr ? `<section class="cr-card k-tr"><h3><i class="fa-solid fa-right-left"></i>${L('Transfer bilançosu', 'Transfer balance')}</h3><div class="cr-trb">
            <div><span>${L('Harcanan', 'Spent')}</span><b class="L">${gtCrMoney(D.tr.spent)}</b><em>${D.tr.inN} ${L('gelen', 'signings')}</em></div>
            <div><span>${L('Kazanılan', 'Earned')}</span><b class="W">${gtCrMoney(D.tr.earned)}</b><em>${D.tr.outN} ${L('giden', 'departures')}</em></div>
            <div><span>${L('Net', 'Net')}</span><b class="${D.tr.earned - D.tr.spent >= 0 ? 'W' : 'L'}">${gtCrMoney(D.tr.earned - D.tr.spent)}</b><em>${L('gelir − gider', 'income − spend')}</em></div>
            <div><span>${L('En pahalı gelen', 'Record signing')}</span><b>${D.tr.bigIn && D.tr.bigIn.fee ? gtCrMoney(D.tr.bigIn.fee) : '–'}</b><em>${D.tr.bigIn && D.tr.bigIn.fee ? gtCrE(D.tr.bigIn.name) + ' · ' + gtCrE(D.tr.bigIn.season) : ''}</em></div>
            <div><span>${L('En pahalı giden', 'Record sale')}</span><b>${D.tr.bigOut && D.tr.bigOut.fee ? gtCrMoney(D.tr.bigOut.fee) : '–'}</b><em>${D.tr.bigOut && D.tr.bigOut.fee ? gtCrE(D.tr.bigOut.name) + ' · ' + gtCrE(D.tr.bigOut.season) : ''}</em></div></div></section>` : '';

        const none = `<p class="cr-none">${L('Henüz veri yok.', 'No data yet.')}</p>`, ico = (ic, t, em) => `<h3><i class="fa-solid ${ic}"></i>${t}${em ? `<em>${em}</em>` : ''}</h3>`;
    S.last = `<section class="cr-card k-last">${ico('fa-list-check', L('Son maçlar', 'Recent matches'), D.M.length + ' ' + L('maç', 'matches'))}${D.last.map(x => `<div class="cr-lm ${x.r}"><i>${x.r === 'W' ? L('G', 'W') : x.r === 'D' ? L('B', 'D') : L('M', 'L')}</i>${gtCrLogo(x.opp)}<span>${gtCrE(x.opp)}</span><em>${gtCrE(x.s)} · ${x.loc === 'H' ? L('İç', 'H') : x.loc === 'A' ? L('Dep', 'A') : 'N'}</em><b>${x.gf !== null ? x.gf + '–' + x.ga : '–'}</b></div>`).join('')}</section>`;
    S.trend = `<section class="cr-card k-trend">${ico('fa-wave-square', L('Form trendi', 'Form trend'))}${gtCrTrendChart(D.trend)}</section>`;
    const sr = D.sRec, tile = (lbl, q, val, sub) => `<div class="cr-tile"><span>${lbl}</span><b>${q ? val : '–'}</b><em>${q ? gtCrE(q.s) + ' · ' + sub : ''}</em></div>`;
    S.sezrec = `<section class="cr-card k-sezrec">${ico('fa-ranking-star', L('Sezon rekorları', 'Season bests'))}<div class="cr-tiles">${tile(L('En iyi puan ortalaması', 'Best points per match'), sr.ppg, sr.ppg && f2(sr.ppg.ppg), sr.ppg ? sr.ppg.w + 'G ' + sr.ppg.d + 'B ' + sr.ppg.l + 'M' : '')}${tile(L('En golcü sezon', 'Highest scoring'), sr.gf, sr.gf && per(sr.gf.gf, sr.gf.sn), sr.gf ? sr.gf.gf + ' ' + L('gol', 'goals') : '')}${tile(L('En sağlam savunma', 'Best defence'), sr.ga, sr.ga && per(sr.ga.ga, sr.ga.sn), sr.ga ? sr.ga.ga + ' ' + L('yenen', 'conceded') : '')}${tile(L('En çok galibiyet', 'Most wins'), sr.w, sr.w && sr.w.w, sr.w ? sr.w.n + ' ' + L('maçta', 'matches') : '')}</div></section>`;
    S.cum = `<section class="cr-card k-cum">${ico('fa-chart-column', L('Maç maç averaj', 'Match-by-match goal difference'), D.M.length + ' ' + L('maç', 'matches'))}${gtCrCumChart(D.M)}</section>`;
    S.margins = `<section class="cr-card k-mgn">${ico('fa-arrows-left-right', L('Skor farkı dağılımı', 'Winning margins'))}${gtCrMargins(D.margins)}</section>`;
    const gs = D.gsrc, pc = (a, b) => b ? Math.round(a * 100 / b) + '%' : '–';
    S.src = `<section class="cr-card k-src">${ico('fa-bullseye', L('Gol kaynakları', 'Goal sources'))}<div class="cr-kv">
        <span>${L('Asistli goller', 'Assisted goals')}<b>${gs.tot ? pc(gs.ast, gs.tot) + ' · ' + gs.ast + '/' + gs.tot : '–'}</b></span>
        <span>${L('1. yarı attığımız / yediğimiz', '1st half for / against')}<b>${gs.h1} / ${gs.h1a}</b></span>
        <span>${L('2. yarı attığımız / yediğimiz', '2nd half for / against')}<b>${gs.h2} / ${gs.h2a}</b></span>
        <span>${L("Son 15 dk (76'+) attığımız", "Late goals for (76'+)")}<b>${gs.late}</b></span>
        <span>${L("Son 15 dk (76'+) yediğimiz", "Late goals against (76'+)")}<b>${gs.lateA}</b></span>
        <span>${L('Gol atan oyuncu sayısı', 'Different scorers')}<b>${D.nScorers}</b></span></div></section>`;
    S.oppsc = `<section class="cr-card k-oppsc">${ico('fa-skull-crossbones', L('Bize en çok gol atanlar', 'Opponent scorers'))}${D.oppScorers.length ? bar(D.oppScorers, 'o') : `<p class="cr-none">${L('Rakip golcü ismi girilmemiş.', 'No opponent scorer names entered.')}</p>`}</section>`;
    S.brace = `<section class="cr-card k-brace">${ico('fa-crown', L('Çifteler ve hat-trickler', 'Braces and hat-tricks'))}${D.brace.length ? D.brace.map(b => `<div class="cr-duo"><span>${gtCrE(b.n)}</span><b>${b.h ? b.h + ' ' + L('hat-trick', 'hat-trick') + (b.b ? ' · ' : '') : ''}${b.b ? b.b + ' ' + L('çifte', b.b === 1 ? 'brace' : 'braces') : ''}</b></div>`).join('') : `<p class="cr-none">${L('Bir maçta 2+ gol atan oyuncu yok.', 'No multi-goal games yet.')}</p>`}</section>`;
    S.favn = `<section class="cr-card k-favn"><div class="cr-two"><div>${ico('fa-thumbs-up', L('Favori rakipler', 'Favourite opponents'))}${D.oppFav5.length ? D.oppFav5.map(o => gtCrRk(o, o.w + ' ' + L('G', 'W'), 'W')).join('') : none}</div><div>${ico('fa-ghost', L('Kabus rakipler', 'Bogey teams'))}${D.oppNight5.length ? D.oppNight5.map(o => gtCrRk(o, o.l + ' ' + L('M', 'L'), 'L')).join('') : none}</div></div></section>`;
    S.gx = `<section class="cr-card k-gx"><div class="cr-two"><div>${ico('fa-futbol', L('En çok gol attıkların', 'Most goals scored against'))}${D.oppGF.length ? D.oppGF.map(o => gtCrRk(o, o.gf, 'W')).join('') : none}</div><div>${ico('fa-shield', L('En çok gol yediklerin', 'Most goals conceded to'))}${D.oppGA.length ? D.oppGA.map(o => gtCrRk(o, o.ga, 'L')).join('') : none}</div></div></section>`;
    S.ko = `<section class="cr-card k-ko">${ico('fa-sitemap', L('Eleme turları', 'Knockout rounds'))}${D.ko.length ? D.ko.map(k => `<div class="cr-kr"><span>${k.k}</span><i><u style="width:${k.n ? k.w * 100 / k.n : 0}%"></u></i><b>${k.w}/${k.n}</b></div>`).join('') + `<p class="cr-note">${L('Oynanan turlar içinde geçilen tur sayısı', 'Rounds won out of rounds played')}</p>` : `<p class="cr-none">${L('Eleme maçı kaydı yok.', 'No knockout matches recorded.')}</p>`}</section>`;
    const trl = (t, c) => `<div class="cr-tl"><span>${gtCrE(t.name || '?')}<em>${gtCrE([t.team, t.season].filter(Boolean).join(' · '))}</em></span><b class="${c}">${gtCrMoney(t.fee)}</b></div>`;
    S.trk = D.trk ? `<section class="cr-card k-trk">${ico('fa-money-bill-transfer', L('Transfer rekorları', 'Transfer records'))}<div class="cr-two"><div><h5>${L('En pahalı gelenler', 'Biggest signings')}</h5>${D.trk.in.length ? D.trk.in.map(t => trl(t, 'L')).join('') : none}</div><div><h5>${L('En pahalı gidenler', 'Biggest sales')}</h5>${D.trk.out.length ? D.trk.out.map(t => trl(t, 'W')).join('') : none}</div></div></section>` : '';
    S.cal = `<section class="cr-card k-cal gold">${ico('fa-calendar-check', L('Kupa takvimi', 'Trophy timeline'))}${D.cal.length ? `<div class="cr-cal">${D.cal.map(q => `<div><b>${gtCrE(q.s)}</b>${q.t.map(t => `<span>${t.logo ? `<img src="${gtCrE(t.logo)}" alt="" onerror="this.style.display='none'">` : '<i class="fa-solid fa-trophy"></i>'}${gtCrE(t.name)}</span>`).join('')}</div>`).join('')}</div>` : `<p class="cr-none">${L('Henüz kupa yok.', 'No trophies yet.')}</p>`}</section>`;
    if (D.fin) {
        const F = D.fin, mny = gtCrMoney, f1 = v => v ? v.toFixed(1) : '–', tl2 = (nm, em, val, c) => `<div class="cr-tl"><span>${gtCrE(nm)}<em>${gtCrE(em)}</em></span><b class="${c}">${val}</b></div>`;
        const ft = (lbl, val, sub, c) => `<div class="cr-tile"><span>${lbl}</span><b class="${c || ''}">${val}</b><em>${sub || ''}</em></div>`;
        S.finSum = `<section class="cr-card k-fsum">${ico('fa-sack-dollar', L('Takım finansı', 'Club finances'), F.nIn + ' ' + L('gelen', 'in') + ' · ' + F.nOut + ' ' + L('giden', 'out'))}<div class="cr-tiles">
            ${ft(L('Toplam harcama', 'Total spent'), mny(F.spent), F.nIn + ' ' + L('transfer', 'signings'), 'L')}${ft(L('Toplam gelir', 'Total income'), mny(F.earned), F.nOut + ' ' + L('satış', 'sales'), 'W')}
            ${ft(L('Net bilanço', 'Net balance'), (F.net > 0 ? '+' : '') + mny(F.net), F.net >= 0 ? L('kâr', 'profit') : L('zarar', 'loss'), F.net >= 0 ? 'W' : 'L')}${ft(L('Puan başı harcama', 'Spend per point'), F.perPt ? mny(F.perPt) : '–', F.pts + ' ' + L('puan', 'points'))}
            ${ft(L('Ort. alım bedeli', 'Avg. signing fee'), F.avgIn ? mny(F.avgIn) : '–', L('bedelli gelenler', 'paid signings'))}${ft(L('Ort. satış bedeli', 'Avg. sale fee'), F.avgOut ? mny(F.avgOut) : '–', L('bedelli gidenler', 'paid sales'))}</div></section>`;
        S.finSeason = `<section class="cr-card k-fses">${ico('fa-chart-column', L('Sezon sezon harcama / gelir', 'Spend vs income by season'))}${gtCrFinChart(F.seasons)}</section>`;
        const roi = (x, c) => tl2(x.name, mny(x.fee) + ' · ' + x.g + 'G ' + x.a + 'A', x.ga ? mny(x.fee / x.ga) + '/' + L('katkı', 'G+A') : '0', c);
        S.finRoi = `<section class="cr-card k-froi">${ico('fa-scale-balanced', L('Yatırım getirisi', 'Return on signings'))}<div class="cr-two"><div><h5>${L('Verimli alımlar', 'Best value')}</h5>${F.roiGood.length ? F.roiGood.map(x => roi(x, 'W')).join('') : none}</div><div><h5>${L('Katkısız pahalılar', 'No output yet')}</h5>${F.roiBad.length ? F.roiBad.map(x => roi(x, 'L')).join('') : none}</div></div><p class="cr-note">${L('Katkı = gol + asist. Maç verisindeki isimlerle eşleşir.', 'Contribution = goals + assists, matched by name in match data.')}</p></section>`;
        S.finPl = `<section class="cr-card k-fpl">${ico('fa-arrow-trend-up', L('Kâr / zarar satışları', 'Resale profit / loss'))}${F.pl.length ? F.pl.map(x => tl2(x.name, mny(x.buy) + ' → ' + mny(x.sell) + ' · ' + x.s1 + (x.s1 !== x.s2 ? '→' + x.s2 : ''), (x.p > 0 ? '+' : '') + mny(x.p), x.p >= 0 ? 'W' : 'L')).join('') : `<p class="cr-none">${L('Aynı oyuncunun alım ve satımı eşleşmedi.', 'No signing has been sold on yet.')}</p>`}</section>`;
        S.finClubs = `<section class="cr-card k-fclb">${ico('fa-handshake', L('En çok ticaret yapılan kulüpler', 'Top trading partners'))}${F.clubs.length ? F.clubs.map(x => tl2(x.c, x.nIn + ' ' + L('alım', 'in') + ' ' + mny(x.in) + ' · ' + x.nOut + ' ' + L('satış', 'out') + ' ' + mny(x.out), (x.out - x.in > 0 ? '+' : '') + mny(x.out - x.in), x.out - x.in >= 0 ? 'W' : 'L')).join('') : none}</section>`;
        const mxK = Math.max(1, ...F.kinds.map(q => q.in + q.out)), kn = { paid: L('Bedelli', 'Paid'), free: L('Bedelsiz', 'Free'), loan: L('Kiralık', 'Loan') };
        S.finKind = `<section class="cr-card k-fknd">${ico('fa-tags', L('Transfer türleri', 'Transfer types'), L('gelen · giden', 'in · out'))}${F.kinds.map(q => `<div class="cr-kr"><span>${kn[q.k]}</span><i><u style="width:${(q.in + q.out) * 100 / mxK}%"></u></i><b>${q.in} · ${q.out}</b></div>`).join('')}</section>`;
        S.finProf = `<section class="cr-card k-fprf">${ico('fa-user-gear', L('Transfer profili', 'Transfer profile'))}<div class="cr-kv">
            <span>${L('Ort. yaş (gelen / giden)', 'Avg. age (in / out)')}<b>${f1(F.age.in)} / ${f1(F.age.out)}</b></span>
            <span>${L('Ort. OVR (gelen / giden)', 'Avg. OVR (in / out)')}<b>${f1(F.ovr.in)} / ${f1(F.ovr.out)}</b></span>
            <span>${L('OVR başına bedel', 'Fee per OVR point')}<b>${F.perOvr ? mny(F.perOvr) : '–'}</b></span>
            <span>${L('Bedelsiz gelenlerin katkısı', 'Free signings: output')}<b>${F.free.n ? F.free.n + ' ' + L('oyuncu', 'players') + ' · ' + F.free.g + 'G ' + F.free.a + 'A' : '–'}</b></span>
            <span>${L('Kiralıkların katkısı', 'Loan signings: output')}<b>${F.loan.n ? F.loan.n + ' ' + L('oyuncu', 'players') + ' · ' + F.loan.g + 'G ' + F.loan.a + 'A' : '–'}</b></span></div></section>`;
    }
    if (D.pv) {
        const P = D.pv, mny = gtCrMoney, ft = (lbl, val, sub, c) => `<div class="cr-tile"><span>${lbl}</span><b class="${c || ''}">${val}</b><em>${sub || ''}</em></div>`;
        const tl3 = (nm, em, val, c) => `<div class="cr-tl"><span>${gtCrE(nm)}<em>${gtCrE(em)}</em></span><b class="${c || ''}">${val}</b></div>`, pc = v => (v > 0 ? '+' : '') + (Math.round(v * 10) / 10) + '%', mo = m => { const y = Math.floor(m / 12), r = m % 12; return ((y ? y + L('y ', 'y ') : '') + ((r || !y) ? r + L('a', 'm') : '')).trim(); };
        const lastT = P.trend.length ? P.trend[P.trend.length - 1] : null, firstV = P.trend.find(t => t.v > 0), dV = lastT && firstV && firstV !== lastT ? lastT.v - firstV.v : null;
        S.pvSum = `<section class="cr-card k-fsum">${ico('fa-gem', L('Kadro değeri', 'Squad value'), P.n + ' ' + L('oyuncu', 'players'))}<div class="cr-tiles">
            ${ft(L('Toplam piyasa değeri', 'Total market value'), P.nV ? mny(P.totV) : '–', P.nV + ' ' + L('oyuncu', 'players'), 'W')}${ft(L('Toplam maaş', 'Total wages'), P.nW ? mny(P.totW) : '–', P.nW + ' ' + L('oyuncu', 'players'), 'L')}
            ${ft(L('Değer değişimi', 'Value change'), dV == null ? '–' : (dV > 0 ? '+' : '') + mny(dV), dV == null ? '' : L('ilk kayda göre', 'since first record'), dV == null ? '' : dV >= 0 ? 'W' : 'L')}${ft(L('Ort. oyuncu değeri', 'Avg. player value'), P.avgV ? mny(P.avgV) : '–', L('kayıtlı oyuncular', 'recorded players'))}
            ${ft(L('Ort. maaş', 'Avg. wage'), P.avgW ? mny(P.avgW) : '–', L('kayıtlı oyuncular', 'recorded players'))}${ft(L('Toplam klozül', 'Total clauses'), P.clause ? mny(P.clause) : '–', L('serbest kalma bedelleri', 'release clauses'))}</div></section>`;
        S.pvTrend = `<section class="cr-card k-fses">${ico('fa-chart-column', L('Kadro değeri gelişimi', 'Squad value over time'))}${gtCrValChart(P.trend)}</section>`;
        S.pvVal = `<section class="cr-card k-froi">${ico('fa-gem', L('En değerli oyuncular', 'Most valuable'))}${P.topV.length ? P.topV.map(r => tl3(r.name, [r.pos, r.chg != null ? pc(r.chg) : ''].filter(Boolean).join(' · '), mny(r.v), 'W')).join('') : `<p class="cr-none">${L('Henüz veri yok.', 'No data yet.')}</p>`}</section>`;
        S.pvWage = `<section class="cr-card k-fpl">${ico('fa-money-check-dollar', L('En yüksek maaşlılar', 'Top earners'))}${P.topW.length ? P.topW.map(r => tl3(r.name, r.pos + (P.totW ? ' · %' + Math.round(r.w * 100 / P.totW) : ''), mny(r.w), 'L')).join('') : `<p class="cr-none">${L('Henüz veri yok.', 'No data yet.')}</p>`}</section>`;
        S.pvEff = `<section class="cr-card k-fclb">${ico('fa-scale-balanced', L('Maaş verimliliği', 'Wage efficiency'))}<div class="cr-two"><div><h5>${L('Verimli', 'Best value')}</h5>${P.effGood.length ? P.effGood.map(r => tl3(r.name, mny(r.w) + ' · ' + r.g + 'G ' + r.a + 'A', mny(r.w / r.ga) + '/' + L('katkı', 'G+A'), 'W')).join('') : `<p class="cr-none">–</p>`}</div><div><h5>${L('Katkısız', 'No output')}</h5>${P.effBad.length ? P.effBad.map(r => tl3(r.name, r.pos, mny(r.w), 'L')).join('') : `<p class="cr-none">–</p>`}</div></div></section>`;
        S.pvMove = `<section class="cr-card k-fknd">${ico('fa-arrow-trend-up', L('Değer hareketleri', 'Value movers'), L('son kayda göre %', 'latest change %'))}<div class="cr-two"><div><h5>${L('Yükselenler', 'Risers')}</h5>${P.rise.length ? P.rise.map(r => tl3(r.name, r.v ? mny(r.v) : '', pc(r.chg), 'W')).join('') : `<p class="cr-none">–</p>`}</div><div><h5>${L('Düşenler', 'Fallers')}</h5>${P.fall.length ? P.fall.map(r => tl3(r.name, r.v ? mny(r.v) : '', pc(r.chg), 'L')).join('') : `<p class="cr-none">–</p>`}</div></div></section>`;
        S.pvExp = `<section class="cr-card k-fprf">${ico('fa-file-contract', L('Sözleşmesi bitenler (12 ay içinde)', 'Contracts expiring (within 12 mo)'))}${P.exp.length ? P.exp.map(r => tl3(r.name, [r.pos, typeof gtfExpiry === 'function' ? gtfExpiry(r.key, r.left) : ''].filter(Boolean).join(' · '), mo(r.left), r.left <= 6 ? 'L' : '')).join('') : `<p class="cr-none">${L('Yakın zamanda biten sözleşme yok.', 'No contracts expiring soon.')}</p>`}</section>`;
    }
    const TABS = [['ozet', 'fa-gauge-high', L('Genel', 'Overview')], ['sezon', 'fa-chart-line', L('Sezonlar', 'Seasons')], ['oyuncu', 'fa-futbol', L('Oyuncular', 'Players')], ['rakip', 'fa-people-arrows', L('Rakipler', 'Opponents')], ['basari', 'fa-trophy', L('Başarılar', 'Achievements')]].concat(D.fin ? [['fin', 'fa-sack-dollar', L('Finans', 'Finance')]] : []).concat(D.pv ? [['pv', 'fa-gem', L('Değerler', 'Values')]] : []);
    const tab = TABS.some(t => t[0] === GTCR.tab) ? GTCR.tab : 'ozet';
    const tabs = `<nav class="cr-tabs">${TABS.map(t => `<button type="button" class="${t[0] === tab ? 'on' : ''}" onclick="gtCrSetTab('${t[0]}')"><i class="fa-solid ${t[1]}"></i><span>${t[2]}</span></button>`).join('')}</nav>`;
    const PG = {
        ozet: `<div class="cr-pg p-ozet">${S.hero}${S.streaks}${S.records}${S.homeaway}${S.last}${S.trend}</div>`,
        sezon: `<div class="cr-pg p-sezon"><div class="cr-col">${S.season}${S.sezrec}${S.cum}</div><div class="cr-col">${S.minutes}${S.scores}${S.margins}</div></div>`,
        oyuncu: `<div class="cr-pg p-oyuncu">${S.scorers}${S.assists}${S.contrib}${S.src}${S.oppsc}${S.brace}</div>`,
        rakip: `<div class="cr-pg p-rakip"><div class="cr-col">${S.opps}${S.favn}</div><div class="cr-col">${S.tours}${S.gx}</div></div>`,
        basari: `<div class="cr-pg p-basari">${S.troph}${S.miles}${S.ko}${S.tr}${S.trk}${S.cal}</div>`,
        pv: D.pv ? `<div class="cr-pg p-pv">${S.pvSum}${S.pvTrend}${S.pvVal}${S.pvWage}${S.pvEff}${S.pvMove}${S.pvExp}</div>` : '',
        fin: D.fin ? `<div class="cr-pg p-fin">${S.finSum}${S.finSeason}${S.finRoi}${S.finPl}${S.finClubs}${S.finKind}${S.finProf}</div>` : ''
    };
    return `<div class="cr custom-scrollbar cr-t-${tab}">${head}${tabs}${PG[tab]}</div>`;
}
function gtCrSwitch() {
    return `<div class="cr-seg cr-sw"><button type="button" class="${GTCR.on ? '' : 'on'}" onclick="gtCrSetView(false)"><i class="fa-solid fa-table-cells-large"></i>${gtCrL('Rakipler', 'Opponents')}</button><button type="button" class="${GTCR.on ? 'on' : ''}" onclick="gtCrSetView(true)"><i class="fa-solid fa-chart-pie"></i>${gtCrL('Kariyer', 'Career')}</button></div>`;
}
// Panel yalnızca Fikstür sayfasından açılır
(function gtCrWrap() {
    if (window.__gtCrWrapped) return;
    window.__gtCrWrapped = true;
    // Başka sayfaya geçince işaret sınıfını kaldır
    if (typeof updateContentArea === 'function') { const u = window.updateContentArea; window.updateContentArea = function () { const ca = document.getElementById('content-area'); if (ca) ca.classList.remove('gt-cr-has'); if (!window.__gtCrOwn) GTCR.fx = false; return u.apply(this, arguments); }; }
    // Fikstür sayfası: sezon rozetlerinin soluna "Kariyer" düğmesi
    if (typeof renderFixturePanel === 'function') {
        const fo = window.renderFixturePanel;
        window.renderFixturePanel = function () {
            const r = fo.apply(this, arguments);
            try {
                const ca = document.getElementById('content-area'), b = ca && ca.querySelector('button[onclick^="switchFixtureSeason"]'), row = b && b.parentElement;
                if (row && !row.querySelector('.gt-cr-fxbtn')) {
                    const k = document.createElement('button'); k.type = 'button'; k.className = 'gt-cr-fxbtn'; k.title = gtCrL('Kariyer istatistikleri', 'Career statistics');
                    k.innerHTML = '<i class="fa-solid fa-chart-pie"></i><span>' + gtCrL('Kariyer', 'Career') + '</span>';
                    k.onclick = function () { selectMainMenu('kariyer'); };
                    row.insertBefore(k, row.firstChild);
                }
            } catch (e) { console.warn(e); }
            return r;
        };
    }
})();

// ---------------- Ayrı sayfa: sol menüde "Kariyer" ----------------
(function gtCrPage() {
    if (window.__gtCrPage) return;
    window.__gtCrPage = true;
    try { menuConfig.kariyer = { title: 'Kariyer', submenus: [] }; } catch (e) { console.warn(e); }
    try { QS_ICONS.kariyer = 'fa-chart-pie'; QS_EN.kariyer = 'Career'; } catch (e) {}
    function addBtn() {
        if (document.getElementById('btn-kariyer')) return;
        const ref = document.getElementById('btn-golasist'); if (!ref) return;
        const b = document.createElement('button');
        b.id = 'btn-kariyer'; b.type = 'button'; b.setAttribute('onclick', "selectMainMenu('kariyer')");
        b.title = gtCrL('Kariyer', 'Career'); b.setAttribute('aria-label', gtCrL('Kariyer istatistikleri', 'Career statistics'));
        b.className = 'main-btn h-full sm:h-auto flex-1 sm:flex-none sm:w-full sm:aspect-square rounded-lg sm:rounded-xl bg-slate-800 hover:bg-slate-700 transition-colors border-[1.5px] sm:border-2 border-transparent focus:outline-none flex justify-center items-center text-slate-100 min-w-0';
        b.innerHTML = '<i class="fa-solid fa-chart-pie text-[15px] sm:text-xl"></i>';
        ref.insertAdjacentElement('afterend', b);
        if (typeof activeMain !== 'undefined' && activeMain === 'kariyer') { b.classList.remove('border-transparent', 'text-slate-100'); b.classList.add('border-emerald-500', 'text-emerald-400', 'bg-slate-800'); }
    }
    addBtn();
    if (typeof selectMainMenu === 'function') {
        const o = window.selectMainMenu;
        window.selectMainMenu = function (id) {
            const r = o.apply(this, arguments);
            if (id === 'kariyer') { try { addBtn(); gtCrShowFx(); } catch (e) { console.warn(e); } }
            return r;
        };
    }
    // Veri yenilenince (senkron, içe aktarma) sayfa da yenilensin
    if (typeof rerenderCurrentPanel === 'function') {
        const o = window.rerenderCurrentPanel;
        window.rerenderCurrentPanel = function () {
            const r = o.apply(this, arguments);
            try { if (typeof activeMain !== 'undefined' && activeMain === 'kariyer') gtCrShowFx(); } catch (e) { console.warn(e); }
            return r;
        };
    }
})();
