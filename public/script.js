/* ============================================
   JUMP CLUB — Script Principal
   ============================================ */

// --- SUPABASE CONFIG ---
const SUPABASE_URL = 'https://zcxspkeaybrcaljgdapb.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpjeHNwa2VheWJyY2FsamdkYXBiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYxNjk4NzEsImV4cCI6MjA5MTc0NTg3MX0.JeBvtDg0Txl6a_1vHNft3WZBR47BXLtOSE81gGeIzi0';

const supabaseHeaders = {
    'Content-Type': 'application/json',
    'apikey': SUPABASE_KEY,
    'Authorization': `Bearer ${SUPABASE_KEY}`
};

// --- DATABASE ---
async function getInscriptions() {
    try {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/inscriptions?order=created_at.desc`, {
            headers: supabaseHeaders
        });
        if (!res.ok) throw new Error('Fetch failed');
        return await res.json();
    } catch (e) {
        console.error('Supabase fetch error:', e);
        // Fallback localStorage
        return JSON.parse(localStorage.getItem('jump_club_inscriptions') || '[]');
    }
}

async function saveInscription(data) {
    const row = {
        child_name: data.childName,
        child_last_name: data.childLastName || '',
        child_age: parseInt(data.childAge),
        activity: data.activity,
        period: data.period,
        group_name: assignGroup(data.activity, data.childAge),
        swim_group: data.swimGroup || '',
        time_slot: data.timeSlot || '',
        parent_name: data.parentName,
        parent_last_name: data.parentLastName || '',
        parent_email: data.parentEmail,
        parent_phone: data.parentPhone,
        message: data.message || '',
        price: data.price || 0,
        payment_method: data.paymentMethod || 'non specifie',
        payment_status: 'pending'
    };

    try {
        const res = await fetch(`${SUPABASE_URL}/rest/v1/inscriptions`, {
            method: 'POST',
            headers: { ...supabaseHeaders, 'Prefer': 'return=representation' },
            body: JSON.stringify(row)
        });
        if (!res.ok) throw new Error('Insert failed');
        const result = await res.json();
        const saved = result[0];
        updateAdminPanel();
        return saved;
    } catch (e) {
        console.error('Supabase insert error:', e);
        // Fallback localStorage
        const local = JSON.parse(localStorage.getItem('jump_club_inscriptions') || '[]');
        row.id = Date.now();
        row.created_at = new Date().toISOString();
        local.push(row);
        localStorage.setItem('jump_club_inscriptions', JSON.stringify(local));
        updateAdminPanel();
        return row;
    }
}

// --- PLACES SYSTEM ---
let placesData = null;
async function loadPlaces() {
    try {
        const r = await fetch('/api/places');
        if (r.ok) placesData = await r.json();
    } catch (e) { console.error('Places load error:', e); }
}
loadPlaces().then(renderPlacesCards);

function switchStageLoc(period, loc) {
    document.querySelectorAll('.stage-loc-content[data-period="'+period+'"]').forEach(function(el) {
        el.style.display = el.getAttribute('data-loc') === loc ? '' : 'none';
    });
    var parent = document.querySelector('.stage-loc-content[data-period="'+period+'"]').closest('.places-period-card');
    if (parent) {
        parent.querySelectorAll('.day-tab').forEach(function(b) {
            b.classList.toggle('active', b.textContent.toLowerCase().includes(loc));
        });
    }
}

function switchMolDay(day) {
    document.querySelectorAll('#natDayTabs .day-tab').forEach(function(b) {
        b.classList.toggle('active', b.textContent === day);
    });
    document.querySelectorAll('.nat-day-content').forEach(function(el) {
        el.style.display = el.getAttribute('data-day') === day ? '' : 'none';
    });
}

function switchIxDay(day) {
    document.querySelectorAll('#ixDayTabs .day-tab').forEach(function(b) {
        b.classList.toggle('active', b.textContent === day);
    });
    document.querySelectorAll('.ix-day-content').forEach(function(el) {
        el.style.display = el.getAttribute('data-ixday') === day ? '' : 'none';
    });
}

const stagePeriodsConfig = [
    { value: 'noel-s2', label: 'Vacances de Noël — Semaine 2', dates: '29 déc. – 2 jan. 2027', disabledLocs: ['molenbeek'] },
    { value: 'carnaval-s1', label: 'Vacances de Carnaval — Semaine 1', dates: 'Février 2027', soon: true },
    { value: 'paques-s1', label: 'Vacances de Pâques — Semaine 1', dates: 'Avril 2027', soon: true },
];
const stageGroupsConfig = {
    molenbeek: [
        { activity: 'stage-start-molenbeek', name: 'Jumpy Start', age: '3–4 ans', max: 15, mascot: 'assets/jumpy-start-mascotte.png' },
        { activity: 'stage-boost-molenbeek', name: 'Jumpy Boost', age: '5–6 ans', max: 20, mascot: 'assets/jumpy-boost-mascotte.png' },
        { activity: 'stage-go-molenbeek', name: 'Jumpy Go', age: '7–12 ans', max: 30, mascot: 'assets/jumpy-go-mascotte.png' },
    ],
    uccle: [
        { activity: 'stage-start-uccle', name: 'Jumpy Start', age: '3–4 ans', max: 15, mascot: 'assets/jumpy-start-mascotte.png' },
        { activity: 'stage-boost-uccle', name: 'Jumpy Boost', age: '5–6 ans', max: 20, mascot: 'assets/jumpy-boost-mascotte.png' },
        { activity: 'stage-go-uccle', name: 'Jumpy Go', age: '7–12 ans', max: 30, mascot: 'assets/jumpy-go-mascotte.png', forceFull: { 'noel-s2': true } },
    ]
};
const natationConfig = {
    molenbeek: {
        label: 'Molenbeek',
        groups: [
            { swimGroup: 'blanc', name: 'Groupe Blanc', desc: 'Débutant', max: 6 },
            { swimGroup: 'dore', name: 'Groupe Doré', desc: 'Débutant+', max: 7 },
            { swimGroup: 'jaune', name: 'Groupe Jaune', desc: 'Intermédiaire', max: 7 },
            { swimGroup: 'rouge', name: 'Groupe Rouge', desc: 'Intermédiaire+', max: 8 },
            { swimGroup: 'vert', name: 'Groupe Vert', desc: 'Confirmé', max: 8 },
        ]
    },
    ixelles: {
        label: 'Ixelles',
        groups: [
            { swimGroup: 'debutant', name: 'Groupe Blanc', desc: 'Débutant', max: 7 },
            { swimGroup: 'moyen', name: 'Groupe Jaune', desc: 'Intermédiaire', max: 9 },
            { swimGroup: 'fort', name: 'Groupe Vert', desc: 'Confirmé', max: 12 },
        ]
    }
};

function renderPlacesCards() {
    const stagesEl = document.getElementById('placesStagesContent');
    const natEl = document.getElementById('placesNatationContent');
    const tsEl = document.getElementById('placesTimestamp');
    if (!stagesEl || !natEl) return;
    if (tsEl) tsEl.textContent = 'Places actualisées automatiquement · ' + new Date().toLocaleTimeString('fr-BE', { hour: '2-digit', minute: '2-digit' });

    // --- STAGES ---
    stagesEl.innerHTML = '';
    stagePeriodsConfig.forEach(period => {
        if (period.soon) {
            stagesEl.innerHTML += `<div class="places-period-card" style="opacity:0.5;"><div class="places-period-header"><div><div class="places-period-title">${period.label}</div><div class="places-period-dates">${period.dates}</div></div><span style="background:#eee;color:#999;padding:4px 12px;border-radius:20px;font-size:0.85rem;font-weight:600;">Bientôt</span></div></div>`;
            return;
        }
        let html = `<div class="places-period-card"><div class="places-period-header"><div><div class="places-period-title">${period.label}</div><div class="places-period-dates">${period.dates}</div></div></div>`;
        const pId = period.value;
        const disabledLocs = period.disabledLocs || [];
        const availableLocs = ['molenbeek', 'uccle'].filter(l => !disabledLocs.includes(l));
        const firstAvail = availableLocs[0] || 'uccle';
        html += `<div style="display:flex;gap:8px;margin-bottom:16px;flex-wrap:wrap;">
            <button type="button" class="day-tab ${firstAvail === 'molenbeek' ? 'active' : ''} ${disabledLocs.includes('molenbeek') ? 'disabled-tab' : ''}" onclick="${disabledLocs.includes('molenbeek') ? '' : "switchStageLoc('"+pId+"','molenbeek')"}" ${disabledLocs.includes('molenbeek') ? 'style="opacity:0.4;cursor:default;text-decoration:line-through;"' : ''}>Molenbeek${disabledLocs.includes('molenbeek') ? ' (pas de stage)' : ''}</button>
            <button type="button" class="day-tab ${firstAvail === 'uccle' ? 'active' : ''} ${disabledLocs.includes('uccle') ? 'disabled-tab' : ''}" onclick="${disabledLocs.includes('uccle') ? '' : "switchStageLoc('"+pId+"','uccle')"}" ${disabledLocs.includes('uccle') ? 'style="opacity:0.4;cursor:default;text-decoration:line-through;"' : ''}>Uccle${disabledLocs.includes('uccle') ? ' (pas de stage)' : ''}</button>
        </div>`;
        ['molenbeek', 'uccle'].forEach((loc, li) => {
            const isDisabled = disabledLocs.includes(loc);
            const showByDefault = loc === firstAvail;
            html += `<div class="stage-loc-content" data-period="${pId}" data-loc="${loc}" style="${showByDefault ? '' : 'display:none;'}"><div class="places-groups">`;
            if (isDisabled) {
                html += `<div style="text-align:center;padding:30px;color:#999;font-size:1rem;">Pas de stage à ${loc === 'molenbeek' ? 'Molenbeek' : 'Uccle'} pour cette période</div>`;
                html += '</div></div>';
                return;
            }
            stageGroupsConfig[loc].forEach(g => {
                const info = getPlacesInfo(g.activity, period.value);
                const forcedFull = g.forceFull && g.forceFull[period.value];
                const remaining = forcedFull ? 0 : (info ? info.remaining : g.max);
                const total = info ? info.total : g.max;
                const inscribed = forcedFull ? total : (info ? info.inscribed : 0);
                const isFull = forcedFull || remaining <= 0;
                const pct = Math.min(100, (inscribed / total) * 100);
                const barColor = isFull ? '#C62828' : pct > 70 ? '#E65100' : '#4CAF50';
                const countColor = isFull ? '#C62828' : pct > 70 ? '#E65100' : '#2E7D32';
                html += `<div class="places-group-card ${isFull ? 'full' : ''}" data-activity="${g.activity}" data-period="${period.value}" style="padding:20px 16px;">
                    <img src="${g.mascot}" alt="${g.name}" style="width:110px;height:110px;object-fit:contain;margin-bottom:10px;">
                    <div class="places-group-name" style="font-size:1.5rem;margin-bottom:4px;">${g.name}</div>
                    <div class="places-group-age" style="font-size:1.1rem;margin-bottom:6px;color:var(--gray-600);">${g.age}</div>
                    <div style="width:100%;margin:14px 0 8px;">
                        <div style="background:#eee;border-radius:8px;height:14px;overflow:hidden;position:relative;">
                            <div style="width:${pct}%;height:100%;background:${barColor};border-radius:8px;transition:width 0.5s;"></div>
                        </div>
                        <div style="display:flex;justify-content:space-between;margin-top:6px;">
                            <span style="font-size:0.95rem;font-weight:700;color:${countColor};">${isFull ? 'COMPLET' : remaining + ' places restantes'}</span>
                            <span style="font-size:0.85rem;color:#999;font-weight:600;">${inscribed}/${total}</span>
                        </div>
                    </div>
                    ${isFull ? '<span class="places-group-waitlist" onclick="showWaitlistForm()">📋 Liste d\'attente</span>' : '<span class="places-group-btn">Inscrire →</span>'}
                </div>`;
            });
            html += '</div></div>';
        });
        html += '</div>';
        stagesEl.innerHTML += html;
    });

    // --- NATATION ---
    natEl.innerHTML = '';

    const groupColors = {
        blanc: { bg: '#f5f5f5', border: '#ccc', bar: '#9e9e9e', label: 'Blanc', cap: 'assets/jumpy-swim-blanc.png' },
        jaune: { bg: '#FFF9C4', border: '#FBC02D', bar: '#F9A825', label: 'Jaune', cap: 'assets/jumpy-swim-jaune.png' },
        dore: { bg: '#FFF3E0', border: '#FF8F00', bar: '#FF6F00', label: 'Doré', cap: 'assets/jumpy-swim-dore.png' },
        rouge: { bg: '#FFEBEE', border: '#E53935', bar: '#C62828', label: 'Rouge', cap: 'assets/jumpy-swim-rouge.png' },
        vert: { bg: '#E8F5E9', border: '#43A047', bar: '#2E7D32', label: 'Vert', cap: 'assets/jumpy-swim-vert.png' },
        debutant: { bg: '#E3F2FD', border: '#1E88E5', bar: '#1565C0', label: 'Blanc', cap: 'assets/jumpy-propulsion-blanc.png' },
        moyen: { bg: '#FFF3E0', border: '#FB8C00', bar: '#E65100', label: 'Jaune', cap: 'assets/jumpy-propulsion-jaune.png' },
        fort: { bg: '#E8F5E9', border: '#43A047', bar: '#2E7D32', label: 'Vert', cap: 'assets/jumpy-propulsion-vert.png' }
    };

    const molSlots = [
        { label: '16h00 – 16h30', duration: '30 minutes' },
        { label: '16h30 – 17h00', duration: '30 minutes' },
        { label: '16h00 – 17h00', duration: '60 minutes' }
    ];
    const molDays = ['Lundi', 'Vendredi'];
    const molCfg = natationConfig.molenbeek;

    function buildGroupRow(g, activity, swimGroup) {
        const gc = groupColors[swimGroup] || groupColors.blanc;
        const info = getPlacesInfo(activity + '__' + swimGroup, 'saison-2026-2027');
        const remaining = info ? info.remaining : g.max;
        const total = info ? (info.totalMax || g.max * 2) : g.max * 2;
        const inscribed = info ? info.inscribed : 0;
        const isFull = info ? info.full : false;
        const pct = Math.min(100, (inscribed / total) * 100);
        const barColor = isFull ? '#C62828' : pct > 70 ? '#E65100' : gc.bar;
        const countText = isFull ? '<strong style="color:#C62828;">Complet</strong>' : `<strong style="color:${pct > 70 ? '#E65100' : '#2E7D32'};">${remaining} place${remaining > 1 ? 's' : ''} restante${remaining > 1 ? 's' : ''}</strong>`;
        const btnHtml = isFull
            ? `<button style="padding:8px 16px;border:2px solid #FF6B35;background:#fff;color:#FF6B35;border-radius:8px;font-weight:600;font-size:0.85rem;cursor:pointer;" onclick="showWaitlistForm()">Liste d'attente</button>`
            : `<button class="places-group-btn" data-activity="${activity}" data-swimgroup="${swimGroup}" style="border:none;cursor:pointer;">Choisir ce groupe</button>`;

        return `<div style="display:flex;align-items:center;gap:16px;padding:16px;border:1px solid #eee;border-radius:12px;margin-bottom:8px;flex-wrap:wrap;">
            ${gc.cap ? '<img src="'+gc.cap+'" alt="'+gc.label+'" style="width:55px;height:55px;object-fit:contain;flex-shrink:0;">' : '<div style="width:50px;height:50px;border-radius:50%;background:'+gc.bg+';border:3px solid '+gc.border+';display:flex;align-items:center;justify-content:center;font-weight:800;font-size:0.7rem;color:'+gc.bar+';flex-shrink:0;">'+gc.label.substring(0,2).toUpperCase()+'</div>'}
            <div style="min-width:100px;"><div style="font-weight:700;font-size:0.95rem;">${g.name}</div><div style="font-size:0.8rem;color:#999;">${g.desc}</div></div>
            <div style="flex:1;min-width:180px;">
                <div style="font-size:0.9rem;margin-bottom:4px;">${countText}</div>
                <div style="font-size:0.75rem;color:#999;margin-bottom:4px;">Capacité : ${total}</div>
                <div style="background:#eee;border-radius:4px;height:8px;overflow:hidden;"><div style="width:${pct}%;height:100%;background:${barColor};border-radius:4px;transition:width 0.5s;"></div></div>
            </div>
            <div style="flex-shrink:0;">${btnHtml}</div>
        </div>`;
    }

    // MOLENBEEK
    let molHtml = `<div class="places-period-card">
        <div class="places-period-header"><div><div class="places-period-title">🏊 Natation — Molenbeek</div><div class="places-period-dates">Saison 2026–2027 · Max 2 groupes par niveau</div></div></div>
        <div style="display:flex;gap:8px;margin-bottom:20px;flex-wrap:wrap;" id="natDayTabs">
            ${molDays.map((d, i) => `<button type="button" class="day-tab ${i === 0 ? 'active' : ''}" onclick="switchMolDay('${d}')">${d}</button>`).join('')}
        </div>`;

    molDays.forEach((day, di) => {
        molHtml += `<div class="nat-day-content" data-day="${day}" style="${di > 0 ? 'display:none;' : ''}">
            <h4 style="margin-bottom:12px;color:var(--gray-700);">Les cours du ${day.toLowerCase()}</h4>`;
        molSlots.forEach((slot, si) => {
            const slotId = `mol-${day}-${si}`;
            molHtml += `<div style="border:1px solid #eee;border-radius:12px;margin-bottom:12px;overflow:hidden;">
                <div style="display:flex;justify-content:space-between;align-items:center;padding:16px 20px;cursor:pointer;background:#fafafa;" onclick="document.getElementById('${slotId}').style.display=document.getElementById('${slotId}').style.display==='none'?'block':'none'">
                    <div><div style="font-size:1.1rem;font-weight:700;">${slot.label}</div><div style="font-size:0.85rem;color:#999;">${slot.duration} · 5 niveaux</div></div>
                    <span style="color:#1565C0;font-weight:600;font-size:0.9rem;">Voir les places par groupe +</span>
                </div>
                <div id="${slotId}" style="display:none;padding:12px 20px 16px;">`;
            molCfg.groups.forEach(g => {
                molHtml += buildGroupRow(g, 'natation-molenbeek', g.swimGroup);
            });
            molHtml += `</div></div>`;
        });
        molHtml += '</div>';
    });
    molHtml += '</div>';
    natEl.innerHTML += molHtml;

    // Day tab switching defined as global functions (inline onclick)

    // IXELLES — même style avec onglets jours + inscription par téléphone
    const ixCfg = natationConfig.ixelles;
    const ixDays = ['Vendredi', 'Samedi', 'Dimanche'];
    const ixSlots = {
        'Vendredi': [
            { label: '19h30 – 20h00', duration: '30 minutes · Enfants' },
            { label: '20h00 – 20h30', duration: '30 minutes · Enfants + Adultes' },
            { label: '19h30 – 20h30', duration: '60 minutes' }
        ],
        'Samedi': [
            { label: '13h30 – 14h00', duration: '30 minutes' },
            { label: '14h00 – 14h30', duration: '30 minutes' },
            { label: '14h30 – 15h00', duration: '30 minutes' },
            { label: '15h00 – 15h30', duration: '30 minutes' },
            { label: '15h30 – 16h00', duration: '30 minutes' },
            { label: '13h30 – 16h00', duration: '2h30 · Session complète' }
        ],
        'Dimanche': [
            { label: '10h00 – 10h30', duration: '30 minutes' },
            { label: '10h30 – 11h00', duration: '30 minutes' },
            { label: '11h00 – 11h30', duration: '30 minutes' },
            { label: '11h30 – 12h00', duration: '30 minutes' },
            { label: '10h00 – 12h00', duration: '2h · Session complète' }
        ]
    };

    function buildIxGroupRow(g) {
        const gc = groupColors[g.swimGroup] || groupColors.debutant;
        return `<div style="display:flex;align-items:center;gap:16px;padding:16px;border:1px solid #eee;border-radius:12px;margin-bottom:8px;flex-wrap:wrap;">
            ${gc.cap ? '<img src="'+gc.cap+'" alt="'+gc.label+'" style="width:55px;height:55px;object-fit:contain;flex-shrink:0;">' : '<div style="width:50px;height:50px;border-radius:50%;background:'+gc.bg+';border:3px solid '+gc.border+';display:flex;align-items:center;justify-content:center;font-weight:800;font-size:0.7rem;color:'+gc.bar+';flex-shrink:0;">'+gc.label.substring(0,2).toUpperCase()+'</div>'}
            <div style="min-width:100px;"><div style="font-weight:700;">${g.name}</div><div style="font-size:0.8rem;color:#999;">${g.desc}</div></div>
            <div style="flex:1;min-width:140px;">
                <div style="font-size:0.9rem;"><strong style="color:#2E7D32;">${g.max} places</strong></div>
                <div style="font-size:0.75rem;color:#999;">Capacité : ${g.max}</div>
                <div style="background:#eee;border-radius:4px;height:8px;margin-top:4px;overflow:hidden;"><div style="width:0%;height:100%;background:${gc.bar};border-radius:4px;"></div></div>
            </div>
            <button onclick="window.open('https://wa.me/32490214450?text=Bonjour ! Je souhaite inscrire mon enfant en natation à Ixelles, niveau ${g.name}.','_blank')" style="padding:8px 16px;background:#25D366;color:#fff;border:none;border-radius:8px;font-weight:600;font-size:0.85rem;cursor:pointer;">📞 Contacter</button>
        </div>`;
    }

    let ixHtml = `<div class="places-period-card" style="margin-top:24px;">
        <div class="places-period-header"><div><div class="places-period-title">🏊 Natation — Ixelles</div><div class="places-period-dates">Saison 2026–2027 · Inscription par téléphone</div></div><span style="background:#E3F2FD;color:#1565C0;padding:4px 12px;border-radius:20px;font-size:0.85rem;font-weight:600;">📞 Par téléphone</span></div>
        <div style="display:flex;gap:8px;margin-bottom:20px;flex-wrap:wrap;" id="ixDayTabs">
            ${ixDays.map((d, i) => `<button type="button" class="day-tab ${i === 0 ? 'active' : ''}" onclick="switchIxDay('${d}')">${d}</button>`).join('')}
        </div>`;

    ixDays.forEach((day, di) => {
        ixHtml += `<div class="ix-day-content" data-ixday="${day}" style="${di > 0 ? 'display:none;' : ''}">
            <h4 style="margin-bottom:12px;color:var(--gray-700);">Les cours du ${day.toLowerCase()}</h4>`;
        ixSlots[day].forEach((slot, si) => {
            const slotId = `ix-${day}-${si}`;
            ixHtml += `<div style="border:1px solid #eee;border-radius:12px;margin-bottom:12px;overflow:hidden;">
                <div style="display:flex;justify-content:space-between;align-items:center;padding:16px 20px;cursor:pointer;background:#fafafa;" onclick="document.getElementById('${slotId}').style.display=document.getElementById('${slotId}').style.display==='none'?'block':'none'">
                    <div><div style="font-size:1.1rem;font-weight:700;">${slot.label}</div><div style="font-size:0.85rem;color:#999;">${slot.duration} · 3 niveaux</div></div>
                    <span style="color:#1565C0;font-weight:600;font-size:0.9rem;">Voir les places par groupe +</span>
                </div>
                <div id="${slotId}" style="display:none;padding:12px 20px 16px;">`;
            ixCfg.groups.forEach(g => {
                ixHtml += buildIxGroupRow(g);
            });
            ixHtml += `</div></div>`;
        });
        ixHtml += '</div>';
    });
    ixHtml += '</div>';
    natEl.innerHTML += ixHtml;

    // Ixelles day tab switching defined as global function (inline onclick)

    // Click handlers — stages cards + natation buttons
    function handlePlacesClick(activity, period, swimgroup) {
        if (!activity) return;
        const formSection = document.getElementById('inscription');
        if (formSection) formSection.scrollIntoView({ behavior: 'smooth' });
        setTimeout(() => {
            const actSel = document.getElementById('activity');
            if (actSel) {
                // Enable option if disabled
                const opt = actSel.querySelector(`option[value="${activity}"]`);
                if (opt) opt.disabled = false;
                actSel.value = activity;
                actSel.dispatchEvent(new Event('change'));
            }
            setTimeout(() => {
                if (period) {
                    const perSel = document.getElementById('period');
                    if (perSel) {
                        const pOpt = perSel.querySelector(`option[value="${period}"]`);
                        if (pOpt) pOpt.disabled = false;
                        perSel.value = period;
                        perSel.dispatchEvent(new Event('change'));
                    }
                }
                if (swimgroup) {
                    setTimeout(() => {
                        const sg = document.getElementById('swimGroup');
                        if (sg) { sg.value = swimgroup; sg.dispatchEvent(new Event('change')); }
                    }, 300);
                }
            }, 300);
        }, 600);
    }

    // Stage cards
    document.querySelectorAll('.places-group-card:not(.full)').forEach(card => {
        card.addEventListener('click', () => {
            handlePlacesClick(card.dataset.activity, card.dataset.period, card.dataset.swimgroup);
        });
    });

    // Natation "Choisir ce groupe" buttons
    document.querySelectorAll('.places-group-btn[data-activity]').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            handlePlacesClick(btn.dataset.activity, null, btn.dataset.swimgroup);
        });
    });

    // Filter tabs
    document.querySelectorAll('.places-filter').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.places-filter').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            const f = btn.dataset.filter;
            document.getElementById('placesStages').style.display = f === 'stages' ? '' : 'none';
            document.getElementById('placesNatation').style.display = f === 'natation' ? '' : 'none';
        });
    });
}

