/* Zarina — espace d'administration (Webminds Admin) */
(function () {
'use strict';
var API = '../zm-api/admin.php';
var ME = null, app = document.getElementById('app');
var ST = {}; // statuts FR
var ICON = {
  dash: '<path d="M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 9h8V3h-8z"/>',
  orders: '<path d="M6 2l-2 4v14a2 2 0 002 2h12a2 2 0 002-2V6l-2-4z"/><path d="M4 6h16M16 10a4 4 0 01-8 0"/>',
  prod: '<path d="M20.4 7.5L12 3 3.6 7.5 12 12zM3.6 7.5V16.5L12 21M20.4 7.5V16.5L12 21M12 12v9"/>',
  stock: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  cat: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>',
  promo: '<path d="M20.6 13.4l-7.2 7.2a2 2 0 01-2.8 0L3 13V3h10l7.6 7.6a2 2 0 010 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  users: '<path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8"/>',
  ship: '<path d="M1 3h15v13H1zM16 8h4l3 3v5h-7z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/>',
  px: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
  set: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
  team: '<path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z"/>',
  tel: '<path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1 1 .4 1.9.7 2.8a2 2 0 01-.5 2.1L8.1 9.9a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.4c.9.3 1.8.6 2.8.7a2 2 0 011.7 2z"/>',
  wa: '<path d="M21 11.5a8.4 8.4 0 01-12.5 7.3L3 20l1.3-5.3A8.4 8.4 0 1121 11.5z"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  miss: '<path d="M23 1l-6 6M17 1l6 6"/><path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1 1 .4 1.9.7 2.8a2 2 0 01-.5 2.1L8.1 9.9a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.4c.9.3 1.8.6 2.8.7a2 2 0 011.7 2z"/>',
  print: '<path d="M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2"/><path d="M6 14h12v8H6z"/>',
  copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>'
};
function ic(n) { return '<svg class="i" viewBox="0 0 24 24">' + ICON[n] + '</svg>'; }
function h(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function da(n) { return (Math.round(+n || 0)).toLocaleString('fr-FR').replace(/ | /g, ' ') + ' DA'; }
function dt(t) { var d = new Date(t * 1000); return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); }
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
function toast(m, err) { var t = $('#toast'); t.textContent = m; t.className = 'on' + (err ? ' err' : ''); clearTimeout(t._t); t._t = setTimeout(function () { t.className = ''; }, err ? 5000 : 2600); }
function api(a, data, q) {
  var url = API + '?a=' + a + (q ? '&' + q : '');
  var opt = { method: data ? 'POST' : 'GET', headers: { 'X-ZM': '1' }, credentials: 'same-origin' };
  if (data instanceof FormData) opt.body = data; else if (data) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(data); }
  return fetch(url, opt).then(function (r) {
    return r.json().catch(function () { return { ok: false, error: 'Réponse invalide du serveur (' + r.status + ')' }; }).then(function (j) {
      if (r.status === 401 && a !== 'login') { login(); throw { shown: 1 }; }
      if (!j.ok && j.error) { toast(j.error, 1); throw { shown: 1, msg: j.error }; }
      return j;
    });
  });
}
function opts(list, sel) { return Object.keys(list).map(function (k) { return '<option value="' + h(k) + '"' + (String(k) === String(sel) ? ' selected' : '') + '>' + h(list[k]) + '</option>'; }).join(''); }
function pill(s) { return '<span class="pill ' + s + '">' + h(ST[s] || s) + '</span>'; }
function img(src) { return src ? '../' + src.replace(/^\.\.\//, '') : ''; }
var MODES = { home: 'Domicile', desk: 'Bureau (stop desk)', shop: 'Retrait boutique (ancien)' };
var SRC = { facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok', google: 'Google', direct: 'Direct / WhatsApp', whatsapp: 'WhatsApp', snapchat: 'Snapchat', youtube: 'YouTube', autre: 'Autres sites' };

// ---------------------------------------------------------------- connexion
function login() {
  app.innerHTML = '<div class="login"><form id="lf"><div class="logo">ZARINA</div><p>Espace d\'administration</p>' +
    '<label class="f"><span>Identifiant</span><input class="inp" name="user" autocomplete="username" required></label><br>' +
    '<label class="f"><span>Mot de passe</span><input class="inp" name="pass" type="password" autocomplete="current-password" required></label><br>' +
    '<button class="btn ox" style="width:100%;justify-content:center;padding:12px">Se connecter</button><a class="wmk" href="https://webminds.dz" target="_blank" rel="noopener">Réalisé par Webminds</a></form></div>';
  $('#lf').onsubmit = function (e) {
    e.preventDefault();
    api('login', { user: this.user.value, pass: this.pass.value }).then(boot).catch(function () {});
  };
}
function boot() {
  api('me').then(function (j) { ME = j; ST = j.statuses; LAST_ID = j.lastId; shell(); route(); }).catch(function () {});
}

// ---------------------------------------------------------------- structure
var NAV = [
  ['dash', 'Tableau de bord', 'dash', 1], ['orders', 'Commandes', 'orders', 0], ['customers', 'Clientes', 'users', 0],
  ['sep', 'Boutique'], ['products', 'Produits', 'prod', 1], ['stock', 'Stock', 'stock', 1], ['cats', 'Catégories & couleurs', 'cat', 1], ['promo', 'Codes promo', 'promo', 1],
  ['sep', 'Ventes'], ['shipping', 'Livraison & transporteur', 'ship', 1], ['pixels', 'Pixels & publicité', 'px', 1],
  ['sep', 'Compte'], ['settings', 'Réglages', 'set', 0], ['team', 'Équipe & journal', 'team', 1]
];
function shell() {
  var nav = NAV.filter(function (n) { return n[0] === 'sep' || !n[3] || ME.role === 'admin'; }).map(function (n) {
    if (n[0] === 'sep') return ME.role === 'admin' ? '<div class="sep">' + n[1] + '</div>' : '';
    return '<a href="#' + n[0] + '" data-r="' + n[0] + '">' + ic(n[2]) + n[1] + (n[0] === 'orders' && ME.new ? '<span class="n">' + ME.new + '</span>' : '') + '</a>';
  }).join('');
  app.innerHTML = '<div class="shell"><aside class="side" id="side"><div class="logo">ZARINA<small>Back-office boutique</small></div><nav>' + nav + '</nav>' +
    '<div class="bot">' + h(ME.name) + ' · ' + (ME.role === 'admin' ? 'Administratrice' : 'Confirmatrice') + '<br><a href="../" target="_blank">Voir le site ↗</a><a href="#" id="out">Déconnexion</a><a href="#" id="snd">' + (SOUND ? 'Son des commandes : activé' : 'Son des commandes : coupé') + '</a><a class="wmk" href="https://webminds.dz" target="_blank" rel="noopener">Réalisé par Webminds</a></div></aside>' +
    '<nav class="bnav">' + [['dash', 'Accueil', 'dash', 1], ['orders', 'Commandes', 'orders', 0], ['stock', 'Stock', 'stock', 1], ['products', 'Produits', 'prod', 1], ['customers', 'Clientes', 'users', 0]].filter(function (n) { return !n[3] || ME.role === 'admin'; }).map(function (n) { return '<a href="#' + n[0] + '" data-r="' + n[0] + '">' + ic(n[2]) + '<span>' + n[1] + '</span>' + (n[0] === 'orders' && ME.new ? '<span class="n">' + ME.new + '</span>' : '') + '</a>'; }).join('') + '<a href="#" id="bmore">' + ic('stock') + '<span>Menu</span></a></nav>' +
    '<main class="main"><div class="top"><button class="burger" id="bg">☰</button><h1 id="ttl"></h1><div id="tact" class="acts"></div><button class="gbtn" id="guide" title="Visite guidée"><span>Visite guidée</span></button></div><div id="view"></div></main></div>';
  $('#guide').onclick = function () { guideMenu(); };
  var seen = false; try { seen = localStorage.zmWelcome === '1'; } catch (x) {} if (!seen) setTimeout(function () { if (!$('.ov') && !$('.tour')) guideMenu(true); }, 900);
  $('#out').onclick = function (e) { e.preventDefault(); api('logout', {}).then(login); };
  $('#bg').onclick = $('#bmore').onclick = function (e) { e.preventDefault(); $('#side').classList.toggle('open'); };
  $('#snd').onclick = function (e) { e.preventDefault(); SOUND = !SOUND; try { localStorage.zmSound = SOUND ? '1' : '0'; } catch (x) {} this.textContent = SOUND ? 'Son des commandes : activé' : 'Son des commandes : coupé'; if (SOUND) { beep(); try { if (window.Notification && Notification.permission === 'default') Notification.requestPermission(); } catch (x) {} } };
}
function route() {
  var r = (location.hash || '#dash').slice(1).split('/')[0];
  var ok = NAV.some(function (n) { return n[0] === r && (!n[3] || ME.role === 'admin'); });
  if (!ok) r = ME.role === 'admin' ? 'dash' : 'orders';
  $$('.side nav a, .bnav a[data-r]').forEach(function (a) { a.classList.toggle('on', a.dataset.r === r); });
  $('#side').classList.remove('open');
  if (!$('.tour')) $$('.ov').forEach(function (o) { o.remove(); });
  $('#tact').innerHTML = '';
  var view = $('#view'); view.innerHTML = '<div class="empty">Chargement…</div>';
  (VIEWS[r] || VIEWS.dash)(view);
}
window.addEventListener('hashchange', route);
function title(t, actions) { $('#ttl').textContent = t; document.title = (ME && ME.new ? '(' + ME.new + ') ' : '') + t + ' · Zarina'; $('#tact').innerHTML = actions || ''; }

var VIEWS = {};

// ---------------------------------------------------------------- tableau de bord
VIEWS.dash = function (v, days) {
  days = days || +(sessionStorage.zmDays || 30);
  title('Tableau de bord', '<div class="tabs" style="margin:0">' + [7, 30, 90, 365].map(function (d) { return '<button data-d="' + d + '"' + (d === days ? ' class="on"' : '') + '>' + (d === 365 ? '1 an' : d + ' jours') + '</button>'; }).join('') + '</div>');
  $$('#tact button').forEach(function (b) { b.onclick = function () { sessionStorage.zmDays = b.dataset.d; VIEWS.dash(v, +b.dataset.d); }; });
  api('stats', null, 'd=' + days).then(function (s) {
    var keys = Object.keys(s.series), max = 1, maxv = 1;
    keys.forEach(function (k) { max = Math.max(max, s.series[k].ca); maxv = Math.max(maxv, s.series[k].v); });
    var bars = keys.map(function (k) { var d = s.series[k]; return '<div class="c"><span class="tip">' + k.split('-').reverse().slice(0, 2).join('/') + ' · ' + d.n + ' cmd · ' + da(d.ca) + ' · ' + d.v + ' visites</span><i style="height:' + (100 * d.ca / max) + '%"></i></div>'; }).join('');
    var ev = s.events || {}, fun = [['Visiteuses', s.visits], ['Fiches produit vues', ev.view || 0], ['Ajouts au panier', ev.cart || 0], ['Débuts de commande', ev.checkout || 0], ['Commandes', s.ordersAll]];
    var fmax = Math.max.apply(null, fun.map(function (f) { return f[1]; }).concat([1]));
    var st = s.status, totSt = Object.keys(st).reduce(function (a, k) { return a + st[k]; }, 0) || 1;
    var srcMax = Math.max.apply(null, s.sources.map(function (x) { return +x.n; }).concat([1]));
    v.innerHTML = '<div id="todo"></div>' +
      '<div class="grid g4">' +
      '<div class="card kpi dark"><small>Chiffre d\'affaires</small><b>' + da(s.period.ca) + '</b><span>' + s.period.n + ' commandes sur ' + days + ' j · aujourd\'hui ' + da(s.today.ca) + '</span></div>' +
      '<div class="card kpi"><small>Panier moyen</small><b>' + da(s.avg) + '</b><span>frais de livraison inclus</span></div>' +
      '<div class="card kpi"><small>Visiteuses</small><b>' + s.visits.toLocaleString('fr-FR') + '</b><span>taux de conversion ' + s.conv + ' %</span></div>' +
      '<div class="card kpi"><small>Confirmation / livraison</small><b>' + s.confirmRate + ' % · ' + (s.deliveryRate === null ? '—' : s.deliveryRate + ' %') + '</b><span>commandes confirmées · colis livrés (hors retours)</span></div></div>' +
      '<div class="grid g2" style="margin-top:16px;grid-template-columns:2fr 1fr"><div class="card"><h2>Ventes par jour</h2><div class="chart">' + bars + '</div><div class="axis"><span>' + keys[0].split('-').reverse().join('/') + '</span><span>Aujourd\'hui</span></div></div>' +
      '<div class="card"><h2>Statut des commandes</h2>' + Object.keys(ST).map(function (k) { var n = st[k] || 0; return '<div class="hb"><span>' + pill(k) + '</span><b>' + n + '</b><div class="b"><i style="width:' + (100 * n / totSt) + '%"></i></div></div>'; }).join('') + '</div></div>' +
      '<div class="grid g2" style="margin-top:16px"><div class="card funnel"><h2>Parcours d\'achat</h2>' + fun.map(function (f, i) { var p = i ? (fun[i - 1][1] ? Math.round(100 * f[1] / fun[i - 1][1]) + ' %' : '—') : ''; return '<div class="st"><span>' + f[0] + '</span><div><i style="width:' + (100 * f[1] / fmax) + '%"></i></div><b class="r">' + f[1].toLocaleString('fr-FR') + ' <small class="muted">' + p + '</small></b></div>'; }).join('') + '<p class="small muted">Le pourcentage compare chaque étape à la précédente.</p></div>' +
      '<div class="card"><h2>D\'où viennent les clientes</h2>' + (s.sources.length ? s.sources.map(function (x) { var o = s.srcOrders[x.src] || { n: 0, ca: 0 }; return '<div class="hb"><span>' + h(SRC[x.src] || x.src) + ' <span class="muted small">· ' + o.n + ' cmd · ' + da(o.ca) + '</span></span><b>' + x.n + ' visites</b><div class="b"><i style="width:' + (100 * x.n / srcMax) + '%"></i></div></div>'; }).join('') : '<p class="muted">Pas encore de visites enregistrées.</p>') +
      '<p class="small muted" style="margin-top:6px">Mobile ' + (s.devices.mobile || 0) + ' · Ordinateur ' + (s.devices.desktop || 0) + '</p></div></div>' +
      '<div class="grid g3" style="margin-top:16px"><div class="card"><h2>Les plus vendus</h2>' + (s.top.length ? '<table class="t">' + s.top.map(function (t) { return '<tr><td>' + h(t.name) + '<br><span class="small muted">' + t.views + ' vues</span></td><td class="num">' + t.q + ' pcs<br><span class="small muted">' + da(t.ca) + '</span></td></tr>'; }).join('') + '</table>' : '<p class="muted">Aucune vente sur la période.</p>') + '</div>' +
      '<div class="card"><h2>Les plus regardés</h2>' + (s.topViews.length ? '<table class="t">' + s.topViews.map(function (t) { return '<tr><td>' + h(t.name) + '</td><td class="num">' + t.views + ' vues</td></tr>'; }).join('') + '</table>' : '<p class="muted">Pas encore de données.</p>') + '</div>' +
      '<div class="card"><h2>Wilayas</h2>' + (s.wilayas.length ? '<table class="t">' + s.wilayas.map(function (w) { return '<tr><td>' + w.wilaya + ' · ' + h(w.name) + '</td><td class="num">' + w.n + ' cmd</td></tr>'; }).join('') + '</table>' : '<p class="muted">Aucune commande.</p>') + '</div></div>' +
      '<div class="card" style="margin-top:16px"><h2>Stock bas (≤ ' + s.lowLimit + ')</h2>' + (s.low.length ? '<div class="tw"><table class="t"><tr><th>Produit</th><th>Couleur</th><th>Taille</th><th class="num">Stock</th></tr>' + s.low.map(function (l) { return '<tr class="cl" data-p="' + h(l.pid) + '"><td>' + h(l.name) + '</td><td>' + h(l.color) + '</td><td>' + h(l.size) + '</td><td class="num">' + (l.stock > 0 ? '<span class="pill warn">' + l.stock + '</span>' : '<span class="pill bad">Épuisé</span>') + '</td></tr>'; }).join('') + '</table></div>' : '<p class="muted">Tout est en stock.</p>') + '</div>';
    $$('tr[data-p]', v).forEach(function (tr) { tr.onclick = function () { productEditor(tr.dataset.p); }; });
    api('todo').then(function (t) {
      var box = $('#todo', v); if (!box) return;
      var it = [
        [t['new'], 'à confirmer', t.late ? t.late + ' en attente depuis plus de 24 h' : 'Appelez la cliente pour valider', 'new', 'red'],
        [t.recall, 'à rappeler', 'Injoignables ou reportées', 'noanswer', 'amber'],
        [t.toship, 'à expédier', 'Confirmées, à préparer et envoyer', 'confirmed', 'blue'],
        [t.transit, 'en livraison', 'Colis chez le transporteur', 'shipped', 'violet']
      ];
      var alerts = [];
      if (t.out) alerts.push('<a href="#stock"><b>' + t.out + '</b> produit' + (t.out > 1 ? 's' : '') + ' épuisé' + (t.out > 1 ? 's' : '') + '</a>');
      if (t.lowv) alerts.push('<a href="#stock"><b>' + t.lowv + '</b> taille' + (t.lowv > 1 ? 's' : '') + ' en rupture ou presque</a>');
      if (t.noprice) alerts.push('<a href="#products"><b>' + t.noprice + '</b> produit' + (t.noprice > 1 ? 's' : '') + ' sans prix</a>');
      if (t.nophoto) alerts.push('<a href="#products"><b>' + t.nophoto + '</b> produit' + (t.nophoto > 1 ? 's' : '') + ' sans photo</a>');
      box.innerHTML = '<div class="card todo"><h2>À faire aujourd\'hui</h2><div class="tdg">' + it.map(function (x) { return '<button class="td ' + x[4] + (x[0] ? '' : ' zero') + '" data-s="' + x[3] + '"><b>' + x[0] + '</b><span>commande' + (x[0] > 1 ? 's' : '') + ' ' + x[1] + '<small>' + (x[0] ? x[2] : 'Rien à faire') + '</small></span></button>'; }).join('') + '</div>' + (alerts.length ? '<div class="tda">Catalogue : ' + alerts.join(' · ') + '</div>' : '') + '</div>';
      $$('.td', box).forEach(function (b) { b.onclick = function () { OF = { s: b.dataset.s, q: '', p: 1, from: '', to: '' }; location.hash = 'orders'; }; });
    }).catch(function () {});
  }).catch(function () {});
};

// ---------------------------------------------------------------- commandes
var OF = { s: '', q: '', p: 1, from: '', to: '' };
VIEWS.orders = function (v) {
  title('Commandes', '<button class="btn ox sm" id="onew">+ Nouvelle commande</button><button class="btn ghost sm" id="exp">Exporter (Excel)</button>' + (ME.carrier !== 'none' && ME.role === 'admin' ? '<button class="btn ghost sm" id="sync">Mettre à jour les suivis</button>' : ''));
  $('#exp').onclick = exportCsv; $('#onew').onclick = function () { newOrderDialog(); };
  if ($('#sync')) $('#sync').onclick = function () { var b = this; b.disabled = true; b.textContent = 'Vérification…'; api('carrier_sync', {}).then(function (j) { toast(j.checked + ' colis vérifiés, ' + j.changed + ' mis à jour'); VIEWS.orders(v); }).catch(function () { b.disabled = false; }); };
  var q = 's=' + OF.s + '&q=' + encodeURIComponent(OF.q) + '&p=' + OF.p + '&from=' + OF.from + '&to=' + OF.to;
  api('orders', null, q).then(function (j) {
    var all = Object.keys(j.counts).reduce(function (a, k) { return a + j.counts[k]; }, 0);
    v.innerHTML = '<div class="tabs" id="stabs"><button data-s=""' + (OF.s === '' ? ' class="on"' : '') + '>Toutes<b>' + all + '</b></button>' + Object.keys(ST).map(function (k) { return '<button data-s="' + k + '"' + (OF.s === k ? ' class="on"' : '') + '>' + ST[k] + (j.counts[k] ? '<b>' + j.counts[k] + '</b>' : '') + '</button>'; }).join('') + '</div>' +
      '<div class="bar"><input class="inp" id="oq" placeholder="N°, nom, téléphone, suivi…" value="' + h(OF.q) + '"><input class="inp" type="date" id="of" value="' + OF.from + '" style="max-width:160px"><input class="inp" type="date" id="ot" value="' + OF.to + '" style="max-width:160px">' +
      '<span style="margin-left:auto" class="acts" id="bulk" hidden><select class="inp" id="bst" style="width:auto"><option value="">Changer le statut…</option>' + opts(ST) + '</select><button class="btn sm ghost" id="bprint">Imprimer les bons</button>' + (ME.carrier !== 'none' ? '<button class="btn sm ox" id="bsend">Envoyer au transporteur</button>' : '') + '</span></div>' +
      (j.rows.length ? '<div class="tw"><table class="t ot"><tr><th><input type="checkbox" id="call"></th><th>Commande</th><th>Cliente</th><th>Livraison</th><th class="num">Total</th><th>Statut</th><th>Suivi</th><th>Actions rapides</th></tr>' + j.rows.map(function (o) {
        return '<tr class="cl" data-id="' + o.id + '"><td onclick="event.stopPropagation()"><input type="checkbox" class="ck" value="' + o.id + '"></td><td><b>' + h(o.num) + '</b><br><span class="small muted">' + dt(o.created) + ' · ' + (o.items || 0) + ' art.</span></td>' +
          '<td>' + h(o.name) + (o.flags ? o.flags.split(',').map(function (f) { return '<span class="flag">' + (f === 'doublon' ? 'Doublon ?' : 'A déjà retourné') + '</span>'; }).join('') : '') + '<br><span class="small muted">' + h(o.tel) + (o.calls ? ' · ' + o.calls + ' appel' + (o.calls > 1 ? 's' : '') : '') + '</span></td>' +
          '<td>' + o.wilaya + ' · ' + h(o.wname || '') + '<br><span class="small muted">' + h(MODES[o.mode] || o.mode) + (o.commune ? ' · ' + h(o.commune) : '') + '</span></td><td class="num"><b>' + da(o.total) + '</b></td><td>' + pill(o.status) + '</td><td class="small">' + (o.tracking ? h(o.tracking) + '<br><span class="muted">' + h(o.carrier_status || '') + '</span>' : '<span class="muted">—</span>') + '</td>' +
          '<td class="qa" onclick="event.stopPropagation()"><a class="qb call" href="tel:' + h(o.tel) + '" title="Appeler">' + ic('tel') + '</a><a class="qb wa" target="_blank" href="' + waConfirm(o) + '" title="WhatsApp">' + ic('wa') + '</a>' + (OPEN_ST.indexOf(o.status) > -1 ? '<button class="qb ok" data-qc="' + o.id + '" title="Confirmer la commande">' + ic('check') + '</button><button class="qb na" data-qn="' + o.id + '" title="Pas de réponse">' + ic('miss') + '</button>' : (o.status === 'confirmed' ? '<button class="qb" data-qp="' + o.id + '" title="Imprimer le bon">' + ic('print') + '</button>' : '')) + '</td></tr>';
      }).join('') + '</table></div>' + (j.total > 50 ? '<div class="bar" style="margin-top:12px;justify-content:center">' + (j.page > 1 ? '<button class="btn ghost sm" id="pp">← Précédentes</button>' : '') + '<span class="muted small">Page ' + j.page + ' / ' + Math.ceil(j.total / 50) + '</span>' + (j.page * 50 < j.total ? '<button class="btn ghost sm" id="pn">Suivantes →</button>' : '') + '</div>' : '') : '<div class="card empty">Aucune commande ' + (OF.s ? '« ' + ST[OF.s] + ' »' : '') + ' pour le moment.</div>');
    $$('#stabs button').forEach(function (b) { b.onclick = function () { OF.s = b.dataset.s; OF.p = 1; VIEWS.orders(v); }; });
    var t; $('#oq').oninput = function () { clearTimeout(t); var val = this.value; t = setTimeout(function () { OF.q = val; OF.p = 1; VIEWS.orders(v); }, 400); };
    $('#of').onchange = function () { OF.from = this.value; VIEWS.orders(v); }; $('#ot').onchange = function () { OF.to = this.value; VIEWS.orders(v); };
    if ($('#pp')) $('#pp').onclick = function () { OF.p--; VIEWS.orders(v); }; if ($('#pn')) $('#pn').onclick = function () { OF.p++; VIEWS.orders(v); };
    $$('tr[data-id]', v).forEach(function (tr) { tr.onclick = function () { orderDrawer(+tr.dataset.id, function () { VIEWS.orders(v); }); }; });
    function sel() { return $$('.ck:checked', v).map(function (c) { return +c.value; }); }
    function upd() { var n = sel().length; $('#bulk').hidden = !n; }
    $$('.ck', v).forEach(function (c) { c.onchange = upd; });
    if ($('#call')) $('#call').onchange = function () { var on = this.checked; $$('.ck', v).forEach(function (c) { c.checked = on; }); upd(); };
    $('#bst').onchange = function () { var s = this.value; if (!s) return; api('orders_bulk', { ids: sel(), status: s }).then(function (r) { toast(r.n + ' commande(s) → ' + ST[s]); VIEWS.orders(v); }).catch(function () {}); };
    if ($('#bsend')) $('#bsend').onclick = function () { sendCarrier(sel(), null, function () { VIEWS.orders(v); }); };
    $('#bprint').onclick = function () { printSlips(sel()); };
    $$('[data-qc]', v).forEach(function (b) { b.onclick = function () { b.disabled = true; api('order_save', { id: +b.dataset.qc, status: 'confirmed' }).then(function () { toast('Commande confirmée'); poll(); VIEWS.orders(v); }).catch(function () { b.disabled = false; }); }; });
    $$('[data-qn]', v).forEach(function (b) { b.onclick = function () { b.disabled = true; api('order_call', { id: +b.dataset.qn, noanswer: 1 }).then(function () { toast('Appel sans réponse noté'); poll(); VIEWS.orders(v); }).catch(function () { b.disabled = false; }); }; });
    $$('[data-qp]', v).forEach(function (b) { b.onclick = function () { printSlips([+b.dataset.qp]); }; });
  }).catch(function () {});
};
function exportCsv() {
  fetch(API + '?a=export', { headers: { 'X-ZM': '1' }, credentials: 'same-origin' }).then(function (r) { return r.blob(); }).then(function (b) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'commandes-zarina.csv'; document.body.appendChild(a); a.click(); a.remove();
  });
}
function sendCarrier(ids, extra, done) {
  if (!ids.length) return;
  var data = Object.assign({ ids: ids }, extra || {});
  toast('Envoi au transporteur…');
  api('carrier_send', data).then(function (j) {
    var ok = j.results.filter(function (r) { return r.ok; }).length;
    toast(ok + ' / ' + j.results.length + ' envoyée(s)' + j.results.filter(function (r) { return !r.ok; }).map(function (r) { return '\n' + r.num + ' : ' + r.msg; }).join(''), ok < j.results.length);
    done && done();
  }).catch(function () {});
}
function orderDrawer(id, onChange) {
  var ov = document.createElement('div'); ov.className = 'ov'; ov.innerHTML = '<div class="drawer"><div class="empty">Chargement…</div></div>'; document.body.appendChild(ov);
  ov.onclick = function (e) { if (e.target === ov) close(); };
  function close() { ov.remove(); onChange && onChange(); }
  function load() { api('order', null, 'id=' + id).then(function (j) { draw(j.order, j.communes); }).catch(close); }
  function draw(o, communes) {
    var d = ov.firstChild, c = o.client || {};
    var wa = 'https://wa.me/213' + String(o.tel).replace(/^0/, '') + '?text=' + encodeURIComponent('Bonjour ' + o.name.split(' ')[0] + ', c\'est la boutique Zarina. Nous avons bien reçu votre commande ' + o.num + ' (' + da(o.total) + '). Pouvez-vous nous la confirmer ?');
    d.innerHTML = '<div class="dh"><h2>' + h(o.num) + '</h2>' + pill(o.status) + '<button class="x" id="dx">×</button></div>' +
      '<p class="muted small" style="margin:-10px 0 16px">Passée le ' + dt(o.created) + ' · source : ' + h(SRC[o.src] || o.src || 'direct') + (o.utm && o.utm.utm_campaign ? ' · campagne ' + h(o.utm.utm_campaign) : '') + '</p>' +
      (o.blacklisted ? '<div class="maq" style="background:var(--red-s);color:var(--red);border-color:#efc3bd">Numéro en liste noire : ' + h(o.blacklisted) + '</div>' : '') +
      '<div class="acts" style="margin-bottom:16px"><a class="btn ox" href="tel:' + h(o.tel) + '" id="dcall">Appeler</a><a class="btn green" href="' + wa + '" target="_blank">WhatsApp</a><button class="btn ghost" id="dna">Sans réponse (' + o.calls + ')</button><button class="btn ghost" id="dprint">Imprimer le bon</button>' +
      (o.status === 'new' || o.status === 'noanswer' || o.status === 'postponed' ? '<button class="btn" id="dconf">Confirmer</button>' : '') + '</div>' +
      '<div class="grid g2"><div class="card"><h2>Cliente</h2><div class="fg">' +
      '<label class="f full"><span>Nom</span><input class="inp" data-k="name" value="' + h(o.name) + '"></label>' +
      '<label class="f"><span>Téléphone</span><input class="inp" data-k="tel" value="' + h(o.tel) + '"></label><label class="f"><span>Téléphone 2</span><input class="inp" data-k="tel2" value="' + h(o.tel2 || '') + '"></label>' +
      '<label class="f"><span>Wilaya</span><input class="inp" data-k="wilaya" type="number" min="1" max="58" value="' + o.wilaya + '"></label>' +
      '<label class="f"><span>Commune</span><input class="inp" data-k="commune" list="dcl" value="' + h(o.commune || '') + '"><datalist id="dcl">' + communes.map(function (x) { return '<option value="' + h(x) + '">'; }).join('') + '</datalist></label>' +
      '<label class="f full"><span>Adresse</span><input class="inp" data-k="addr" value="' + h(o.addr || '') + '"></label>' +
      '<label class="f"><span>Livraison</span><select class="inp" data-k="mode">' + opts(MODES, o.mode) + '</select></label><label class="f"><span>Frais de livraison</span><input class="inp" data-k="shipping" type="number" value="' + o.shipping + '"></label>' +
      '</div><p class="small muted" style="margin-top:10px">Historique : ' + c.n + ' commande(s) · ' + (+c.d || 0) + ' livrée(s) · <b style="color:' + (+c.r ? 'var(--red)' : 'inherit') + '">' + (+c.r || 0) + ' retour(s)</b> · ' + (+c.c || 0) + ' annulée(s)</p></div>' +
      '<div class="card"><h2>Articles</h2><div class="items">' + o.items.map(function (i) { return '<div class="it"><b>' + i.qty + '×</b><span>' + h(i.name) + '<br><span class="small muted">' + h(i.color) + ' · taille ' + h(i.size) + ' · ' + h(i.ref) + '</span></span><b>' + da(i.total) + '</b></div>'; }).join('') + '</div>' +
      '<table class="t" style="margin-top:8px"><tr><td>Sous-total</td><td class="num">' + da(o.subtotal) + '</td></tr>' + (+o.discount ? '<tr><td>Remise ' + h(o.coupon || '') + '</td><td class="num">−' + da(o.discount) + '</td></tr>' : '') + '<tr><td>Livraison</td><td class="num">' + da(o.shipping) + '</td></tr><tr><td><b>Total à encaisser</b></td><td class="num"><b>' + da(o.total) + '</b></td></tr></table>' +
      (o.note ? '<div class="help" style="margin-top:10px"><b>Note de la cliente :</b> ' + h(o.note) + '</div>' : '') + '</div></div>' +
      '<div class="grid g2" style="margin-top:16px"><div class="card"><h2>Statut & transporteur</h2><label class="f"><span>Statut</span><select class="inp" id="dst">' + opts(ST, o.status) + '</select></label>' +
      (o.tracking ? '<p style="margin-top:12px">Suivi <b>' + h(o.tracking) + '</b> (' + h(o.carrier) + ')<br><span class="muted small">' + h(o.carrier_status || '') + '</span>' + (o.label ? '<br><a href="' + h(o.label) + '" target="_blank">Bordereau / étiquette ↗</a>' : '') + '</p>' :
        (ME.carrier !== 'none' ? '<div style="margin-top:12px">' + (ME.carrier === 'yalidine' && o.mode === 'desk' ? '<label class="f"><span>Bureau Yalidine de la cliente</span><select class="inp" id="dsd"><option value="">Chargement des bureaux…</option></select></label><br>' : '') + '<button class="btn ox" id="dsend">Envoyer à ' + h(ME.carrierName) + '</button></div>' : '<p class="small muted" style="margin-top:12px">Branchez un transporteur dans « Livraison & transporteur » pour envoyer les colis en un clic.</p>')) +
      '<label class="f" style="margin-top:14px"><span>Note interne</span><textarea class="inp" data-k="admin_note" placeholder="Visible uniquement dans l\'admin">' + h(o.admin_note || '') + '</textarea></label></div>' +
      '<div class="card"><h2>Historique</h2><div class="tl">' + o.history.slice().reverse().map(function (x) { return '<div><b>' + h(ST[x.s] || x.s) + '</b> · ' + dt(x.t) + '<br><span class="muted small">' + h(x.u || '') + (x.x ? ' — ' + h(x.x) : '') + '</span></div>'; }).join('') + '</div></div></div>' +
      '<div class="acts" style="margin-top:18px"><button class="btn ox" id="dsave">Enregistrer</button>' + (ME.role === 'admin' ? '<button class="btn ghost" id="dbl">' + (o.blacklisted ? 'Retirer de la liste noire' : 'Mettre en liste noire') + '</button><button class="btn red" id="ddel" style="margin-left:auto">Supprimer</button>' : '') + '</div>';
    $('#dx', d).onclick = close; $('#dprint', d).onclick = function () { printSlips([o.id]); };
    $('#dna', d).onclick = function () { api('order_call', { id: o.id, noanswer: 1 }).then(function () { toast('Appel sans réponse noté'); load(); }); };
    if ($('#dconf', d)) $('#dconf', d).onclick = function () { api('order_save', { id: o.id, status: 'confirmed' }).then(function () { toast('Commande confirmée'); load(); }); };
    $('#dsave', d).onclick = function () {
      var data = { id: o.id, status: $('#dst', d).value };
      $$('[data-k]', d).forEach(function (el) { data[el.dataset.k] = el.value; });
      if (data.status === 'cancelled' && o.status !== 'cancelled') data.reason = prompt('Raison de l\'annulation (facultatif)') || '';
      api('order_save', data).then(function () { toast('Commande enregistrée'); load(); }).catch(function () {});
    };
    if ($('#dsd', d)) api('yal_centers', null, 'w=' + o.wilaya).then(function (j) {
      var cm = (o.commune || '').toLowerCase();
      $('#dsd', d).innerHTML = '<option value="">Choisir le bureau…</option>' + j.rows.map(function (x) { return '<option value="' + x.id + '"' + (x.commune.toLowerCase() === cm ? ' selected' : '') + '>' + h(x.commune + ' — ' + x.name) + '</option>'; }).join('');
    }).catch(function () {});
    if (ME.carrier === 'yalidine' && o.mode === 'home') api('yal_communes', null, 'w=' + o.wilaya).then(function (j) { var dl = $('#dcl', d); if (dl && j.rows.length) dl.innerHTML = j.rows.map(function (x) { return '<option value="' + h(x) + '">'; }).join(''); }).catch(function () {});
    if ($('#dsend', d)) $('#dsend', d).onclick = function () { sendCarrier([o.id], { stopdesk_id: $('#dsd', d) ? $('#dsd', d).value : '' }, load); };
    if ($('#dbl', d)) $('#dbl', d).onclick = function () { var rm = !!o.blacklisted; var why = rm ? '' : prompt('Raison (ex. 2 colis refusés)'); if (!rm && why === null) return; api('blacklist', { tel: o.tel, reason: why, remove: rm }).then(load); };
    if ($('#ddel', d)) $('#ddel', d).onclick = function () { if (confirm('Supprimer définitivement la commande ' + o.num + ' ? Le stock sera remis.')) api('order_delete', { id: o.id }).then(close); };
  }
  load();
}

// ---------------------------------------------------------------- outils commandes
function waConfirm(o) { return 'https://wa.me/213' + String(o.tel).replace(/^0/, '') + '?text=' + encodeURIComponent('Bonjour ' + String(o.name).split(' ')[0] + ', c\'est Zarina Mode. Nous avons bien reçu votre commande ' + o.num + ' (' + da(o.total) + '). Pouvez-vous nous la confirmer ?'); }
var OPEN_ST = ['new', 'noanswer', 'postponed'];

// Bons de préparation imprimables (un par commande, 2 par page A4)
function printSlips(ids) {
  if (!ids.length) return;
  var w = window.open('', '_blank');
  if (!w) return toast('Autorisez les fenêtres pop-up pour imprimer', 1);
  w.document.write('<p style="font:16px sans-serif;padding:30px">Préparation des bons…</p>');
  Promise.all(ids.map(function (id) { return api('order', null, 'id=' + id).then(function (j) { return j.order; }); })).then(function (os) {
    var css = 'body{margin:0;font:13px/1.45 Arial,Helvetica,sans-serif;color:#111}.s{box-sizing:border-box;width:190mm;min-height:128mm;margin:8mm auto;border:1.5px solid #111;padding:8mm;page-break-inside:avoid;display:flex;flex-direction:column}.h{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1.5px solid #111;padding-bottom:4mm;margin-bottom:4mm}.h b{font:700 24px Georgia,serif;letter-spacing:.16em}.h .n{text-align:right}.h .n b{font:700 20px Arial;letter-spacing:0}.g{display:flex;gap:8mm}.g>div{flex:1}h4{margin:0 0 2px;font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:#555}.big{font-size:17px;font-weight:700}table{width:100%;border-collapse:collapse;margin-top:5mm}th,td{text-align:left;padding:5px 4px;border-bottom:1px solid #bbb;font-size:12.5px}th{font-size:10px;text-transform:uppercase;letter-spacing:.08em}td.r,th.r{text-align:right}.t{margin-top:auto;display:flex;justify-content:space-between;align-items:flex-end;padding-top:5mm}.t .tot{border:2px solid #111;padding:3mm 5mm;text-align:right}.t .tot b{display:block;font-size:22px}.bx{display:inline-block;width:11px;height:11px;border:1.5px solid #111;margin-right:5px;vertical-align:-1px}@media print{.s{margin:6mm auto}.np{display:none}}';
    var body = os.map(function (o) {
      return '<div class="s"><div class="h"><div><b>ZARINA</b><br>Bon de préparation</div><div class="n"><b>' + h(o.num) + '</b><br>' + dt(o.created) + (o.tracking ? '<br>Suivi : ' + h(o.tracking) : '') + '</div></div>' +
        '<div class="g"><div><h4>Cliente</h4><div class="big">' + h(o.name) + '</div>' + h(o.tel) + (o.tel2 ? ' / ' + h(o.tel2) : '') + '</div><div><h4>Livraison · ' + h(MODES[o.mode] || o.mode) + '</h4><div class="big">' + o.wilaya + ' · ' + h(o.wname || '') + '</div>' + h(o.commune || '') + (o.addr ? '<br>' + h(o.addr) : '') + '</div></div>' +
        '<table><tr><th></th><th>Article</th><th>Couleur</th><th>Taille</th><th class="r">Qté</th><th class="r">Prix</th></tr>' + o.items.map(function (i) { return '<tr><td><span class="bx"></span></td><td>' + h(i.name) + '</td><td>' + h(i.color) + '</td><td><b>' + h(i.size) + '</b></td><td class="r"><b>' + i.qty + '</b></td><td class="r">' + da(i.total) + '</td></tr>'; }).join('') + '</table>' +
        (o.note ? '<p><b>Note cliente :</b> ' + h(o.note) + '</p>' : '') + (o.admin_note ? '<p><b>Note interne :</b> ' + h(o.admin_note) + '</p>' : '') +
        '<div class="t"><div>Articles ' + da(o.subtotal) + (+o.discount ? ' · remise −' + da(o.discount) : '') + ' · livraison ' + da(o.shipping) + '<br>Paiement à la livraison</div><div class="tot">Total à encaisser<b>' + da(o.total) + '</b></div></div></div>';
    }).join('');
    w.document.open(); w.document.write('<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Bons de préparation Zarina</title><style>' + css + '</style></head><body>' + body + '</body></html>'); w.document.close();
    setTimeout(function () { w.focus(); w.print(); }, 350);
  }).catch(function () { w.close(); });
}

// Commande saisie à la main (Instagram, WhatsApp, téléphone)
function newOrderDialog(pre, done) {
  var ov = document.createElement('div'); ov.className = 'ov'; ov.innerHTML = '<div class="drawer"><div class="empty">Chargement…</div></div>'; document.body.appendChild(ov);
  var d = ov.firstChild, PS = [], SHIP = {}, L = [], cur = null, shipEdited = false;
  function close() { if (L.length && !confirm('Fermer sans enregistrer la commande ?')) return; ov.remove(); }
  ov.onclick = function (e) { if (e.target === ov) close(); };
  api('stock_overview').then(function (j) { PS = j.rows.filter(function (p) { return p.colors.length; }); SHIP = j.ship; build(); }).catch(function () { ov.remove(); });
  function vprice(p, s) { return s.price != null ? s.price : p.price; }
  function build() {
    pre = pre || {};
    var wl = {}; Object.keys(SHIP).forEach(function (k) { wl[k] = k + ' · ' + SHIP[k][0]; });
    d.innerHTML = '<div class="dh"><h2>Nouvelle commande</h2><button class="x" id="nx">×</button></div><p class="muted small" style="margin:-10px 0 16px">Pour une cliente qui commande par Instagram, WhatsApp ou téléphone. Le stock est mis à jour comme pour une commande du site.</p>' +
      '<div class="card"><h2>Cliente</h2><div class="fg"><label class="f"><span>Nom et prénom</span><input class="inp" id="nn" value="' + h(pre.name || '') + '"></label><label class="f"><span>Téléphone</span><input class="inp" id="nt" type="tel" inputmode="numeric" placeholder="0661234567" value="' + h(pre.tel || '') + '"></label>' +
      '<label class="f"><span>Wilaya</span><select class="inp" id="nw"><option value="">Choisir…</option>' + opts(wl, pre.wilaya || '') + '</select></label><label class="f"><span>Commune</span><input class="inp" id="nc" list="ncl" value="' + h(pre.commune || '') + '"><datalist id="ncl"></datalist></label>' +
      '<label class="f"><span>Livraison</span><select class="inp" id="nm"><option value="home">À domicile</option><option value="desk">Au bureau du livreur</option></select></label><label class="f"><span>Adresse (si domicile)</span><input class="inp" id="na"></label>' +
      '<label class="f"><span>Commande reçue par</span><select class="inp" id="ns">' + opts({ instagram: 'Instagram', whatsapp: 'WhatsApp', facebook: 'Facebook', tiktok: 'TikTok', direct: 'Téléphone / autre' }, 'instagram') + '</select></label><label class="f"><span>Note interne</span><input class="inp" id="nno"></label></div></div>' +
      '<div class="card" style="margin-top:16px"><h2>Articles</h2><input class="inp" id="nq" type="search" placeholder="Rechercher un produit…"><div class="npl" id="npl"></div><div id="nvar"></div><div id="nlines"></div></div>' +
      '<div class="card" style="margin-top:16px"><div class="fg"><label class="f"><span>Remise (DA)</span><input class="inp" id="nd" type="number" min="0" value="0"></label><label class="f"><span>Frais de livraison (DA)</span><input class="inp" id="nsh" type="number" min="0" value=""><small id="nshh"></small></label></div><div class="ntot" id="ntot"></div>' +
      '<label class="chk" style="margin-top:12px"><input type="checkbox" id="nok" checked> La cliente a déjà confirmé (sinon la commande arrive en « Nouvelle »)</label></div>' +
      '<div class="acts" style="margin-top:18px"><button class="btn ox" id="nsave">Créer la commande</button><button class="btn ghost" id="ncancel">Annuler</button></div>';
    $('#nx', d).onclick = $('#ncancel', d).onclick = close;
    $('#nq', d).oninput = plist; $('#nw', d).onchange = function () { shipEdited = false; coms(); tot(); }; $('#nm', d).onchange = function () { shipEdited = false; tot(); };
    $('#nd', d).oninput = tot; $('#nsh', d).oninput = function () { shipEdited = true; tot(); };
    $('#nsave', d).onclick = save; plist(); lines(); if (pre.wilaya) coms();
  }
  function coms() { var w = $('#nw', d).value; if (!w) return; fetch('../zm-api/communes.php?w=' + w).then(function (r) { return r.json(); }).then(function (j) { $('#ncl', d).innerHTML = (j.communes || []).map(function (c) { return '<option value="' + h(c) + '">'; }).join(''); }).catch(function () {}); }
  function plist() {
    var q = $('#nq', d).value.trim().toLowerCase(), list = PS.filter(function (p) { return !q || p.name.toLowerCase().indexOf(q) > -1; }).slice(0, q ? 12 : 8);
    $('#npl', d).innerHTML = list.map(function (p) { return '<button class="npi' + (cur === p.id ? ' on' : '') + '" data-id="' + h(p.id) + '">' + (/\.(jpe?g|png|webp)$/i.test(p.img) ? '<img src="' + img(p.img) + '">' : '<i></i>') + '<span>' + h(p.name) + '<small>' + (p.price ? da(p.price) : 'Prix à saisir') + '</small></span></button>'; }).join('') || '<p class="muted small">Aucun produit trouvé.</p>';
    $$('.npi', d).forEach(function (b) { b.onclick = function () { cur = b.dataset.id; plist(); vars(); }; });
  }
  function vars() {
    var p = PS.filter(function (x) { return x.id === cur; })[0], o = $('#nvar', d); if (!p) { o.innerHTML = ''; return; }
    o.innerHTML = '<div class="nvar"><b>' + h(p.name) + '</b> <span class="muted small">— cliquez sur la taille à ajouter</span>' + p.colors.map(function (c, ci) { return '<div class="nvc"><span class="cdot"><i style="background:' + h(c.hex || '#ccc') + '"></i>' + h(c.name) + '</span>' + c.sizes.map(function (s, si) { var left = s.stock - L.filter(function (l) { return l.ref === s.ref; }).reduce(function (a, l) { return a + l.q; }, 0); return '<button class="nsz"' + (left > 0 ? '' : ' disabled') + ' data-c="' + ci + '" data-s="' + si + '">' + h(s.size) + '<small>' + (left > 0 ? left + ' dispo' : 'épuisé') + '</small></button>'; }).join('') + '</div>'; }).join('') + '</div>';
    $$('.nsz', o).forEach(function (b) { b.onclick = function () { var c = p.colors[+b.dataset.c], s = c.sizes[+b.dataset.s], ex = L.filter(function (l) { return l.ref === s.ref; })[0]; if (ex) ex.q++; else L.push({ ref: s.ref, q: 1, price: vprice(p, s) || '', name: p.name, color: c.name, size: s.size, max: s.stock }); lines(); vars(); }; });
  }
  function lines() {
    var o = $('#nlines', d);
    o.innerHTML = L.length ? '<table class="t" style="margin-top:12px"><tr><th>Article</th><th style="width:120px">Qté</th><th style="width:130px">Prix unitaire</th><th></th></tr>' + L.map(function (l, i) { return '<tr data-i="' + i + '"><td><b>' + h(l.name) + '</b><br><span class="small muted">' + h(l.color) + ' · taille ' + h(l.size) + '</span></td><td><div class="step"><button data-d="-1">−</button><input type="number" min="1" value="' + l.q + '" class="lq"><button data-d="1">+</button></div></td><td><input class="inp lp" type="number" min="0" value="' + h(l.price) + '"></td><td><button class="btn red sm ldel">×</button></td></tr>'; }).join('') + '</table>' : '<p class="muted small" style="margin-top:12px">Aucun article pour l\'instant.</p>';
    $$('tr[data-i]', o).forEach(function (tr) { var l = L[+tr.dataset.i];
      $$('.step button', tr).forEach(function (b) { b.onclick = function () { l.q = Math.max(1, Math.min(l.max, l.q + (+b.dataset.d))); lines(); vars(); }; });
      $('.lq', tr).onchange = function () { l.q = Math.max(1, Math.min(l.max, parseInt(this.value, 10) || 1)); lines(); vars(); };
      $('.lp', tr).oninput = function () { l.price = this.value; tot(); };
      $('.ldel', tr).onclick = function () { L.splice(+tr.dataset.i, 1); lines(); vars(); }; });
    tot();
  }
  function tot() {
    var sub = L.reduce(function (a, l) { return a + (+l.price || 0) * l.q; }, 0), w = SHIP[$('#nw', d).value], m = $('#nm', d).value, auto = w ? (m === 'home' ? w[1] : w[2]) : null, si = $('#nsh', d);
    if (!shipEdited) si.value = auto == null ? '' : auto;
    $('#nshh', d).textContent = w ? (auto == null ? 'Ce mode n\'a pas de tarif pour cette wilaya : saisissez le montant.' : 'Tarif de la wilaya : ' + da(auto)) : '';
    var sh = +si.value || 0, dsc = Math.min(sub, +$('#nd', d).value || 0);
    $('#ntot', d).innerHTML = '<span>Articles <b>' + da(sub) + '</b></span>' + (dsc ? '<span>Remise <b>−' + da(dsc) + '</b></span>' : '') + '<span>Livraison <b>' + da(sh) + '</b></span><span class="big">Total à encaisser <b>' + da(sub - dsc + sh) + '</b></span>';
  }
  function save() {
    var data = { name: $('#nn', d).value.trim(), tel: $('#nt', d).value, wilaya: $('#nw', d).value, commune: $('#nc', d).value.trim(), mode: $('#nm', d).value, addr: $('#na', d).value.trim(), src: $('#ns', d).value, admin_note: $('#nno', d).value, discount: $('#nd', d).value, shipping: $('#nsh', d).value, status: $('#nok', d).checked ? 'confirmed' : 'new', items: L.map(function (l) { return { ref: l.ref, q: l.q, price: l.price }; }) };
    var b = $('#nsave', d); b.disabled = true;
    api('order_create', data).then(function (j) { L = []; ov.remove(); toast('Commande ' + j.num + ' créée'); if (done) done(j); else orderDrawer(j.id, function () { if ((location.hash || '').indexOf('orders') > -1) VIEWS.orders($('#view')); }); }).catch(function () { b.disabled = false; });
  }
}

// Fiche cliente : toutes ses commandes
function customerDrawer(c, onChange) {
  var ov = document.createElement('div'); ov.className = 'ov'; ov.innerHTML = '<div class="drawer" style="width:min(620px,100%)"><div class="empty">Chargement…</div></div>'; document.body.appendChild(ov);
  ov.onclick = function (e) { if (e.target === ov) ov.remove(); };
  function load() { api('customer', null, 'tel=' + encodeURIComponent(c.tel)).then(function (j) {
    var d = ov.firstChild, n = j.rows.length, dl = j.rows.filter(function (o) { return o.status === 'delivered'; }), rt = j.rows.filter(function (o) { return o.status === 'returned'; }).length, ca = dl.reduce(function (a, o) { return a + (+o.total); }, 0), fin = dl.length + rt;
    d.innerHTML = '<div class="dh"><h2>' + h(c.name) + '</h2><button class="x" id="cx">×</button></div>' + (j.bl !== null ? '<div class="maq" style="background:var(--red-s);color:var(--red);border-color:#efc3bd">En liste noire' + (j.bl ? ' : ' + h(j.bl) : '') + '</div>' : '') +
      '<div class="acts" style="margin-bottom:16px"><a class="btn ox" href="tel:' + h(c.tel) + '">Appeler ' + h(c.tel) + '</a><a class="btn green" target="_blank" href="https://wa.me/213' + h(String(c.tel).replace(/^0/, '')) + '">WhatsApp</a><button class="btn ghost" id="cnew">+ Nouvelle commande</button></div>' +
      '<div class="kpis"><div class="card kpi"><small>Commandes</small><b>' + n + '</b><span>' + dl.length + ' livrée' + (dl.length > 1 ? 's' : '') + '</span></div><div class="card kpi"><small>Achats livrés</small><b>' + da(ca) + '</b><span>' + (dl.length ? 'panier moyen ' + da(ca / dl.length) : '—') + '</span></div><div class="card kpi"><small>Taux de retour</small><b style="color:' + (rt ? 'var(--red)' : 'inherit') + '">' + (fin ? Math.round(100 * rt / fin) + ' %' : '—') + '</b><span>' + rt + ' colis retourné' + (rt > 1 ? 's' : '') + '</span></div></div>' +
      (j.items.length ? '<div class="card" style="margin-bottom:16px"><h2>Ce qu\'elle achète</h2><div class="chips">' + j.items.map(function (i) { return '<span class="pill">' + h(i.name) + ' × ' + i.q + '</span>'; }).join(' ') + '</div></div>' : '') +
      '<div class="tw"><table class="t"><tr><th>Commande</th><th>Livraison</th><th class="num">Total</th><th>Statut</th></tr>' + j.rows.map(function (o) { return '<tr class="cl" data-id="' + o.id + '"><td><b>' + h(o.num) + '</b><br><span class="small muted">' + dt(o.created) + ' · ' + (o.items || 0) + ' art.</span></td><td>' + o.wilaya + ' · ' + h(o.wname || '') + '<br><span class="small muted">' + h(o.commune || '') + '</span></td><td class="num"><b>' + da(o.total) + '</b></td><td>' + pill(o.status) + '</td></tr>'; }).join('') + '</table></div>';
    $('#cx', d).onclick = function () { ov.remove(); onChange && onChange(); };
    $('#cnew', d).onclick = function () { ov.remove(); newOrderDialog({ name: c.name, tel: c.tel, wilaya: c.wilaya }); };
    $$('tr[data-id]', d).forEach(function (tr) { tr.onclick = function () { orderDrawer(+tr.dataset.id, load); }; });
  }).catch(function () { ov.remove(); }); }
  load();
}

// Alerte nouvelle commande : son + pastille + titre de l'onglet
var LAST_ID = null, ACTX = null, SOUND = true; try { SOUND = localStorage.zmSound !== '0'; } catch (e) {}
document.addEventListener('click', function () { if (!ACTX) { try { ACTX = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } }, true);
function beep() { if (!SOUND || !ACTX) return; try { [880, 1175, 1568].forEach(function (f, i) { var o = ACTX.createOscillator(), g = ACTX.createGain(); o.type = 'sine'; o.frequency.value = f; o.connect(g); g.connect(ACTX.destination); var t = ACTX.currentTime + i * 0.16; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.start(t); o.stop(t + 0.32); }); } catch (e) {} }
function badge(n) { ME.new = n; $$('[data-r="orders"]').forEach(function (a) { var s = $('.n', a); if (n) { if (!s) { s = document.createElement('span'); s.className = 'n'; a.appendChild(s); } s.textContent = n; } else if (s) s.remove(); }); document.title = (n ? '(' + n + ') ' : '') + document.title.replace(/^\(\d+\) /, ''); }
function poll() {
  if (!ME || document.querySelector('.login')) return;
  fetch(API + '?a=me', { headers: { 'X-ZM': '1' }, credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
    if (!j || !j.ok) return;
    if (LAST_ID !== null && j.lastId > LAST_ID) {
      beep(); toast('Nouvelle commande reçue', 0);
      try { if (window.Notification && Notification.permission === 'granted' && document.hidden) new Notification('Zarina — nouvelle commande', { body: j.new + ' commande(s) à confirmer', icon: 'favicon.svg' }); } catch (e) {}
      var r = (location.hash || '#dash').slice(1); if ((r === 'orders' || r === 'dash') && !document.querySelector('.ov') && !document.querySelector('.tour')) route();
    }
    LAST_ID = j.lastId; badge(j.new);
  }).catch(function () {});
}
setInterval(poll, 40000);

// ---------------------------------------------------------------- visite guidée
function waitFor(sel, ms) { return new Promise(function (res) { if (!sel) return res(null); var t0 = Date.now(); (function tick() { var el = typeof sel === 'function' ? sel() : $(sel); if (el && el.getBoundingClientRect().width) return res(el); if (Date.now() - t0 > (ms || 2500)) return res(null); setTimeout(tick, 80); })(); }); }
function closeOv() { $$('.ov').forEach(function (o) { o.remove(); }); }
function goto(r) { closeOv(); if ((location.hash || '#dash').slice(1) !== r) location.hash = r; }
function tour(steps, key) {
  if ($('.tour')) return;
  var i = 0, root = document.createElement('div'); root.className = 'tour'; root.innerHTML = '<div class="thole"></div><div class="ttip" role="dialog" aria-live="polite"></div>'; document.body.appendChild(root);
  var hole = $('.thole', root), tip = $('.ttip', root), cur = null, raf;
  function end() { cancelAnimationFrame(raf); window.removeEventListener('resize', place); root.remove(); closeOv(); try { localStorage['zmTour_' + key] = '1'; } catch (e) {} if ((location.hash || '').length < 2 || !$('#view').innerHTML) route(); }
  function place() {
    var s = steps[i]; if (!s) return;
    var vw = innerWidth, vh = innerHeight, mob = vw < 700;
    if (!cur) { hole.style.cssText = 'left:50%;top:50%;width:0;height:0'; tip.className = 'ttip mid'; tip.style.cssText = ''; return; }
    var r = cur.getBoundingClientRect(), pad = 6, x = Math.max(4, r.left - pad), y = Math.max(4, r.top - pad), w = Math.min(vw - x - 4, r.width + pad * 2), hh = Math.min(vh - y - 4, r.height + pad * 2);
    hole.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + hh + 'px';
    tip.className = 'ttip'; tip.style.cssText = '';
    if (mob) { tip.classList.add(y + hh / 2 > vh / 2 ? 'mtop' : 'mbot'); return; }
    var tw = tip.offsetWidth, th = tip.offsetHeight, left = Math.min(vw - tw - 12, Math.max(12, x + w / 2 - tw / 2)), top;
    if (y + hh + 14 + th < vh) top = y + hh + 14; else if (y - 14 - th > 0) top = y - 14 - th; else { top = Math.max(12, vh - th - 16); left = x > vw / 2 ? 16 : vw - tw - 16; }
    tip.style.left = left + 'px'; tip.style.top = top + 'px';
  }
  function show(dir) {
    var s = steps[i]; if (!s) return end();
    tip.style.opacity = '.4';
    Promise.resolve(s.go && s.go()).then(function () { return waitFor(s.sel, s.wait); }).then(function (el) {
      if (!$('.tour')) return;
      if (s.sel && !el) { i += dir || 1; if (i < 0) i = 0; return show(dir || 1); }
      cur = el;
      tip.innerHTML = '<div class="tn">' + (i + 1) + ' / ' + steps.length + '</div><h3>' + s.t + '</h3><p>' + s.x + '</p><div class="tb"><button class="tskip">Passer la visite</button><span></span>' + (i ? '<button class="btn ghost sm tprev">← Retour</button>' : '') + '<button class="btn ox sm tnext">' + (i === steps.length - 1 ? 'Terminer' : 'Suivant →') + '</button></div>';
      $('.tskip', tip).onclick = end; $('.tnext', tip).onclick = function () { i++; show(1); }; if ($('.tprev', tip)) $('.tprev', tip).onclick = function () { i--; show(-1); };
      tip.style.opacity = '1';
      if (el) { el.scrollIntoView({ block: 'center', inline: 'nearest' }); setTimeout(place, 60); setTimeout(place, 420); } else place();
      $('.tnext', tip).focus();
    });
  }
  window.addEventListener('resize', place);
  root.onkeydown = function (e) { if (e.key === 'Escape') end(); if (e.key === 'ArrowRight') { i++; show(1); } if (e.key === 'ArrowLeft' && i) { i--; show(-1); } };
  show(1);
}
function firstRow(sel) { return function () { return $(sel); }; }
var TOURS = {
  decouverte: { n: 'Découvrir l\'espace d\'administration', d: 'Le tour complet en 2 minutes : le menu, le tableau de bord, où trouver chaque chose.', admin: 1, steps: function () { return [
    { go: function () { goto('dash'); }, t: 'Bienvenue dans votre boutique', x: 'Cet espace vous permet de tout gérer vous-même : commandes, produits, stock, livraison et publicité. Cette visite vous montre où cliquer. Vous pouvez la passer à tout moment et la relancer depuis le bouton « Visite guidée ».' },
    { sel: '.side nav, .bnav', t: 'Le menu', x: 'Tout se trouve ici. En haut ce que vous utilisez tous les jours (commandes, clientes), puis votre catalogue, puis les réglages.' },
    { sel: '#todo', t: 'À faire aujourd\'hui', x: 'Chaque matin, regardez ce bloc : les commandes à confirmer, à expédier, les clientes à rappeler et les produits épuisés. Un clic vous emmène au bon endroit.' },
    { sel: '.kpi.dark', t: 'Votre chiffre d\'affaires', x: 'Le total des ventes sur la période choisie, et celui d\'aujourd\'hui. Les boutons en haut à droite changent la période (7 jours, 30 jours…).' },
    { sel: '.funnel', t: 'Le parcours de vos clientes', x: 'Combien de visiteuses regardent un produit, l\'ajoutent au panier, puis commandent. Si beaucoup ajoutent au panier mais peu commandent, c\'est souvent le prix de livraison.' },
    { sel: '[data-r="orders"]', t: 'Commandes', x: 'Chaque commande passée sur le site arrive ici. Une pastille rouge indique le nombre de commandes à confirmer, et un son vous prévient.' },
    { sel: '[data-r="products"]', t: 'Produits', x: 'Ajouter un article, changer un prix, une photo, une couleur ou une taille.' },
    { sel: '[data-r="stock"]', t: 'Stock', x: 'Voir en un coup d\'œil ce qu\'il vous reste et corriger les quantités en quelques clics.' },
    { sel: '[data-r="shipping"]', t: 'Livraison & transporteur', x: 'Vos tarifs de livraison par wilaya et la liaison avec votre société de livraison pour envoyer les colis en un clic.' },
    { sel: '[data-r="pixels"]', t: 'Pixels & publicité', x: 'Pour relier vos publicités Facebook, Instagram et TikTok au site et savoir quelles publicités rapportent des commandes.' },
    { sel: '#guide', t: 'Besoin d\'aide ?', x: 'Ce bouton relance les visites guidées : traiter une commande, ajouter un produit, gérer le stock, organiser les catégories.' }
  ]; } },
  commande: { n: 'Traiter une commande, de A à Z', d: 'Confirmer par téléphone, préparer le colis, l\'envoyer au livreur, suivre la livraison.', steps: function () { var has = false; return [
    { go: function () { OF = { s: '', q: '', p: 1, from: '', to: '' }; goto('orders'); route(); }, sel: '#stabs', t: 'Les étapes d\'une commande', x: 'Une commande passe par ces étapes : <b>Nouvelle</b> (à confirmer) → <b>Confirmée</b> (à préparer) → <b>Expédiée</b> → <b>Livrée</b>. Cliquez sur une étape pour ne voir que ces commandes.' },
    { sel: '#oq', t: 'Retrouver une commande', x: 'Tapez un numéro de commande, un nom ou un numéro de téléphone.' },
    { sel: firstRow('.ot tr[data-id] .qa'), wait: 900, t: 'Les actions rapides', x: 'Sans ouvrir la commande : <b>téléphone</b> pour appeler la cliente, <b>WhatsApp</b> pour lui écrire (le message est déjà prêt), <b>✓</b> pour confirmer, et le téléphone barré si elle ne répond pas (la commande passe en « Injoignable » et les appels sont comptés).' },
    { go: function () { var r = $('.ot tr[data-id]'); has = !!r; if (r && !$('.ov')) r.click(); }, sel: '.drawer .dh', wait: 1500, t: 'Le détail de la commande', x: 'Un clic sur une ligne ouvre la commande : numéro, date, et d\'où vient la cliente (Instagram, Facebook…).' },
    { sel: '.drawer #dcall', wait: 500, t: '1. Appeler pour confirmer', x: 'Appelez la cliente pour vérifier la taille, la couleur et l\'adresse. Si elle confirme, cliquez sur <b>Confirmer</b>. Si elle ne répond pas, cliquez sur <b>Sans réponse</b>.' },
    { sel: '.drawer .fg', wait: 500, t: '2. Corriger si besoin', x: 'Vous pouvez corriger le nom, le téléphone, la commune, l\'adresse ou les frais de livraison. En dessous, l\'historique de la cliente : méfiez-vous si elle a déjà des retours.' },
    { sel: '.drawer #dprint', wait: 500, t: '3. Préparer le colis', x: 'Imprimez le bon de préparation : il liste les articles, tailles et couleurs à mettre dans le colis, et le montant à encaisser.' },
    { sel: function () { return $('.drawer #dsend') || $('.drawer #dst'); }, wait: 500, t: '4. Envoyer au livreur', x: 'Quand le transporteur est relié, un bouton envoie le colis directement chez lui et le numéro de suivi s\'affiche ici. Sinon, changez simplement le statut en « Expédiée ».' },
    { sel: '.drawer #dst', wait: 500, t: '5. Livrée ou retournée', x: 'Quand le colis est livré, passez la commande en <b>Livrée</b>. S\'il revient, choisissez <b>Retournée</b> : les articles retournent automatiquement dans le stock.' },
    { sel: '.drawer #dsave', wait: 500, t: 'Enregistrer', x: 'N\'oubliez pas d\'enregistrer après chaque modification.' },
    { go: function () { closeOv(); }, sel: '#onew', t: 'Commande par Instagram ou WhatsApp', x: 'Une cliente commande en message ? Créez la commande ici : le stock et vos statistiques restent justes.' },
    { sel: '#call', wait: 700, t: 'Plusieurs commandes à la fois', x: 'Cochez plusieurs commandes pour changer leur statut, imprimer tous les bons ou tout envoyer au livreur en une fois.' },
    { sel: '#exp', t: 'Exporter', x: 'Télécharge toutes vos commandes dans un fichier Excel, pour votre comptabilité.' }
  ]; } },
  produit: { n: 'Ajouter un produit, ses couleurs et ses tailles', d: 'Créer une fiche produit complète : photos, prix, coloris, tailles et stock.', admin: 1, steps: function () { return [
    { go: function () { goto('products'); }, sel: '#padd', t: 'Nouveau produit', x: 'Cliquez ici pour ajouter un article. Pour modifier un article existant, cliquez simplement sur sa photo.' },
    { go: function () { if (!$('.ov')) $('#padd').click(); }, sel: '.drawer #pn', wait: 3000, t: 'Le nom', x: 'Le nom affiché sur le site, par exemple « Robe longue en satin ».' },
    { sel: '.drawer #pc', t: 'La catégorie', x: 'Choisissez dans quel rayon ranger l\'article (Robes, Ensembles…).' },
    { sel: '.drawer #pp', t: 'Le prix', x: 'Le prix de vente en dinars. Pour une promotion, mettez l\'ancien prix dans la case d\'à côté : il apparaîtra barré.' },
    { sel: '.drawer #pb', t: 'Le badge (facultatif)', x: 'Une petite étiquette sur la photo : « Nouveauté », « -20 % », « Dernières pièces ».' },
    { sel: '.drawer #pd', t: 'La description', x: 'Deux ou trois phrases : la matière, la coupe, comment la porter.' },
    { sel: '.drawer .pal', t: 'La couleur', x: 'Cliquez sur la couleur de l\'article dans le nuancier. Elle n\'y est pas ? « + Nouvelle couleur » vous laisse la nommer et choisir sa teinte.' },
    { sel: '.drawer .imgs', t: 'Les photos', x: 'Cliquez sur le + pour ajouter les photos de cette couleur. Elles sont recadrées automatiquement au même format. La première photo est celle affichée sur le site.' },
    { sel: '.drawer .colbox .chips', t: 'Les tailles et le stock', x: 'Cliquez sur un modèle (par exemple « Du 38 au 46 ») pour ajouter toutes les tailles d\'un coup, ou « + Une taille » pour une seule. Indiquez ensuite combien de pièces vous avez dans chaque taille.' },
    { sel: '.drawer #cadd', t: 'Une autre couleur', x: 'Le même article existe en plusieurs coloris ? Ajoutez une couleur : elle aura ses propres photos et son propre stock.' },
    { sel: '.drawer #pa', t: 'Visible sur le site', x: 'Décochez pour préparer un produit sans le montrer aux clientes, ou pour le retirer temporairement.' },
    { sel: '.drawer #psave', t: 'Enregistrer', x: 'Le produit apparaît immédiatement sur le site. Dans une fiche existante, le bouton « Dupliquer » crée une copie pour gagner du temps.' },
    { go: function () { closeOv(); }, sel: '.pgrid', t: 'Changer l\'ordre', x: 'Faites glisser une photo pour changer l\'ordre des produits sur le site : mettez vos nouveautés en premier.' }
  ]; } },
  stock: { n: 'Gérer le stock', d: 'Voir ce qu\'il reste et corriger les quantités de toutes les tailles d\'un produit.', admin: 1, steps: function () { return [
    { go: function () { goto('stock'); }, sel: '.kpis', t: 'Votre stock en un coup d\'œil', x: 'Le nombre de pièces en stock, les produits à réapprovisionner et ceux qui sont épuisés.' },
    { sel: '.sbar', t: 'Chercher et filtrer', x: 'Cherchez un produit ou une couleur, ou affichez seulement ce qu\'il faut réapprovisionner.' },
    { sel: '.scard', t: 'Un produit', x: 'Chaque carte montre le total et le détail par couleur. La bordure est verte quand tout va bien, orange quand une taille manque, rouge quand tout est épuisé.' },
    { go: function () { if (!$('.modal')) $('.scard').click(); }, sel: '.modal .stile', wait: 1500, t: 'Modifier une taille', x: 'Utilisez − et + ou tapez directement la quantité. La case devient rouge quand la taille est épuisée.' },
    { sel: '.modal .sch .chips', t: 'Aller plus vite', x: '« +1 partout » ajoute une pièce à toutes les tailles de la couleur, « Tout à 0 » la met en rupture.' },
    { sel: '.modal .mf', t: 'Enregistrer', x: 'Enregistrez pour mettre le site à jour. Bon à savoir : le stock baisse tout seul à chaque commande et remonte si une commande est annulée ou retournée.' }
  ]; } },
  categories: { n: 'Catégories, couleurs et tailles', d: 'Organiser les rayons de la boutique, leurs images et votre nuancier.', admin: 1, steps: function () { return [
    { go: function () { goto('cats'); }, sel: '.ccard', t: 'Une catégorie', x: 'Chaque rayon de la boutique a sa carte. Vous pouvez changer son nom directement.' },
    { sel: '.ccard .cact', t: 'Son image', x: 'Choisissez l\'image qui représente le rayon sur le site. Sans image, la photo d\'un produit est utilisée automatiquement.' },
    { sel: '.ccard .sw2', t: 'Visible ou masquée', x: 'Masquez un rayon hors saison sans rien supprimer.' },
    { sel: '.ccard .mv', t: 'L\'ordre', x: 'Les flèches (ou un glisser-déposer) changent l\'ordre d\'affichage sur le site.' },
    { sel: '#csave', t: 'Enregistrer', x: 'Vos changements sont appliqués au site quand vous enregistrez.' },
    { sel: '#opts .pal', t: 'Votre nuancier', x: 'Les couleurs proposées quand vous créez un produit. Ajoutez vos coloris, retirez ceux que vous ne vendez pas.' }
  ]; } }
};
function guideMenu(welcome) {
  if ($('.tour')) return;
  var ov = document.createElement('div'); ov.className = 'ov mid'; document.body.appendChild(ov);
  var keys = Object.keys(TOURS).filter(function (k) { return !TOURS[k].admin || ME.role === 'admin'; });
  ov.innerHTML = '<div class="modal" style="width:min(560px,100%)"><div class="mh"><div><small>' + (welcome ? 'Bienvenue ' + h(ME.name || '') : 'Aide') + '</small><h2>' + (welcome ? 'On vous montre comment ça marche ?' : 'Visites guidées') + '</h2></div><button class="x" id="gx">×</button></div><div class="mb">' + (welcome ? '<p class="muted">Une visite guidée vous montre où cliquer, étape par étape. Vous pouvez la passer à tout moment et la retrouver dans le menu.</p>' : '') +
    keys.map(function (k) { var done = false; try { done = localStorage['zmTour_' + k] === '1'; } catch (e) {} return '<button class="gitem" data-k="' + k + '"><span><b>' + TOURS[k].n + '</b><small>' + TOURS[k].d + '</small></span>' + (done ? '<span class="pill ok">Vue</span>' : '<span class="pill">' + TOURS[k].steps().length + ' étapes</span>') + '</button>'; }).join('') + '</div><div class="mf"><button class="btn ghost" id="gl">' + (welcome ? 'Plus tard' : 'Fermer') + '</button></div></div>';
  function close() { ov.remove(); try { localStorage.zmWelcome = '1'; } catch (e) {} }
  $('#gx', ov).onclick = $('#gl', ov).onclick = close; ov.onclick = function (e) { if (e.target === ov) close(); };
  $$('.gitem', ov).forEach(function (b) { b.onclick = function () { close(); $('#side').classList.remove('open'); tour(TOURS[b.dataset.k].steps(), b.dataset.k); }; });
}

// ---------------------------------------------------------------- clientes
VIEWS.customers = function (v, q) {
  title('Clientes');
  api('customers', null, 'q=' + encodeURIComponent(q || '')).then(function (j) {
    v.innerHTML = '<div class="bar"><input class="inp" id="cq" placeholder="Nom ou téléphone" value="' + h(q || '') + '"></div>' +
      (j.rows.length ? '<div class="tw"><table class="t"><tr><th>Cliente</th><th class="num">Commandes</th><th class="num">Livrées</th><th class="num">Retours</th><th class="num">Achats livrés</th><th>Dernière</th><th>Fiabilité</th>' + (ME.role === 'admin' ? '<th></th>' : '') + '</tr>' + j.rows.map(function (c) {
        var risk = c.bl ? '<span class="pill bad">Liste noire</span>' : (+c.r >= 2 ? '<span class="pill bad">Risquée</span>' : (+c.r === 1 ? '<span class="pill warn">À surveiller</span>' : (+c.d ? '<span class="pill ok">Fiable</span>' : '<span class="pill">Nouvelle</span>')));
        var fin = (+c.d || 0) + (+c.r || 0); return '<tr class="cl" data-tel="' + h(c.tel) + '"><td><b>' + h(c.name) + '</b><br><span class="small muted">' + h(c.tel) + ' · wilaya ' + c.wilaya + '</span></td><td class="num">' + c.n + (+c.open ? '<br><span class="small muted">' + c.open + ' en cours</span>' : '') + '</td><td class="num">' + (+c.d || 0) + '</td><td class="num">' + (+c.r || 0) + (fin && +c.r ? '<br><span class="small" style="color:var(--red)">' + Math.round(100 * c.r / fin) + ' %</span>' : '') + '</td><td class="num">' + da(c.ca) + '</td><td class="small">' + dt(c.last) + '</td><td>' + risk + '</td>' +
          (ME.role === 'admin' ? '<td onclick="event.stopPropagation()"><button class="btn ghost sm" data-bl="' + h(c.tel) + '" data-rm="' + (c.bl ? 1 : 0) + '">' + (c.bl ? 'Débloquer' : 'Bloquer') + '</button></td>' : '') + '</tr>';
      }).join('') + '</table></div>' : '<div class="card empty">Les clientes apparaîtront ici après les premières commandes.</div>') +
      '<p class="small muted" style="margin-top:12px">Cliquez sur une cliente pour voir toutes ses commandes. Une cliente en liste noire ne peut plus commander sur le site (utile après plusieurs colis refusés).</p>';
    var t; $('#cq').oninput = function () { clearTimeout(t); var val = this.value; t = setTimeout(function () { VIEWS.customers(v, val); }, 400); };
    $$('tr[data-tel]', v).forEach(function (tr) { tr.onclick = function () { customerDrawer(j.rows.filter(function (c) { return c.tel === tr.dataset.tel; })[0], function () { VIEWS.customers(v, q); }); }; });
    $$('[data-bl]', v).forEach(function (b) { b.onclick = function () { var rm = b.dataset.rm === '1'; var why = rm ? '' : prompt('Raison du blocage'); if (!rm && why === null) return; api('blacklist', { tel: b.dataset.bl, reason: why, remove: rm }).then(function () { VIEWS.customers(v, q); }); }; });
  }).catch(function () {});
};

// ---------------------------------------------------------------- produits
var CATS = [];
VIEWS.products = function (v) {
  title('Produits', '<button class="btn ox" id="padd">+ Nouveau produit</button>');
  $('#padd').onclick = function () { productEditor(null); };
  api('products').then(function (j) {
    CATS = j.cats;
    var cn = {}; CATS.forEach(function (c) { cn[c.id] = c.name; });
    v.innerHTML = '<div class="tabs" id="pf"><button class="on" data-c="">Tous (' + j.rows.length + ')</button>' + CATS.map(function (c) { return '<button data-c="' + c.id + '">' + h(c.name) + '</button>'; }).join('') + '</div><div class="pgrid">' + j.rows.map(function (p) {
      var media = /\.(jpe?g|png|webp)$/i.test(p.img) ? '<img loading="lazy" src="' + img(p.img) + '">' : '';
      return '<div class="pcard' + (+p.active ? '' : ' off') + '" data-id="' + h(p.id) + '" data-c="' + h(p.cat) + '"><div class="im">' + media + '<span class="tagv">' + (+p.active ? '' : '<span class="pill">Masqué</span> ') + (p.video ? '<span class="pill">Vidéo</span>' : '') + '</span></div><div class="bd2"><h3>' + h(p.name) + '</h3><div class="m"><span>' + (+p.price ? da(p.price) : 'Prix sur demande') + '</span><span>' + (+p.stock > 0 ? p.stock + ' en stock' : '<b style="color:var(--red)">Épuisé</b>') + '</span></div><div class="m"><span>' + h(cn[p.cat] || '') + '</span><span>' + p.sold + ' vendus</span></div></div></div>';
    }).join('') + '</div>';
    $$('.pcard', v).forEach(function (c) {
      c.onclick = function () { productEditor(c.dataset.id); };
      c.draggable = true;
      c.ondragstart = function (e) { e.dataTransfer.setData('text/plain', c.dataset.id); c.classList.add('drag'); };
      c.ondragend = function () { c.classList.remove('drag'); $$('.pcard.over', v).forEach(function (x) { x.classList.remove('over'); }); };
      c.ondragover = function (e) { e.preventDefault(); c.classList.add('over'); }; c.ondragleave = function () { c.classList.remove('over'); };
      c.ondrop = function (e) { e.preventDefault(); var src = $('.pcard[data-id="' + e.dataTransfer.getData('text/plain') + '"]', v); if (!src || src === c) return; var g = c.parentNode, all = $$('.pcard', g); if (all.indexOf(src) < all.indexOf(c)) g.insertBefore(src, c.nextSibling); else g.insertBefore(src, c); api('products_order', { ids: $$('.pcard', g).map(function (x) { return x.dataset.id; }) }).then(function () { toast('Ordre des produits enregistré'); }).catch(function () {}); };
    });
    v.insertAdjacentHTML('beforeend', '<p class="small muted" style="margin-top:14px">Faites glisser une photo pour changer l\'ordre des produits sur le site.</p>');
    $$('#pf button').forEach(function (b) { b.onclick = function () { $$('#pf button').forEach(function (x) { x.classList.toggle('on', x === b); }); $$('.pcard', v).forEach(function (c) { c.style.display = !b.dataset.c || c.dataset.c === b.dataset.c ? '' : 'none'; }); }; });
  }).catch(function () {});
};
var PRESETS = {}, PALETTE = [];
function loadOpts(force) { if (PALETTE.length && !force) return Promise.resolve(); return api('catalog_opts').then(function (j) { PALETTE = j.palette; PRESETS = j.sizes; }); }
function saveOpts() { return api('catalog_opts_save', { palette: PALETTE, sizes: PRESETS }); }
// Nuancier pour créer une nouvelle couleur sans pipette : 12 teintes x 4 intensités + gris
function nuancier() { var out = [], hues = [0, 15, 30, 45, 60, 90, 140, 175, 200, 220, 265, 320], li = [82, 65, 45, 28];
  hues.forEach(function (hu) { li.forEach(function (l) { out.push(hsl2hex(hu, hu === 30 || hu === 15 ? 45 : 60, l)); }); });
  ['#ffffff', '#f4f1ea', '#d9d9d9', '#b0b0b0', '#8a8a8a', '#5c5c5c', '#3a3a3c', '#1d1714'].forEach(function (x) { out.push(x); }); return out; }
function hsl2hex(hh, ss, ll) { ss /= 100; ll /= 100; var k = function (n) { return (n + hh / 30) % 12; }, a = ss * Math.min(ll, 1 - ll), f = function (n) { return Math.round(255 * (ll - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); }
function newColorDialog(done) {
  var ov = document.createElement('div'); ov.className = 'ov'; document.body.appendChild(ov); var pick = '';
  ov.innerHTML = '<div class="drawer" style="width:min(460px,100%)"><div class="dh"><h2>Nouvelle couleur</h2><button class="x">×</button></div><label class="f"><span>Nom de la couleur</span><input class="inp" id="ncn" placeholder="ex. Vert sapin"></label><p class="small muted" style="margin:14px 0 8px">Choisissez la teinte la plus proche :</p><div class="nuancier">' + nuancier().map(function (x) { return '<button data-h="' + x + '" style="background:' + x + '"></button>'; }).join('') + '</div><br><button class="btn ox" id="ncs">Ajouter au nuancier</button></div>';
  $('.x', ov).onclick = function () { ov.remove(); };
  $$('.nuancier button', ov).forEach(function (b) { b.onclick = function () { pick = b.dataset.h; $$('.nuancier button', ov).forEach(function (x) { x.classList.toggle('on', x === b); }); }; });
  $('#ncs', ov).onclick = function () { var n = $('#ncn', ov).value.trim(); if (!n) return toast('Donnez un nom à la couleur', 1); if (!pick) return toast('Choisissez une teinte', 1);
    PALETTE = PALETTE.filter(function (c) { return c.n.toLowerCase() !== n.toLowerCase(); }); PALETTE.push({ n: n, hex: pick }); saveOpts().then(function () { ov.remove(); toast('Couleur « ' + n + ' » ajoutée'); done && done({ n: n, hex: pick }); }); };
}
function upload(file, fit) { var f = new FormData(); f.append('f', file); return api('upload', f, fit ? 'fit=p' : ''); }
function productEditor(id) {
  var ov = document.createElement('div'); ov.className = 'ov'; ov.innerHTML = '<div class="drawer"><div class="empty">Chargement…</div></div>'; document.body.appendChild(ov);
  var P;
  function close() { ov.remove(); if ((location.hash || '').indexOf('products') > -1) VIEWS.products($('#view')); }
  ov.onclick = function (e) { if (e.target === ov) close(); };
  var go = function (p) { P = p; draw(); };
  var ensureCats = Promise.all([CATS.length ? Promise.resolve() : api('products').then(function (j) { CATS = j.cats; }), loadOpts()]);
  ensureCats.then(function () {
    if (id) api('product', null, 'id=' + encodeURIComponent(id)).then(function (j) { go(j.product); }); else go({ name: '', cat: (CATS[0] || {}).id, descr: '', price: '', old_price: '', video: '', badge: '', gt: 0, active: 1, colors: [{ name: '', hex: '#1d1714', imgs: [], sizes: [] }] });
  });
  function draw() {
    var d = ov.firstChild, cats = {}; CATS.forEach(function (c) { cats[c.id] = c.name; });
    d.innerHTML = '<div class="dh"><h2>' + (P.id ? h(P.name) : 'Nouveau produit') + '</h2><button class="x" id="px">×</button></div>' +
      '<div class="card"><div class="fg"><label class="f full"><span>Nom du produit</span><input class="inp" id="pn" value="' + h(P.name) + '"></label>' +
      '<label class="f"><span>Catégorie</span><select class="inp" id="pc">' + opts(cats, P.cat) + '</select></label><label class="f"><span>Badge (facultatif)</span><input class="inp" id="pb" value="' + h(P.badge || '') + '" placeholder="Nouveauté, -20 %, Dernières pièces…"></label>' +
      '<label class="f"><span>Prix (DA)</span><input class="inp" id="pp" type="number" value="' + h(P.price) + '"><small>0 = prix sur demande (commande par WhatsApp)</small></label><label class="f"><span>Ancien prix barré (facultatif)</span><input class="inp" id="po" type="number" value="' + h(P.old_price || '') + '"></label>' +
      '<label class="f full"><span>Description</span><textarea class="inp" id="pd">' + h(P.descr || '') + '</textarea></label>' +
      '<label class="f full"><span>Vidéo (affichée à la place de la photo)</span><div class="acts"><input class="inp" id="pv" value="' + h(P.video || '') + '" placeholder="uploads/… ou assets/v/…mp4" style="flex:1"><label class="btn ghost sm">Envoyer une vidéo<input type="file" accept="video/*" id="pvf" hidden></label></div><small>Courte (5 à 15 s), sans son, idéalement moins de 5 Mo.</small></label>' +
      '<div class="full acts"><label class="chk"><input type="checkbox" id="pa"' + (+P.active ? ' checked' : '') + '> Visible sur le site</label><label class="chk"><input type="checkbox" id="pg"' + (+P.gt ? ' checked' : '') + '> Mettre en avant dans « Grande taille »</label></div></div></div>' +
      '<h3 class="bd" style="font-size:22px;margin:22px 0 10px">Couleurs, tailles & stock</h3>' + P.colors.map(function (c, ci) {
        return '<div class="colbox" data-ci="' + ci + '"><div class="acts" style="align-items:flex-end"><label class="f" style="flex:1"><span>Couleur ' + (ci + 1) + '</span><input class="inp cn" value="' + h(c.name) + '" placeholder="Choisissez dans le nuancier ci-dessous"></label><span class="cprev" style="background:' + h(c.hex || '#ccc') + '"></span><input type="hidden" class="ch" value="' + h(c.hex || '#999999') + '">' + (P.colors.length > 1 ? '<button class="btn red sm cdel">Retirer</button>' : '') + '</div>' +
          '<div class="pal">' + PALETTE.map(function (x) { return '<button type="button" class="sw' + (x.n.toLowerCase() === (c.name || '').toLowerCase() ? ' on' : '') + '" data-n="' + h(x.n) + '" data-h="' + h(x.hex) + '" title="' + h(x.n) + '"><i style="background:' + h(x.hex) + '"></i>' + h(x.n) + '</button>'; }).join('') + '<button type="button" class="sw add">+ Nouvelle couleur</button></div>' +
          '<div class="imgs">' + (c.imgs || []).map(function (u, ii) { return '<div class="im"><img src="' + img(u) + '"><button data-ii="' + ii + '" class="idel">×</button></div>'; }).join('') + '<label class="add">+<input type="file" accept="image/*" multiple hidden class="iadd"></label></div>' +
          '<table class="sz"><tr><th>Taille</th><th>Stock</th><th>Prix spécial (facultatif)</th><th></th></tr>' + (c.sizes || []).map(function (s, si) { return '<tr data-si="' + si + '"><td><input class="inp ss" value="' + h(s.size) + '"></td><td><input class="inp sst" type="number" min="0" value="' + (+s.stock || 0) + '"></td><td><input class="inp ssp" type="number" value="' + (s.price == null ? '' : s.price) + '"></td><td><button class="btn red sm sdel">×</button></td></tr>'; }).join('') + '</table>' +
          '<div class="chips" style="margin-top:8px"><button class="sadd">+ Une taille</button>' + Object.keys(PRESETS).map(function (k) { return '<button class="spre" data-k="' + h(k) + '">' + h(k) + '</button>'; }).join('') + (c.sizes.length ? '<button class="ssave">Enregistrer ces tailles comme modèle</button>' : '') + '</div>' + (ci > 0 ? '' : '') + '</div>';
      }).join('') + '<button class="btn ghost" id="cadd">+ Ajouter une couleur</button>' +
      '<div class="acts" style="margin-top:22px"><button class="btn ox" id="psave">Enregistrer le produit</button>' + (P.id ? '<button class="btn ghost" id="pdup">Dupliquer</button><button class="btn red" id="pdel" style="margin-left:auto">Supprimer</button>' : '') + '</div>';
    $('#px', d).onclick = close;
    function read() {
      P.name = $('#pn', d).value; P.cat = $('#pc', d).value; P.badge = $('#pb', d).value; P.price = $('#pp', d).value; P.old_price = $('#po', d).value; P.descr = $('#pd', d).value; P.video = $('#pv', d).value; P.active = $('#pa', d).checked ? 1 : 0; P.gt = $('#pg', d).checked ? 1 : 0;
      $$('.colbox', d).forEach(function (b) { var c = P.colors[+b.dataset.ci]; c.name = $('.cn', b).value; c.hex = $('.ch', b).value; $$('tr[data-si]', b).forEach(function (tr) { var s = c.sizes[+tr.dataset.si]; s.size = $('.ss', tr).value; s.stock = $('.sst', tr).value; s.price = $('.ssp', tr).value; }); });
    }
    $('#cadd', d).onclick = function () { read(); P.colors.push({ name: '', hex: '#cccccc', imgs: [], sizes: (P.colors[0].sizes || []).map(function (s) { return { size: s.size, stock: 0, price: '' }; }) }); draw(); };
    $$('.colbox', d).forEach(function (b) {
      var c = P.colors[+b.dataset.ci];
      if ($('.cdel', b)) $('.cdel', b).onclick = function () { read(); P.colors.splice(+b.dataset.ci, 1); draw(); };
      $$('.pal .sw:not(.add)', b).forEach(function (x) { x.onclick = function () { read(); c.name = x.dataset.n; c.hex = x.dataset.h; draw(); }; });
      $('.pal .add', b).onclick = function () { read(); newColorDialog(function (nc) { c.name = nc.n; c.hex = nc.hex; draw(); }); };
      $('.cn', b).oninput = function () { var v = this.value.trim().toLowerCase(), m = PALETTE.filter(function (x) { return x.n.toLowerCase() === v; })[0]; if (m) { $('.ch', b).value = m.hex; $('.cprev', b).style.background = m.hex; } };
      if ($('.ssave', b)) $('.ssave', b).onclick = function () { read(); var nm = prompt('Nom du modèle de tailles (ex. « Robes 38-48 »)'); if (!nm) return; PRESETS[nm] = c.sizes.map(function (x) { return x.size; }).filter(Boolean); saveOpts().then(function () { toast('Modèle « ' + nm + ' » enregistré'); draw(); }); };
      $('.sadd', b).onclick = function () { read(); c.sizes.push({ size: '', stock: 1, price: '' }); draw(); };
      $$('.spre', b).forEach(function (x) { x.onclick = function () { read(); var have = c.sizes.map(function (s) { return s.size; }); PRESETS[x.dataset.k].forEach(function (s) { if (have.indexOf(s) < 0) c.sizes.push({ size: s, stock: 1, price: '' }); }); draw(); }; });
      $$('.sdel', b).forEach(function (x) { x.onclick = function () { read(); c.sizes.splice(+x.closest('tr').dataset.si, 1); draw(); }; });
      $$('.idel', b).forEach(function (x) { x.onclick = function () { read(); c.imgs.splice(+x.dataset.ii, 1); draw(); }; });
      $('.iadd', b).onchange = function () { read(); var files = [].slice.call(this.files); toast('Envoi de ' + files.length + ' photo(s)…'); files.reduce(function (p, f) { return p.then(function () { return upload(f, 1).then(function (j) { c.imgs.push(j.url); }); }); }, Promise.resolve()).then(function () { toast('Photos ajoutées'); draw(); }).catch(function () { draw(); }); };
    });
    $('#pvf', d).onchange = function () { read(); var f = this.files[0]; if (!f) return; toast('Envoi de la vidéo…'); upload(f).then(function (j) { P.video = j.url; toast('Vidéo ajoutée'); draw(); }).catch(function () {}); };
    $('#psave', d).onclick = function () { read(); api('product_save', { product: P }).then(function (j) { P = j.product; toast('Produit enregistré'); draw(); }).catch(function () {}); };
    if ($('#pdup', d)) $('#pdup', d).onclick = function () { read(); P = JSON.parse(JSON.stringify(P)); delete P.id; P.name = P.name + ' (copie)'; P.active = 0; P.colors.forEach(function (c) { delete c.id; c.sizes.forEach(function (x) { delete x.ref; delete x.id; x.stock = 0; }); }); toast('Copie prête : changez le nom, les photos et le stock, puis enregistrez'); draw(); d.scrollTop = 0; };
    if ($('#pdel', d)) $('#pdel', d).onclick = function () { if (confirm('Supprimer « ' + P.name + ' » ? Les commandes passées restent dans l\'historique.')) api('product_delete', { id: P.id }).then(close); };
  }
}

// ---------------------------------------------------------------- stock
VIEWS.stock = function (v) {
  title('Stock');
  var PS = [], LOW = 1, F = { q: '', st: 'all', cat: '' };
  function tot(p) { return p.colors.reduce(function (a, c) { return a + c.sizes.reduce(function (x, s) { return x + (+s.stock || 0); }, 0); }, 0); }
  function refs(p) { var r = []; p.colors.forEach(function (c) { c.sizes.forEach(function (s) { r.push(s); }); }); return r; }
  function nOut(p) { return refs(p).filter(function (s) { return +s.stock === 0; }).length; }
  function nLow(p) { return refs(p).filter(function (s) { return +s.stock > 0 && +s.stock <= LOW; }).length; }
  function state(p) { var t = tot(p); return !t ? 'out' : nOut(p) ? 'part' : nLow(p) ? 'low' : 'ok'; }
  function card(p) {
    var t = tot(p), st = state(p), o = nOut(p), l = nLow(p);
    var badge = st === 'out' ? '<span class="pill bad">Épuisé</span>' : st === 'part' ? '<span class="pill warn">' + o + ' taille' + (o > 1 ? 's' : '') + ' épuisée' + (o > 1 ? 's' : '') + '</span>' : st === 'low' ? '<span class="pill warn">' + l + ' taille' + (l > 1 ? 's' : '') + ' bientôt épuisée' + (l > 1 ? 's' : '') + '</span>' : '<span class="pill ok">Complet</span>';
    return '<button class="scard st-' + st + '" data-id="' + h(p.id) + '"><span class="im">' + (/\.(jpe?g|png|webp)$/i.test(p.img) ? '<img loading="lazy" src="' + img(p.img) + '">' : '') + '</span><span class="bd2"><span class="cat">' + h(p.catn) + (p.active ? '' : ' · masqué') + '</span><b>' + h(p.name) + '</b><span class="cols">' + p.colors.map(function (c) { var ct = c.sizes.reduce(function (a, s) { return a + (+s.stock || 0); }, 0); return '<span class="cdot' + (ct ? '' : ' z') + '" title="' + h(c.name) + '"><i style="background:' + h(c.hex || '#ccc') + '"></i>' + ct + '</span>'; }).join('') + '</span><span class="ft"><span class="q"><b>' + t + '</b> pièce' + (t > 1 ? 's' : '') + '</span>' + badge + '</span></span></button>';
  }
  function draw() {
    var all = PS.length, out = PS.filter(function (p) { return state(p) === 'out'; }).length, att = PS.filter(function (p) { var s = state(p); return s === 'part' || s === 'low'; }).length;
    var pieces = PS.reduce(function (a, p) { return a + tot(p); }, 0), cats = {}; PS.forEach(function (p) { if (p.catn) cats[p.cat] = p.catn; });
    var list = PS.filter(function (p) { var s = state(p); return (!F.q || (p.name + ' ' + p.colors.map(function (c) { return c.name; }).join(' ')).toLowerCase().indexOf(F.q) > -1) && (!F.cat || p.cat === F.cat) && (F.st === 'all' || (F.st === 'out' && s === 'out') || (F.st === 'att' && (s === 'part' || s === 'low'))); });
    v.innerHTML = '<div class="kpis"><div class="card kpi"><small>Pièces en stock</small><b>' + pieces + '</b><span>sur ' + all + ' produits</span></div><div class="card kpi"><small>À réapprovisionner</small><b>' + att + '</b><span>produits avec une taille épuisée ou presque</span></div><div class="card kpi"><small>Produits épuisés</small><b>' + out + '</b><span>plus aucune pièce disponible</span></div></div>' +
      '<div class="sbar"><input class="inp" id="sq" type="search" placeholder="Rechercher un produit ou une couleur…" value="' + h(F.q) + '"><select class="inp" id="sc"><option value="">Toutes les catégories</option>' + opts(cats, F.cat) + '</select><div class="tabs" id="sf" style="margin:0"><button data-s="all"' + (F.st === 'all' ? ' class="on"' : '') + '>Tous<b>' + all + '</b></button><button data-s="att"' + (F.st === 'att' ? ' class="on"' : '') + '>À réapprovisionner<b>' + att + '</b></button><button data-s="out"' + (F.st === 'out' ? ' class="on"' : '') + '>Épuisés<b>' + out + '</b></button></div></div>' +
      (list.length ? '<div class="sgrid">' + list.map(card).join('') + '</div>' : '<div class="empty">Aucun produit ne correspond.</div>') +
      '<p class="small muted" style="margin-top:14px">Cliquez sur un produit pour modifier toutes ses tailles d\'un coup. Le stock baisse tout seul à chaque commande et remonte si une commande est annulée ou retournée.</p>';
    var q = $('#sq'); q.oninput = function () { F.q = q.value.trim().toLowerCase(); var pos = q.selectionStart; draw(); var n = $('#sq'); n.focus(); n.setSelectionRange(pos, pos); };
    $('#sc').onchange = function () { F.cat = this.value; draw(); };
    $$('#sf button').forEach(function (b) { b.onclick = function () { F.st = b.dataset.s; draw(); }; });
    $$('.scard', v).forEach(function (c) { c.onclick = function () { edit(PS.filter(function (p) { return p.id === c.dataset.id; })[0]); }; });
  }
  function edit(p) {
    var ov = document.createElement('div'); ov.className = 'ov mid'; document.body.appendChild(ov);
    var W = {}; refs(p).forEach(function (s) { W[s.ref] = +s.stock || 0; });
    function cls(n) { return n === 0 ? ' z' : n <= LOW ? ' l' : ''; }
    function changed() { return refs(p).filter(function (s) { return W[s.ref] !== (+s.stock || 0); }); }
    ov.innerHTML = '<div class="modal"><div class="mh">' + (/\.(jpe?g|png|webp)$/i.test(p.img) ? '<img src="' + img(p.img) + '">' : '') + '<div><small>' + h(p.catn) + '</small><h2>' + h(p.name) + '</h2><span class="muted small" id="mtot"></span></div><button class="x" id="mx">×</button></div>' +
      '<div class="mb">' + p.colors.map(function (c, ci) {
        return '<div class="scol" data-ci="' + ci + '"><div class="sch"><span class="cprev" style="background:' + h(c.hex || '#ccc') + '"></span><b>' + h(c.name || 'Couleur ' + (ci + 1)) + '</b><span class="muted small ctot"></span><span class="chips" style="margin-left:auto"><button data-all="p">+1 partout</button><button data-all="0">Tout à 0</button></span></div><div class="stiles">' + c.sizes.map(function (s) {
          return '<div class="stile' + cls(W[s.ref]) + '" data-ref="' + h(s.ref) + '"><span class="sz">' + h(s.size) + '</span><div class="step"><button data-d="-1" aria-label="Retirer une pièce">−</button><input type="number" min="0" inputmode="numeric" value="' + W[s.ref] + '"><button data-d="1" aria-label="Ajouter une pièce">+</button></div><span class="lab"></span></div>';
        }).join('') + '</div></div>';
      }).join('') + '</div><div class="mf"><span class="muted small" id="mch"></span><button class="btn ghost" id="mcancel">Annuler</button><button class="btn ox" id="msave">Enregistrer</button></div></div>';
    function sync() {
      var t = 0;
      $$('.scol', ov).forEach(function (b) { var ct = 0; $$('.stile', b).forEach(function (tl) { var n = W[tl.dataset.ref]; ct += n; tl.className = 'stile' + cls(n); $('.lab', tl).textContent = n === 0 ? 'Épuisé' : n <= LOW ? 'Bientôt épuisé' : 'En stock'; var i = $('input', tl); if (document.activeElement !== i) i.value = n; }); t += ct; $('.ctot', b).textContent = ct + ' pièce' + (ct > 1 ? 's' : ''); });
      $('#mtot', ov).textContent = t + ' pièce' + (t > 1 ? 's' : '') + ' au total'; var n = changed().length; $('#mch', ov).textContent = n ? n + ' modification' + (n > 1 ? 's' : '') + ' non enregistrée' + (n > 1 ? 's' : '') : ''; $('#msave', ov).disabled = !n;
    }
    $$('.stile', ov).forEach(function (tl) { var ref = tl.dataset.ref, i = $('input', tl);
      $$('button', tl).forEach(function (b) { b.onclick = function () { W[ref] = Math.max(0, W[ref] + (+b.dataset.d)); sync(); }; });
      i.oninput = function () { W[ref] = Math.max(0, parseInt(i.value, 10) || 0); sync(); }; i.onfocus = function () { i.select(); }; i.onblur = sync; });
    $$('[data-all]', ov).forEach(function (b) { b.onclick = function () { $$('.stile', b.closest('.scol')).forEach(function (tl) { W[tl.dataset.ref] = b.dataset.all === 'p' ? W[tl.dataset.ref] + 1 : 0; }); sync(); }; });
    function close(force) { if (!force && changed().length && !confirm('Fermer sans enregistrer les modifications ?')) return; ov.remove(); }
    $('#mx', ov).onclick = $('#mcancel', ov).onclick = function () { close(); };
    ov.onclick = function (e) { if (e.target === ov) close(); };
    $('#msave', ov).onclick = function () { var ch = changed(); api('stock_save', { rows: ch.map(function (s) { return { ref: s.ref, stock: W[s.ref] }; }), name: p.name }).then(function () { ch.forEach(function (s) { s.stock = W[s.ref]; }); toast('Stock de « ' + p.name + ' » enregistré'); close(true); draw(); }).catch(function () {}); };
    sync();
  }
  api('stock_overview').then(function (j) { PS = j.rows.filter(function (p) { return p.colors.length; }); LOW = j.low; draw(); }).catch(function () {});
};

// ---------------------------------------------------------------- catégories
VIEWS.cats = function (v) {
  title('Catégories & couleurs', '<button class="btn ox" id="csave">Enregistrer les catégories</button>');
  api('cats').then(function (j) {
    var rows = j.rows, dirty = false;
    function draw() {
      v.innerHTML = '<p class="muted" style="margin-bottom:14px">Chaque catégorie apparaît sur le site avec son image, dans cet ordre. Faites glisser une carte pour changer l\'ordre.</p><div class="cgrid">' + rows.map(function (c, i) {
        var im = c.img || c.auto;
        return '<div class="ccard' + (+c.active ? '' : ' off') + '" data-i="' + i + '" draggable="true"><div class="cim">' + (im ? '<img src="' + img(im) + '" draggable="false">' : '<span class="noim">Pas encore d\'image</span>') + '<span class="cno">' + (i + 1) + '</span>' + (c.img ? '' : im ? '<span class="cauto">Image automatique</span>' : '') + '<div class="cact"><label class="btn sm">' + (c.img ? 'Changer l\'image' : 'Choisir une image') + '<input type="file" accept="image/*" hidden class="cup"></label>' + (c.img ? '<button class="btn sm cauto-b">Automatique</button>' : '') + '</div></div>' +
          '<div class="cbd"><input class="inp cn" value="' + h(c.name) + '" placeholder="Nom de la catégorie"><div class="cmeta"><span>' + (+c.n || 0) + ' produit' + (+c.n > 1 ? 's' : '') + (c.id ? ' · ' + (+c.stock || 0) + ' pièces' : '') + '</span><label class="sw2"><input type="checkbox" class="ca"' + (+c.active ? ' checked' : '') + '><i></i>' + (+c.active ? 'Visible' : 'Masquée') + '</label></div><div class="cmeta"><span class="acts" style="gap:4px"><button class="btn ghost sm mv" data-d="-1"' + (i ? '' : ' disabled') + ' title="Avancer">←</button><button class="btn ghost sm mv" data-d="1"' + (i < rows.length - 1 ? '' : ' disabled') + ' title="Reculer">→</button></span>' + (+c.n ? '<span class="small muted">Contient des produits</span>' : '<button class="btn red sm del">Supprimer</button>') + '</div></div></div>';
      }).join('') + '<button class="ccard cnew" id="cadd"><span>+</span>Nouvelle catégorie</button></div><div id="opts"></div>';
      drawOpts();
      $('#cadd').onclick = function () { read(); rows.push({ id: '', name: '', active: 1, n: 0, img: '', auto: '' }); dirty = true; draw(); var n = $$('.ccard .cn', v).pop(); if (n) n.focus(); };
      $$('.ccard[data-i]', v).forEach(function (cd) {
        var i = +cd.dataset.i, c = rows[i];
        $$('.mv', cd).forEach(function (b) { b.onclick = function () { read(); var to = i + (+b.dataset.d); rows.splice(to, 0, rows.splice(i, 1)[0]); dirty = true; draw(); }; });
        if ($('.del', cd)) $('.del', cd).onclick = function () { read(); rows.splice(i, 1); dirty = true; draw(); };
        $('.ca', cd).onchange = function () { read(); dirty = true; draw(); };
        $('.cn', cd).oninput = function () { dirty = true; };
        $('.cup', cd).onchange = function () { var f = this.files[0]; if (!f) return; read(); toast('Envoi de l\'image…'); upload(f).then(function (r) { c.img = r.url; dirty = true; toast('Image ajoutée, pensez à enregistrer'); draw(); }).catch(function () {}); };
        if ($('.cauto-b', cd)) $('.cauto-b', cd).onclick = function () { read(); c.img = ''; dirty = true; draw(); };
        cd.ondragstart = function (e) { if (e.target.closest && e.target.closest('input')) { e.preventDefault(); return; } e.dataTransfer.setData('text/plain', i); cd.classList.add('drag'); };
        cd.ondragend = function () { cd.classList.remove('drag'); };
        cd.ondragover = function (e) { e.preventDefault(); cd.classList.add('over'); }; cd.ondragleave = function () { cd.classList.remove('over'); };
        cd.ondrop = function (e) { e.preventDefault(); var from = +e.dataTransfer.getData('text/plain'); if (isNaN(from) || from === i) return; read(); rows.splice(i, 0, rows.splice(from, 1)[0]); dirty = true; draw(); };
      });
    }
    function read() { $$('.ccard[data-i]', v).forEach(function (cd) { var c = rows[+cd.dataset.i]; c.name = $('.cn', cd).value; c.active = $('.ca', cd).checked ? 1 : 0; }); }
    function drawOpts() {
      loadOpts().then(function () {
        var o = $('#opts', v); if (!o) return;
        o.innerHTML = '<div class="card" style="margin-top:22px"><h2>Nuancier de couleurs</h2><p class="small muted" style="margin-bottom:10px">Les couleurs proposées dans la fiche produit. Ajoutez vos coloris ou retirez ceux que vous ne vendez pas.</p><div class="pal">' + PALETTE.map(function (x, i) { return '<span class="sw"><i style="background:' + h(x.hex) + '"></i>' + h(x.n) + '<b data-pd="' + i + '" title="Retirer">×</b></span>'; }).join('') + '<button type="button" class="sw add">+ Nouvelle couleur</button></div></div>' +
          '<div class="card" style="margin-top:16px"><h2>Modèles de tailles</h2><p class="small muted" style="margin-bottom:10px">Un clic sur un modèle dans la fiche produit ajoute toutes ses tailles. Créez-en depuis une fiche produit avec « Enregistrer ces tailles comme modèle ».</p>' + Object.keys(PRESETS).map(function (k) { return '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--line);padding:8px 0"><span><b>' + h(k) + '</b> <span class="muted small">' + h(PRESETS[k].join(' · ')) + '</span></span><button class="btn red sm" data-sd="' + h(k) + '">Retirer</button></div>'; }).join('') + '</div>';
        $$('[data-pd]', o).forEach(function (x) { x.onclick = function () { PALETTE.splice(+x.dataset.pd, 1); saveOpts().then(drawOpts); }; });
        $('.pal .add', o).onclick = function () { newColorDialog(drawOpts); };
        $$('[data-sd]', o).forEach(function (x) { x.onclick = function () { if (!confirm('Retirer le modèle « ' + x.dataset.sd + ' » ?')) return; delete PRESETS[x.dataset.sd]; saveOpts().then(drawOpts); }; });
      }).catch(function () {});
    }
    draw();
    $('#csave').onclick = function () { read(); if (rows.some(function (c) { return !c.name.trim() && +c.n; })) return toast('Une catégorie avec des produits n\'a pas de nom', 1); api('cats_save', { rows: rows }).then(function () { CATS = []; toast('Catégories enregistrées'); VIEWS.cats(v); }).catch(function () {}); };
  }).catch(function () {});
};

// ---------------------------------------------------------------- codes promo
VIEWS.promo = function (v) {
  title('Codes promo', '<button class="btn ox" id="kadd">+ Nouveau code</button>');
  api('coupons').then(function (j) {
    v.innerHTML = (j.rows.length ? '<div class="tw"><table class="t"><tr><th>Code</th><th>Remise</th><th>Minimum</th><th>Utilisations</th><th>Expire</th><th>Actif</th><th></th></tr>' + j.rows.map(function (c) { return '<tr><td><b>' + h(c.code) + '</b></td><td>' + (c.kind === 'percent' ? c.value + ' %' : da(c.value)) + (+c.free_ship ? ' + livraison offerte' : '') + '</td><td>' + (+c.min_total ? da(c.min_total) : '—') + '</td><td>' + c.uses + (+c.max_uses ? ' / ' + c.max_uses : '') + '</td><td>' + (c.expires || '—') + '</td><td>' + (+c.active ? '<span class="pill ok">Oui</span>' : '<span class="pill">Non</span>') + '</td><td class="acts"><button class="btn ghost sm" data-e="' + h(c.code) + '">Modifier</button><button class="btn red sm" data-d="' + h(c.code) + '">×</button></td></tr>'; }).join('') + '</table></div>' : '<div class="card empty">Créez un code (ex. BIENVENUE10) à partager en story ou en publicité.</div>');
    $('#kadd').onclick = function () { edit({ code: '', kind: 'percent', value: 10, min_total: 0, max_uses: 0, uses: 0, expires: '', free_ship: 0, active: 1 }); };
    $$('[data-e]', v).forEach(function (b) { b.onclick = function () { edit(j.rows.filter(function (c) { return c.code === b.dataset.e; })[0]); }; });
    $$('[data-d]', v).forEach(function (b) { b.onclick = function () { if (confirm('Supprimer le code ' + b.dataset.d + ' ?')) api('coupon_delete', { code: b.dataset.d }).then(function () { VIEWS.promo(v); }); }; });
  }).catch(function () {});
  function edit(c) {
    var ov = document.createElement('div'); ov.className = 'ov'; document.body.appendChild(ov);
    ov.innerHTML = '<div class="drawer" style="width:min(480px,100%)"><div class="dh"><h2>Code promo</h2><button class="x">×</button></div><div class="fg">' +
      '<label class="f full"><span>Code</span><input class="inp" id="kc" value="' + h(c.code) + '" style="text-transform:uppercase"></label>' +
      '<label class="f"><span>Type</span><select class="inp" id="kk">' + opts({ percent: 'Pourcentage', fixed: 'Montant fixe (DA)' }, c.kind) + '</select></label><label class="f"><span>Valeur</span><input class="inp" id="kv" type="number" value="' + c.value + '"></label>' +
      '<label class="f"><span>Commande minimum (DA)</span><input class="inp" id="km" type="number" value="' + c.min_total + '"></label><label class="f"><span>Utilisations max (0 = illimité)</span><input class="inp" id="ku" type="number" value="' + c.max_uses + '"></label>' +
      '<label class="f"><span>Expire le</span><input class="inp" id="ke" type="date" value="' + h(c.expires || '') + '"></label><div></div>' +
      '<label class="chk"><input type="checkbox" id="kf"' + (+c.free_ship ? ' checked' : '') + '> Livraison offerte</label><label class="chk"><input type="checkbox" id="ka"' + (+c.active ? ' checked' : '') + '> Actif</label></div><br><button class="btn ox" id="ks">Enregistrer</button></div>';
    $('.x', ov).onclick = function () { ov.remove(); };
    $('#ks', ov).onclick = function () { api('coupon_save', { code: $('#kc', ov).value, kind: $('#kk', ov).value, value: $('#kv', ov).value, min_total: $('#km', ov).value, max_uses: $('#ku', ov).value, uses: c.uses, expires: $('#ke', ov).value, free_ship: $('#kf', ov).checked, active: $('#ka', ov).checked }).then(function () { ov.remove(); toast('Code enregistré'); VIEWS.promo(v); }); };
  }
};

// ---------------------------------------------------------------- livraison & transporteur
VIEWS.shipping = function (v) {
  title('Livraison & transporteur');
  Promise.all([api('carrier_get'), api('shipping'), api('settings_get')]).then(function (r) {
    var c = r[0].cfg, list = r[0].list, rows = r[1].rows, set = r[2].set;
    v.innerHTML = '<div class="grid g2"><div class="card"><h2>Société de livraison</h2><div class="fg">' +
      '<label class="f full"><span>Transporteur</span><select class="inp" id="cp">' + opts(list, c.provider) + '</select></label>' +
      '<label class="f full" id="ch"><span>Adresse Ecotrack de votre transporteur</span><input class="inp" id="chost" value="' + h(c.ecotrack_host) + '" placeholder="https://monlivreur.ecotrack.dz"></label>' +
      '<label class="f" id="cid"><span>API ID</span><input class="inp" id="cidv" value="' + h(c.id) + '"></label>' +
      '<label class="f" id="ctok"><span>Token / clé API</span><input class="inp" id="ctokv" value="' + h(c.token) + '"></label>' +
      '<label class="f" id="ckey"><span>Key</span><input class="inp" id="ckeyv" value="' + h(c.key) + '"></label>' +
      '<label class="f full" id="chook"><span>Clé secrète du webhook Yalidine (suivi automatique)</span><input class="inp" id="chookv" value="' + h(c.hook_secret) + '"><small>Adresse du webhook à déclarer chez Yalidine : <b>' + h(r[0].hook_url) + '</b></small></label>' +
      '<label class="f"><span>Wilaya de départ des colis</span><select class="inp" id="cfrom">' + rows.map(function (w) { return '<option value="' + w.code + '"' + (+w.code === +c.from_wilaya ? ' selected' : '') + '>' + w.code + ' · ' + h(w.name) + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="acts" style="margin-top:14px"><button class="btn ox" id="csv">Enregistrer</button><button class="btn ghost" id="ctest">Tester la connexion</button><button class="btn ghost" id="crates">Importer ses tarifs</button></div></div>' +
      '<div class="card help" id="chelp"></div></div>' +
      '<div class="card" style="margin-top:16px"><h2>Options</h2><div class="acts" style="gap:18px"><label class="chk">Livraison offerte dès <input class="inp" id="sfree" type="number" style="width:120px" value="' + (set.free_ship_from || 0) + '"> DA <span class="muted small">(0 = jamais)</span></label><button class="btn sm" id="sopt">Enregistrer</button></div></div>' +
      '<div class="card" style="margin-top:16px"><h2>Tarifs par wilaya</h2><div class="bar"><span class="muted small">Remplir toutes les wilayas :</span><input class="inp" id="fh" type="number" placeholder="Domicile" style="max-width:120px"><input class="inp" id="fd" type="number" placeholder="Bureau" style="max-width:120px"><button class="btn ghost sm" id="fill">Appliquer à toutes</button><button class="btn ox sm" id="wsave" style="margin-left:auto">Enregistrer les tarifs</button></div>' +
      '<div class="tw"><table class="t"><tr><th>Wilaya</th><th>Active</th><th>Domicile (DA)</th><th>Bureau / stop desk (DA)</th><th>Délai</th></tr>' + rows.map(function (w) { return '<tr data-c="' + w.code + '"><td>' + w.code + ' · ' + h(w.name) + '</td><td><input type="checkbox" class="wa"' + (+w.active ? ' checked' : '') + '></td><td><input class="inp wh" type="number" value="' + (w.home_price == null ? '' : w.home_price) + '" placeholder="non livré"></td><td><input class="inp wd" type="number" value="' + (w.desk_price == null ? '' : w.desk_price) + '" placeholder="non proposé"></td><td><input class="inp wl" value="' + h(w.delay || '') + '"></td></tr>'; }).join('') + '</table></div></div>';
    var HELP = {
      none: '<b>Envoi manuel.</b> Les commandes confirmées restent dans l\'admin ; vous les saisissez vous-même chez votre livreur. Choisissez un transporteur dans la liste pour envoyer les colis en un clic depuis chaque commande.',
      yalidine: '<b>Yalidine.</b> Dans votre espace Yalidine, menu <b>Développement → Gestion des tokens</b> : créez un token, copiez l\'<b>API ID</b> et l\'<b>API Token</b> ici. La commune est vérifiée avec la liste officielle Yalidine, et pour une livraison en bureau vous choisissez le bureau dans une liste.<br><br><b>Suivi automatique :</b> dans Yalidine, menu <b>Webhooks</b>, créez un webhook avec l\'adresse indiquée à gauche et l\'événement « parcel_status_updated », puis collez ici sa clé secrète. Les commandes passent alors toutes seules en « Livrée » ou « Retournée ».',
      procolis: '<b>ZR Express.</b> Dans votre compte ZR Express (Procolis), rubrique API : copiez le <b>Token</b> et la <b>Key</b>. Les colis sont créés « confirmés, prêts à expédier ».',
      eco: '<b>Société Ecotrack</b> (DHD, Conexlog, Rocket, World Express…). Dans le tableau de bord de votre livreur, rubrique <b>API</b> : copiez le <b>token</b> (clé API). Une seule valeur suffit.'
    };
    function upd() {
      var p = $('#cp').value, eco = p.indexOf('eco_') === 0;
      $('#ch').style.display = p === 'eco_custom' ? '' : 'none';
      $('#cid').style.display = p === 'yalidine' ? '' : 'none';
      $('#ctok').style.display = p === 'none' ? 'none' : '';
      $('#ckey').style.display = p === 'procolis' ? '' : 'none';
      $('#chook').style.display = p === 'yalidine' ? '' : 'none';
      $('#chelp').innerHTML = HELP[eco ? 'eco' : p] + '<br><br>Une fois branché : bouton <b>« Envoyer au transporteur »</b> dans chaque commande (ou plusieurs d\'un coup), numéro de suivi enregistré, et bouton <b>« Mettre à jour les suivis »</b> qui passe les colis en « Livrée » ou « Retournée » automatiquement.';
    }
    $('#cp').onchange = upd; upd();
    function saveC() { return api('carrier_save', { provider: $('#cp').value, ecotrack_host: $('#chost').value, id: $('#cidv').value, token: $('#ctokv').value, key: $('#ckeyv').value, hook_secret: $('#chookv').value, from_wilaya: $('#cfrom').value }).then(function () { ME.carrier = $('#cp').value; ME.carrierName = list[ME.carrier]; }); }
    $('#csv').onclick = function () { saveC().then(function () { toast('Transporteur enregistré'); }); };
    $('#ctest').onclick = function () { saveC().then(function () { return api('carrier_test', {}); }).then(function (j) { toast(j.msg, !j.ok); }).catch(function () {}); };
    $('#crates').onclick = function () {
      var b = this; b.disabled = true; b.textContent = 'Import…';
      saveC().then(function () { return api('carrier_rates', {}); }).then(function (j) {
        var n = Object.keys(j.rates).length;
        if (confirm(n + ' wilayas reçues du transporteur. Remplacer vos tarifs par les siens ?')) return api('carrier_rates', { apply: 1 }).then(function () { toast('Tarifs importés'); VIEWS.shipping(v); });
      }).catch(function () {}).then(function () { b.disabled = false; b.textContent = 'Importer ses tarifs'; });
    };
    $('#sopt').onclick = function () { api('settings_save', { free_ship_from: $('#sfree').value }).then(function () { toast('Options enregistrées'); }); };
    $('#fill').onclick = function () { var hh = $('#fh').value, dd = $('#fd').value; $$('tr[data-c]', v).forEach(function (tr) { if (hh !== '') $('.wh', tr).value = hh; if (dd !== '') $('.wd', tr).value = dd; }); };
    $('#wsave').onclick = function () { api('shipping_save', { rows: $$('tr[data-c]', v).map(function (tr) { return { code: tr.dataset.c, active: $('.wa', tr).checked, home_price: $('.wh', tr).value, desk_price: $('.wd', tr).value, delay: $('.wl', tr).value }; }) }).then(function () { toast('Tarifs enregistrés'); }); };
  }).catch(function () {});
};

// ---------------------------------------------------------------- pixels
VIEWS.pixels = function (v) {
  title('Pixels & publicité');
  api('pixels_get').then(function (j) {
    var p = j.px;
    v.innerHTML = '<div class="grid g2"><div class="card"><h2>Meta (Facebook & Instagram)</h2><div class="fg">' +
      '<label class="f full"><span>ID du pixel (jeu de données)</span><input class="inp" id="mi" value="' + h(p.meta_id) + '" placeholder="ex. 123456789012345"></label>' +
      '<label class="f full"><span>Jeton API de conversion (facultatif, recommandé)</span><input class="inp" id="mt" value="' + h(p.meta_token) + '"><small>Envoie aussi les commandes depuis le serveur : les ventes restent comptées même avec les bloqueurs de pub ou iOS.</small></label>' +
      '<label class="f"><span>Code de test (temporaire)</span><input class="inp" id="mx" value="' + h(p.meta_test) + '" placeholder="TEST12345"></label></div></div>' +
      '<div class="card"><h2>TikTok</h2><div class="fg"><label class="f full"><span>ID du pixel TikTok</span><input class="inp" id="ti" value="' + h(p.tiktok_id) + '" placeholder="ex. C1A2B3C4D5E6F7G8"></label>' +
      '<label class="f full"><span>Jeton Events API (facultatif, recommandé)</span><input class="inp" id="tt" value="' + h(p.tiktok_token) + '"></label></div>' +
      '<h2 style="margin-top:18px">Google Analytics 4</h2><label class="f"><span>ID de mesure</span><input class="inp" id="gi" value="' + h(p.ga4_id) + '" placeholder="G-XXXXXXXXXX"></label></div></div>' +
      '<div class="card" style="margin-top:16px"><h2>Quand compter une vente ?</h2><label class="chk"><input type="radio" name="po" value="order"' + (p.purchase_on !== 'delivered' ? ' checked' : '') + '> À la commande (recommandé pour lancer les campagnes)</label><br><br>' +
      '<label class="chk"><input type="radio" name="po" value="delivered"' + (p.purchase_on === 'delivered' ? ' checked' : '') + '> À la livraison (côté serveur, plus fiable quand il y a beaucoup de retours)</label>' +
      '<div class="acts" style="margin-top:18px"><button class="btn ox" id="psv">Enregistrer</button><button class="btn ghost" id="pts">Envoyer un événement de test</button></div></div>' +
      '<div class="card help" style="margin-top:16px"><b>Ce qui est suivi automatiquement :</b> PageView (chaque page), ViewContent (fiche produit ouverte), AddToCart (ajout au panier), InitiateCheckout (formulaire de commande ouvert), Purchase / PlaceAnOrder (commande validée, avec montant en DZD). Le même identifiant de commande est envoyé par le navigateur et par le serveur, Meta et TikTok ne comptent donc pas la vente deux fois.<br><br>' +
      '<b>Où trouver les identifiants :</b> Meta → Gestionnaire d\'événements → votre jeu de données → Paramètres (ID et « Générer un jeton d\'accès »). TikTok → Ads Manager → Outils → Événements → Web → votre pixel → Paramètres (ID et « Générer un jeton d\'accès »).<br><br>' +
      'Les liens de vos publicités peuvent garder leurs paramètres <b>utm_source</b> et <b>utm_campaign</b> : la source de chaque commande s\'affiche dans l\'admin et dans le tableau de bord.</div>';
    $('#psv').onclick = function () { save().then(function () { toast('Pixels enregistrés'); }); };
    $('#pts').onclick = function () { save().then(function () { return api('pixels_test', {}); }).then(function (r) { toast(r.msg); }).catch(function () {}); };
    function save() { return api('pixels_save', { meta_id: $('#mi').value, meta_token: $('#mt').value, meta_test: $('#mx').value, tiktok_id: $('#ti').value, tiktok_token: $('#tt').value, ga4_id: $('#gi').value, purchase_on: ($('input[name=po]:checked') || {}).value }); }
  }).catch(function () {});
};

// ---------------------------------------------------------------- réglages
VIEWS.settings = function (v) {
  title('Réglages');
  var pw = '<div class="card" style="margin-top:16px"><h2>Mon mot de passe</h2><div class="fg"><label class="f"><span>Mot de passe actuel</span><input class="inp" type="password" id="w1"></label><label class="f"><span>Nouveau (8 caractères min.)</span><input class="inp" type="password" id="w2"></label></div><br><button class="btn" id="wsv">Changer le mot de passe</button></div>';
  if (ME.role !== 'admin') { v.innerHTML = pw; bindPw(); return; }
  api('settings_get').then(function (j) {
    var s = j.set, F = function (k, l, ph, full) { return '<label class="f' + (full ? ' full' : '') + '"><span>' + l + '</span><input class="inp" data-k="' + k + '" value="' + h(s[k] || '') + '" placeholder="' + h(ph || '') + '"></label>'; };
    v.innerHTML = '<div class="grid g2"><div class="card"><h2>Boutique</h2><div class="fg">' + F('shop_name', 'Nom') + F('tel', 'Téléphone affiché') + F('whatsapp', 'WhatsApp (format 213…)', '213660390521') + F('email', 'E-mail affiché') + '</div></div>' +
      '<div class="card"><h2>Réseaux & notifications</h2><div class="fg">' + F('instagram', 'Instagram', '', 1) + F('facebook', 'Facebook', '', 1) + F('tiktok', 'TikTok', '', 1) + F('notify_email', 'E-mail(s) qui reçoivent les commandes', 'vous@exemple.com, associe@exemple.com', 1) + '</div></div></div>' +
      '<div class="grid g2" style="margin-top:16px"><div class="card"><h2>Paiement & commandes</h2><label class="chk"><input type="checkbox" data-pay="cod"' + ((s.pay_methods || []).indexOf('cod') > -1 ? ' checked' : '') + '> Paiement à la livraison</label><br><br><label class="chk"><input type="checkbox" data-pay="bm"' + ((s.pay_methods || []).indexOf('bm') > -1 ? ' checked' : '') + '> BaridiMob / CCP (paiement avant envoi)</label><br><br><div class="fg">' +
      '<label class="f full"><span>Instructions BaridiMob / CCP affichées à la cliente</span><textarea class="inp" data-k="bm_info">' + h(s.bm_info || '') + '</textarea></label>' + F('order_prefix', 'Préfixe des n° de commande', 'ZM') + '<label class="f"><span>Alerte stock bas à partir de</span><input class="inp" type="number" data-n="low_stock" value="' + (s.low_stock || 1) + '"></label>' +
      '<label class="f full"><span>Message après commande</span><textarea class="inp" data-k="confirm_msg">' + h(s.confirm_msg || '') + '</textarea></label></div></div>' +
      '</div>' + pw +
      '<div class="acts" style="margin-top:18px"><button class="btn ox" id="ssv">Enregistrer les réglages</button></div>';
    $('#ssv').onclick = function () {
      var d = { pay_methods: $$('[data-pay]', v).filter(function (c) { return c.checked; }).map(function (c) { return c.dataset.pay; }) };
      $$('[data-k]', v).forEach(function (el) { d[el.dataset.k] = el.value; }); $$('[data-n]', v).forEach(function (el) { d[el.dataset.n] = el.value; });
      api('settings_save', d).then(function () { toast('Réglages enregistrés'); }); };
    bindPw();
  }).catch(function () {});
  function bindPw() { $('#wsv').onclick = function () { api('password', { old: $('#w1').value, new: $('#w2').value }).then(function () { toast('Mot de passe changé'); $('#w1').value = $('#w2').value = ''; }); }; }
};

// ---------------------------------------------------------------- équipe & journal
VIEWS.team = function (v) {
  title('Équipe & journal', '<button class="btn ox" id="uadd">+ Ajouter un compte</button>');
  Promise.all([api('users'), api('log')]).then(function (r) {
    v.innerHTML = '<div class="card"><h2>Comptes</h2><div class="tw"><table class="t"><tr><th>Identifiant</th><th>Nom</th><th>Rôle</th><th>Dernière connexion</th><th>Actif</th><th></th></tr>' + r[0].rows.map(function (u) { return '<tr><td><b>' + h(u.username) + '</b></td><td>' + h(u.name) + '</td><td>' + (u.role === 'admin' ? 'Administratrice' : 'Confirmatrice') + '</td><td class="small">' + (u.last_login ? dt(u.last_login) : '—') + '</td><td>' + (+u.active ? '<span class="pill ok">Oui</span>' : '<span class="pill">Non</span>') + '</td><td><button class="btn ghost sm" data-u="' + h(u.username) + '">Modifier</button></td></tr>'; }).join('') + '</table></div>' +
      '<p class="small muted" style="margin-top:10px">Une <b>confirmatrice</b> voit uniquement les commandes et les clientes : elle appelle, confirme, note et envoie au transporteur, sans accès aux chiffres, produits ni réglages.</p></div>' +
      '<div class="card" style="margin-top:16px"><h2>Journal des actions</h2><div class="tw"><table class="t">' + r[1].rows.map(function (l) { return '<tr><td class="small" style="white-space:nowrap">' + dt(l.t) + '</td><td><b>' + h(l.user) + '</b></td><td>' + h(l.action) + '</td></tr>'; }).join('') + '</table></div></div>';
    $('#uadd').onclick = function () { edit({ username: '', name: '', role: 'confirm', active: 1 }, true); };
    $$('[data-u]', v).forEach(function (b) { b.onclick = function () { edit(r[0].rows.filter(function (u) { return u.username === b.dataset.u; })[0]); }; });
  }).catch(function () {});
  function edit(u, isNew) {
    var ov = document.createElement('div'); ov.className = 'ov'; document.body.appendChild(ov);
    ov.innerHTML = '<div class="drawer" style="width:min(460px,100%)"><div class="dh"><h2>' + (isNew ? 'Nouveau compte' : h(u.username)) + '</h2><button class="x">×</button></div><div class="fg">' +
      '<label class="f full"><span>Identifiant</span><input class="inp" id="uu" value="' + h(u.username) + '"' + (isNew ? '' : ' readonly') + '></label><label class="f full"><span>Nom</span><input class="inp" id="un" value="' + h(u.name) + '"></label>' +
      '<label class="f full"><span>Rôle</span><select class="inp" id="ur">' + opts({ confirm: 'Confirmatrice (commandes uniquement)', admin: 'Administratrice (tout)' }, u.role) + '</select></label>' +
      '<label class="f full"><span>' + (isNew ? 'Mot de passe' : 'Nouveau mot de passe (laisser vide pour garder)') + '</span><input class="inp" id="up" type="text" autocomplete="off"></label><label class="chk"><input type="checkbox" id="ua"' + (+u.active ? ' checked' : '') + '> Compte actif</label></div><br><button class="btn ox" id="us">Enregistrer</button></div>';
    $('.x', ov).onclick = function () { ov.remove(); };
    $('#us', ov).onclick = function () { api('user_save', { username: $('#uu', ov).value, name: $('#un', ov).value, role: $('#ur', ov).value, pass: $('#up', ov).value, active: $('#ua', ov).checked }).then(function () { ov.remove(); toast('Compte enregistré'); VIEWS.team(v); }); };
  }
};

boot();
})();
