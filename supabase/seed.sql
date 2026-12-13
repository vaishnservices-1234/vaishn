-- VAISHN — Idempotent sample catalogue seed (40 products).
-- Run in Supabase Dashboard → SQL Editor after schema.sql.

insert into public.products (
  slug, sku, name, description, category, is_gold_plated, gender, style, material, colour, tone,
  price, mrp, stock, weight_grams, rating, reviews, collections, is_new, is_bestseller, is_active, images
) values
-- ───────── EARRINGS (8) ─────────
(
  'aarohi-kundan-jhumkas', 'VSH-ER-001', 'Aarohi Kundan Jhumkas',
  'Aarohi Kundan Jhumkas bring together royal Rajasthani craft with hand-set kundan-style stones. Lightweight and comfortable for all-day wear, with a secure push-back closure.',
  'earrings', true, 'women', 'kundan', 'Brass', 'Gold', 'gold',
  1299, 2599, 18, 45, 4.8, 214, array['festive-collection','party-wear'], false, true, true, '{}'
),
(
  'meher-pearl-drops', 'VSH-ER-002', 'Meher Pearl Drops',
  'Meher Pearl Drops feature lustrous faux pearls with a soft, luminous sheen. Featherlight for effortless festive and evening styling.',
  'earrings', false, 'women', 'pearl', 'Alloy', 'Pearl White', 'gold',
  899, 1799, 24, 30, 4.7, 342, array['party-wear','festive-collection'], true, true, true, '{}'
),
(
  'zoya-oxidised-chandbalis', 'VSH-ER-003', 'Zoya Oxidised Chandbalis',
  'Zoya Oxidised Chandbalis showcase an antique oxidised finish with rich, earthy character and intricate filigree detailing.',
  'earrings', false, 'women', 'oxidised', 'Brass', 'Oxidised Silver', 'oxidised',
  749, 1499, 15, 40, 4.5, 128, array['festive-collection','daily-wear'], true, false, true, '{}'
),
(
  'ira-gold-hoops', 'VSH-ER-004', 'Ira Gold Hoops',
  'Ira Gold Hoops offer clean lines and understated design in skin-friendly stainless steel with a durable gold finish.',
  'earrings', true, 'women', 'minimal', 'Stainless Steel', 'Gold', 'gold',
  449, 999, 32, 20, 4.6, 512, array['daily-wear'], false, true, true, '{}'
),
(
  'noor-american-diamond-studs', 'VSH-ER-005', 'Noor American Diamond Studs',
  'Noor American Diamond Studs are crafted with brilliant-cut zircon stones that catch the light like diamonds.',
  'earrings', false, 'women', 'american-diamond', '925 Silver', 'Silver', 'silver',
  999, 1999, 20, 18, 4.9, 276, array['party-wear','daily-wear'], true, false, true, '{}'
),
(
  'tara-temple-earrings', 'VSH-ER-006', 'Tara Temple Earrings',
  'Tara Temple Earrings celebrate temple-inspired motifs rooted in South Indian heritage with rich maroon accents.',
  'earrings', true, 'women', 'traditional', 'Brass', 'Maroon', 'gold',
  1499, 2999, 11, 50, 4.7, 97, array['festive-collection'], false, false, true, '{}'
),
(
  'kavya-rose-mini-studs', 'VSH-ER-007', 'Kavya Rose Mini Studs',
  'Kavya Rose Mini Studs are featherlight hypoallergenic studs designed for comfortable 24/7 daily wear.',
  'earrings', false, 'women', 'minimal', 'Stainless Steel', 'Rose Gold', 'rose',
  399, 799, 40, 12, 4.6, 184, array['daily-wear'], true, false, true, '{}'
),
(
  'arjun-oxidised-stud', 'VSH-ER-008', 'Arjun Oxidised Single Stud',
  'Arjun Oxidised Single Stud is a bold, minimal ear stud crafted in skin-safe oxidised silver tone.',
  'earrings', false, 'men', 'oxidised', '925 Silver', 'Oxidised Silver', 'oxidised',
  499, 999, 22, 10, 4.5, 68, array['daily-wear','party-wear'], false, false, true, '{}'
),