function getPlacesInfo(activity, period) {
    if (!placesData || !placesData.places) return null;
    const actData = placesData.places[activity];
    if (!actData) return null;
    return actData[period] || null;
}

function updatePlacesDisplay() {
    const badge = document.getElementById('placesBadge');
    if (!badge) return;
    const actSel = document.getElementById('activity');
    const perSel = document.getElementById('period');
    if (!actSel || !perSel || !actSel.value || !perSel.value) {
        badge.style.display = 'none';
        return;
    }
    const info = getPlacesInfo(actSel.value, perSel.value);
    if (!info) {
        badge.style.display = 'none';
        return;
    }
    badge.style.display = 'block';
    if (info.remaining <= 0) {
        badge.innerHTML = '<span style="color:#F44336;font-weight:700;">⛔ COMPLET</span> — <a href="#" id="joinWaitlistLink" style="color:#FF6B35;font-weight:600;">Rejoindre la liste d\'attente</a>';
        const link = document.getElementById('joinWaitlistLink');
        if (link) link.addEventListener('click', (e) => { e.preventDefault(); showWaitlistForm(); });
        const submitBtn = document.querySelector('#inscriptionForm button[type=\"submit\"]');
        if (submitBtn) submitBtn.disabled = true;
    } else {
        const color = info.remaining <= 3 ? '#F44336' : info.remaining <= 5 ? '#FF9800' : '#4CAF50';
        badge.innerHTML = '<span style="color:' + color + ';font-weight:700;">' + info.remaining + ' place' + (info.remaining > 1 ? 's' : '') + ' restante' + (info.remaining > 1 ? 's' : '') + '</span> <span style="color:#999;font-size:0.85rem;">/ ' + info.total + '</span>';
        if (info.group > 1) badge.innerHTML += ' <span style="background:#FF6B35;color:#fff;padding:2px 8px;border-radius:12px;font-size:0.75rem;margin-left:6px;">Groupe ' + info.group + '</span>';
        const submitBtn = document.querySelector('#inscriptionForm button[type=\"submit\"]');
        if (submitBtn) submitBtn.disabled = false;
    }
}

