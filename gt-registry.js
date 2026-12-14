/* GloryTrack — Takım & Turnuva Yöneticisi
   Sitedeki tüm takım adı / takım logosu / turnuva adı / turnuva logosu verisini tek panelden düzenler.
   · Aynı takımın farklı yazımları (Hearts, Heart of Midlothian, Heart of Midlothian F.C.) tek ada birleştirilir;
     değişiklik fikstür, tablolar, elemeler, transferler, kupalar, lig tarihi vb. TÜM kayıtlara işlenir.
   · Birleştirilen yazımlar takma ad olarak saklanır: bundan sonra yazılan/yapıştırılan/JSON ile gelen ad da otomatik düzelir.
   · Logo ataması URL, dosya yükleme veya katalogdan seçimle yapılır ve takımın geçtiği her yere işlenir.
   Kalıcı veri: window.gtTeamReg = { teams:{ [ad]:{ logo, aliases:[] } }, tours:{ [ad]:{ logo, aliases:[] } } } (kayıtla birlikte yedeklenir). */
(function () {
    'use strict';
    const en = () => { try { return currentLang === 'en'; } catch (e) { return false; } };
    const L = (tr, e) => (en() ? e : tr);
    const esc = s => (typeof escapeHtml === 'function' ? escapeHtml(String(s == null ? '' : s)) : String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));
    const nz = x => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').toLowerCase().replace(/['’`´.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    const tnz = x => (typeof tourNorm === 'function' ? tourNorm(x) : nz(x));
    const STRIP = new Set(['fc', 'afc', 'ssc', 'sc', 'ac', 'as', 'cf', 'cd', 'ud', 'rc', 'rcd', 'ss', 'us', 'sd', 'ca', 'cp', 'club', 'calcio', 'the', 'de', 'del', 'la', 'le', 'sv', 'fk', 'sk', 'bk', 'ik', 'kv', 'krc', 'ksv', 'rsc', 'fsv', 'tsv', 'vfl', 'vfb', 'bsc', 'fcv']);
    const MAP = { nottm: 'nottingham', nott: 'nottingham', utd: 'united', munchen: 'munich', man: 'manchester', intl: 'international', saint: 'st' };
    const looseKey = x => { const t = nz(x).split(' ').filter(Boolean).map(w => MAP[w] || w).filter(w => !/^\d+$/.test(w)); const k = t.filter(w => !STRIP.has(w)); return (k.length ? k : t).join(' '); };
    const PH = /^(takım adı|team name|yeni takım|new team|-|—)$/i;
    const okLogo = u => !!u && typeof u === 'string' && !/ui-avatars\.com/.test(u) && u !== 'Yerel Dosya Yüklendi (Sıkıştırıldı)';

    // ---------- kalıcı kayıt ----------
    function REG() {
        const r = window.gtTeamReg = (window.gtTeamReg && typeof window.gtTeamReg === 'object') ? window.gtTeamReg : {};
        if (!r.teams || typeof r.teams !== 'object') r.teams = {};
        if (!r.tours || typeof r.tours !== 'object') r.tours = {};
        return r;
    }
    let ixV = 0, ix = null;
    function regIdx() {
        if (ix && ix.v === ixV) return ix;
        const R = REG(), t = new Map(), a = new Map(), tt = new Map(), ta = new Map();
        Object.keys(R.teams).forEach(n => { t.set(nz(n), n); (R.teams[n].aliases || []).forEach(x => a.set(nz(x), n)); });
        Object.keys(R.tours).forEach(n => { tt.set(tnz(n), n); (R.tours[n].aliases || []).forEach(x => ta.set(tnz(x), n)); });
        return (ix = { v: ixV, t, a, tt, ta });
    }
    const bump = () => { ixV++; ix = null; };
    // kayıtlı takma adları sitenin mevcut ad düzeltme sistemlerine (TEAM_ALIASES, gtTeamAlias) işler
    function applyAliases() {
        const R = REG(); window.gtTeamAlias = window.gtTeamAlias || {};
        Object.keys(R.teams).forEach(c => (R.teams[c].aliases || []).forEach(al => {
            if (nz(al) === nz(c)) return;
            window.gtTeamAlias[nz(al)] = c;
            try { if (typeof TEAM_ALIASES !== 'undefined' && typeof teamNorm === 'function') TEAM_ALIASES[teamNorm(al)] = c; } catch (e) {}
        }));
        bump();
    }
    if (typeof window.getAllData === 'function') {
        const o = window.getAllData;
        window.getAllData = function () { const d = o.apply(this, arguments); try { d.teamReg = REG(); } catch (e) {} return d; };
    }
    if (typeof window.applyLoadedData === 'function') {
        const o = window.applyLoadedData;
        window.applyLoadedData = function (data) {
            const r = o.apply(this, arguments);
            try { window.gtTeamReg = (data && data.teamReg && typeof data.teamReg === 'object' && !Array.isArray(data.teamReg)) ? data.teamReg : { teams: {}, tours: {} }; REG(); applyAliases(); } catch (e) {}
            return r;
        };
    }
    // logo: önce yöneticide atanan logo
    if (typeof window.getTeamLogoByName === 'function') {
        const o = window.getTeamLogoByName;
        window.getTeamLogoByName = function (name) {
            try {
                const c = (typeof teamCanon === 'function' ? teamCanon(name) : name), n = regIdx().t.get(nz(c));
                const e = n && REG().teams[n]; if (e && okLogo(e.logo)) return e.logo;
            } catch (e) {}
            return o.apply(this, arguments);
        };
    }
    if (typeof window.getCompetitionLogo === 'function') {
        const o = window.getCompetitionLogo;
        window.getCompetitionLogo = function (name) {
            try { const n = name && regIdx().tt.get(tnz(typeof tourCanon === 'function' ? tourCanon(name) : name)); const e = n && REG().tours[n]; if (e && okLogo(e.logo)) return e.logo; } catch (e) {}
            return o.apply(this, arguments);
        };
    }
    if (typeof window.tourCanon === 'function') {
        const o = window.tourCanon;
        window.tourCanon = function (name) {
            try { const a = name && regIdx().ta.get(tnz(name)); if (a) return a; } catch (e) {}
            return o.apply(this, arguments);
        };
    }
    function augmentLists() {
        try {
            const R = REG(), dl = document.getElementById('global-team-datalist');
            if (dl) { const have = new Set([...dl.options].map(o => o.value)); const add = Object.keys(R.teams).filter(n => !have.has(n)); if (add.length) dl.insertAdjacentHTML('beforeend', add.map(n => `<option value="${esc(n)}">`).join('')); }
            const tl = document.getElementById('global-tournament-datalist');
            if (tl) { const have = new Set([...tl.options].map(o => o.value)); const add = Object.keys(R.tours).filter(n => !have.has(n)); if (add.length) tl.insertAdjacentHTML('beforeend', add.map(n => `<option value="${esc(n)}">`).join('')); }
        } catch (e) {}
    }
    if (typeof window.populateGlobalNameDatalists === 'function') {
        const o = window.populateGlobalNameDatalists;
        window.populateGlobalNameDatalists = function () { const r = o.apply(this, arguments); augmentLists(); return r; };
    }

    // ---------- veri taraması ----------
    // slot = { o, k (ad alanı), lk (logo alanı | null), w (nerede) }
    function teamSlots() {
        const S = [];
        const add = (o, k, lk, w) => { if (o && typeof o[k] === 'string' && o[k].trim() && !PH.test(o[k].trim())) S.push({ o, k, lk, w }); };
        try {
            ['kulup', 'milli'].forEach(c => add(managedTeams[c], 'name', 'logoUrl', L('Yönetilen takım', 'Managed team')));
            ['kulup', 'milli'].forEach(c => { const o = opponentsConfig[c]; if (!o) return;
                ((o.domestic && o.domestic.teams) || []).forEach(t => add(t, 'name', 'logoUrl', L('Rakipler', 'Opponents')));
                (o.foreign || []).forEach(g => ((g && g.teams) || []).forEach(t => add(t, 'name', 'logoUrl', L('Rakipler', 'Opponents')))); });
            Object.values(fixtureData || {}).forEach(a => (a || []).forEach(f => { if (!f) return; add(f, 'home', null, L('Fikstür', 'Fixtures')); add(f, 'away', null, L('Fikstür', 'Fixtures')); }));
            Object.values(customTournamentsData || {}).forEach(a => (a || []).forEach(t => {
                if (!t) return;
                (t.table || []).forEach(r => add(r, 'name', 'logo', L('Turnuva tabloları', 'Tournament tables')));
                (t.knockouts || []).forEach(k => { if (!k) return; add(k, 'home', 'homeLogo', L('Eleme turları', 'Knockouts')); add(k, 'away', 'awayLogo', L('Eleme turları', 'Knockouts')); });
                (t.groups || []).forEach(g => ((g && g.teams) || []).forEach(r => add(r, 'name', 'logo', L('Turnuva grupları', 'Groups'))));
            }));
            Object.values(euroLeaguesData || {}).forEach(o => Object.values(o || {}).forEach(rows => (Array.isArray(rows) ? rows : []).forEach(r => add(r, 'name', 'logo', L('Diğer ligler', 'Other leagues')))));
            Object.values(pyramidData || {}).forEach(o => Object.keys(o || {}).forEach(k => { if (Array.isArray(o[k])) o[k].forEach((n, i) => { if (typeof n === 'string') add(o[k], i, null, L('Lig Tarihi', 'League History')); else if (n && typeof n === 'object') add(n, 'name', 'logo', L('Lig Tarihi', 'League History')); }); }));
            (leagueHistoryData || []).forEach(t => add(t, 'name', t && 'logo' in t ? 'logo' : 'logoUrl', L('Lig puan tablosu', 'League table')));
            ['in', 'out', 'shortlist'].forEach(k => ((transferData && transferData[k]) || []).forEach(t => add(t, 'team', null, L('Transferler', 'Transfers'))));
            Object.values(trophyData || {}).forEach(o => Object.values(o || {}).forEach(c => { if (!c) return; add(c.champion, 'name', 'logoUrl', L('Kupalar', 'Trophies')); add(c.runnerUp, 'name', 'logoUrl', L('Kupalar', 'Trophies')); }));
            Object.values(window.gtTables || {}).forEach(se => Object.values(se || {}).forEach(c => {
                const walk = rows => (Array.isArray(rows) ? rows : []).forEach(r => add(r, 'team', null, L('Girilen tablolar', 'Entered tables')));
                if (c && c.domestic) Object.values(c.domestic).forEach(walk);
                if (c && c.others) Object.values(c.others).forEach(walk);
            }));
        } catch (e) { console.warn('rg teamSlots', e); }
        return S;
    }
    function tourSlots() {
        const S = [];
        const add = (o, k, lk, w) => { if (o && typeof o[k] === 'string' && o[k].trim()) S.push({ o, k, lk, w }); };
        try {
            (tournamentsList || []).forEach(t => add(t, 'name', 'logoUrl', L('Kupalar listesi', 'Trophy list')));
            (customCatalog || []).forEach(t => add(t, 'n', null, L('Turnuva kataloğu', 'Catalog')));
            Object.values(fixtureData || {}).forEach(a => (a || []).forEach(f => add(f, 'tournament', null, L('Fikstür', 'Fixtures'))));
            ['kulup', 'milli'].forEach(c => Object.values((matchDataStore && matchDataStore[c]) || {}).forEach(se => Object.values(se || {}).forEach(arr => (Array.isArray(arr) ? arr : []).forEach(m => add(m, 'tournament', null, L('Maç detayları', 'Match details'))))));
            Object.values(customTournamentsData || {}).forEach(a => (a || []).forEach(t => add(t, 'type', null, L('Sezon turnuvaları', 'Season tournaments'))));
        } catch (e) { console.warn('rg tourSlots', e); }
        return S;
    }
    function euroKeys() { const out = []; Object.keys(euroLeaguesData || {}).forEach(se => Object.keys(euroLeaguesData[se] || {}).forEach(k => out.push({ se, k }))); return out; }

    // ---------- gruplama ----------
    function dbLogoOf(name) {
        try { if (typeof FC26_TEAM_DATABASE === 'undefined') return ''; const k = nz(name); const h = FC26_TEAM_DATABASE.find(t => t && typeof t === 'object' && t.name && nz(t.name) === k); return h && h.logo || ''; } catch (e) { return ''; }
    }
    function buildTeams() {
        const R = REG(), idx = regIdx(), G = new Map();
        const grp = raw => {
            const al = idx.a.get(nz(raw)); const key = nz(al || raw);
            let g = G.get(key); if (!g) { g = { key, vars: new Map(), n: 0, logos: new Map(), where: new Map(), book: false }; G.set(key, g); }
            return g;
        };
        teamSlots().forEach(s => {
            const raw = String(s.o[s.k]).trim(), g = grp(raw);
            g.vars.set(raw, (g.vars.get(raw) || 0) + 1); g.n++;
            g.where.set(s.w, (g.where.get(s.w) || 0) + 1);
            const lg = s.lk && s.o[s.lk]; if (okLogo(lg)) g.logos.set(lg, (g.logos.get(lg) || 0) + 1);
        });
        Object.keys(R.teams).forEach(n => { const g = grp(n); g.reg = n; if (!g.vars.has(n)) g.vars.set(n, 0); });
        try { Object.values(teamBook || {}).forEach(b => { if (b && b.n && !PH.test(b.n)) { const g = grp(b.n); g.book = true; if (!g.vars.has(b.n)) g.vars.set(b.n, 0); if (okLogo(b.l)) g.logos.set(b.l, g.logos.get(b.l) || 0); } }); } catch (e) {}
        const items = [];
        G.forEach(g => {
            const vars = [...g.vars.entries()].sort((a, b) => b[1] - a[1]);
            let name = g.reg;
            if (!name) { const db = vars.find(v => dbLogoOf(v[0]) && true); name = (db || vars[0])[0]; }
            const reg = g.reg && R.teams[g.reg];
            let logo = (reg && okLogo(reg.logo)) ? reg.logo : '';
            if (!logo) logo = [...g.logos.entries()].sort((a, b) => b[1] - a[1]).map(x => x[0])[0] || '';
            if (!logo) logo = dbLogoOf(name) || '';
            items.push({ key: g.key, name, vars, n: g.n, logo, logos: [...g.logos.keys()], where: [...g.where.entries()].sort((a, b) => b[1] - a[1]), reg: g.reg, regLogo: !!(reg && okLogo(reg.logo)), conflict: g.logos.size > 1, loose: looseKey(name) });
        });
        const lk = new Map(); items.forEach(it => { if (!lk.has(it.loose)) lk.set(it.loose, []); lk.get(it.loose).push(it); });
        items.forEach(it => { const o = lk.get(it.loose); it.dupes = o.length > 1 ? o.filter(x => x !== it) : []; it.variantsMulti = it.vars.filter(v => v[1] > 0).length > 1 || it.vars.some(v => v[0] !== it.name && v[1] > 0); });
        return items.sort((a, b) => a.name.localeCompare(b.name));
    }
    function buildTours() {
        const R = REG(), idx = regIdx(), G = new Map();
        const grp = raw => {
            let c = raw; const al = idx.ta.get(tnz(raw)); if (al) c = al; else { try { c = tourCanon(raw) || raw; } catch (e) {} }
            const key = tnz(c); let g = G.get(key);
            if (!g) { g = { key, vars: new Map(), n: 0, logos: new Map(), where: new Map(), canon: c }; G.set(key, g); }
            return g;
        };
        tourSlots().forEach(s => {
            const raw = String(s.o[s.k]).trim(), g = grp(raw);
            g.vars.set(raw, (g.vars.get(raw) || 0) + 1); g.n++; g.where.set(s.w, (g.where.get(s.w) || 0) + 1);
            const lg = s.lk && s.o[s.lk]; if (okLogo(lg)) g.logos.set(lg, (g.logos.get(lg) || 0) + 1);
        });
        euroKeys().forEach(e => { const g = grp(e.k); g.vars.set(e.k, (g.vars.get(e.k) || 0) + 1); g.n++; g.where.set(L('Diğer ligler', 'Other leagues'), (g.where.get(L('Diğer ligler', 'Other leagues')) || 0) + 1); });
        Object.keys(competitionLogos || {}).forEach(k => { const g = grp(k); if (!g.vars.has(k)) g.vars.set(k, 0); if (okLogo(competitionLogos[k])) g.logos.set(competitionLogos[k], g.logos.get(competitionLogos[k]) || 0); });
        Object.keys(R.tours).forEach(n => { const g = grp(n); g.reg = n; if (!g.vars.has(n)) g.vars.set(n, 0); });
        const items = [];
        G.forEach(g => {
            const vars = [...g.vars.entries()].sort((a, b) => b[1] - a[1]);
            const name = g.reg || (vars.find(v => v[0] === g.canon) ? g.canon : vars[0][0]);
            const reg = g.reg && R.tours[g.reg];
            let logo = (reg && okLogo(reg.logo)) ? reg.logo : '';
            if (!logo) { try { logo = (typeof tourLogoOf === 'function' && tourLogoOf(name)) || ''; } catch (e) {} }
            if (!logo) logo = [...g.logos.entries()].sort((a, b) => b[1] - a[1]).map(x => x[0])[0] || '';
            items.push({ key: g.key, name, vars, n: g.n, logo: okLogo(logo) ? logo : '', logos: [...g.logos.keys()], where: [...g.where.entries()].sort((a, b) => b[1] - a[1]), reg: g.reg, regLogo: !!(reg && okLogo(reg.logo)), conflict: g.logos.size > 1, dupes: [], variantsMulti: vars.filter(v => v[1] > 0).length > 1 });
        });
        return items.sort((a, b) => a.name.localeCompare(b.name));
    }

    // ---------- işlemler ----------
    function finish() {
        bump(); applyAliases();
        try { urDirty = true; } catch (e) {}
        try { saveToLocalStorage(); } catch (e) {}
        augmentLists();
    }
    // varyantlar → tek ad (+ isteğe bağlı logo). Tüm kayıtlara işler.
    function applyTeam(variants, to, logo) {
        to = String(to || '').trim(); if (!to) return 0;
        const R = REG(), fromKeys = new Set(variants.map(nz)); fromKeys.add(nz(to));
        // 'to' başka bir takımın takma adıysa zincir oluşmasın
        const old = regIdx().a.get(nz(to)); if (old && nz(old) !== nz(to)) { /* takma ad olan bir ada çevriliyor → hedefi asıl ada çek */ to = old; }
        let n = 0;
        const slots = teamSlots(), groupLogo = (logo !== undefined && logo !== null) ? logo : null;
        slots.forEach(s => {
            if (!fromKeys.has(nz(s.o[s.k]))) return;
            if (s.o[s.k] !== to) { s.o[s.k] = to; n++; }
            if (s.lk && groupLogo !== null) s.o[s.lk] = groupLogo;
        });
        // lig tarihi puanları: anahtar = küçük harf takım adı
        Object.values(pyramidData || {}).forEach(o => { const P = o && o._pts; if (!P) return; Object.keys(P).forEach(lg => { const m = P[lg]; if (!m) return; Object.keys(m).forEach(k => { if (fromKeys.has(nz(k)) && k !== to.trim().toLowerCase()) { if (m[to.trim().toLowerCase()] === undefined) m[to.trim().toLowerCase()] = m[k]; delete m[k]; } }); }); });
        Object.keys(R.teams).forEach(k => { if (k !== to) R.teams[k].aliases = (R.teams[k].aliases || []).filter(a => !fromKeys.has(nz(a))); });
        // yönetici kaydı
        const e = R.teams[to] = R.teams[to] || { logo: '', aliases: [] };
        e.aliases = e.aliases || [];
        variants.forEach(v => { if (nz(v) !== nz(to) && !e.aliases.some(a => nz(a) === nz(v))) e.aliases.push(v); });
        Object.keys(R.teams).forEach(k => { if (k !== to && fromKeys.has(nz(k))) { (R.teams[k].aliases || []).forEach(a => { if (nz(a) !== nz(to) && !e.aliases.some(x => nz(x) === nz(a))) e.aliases.push(a); }); if (!e.logo && okLogo(R.teams[k].logo)) e.logo = R.teams[k].logo; delete R.teams[k]; } });
        if (groupLogo !== null) e.logo = groupLogo;
        // eski ad defterde canlanmasın
        try { Object.keys(teamBook || {}).forEach(k => { if (fromKeys.has(nz(k)) || (teamBook[k] && fromKeys.has(nz(teamBook[k].n)))) delete teamBook[k]; }); teamBook[urNorm(to)] = { n: to, l: okLogo(e.logo) ? e.logo : '' }; } catch (er) {}
        finish();
        return n;
    }
    function setTeamLogo(name, url) {
        const R = REG(), e = R.teams[name] = R.teams[name] || { logo: '', aliases: [] }, keys = new Set([nz(name)].concat((e.aliases || []).map(nz)));
        e.logo = url || '';
        teamSlots().forEach(s => { if (s.lk && keys.has(nz(s.o[s.k]))) s.o[s.lk] = url || ''; });
        try { teamBook[urNorm(name)] = { n: name, l: okLogo(url) ? url : '' }; } catch (er) {}
        finish();
    }
    function deleteTeam(it) {
        if (it.n > 0) return false;
        const R = REG(), keys = new Set(it.vars.map(v => nz(v[0])));
        Object.keys(R.teams).forEach(k => { if (keys.has(nz(k))) delete R.teams[k]; });
        try { Object.keys(teamBook || {}).forEach(k => { if (keys.has(nz(k)) || (teamBook[k] && keys.has(nz(teamBook[k].n)))) delete teamBook[k]; }); } catch (e) {}
        finish(); return true;
    }
    function addTeam(name, logo) {
        name = String(name || '').trim(); if (!name) return;
        const R = REG(), idx = regIdx(), ex = idx.t.get(nz(name)) || idx.a.get(nz(name));
        const nm = ex || name, e = R.teams[nm] = R.teams[nm] || { logo: '', aliases: [] };
        if (logo) e.logo = logo;
        try { teamBook[urNorm(nm)] = { n: nm, l: okLogo(e.logo) ? e.logo : '' }; } catch (er) {}
        finish(); return nm;
    }
    function applyTour(variants, to, logo) {
        to = String(to || '').trim(); if (!to) return 0;
        const R = REG(), keys = new Set(variants.map(tnz)); keys.add(tnz(to));
        let n = 0;
        tourSlots().forEach(s => {
            if (!keys.has(tnz(s.o[s.k]))) return;
            if (s.o[s.k] !== to) { s.o[s.k] = to; n++; }
            if (s.lk && logo !== undefined && logo !== null) s.o[s.lk] = logo;
        });
        // Kataloğa aynı adla birden çok kayıt girdiyse tekilleştir (özel olanlar)
        try { const seen = new Set(); customCatalog = customCatalog.filter(e => { if (!e || tnz(e.n) !== tnz(to)) return true; if (seen.has('x')) return false; seen.add('x'); return true; }); } catch (e) {}
        // diğer ligler (sezon → lig adı anahtarı)
        Object.keys(euroLeaguesData || {}).forEach(se => { const o = euroLeaguesData[se]; if (!o) return; Object.keys(o).forEach(k => { if (k !== to && keys.has(tnz(k))) { const has = Array.isArray(o[to]) && o[to].some(r => r && String(r.name || '').trim()); if (!has) o[to] = o[k]; delete o[k]; n++; } }); });
        // logolar
        let keep = (logo !== undefined && logo !== null) ? logo : null;
        if (keep === null) { const src = Object.keys(competitionLogos || {}).find(k => keys.has(tnz(k)) && okLogo(competitionLogos[k])); keep = src ? competitionLogos[src] : null; }
        Object.keys(competitionLogos || {}).forEach(k => { if (k !== to && keys.has(tnz(k))) delete competitionLogos[k]; });
        if (keep) competitionLogos[to] = keep; else if (logo === '') delete competitionLogos[to];
        Object.keys(R.tours).forEach(k => { if (k !== to) R.tours[k].aliases = (R.tours[k].aliases || []).filter(a => !keys.has(tnz(a))); });
        const e = R.tours[to] = R.tours[to] || { logo: '', aliases: [] };
        e.aliases = e.aliases || [];
        variants.forEach(v => { if (tnz(v) !== tnz(to) && !e.aliases.some(a => tnz(a) === tnz(v))) e.aliases.push(v); });
        Object.keys(R.tours).forEach(k => { if (k !== to && keys.has(tnz(k))) { (R.tours[k].aliases || []).forEach(a => { if (!e.aliases.some(x => tnz(x) === tnz(a))) e.aliases.push(a); }); if (!e.logo && okLogo(R.tours[k].logo)) e.logo = R.tours[k].logo; delete R.tours[k]; } });
        if (logo !== undefined && logo !== null) e.logo = logo; else if (keep && !e.logo) e.logo = keep;
        try { if (typeof tourRegister === 'function' && !tourFind(to)) tourRegister(to); } catch (er) {}
        finish(); return n;
    }
    function deleteTour(it) {
        if (it.n > 0) return false;
        const R = REG(), keys = new Set(it.vars.map(v => tnz(v[0])));
        Object.keys(R.tours).forEach(k => { if (keys.has(tnz(k))) delete R.tours[k]; });
        Object.keys(competitionLogos || {}).forEach(k => { if (keys.has(tnz(k))) delete competitionLogos[k]; });
        finish(); return true;
    }

    // ---------- arayüz ----------
    const ST = { open: false, tab: 'teams', q: '', f: 'all', items: [], sel: null, checked: new Set(), limit: 120, draft: null, cat: '', adding: false, msg: '' };
    const items = () => ST.items;
    function rescan() { ST.items = ST.tab === 'teams' ? buildTeams() : buildTours(); }
    function keyOf(name) { const k = ST.tab === 'teams' ? nz : tnz, it = ST.items.find(i => i.vars.some(v => k(v[0]) === k(name))); return it ? it.key : (ST.tab === 'teams' ? nz(name) : tnz(name)); }
    function cur() { return ST.sel == null ? null : ST.items.find(i => i.key === ST.sel) || null; }
    function catalogHits(q) {
        q = nz(q); if (q.length < 2) return [];
        const out = [], seen = new Set();
        const push = (n, l, g) => { if (!n || !okLogo(l) || seen.has(l)) return; seen.add(l); out.push({ n, l, g }); };
        try {
            if (ST.tab === 'teams') {
                (typeof FC26_TEAM_DATABASE !== 'undefined' ? FC26_TEAM_DATABASE : []).forEach(t => { if (t && typeof t === 'object' && t.name && (nz(t.name).includes(q) || looseKey(t.name) === looseKey(q))) push(t.name, t.logo, 'FC26'); });
                (typeof xcAllTeams === 'function' ? xcAllTeams() : []).forEach(t => { if (t && t.name && nz(t.name).includes(q)) push(t.name, t.logo, 'Wikidata'); });
            } else {
                (typeof TOURNAMENT_CATALOG !== 'undefined' ? TOURNAMENT_CATALOG : []).forEach(t => { if (t && t.n && tnz(t.n).includes(tnz(q))) { let l = ''; try { l = tourCatalogLogo(t.n) || ''; } catch (e) {} push(t.n, l, L('Katalog', 'Catalog')); } });
                (tournamentsList || []).forEach(t => { if (t && t.name && tnz(t.name).includes(tnz(q))) push(t.name, t.logoUrl, L('Kupalar', 'Trophies')); });
            }
        } catch (e) {}
        return out.slice(0, 30);
    }
    function suggestions(it) {
        const out = [], seen = new Set(it.logo ? [it.logo] : []);
        it.logos.forEach(l => { if (!seen.has(l)) { seen.add(l); out.push({ n: L('Sitede kayıtlı', 'On site'), l }); } });
        const q = ST.tab === 'teams' ? it.vars.map(v => v[0]).concat([it.name]) : [it.name];
        q.forEach(x => catalogHits(x).slice(0, 8).forEach(h => { if (!seen.has(h.l)) { seen.add(h.l); out.push({ n: h.n, l: h.l }); } }));
        return out.slice(0, 14);
    }
    function filtered() {
        const q = nz(ST.q);
        return ST.items.filter(it => {
            if (q && !it.vars.some(v => nz(v[0]).includes(q)) && !nz(it.name).includes(q)) return false;
            if (ST.f === 'nologo') return !it.logo;
            if (ST.f === 'dupe') return it.dupes.length > 0 || it.variantsMulti;
            if (ST.f === 'unused') return it.n === 0;
            if (ST.f === 'conflict') return it.conflict;
            return true;
        });
    }
    const img = (u, c) => u ? `<img src="${esc(u)}" alt="" class="${c || ''}" loading="lazy" onerror="this.style.visibility='hidden'">` : `<span class="${c || ''} rg-noimg"><i class="fa-solid fa-image"></i></span>`;
    function render() {
        let ov = document.getElementById('gtrg-ov'); if (!ov) return;
        const F = filtered(), shown = F.slice(0, ST.limit), it = cur();
        const cnt = f => ST.items.filter(i => f === 'nologo' ? !i.logo : f === 'dupe' ? (i.dupes.length || i.variantsMulti) : f === 'unused' ? i.n === 0 : f === 'conflict' ? i.conflict : true).length;
        const chip = (k, t) => `<button class="rg-chip${ST.f === k ? ' on' : ''}" onclick="gtRg.filter('${k}')">${t} <em>${cnt(k)}</em></button>`;
        const rows = shown.map(i => {
            const flags = [];
            if (!i.logo) flags.push(`<i class="rg-fl r">${L('logosuz', 'no logo')}</i>`);
            if (i.dupes.length) flags.push(`<i class="rg-fl a">${L('olası kopya', 'possible duplicate')}</i>`);
            if (i.variantsMulti) flags.push(`<i class="rg-fl a">${i.vars.filter(v => v[1] > 0).length} ${L('yazım', 'spellings')}</i>`);
            if (i.conflict) flags.push(`<i class="rg-fl b">${L('farklı logolar', 'logo conflict')}</i>`);
            if (!i.n) flags.push(`<i class="rg-fl g">${L('kullanılmıyor', 'unused')}</i>`);
            return `<div class="rg-row${ST.sel === i.key ? ' on' : ''}" onclick="gtRg.sel('${esc(i.key).replace(/'/g, '&#39;')}')">
                <input type="checkbox" ${ST.checked.has(i.key) ? 'checked' : ''} onclick="event.stopPropagation();gtRg.chk('${esc(i.key).replace(/'/g, '&#39;')}',this.checked)" aria-label="${L('Seç', 'Select')}">
                ${img(i.logo, 'rg-lg')}<div class="rg-nm"><b>${esc(i.name)}</b><span>${i.n} ${L('kullanım', 'uses')}${flags.length ? ' · ' : ''}${flags.join('')}</span></div></div>`;
        }).join('');
        const nChk = ST.checked.size;
        const bulk = nChk > 1 ? `<div class="rg-bulk"><span>${nChk} ${L('seçili', 'selected')}</span><button class="rg-btn pri" onclick="gtRg.mergeOpen()"><i class="fa-solid fa-code-merge"></i> ${L('Tek ada birleştir', 'Merge into one')}</button><button class="rg-btn" onclick="gtRg.unchk()">${L('Seçimi kaldır', 'Clear')}</button></div>` : '';
        ov.innerHTML = `<div class="rg-modal${it || ST.adding ? ' has-sel' : ''}" role="dialog" aria-modal="true">
            <div class="rg-hd"><h3><i class="fa-solid fa-tags"></i> ${L('Takım ve Turnuva Yöneticisi', 'Team & Tournament Manager')}</h3>
                <div class="rg-tabs"><button class="${ST.tab === 'teams' ? 'on' : ''}" onclick="gtRg.tab('teams')"><i class="fa-solid fa-shield-halved"></i> ${L('Takımlar', 'Teams')}</button><button class="${ST.tab === 'tours' ? 'on' : ''}" onclick="gtRg.tab('tours')"><i class="fa-solid fa-trophy"></i> ${L('Turnuvalar', 'Tournaments')}</button></div>
                <button class="rg-x" onclick="gtRg.close()" aria-label="${L('Kapat', 'Close')}" title="${L('Kapat', 'Close')}">✕</button></div>
            <div class="rg-bd">
                <div class="rg-left">
                    <div class="rg-tools"><input id="rg-q" type="search" value="${esc(ST.q)}" placeholder="${L('Ara…', 'Search…')}" oninput="gtRg.search(this.value)">
                        <button class="rg-btn pri" onclick="gtRg.addOpen()"><i class="fa-solid fa-plus"></i> ${ST.tab === 'teams' ? L('Yeni takım', 'New team') : L('Yeni turnuva', 'New tournament')}</button></div>
                    <div class="rg-chips">${chip('all', L('Tümü', 'All'))}${chip('nologo', L('Logosuz', 'No logo'))}${chip('dupe', L('Olası kopya / çoklu yazım', 'Duplicates'))}${chip('conflict', L('Logo çakışması', 'Conflicts'))}${chip('unused', L('Kullanılmayan', 'Unused'))}</div>
                    ${bulk}
                    ${ST.f === 'unused' && ST.items.some(i => i.n === 0 && !i.reg) ? `<button class="rg-btn dng rg-purge" onclick="gtRg.purgeUnused()"><i class="fa-solid fa-broom"></i> ${L('Kullanılmayanları temizle', 'Clean unused')}</button>` : ''}
                    <div class="rg-list">${rows || `<p class="rg-empty">${L('Sonuç yok.', 'No results.')}</p>`}${F.length > shown.length ? `<button class="rg-more" onclick="gtRg.more()">+ ${F.length - shown.length} ${L('tane daha göster', 'more')}</button>` : ''}</div>
                </div>
                <div class="rg-right">${ST.adding ? addHtml() : (it ? editHtml(it) : `<div class="rg-ph"><i class="fa-solid fa-hand-pointer"></i><p>${ST.tab === 'teams' ? L('Soldan bir takım seç; adını, logosunu ve farklı yazımlarını burada düzenle.', 'Pick a team to edit its name, logo and spellings.') : L('Soldan bir turnuva seç; adını ve logosunu burada düzenle.', 'Pick a tournament to edit.')}</p><small>${L('Değişiklikler sitedeki tüm kayıtlara (fikstür, tablolar, elemeler, transferler, kupalar, lig tarihi…) işlenir.', 'Changes are applied to every record on the site.')}</small></div>`)}</div>
            </div>
            ${ST.msg ? `<div class="rg-toast">${esc(ST.msg)}</div>` : ''}
        </div>`;
        const q = document.getElementById('rg-q'); if (q && ST.keepFocus) { q.focus(); try { q.setSelectionRange(q.value.length, q.value.length); } catch (e) {} ST.keepFocus = false; }
    }
    function addHtml() {
        const d = ST.draft || (ST.draft = { name: '', logo: '' });
        return `<div class="rg-ed"><button class="rg-back" onclick="gtRg.back()"><i class="fa-solid fa-arrow-left"></i> ${L('Liste', 'List')}</button>
            <h4>${ST.tab === 'teams' ? L('Yeni takım ekle', 'Add team') : L('Yeni turnuva ekle', 'Add tournament')}</h4>
            <label>${L('Ad', 'Name')}</label><input id="rg-an" value="${esc(d.name)}" list="${ST.tab === 'teams' ? 'global-team-datalist' : 'global-tournament-datalist'}" oninput="gtRg.draft('name',this.value)" onchange="gtRg.draftName(this.value)" placeholder="${L('Resmi / standart ad', 'Official name')}">
            <label>${L('Logo', 'Logo')}</label>${logoBlock(d.logo, 'draft')}
            ${catBlock(d.name, 'draft')}
            <div class="rg-act"><button class="rg-btn pri" onclick="gtRg.addSave()"><i class="fa-solid fa-check"></i> ${L('Ekle', 'Add')}</button><button class="rg-btn" onclick="gtRg.back()">${L('Vazgeç', 'Cancel')}</button></div></div>`;
    }
    function logoBlock(url, mode) {
        return `<div class="rg-logo"><div class="rg-prev">${img(url, 'rg-pv')}</div>
            <div class="rg-lgin"><input id="rg-url" value="${esc(url && url.startsWith('data:') ? '' : url || '')}" placeholder="${url && url.startsWith('data:') ? L('(yüklenen dosya)', '(uploaded file)') : 'https://…'}" oninput="gtRg.logoInput('${mode}',this.value)">
            <div class="rg-lgb"><label class="rg-btn"><i class="fa-solid fa-upload"></i> ${L('Dosya yükle', 'Upload')}<input type="file" accept="image/*" hidden onchange="gtRg.upload('${mode}',this)"></label>
            <button class="rg-btn" onclick="gtRg.logoInput('${mode}','');gtRg.rerender()"><i class="fa-solid fa-eraser"></i> ${L('Sıfırla', 'Reset')}</button></div></div></div>`;
    }
    function catBlock(seed, mode) {
        const hits = ST.cat ? catalogHits(ST.cat) : [];
        return `<label>${L('Katalogdan logo bul', 'Find logo in catalog')}</label><input id="rg-cat" value="${esc(ST.cat)}" placeholder="${L('Takım / turnuva adı yaz…', 'Type a name…')}" oninput="gtRg.catSearch('${mode}',this.value)">
            <div class="rg-sug" id="rg-cat-res">${hits.map((h, i) => `<button class="rg-s" onclick="gtRg.pickCat('${mode}',${i})" title="${esc(h.n)} · ${esc(h.g)}">${img(h.l, 'rg-sl')}<span>${esc(h.n)}</span></button>`).join('')}</div>`;
    }
    function aliasList(it) { const R = REG()[ST.tab === 'teams' ? 'teams' : 'tours']; return (it.reg && R[it.reg] && R[it.reg].aliases) || []; }
    function aliasChips(it) {
        const a = aliasList(it); if (!a.length) return '';
        return `<div class="rg-als"><small>${L('Kayıtlı takma adlar (yazılınca otomatik düzelir)', 'Saved aliases (auto-corrected on entry)')}</small>${a.map((x, i) => `<span class="rg-v">${esc(x)}<button onclick="gtRg.rmAlias(${i})" title="${L('Takma adı kaldır', 'Remove alias')}" aria-label="${L('Takma adı kaldır', 'Remove alias')}">×</button></span>`).join('')}</div>`;
    }
    function editHtml(it) {
        const d = ST.draft && ST.draft.key === it.key ? ST.draft : (ST.draft = { key: it.key, name: it.name, logo: it.logo });
        const sug = suggestions(it);
        const vars = it.vars.filter(v => v[0] !== d.name || v[1] > 0);
        const dup = it.dupes.length ? `<div class="rg-box a"><b>${L('Olası aynı takım(lar)', 'Possible duplicates')}</b>${it.dupes.map(x => `<div class="rg-dp">${img(x.logo, 'rg-sl')}<span>${esc(x.name)} <small>${x.n} ${L('kullanım', 'uses')}</small></span><button class="rg-btn sm" onclick="gtRg.mergeInto('${esc(x.key).replace(/'/g, '&#39;')}')">${L('Bununla birleştir', 'Merge')}</button></div>`).join('')}</div>` : '';
        return `<div class="rg-ed"><button class="rg-back" onclick="gtRg.back()"><i class="fa-solid fa-arrow-left"></i> ${L('Liste', 'List')}</button>
            <h4>${esc(it.name)}</h4>
            <label>${ST.tab === 'teams' ? L('Standart takım adı', 'Standard team name') : L('Standart turnuva adı', 'Standard tournament name')}</label>
            <input id="rg-nm" value="${esc(d.name)}" list="${ST.tab === 'teams' ? 'global-team-datalist' : 'global-tournament-datalist'}" oninput="gtRg.draft('name',this.value)">
            <label>${L('Sitede bulunan yazımlar', 'Spellings found')} <small>${L('(hepsi yukarıdaki ada çevrilir ve takma ad olarak kaydedilir)', '(all become the name above)')}</small></label>
            <div class="rg-vars">${vars.map(v => `<span class="rg-v${v[0] === d.name ? ' on' : ''}" onclick="gtRg.useName(${JSON.stringify(v[0]).replace(/"/g, '&quot;')})" title="${L('Bu yazımı standart yap', 'Use as standard')}">${esc(v[0])}<em>${v[1]}</em></span>`).join('') || '—'}</div>
            ${aliasChips(it)}
            ${dup}
            <label>${L('Logo', 'Logo')}</label>${logoBlock(d.logo, 'edit')}
            ${sug.length ? `<div class="rg-sug">${sug.map((s, i) => `<button class="rg-s" onclick="gtRg.pickSug(${i})" title="${esc(s.n)}">${img(s.l, 'rg-sl')}<span>${esc(s.n)}</span></button>`).join('')}</div>` : ''}
            ${catBlock(it.name, 'edit')}
            <label>${L('Başka bir yazımı bu kayda ekle', 'Merge another spelling')}</label>
            <div class="rg-mrow"><input id="rg-mi" list="${ST.tab === 'teams' ? 'global-team-datalist' : 'global-tournament-datalist'}" placeholder="${L('Örn: Hearts', 'e.g. Hearts')}"><button class="rg-btn" onclick="gtRg.addVariant()"><i class="fa-solid fa-plus"></i> ${L('Ekle', 'Add')}</button></div>
            <div class="rg-where"><b>${L('Nerelerde kullanılıyor', 'Used in')}</b>${it.where.length ? it.where.map(w => `<span>${esc(w[0])} <em>${w[1]}</em></span>`).join('') : `<span>${L('Hiçbir yerde', 'Nowhere')}</span>`}</div>
            <div class="rg-act"><button class="rg-btn pri" onclick="gtRg.save()"><i class="fa-solid fa-check"></i> ${L('Kaydet ve her yere uygula', 'Save & apply everywhere')}</button>
                ${it.n === 0 ? `<button class="rg-btn dng" onclick="gtRg.del()"><i class="fa-solid fa-trash"></i> ${L('Kaydı sil', 'Delete')}</button>` : ''}</div></div>`;
    }
    function toast(m) { ST.msg = m; render(); clearTimeout(toast._t); toast._t = setTimeout(() => { ST.msg = ''; const t = document.querySelector('#gtrg-ov .rg-toast'); if (t) t.remove(); }, 3500); }
    function refreshSite() { try { if (typeof rerenderCurrentPanel === 'function') rerenderCurrentPanel(); } catch (e) {} }

    // ---------- etkileşim ----------
    function downscale(file, cb) {
        const fr = new FileReader();
        fr.onload = () => { const im = new Image(); im.onload = () => { const m = 192, r = Math.min(1, m / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * r)); c.height = Math.max(1, Math.round(im.height * r)); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); cb(c.toDataURL('image/webp', 0.85)); }; im.onerror = () => cb(''); im.src = fr.result; };
        fr.readAsDataURL(file);
    }
    function mergeVariantsOf(it) { return it.vars.map(v => v[0]); }
    const api = window.gtRg = {
        open(tab) {
            ST.open = true; if (tab) ST.tab = tab; ST.sel = null; ST.draft = null; ST.adding = false; ST.checked = new Set(); ST.q = ''; ST.f = 'all'; ST.limit = 120; ST.cat = '';
            let ov = document.getElementById('gtrg-ov');
            if (!ov) {
                ov = document.createElement('div'); ov.id = 'gtrg-ov'; ov.className = 'rg-ov pyr-ov';
                ov.addEventListener('mousedown', e => { if (e.target === ov) api.close(); });
                document.body.appendChild(ov);
                document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('gtrg-ov')) api.close(); });
            }
            rescan(); render();
        },
        close() { const ov = document.getElementById('gtrg-ov'); if (ov) ov.remove(); ST.open = false; refreshSite(); },
        tab(t) { ST.tab = t; ST.sel = null; ST.draft = null; ST.adding = false; ST.checked = new Set(); ST.cat = ''; ST.f = 'all'; ST.limit = 120; rescan(); render(); },
        filter(f) { ST.f = f; ST.limit = 120; render(); },
        search(v) { ST.q = v; ST.limit = 120; ST.keepFocus = true; render(); },
        more() { ST.limit += 200; render(); },
        sel(k) { ST.sel = k; ST.adding = false; ST.draft = null; ST.cat = ''; render(); },
        back() { ST.sel = null; ST.adding = false; ST.draft = null; render(); },
        chk(k, on) { on ? ST.checked.add(k) : ST.checked.delete(k); render(); },
        unchk() { ST.checked = new Set(); render(); },
        rerender() { render(); },
        draft(k, v) { if (!ST.draft) ST.draft = {}; ST.draft[k] = v; },
        draftName(v) { const nm = ST.tab === 'teams' ? (regIdx().t.get(nz(v)) || v) : v; if (ST.draft) ST.draft.name = nm; },
        logoInput(mode, v) { if (!ST.draft) ST.draft = {}; ST.draft.logo = String(v || '').trim(); const pv = document.querySelector('.rg-prev'); if (pv) pv.innerHTML = img(ST.draft.logo, 'rg-pv'); },
        upload(mode, inp) { const f = inp.files && inp.files[0]; if (!f) return; downscale(f, d => { if (!d) { toast(L('Dosya okunamadı.', 'Could not read file.')); return; } if (!ST.draft) ST.draft = {}; ST.draft.logo = d; render(); }); },
        useName(n) { if (ST.draft) { ST.draft.name = n; const i = document.getElementById('rg-nm'); if (i) i.value = n; render(); } },
        pickSug(i) { const it = cur(); if (!it) return; const s = suggestions(it)[i]; if (s && ST.draft) { ST.draft.logo = s.l; render(); } },
        catSearch(mode, v) { ST.cat = v; const res = document.getElementById('rg-cat-res'); if (!res) return; const hits = catalogHits(v); ST._hits = hits; res.innerHTML = hits.map((h, i) => `<button class="rg-s" onclick="gtRg.pickCat('${mode}',${i})" title="${esc(h.n)} · ${esc(h.g)}">${img(h.l, 'rg-sl')}<span>${esc(h.n)}</span></button>`).join(''); },
        pickCat(mode, i) { const h = (ST._hits || catalogHits(ST.cat))[i]; if (!h) return; if (!ST.draft) ST.draft = {}; ST.draft.logo = h.l; if (mode === 'draft' && !ST.draft.name) ST.draft.name = h.n; render(); },
        addVariant() {
            const it = cur(), inp = document.getElementById('rg-mi'); if (!it || !inp || !inp.value.trim()) return;
            const v = inp.value.trim(), d = ST.draft;
            const other = ST.items.find(x => x !== it && x.vars.some(y => (ST.tab === 'teams' ? nz(y[0]) === nz(v) : tnz(y[0]) === tnz(v))));
            const vars = mergeVariantsOf(it).concat(other ? mergeVariantsOf(other) : [v]);
            const to = (d && d.name) || it.name, logo = (d && d.logo !== undefined) ? d.logo : it.logo;
            if (ST.tab === 'teams') applyTeam(vars, to, logo || null); else applyTour(vars, to, logo || null);
            ST.sel = null; rescan(); ST.sel = keyOf(to); ST.draft = null; rescan(); refreshSite(); toast(L('Yazım eklendi ve tüm kayıtlara işlendi.', 'Spelling merged everywhere.'));
        },
        mergeInto(k) {
            const it = cur(), o = ST.items.find(x => x.key === k); if (!it || !o) return;
            const d = ST.draft, to = (d && d.name) || it.name, logo = (d && d.logo) || it.logo || o.logo || null;
            const vars = mergeVariantsOf(it).concat(mergeVariantsOf(o));
            if (ST.tab === 'teams') applyTeam(vars, to, logo); else applyTour(vars, to, logo);
            ST.sel = null; rescan(); ST.sel = keyOf(to); ST.draft = null; rescan(); refreshSite(); toast(L('Birleştirildi.', 'Merged.'));
        },
        mergeOpen() {
            const sel = ST.items.filter(i => ST.checked.has(i.key)); if (sel.length < 2) return;
            const best = sel.slice().sort((a, b) => (b.n - a.n))[0];
            const ov = document.getElementById('gtrg-ov'); if (!ov) return;
            const box = document.createElement('div'); box.className = 'rg-dlg'; box.id = 'rg-dlg';
            box.innerHTML = `<div class="rg-dc"><h4>${L('Hangi ad standart olsun?', 'Which name should be standard?')}</h4>
                ${sel.map((i, n) => `<label class="rg-rd"><input type="radio" name="rg-mn" value="${n}" ${i === best ? 'checked' : ''}> ${img(i.logo, 'rg-sl')} <span>${esc(i.name)} <small>${i.n} ${L('kullanım', 'uses')}</small></span></label>`).join('')}
                <label class="rg-rd"><input type="radio" name="rg-mn" value="x"> <span>${L('Başka ad:', 'Other:')}</span> <input id="rg-mx" placeholder="${L('Yeni standart ad', 'New standard name')}"></label>
                <div class="rg-act"><button class="rg-btn pri" onclick="gtRg.mergeGo()">${L('Birleştir', 'Merge')}</button><button class="rg-btn" onclick="document.getElementById('rg-dlg').remove()">${L('Vazgeç', 'Cancel')}</button></div></div>`;
            ov.querySelector('.rg-modal').appendChild(box); ST._ms = sel;
        },
        mergeGo() {
            const sel = ST._ms || [], r = document.querySelector('input[name="rg-mn"]:checked'); if (!r) return;
            let to, logo;
            if (r.value === 'x') { to = (document.getElementById('rg-mx').value || '').trim(); if (!to) return; logo = (sel.find(i => i.logo) || {}).logo || null; }
            else { const w = sel[+r.value]; to = w.name; logo = w.logo || (sel.find(i => i.logo) || {}).logo || null; }
            const vars = []; sel.forEach(i => vars.push(...mergeVariantsOf(i)));
            if (ST.tab === 'teams') applyTeam(vars, to, logo); else applyTour(vars, to, logo);
            ST.checked = new Set(); ST.sel = null; rescan(); ST.sel = keyOf(to); ST.draft = null; rescan(); refreshSite(); toast(L('Birleştirildi ve tüm kayıtlara işlendi.', 'Merged everywhere.'));
        },
        save() {
            const it = cur(), d = ST.draft; if (!it || !d) return;
            const to = String(d.name || '').trim(); if (!to) { toast(L('Ad boş olamaz.', 'Name required.')); return; }
            const vars = mergeVariantsOf(it), logo = d.logo === undefined ? it.logo : d.logo;
            // başka bir kayıtla aynı ada çevriliyorsa onu da kapsa
            const other = ST.items.find(x => x !== it && (ST.tab === 'teams' ? nz(x.name) === nz(to) : tnz(x.name) === tnz(to)));
            if (other) vars.push(...mergeVariantsOf(other));
            const before = it.n;
            if (ST.tab === 'teams') { applyTeam(vars, to, logo || ''); if (!logo) setTeamLogo(to, ''); } else applyTour(vars, to, logo || '');
            ST.sel = null; rescan(); ST.sel = keyOf(to); ST.draft = null; rescan(); refreshSite();
            toast(L(`Kaydedildi — ${before} kayıt güncellendi.`, `Saved — ${before} records updated.`));
        },
        del() {
            const it = cur(); if (!it) return;
            if (!confirm(L('Bu kayıt silinsin mi? (Sitede hiçbir yerde kullanılmıyor)', 'Delete this record?'))) return;
            (ST.tab === 'teams' ? deleteTeam(it) : deleteTour(it)); ST.sel = null; ST.draft = null; rescan(); render();
        },
        rmAlias(i) {
            const it = cur(); if (!it || !it.reg) return;
            const R = REG()[ST.tab === 'teams' ? 'teams' : 'tours'], e = R[it.reg]; if (!e || !e.aliases) return;
            const a = e.aliases.splice(i, 1)[0]; if (a == null) return;
            if (ST.tab === 'teams') { try { delete window.gtTeamAlias[nz(a)]; if (typeof TEAM_ALIASES !== 'undefined') delete TEAM_ALIASES[teamNorm(a)]; } catch (er) {} }
            finish(); rescan(); refreshSite(); toast(L('Takma ad kaldırıldı. (Daha önce düzeltilen kayıtlar eski haline dönmez.)', 'Alias removed. (Already-renamed records are not reverted.)'));
        },
        purgeUnused() {
            const list = ST.items.filter(i => i.n === 0 && !i.reg); if (!list.length) return;
            if (!confirm(L(`${list.length} kullanılmayan kayıt defterden silinsin mi?`, `Delete ${list.length} unused records?`))) return;
            list.forEach(i => (ST.tab === 'teams' ? deleteTeam(i) : deleteTour(i))); ST.sel = null; ST.draft = null; rescan(); render(); toast(L('Temizlendi.', 'Cleaned.'));
        },
        addOpen() { ST.adding = true; ST.sel = null; ST.draft = { name: '', logo: '' }; ST.cat = ''; render(); },
        addSave() {
            const d = ST.draft || {}; const nm = String(d.name || '').trim(); if (!nm) { toast(L('Ad gerekli.', 'Name required.')); return; }
            if (ST.tab === 'teams') addTeam(nm, d.logo || ''); else {
                const R = REG(); try { if (typeof tourRegister === 'function') tourRegister(nm); } catch (e) {}
                const e = R.tours[nm] = R.tours[nm] || { logo: '', aliases: [] }; if (d.logo) { e.logo = d.logo; competitionLogos[nm] = d.logo; } finish();
            }
            ST.adding = false; ST.draft = null; rescan(); ST.sel = keyOf(nm); render(); toast(L('Eklendi.', 'Added.'));
        }
    };

    api._t = { buildTeams, buildTours, applyTeam, applyTour, setTeamLogo, addTeam, deleteTeam, regIdx, applyAliases };
    // ---------- Ayarlar kartı ----------
    window.rgSettingsCard = function () {
        if (typeof sxCard !== 'function') return '';
        const R = REG(), n = Object.keys(R.teams).length;
        return sxCard({ tone: 'amber', icon: 'fa-tags', tag: L('Takım ve Medya', 'Teams & Media'), title: L('Takım ve Turnuva Yöneticisi', 'Team & Tournament Manager'), badge: n + ' ' + L('kayıtlı takım', 'saved teams'),
            desc: L('Sitedeki tüm takım ve turnuva adlarını/logolarını tek yerden düzenle; farklı yazımları tek ada birleştir.', 'Edit every team and tournament name/logo in one place; merge different spellings into one.'),
            body: `<div class="sx-actions"><button type="button" onclick="gtRg.open()" class="sx-btn pri"><i class="fa-solid fa-pen-to-square" aria-hidden="true"></i><span>${L('Yöneticiyi aç', 'Open manager')}</span></button></div>` });
    };
    // açılışta kayıtlı takma adları işle
    try { REG(); applyAliases(); } catch (e) {}
})();