-- ───────── BRACELETS (8) ─────────
(
  'sana-tennis-bracelet', 'VSH-BR-001', 'Sana Tennis Bracelet',
  'Sana Tennis Bracelet pairs brilliant-cut American diamond stones with a secure box clasp for effortless evening sparkle.',
  'bracelets', false, 'women', 'american-diamond', '925 Silver', 'Silver', 'silver',
  1499, 2999, 16, 35, 4.9, 312, array['party-wear'], false, true, true, '{}'
),
(
  'mehr-pearl-bracelet', 'VSH-BR-002', 'Mehr Pearl Bracelet',
  'Mehr Pearl Bracelet features lustrous faux pearls linked on a delicate gold-tone chain.',
  'bracelets', true, 'women', 'pearl', 'Alloy', 'Pearl White', 'gold',
  899, 1799, 21, 28, 4.6, 119, array['festive-collection','party-wear'], false, false, true, '{}'
),
(
  'ayra-charm-bracelet', 'VSH-BR-003', 'Ayra Charm Bracelet',
  'Ayra Charm Bracelet offers clean lines and subtle rose-gold charm accents for everyday layering.',
  'bracelets', false, 'women', 'minimal', 'Stainless Steel', 'Rose Gold', 'rose',
  479, 999, 28, 22, 4.5, 275, array['daily-wear'], true, false, true, '{}'
),
(
  'kiara-oxidised-cuff', 'VSH-BR-004', 'Kiara Oxidised Cuff',
  'Kiara Oxidised Cuff brings an antique oxidised finish with hand-carved bohemian motifs.',
  'bracelets', false, 'women', 'oxidised', 'Brass', 'Oxidised Silver', 'oxidised',
  799, 1599, 14, 55, 4.4, 66, array['festive-collection','party-wear'], false, false, true, '{}'
),
(
  'heer-kundan-bangle-bracelet', 'VSH-BR-005', 'Heer Kundan Kada Bracelet',
  'Heer Kundan Kada Bracelet is a hinged kundan cuff finished with durable 1-micron gold plating for festive occasions.',
  'bracelets', true, 'women', 'kundan', 'Brass', 'Gold', 'gold',
  1999, 3999, 9, 75, 4.8, 154, array['festive-collection'], false, true, true, '{}'
),
(
  'nysa-stackable-bracelets', 'VSH-BR-006', 'Nysa Stackable Bangle Bracelets',
  'Nysa Stackable Bangle Bracelets are slim, smooth-edged rose-gold bands crafted to stack or wear solo.',
  'bracelets', false, 'women', 'minimal', 'Stainless Steel', 'Rose Gold', 'rose',
  799, 1599, 19, 45, 4.6, 233, array['daily-wear'], false, true, true, '{}'
),
(
  'rudra-oxidised-heritage-kada', 'VSH-BR-007', 'Rudra Oxidised Heritage Kada',
  'Rudra Oxidised Heritage Kada is a bold, comfortable wrist kada built for everyday Indian and fusion menswear.',
  'bracelets', false, 'men', 'oxidised', 'Brass', 'Oxidised Silver', 'oxidised',
  1299, 2599, 14, 80, 4.8, 192, array['festive-collection','daily-wear'], false, true, true, '{}'
),
(
  'kabir-steel-link-bracelet', 'VSH-BR-008', 'Kabir Steel Link Bracelet',
  'Kabir Steel Link Bracelet features brushed stainless steel links with a secure fold-over clasp.',
  'bracelets', false, 'men', 'minimal', 'Stainless Steel', 'Silver', 'silver',
  1099, 2199, 20, 60, 4.7, 162, array['daily-wear','party-wear'], true, false, true, '{}'
),

-- ───────── RINGS (7) ─────────
(
  'elara-solitaire-ring', 'VSH-RG-001', 'Elara Solitaire Ring',
  'Elara Solitaire Ring showcases a brilliant-cut zircon centerpiece on a hypoallergenic 925 silver band.',
  'rings', false, 'women', 'american-diamond', '925 Silver', 'Silver', 'silver',
  799, 1599, 26, 15, 4.8, 421, array['party-wear','daily-wear'], false, true, true, '{}'
),
(
  'vihana-floral-ring', 'VSH-RG-002', 'Vihana Floral Ring',
  'Vihana Floral Ring blends delicate botanical detailing with a warm rose-gold finish.',
  'rings', true, 'women', 'gold-plated', 'Brass', 'Rose Gold', 'rose',
  449, 999, 30, 14, 4.5, 203, array['daily-wear'], true, false, true, '{}'
),
(
  'zia-pearl-cocktail-ring', 'VSH-RG-003', 'Zia Pearl Cocktail Ring',
  'Zia Pearl Cocktail Ring pairs an oversized lustrous pearl with an adjustable gold-plated band.',
  'rings', true, 'women', 'pearl', 'Alloy', 'Pearl White', 'gold',
  649, 1299, 18, 22, 4.6, 87, array['party-wear'], false, false, true, '{}'
),
(
  'rudhi-kundan-ring', 'VSH-RG-004', 'Rudhi Kundan Ring',
  'Rudhi Kundan Ring is a regal statement ring crafted with hand-set kundan stones.',
  'rings', true, 'women', 'kundan', 'Brass', 'Gold', 'gold',
  899, 1799, 12, 25, 4.7, 64, array['festive-collection'], true, false, true, '{}'
),
(
  'mayur-oxidised-ring', 'VSH-RG-005', 'Mayur Oxidised Ring',
  'Mayur Oxidised Ring features traditional peacock engraving in an antique oxidised tone.',
  'rings', false, 'women', 'oxidised', 'Brass', 'Oxidised Silver', 'oxidised',
  399, 899, 24, 18, 4.4, 52, array['festive-collection','daily-wear'], false, false, true, '{}'
),
(
  'aarav-signet-ring', 'VSH-RG-006', 'Aarav Signet Ring',
  'Aarav Signet Ring is a sleek brushed-silver signet band crafted for daily comfort.',
  'rings', false, 'men', 'minimal', '925 Silver', 'Silver', 'silver',
  1199, 2399, 15, 26, 4.8, 145, array['daily-wear','party-wear'], false, true, true, '{}'
),
(
  'rohan-oxidised-band-ring', 'VSH-RG-007', 'Rohan Oxidised Band Ring',
  'Rohan Oxidised Band Ring offers a textured oxidised band with smooth inner edges.',
  'rings', false, 'men', 'oxidised', '925 Silver', 'Oxidised Silver', 'oxidised',
  999, 1999, 17, 24, 4.6, 103, array['daily-wear'], false, false, true, '{}'
),

