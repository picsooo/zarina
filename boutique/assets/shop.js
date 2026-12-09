/* Zarina — boutique en ligne (catalogue, panier, commande, suivi, pixels) */
(function () {
'use strict';
var Z = window.ZM;
var d = document, $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };
if (!Z || !Z.products) { var g = $('#pgrid'); if (g) g.innerHTML = '<p style="font:italic 22px \'Bodoni Moda\'">La boutique se met à jour, revenez dans un instant.</p>'; return; }
var S = Z.set, P = Z.products, API = Z.api || 'zm-api/';
var CN = {}; Z.cats.forEach(function (c) { CN[c.id] = c.name; });
function h(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function da(n) { return (Math.round(+n || 0)).toLocaleString('fr-FR').replace(/ | /g, ' ') + ' DA'; }
function wa(t) { return 'https://wa.me/' + S.wa + '?text=' + encodeURIComponent('Bonjour Zarina, ' + t); }
function minP(p) { var m = p.price; p.cols.forEach(function (c) { c.sizes.forEach(function (z) { if (z.p && (!m || z.p < m)) m = z.p; }); }); return m; }
function priceTxt(p) { var m = minP(p); return m ? (m < p.price ? 'dès ' : '') + da(m) : 'Prix sur demande'; }
function stock(p) { var n = 0; p.cols.forEach(function (c) { c.sizes.forEach(function (z) { n += +z.st; }); }); return n; }
function numSizes(p) { var s = {}; p.cols.forEach(function (c) { c.sizes.forEach(function (z) { if (+z.st > 0 && /^\d+$/.test(z.s)) s[z.s] = 1; }); }); return Object.keys(s).map(Number).sort(function (a, b) { return a - b; }); }
function poster(p) { return (p.cols[0] && p.cols[0].imgs[0]) || ''; }
function media(p) { return p.v ? '<video class="lv" muted loop playsinline preload="none"' + (poster(p) ? ' poster="' + h(poster(p)) + '"' : '') + ' data-src="' + h(p.v) + '"></video>' : '<img loading="lazy" src="' + h(poster(p)) + '" alt="' + h(p.n) + '">'; }

// ---------------------------------------------------------------- mesure d'audience & pixels
var qs = new URLSearchParams(location.search), ss = {};
try { ss = JSON.parse(sessionStorage.zmCtx || '{}'); } catch (e) {}
['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'ttclid', 'fbclid'].forEach(function (k) { if (qs.get(k)) ss[k] = qs.get(k).slice(0, 200); });
if (!ss.src) {
  var r = d.referrer, src = 'direct', u = (ss.utm_source || '').toLowerCase();
  if (u) src = /fb|facebook|meta/.test(u) ? 'facebook' : /ig|insta/.test(u) ? 'instagram' : /tiktok|tt/.test(u) ? 'tiktok' : /google/.test(u) ? 'google' : /whats/.test(u) ? 'whatsapp' : u.replace(/[^a-z0-9]/g, '').slice(0, 20) || 'autre';
  else if (ss.fbclid) src = 'facebook'; else if (ss.ttclid) src = 'tiktok';
  else if (r && r.indexOf(location.host) < 0) src = /facebook|fb\./.test(r) ? 'facebook' : /instagram/.test(r) ? 'instagram' : /tiktok/.test(r) ? 'tiktok' : /google\./.test(r) ? 'google' : /whatsapp|wa\.me/.test(r) ? 'whatsapp' : /snapchat/.test(r) ? 'snapchat' : /youtube/.test(r) ? 'youtube' : 'autre';
  ss.src = src;
}
if (!ss.sid) ss.sid = Math.random().toString(36).slice(2) + Date.now().toString(36);
try { sessionStorage.zmCtx = JSON.stringify(ss); } catch (e) {}
function track(e, pid) { try { var b = JSON.stringify({ e: e, sid: ss.sid, src: ss.src, pid: pid || '' }); if (navigator.sendBeacon) navigator.sendBeacon(API + 'track.php', new Blob([b], { type: 'application/json' })); else fetch(API + 'track.php', { method: 'POST', body: b, keepalive: true }); } catch (x) {} }
track('pv');
var X = Z.px || {};
if (X.meta) {
  !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, d, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  fbq('init', X.meta); fbq('track', 'PageView');
}
if (X.tiktok) {
  !function (w, d, t) { w.TiktokAnalyticsObject = t; var ttq = w[t] = w[t] || []; ttq.methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie', 'holdConsent', 'revokeConsent', 'grantConsent']; ttq.setAndDefer = function (t, e) { t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))); }; }; for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]); ttq.instance = function (t) { for (var e = ttq._i[t] || [], n = 0; n < ttq.methods.length; n++) ttq.setAndDefer(e, ttq.methods[n]); return e; }; ttq.load = function (e, n) { var r = 'https://analytics.tiktok.com/i18n/pixel/events.js'; ttq._i = ttq._i || {}; ttq._i[e] = []; ttq._i[e]._u = r; ttq._t = ttq._t || {}; ttq._t[e] = +new Date(); ttq._o = ttq._o || {}; ttq._o[e] = n || {}; var o = d.createElement('script'); o.type = 'text/javascript'; o.async = !0; o.src = r + '?sdkid=' + e + '&lib=' + t; var a = d.getElementsByTagName('script')[0]; a.parentNode.insertBefore(o, a); }; }(window, d, 'ttq');
  ttq.load(X.tiktok); ttq.page();
}
if (X.ga4) {
  var gs = d.createElement('script'); gs.async = true; gs.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(X.ga4); d.head.appendChild(gs);
  window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); }; gtag('js', new Date()); gtag('config', X.ga4);
}
function px(ev, data, id) {
  var contents = (data.items || []).map(function (i) { return { content_id: i.id, quantity: i.q, price: i.p }; });
  var v = { value: data.value || 0, currency: 'DZD' };
  try { if (window.fbq) fbq('track', ev, Object.assign({ content_ids: contents.map(function (c) { return c.content_id; }), content_type: 'product', contents: contents.map(function (c) { return { id: c.content_id, quantity: c.quantity }; }) }, v), id ? { eventID: id } : {}); } catch (e) {}
  try { if (window.ttq) ttq.track(ev === 'Purchase' ? 'PlaceAnOrder' : ev, Object.assign({ contents: contents, content_type: 'product' }, v), id ? { event_id: id } : {}); } catch (e) {}
  try { if (window.gtag) gtag('event', { ViewContent: 'view_item', AddToCart: 'add_to_cart', InitiateCheckout: 'begin_checkout', Purchase: 'purchase' }[ev], Object.assign({ items: contents.map(function (c) { return { item_id: c.content_id, quantity: c.quantity, price: c.price }; }) }, v, id ? { transaction_id: id } : {})); } catch (e) {}
}
function cookie(n) { var m = d.cookie.match('(^|;)\\s*' + n + '=([^;]*)'); return m ? decodeURIComponent(m[2]) : ''; }

// ---------------------------------------------------------------- coordonnées
$$('[data-wa]').forEach(function (a) { a.href = 'https://wa.me/' + S.wa; });
$$('[data-tel]').forEach(function (a) { a.href = 'tel:' + S.tel.replace(/\s/g, ''); a.textContent = S.tel; });
if ($('#waNum')) $('#waNum').textContent = '0' + S.wa.slice(3).replace(/(\d{3})(\d{2})(\d{2})(\d{2})/, '$1 $2 $3 $4');

// ---------------------------------------------------------------- animations
var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }); }, { threshold: .1 });
function obs() { $$('.rv:not(.in)').forEach(function (el) { io.observe(el); }); }
var vio = new IntersectionObserver(function (es) { es.forEach(function (x) { var v = x.target; if (x.isIntersecting) { if (!v.src && v.dataset.src) v.src = v.dataset.src; var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); }); }, { threshold: .35 });
function vids(root) { $$('video.lv', root).forEach(function (v) { if (!v._o) { v._o = 1; vio.observe(v); } }); }
var hd = $('#hd'); addEventListener('scroll', function () { hd.classList.toggle('sc', scrollY > 200); }, { passive: true });

