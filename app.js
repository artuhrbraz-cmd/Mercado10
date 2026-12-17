// Mercado 10 — catálogo conectado ao Supabase
function initHeroCarousel() {
  const slides = [...document.querySelectorAll(".hero-slide")];
  const dots = [...document.querySelectorAll(".carousel-dot")];
  const carousel = document.querySelector(".hero-carousel");
  if (!slides.length || !carousel) return;
  let active = 0;
  let timer;
  const show = index => {
    active = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      slide.classList.toggle("is-active", i === active);
      slide.setAttribute("aria-hidden", i === active ? "false" : "true");
    });
    dots.forEach((dot, i) => {
      dot.classList.toggle("active", i === active);
      if (i === active) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
  };
  const stop = () => { if (timer) clearInterval(timer); timer = null; };
  const start = () => {
    stop();
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      timer = setInterval(() => show(active + 1), 5000);
    }
  };
  carousel.querySelector(".prev").addEventListener("click", () => { show(active - 1); start(); });
  carousel.querySelector(".next").addEventListener("click", () => { show(active + 1); start(); });
  dots.forEach((dot, i) => dot.addEventListener("click", () => { show(i); start(); }));
  carousel.addEventListener("mouseenter", stop);
  carousel.addEventListener("mouseleave", start);
  carousel.addEventListener("focusin", stop);
  carousel.addEventListener("focusout", start);
  document.addEventListener("visibilitychange", () => document.hidden ? stop() : start());
  show(0);
  start();
}

const SUPABASE_URL = "https://xlazpgwsxilrjtvohyij.supabase.co";
const SUPABASE_KEY = "sb_publishable_i5dism7cXa4dAj2G0vEhwQ_IhK8nnK3";

let products = [];
let categories = [];
let category = "Todos";
let cart = {};
const CART_KEY = 'm10_cart_v1';
try { cart = JSON.parse(localStorage.getItem(CART_KEY) || '{}') || {}; } catch { cart = {}; }

const money = value => Number(value || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));