function showWaitlistForm() {
    const modal = document.createElement('div');
    modal.id = 'waitlistModal';
    modal.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;z-index:9999;';
    const actSel = document.getElementById('activity');
    const perSel = document.getElementById('period');
    modal.innerHTML = `
        <div style="background:#fff;border-radius:16px;padding:32px;max-width:450px;width:90%;max-height:90vh;overflow-y:auto;">
            <h3 style="margin-top:0;color:#FF6B35;">📋 Liste d'attente</h3>
            <p style="color:#666;font-size:0.9rem;">Ce groupe est complet. Laissez vos coordonnées et nous vous contacterons dès qu'une place se libère.</p>
            <form id="waitlistFormModal">
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;">
                    <div><label style="font-size:0.85rem;font-weight:600;">Prénom enfant</label><input type="text" id="wlChildName" required style="width:100%;padding:10px;border:1px solid #ddd;border-radius:8px;"></div>
                    <div><label style="font-size:0.85rem;font-weight:600;">Nom enfant</label><input type="text" id="wlChildLastName" required style="width:100%;padding:10px;border:1px solid #ddd;border-radius:8px;"></div>
                </div>
                <div style="margin-top:12px;"><label style="font-size:0.85rem;font-weight:600;">Âge</label><input type="number" id="wlChildAge" min="3" max="14" style="width:100%;padding:10px;border:1px solid #ddd;border-radius:8px;"></div>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px;">
                    <div><label style="font-size:0.85rem;font-weight:600;">Prénom parent</label><input type="text" id="wlParentName" style="width:100%;padding:10px;border:1px solid #ddd;border-radius:8px;"></div>
                    <div><label style="font-size:0.85rem;font-weight:600;">Nom parent</label><input type="text" id="wlParentLastName" style="width:100%;padding:10px;border:1px solid #ddd;border-radius:8px;"></div>
                </div>
                <div style="margin-top:12px;"><label style="font-size:0.85rem;font-weight:600;">Email *</label><input type="email" id="wlEmail" required style="width:100%;padding:10px;border:1px solid #ddd;border-radius:8px;"></div>
                <div style="margin-top:12px;"><label style="font-size:0.85rem;font-weight:600;">Téléphone</label><input type="tel" id="wlPhone" style="width:100%;padding:10px;border:1px solid #ddd;border-radius:8px;"></div>
                <div style="display:flex;gap:12px;margin-top:20px;">
                    <button type="submit" style="flex:1;padding:12px;background:#FF6B35;color:#fff;border:none;border-radius:8px;font-weight:700;cursor:pointer;">S'inscrire à la liste</button>
                    <button type="button" onclick="document.getElementById('waitlistModal').remove()" style="padding:12px 20px;background:#eee;border:none;border-radius:8px;cursor:pointer;">Annuler</button>
                </div>
                <p id="wlResult" style="text-align:center;margin-top:12px;font-size:0.85rem;"></p>
            </form>
        </div>
    `;
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => { if (e.target === modal) modal.remove(); });
    document.getElementById('waitlistFormModal').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = e.target.querySelector('button[type="submit"]');
        btn.disabled = true;
        btn.textContent = 'Envoi...';
        const resultEl = document.getElementById('wlResult');
        try {
            const r = await fetch('/api/waitlist', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    childName: document.getElementById('wlChildName').value,
                    childLastName: document.getElementById('wlChildLastName').value,
                    childAge: document.getElementById('wlChildAge').value,
                    parentName: document.getElementById('wlParentName').value,
                    parentLastName: document.getElementById('wlParentLastName').value,
                    parentEmail: document.getElementById('wlEmail').value,
                    parentPhone: document.getElementById('wlPhone').value,
                    activity: actSel.value,
                    period: perSel.value
                })
            });
            const data = await r.json();
            if (data.success) {
                resultEl.style.color = '#4CAF50';
                resultEl.textContent = '✅ Inscription confirmée ! Vous recevrez un email.';
                setTimeout(() => modal.remove(), 3000);
            } else {
                resultEl.style.color = '#F44336';
                resultEl.textContent = 'Erreur : ' + (data.error || 'Réessayez.');
                btn.disabled = false;
                btn.textContent = "S'inscrire à la liste";
            }
        } catch (err) {
            resultEl.style.color = '#F44336';
            resultEl.textContent = 'Erreur de connexion.';
            btn.disabled = false;
            btn.textContent = "S'inscrire à la liste";
        }
    });
}