// lookbook
var looks = P.filter(function (p) { return p.v; }).slice(0, 8);
var tr = $('#track');
if (looks.length) tr.insertAdjacentHTML('beforeend', looks.map(function (p, i) { return '<div class="look" data-id="' + h(p.id) + '"><span class="num">Look ' + (i < 9 ? '0' : '') + (i + 1) + '</span><div class="ph wm">' + media(p) + '</div><div class="cap"><h3>' + h(p.n) + '</h3></div></div>'; }).join(''));
else $('#lookbook').style.display = 'none';
var lb = $('#lookbook');
function hs() { if (innerWidth <= 980) return; var r = lb.getBoundingClientRect(), max = tr.scrollWidth - innerWidth + 80, pr = Math.min(1, Math.max(0, -r.top / (lb.offsetHeight - innerHeight))); tr.style.transform = 'translateX(' + (-pr * max) + 'px)'; }
addEventListener('scroll', hs, { passive: true }); hs();

// sommaire
// (catégories, images et ordre viennent de l'admin)
var RN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'], rw = $('.som .rows');
if (rw) {
  var live = Z.cats.filter(function (c) { return P.some(function (p) { return p.c === c.id; }); }), gtr = $('.row[data-f="gt"]', rw), hasGt = P.some(function (p) { return p.gt; });
  rw.innerHTML = live.map(function (c, i) { var n = P.filter(function (p) { return p.c === c.id; }).length; return '<div class="row" data-f="' + h(c.id) + '"' + (c.img ? ' data-ci="' + h(c.img) + '"' : '') + '><span class="no">' + (RN[i] || i + 1) + '.</span><h3>' + h(c.name) + '</h3><span class="ct">' + n + ' pièce' + (n > 1 ? 's' : '') + '</span><span class="ar">→</span></div>'; }).join('');
  if (gtr && hasGt) { $('.no', gtr).textContent = (RN[live.length] || live.length + 1) + '.'; rw.appendChild(gtr); }
}