-- ───────── WATCHES (6) ─────────
(
  'ishita-gold-mesh-watch', 'VSH-WT-001', 'Ishita Gold Mesh Watch',
  'Ishita Gold Mesh Watch combines a slim mother-of-pearl dial with a skin-friendly gold-plated Milanese strap.',
  'watches', true, 'women', 'gold-plated', 'Stainless Steel', 'Gold', 'gold',
  1999, 3999, 12, 95, 4.8, 142, array['party-wear','daily-wear'], true, true, true, '{}'
),
(
  'tara-rose-petal-watch', 'VSH-WT-002', 'Tara Rose Petal Watch',
  'Tara Rose Petal Watch pairs a minimalist rose-gold dial with delicate baton markers for effortless everyday poise.',
  'watches', false, 'women', 'minimal', 'Stainless Steel', 'Rose Gold', 'rose',
  1699, 3399, 14, 85, 4.7, 98, array['daily-wear'], true, false, true, '{}'
),
(
  'diya-diamond-bezel-watch', 'VSH-WT-003', 'Diya Diamond Bezel Watch',
  'Diya Diamond Bezel Watch features a halo of brilliant-cut zircon stones framing a luminous silver dial.',
  'watches', false, 'women', 'american-diamond', 'Stainless Steel', 'Silver', 'silver',
  2499, 4999, 8, 105, 4.9, 116, array['party-wear','festive-collection'], false, true, true, '{}'
),
(
  'arav-chronograph-gold-watch', 'VSH-WT-004', 'Arav Classic Gold Watch',
  'Arav Classic Gold Watch is a bold 42mm men’s timepiece with 1-micron gold-plated links and a deep charcoal dial.',
  'watches', true, 'men', 'gold-plated', 'Stainless Steel', 'Gold', 'gold',
  2299, 4599, 10, 140, 4.8, 167, array['party-wear','festive-collection'], true, true, true, '{}'
),
(
  'vivaan-steel-minimal-watch', 'VSH-WT-005', 'Vivaan Steel Minimal Watch',
  'Vivaan Steel Minimal Watch delivers crisp Scandinavian-inspired proportions in hypoallergenic 316L steel.',
  'watches', false, 'men', 'minimal', 'Stainless Steel', 'Silver', 'silver',
  1899, 3799, 16, 125, 4.7, 112, array['daily-wear'], false, false, true, '{}'
),
(
  'rehaan-matte-oxidised-watch', 'VSH-WT-006', 'Rehaan Matte Gunmetal Watch',
  'Rehaan Matte Gunmetal Watch features an oxidised gunmetal case and matching link bracelet for versatile day-to-night wear.',
  'watches', false, 'men', 'oxidised', 'Stainless Steel', 'Gunmetal', 'oxidised',
  1999, 3999, 11, 130, 4.6, 74, array['party-wear','daily-wear'], true, false, true, '{}'
),