function assignGroup(activity, age) {
    if (activity.startsWith('natation')) {
        const ageNum = parseInt(age);
        if (ageNum <= 5) return 'Natation - Debutants';
        if (ageNum <= 8) return 'Natation - Moyens';
        return 'Natation - Confirmes';
    }
    if (activity.includes('-start-')) return 'Stage - Jumpy Start (3-4 ans)';
    if (activity.includes('-boost-')) return 'Stage - Jumpy Boost (5-6 ans)';
    if (activity.includes('-go-')) return 'Stage - Jumpy Go (7-12 ans)';
    return 'Non assigne';
}

function getPrice(activity, period) {
    const basePrices = {
        'natation-ixelles': 250,
        'natation-molenbeek': 210,
        'natation-molenbeek-2x': 300,
        'stage-start-molenbeek': 70,
        'stage-boost-molenbeek': 80,
        'stage-go-molenbeek': 90,
        'stage-start-uccle': 90,
        'stage-boost-uccle': 100,
        'stage-go-uccle': 110,
    };
    if (!activity || !period) return 0;
    // Prix spéciaux : Uccle, Noël semaine 2 uniquement
    const specialPrices = {
        'noel-s2': { 'stage-start-uccle': 70, 'stage-boost-uccle': 80 },
    };
    if (specialPrices[period] && specialPrices[period][activity]) {
        return specialPrices[period][activity];
    }
    const base = basePrices[activity] || 0;
    return period.endsWith('-2sem') ? base * 2 : base;
}