// collection
var flt = $('#flt'), pg = $('#pgrid');
flt.innerHTML = '<button class="on" data-c="all">Tout</button>' + Z.cats.filter(function (c) { return P.some(function (p) { return p.c === c.id; }); }).map(function (c) { return '<button data-c="' + h(c.id) + '">' + h(c.name) + '</button>'; }).join('') + (P.some(function (p) { return p.v; }) ? '<button data-c="video">En vidéo</button>' : '');
function render(c) {
  pg.innerHTML = P.filter(function (p) { return c === 'all' || p.c === c || (c === 'video' && p.v); }).map(function (p, i) {
    var z = numSizes(p), out = !stock(p);
    return '<article class="pc rv' + (out ? ' out' : '') + '" data-id="' + h(p.id) + '"><div class="ph wm">' + (out ? '<span class="badge">Épuisé</span>' : p.t ? '<span class="badge">' + h(p.t) + '</span>' : '') + (p.v ? '<span class="vb">Vidéo</span>' : '') + media(p) + '</div><div class="cap"><span class="i">' + (i < 9 ? '0' : '') + (i + 1) + '</span><h3>' + h(p.n) + '</h3><span class="pr">' + (p.old ? '<s>' + da(p.old) + '</s> ' : '') + priceTxt(p) + (z.length ? ' · ' + z[0] + (z.length > 1 ? '—' + z[z.length - 1] : '') : '') + '</span>' + (p.cols.length > 1 ? '<span class="dots">' + p.cols.map(function (c) { return '<i style="background:' + h(c.hex || '#ccc') + '"></i>'; }).join('') + '</span>' : '') + '<span class="go">Voir &amp; commander →</span></div></article>';
  }).join(''); obs(); vids(pg);
}
render('all');
function setF(c) { $$('#flt button').forEach(function (x) { x.classList.toggle('on', x.dataset.c === c); }); render(c); }
flt.onclick = function (e) { var b = e.target.closest('button'); if (b) setF(b.dataset.c); };
var fl = $('#float'), fi = $('#fimg');
$$('.row').forEach(function (r) {
  var p = P.filter(function (x) { return r.dataset.f === 'gt' ? x.gt : x.c === r.dataset.f; })[0];
  var ci = r.dataset.ci || (p && poster(p)); r.onmouseenter = function () { if (ci) { fi.src = ci; fl.classList.add('on'); } }; r.onmouseleave = function () { fl.classList.remove('on'); };
  r.onclick = function () { var f = r.dataset.f; fl.classList.remove('on'); if (f === 'gt') { $('#tailles').scrollIntoView({ behavior: 'smooth' }); return; } setF(f); $('#shop').scrollIntoView({ behavior: 'smooth' }); };
});

