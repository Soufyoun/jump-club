module.exports = async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') return res.status(200).end();

    const supabaseUrl = 'https://zcxspkeaybrcaljgdapb.supabase.co';
    const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpjeHNwa2VheWJyY2FsamdkYXBiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYxNjk4NzEsImV4cCI6MjA5MTc0NTg3MX0.JeBvtDg0Txl6a_1vHNft3WZBR47BXLtOSE81gGeIzi0';
    const headers = { 'apikey': supabaseKey, 'Authorization': `Bearer ${supabaseKey}` };

    // Capacités max par activité (groupe 1)
    const capacities = {
        'stage-start-molenbeek': 15,
        'stage-boost-molenbeek': 20,
        'stage-go-molenbeek': 30,
        'stage-start-uccle': 15,
        'stage-boost-uccle': 20,
        'stage-go-uccle': 30,
        'natation-molenbeek__blanc': 6,
        'natation-molenbeek__jaune': 7,
        'natation-molenbeek__dore': 7,
        'natation-molenbeek__rouge': 8,
        'natation-molenbeek__vert': 8,
        'natation-ixelles__debutant': 7,
        'natation-ixelles__moyen': 9,
        'natation-ixelles__fort': 12,
    };

    try {
        // Récupérer toutes les inscriptions payées
        const r = await fetch(`${supabaseUrl}/rest/v1/inscriptions?payment_status=eq.paid&select=activity,period`, { headers });
        const inscriptions = await r.json();

        // Compter par activité+période
        const counts = {};
        inscriptions.forEach(ins => {
            const key = `${ins.activity}__${ins.period}`;
            counts[key] = (counts[key] || 0) + 1;
        });

        // Max groupes par activité (natation = 2 groupes max, stages = 1)
        const maxGroups = {};
        for (const key of Object.keys(capacities)) {
            maxGroups[key] = key.startsWith('natation') ? 2 : 1;
        }

        // Calculer les places restantes
        const result = {};
        for (const [activity, max] of Object.entries(capacities)) {
            result[activity] = {};
            const mg = maxGroups[activity] || 1;
            const totalMax = max * mg;

            const periods = Object.keys(counts)
                .filter(k => k.startsWith(activity + '__'))
                .map(k => k.split('__')[1]);

            const allPeriods = new Set([...periods, 'noel-s2', 'saison-2026-2027']);

            allPeriods.forEach(period => {
                const key = `${activity}__${period}`;
                const count = counts[key] || 0;
                const groupNum = Math.min(Math.floor(count / max) + 1, mg + 1);
                const isFull = count >= totalMax;
                const spotsLeft = isFull ? 0 : max - (count % max);
                const remaining = (spotsLeft === max && count > 0 && count % max === 0) ? (count >= totalMax ? 0 : max) : spotsLeft;

                result[activity][period] = {
                    total: max,
                    totalMax,
                    maxGroups: mg,
                    inscribed: count,
                    remaining,
                    group: Math.min(groupNum, mg),
                    full: isFull
                };
            });
        }

        // Récupérer la liste d'attente
        let waitlist = [];
        try {
            const wRes = await fetch(`${supabaseUrl}/rest/v1/waitlist?select=activity,period`, { headers });
            if (wRes.ok) waitlist = await wRes.json();
        } catch (e) {}

        const waitCounts = {};
        waitlist.forEach(w => {
            const key = `${w.activity}__${w.period}`;
            waitCounts[key] = (waitCounts[key] || 0) + 1;
        });

        return res.status(200).json({ places: result, waitlist: waitCounts, capacities });
    } catch (error) {
        console.error('Places error:', error.message);
        return res.status(500).json({ error: error.message });
    }
};