// --- DYNAMIC PERIOD SELECT ---
const _actSelect = document.getElementById('activity');
const _perSelect = document.getElementById('period');
if (_actSelect && _perSelect) {
    _actSelect.addEventListener('change', function() {
        const val = this.value;
        const isNatation = val.startsWith('natation');
        _perSelect.innerHTML = '';

        // Groupe natation
        const groupSection = document.getElementById('groupSection');
        const swimGroup = document.getElementById('swimGroup');
        if (groupSection && swimGroup) {
            swimGroup.innerHTML = '';
            if (val === 'natation-molenbeek') {
                groupSection.style.display = 'block';
                const groups = [
                    { value: '', text: 'Choisir un groupe', disabled: true, selected: true },
                    { value: 'blanc', text: 'Groupe Blanc — Découverte du milieu aquatique, immersion, flottaison' },
                    { value: 'dore', text: 'Groupe Doré — Transition vers la grande profondeur, consolidation des acquis' },
                    { value: 'jaune', text: 'Groupe Jaune — Autonomie en petite profondeur, préparation grande profondeur' },
                    { value: 'rouge', text: 'Groupe Rouge — Techniques de nage en grande profondeur (crawl, dos, brasse)' },
                    { value: 'vert', text: 'Groupe Vert — Maîtrise en grande profondeur, perfectionnement, initiation papillon' }
                ];
                groups.forEach(g => {
                    const opt = document.createElement('option');
                    opt.value = g.value;
                    opt.textContent = g.text;
                    if (g.disabled) opt.disabled = true;
                    if (g.selected) opt.selected = true;
                    swimGroup.appendChild(opt);
                });
            } else if (val === 'natation-molenbeek-2x') {
                groupSection.style.display = 'block';
                const groups = [
                    { value: '', text: 'Choisir un groupe', disabled: true, selected: true },
                    { value: 'blanc', text: 'Groupe Blanc — Découverte du milieu aquatique, immersion, flottaison' },
                    { value: 'dore', text: 'Groupe Doré — Transition vers la grande profondeur, consolidation des acquis' },
                    { value: 'jaune', text: 'Groupe Jaune — Autonomie en petite profondeur, préparation grande profondeur' },
                    { value: 'rouge', text: 'Groupe Rouge — Techniques de nage en grande profondeur (crawl, dos, brasse)' },
                    { value: 'vert', text: 'Groupe Vert — Maîtrise en grande profondeur, perfectionnement, initiation papillon' }
                ];
                groups.forEach(g => {
                    const opt = document.createElement('option');
                    opt.value = g.value;
                    opt.textContent = g.text;
                    if (g.disabled) opt.disabled = true;
                    if (g.selected) opt.selected = true;
                    swimGroup.appendChild(opt);
                });
            } else if (val === 'natation-ixelles') {
                groupSection.style.display = 'block';
                const groups = [
                    { value: '', text: 'Choisir un niveau', disabled: true, selected: true },
                    { value: 'debutant', text: 'Débutant — Premier contact avec l\'eau, familiarisation, jeux aquatiques' },
                    { value: 'moyen', text: 'Moyen — Apprentissage des nages, autonomie dans l\'eau' },
                    { value: 'fort', text: 'Grand — Perfectionnement des techniques, endurance, plongeons' }
                ];
                groups.forEach(g => {
                    const opt = document.createElement('option');
                    opt.value = g.value;
                    opt.textContent = g.text;
                    if (g.disabled) opt.disabled = true;
                    if (g.selected) opt.selected = true;
                    swimGroup.appendChild(opt);
                });
            } else {
                groupSection.style.display = 'none';
            }
        }

        // Créneaux horaires
        const slotSection = document.getElementById('slotSection');
        const timeSlot = document.getElementById('timeSlot');
        if (slotSection && timeSlot) {
            timeSlot.innerHTML = '';
            if (val === 'natation-ixelles') {
                slotSection.style.display = 'block';
                const defOpt = document.createElement('option');
                defOpt.value = '';
                defOpt.textContent = 'Choisir un créneau';
                defOpt.disabled = true;
                defOpt.selected = true;
                timeSlot.appendChild(defOpt);

                const slots = {
                    'Vendredi': ['19h30 - 20h00', '20h00 - 20h30'],
                    'Samedi': ['13h30 - 14h00', '14h00 - 14h30', '14h30 - 15h00', '15h00 - 15h30', '15h30 - 16h00'],
                    'Dimanche': ['10h00 - 10h30', '10h30 - 11h00', '11h00 - 11h30', '11h30 - 12h00']
                };
                for (const [jour, creneaux] of Object.entries(slots)) {
                    const og = document.createElement('optgroup');
                    og.label = jour;
                    creneaux.forEach(c => {
                        const opt = document.createElement('option');
                        opt.value = jour.toLowerCase() + '-' + c.replace(/\s/g, '');
                        opt.textContent = c;
                        og.appendChild(opt);
                    });
                    timeSlot.appendChild(og);
                }
            } else if (val === 'natation-molenbeek' || val === 'natation-molenbeek-2x') {
                slotSection.style.display = 'block';
                const defOpt = document.createElement('option');
                defOpt.value = '';
                defOpt.textContent = 'Choisir un créneau';
                defOpt.disabled = true;
                defOpt.selected = true;
                timeSlot.appendChild(defOpt);

                if (val === 'natation-molenbeek') {
                    // 1x/semaine : 1 demi-heure au choix
                    const og1 = document.createElement('optgroup');
                    og1.label = 'Lundi (1 séance de 30 min)';
                    const optL1 = document.createElement('option');
                    optL1.value = 'lundi-16h00-16h30';
                    optL1.textContent = 'Lundi 16h00 - 16h30';
                    og1.appendChild(optL1);
                    const optL2 = document.createElement('option');
                    optL2.value = 'lundi-16h30-17h00';
                    optL2.textContent = 'Lundi 16h30 - 17h00';
                    og1.appendChild(optL2);
                    timeSlot.appendChild(og1);

                    const og2 = document.createElement('optgroup');
                    og2.label = 'Vendredi (1 séance de 30 min)';
                    const optV1 = document.createElement('option');
                    optV1.value = 'vendredi-16h00-16h30';
                    optV1.textContent = 'Vendredi 16h00 - 16h30';
                    og2.appendChild(optV1);
                    const optV2 = document.createElement('option');
                    optV2.value = 'vendredi-16h30-17h00';
                    optV2.textContent = 'Vendredi 16h30 - 17h00';
                    og2.appendChild(optV2);
                    timeSlot.appendChild(og2);
                } else {
                    // 2x/semaine : 1h le même jour OU 30min lundi + 30min vendredi
                    const og1 = document.createElement('optgroup');
                    og1.label = '1h le même jour';
                    const opt1 = document.createElement('option');
                    opt1.value = 'lundi-16h00-17h00';
                    opt1.textContent = 'Lundi 16h00 - 17h00 (1h)';
                    og1.appendChild(opt1);
                    const opt2 = document.createElement('option');
                    opt2.value = 'vendredi-16h00-17h00';
                    opt2.textContent = 'Vendredi 16h00 - 17h00 (1h)';
                    og1.appendChild(opt2);
                    timeSlot.appendChild(og1);

                    const og2 = document.createElement('optgroup');
                    og2.label = '30 min Lundi + 30 min Vendredi';
                    const opt3 = document.createElement('option');
                    opt3.value = 'lundi-16h00+vendredi-16h00';
                    opt3.textContent = 'Lun 16h00-16h30 + Ven 16h00-16h30';
                    og2.appendChild(opt3);
                    const opt4 = document.createElement('option');
                    opt4.value = 'lundi-16h00+vendredi-16h30';
                    opt4.textContent = 'Lun 16h00-16h30 + Ven 16h30-17h00';
                    og2.appendChild(opt4);
                    const opt5 = document.createElement('option');
                    opt5.value = 'lundi-16h30+vendredi-16h00';
                    opt5.textContent = 'Lun 16h30-17h00 + Ven 16h00-16h30';
                    og2.appendChild(opt5);
                    const opt6 = document.createElement('option');
                    opt6.value = 'lundi-16h30+vendredi-16h30';
                    opt6.textContent = 'Lun 16h30-17h00 + Ven 16h30-17h00';
                    og2.appendChild(opt6);
                    timeSlot.appendChild(og2);
                }
            } else {
                slotSection.style.display = 'none';
            }
        }
        if (isNatation) {
            const saisons = [
                { value: 'saison-2026-2027', text: 'Année 2026-2027 (sept. 2026 — juin 2027)', selected: true },
                { value: 'saison-2025-2026', text: 'Année 2025-2026 (sept. 2025 — juin 2026)' }
            ];
            saisons.forEach(s => {
                const opt = document.createElement('option');
                opt.value = s.value;
                opt.textContent = s.text;
                if (s.selected) opt.selected = true;
                _perSelect.appendChild(opt);
            });
        } else {
            const defOpt = document.createElement('option');
            defOpt.value = '';
            defOpt.textContent = 'Choisir une période';
            defOpt.disabled = true;
            defOpt.selected = true;
            _perSelect.appendChild(defOpt);

            const periods = [
                { value: 'noel-s1', text: 'Noël — Semaine 1 (COMPLET)', disabled: true },
                { value: 'noel-s2', text: 'Noël — Semaine 2' }
            ];
            periods.forEach(p => {
                const opt = document.createElement('option');
                opt.value = p.value;
                opt.textContent = p.text;
                if (p.disabled) opt.disabled = true;
                _perSelect.appendChild(opt);
            });
        }
        updatePlacesDisplay();
    });
    _perSelect.addEventListener('change', updatePlacesDisplay);
}