// tailles
var si = $('#si'), sv = $('#sv'), st = $('#stage'), last = '';
function upd() {
  var v = +si.value; sv.textContent = v; $('#gtwa').href = wa('je cherche une pièce en taille ' + v);
  var m = P.filter(function (p) { return numSizes(p).indexOf(v) > -1; }); m.sort(function (a, b) { return (b.gt ? 2 : 0) + (b.v ? 1 : 0) - (a.gt ? 2 : 0) - (a.v ? 1 : 0); }); m = m.slice(0, 2);
  var key = m.map(function (p) { return p.id; }).join(); if (key === last) { $$('.t', st).forEach(function (t) { t.textContent = v; }); return; } last = key;
  st.innerHTML = m.length ? m.map(function (p) { return '<div class="ph wm" data-id="' + h(p.id) + '">' + media(p) + '<div class="lbl"><span>' + h(p.n) + '</span><b class="t">' + v + '</b></div></div>'; }).join('') : '<div class="empty">Taille ' + v + ' : écrivez-nous, on vous trouve votre modèle.</div>'; vids(st);
}
si.oninput = upd; upd();

// ---------------------------------------------------------------- fiche produit
var cur = null, ci = 0, sel = null, m = $('#mod');
d.addEventListener('click', function (e) { var c = e.target.closest('[data-id]'); if (!c || e.target.closest('.mod,.drawer')) return; var p = P.filter(function (x) { return x.id === c.dataset.id; })[0]; if (p) openM(p); });
function showC(i) {
  ci = i; sel = null; var c = cur.cols[i]; $('#mcn').textContent = c.n;
  $$('#msw button').forEach(function (b, k) { b.classList.toggle('on', k === i); });
  var img = c.imgs[0] || poster(cur);
  $('#mmed').innerHTML = (cur.v && (i === 0 || img === poster(cur))) ? '<video class="lv" muted loop playsinline autoplay' + (img ? ' poster="' + h(img) + '"' : '') + ' src="' + h(cur.v) + '"></video>' : '<img src="' + h(img) + '" alt="">';
  $('#mthumbs').innerHTML = c.imgs.length > 1 ? c.imgs.map(function (u, k) { return '<button data-u="' + h(u) + '"' + (k ? '' : ' class="on"') + '><img src="' + h(u) + '" alt=""></button>'; }).join('') : '';
  var avail = c.sizes.filter(function (z) { return +z.st > 0; });
  $('#msz').innerHTML = c.sizes.length ? c.sizes.map(function (z, k) { return '<button data-k="' + k + '" class="' + (+z.st > 0 ? '' : 'na') + (z.s.length > 3 ? ' w' : '') + '">' + h(z.s) + '</button>'; }).join('') : '<button class="na w">Sur demande</button>';
  if (avail.length === 1) { sel = c.sizes.indexOf(avail[0]); $('#msz').children[sel].classList.add('on'); }
  upBuy();
}
function upBuy() {
  var c = cur.cols[ci], z = sel != null ? c.sizes[sel] : null, pr = z && z.p ? z.p : cur.price, out = !c.sizes.some(function (x) { return +x.st > 0; });
  $('#mprice').innerHTML = (cur.old ? '<s style="color:var(--mut);font-size:15px">' + da(cur.old) + '</s> ' : '') + (pr ? da(pr) : 'Prix sur demande');
  var b = $('#madd'), info = $('#mst');
  if (!pr) { b.textContent = 'Demander le prix sur WhatsApp'; b.dataset.m = 'wa'; info.textContent = 'Le prix de ce modèle est communiqué par message.'; }
  else if (out) { b.textContent = 'Épuisé — prévenez-moi'; b.dataset.m = 'wa'; info.textContent = 'Ce coloris est épuisé. Écrivez-nous pour le prochain arrivage.'; }
  else { b.innerHTML = 'Ajouter au panier <i>→</i>'; b.dataset.m = 'add'; info.textContent = z ? (+z.st <= 2 ? 'Plus que ' + z.st + ' pièce' + (z.st > 1 ? 's' : '') + ' dans cette taille' : 'En stock') : 'Choisissez votre taille'; }
  $('#mwa').href = wa('je suis intéressée par « ' + cur.n + ' » (' + c.n + (z ? ', taille ' + z.s : '') + ').');
}
function openM(p) {
  cur = p; $('#mname').textContent = p.n; $('#mdesc').textContent = p.d || ''; $('#mcat').innerHTML = '<b>' + h(CN[p.c] || '') + '</b>';
  $('#msw').innerHTML = p.cols.map(function (c) { return '<button><i style="background:' + h(c.hex || '#ccc') + '"></i>' + h(c.n) + '</button>'; }).join('');
  showC(0); m.classList.add('on'); d.body.classList.add('lock');
  track('view', p.id); px('ViewContent', { items: [{ id: p.id, q: 1, p: minP(p) }], value: minP(p) });
}
$('#msw').onclick = function (e) { var b = e.target.closest('button'); if (b) showC([].indexOf.call(this.children, b)); };
$('#mthumbs').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; $$('button', this).forEach(function (x) { x.classList.toggle('on', x === b); }); $('#mmed').innerHTML = '<img src="' + h(b.dataset.u) + '" alt="">'; };
$('#msz').onclick = function (e) { var b = e.target.closest('button'); if (!b || b.classList.contains('na')) return; $$('button', this).forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on'); sel = +b.dataset.k; upBuy(); };
$('#madd').onclick = function () {
  if (this.dataset.m === 'wa') { open($('#mwa').href, '_blank'); return; }
  if (sel == null) { $('#msz').classList.add('shake'); setTimeout(function () { $('#msz').classList.remove('shake'); }, 500); $('#mst').textContent = 'Choisissez d\'abord votre taille'; return; }
  var c = cur.cols[ci], z = c.sizes[sel];
  addCart({ ref: z.ref, id: cur.id, n: cur.n, c: c.n, s: z.s, p: z.p || cur.price, img: c.imgs[0] || poster(cur), max: +z.st });
  closeM(); openCart();
};
window.closeM = function () { m.classList.remove('on'); $('#mmed').innerHTML = ''; d.body.classList.remove('lock'); };
m.onclick = function (e) { if (e.target === m) closeM(); };

// ---------------------------------------------------------------- panier
var CART = [];
try { CART = JSON.parse(localStorage.zmCart || '[]'); } catch (e) {}
// on revalide le panier avec le stock du jour
var REF = {}; P.forEach(function (p) { p.cols.forEach(function (c) { c.sizes.forEach(function (z) { REF[z.ref] = { st: +z.st, p: z.p || p.price }; }); }); });
CART = CART.filter(function (i) { var r = REF[i.ref]; if (!r || r.st < 1 || !r.p) return false; i.p = r.p; i.max = r.st; i.q = Math.min(i.q, r.st); return true; });
function save() { try { localStorage.zmCart = JSON.stringify(CART); } catch (e) {} var n = CART.reduce(function (a, i) { return a + i.q; }, 0); $$('.cn').forEach(function (e) { e.textContent = n; e.classList.toggle('z', !n); }); }
function sub() { return CART.reduce(function (a, i) { return a + i.p * i.q; }, 0); }
function addCart(it) {
  var ex = CART.filter(function (i) { return i.ref === it.ref; })[0];
  if (ex) ex.q = Math.min(ex.q + 1, it.max); else CART.push(Object.assign({ q: 1 }, it));
  save(); track('cart', it.id); px('AddToCart', { items: [{ id: it.id, q: 1, p: it.p }], value: it.p });
}
var dr = $('#cart');
function openCart() { drawCart(); dr.classList.add('on'); d.body.classList.add('lock'); }
function closeCart() { dr.classList.remove('on'); d.body.classList.remove('lock'); }
$$('[data-cart]').forEach(function (b) { b.onclick = function (e) { e.preventDefault(); openCart(); }; });
dr.onclick = function (e) { if (e.target === dr || e.target.closest('.dx')) closeCart(); };
var CO = { mode: '', coupon: null, step: 'cart' };
function drawCart() {
  var b = $('.dbody', dr);
  if (!CART.length) { b.innerHTML = '<div class="dempty"><p>Votre panier est vide.</p><button class="btn" data-go>Voir la collection <i>→</i></button></div>'; $('[data-go]', b).onclick = function () { closeCart(); $('#shop').scrollIntoView({ behavior: 'smooth' }); }; return; }
  if (CO.step === 'form') return drawForm();
  b.innerHTML = '<div class="lines">' + CART.map(function (i, k) { return '<div class="ln"><img src="' + h(i.img) + '" alt=""><div><b>' + h(i.n) + '</b><span>' + h(i.c) + ' · taille ' + h(i.s) + '</span><div class="qty"><button data-k="' + k + '" data-d="-1">−</button><em>' + i.q + '</em><button data-k="' + k + '" data-d="1"' + (i.q >= i.max ? ' disabled' : '') + '>+</button></div></div><div class="r"><b>' + da(i.p * i.q) + '</b><button class="rm" data-rm="' + k + '">Retirer</button></div></div>'; }).join('') + '</div>' +
    '<div class="tot"><span>Sous-total</span><b>' + da(sub()) + '</b></div><p class="note">Livraison calculée à l\'étape suivante · paiement à la livraison</p><button class="btn full" id="toForm">Commander <i>→</i></button>';
  $$('[data-d]', b).forEach(function (x) { x.onclick = function () { var i = CART[+x.dataset.k]; i.q = Math.max(1, Math.min(i.max, i.q + +x.dataset.d)); save(); drawCart(); }; });
  $$('[data-rm]', b).forEach(function (x) { x.onclick = function () { CART.splice(+x.dataset.rm, 1); save(); drawCart(); }; });
  $('#toForm').onclick = function () { CO.step = 'form'; drawCart(); track('checkout'); px('InitiateCheckout', { items: CART.map(function (i) { return { id: i.id, q: i.q, p: i.p }; }), value: sub() }); };
}
var F = {};
try { F = JSON.parse(localStorage.zmForm || '{}'); } catch (e) {}
function drawForm() {
  var b = $('.dbody', dr), ws = Object.keys(Z.ship).sort(function (a, c) { return a - c; });
  b.innerHTML = '<button class="back" id="back">← Panier</button><form id="cof" novalidate>' +
    '<label>Nom et prénom<input name="name" autocomplete="name" required value="' + h(F.name || '') + '"></label>' +
    '<label>Téléphone<input name="tel" type="tel" inputmode="tel" autocomplete="tel" placeholder="06 61 23 45 67" required value="' + h(F.tel || '') + '"></label>' +
    '<label>Wilaya<select name="wilaya" required><option value="">Choisir…</option>' + ws.map(function (w) { return '<option value="' + w + '"' + (+F.wilaya === +w ? ' selected' : '') + '>' + w + ' — ' + h(Z.ship[w][0]) + '</option>'; }).join('') + '</select></label>' +
    '<div class="modes" id="modes"></div>' +
    '<label id="lcom">Commune<input name="commune" list="coms" autocomplete="off" value="' + h(F.commune || '') + '"><datalist id="coms"></datalist></label>' +
    '<label id="ladr">Adresse<input name="addr" autocomplete="street-address" placeholder="Rue, cité, bâtiment…" value="' + h(F.addr || '') + '"></label>' +
    '<details class="more"><summary>Code promo · note · 2e numéro</summary><div class="cp"><input id="cpi" placeholder="Code promo" value="' + h(CO.coupon ? CO.coupon.code : '') + '"><button type="button" id="cpb">Appliquer</button></div><p id="cpm" class="msg"></p>' +
    '<label>Deuxième téléphone (facultatif)<input name="tel2" type="tel" value="' + h(F.tel2 || '') + '"></label><label>Note pour Zarina<textarea name="note" rows="2"></textarea></label></details>' +
    '<input name="website" tabindex="-1" autocomplete="off" class="hp" aria-hidden="true">' +
    (S.pay.length > 1 ? '<div class="pay"><label class="rd"><input type="radio" name="pay" value="cod" checked> Paiement à la livraison</label><label class="rd"><input type="radio" name="pay" value="bm"> BaridiMob / CCP</label><p class="msg" id="bmi" hidden>' + h(S.bm) + '</p></div>' : '') +
    '<div class="sum" id="sum"></div><p class="msg err" id="err"></p><button class="btn full" id="send">Valider la commande <i>→</i></button><p class="note">Nous vous appelons pour confirmer avant l\'envoi.</p></form>';
  var f = $('#cof');
  $('#back').onclick = function () { CO.step = 'cart'; drawCart(); };
  function modes() {
    var w = Z.ship[f.wilaya.value], hm = '';
    if (w) { if (w[1] != null) hm += '<label class="rd"><input type="radio" name="mode" value="home"> À domicile <b>' + da(w[1]) + '</b>' + (w[3] ? '<small>' + h(w[3]) + '</small>' : '') + '</label>'; if (w[2] != null) hm += '<label class="rd"><input type="radio" name="mode" value="desk"> Au bureau du livreur <b>' + da(w[2]) + '</b></label>'; }
    $('#modes').innerHTML = hm || '<p class="msg">Choisissez votre wilaya pour voir les frais de livraison.</p>';
    var r = f.querySelector('input[name=mode][value="' + CO.mode + '"]') || f.querySelector('input[name=mode]'); if (r && f.wilaya.value) { r.checked = true; CO.mode = r.value; } else CO.mode = '';
    $$('input[name=mode]', f).forEach(function (x) { x.onchange = function () { CO.mode = x.value; vis(); sum(); }; });
    vis(); sum();
  }
  function vis() { $('#ladr').style.display = CO.mode === 'home' ? '' : 'none'; }
  function coms() { var w = f.wilaya.value; $('#coms').innerHTML = ''; if (!w) return; fetch(API + 'communes.php?w=' + w).then(function (r) { return r.json(); }).then(function (j) { $('#coms').innerHTML = (j.communes || []).map(function (c) { return '<option value="' + h(c) + '">'; }).join(''); }).catch(function () {}); }
  function ship() { var w = Z.ship[f.wilaya.value]; if (!CO.mode || !w) return 0; if (CO.coupon && CO.coupon.free_ship) return 0; if (S.freeFrom && sub() >= S.freeFrom) return 0; return +(CO.mode === 'home' ? w[1] : w[2]) || 0; }
  function sum() { var s = sub(), dsc = CO.coupon ? CO.coupon.discount : 0, sh = ship(); $('#sum').innerHTML = '<div><span>Articles (' + CART.reduce(function (a, i) { return a + i.q; }, 0) + ')</span><b>' + da(s) + '</b></div>' + (dsc ? '<div><span>Remise ' + h(CO.coupon.code) + '</span><b>−' + da(dsc) + '</b></div>' : '') + '<div><span>Livraison</span><b>' + (CO.mode ? (sh ? da(sh) : 'Offerte') : '—') + '</b></div><div class="t"><span>Total</span><b>' + da(Math.max(0, s - dsc) + sh) + '</b></div>' + (S.freeFrom && s < S.freeFrom && CO.mode ? '<p class="note">Livraison offerte dès ' + da(S.freeFrom) + '</p>' : ''); }
  f.wilaya.onchange = function () { CO.mode = ''; modes(); coms(); };
  $$('input[name=pay]', f).forEach(function (x) { x.onchange = function () { $('#bmi').hidden = x.value !== 'bm' || !x.checked; }; });
  $('#cpb').onclick = function () {
    var code = $('#cpi').value.trim(); if (!code) return;
    post({ action: 'coupon', code: code, subtotal: sub() }).then(function (j) { CO.coupon = j; $('#cpm').className = 'msg ok'; $('#cpm').textContent = 'Code ' + j.code + ' appliqué' + (j.discount ? ' : −' + da(j.discount) : '') + (j.free_ship ? ' · livraison offerte' : ''); sum(); })
      .catch(function (e) { CO.coupon = null; $('#cpm').className = 'msg err'; $('#cpm').textContent = e.message; sum(); });
  };
  modes(); coms();
  f.onsubmit = function (e) {
    e.preventDefault();
    var fd = { name: f.name.value.trim(), tel: f.tel.value.replace(/\D/g, '').replace(/^213/, '0'), tel2: f.tel2.value, wilaya: f.wilaya.value, commune: f.commune.value.trim(), addr: f.addr.value.trim(), note: f.note.value.trim(), website: f.website.value, mode: CO.mode, pay: (f.querySelector('input[name=pay]:checked') || {}).value || 'cod' };
    var err = !fd.name ? 'Indiquez votre nom' : !/^0[5-7]\d{8}$/.test(fd.tel) ? 'Numéro de téléphone invalide (ex. 0661 23 45 67)' : !fd.wilaya ? 'Choisissez votre wilaya' : !fd.mode ? 'Choisissez le mode de livraison' : !fd.commune ? 'Indiquez votre commune' : fd.mode === 'home' && !fd.addr ? 'Indiquez votre adresse' : '';
    if (err) { $('#err').textContent = err; return; }
    F = { name: fd.name, tel: fd.tel, tel2: fd.tel2, wilaya: fd.wilaya, commune: fd.commune, addr: fd.addr }; try { localStorage.zmForm = JSON.stringify(F); } catch (x) {}
    $('#err').textContent = ''; var bt = $('#send'); bt.disabled = true; bt.textContent = 'Envoi…';
    var ctx = { src: ss.src, url: location.href.split('#')[0], fbp: cookie('_fbp'), fbc: cookie('_fbc') || (ss.fbclid ? 'fb.1.' + Date.now() + '.' + ss.fbclid : ''), ttclid: ss.ttclid || '', ttp: cookie('_ttp') };
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].forEach(function (k) { if (ss[k]) ctx[k] = ss[k]; });
    post(Object.assign(fd, { coupon: CO.coupon ? CO.coupon.code : '', items: CART.map(function (i) { return { ref: i.ref, q: i.q }; }), ctx: ctx })).then(function (j) {
      px('Purchase', { items: j.items, value: j.total }, j.num);
      CART = []; save(); CO = { mode: '', coupon: null, step: 'cart' };
      $('.dbody', dr).innerHTML = '<div class="done"><span class="ck">✓</span><h3>Merci ' + h(fd.name.split(' ')[0]) + ' !</h3><p>Votre commande <b>' + h(j.num) + '</b> est enregistrée.<br>Total : <b>' + da(j.total) + '</b></p><p>' + h(S.confirm || 'Nous vous appelons très vite pour confirmer la livraison.') + '</p>' + (fd.pay === 'bm' ? '<p class="msg">' + h(S.bm) + '</p>' : '') + '<a class="btn" target="_blank" href="' + wa('je viens de passer la commande ' + j.num + '.') + '">Nous écrire sur WhatsApp</a><p class="note">Gardez votre numéro de commande pour suivre votre colis.</p></div>';
    }).catch(function (x) { bt.disabled = false; bt.innerHTML = 'Valider la commande <i>→</i>'; $('#err').textContent = x.message; });
  };
}
function post(data) {
  return fetch(API + 'order.php', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }).then(function (r) {
    return r.json().catch(function () { return { ok: false, error: 'Erreur réseau, réessayez.' }; });
  }, function () { return { ok: false, error: 'Connexion impossible, vérifiez votre réseau.' }; }).then(function (j) { if (!j.ok) throw new Error(j.error || 'Erreur'); return j; });
}
save();

