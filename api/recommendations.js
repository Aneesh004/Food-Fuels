/* global process */

export default async function handler(req, res) {
    if (req.method !== 'POST') {
        res.setHeader('Allow', 'POST');
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const apiKey = process.env.GROQ_API_KEY?.trim();
    if (!apiKey) {
        return res.status(500).json({ error: 'Missing GROQ_API_KEY on server' });
    }

    let body = req.body;
    if (typeof body === 'string') {
        try {
            body = JSON.parse(body);
        } catch {
            return res.status(400).json({ error: 'Invalid JSON request body' });
        }
    }

    const { searchedFood, nutritionalData } = body || {};
    if (typeof searchedFood !== 'string' || !searchedFood.trim() || !nutritionalData || typeof nutritionalData !== 'object') {
        return res.status(400).json({ error: 'searchedFood and nutritionalData are required' });
    }

    const prompt = `You are an expert nutritionist. The user searched for "${searchedFood}" which has per 100g: Calories: ${nutritionalData.calories}, Protein: ${nutritionalData.protein_g}g, Carbs: ${nutritionalData.carbohydrates_total_g}g, Fat: ${nutritionalData.fat_total_g}g, Sugar: ${nutritionalData.sugar_g}g, Sodium: ${nutritionalData.sodium_mg}mg.

Generate exactly 6 healthier food alternatives (NO recipes, only simple whole foods or common food items).

Each object must have: name (string), calories (number), protein (number), carbs (number), fat (number), description (string - why this is healthier than ${searchedFood}).

Respond ONLY with a valid JSON object in the exact format {"recommendations": [ ... ]}. No markdown, no explanation.`;

    try {
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: 'openai/gpt-oss-20b',
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.2,
                reasoning_effort: 'low',
                response_format: { type: 'json_object' }
            })
        });

        if (!response.ok) {
            const errorData = await response.text();
            console.error(`Groq API error ${response.status}:`, errorData);
            return res.status(response.status).json({ error: errorData || 'Groq API request failed' });
        }

        const data = await response.json();
        const text = data.choices?.[0]?.message?.content;
        if (!text) {
            return res.status(502).json({ error: 'Empty response from Groq API' });
        }

        const parsed = JSON.parse(text);
        const recommendations = Array.isArray(parsed)
            ? parsed
            : parsed.recommendations || parsed.alternatives || Object.values(parsed)[0];

        if (!Array.isArray(recommendations)) {
            return res.status(502).json({ error: 'Unexpected response format from Groq API' });
        }

        return res.status(200).json({ recommendations });
    } catch (error) {
        console.error('Error in /api/recommendations:', error);
        return res.status(500).json({ error: 'Failed to generate recommendations' });
    }
}