// --- NAVBAR ---
const navbar = document.getElementById('navbar');
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');
const allNavLinks = document.querySelectorAll('.nav-link');

window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 50);
    // Floating CTA
    const floatingCta = document.getElementById('floatingCta');
    if (floatingCta) {
        floatingCta.classList.toggle('visible', window.scrollY > 600);
    }
});

navToggle.addEventListener('click', () => {
    navToggle.classList.toggle('active');
    navLinks.classList.toggle('active');
});

allNavLinks.forEach(link => {
    link.addEventListener('click', () => {
        navToggle.classList.remove('active');
        navLinks.classList.remove('active');
    });
});

// Active nav link on scroll
const sections = document.querySelectorAll('section[id]');
window.addEventListener('scroll', () => {
    let current = '';
    sections.forEach(section => {
        const sectionTop = section.offsetTop - 100;
        if (window.scrollY >= sectionTop) {
            current = section.getAttribute('id');
        }
    });
    allNavLinks.forEach(link => {
        link.classList.remove('active');
        if (link.getAttribute('href') === '#' + current) {
            link.classList.add('active');
        }
    });
});

// --- COUNTER ANIMATION ---
function animateCounters() {
    document.querySelectorAll('.stat-number[data-count]').forEach(counter => {
        const target = parseInt(counter.dataset.count);
        if (parseInt(counter.textContent) === target) return;
        const duration = 2000;
        const start = performance.now();
        function tick(now) {
            const progress = Math.min((now - start) / duration, 1);
            counter.textContent = Math.floor(progress * target);
            if (progress < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
    });
}

// --- REVEAL ON SCROLL ---
const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            if (entry.target.querySelector('.stat-number')) {
                animateCounters();
            }
        }
    });
}, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

document.querySelectorAll('.activity-card, .level-card, .testimonial-card, .value-item, .period-card, .contact-card, .about-number, .location-card').forEach(el => {
    el.classList.add('reveal');
    revealObserver.observe(el);
});

// Observe hero stats
const heroStats = document.querySelector('.hero-stats');
if (heroStats) revealObserver.observe(heroStats);

// Start counters on load and after short delay
setTimeout(animateCounters, 300);
setTimeout(animateCounters, 1000);
window.addEventListener('load', animateCounters);

// --- INSCRIPTION FORM ---
const inscriptionForm = document.getElementById('inscriptionForm');
const activitySelect = document.getElementById('activity');
const periodSelect = document.getElementById('period');

// Dynamic price display
function updatePaymentSection() {
    const activity = activitySelect?.value;
    const period = periodSelect?.value;
    let paymentSection = document.getElementById('paymentSection');

    if (!activity || !period) {
        if (paymentSection) paymentSection.classList.remove('active');
        return;
    }

    const price = getPrice(activity, period);
    if (price <= 0) {
        if (paymentSection) paymentSection.classList.remove('active');
        return;
    }

    if (paymentSection) paymentSection.remove();
    {
        // Create payment section dynamically
        paymentSection = document.createElement('div');
        paymentSection.id = 'paymentSection';
        paymentSection.className = 'payment-section';
        const restant = price - 30;
        paymentSection.innerHTML = `
            <h4>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>
                Acompte à payer maintenant
            </h4>
            <div class="price-display"><span id="priceAmount">30€</span></div>
            <div class="payment-details-box" style="display:block;">
                <p style="font-size:0.9rem;">Le restant de <strong>${restant}€</strong> sera à payer ultérieurement. Les modalités vous seront communiquées par email après validation de votre inscription.</p>
            </div>
        `;
        // Insert before the submit button
        const submitBtn = inscriptionForm.querySelector('button[type="submit"]');
        inscriptionForm.insertBefore(paymentSection, submitBtn);
    }

    paymentSection.classList.add('active');
}

if (activitySelect) activitySelect.addEventListener('change', updatePaymentSection);
if (periodSelect) periodSelect.addEventListener('change', updatePaymentSection);


if (inscriptionForm) {
    inscriptionForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const submitBtn = inscriptionForm.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<span class="btn-spinner"></span> Envoi en cours...';

        const formData = new FormData(inscriptionForm);
        const data = Object.fromEntries(formData);

        data.paymentMethod = 'acompte-30';
        data.price = getPrice(data.activity, data.period);

        // Save to Supabase
        const saved = await saveInscription(data);
        console.log('Inscription saved:', saved);

        // Redirect to Mollie for 30€ deposit (email sent after payment via webhook)
        try {
            const payRes = await fetch('/api/create-payment', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    amount: 30,
                    description: `Acompte Jump Stage - ${data.childName} ${data.childLastName || ''} - ${data.activity}`,
                    inscriptionId: saved.id
                })
            });
            const payData = await payRes.json();
            if (payData.checkoutUrl) {
                window.location.href = payData.checkoutUrl;
                return;
            }
        } catch (err) {
            console.error('Payment error:', err);
        }

        // If virement or sur place, show success
        document.getElementById('successModal').classList.add('active');
        inscriptionForm.reset();
        const paymentSection = document.getElementById('paymentSection');
        if (paymentSection) paymentSection.classList.remove('active');
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg> Envoyer l\'inscription';
    });
}

// --- CONTACT FORM ---
const contactForm = document.getElementById('contactForm');
if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
        e.preventDefault();
        document.getElementById('successModal').classList.add('active');
        contactForm.reset();
    });
}

// --- MODAL ---
window.closeModal = function() {
    document.getElementById('successModal').classList.remove('active');
};

document.getElementById('successModal').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal();
});

// --- MUTUELLE FORM ---
const mutSelEl = document.getElementById('mutuelleSelect');
if (mutSelEl) {
    mutSelEl.addEventListener('change', () => {
        const endGroup = document.getElementById('mutEndDateGroup');
        if (endGroup) endGroup.style.display = (mutSelEl.value === 'solidaris' || mutSelEl.value === 'mc') ? '' : 'none';
    });
}
const mutForm = document.getElementById('mutuelleForm');
if (mutForm) {
    mutForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const resultEl = document.getElementById('mutResult');
        const btn = mutForm.querySelector('button[type="submit"]');
        btn.disabled = true;
        btn.textContent = 'Envoi en cours...';
        resultEl.textContent = '';
        try {
            const res = await fetch('/api/mutuelle-form', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    mutuelle: document.getElementById('mutuelleSelect').value,
                    childName: (document.getElementById('mutChildLastName').value + ' ' + document.getElementById('mutChildName').value).trim(),
                    parentEmail: document.getElementById('mutEmail').value,
                    activity: document.getElementById('mutActivity').value,
                    amount: document.getElementById('mutAmount').value,
                    startDate: document.getElementById('mutStartDate').value,
                    endDate: document.getElementById('mutEndDate') ? document.getElementById('mutEndDate').value : ''
                })
            });
            const data = await res.json();
            if (data.success) {
                resultEl.style.color = '#4CAF50';
                resultEl.textContent = 'Formulaire envoyé par email ! Vérifiez votre boîte de réception.';
                mutForm.reset();
            } else {
                resultEl.style.color = '#F44336';
                resultEl.textContent = 'Erreur : ' + (data.error || 'Réessayez.');
            }
        } catch (err) {
            resultEl.style.color = '#F44336';
            resultEl.textContent = 'Erreur de connexion.';
        }
        btn.disabled = false;
        btn.textContent = 'Recevoir le formulaire pré-rempli';
    });
}