// ---------------------------------------------------------------- suivi de commande
var sv2 = $('#suivi');
$$('[data-suivi]').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); sv2.classList.add('on'); }; });
sv2.onclick = function (e) { if (e.target === sv2 || e.target.closest('.dx')) sv2.classList.remove('on'); };
$('#sf').onsubmit = function (e) {
  e.preventDefault(); var o = $('#so');
  fetch(API + 'suivi.php?n=' + encodeURIComponent(this.n.value) + '&t=' + encodeURIComponent(this.t.value.replace(/\D/g, ''))).then(function (r) { return r.json(); }).then(function (j) {
    var x = j.order; o.innerHTML = x ? '<p>Commande <b>' + h(x.num) + '</b> du ' + h(x.date) + '</p><p class="stt">' + h(x.label) + '</p><p>Total : ' + da(x.total) + (x.tracking ? '<br>N° de suivi : <b>' + h(x.tracking) + '</b>' : '') + '</p>' : '<p class="msg err">Aucune commande trouvée avec ce numéro et ce téléphone.</p>';
  }).catch(function () { o.innerHTML = '<p class="msg err">Service indisponible, réessayez.</p>'; });
};

// curseur
var cu = $('#cur'); addEventListener('mousemove', function (e) { cu.style.left = e.clientX + 'px'; cu.style.top = e.clientY + 'px'; fl.style.left = e.clientX + 'px'; fl.style.top = e.clientY + 'px'; cu.classList.toggle('on', !!e.target.closest('.look,.pc,.stage .ph')); });
addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeM(); closeCart(); sv2.classList.remove('on'); } });
// protection légère des visuels (clic droit et glisser d'image)
d.addEventListener('contextmenu', function (e) { if (e.target.closest('img,video,.ph')) e.preventDefault(); });
d.addEventListener('dragstart', function (e) { if (e.target.tagName === 'IMG') e.preventDefault(); });
vids(); obs();
if (location.hash === '#panier') openCart();
})();