-- ───────── CHAINS (7) ─────────
(
  'siya-layered-chain', 'VSH-CH-001', 'Siya Layered Chain',
  'Siya Layered Chain features twin delicate gold-plated strands designed to sit gracefully at the collarbone.',
  'chains', true, 'women', 'minimal', 'Stainless Steel', 'Gold', 'gold',
  949, 1899, 22, 30, 4.6, 305, array['daily-wear','party-wear'], false, false, true, '{}'
),
(
  'anaya-diamond-pendant-chain', 'VSH-CH-002', 'Anaya Diamond Pendant Chain',
  'Anaya Diamond Pendant Chain pairs a fine 925 silver chain with a sparkling American diamond solitaire drop.',
  'chains', false, 'women', 'american-diamond', '925 Silver', 'Silver', 'silver',
  1599, 3199, 15, 25, 4.8, 163, array['party-wear'], true, false, true, '{}'
),
(
  'mira-pearl-strand-chain', 'VSH-CH-003', 'Mira Pearl Drop Chain',
  'Mira Pearl Drop Chain blends luminous faux pearls with a slender gold-plated link chain.',
  'chains', true, 'women', 'pearl', 'Alloy', 'Pearl White', 'gold',
  1199, 2399, 18, 35, 4.7, 241, array['festive-collection','party-wear'], true, true, true, '{}'
),
(
  'rani-kundan-choker-chain', 'VSH-CH-004', 'Rani Kundan Choker Chain',
  'Rani Kundan Choker Chain brings royal heritage kundan work together with an adjustable gold-toned dori.',
  'chains', true, 'women', 'kundan', 'Brass', 'Gold', 'gold',
  2299, 4599, 9, 85, 4.8, 188, array['festive-collection'], false, true, true, '{}'
),
(
  'veer-gold-plated-cuban-chain', 'VSH-CH-005', 'Veer Gold Plated Cuban Chain',
  'Veer Gold Plated Cuban Chain is a heavyweight, tarnish-resistant men’s curb link chain with a 1-micron gold finish.',
  'chains', true, 'men', 'gold-plated', 'Stainless Steel', 'Gold', 'gold',
  1699, 3399, 19, 75, 4.8, 174, array['party-wear','daily-wear'], true, true, true, '{}'
),
(
  'dev-minimalist-box-chain', 'VSH-CH-006', 'Dev Minimalist Box Chain',
  'Dev Minimalist Box Chain is a clean, skin-safe 925 silver box chain crafted for effortless everyday wear.',
  'chains', false, 'men', 'minimal', '925 Silver', 'Silver', 'silver',
  1399, 2799, 23, 45, 4.7, 118, array['daily-wear'], true, false, true, '{}'
),
(
  'kian-oxidised-dogtag-chain', 'VSH-CH-007', 'Kian Oxidised Pendant Chain',
  'Kian Oxidised Pendant Chain pairs an antique oxidised pendant with a rugged stainless-steel link chain.',
  'chains', false, 'men', 'oxidised', 'Stainless Steel', 'Oxidised Silver', 'oxidised',
  899, 1799, 20, 50, 4.5, 81, array['daily-wear'], false, false, true, '{}'
),

-- ───────── OTHERS (4) ─────────
(
  'noor-pearl-hair-pin-set', 'VSH-OT-001', 'Noor Pearl Hair Pin Set',
  'Noor Pearl Hair Pin Set includes 4 handcrafted pearl-and-gold hairpins designed for festive buns and open waves.',
  'others', true, 'women', 'pearl', 'Alloy', 'Pearl White', 'gold',
  449, 899, 25, 25, 4.7, 94, array['festive-collection','party-wear'], true, false, true, '{}'
),
(
  'maharani-kundan-maang-tikka', 'VSH-OT-002', 'Maharani Kundan Maang Tikka',
  'Maharani Kundan Maang Tikka features hand-set kundan stones and delicate pearl drops for wedding celebrations.',
  'others', true, 'women', 'kundan', 'Brass', 'Gold', 'gold',
  899, 1799, 13, 35, 4.9, 132, array['festive-collection'], false, true, true, '{}'
),
(
  'alya-silver-anklet-pair', 'VSH-OT-003', 'Alya Silver Ghungroo Anklet Pair',
  'Alya Silver Ghungroo Anklet Pair is crafted in skin-friendly oxidised silver tone with soft miniature bells.',
  'others', false, 'women', 'oxidised', 'Brass', 'Oxidised Silver', 'oxidised',
  649, 1299, 18, 40, 4.6, 108, array['daily-wear','festive-collection'], false, false, true, '{}'
),
(
  'shourya-royal-lapel-brooch', 'VSH-OT-004', 'Shourya Royal Lapel Brooch',
  'Shourya Royal Lapel Brooch is a refined gold-plated crest brooch tailored for bandhgalas, sherwanis, and blazers.',
  'others', true, 'men', 'traditional', 'Brass', 'Gold', 'gold',
  999, 1999, 15, 30, 4.8, 62, array['festive-collection','party-wear'], true, false, true, '{}'
)
on conflict (slug) do nothing;