async function dbGet(table, query = "") {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${table}?select=*${query}`, {
    headers: { apikey: SUPABASE_KEY }
  });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(`Supabase (${response.status}): ${message}`);
  }
  return response.json();
}

function productImage(product) {
  if (product.image_url) return product.image_url;
  if (Array.isArray(product.gallery) && product.gallery.length) return product.gallery[0];
  return "";
}

function categoryShowcase() {
  const icons = {
    "Acessórios para celular":"📱","Drones e acessórios":"🚁",
    "Componentes e robótica":"🤖","Informática e PC":"💻",
    "Ferramentas e manutenção":"🛠️","Áudio e vídeo":"🎧",
    "Segurança e automação":"📷","Games e acessórios":"🎮"
  };
  const target = document.getElementById("category-showcase");
  if (!target) return;
  target.innerHTML = categories.map(item => `
    <button class="category-card" data-show-category="${escapeHTML(item.name)}">
      <span class="category-icon">${icons[item.name] || "⚡"}</span>
      <b>${escapeHTML(item.name)}</b>
    </button>`).join("");
  target.querySelectorAll("[data-show-category]").forEach(button =>
    button.addEventListener("click", () => {
      setCat(button.dataset.showCategory);
      document.getElementById("catalogo").scrollIntoView({behavior:"smooth"});
    })
  );
}

function filters() {
  const names = ["Todos", ...categories.map(item => item.name)];
  document.getElementById("filters").innerHTML = names.map(name =>
    `<button class="filter ${category === name ? "active" : ""}" data-category="${escapeHTML(name)}">${escapeHTML(name)}</button>`
  ).join("");
  document.querySelectorAll("#filters [data-category]").forEach(button => {
    button.addEventListener("click", () => setCat(button.dataset.category));
  });
}

function render() {
  const query = document.getElementById("search").value.trim().toLocaleLowerCase("pt-BR");
  const list = products.filter(product => {
    const categoryName = categories.find(item => item.id === product.category_id)?.name || "";
    return (category === "Todos" || categoryName === category) &&
      `${product.name} ${categoryName} ${product.short_description || ""}`.toLocaleLowerCase("pt-BR").includes(query);
  });
  const target = document.getElementById("products");
  if (!list.length) {
    target.innerHTML = `<div class="empty">${products.length ? "Nenhum produto encontrado com essa busca." : "Nosso catálogo está sendo preparado. Em breve, os produtos cadastrados aparecerão aqui."}</div>`;
    return;
  }
  target.innerHTML = list.map(product => {
    const name = escapeHTML(product.name);
    const cat = escapeHTML(categories.find(item => item.id === product.category_id)?.name || "Produtos");
    const image = productImage(product);
    return `<article class="product" data-open="${product.id}">
      <div class="photo">${image ? `<img loading="lazy" src="${escapeHTML(image)}" alt="${name}">` : '<span>Imagem em breve</span>'}</div>
      <div class="info"><div class="cat">${cat}</div><h3>${name}</h3>
      <div class="price">${money(product.price)}</div><div class="note" style="color:#16834a;font-weight:700">🚚 FRETE GRÁTIS</div>
      ${Number(product.compare_at_price) > Number(product.price) ? `<div class="note"><s>${money(product.compare_at_price)}</s> <b style="color:#ee4d2d">OFERTA</b></div>` : ""}
      <div class="note">${Number(product.stock_quantity) > 0 ? "Disponível" : "Consulte disponibilidade"}</div>
      <div class="actions"><button class="add" data-add="${product.id}">ADICIONAR</button><button class="view" data-view="${product.id}">VER</button></div></div>
    </article>`;
  }).join("");
  target.querySelectorAll("[data-open]").forEach(el => el.addEventListener("click", () => { location.href = "produto.html?id=" + encodeURIComponent(el.dataset.open); }));
  target.querySelectorAll("[data-add]").forEach(el => el.addEventListener("click", event => { event.stopPropagation(); add(el.dataset.add); }));
  target.querySelectorAll("[data-view]").forEach(el => el.addEventListener("click", event => { event.stopPropagation(); location.href = "produto.html?id=" + encodeURIComponent(el.dataset.view); }));
}

function setCat(name) { category = name; filters(); render(); }

function add(id) {
  const product = products.find(item => item.id === id);
  if (!product) return;
  if (Number(product.stock_quantity) <= 0) {
    alert("Este produto está sem disponibilidade cadastrada no momento.");
    return;
  }
  const current = cart[id] || 0;
  if (current >= Number(product.stock_quantity)) {
    alert("Quantidade máxima disponível atingida.");
    return;
  }
  cart[id] = current + 1;
  updateCart();
  document.getElementById("drawer").classList.add("open");
}

function qty(id, amount) {
  const product = products.find(item => item.id === id);
  if (!product) return;
  const next = (cart[id] || 0) + amount;
  if (next <= 0) delete cart[id];
  else if (next <= Number(product.stock_quantity)) cart[id] = next;
  updateCart();
}

function updateCart() {
  try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch {}
  const count = Object.values(cart).reduce((sum, quantity) => sum + quantity, 0);
  let total = 0;
  document.getElementById("count").textContent = count;
  document.getElementById("drawer-items").innerHTML = Object.entries(cart).map(([id, quantity]) => {
    const product = products.find(item => item.id === id);
    if (!product) return "";
    total += Number(product.price) * quantity;
    const image = productImage(product);
    return `<div class="cartrow">${image ? `<img src="${escapeHTML(image)}" alt="">` : ""}
      <div style="flex:1"><b>${escapeHTML(product.name)}</b><br>${money(product.price)}<br>
      <button data-qty="${id}" data-amount="-1">−</button> ${quantity} <button data-qty="${id}" data-amount="1">+</button></div></div>`;
  }).join("") || "<p>Seu carrinho está vazio.</p>";
  document.getElementById("drawer-items").querySelectorAll("[data-qty]").forEach(button =>
    button.addEventListener("click", () => qty(button.dataset.qty, Number(button.dataset.amount)))
  );
  document.getElementById("total").textContent = money(total);
  const start=document.querySelector(".checkout-start"); if(start) start.disabled=count===0;
}

function detail(id) {
  const product = products.find(item => item.id === id);
  if (!product) return;
  const categoryName = categories.find(item => item.id === product.category_id)?.name || "Produtos";
  const image = productImage(product);
  document.getElementById("detail-content").innerHTML = `
    <div class="modalhead"><b>${escapeHTML(product.name)}</b><button class="close" onclick="closeDetail()">×</button></div>
    <div class="detail">${image ? `<img src="${escapeHTML(image)}" alt="${escapeHTML(product.name)}">` : '<div class="photo">Imagem em breve</div>'}
    <div><div class="cat">${escapeHTML(categoryName)}</div><h2>${escapeHTML(product.name)}</h2>
    <div class="price">${money(product.price)}</div><div class="note" style="color:#16834a;font-weight:700">🚚 FRETE GRÁTIS</div><p>${escapeHTML(product.description || product.short_description || "Mais informações em breve.")}</p>
    <p>${Number(product.stock_quantity) > 0 ? `Estoque informado: ${Number(product.stock_quantity)} unidade(s).` : "Disponibilidade a confirmar."}</p>
    <button class="primary" id="detail-add" ${Number(product.stock_quantity) <= 0 ? "disabled" : ""}>ADICIONAR AO CARRINHO</button></div></div>`;
  document.getElementById("detail-add").addEventListener("click", () => { add(product.id); closeDetail(); });
  document.getElementById("modalbg").classList.add("show");
}

function closeDetail() { document.getElementById("modalbg").classList.remove("show"); }
function toggleCart() { document.getElementById("drawer").classList.toggle("open"); }

async function initStore() {
  const target = document.getElementById("products");
  target.innerHTML = '<div class="empty">Carregando catálogo...</div>';
  try {
    const [categoryRows, productRows] = await Promise.all([
      dbGet("m10_categories", "&is_active=eq.true&order=sort_order.asc"),
      dbGet("m10_products", "&is_active=eq.true&order=created_at.desc")
    ]);
    categories = categoryRows;
    products = productRows;
    Object.keys(cart).forEach(id => { const p=products.find(item=>item.id===id); if(!p || Number(p.stock_quantity)<=0) delete cart[id]; else cart[id]=Math.min(Math.max(0,Number(cart[id])||0),Number(p.stock_quantity)); if(!cart[id]) delete cart[id]; });
    updateCart();
    categoryShowcase();
    filters();
    render();
    if(new URLSearchParams(location.search).get('checkout')==='1') setTimeout(beginCheckout,250);
  } catch (error) {
    console.error(error);
    target.innerHTML = '<div class="empty">Não foi possível carregar o catálogo agora. Atualize a página em instantes.</div>';
  }
}

document.getElementById("search").addEventListener("input", render);
document.getElementById("modalbg").addEventListener("click", event => { if (event.target.id === "modalbg") closeDetail(); });
filters();
updateCart();
initHeroCarousel();
initStore();

const apiHeaders = token => ({apikey:SUPABASE_KEY,Authorization:"Bearer "+token,"Content-Type":"application/json"});
function beginCheckout(){ if(!Object.keys(cart).length){alert("Adicione produtos ao carrinho.");return;} const token=sessionStorage.getItem("m10_access_token"); if(!token){location.href="conta.html?next=checkout";return;} showCheckout(token); }
async function showCheckout(token){
 const box=document.getElementById("checkout-content"); box.innerHTML="<div class=\"modalhead\"><b>Finalizar compra</b><button class=\"close\" onclick=\"closeCheckout()\">×</button></div><p>Carregando...</p>"; document.getElementById("checkoutbg").classList.add("show");
 try{
  const rr=await Promise.all([fetch(SUPABASE_URL+"/auth/v1/user",{headers:apiHeaders(token)}),fetch(SUPABASE_URL+"/rest/v1/m10_customer_profiles?select=full_name,phone,email",{headers:apiHeaders(token)}),fetch(SUPABASE_URL+"/rest/v1/m10_customer_addresses?select=*&order=is_default.desc,created_at.desc&limit=1",{headers:apiHeaders(token)})]);
  if(!rr[0].ok)throw Error("Sua sessão expirou. Entre novamente."); const user=await rr[0].json(); const profs=rr[1].ok?await rr[1].json():[]; const profile=profs[0]||{}; const savedAddresses=rr[2].ok?await rr[2].json():[]; const savedAddress=savedAddresses[0]||{};
  const items=Object.entries(cart).map(([id,q])=>{const p=products.find(x=>x.id===id);return p?{product_id:p.id,name:p.name,quantity:q,unit_price:Number(p.price),line_total:Number(p.price)*q,pix_code:p.pix_code||""}:null}).filter(Boolean);
  if(!items.length)throw Error("Carrinho vazio."); const total=items.reduce((s,x)=>s+x.line_total,0);
  box.innerHTML="<div class=\"modalhead\"><b>Endereço de entrega</b><button class=\"close\" onclick=\"closeCheckout()\">×</button></div><form id=\"checkout-form\" class=\"checkout-form\">"+
  field("Nome completo","recipient_name","text",profile.full_name||user.user_metadata?.full_name||"")+field("Telefone","phone","tel",profile.phone||user.user_metadata?.phone||"")+field("E-mail","email","email",((profile.email && /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(String(profile.email)) && !String(profile.email).endsWith("@login.mercado10.invalid")) ? profile.email : (user.user_metadata?.display_email || "")),"readonly")+field("CEP","cep","text",savedAddress.cep||"")+
  field("Rua / Avenida","street","text",savedAddress.street||"","wide")+field("Número","number","text",savedAddress.number||"")+field("Complemento","complement","text",savedAddress.complement||"")+field("Bairro","neighborhood","text",savedAddress.neighborhood||"")+field("Cidade","city","text",savedAddress.city||"")+field("Estado (UF)","state","text",savedAddress.state||"")+field("Ponto de referência","reference","text",savedAddress.reference||"","wide")+
  "<div class=\"wide checkout-total\"><span>Subtotal dos produtos</span><b>"+money(total)+"</b></div><div class=\"wide checkout-total\"><span>Frete</span><b style=\"color:#16834a\">GRÁTIS</b></div><div class=\"wide checkout-total\"><span>Total do pedido</span><b>"+money(total)+"</b></div><div class=\"wide checkout-disclaimer\">🚚 Sua entrega é por nossa conta: frete grátis!</div><button class=\"primary wide\" type=\"submit\">CONFIRMAR ENDEREÇO E GERAR PEDIDO</button></form>";
  document.getElementById("checkout-form").addEventListener("submit",async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const address={recipient_name:f.get("recipient_name"),phone:f.get("phone"),cep:f.get("cep"),street:f.get("street"),number:f.get("number"),complement:f.get("complement"),neighborhood:f.get("neighborhood"),city:f.get("city"),state:String(f.get("state")).toUpperCase(),reference:f.get("reference")};
   const payload={p_items:items.map(x=>({product_id:x.product_id,quantity:x.quantity})),p_shipping_address:address};
   const btn=e.currentTarget.querySelector("button[type=submit]");btn.disabled=true;btn.textContent="CRIANDO PEDIDO...";try{const r=await fetch(SUPABASE_URL+"/rest/v1/rpc/m10_create_order",{method:"POST",headers:apiHeaders(token),body:JSON.stringify(payload)});const d=await r.json().catch(()=>[]);if(!r.ok)throw Error(d.message||d.details||"Não foi possível criar o pedido.");cart={};updateCart();fetch(SUPABASE_URL+"/rest/v1/m10_customer_addresses",{method:"POST",headers:{...apiHeaders(token),Prefer:"return=minimal"},body:JSON.stringify({...address,user_id:user.id,is_default:true,updated_at:new Date().toISOString()})}).catch(()=>{});showPixResult(Array.isArray(d)?d[0]:d);}catch(err){alert(err.message);btn.disabled=false;btn.textContent="CONFIRMAR ENDEREÇO E GERAR PEDIDO";}});
 }catch(err){box.innerHTML="<div class=\"modalhead\"><b>Não foi possível continuar</b><button class=\"close\" onclick=\"closeCheckout()\">×</button></div><p>"+escapeHTML(err.message)+"</p><a class=\"primary\" href=\"conta.html?next=checkout\">ENTRAR NA CONTA</a>";}
}
function field(label,name,type,value,wide){return "<label"+(wide?" class=\"wide\"":"")+">"+label+"<input name=\""+name+"\" type=\""+type+"\" value=\""+escapeHTML(value)+"\" "+(name==="email"?"readonly":"")+" required maxlength=\"160\"></label>";}
function showPixResult(order){const rows=(order.pix_instructions||[]).map((x,i)=>"<section class=\"pix-item\"><b>"+escapeHTML(x.product_name)+"</b><p>Valor de referência: "+money(x.amount)+"</p>"+(x.pix_code?"<textarea readonly id=\"pix-"+i+"\">"+escapeHTML(x.pix_code)+"</textarea><button onclick=\"copyPix("+i+")\">COPIAR CÓDIGO PIX</button>":"<p class=\"pix-missing\">Código PIX não cadastrado para este produto. Fale com o vendedor antes de pagar.</p>")+"</section>").join("");document.getElementById("checkout-content").innerHTML="<div class=\"modalhead\"><b>Pedido #"+order.order_number+"</b><button class=\"close\" onclick=\"closeCheckout()\">×</button></div><div class=\"checkout-success\"><h2>Pedido registrado!</h2><p>Aguardando conferência manual do pagamento.</p><b>Total: "+money(order.total)+"</b></div>"+rows+"<p class=\"checkout-disclaimer\">PIX estático não confirma pagamento automaticamente. O vendedor precisa conferir o recebimento.</p>";}
function copyPix(i){const el=document.getElementById("pix-"+i);if(el){el.select();document.execCommand("copy");alert("Código PIX copiado.");}}
function closeCheckout(){document.getElementById("checkoutbg").classList.remove("show");}

document.getElementById("checkoutbg").addEventListener("click",e=>{if(e.target.id==="checkoutbg")closeCheckout();});