// --- DOCUMENT REQUEST ---
const docTypeSelect = document.getElementById('docType');
if (docTypeSelect) {
    docTypeSelect.addEventListener('change', function() {
        const fiscalFields = document.getElementById('fiscalFields');
        if (fiscalFields) fiscalFields.style.display = this.value === 'fiscale' ? 'block' : 'none';
    });
}
const docAmountInput = document.getElementById('docAmount');
const docNbDaysInput = document.getElementById('docNbDays');
if (docAmountInput && docNbDaysInput) {
    function calcDayRate() {
        const total = parseFloat(docAmountInput.value) || 0;
        const days = parseInt(docNbDaysInput.value) || 0;
        const rateEl = document.getElementById('docDayRate');
        if (rateEl) rateEl.value = days > 0 ? (total / days).toFixed(2) + '€/jour' : '';
    }
    docAmountInput.addEventListener('input', calcDayRate);
    docNbDaysInput.addEventListener('input', calcDayRate);
}
const docForm = document.getElementById('docRequestForm');
if (docForm) {
    docForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const resultEl = document.getElementById('docResult');
        const btn = docForm.querySelector('button[type="submit"]');
        btn.disabled = true;
        btn.textContent = 'Envoi en cours...';
        resultEl.textContent = '';

        try {
            const res = await fetch('/api/request-document', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'request',
                    docType: document.getElementById('docType').value,
                    childName: document.getElementById('docChildName').value,
                    childLastName: document.getElementById('docChildLastName').value,
                    parentName: document.getElementById('docParentName').value,
                    parentEmail: document.getElementById('docEmail').value,
                    activity: document.getElementById('docActivity').value,
                    amount: document.getElementById('docAmount').value,
                    dateStart: document.getElementById('docDateStart')?.value || '',
                    dateEnd: document.getElementById('docDateEnd')?.value || '',
                    nbDays: document.getElementById('docNbDays')?.value || '',
                    dayRate: document.getElementById('docDayRate')?.value || ''
                })
            });
            const data = await res.json();
            if (data.success) {
                resultEl.style.color = '#4CAF50';
                resultEl.textContent = 'Demande envoyée ! Vous recevrez le document par email après validation.';
                docForm.reset();
            } else {
                resultEl.style.color = '#F44336';
                resultEl.textContent = 'Erreur : ' + (data.error || 'Réessayez.');
            }
        } catch (err) {
            resultEl.style.color = '#F44336';
            resultEl.textContent = 'Erreur de connexion.';
        }
        btn.disabled = false;
        btn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg> Demander le document';
    });
}

// --- ADMIN PANEL ---
function createAdminPanel() {
    const trigger = document.createElement('button');
    trigger.className = 'admin-trigger';
    trigger.title = 'Base de donnees';
    trigger.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>';
    trigger.onclick = toggleAdmin;
    document.body.appendChild(trigger);

    const overlay = document.createElement('div');
    overlay.className = 'admin-overlay';
    overlay.id = 'adminOverlay';
    overlay.onclick = toggleAdmin;
    document.body.appendChild(overlay);

    const panel = document.createElement('div');
    panel.className = 'admin-panel admin-panel-v2';
    panel.id = 'adminPanel';
    panel.innerHTML = `
        <div class="admin-header">
            <h3>Jump Stage — Inscriptions</h3>
            <button class="admin-close" onclick="toggleAdmin()">&times;</button>
        </div>
        <div class="admin-content">
            <div class="admin-stats" id="adminStats"></div>
            <div class="admin-tabs">
                <button class="admin-tab active" onclick="switchAdminTab('natation-ixelles', this)">🏊 Natation Ixelles</button>
                <button class="admin-tab" onclick="switchAdminTab('natation-molenbeek', this)">🏊 Natation Molenbeek</button>
                <button class="admin-tab" onclick="switchAdminTab('stage-molenbeek', this)">🎯 Stages Molenbeek</button>
                <button class="admin-tab" onclick="switchAdminTab('stage-uccle', this)">🎯 Stages Uccle</button>
                <button class="admin-tab" onclick="switchAdminTab('all', this)">📋 Tout</button>
            </div>
            <div class="admin-search-row">
                <input type="text" id="adminSearch" class="admin-search" placeholder="Rechercher par nom enfant ou parent..." oninput="updateAdminPanel()">
                <button class="btn btn-primary" onclick="exportCSV()" style="white-space:nowrap;">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                    Exporter CSV
                </button>
            </div>
            <div id="adminTableWrapper"></div>
        </div>
    `;
    document.body.appendChild(panel);

    updateAdminPanel();
}

function activityLabel(act) {
    const map = {
        'natation-ixelles': 'Natation Ixelles',
        'natation-molenbeek': 'Natation Molenbeek',
        'stage-start-molenbeek': 'Stage Start Molenbeek',
        'stage-boost-molenbeek': 'Stage Boost Molenbeek',
        'stage-go-molenbeek': 'Stage Go Molenbeek',
        'stage-start-uccle': 'Stage Start Uccle',
        'stage-boost-uccle': 'Stage Boost Uccle',
        'stage-go-uccle': 'Stage Go Uccle'
    };
    return map[act] || act;
}

function periodLabel(p) {
    const map = {
        'saison-2026-2027': 'Année 2026-2027',
        'saison-2025-2026': 'Année 2025-2026',
        'carnaval': 'Carnaval',
        'paques': 'Pâques',
        'ete': 'Été',
        'toussaint': 'Toussaint'
    };
    return map[p] || p;
}

let adminUnlocked = false;

window.toggleAdmin = function() {
    const panel = document.getElementById('adminPanel');
    const overlay = document.getElementById('adminOverlay');

    if (!adminUnlocked && !panel.classList.contains('open')) {
        const pwd = prompt('Mot de passe administrateur :');
        if (pwd !== 'Yousouf1080') {
            alert('Mot de passe incorrect.');
            return;
        }
        adminUnlocked = true;
    }

    panel.classList.toggle('open');
    overlay.classList.toggle('active');
    if (panel.classList.contains('open')) {
        updateAdminPanel();
    }
};

let currentFilter = 'natation-ixelles';

