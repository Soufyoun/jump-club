module.exports = async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') return res.status(200).end();
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

    const supabaseUrl = 'https://zcxspkeaybrcaljgdapb.supabase.co';
    const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InpjeHNwa2VheWJyY2FsamdkYXBiIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzYxNjk4NzEsImV4cCI6MjA5MTc0NTg3MX0.JeBvtDg0Txl6a_1vHNft3WZBR47BXLtOSE81gGeIzi0';
    const headers = {
        'Content-Type': 'application/json',
        'apikey': supabaseKey,
        'Authorization': `Bearer ${supabaseKey}`,
        'Prefer': 'return=representation'
    };

    try {
        const { childName, childLastName, childAge, parentName, parentLastName, parentEmail, parentPhone, activity, period } = req.body;

        if (!childName || !parentEmail || !activity || !period) {
            return res.status(400).json({ error: 'Champs manquants' });
        }

        const { Resend } = require('resend');

        // Insérer dans la table waitlist
        const insertRes = await fetch(`${supabaseUrl}/rest/v1/waitlist`, {
            method: 'POST',
            headers,
            body: JSON.stringify({
                child_name: childName,
                child_last_name: childLastName || '',
                child_age: childAge || null,
                parent_name: parentName || '',
                parent_last_name: parentLastName || '',
                parent_email: parentEmail,
                parent_phone: parentPhone || '',
                activity,
                period
            })
        });

        if (!insertRes.ok) {
            const err = await insertRes.text();
            return res.status(500).json({ error: 'Erreur insertion: ' + err });
        }

        // Envoyer email de confirmation liste d'attente
        const resend = new Resend(process.env.RESEND_API_KEY);
        const activityLabels = {
            'stage-start-molenbeek': 'Jumpy Start — Molenbeek',
            'stage-boost-molenbeek': 'Jumpy Boost — Molenbeek',
            'stage-go-molenbeek': 'Jumpy Go — Molenbeek',
            'stage-start-uccle': 'Jumpy Start — Uccle',
            'stage-boost-uccle': 'Jumpy Boost — Uccle',
            'stage-go-uccle': 'Jumpy Go — Uccle'
        };
        const actLabel = activityLabels[activity] || activity;

        await resend.emails.send({
            from: 'Jump Stage <noreply@jumpstage.be>',
            reply_to: 'info.jumpasbl@gmail.com',
            to: parentEmail,
            subject: `Liste d'attente — ${childName} ${childLastName || ''}`,
            html: `
                <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;">
                    <h2 style="color:#FF6B35;">Jump Stage — Liste d'attente</h2>
                    <p>Bonjour,</p>
                    <p><strong>${childName} ${childLastName || ''}</strong> a été ajouté(e) à la liste d'attente pour :</p>
                    <div style="background:#FFF5F0;border-radius:12px;padding:20px;margin:20px 0;">
                        <p><strong>Activité :</strong> ${actLabel}</p>
                        <p><strong>Période :</strong> ${period}</p>
                    </div>
                    <p>Nous vous contacterons dès qu'une place se libère. Si un nouveau groupe est ouvert, vous serez prioritaire.</p>
                    <p style="color:#999;font-size:12px;margin-top:30px;">Jump Stage ASBL — www.jumpstage.be</p>
                </div>
            `
        });

        // Notifier l'admin
        await resend.emails.send({
            from: 'Jump Stage <noreply@jumpstage.be>',
            to: 'info.jumpasbl@gmail.com',
            subject: `📋 Nouvelle inscription liste d'attente — ${childName} ${childLastName || ''}`,
            html: `
                <div style="font-family:Arial,sans-serif;padding:20px;">
                    <h3>Nouvelle demande liste d'attente</h3>
                    <p><strong>Enfant :</strong> ${childName} ${childLastName || ''} (${childAge || '?'} ans)</p>
                    <p><strong>Parent :</strong> ${parentLastName || ''} ${parentName || ''}</p>
                    <p><strong>Email :</strong> ${parentEmail}</p>
                    <p><strong>Tél :</strong> ${parentPhone || '-'}</p>
                    <p><strong>Activité :</strong> ${actLabel}</p>
                    <p><strong>Période :</strong> ${period}</p>
                </div>
            `
        });

        return res.status(200).json({ success: true });
    } catch (error) {
        console.error('Waitlist error:', error.message);
        return res.status(500).json({ error: error.message });
    }
};
