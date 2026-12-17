const SUPABASE_URL = "https://xlazpgwsxilrjtvohyij.supabase.co";
const SUPABASE_KEY = "sb_publishable_i5dism7cXa4dAj2G0vEhwQ_IhK8nnK3";
const BASE = "https://mercado10-artuhrbraz-6530.vercel.app";
const esc = (s) => String(s || "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
module.exports = async (req, res) => {
  try {
    const slug = String(req.query.slug || "").trim().toLowerCase();
    if (!slug || !/^[a-z0-9-]{1,140}$/.test(slug)) return res.status(400).send("Produto inválido.");
    const response = await fetch(SUPABASE_URL + "/rest/v1/m10_products?select=id,name,slug,image_url,short_description,description,is_active&slug=eq." + encodeURIComponent(slug) + "&is_active=eq.true&limit=1", {headers:{apikey:SUPABASE_KEY,Authorization:"Bearer "+SUPABASE_KEY}});
    if (!response.ok) throw new Error("Não foi possível consultar o produto.");
    const rows = await response.json();
    if (!rows.length) return res.status(404).send("Produto não encontrado.");
    const p = rows[0];
    const title = p.name + " | Mercado 10";
    const description = (p.short_description || p.description || "Confira este produto no Mercado 10.").slice(0,250);
    const image = p.image_url || "";
    const canonical = BASE + "/produto/" + p.slug;
    const destination = BASE + "/produto.html?id=" + encodeURIComponent(p.id);
    const html = '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+'</title><meta name="description" content="'+esc(description)+'"><link rel="canonical" href="'+esc(canonical)+'"><meta property="og:type" content="product"><meta property="og:site_name" content="Mercado 10"><meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(description)+'"><meta property="og:url" content="'+esc(canonical)+'"><meta property="og:image" content="'+esc(image)+'"><meta property="og:image:secure_url" content="'+esc(image)+'"><meta property="og:image:type" content="image/jpeg"><meta property="og:image:alt" content="'+esc(p.name)+'"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="'+esc(title)+'"><meta name="twitter:description" content="'+esc(description)+'"><meta name="twitter:image" content="'+esc(image)+'"><script>window.location.replace('+JSON.stringify(destination)+');</script></head><body><p>Abrindo <a href="'+esc(destination)+'">'+esc(p.name)+'</a> no Mercado 10...</p></body></html>';
    res.setHeader("Content-Type","text/html; charset=utf-8");
    res.setHeader("Cache-Control","public, s-maxage=60, stale-while-revalidate=120");
    return res.status(200).send(html);
  } catch(error) { console.error("Mercado 10 share route:",error); return res.status(500).send("Não foi possível abrir este produto."); }
};