window.switchAdminTab = function(tab, btn) {
    currentFilter = tab;
    document.querySelectorAll('.admin-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    updateAdminPanel();
};

async function updateAdminPanel() {
    const inscriptions = await getInscriptions();
    const statsEl = document.getElementById('adminStats');
    const tableWrapper = document.getElementById('adminTableWrapper');
    if (!statsEl || !tableWrapper) return;

    // Stats globales en haut
    const paidAll = inscriptions.filter(i => i.payment_status === 'paid').length;
    const pendingAll = inscriptions.filter(i => i.payment_status !== 'paid').length;
    const revenueAll = inscriptions.filter(i => i.payment_status === 'paid').reduce((sum, i) => sum + (i.price || 0), 0);

    statsEl.innerHTML = `
        <div class="admin-stat"><span class="num" style="color:#4CAF50">${paidAll}</span><span class="label">Inscrits (pay\u00E9s)</span></div>
        <div class="admin-stat"><span class="num" style="color:#FF9800">${pendingAll}</span><span class="label">En attente paiement</span></div>
        <div class="admin-stat"><span class="num">${revenueAll}\u20AC</span><span class="label">Encaiss\u00E9</span></div>
    `;

    // Filter by tab
    const searchQuery = (document.getElementById('adminSearch')?.value || '').toLowerCase().trim();
    let filtered = inscriptions;
    switch(currentFilter) {
        case 'natation-ixelles': filtered = filtered.filter(i => i.activity === 'natation-ixelles'); break;
        case 'natation-molenbeek': filtered = filtered.filter(i => i.activity === 'natation-molenbeek' || i.activity === 'natation-molenbeek-2x'); break;
        case 'stage-molenbeek': filtered = filtered.filter(i => i.activity?.startsWith('stage') && i.activity?.includes('molenbeek')); break;
        case 'stage-uccle': filtered = filtered.filter(i => i.activity?.startsWith('stage') && i.activity?.includes('uccle')); break;
    }

    if (searchQuery) {
        filtered = filtered.filter(i =>
            (i.child_name || '').toLowerCase().includes(searchQuery) ||
            (i.parent_name || '').toLowerCase().includes(searchQuery) ||
            (i.parent_email || '').toLowerCase().includes(searchQuery)
        );
    }

    // Sort by group then date
    filtered.sort((a, b) => {
        const g = (a.group_name || '').localeCompare(b.group_name || '');
        if (g !== 0) return g;
        return new Date(b.created_at) - new Date(a.created_at);
    });

    // Only show paid inscriptions
    filtered = filtered.filter(i => i.payment_status === 'paid');

    if (filtered.length === 0) {
        tableWrapper.innerHTML = `
            <div class="no-data">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>
                <p>Aucune inscription payée.</p>
            </div>
        `;
        return;
    }

    // Group by group name
    const groups = {};
    filtered.forEach(i => {
        const g = i.group_name || 'Non assigne';
        if (!groups[g]) groups[g] = [];
        groups[g].push(i);
    });

    let html = '';
    for (const [groupName, members] of Object.entries(groups)) {
        const isNatation = groupName.includes('Natation');
        const groupColor = isNatation ? '#2196F3' : '#FF6B35';
        const groupBg = isNatation ? 'rgba(33,150,243,0.08)' : 'rgba(255,107,53,0.08)';
        const groupPaid = members.filter(m => m.payment_status === 'paid').length;
        const groupRevenue = members.filter(m => m.payment_status === 'paid').reduce((s, m) => s + (m.price || 0), 0);

        html += `
        <div class="group-section">
            <div class="group-section-header" style="background:${groupBg};border-left:4px solid ${groupColor}">
                <div>
                    <h4 style="color:${groupColor}">${groupName}</h4>
                    <span class="group-section-meta">${members.length} inscrit${members.length > 1 ? 's' : ''} &middot; ${groupPaid} paye${groupPaid > 1 ? 's' : ''} &middot; ${groupRevenue}\u20AC encaisse${groupRevenue > 1 ? 's' : ''}</span>
                </div>
            </div>
            <div class="fiches-grid">
        `;

        members.forEach(m => {
            const isPaid = m.payment_status === 'paid';
            const date = m.created_at ? new Date(m.created_at).toLocaleDateString('fr-BE') : '-';
            html += `
            <div class="fiche ${isPaid ? 'fiche-paid' : 'fiche-pending'}">
                <div class="fiche-header">
                    <div class="fiche-name">
                        <span class="fiche-initial" style="background:${groupColor}">${(m.child_name || '?').charAt(0).toUpperCase()}</span>
                        <div>
                            <strong>${m.child_name || '-'}</strong>
                            <span class="fiche-age">${m.child_age || '-'} ans</span>
                        </div>
                    </div>
                    <span class="status-badge ${isPaid ? 'paid' : 'pending'}">${isPaid ? 'Paye' : 'En attente'}</span>
                </div>
                <div class="fiche-body">
                    <div class="fiche-row">
                        <span class="fiche-label">Activite</span>
                        <span class="fiche-value">${activityLabel(m.activity)}</span>
                    </div>
                    <div class="fiche-row">
                        <span class="fiche-label">Periode</span>
                        <span class="fiche-value">${periodLabel(m.period)}</span>
                    </div>
                    ${m.swim_group ? `<div class="fiche-row"><span class="fiche-label">Groupe</span><span class="fiche-value">${m.swim_group}</span></div>` : ''}
                    ${m.time_slot ? `<div class="fiche-row"><span class="fiche-label">Créneau</span><span class="fiche-value">${m.time_slot.replace(/-/g, ' ').replace(/\+/g, ' + ')}</span></div>` : ''}
                    <div class="fiche-row">
                        <span class="fiche-label">Parent</span>
                        <span class="fiche-value">${m.parent_name || '-'}</span>
                    </div>
                    <div class="fiche-row">
                        <span class="fiche-label">Email</span>
                        <span class="fiche-value fiche-contact"><a href="mailto:${m.parent_email}">${m.parent_email || '-'}</a></span>
                    </div>
                    <div class="fiche-row">
                        <span class="fiche-label">Telephone</span>
                        <span class="fiche-value fiche-contact"><a href="tel:${m.parent_phone}">${m.parent_phone || '-'}</a></span>
                    </div>
                    <div class="fiche-row">
                        <span class="fiche-label">Montant</span>
                        <span class="fiche-value fiche-price">${m.price || 0}\u20AC <small>(${m.payment_method || 'n/a'})</small></span>
                    </div>
                    ${m.message ? `<div class="fiche-row fiche-message"><span class="fiche-label">Message</span><span class="fiche-value">${m.message}</span></div>` : ''}
                    <div class="fiche-row fiche-date-row">
                        <span class="fiche-label">Inscrit le</span>
                        <span class="fiche-value">${date}</span>
                    </div>
                </div>
                <div class="fiche-actions">
                    ${!isPaid ? `<button class="fiche-btn fiche-btn-validate" onclick="markPaid(${m.id})"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg> Valider paiement</button>` : ''}
                    <button class="fiche-btn fiche-btn-delete" onclick="this.dataset.clicks=(parseInt(this.dataset.clicks||0)+1);if(this.dataset.clicks==='1'){this.innerHTML='Confirmer ?';this.style.background='#F44336';this.style.color='#fff';setTimeout(()=>{this.innerHTML='<svg width=14 height=14 viewBox=&quot;0 0 24 24&quot; fill=none stroke=currentColor stroke-width=2><polyline points=&quot;3 6 5 6 21 6&quot;/><path d=&quot;M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2&quot;/></svg>';this.style.background='';this.style.color='';this.dataset.clicks='0'},3000)}else{deleteInscription(${m.id})}"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
                </div>
            </div>`;
        });

        html += `</div></div>`;
    }

    tableWrapper.innerHTML = html;
}

window.markPaid = async function(id) {
    try {
        await fetch(`${SUPABASE_URL}/rest/v1/inscriptions?id=eq.${id}`, {
            method: 'PATCH',
            headers: { ...supabaseHeaders, 'Prefer': 'return=minimal' },
            body: JSON.stringify({ payment_status: 'paid' })
        });
    } catch (e) { console.error(e); }
    updateAdminPanel();
};

window.deleteInscription = async function(id) {
    try {
        await fetch(`${SUPABASE_URL}/rest/v1/inscriptions?id=eq.${id}`, {
            method: 'DELETE',
            headers: supabaseHeaders
        });
    } catch (e) { console.error(e); }
    updateAdminPanel();
};

function buildCSV(list) {
    const headers = ['Nom enfant', 'Prénom enfant', 'Âge', 'Groupe/Niveau', 'Créneau', 'Activité', 'Période', 'Nom parent', 'Email', 'Téléphone', 'Prix', 'Paiement', 'Statut', 'Date inscription'];
    const rows = list.map(i => [
        i.child_last_name || '', i.child_name || '', i.child_age || '',
        i.swim_group || i.group_name || '', (i.time_slot || '').replace(/-/g, ' ').replace(/\+/g, ' + '), activityLabel(i.activity), i.period || '',
        (i.parent_last_name || '') + ' ' + (i.parent_name || ''),
        i.parent_email || '', i.parent_phone || '',
        i.price || 0, i.payment_method || '', i.payment_status || '',
        i.created_at ? new Date(i.created_at).toLocaleDateString('fr-BE') : ''
    ]);
    return [headers.join(';'), ...rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(';'))].join('\n');
}

window.exportCSV = async function() {
    const inscriptions = await getInscriptions();
    if (inscriptions.length === 0) return alert('Aucune donnée à exporter.');

    const tab = currentFilter;
    let filtered = inscriptions;
    switch(tab) {
        case 'natation-ixelles': filtered = filtered.filter(i => i.activity === 'natation-ixelles'); break;
        case 'natation-molenbeek': filtered = filtered.filter(i => i.activity === 'natation-molenbeek' || i.activity === 'natation-molenbeek-2x'); break;
        case 'stage-molenbeek': filtered = filtered.filter(i => i.activity?.startsWith('stage') && i.activity?.includes('molenbeek')); break;
        case 'stage-uccle': filtered = filtered.filter(i => i.activity?.startsWith('stage') && i.activity?.includes('uccle')); break;
    }

    if (filtered.length === 0) return alert('Aucune inscription dans cet onglet.');

    const tabNames = {
        'natation-ixelles': 'Natation_Ixelles',
        'natation-molenbeek': 'Natation_Molenbeek',
        'stage-molenbeek': 'Stages_Molenbeek',
        'stage-uccle': 'Stages_Uccle',
        'all': 'Toutes_inscriptions'
    };
    const fileName = tabNames[tab] || 'inscriptions';

    if (tab === 'all') {
        downloadFile(buildCSV(filtered), fileName + '.csv', 'text/csv');
        return;
    }

    // Group by sub-group
    const subGroups = {};
    filtered.forEach(i => {
        let gKey = i.swim_group || i.group_name || 'Sans groupe';
        if (!subGroups[gKey]) subGroups[gKey] = [];
        subGroups[gKey].push(i);
    });

    // Only export paid inscriptions
    filtered = filtered.filter(i => i.payment_status === 'paid');

    // Sort by group name for clean Excel grouping
    filtered.sort((a, b) => (a.group_name || '').localeCompare(b.group_name || ''));
    downloadFile(buildCSV(filtered), fileName + '.csv', 'text/csv');
};

window.exportJSON = async function() {
    const inscriptions = await getInscriptions();
    if (inscriptions.length === 0) return alert('Aucune donnée à exporter.');
    downloadFile(JSON.stringify(inscriptions, null, 2), 'inscriptions_jump.json', 'application/json');
};

function downloadFile(content, filename, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}

// --- STAGE TABS ---
window.switchStageTab = function(tab, btn) {
    document.querySelectorAll('.location-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('tab-' + tab).classList.add('active');
};

// --- SMOOTH SCROLL ---
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    });
});

// --- INIT ---
document.addEventListener('DOMContentLoaded', () => {
    createAdminPanel();
    animateCounters();

    // Secret admin : 5 clics sur le logo = ouvre le dashboard
    let logoClicks = 0;
    let logoTimer = null;
    const logo = document.querySelector('.nav-logo');
    if (logo) {
        logo.addEventListener('click', (e) => {
            logoClicks++;
            clearTimeout(logoTimer);
            logoTimer = setTimeout(() => { logoClicks = 0; }, 2000);
            if (logoClicks >= 5) {
                e.preventDefault();
                logoClicks = 0;
                toggleAdmin();
            }
        });
    }
});
