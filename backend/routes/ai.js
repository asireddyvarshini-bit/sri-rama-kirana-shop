const express = require('express');
const Product = require('../models/Product');

const router = express.Router();

const RECIPE_KEYWORDS = {
  biryani: ['rice', 'oil', 'tomato', 'masala', 'ghee', 'onion'],
  tea: ['tea', 'milk', 'sugar'],
  chai: ['tea', 'milk', 'sugar'],
  dal: ['dal', 'oil', 'tomato'],
  pappu: ['dal', 'oil', 'tomato'],
  breakfast: ['milk', 'biscuit', 'tea'],
  snacks: ['chips', 'lays', 'biscuit', 'chocolate'],
};

function parseSmartQuery(query, catalog) {
  const q = String(query || '').toLowerCase();

  // Extract price limit e.g. "under 20", "below ₹50", "less than 100"
  const priceMatch = q.match(/(?:under|below|less than|<=?)\s*₹?\s*(\d+)/i);
  const maxPrice = priceMatch ? Number(priceMatch[1]) : null;

  // Check recipe keywords
  let recipeTerms = [];
  for (const [recipe, terms] of Object.entries(RECIPE_KEYWORDS)) {
    if (q.includes(recipe)) {
      recipeTerms = recipeTerms.concat(terms);
    }
  }

  // Extract meaningful words
  const stopWords = new Set([
    'show', 'me', 'find', 'i', 'want', 'to', 'prepare', 'make', 'making',
    'need', 'one', 'litre', 'liter', 'kg', 'for', 'of', 'the', 'a', 'an',
    'under', 'below', 'less', 'than', 'products', 'items', 'buy', 'add', 'cart',
  ]);
  const words = q
    .replace(/[₹,?.!]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !stopWords.has(w) && !/^\d+$/.test(w));

  const searchTerms = [...new Set([...words, ...recipeTerms])];

  let matched = catalog.filter((p) => {
    if (maxPrice !== null && p.price > maxPrice) return false;
    if (searchTerms.length === 0) return maxPrice !== null;

    const hay = `${p.name} ${p.nameTe} ${p.category} ${p.description || ''} ${p.unit}`.toLowerCase();
    return searchTerms.some((term) => hay.includes(term));
  });

  // Sort by price ascending if price filter was used
  if (maxPrice !== null) {
    matched.sort((a, b) => a.price - b.price);
  }

  return { matched, maxPrice, isRecipe: recipeTerms.length > 0 };
}

router.get('/smart-search', async (req, res) => {
  try {
    const q = req.query.q || '';
    const catalog = await Product.find({ isVisibleOnline: true, isEnabled: true })
      .select('name nameTe category price unit stock description imageUrl')
      .sort({ category: 1, name: 1 });

    if (!q.trim()) {
      return res.json({ products: catalog });
    }

    const { matched } = parseSmartQuery(q, catalog);
    res.json({ products: matched });
  } catch (err) {
    res.status(500).json({ error: 'Smart search failed' });
  }
});

router.post('/ai-assistant', async (req, res) => {
  try {
    const { message, lang = 'en' } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const catalog = await Product.find({ isVisibleOnline: true, isEnabled: true })
      .select('name nameTe category price unit stock description imageUrl')
      .lean();

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      try {
        const catalogSummary = catalog.map((p) => ({
          id: String(p._id),
          name: p.name,
          nameTe: p.nameTe,
          category: p.category,
          price: p.price,
          unit: p.unit,
          stock: p.stock,
        }));

        const systemPrompt = `You are the helpful shopping assistant for SRI RAMA KIRANA SHOP.
Reply in ${lang === 'te' ? 'Telugu' : 'English'}.
STRICT RULE: Only recommend products that exist in the CATALOG below. Never invent products, prices, or stock.
If a requested item is not in the catalog or stock is 0, clearly say it is currently unavailable and suggest available alternatives from the catalog.
Return ONLY valid JSON with this shape: {"reply": "short helpful message", "productIds": ["id1", "id2"]}.
CATALOG: ${JSON.stringify(catalogSummary)}`;

        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\nCustomer: ${message}` }] }],
              generationConfig: { responseMimeType: 'application/json' },
            }),
          }
        );

        if (geminiRes.ok) {
          const data = await geminiRes.json();
          const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
          const parsed = JSON.parse(rawText);
          const idSet = new Set(parsed.productIds || []);
          const products = catalog.filter((p) => idSet.has(String(p._id)));
          return res.json({
            reply: parsed.reply || 'Here are the matching products from our shop.',
            products,
            aiPowered: true,
          });
        }
      } catch (aiErr) {
        console.warn('Gemini API fallback to catalog matcher:', aiErr.message);
      }
    }

    // Deterministic catalog-grounded fallback when GEMINI_API_KEY is not configured
    const { matched, maxPrice, isRecipe } = parseSmartQuery(message, catalog);
    let reply;
    if (matched.length > 0) {
      if (lang === 'te') {
        reply = isRecipe
          ? `మీ వంటకానికి కావలసిన ${matched.length} సరుకులు మా షాప్‌లో అందుబాటులో ఉన్నాయి.`
          : `మీరు అడిగిన ${matched.length} సరుకులు మా షాప్‌లో అందుబాటులో ఉన్నాయి.`;
      } else {
        reply = isRecipe
          ? `Here are ${matched.length} available ingredients from our shop for your recipe:`
          : maxPrice !== null
          ? `Found ${matched.length} available items under ₹${maxPrice} in our shop:`
          : `Found ${matched.length} matching products in our shop:`;
      }
    } else {
      reply =
        lang === 'te'
          ? 'క్షమించండి, మీరు అడిగిన సరుకులు ప్రస్తుతం అందుబాటులో లేవు. దయచేసి ఇతర కేటగిరీలను చూడండి.'
          : 'Sorry, no matching products are currently available in our online catalog. Please try another search or category.';
    }

    res.json({
      reply,
      products: matched.slice(0, 8),
      aiPowered: Boolean(apiKey),
    });
  } catch (err) {
    res.status(500).json({ error: 'AI assistant failed' });
  }
});

module.exports = router;
