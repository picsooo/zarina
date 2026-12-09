<?php
// API de l'espace d'administration (connexion obligatoire sauf login)
require __DIR__ . '/lib.php';
require __DIR__ . '/carriers.php';

$secure = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
session_name('zmadm');
session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'httponly' => true, 'samesite' => 'Strict', 'secure' => $secure]);
session_start();
if (($_SERVER['HTTP_X_ZM'] ?? '') !== '1') fail('Requête refusée', 403); // anti-CSRF

$a = (string)($_GET['a'] ?? '');
$b = ($_SERVER['REQUEST_METHOD'] === 'POST' && empty($_FILES)) ? body() : [];
$pdo = db();

if ($a === 'login') {
    $_SESSION['fails'] = $_SESSION['fails'] ?? 0;
    if ($_SESSION['fails'] >= 5 && ($_SESSION['fail_t'] ?? 0) > time() - 300) fail('Trop de tentatives. Réessayez dans 5 minutes.', 429);
    $st = $pdo->prepare('SELECT * FROM zm_users WHERE username=? AND active=1');
    $st->execute([trim((string)($b['user'] ?? ''))]);
    $u = $st->fetch();
    if (!$u || !password_verify((string)($b['pass'] ?? ''), $u['pass'])) {
        $_SESSION['fails']++; $_SESSION['fail_t'] = time(); usleep(700000);
        fail('Identifiant ou mot de passe incorrect', 401);
    }
    session_regenerate_id(true);
    $_SESSION = ['uid' => (int)$u['id'], 'user' => $u['username'], 'role' => $u['role'], 'name' => $u['name']];
    $pdo->prepare('UPDATE zm_users SET last_login=? WHERE id=?')->execute([time(), $u['id']]);
    zm_log($u['username'], 'Connexion');
    json_out(['ok' => true]);
}
if ($a === 'logout') { $_SESSION = []; session_destroy(); json_out(['ok' => true]); }
if (empty($_SESSION['uid'])) fail('Non connecté', 401);
$ME = $_SESSION['user'];
$ROLE = $_SESSION['role'];
// La confirmatrice ne voit que les commandes et les clientes
$CONF_OK = ['me', 'orders', 'order', 'order_save', 'order_call', 'orders_bulk', 'customers', 'password', 'carrier_send', 'export', 'yal_centers', 'yal_communes', 'stock_overview', 'order_create', 'customer', 'todo'];
if ($ROLE !== 'admin' && !in_array($a, $CONF_OK, true)) fail('Accès réservé à l\'administrateur', 403);

$J = fn($v) => json_encode($v, JSON_UNESCAPED_UNICODE);
$one = function (string $q, array $p = []) use ($pdo) { $s = $pdo->prepare($q); $s->execute($p); return $s->fetch(); };
$all = function (string $q, array $p = []) use ($pdo) { $s = $pdo->prepare($q); $s->execute($p); return $s->fetchAll(); };

function order_full(PDO $pdo, int $id): ?array {
    $s = $pdo->prepare('SELECT * FROM zm_orders WHERE id=?'); $s->execute([$id]);
    $o = $s->fetch();
    if (!$o) return null;
    $s = $pdo->prepare('SELECT * FROM zm_order_items WHERE order_id=?'); $s->execute([$id]);
    $o['items'] = $s->fetchAll();
    $o['history'] = jd($o['history']);
    $o['utm'] = jd($o['utm']);
    $s = $pdo->prepare("SELECT COUNT(*) n, SUM(status='delivered') d, SUM(status='returned') r, SUM(status='cancelled') c FROM zm_orders WHERE tel=?"); $s->execute([$o['tel']]);
    $o['client'] = $s->fetch();
    $s = $pdo->prepare('SELECT reason FROM zm_blacklist WHERE tel=?'); $s->execute([$o['tel']]);
    $o['blacklisted'] = $s->fetchColumn() ?: null;
    $s = $pdo->prepare('SELECT name FROM zm_wilayas WHERE code=?'); $s->execute([$o['wilaya']]);
    $o['wname'] = (string)($s->fetchColumn() ?: '');
    return $o;
}

/** Changement de statut avec remise en stock si besoin */
function set_status(PDO $pdo, array $o, string $new, string $user, string $extra = ''): void {
    if (!in_array($new, ZM_STATUSES, true) || $new === $o['status']) return;
    $was = in_array($o['status'], ZM_RESTOCK, true);
    $now = in_array($new, ZM_RESTOCK, true);
    $s = $pdo->prepare('SELECT ref, qty FROM zm_order_items WHERE order_id=?'); $s->execute([$o['id']]);
    $items = $s->fetchAll();
    if (!$was && $now) foreach ($items as $i) $pdo->prepare('UPDATE zm_variants SET stock=stock+? WHERE ref=?')->execute([$i['qty'], $i['ref']]);
    if ($was && !$now) foreach ($items as $i) $pdo->prepare('UPDATE zm_variants SET stock=stock-? WHERE ref=?')->execute([$i['qty'], $i['ref']]);
    $h = is_array($o['history']) ? $o['history'] : jd($o['history']);
    $h[] = ['s' => $new, 't' => time(), 'u' => $user] + ($extra !== '' ? ['x' => $extra] : []);
    $pdo->prepare('UPDATE zm_orders SET status=?, updated=?, history=? WHERE id=?')->execute([$new, time(), json_encode($h, JSON_UNESCAPED_UNICODE), $o['id']]);
    // Pixel « achat » envoyé à la livraison si choisi dans Pixels
    if ($new === 'delivered' && ((settings()['pixels']['purchase_on'] ?? 'order') === 'delivered')) {
        $s = $pdo->prepare('SELECT product_id,name,qty,price FROM zm_order_items WHERE order_id=?'); $s->execute([$o['id']]);
        try { server_purchase($o, $s->fetchAll(), is_array($o['utm'] ?? null) ? $o['utm'] : jd($o['utm'] ?? '')); } catch (Throwable $e) { error_log('ZM capi: ' . $e->getMessage()); }
    }
}

function product_full(PDO $pdo, string $id): ?array {
    $s = $pdo->prepare('SELECT * FROM zm_products WHERE id=?'); $s->execute([$id]);
    $p = $s->fetch(); if (!$p) return null;
    $s = $pdo->prepare('SELECT * FROM zm_colors WHERE product_id=? ORDER BY sort,id'); $s->execute([$id]);
    $cols = $s->fetchAll();
    $s = $pdo->prepare('SELECT * FROM zm_variants WHERE product_id=? ORDER BY sort,id'); $s->execute([$id]);
    $vars = $s->fetchAll();
    foreach ($cols as &$c) { $c['imgs'] = jd($c['imgs']); $c['sizes'] = array_values(array_map(fn($v) => ['size' => $v['size'], 'stock' => (int)$v['stock'], 'price' => $v['price'] === null ? null : (int)$v['price'], 'ref' => $v['ref']], array_filter($vars, fn($v) => (int)$v['color_id'] === (int)$c['id']))); }
    $p['colors'] = $cols;
    return $p;
}

switch ($a) {

case 'me': {
    $s = settings();
    $new = (int)$pdo->query("SELECT COUNT(*) FROM zm_orders WHERE status='new'")->fetchColumn();
    json_out(['ok' => true, 'user' => $ME, 'name' => $_SESSION['name'] ?? $ME, 'role' => $ROLE, 'new' => $new, 'lastId' => (int)$pdo->query('SELECT COALESCE(MAX(id),0) FROM zm_orders')->fetchColumn(), 'shop' => $s['shop_name'] ?? 'Zarina',
        'statuses' => ZM_STATUS_FR, 'carrier' => carrier_cfg()['provider'], 'carrierName' => carrier_name(carrier_cfg()['provider']), 'maquette' => !empty($s['maquette'])]);
}

case 'todo': {
    $c = fn(string $q) => (int)$pdo->query($q)->fetchColumn();
    $low = (int)(settings()['low_stock'] ?? 1);
    json_out(['ok' => true,
        'new' => $c("SELECT COUNT(*) FROM zm_orders WHERE status='new'"),
        'recall' => $c("SELECT COUNT(*) FROM zm_orders WHERE status IN ('noanswer','postponed')"),
        'toship' => $c("SELECT COUNT(*) FROM zm_orders WHERE status='confirmed'"),
        'transit' => $c("SELECT COUNT(*) FROM zm_orders WHERE status='shipped'"),
        'late' => $c("SELECT COUNT(*) FROM zm_orders WHERE status='new' AND created<" . (time() - 86400)),
        'out' => $c("SELECT COUNT(*) FROM zm_products p WHERE p.active=1 AND COALESCE((SELECT SUM(stock) FROM zm_variants v WHERE v.product_id=p.id),0)=0"),
        'lowv' => $c("SELECT COUNT(*) FROM zm_variants v JOIN zm_products p ON p.id=v.product_id WHERE p.active=1 AND v.stock<=$low"),
        'noprice' => $c("SELECT COUNT(*) FROM zm_products WHERE active=1 AND price=0"),
        'nophoto' => $c("SELECT COUNT(*) FROM zm_products p WHERE p.active=1 AND NOT EXISTS (SELECT 1 FROM zm_colors c WHERE c.product_id=p.id AND c.imgs LIKE '%.%')"),
    ]);
}

// ---------------------------------------------------------------- Tableau de bord & statistiques
case 'stats': {
    $days = max(7, min(365, (int)($_GET['d'] ?? 30)));
    $t0 = strtotime('today') - ($days - 1) * 86400;
    $d0 = date('Y-m-d', $t0);
    $ok = "status NOT IN ('cancelled','returned')";
    $today = $one("SELECT COUNT(*) n, COALESCE(SUM(total),0) ca FROM zm_orders WHERE $ok AND created>=?", [strtotime('today')]);
    $per = $one("SELECT COUNT(*) n, COALESCE(SUM(total),0) ca, COALESCE(SUM(shipping),0) sh FROM zm_orders WHERE $ok AND created>=?", [$t0]);
    $allp = $one('SELECT COUNT(*) n FROM zm_orders WHERE created>=?', [$t0]);
    $status = [];
    foreach ($all('SELECT status, COUNT(*) n FROM zm_orders WHERE created>=? GROUP BY status', [$t0]) as $r) $status[$r['status']] = (int)$r['n'];
    $series = [];
    for ($i = $days - 1; $i >= 0; $i--) $series[date('Y-m-d', strtotime('today') - $i * 86400)] = ['n' => 0, 'ca' => 0, 'v' => 0];
    foreach ($all("SELECT created, total FROM zm_orders WHERE $ok AND created>=?", [$t0]) as $r) { $k = date('Y-m-d', (int)$r['created']); if (isset($series[$k])) { $series[$k]['n']++; $series[$k]['ca'] += (int)$r['total']; } }
    foreach ($all('SELECT day, COUNT(*) n FROM zm_visits WHERE day>=? GROUP BY day', [$d0]) as $r) if (isset($series[$r['day']])) $series[$r['day']]['v'] = (int)$r['n'];
    $visits = (int)$one('SELECT COUNT(*) n FROM zm_visits WHERE day>=?', [$d0])['n'];
    $ev = [];
    foreach ($all('SELECT ev, SUM(n) n FROM zm_events WHERE day>=? GROUP BY ev', [$d0]) as $r) $ev[$r['ev']] = (int)$r['n'];
    $src = $all('SELECT src, COUNT(*) n FROM zm_visits WHERE day>=? GROUP BY src ORDER BY n DESC LIMIT 8', [$d0]);
    $srcOrders = [];
    foreach ($all("SELECT src, COUNT(*) n, SUM(total) ca FROM zm_orders WHERE $ok AND created>=? GROUP BY src", [$t0]) as $r) $srcOrders[$r['src'] ?: 'direct'] = ['n' => (int)$r['n'], 'ca' => (int)$r['ca']];
    $dev = [];
    foreach ($all('SELECT dev, COUNT(*) n FROM zm_visits WHERE day>=? GROUP BY dev', [$d0]) as $r) $dev[$r['dev']] = (int)$r['n'];
    $views = [];
    foreach ($all("SELECT pid, SUM(n) n FROM zm_events WHERE day>=? AND ev='view' GROUP BY pid", [$d0]) as $r) $views[$r['pid']] = (int)$r['n'];
    $top = $all("SELECT i.product_id, MAX(i.name) name, SUM(i.qty) q, SUM(i.total) ca FROM zm_order_items i JOIN zm_orders o ON o.id=i.order_id WHERE o.$ok AND o.created>=? GROUP BY i.product_id ORDER BY q DESC LIMIT 8", [$t0]);
    foreach ($top as &$t) $t['views'] = $views[$t['product_id']] ?? 0;
    unset($t);
    $names = [];
    foreach ($pdo->query('SELECT id,name FROM zm_products') as $p) $names[$p['id']] = $p['name'];
    arsort($views);
    $topViews = [];
    foreach (array_slice($views, 0, 8, true) as $pid => $n) $topViews[] = ['id' => $pid, 'name' => $names[$pid] ?? $pid, 'views' => $n];
    $wil = $all("SELECT o.wilaya, w.name, COUNT(*) n, SUM(o.total) ca FROM zm_orders o LEFT JOIN zm_wilayas w ON w.code=o.wilaya WHERE o.$ok AND o.created>=? GROUP BY o.wilaya, w.name ORDER BY n DESC LIMIT 10", [$t0]);
    $low = (int)(settings()['low_stock'] ?? 1);
    $lowStock = $all('SELECT v.ref, v.size, v.stock, p.name, p.id pid, c.name color FROM zm_variants v JOIN zm_products p ON p.id=v.product_id LEFT JOIN zm_colors c ON c.id=v.color_id WHERE p.active=1 AND v.stock<=? ORDER BY v.stock, p.name LIMIT 30', [$low]);
    $deliv = (int)($status['delivered'] ?? 0); $ret = (int)($status['returned'] ?? 0);
    $conf = array_sum(array_intersect_key($status, array_flip(['confirmed', 'shipped', 'delivered', 'returned'])));
    json_out(['ok' => true, 'days' => $days, 'today' => $today, 'period' => $per, 'ordersAll' => (int)$allp['n'], 'avg' => $per['n'] ? (int)round($per['ca'] / $per['n']) : 0,
        'status' => $status, 'series' => $series, 'visits' => $visits, 'events' => $ev, 'sources' => $src, 'srcOrders' => $srcOrders, 'devices' => $dev,
        'conv' => $visits ? round(100 * $allp['n'] / $visits, 2) : 0, 'confirmRate' => $allp['n'] ? round(100 * $conf / $allp['n']) : 0,
        'deliveryRate' => ($deliv + $ret) ? round(100 * $deliv / ($deliv + $ret)) : null, 'top' => $top, 'topViews' => $topViews, 'wilayas' => $wil, 'low' => $lowStock, 'lowLimit' => $low]);
}

// ---------------------------------------------------------------- Commandes
case 'orders': {
    $w = []; $p = [];
    $stt = (string)($_GET['s'] ?? '');
    if ($stt !== '' && in_array($stt, ZM_STATUSES, true)) { $w[] = 'status=?'; $p[] = $stt; }
    $q = trim((string)($_GET['q'] ?? ''));
    if ($q !== '') { $w[] = '(num LIKE ? OR name LIKE ? OR tel LIKE ? OR tracking LIKE ?)'; $l = "%$q%"; array_push($p, $l, $l, '%' . norm_tel($q) . '%', $l); }
    if (!empty($_GET['from'])) { $w[] = 'created>=?'; $p[] = strtotime((string)$_GET['from']); }
    if (!empty($_GET['to'])) { $w[] = 'created<?'; $p[] = strtotime((string)$_GET['to']) + 86400; }
    $where = $w ? 'WHERE ' . implode(' AND ', $w) : '';
    $page = max(1, (int)($_GET['p'] ?? 1));
    $total = (int)$one("SELECT COUNT(*) n FROM zm_orders $where", $p)['n'];
    $rows = $all("SELECT o.id,o.num,o.created,o.status,o.name,o.tel,o.wilaya,o.commune,o.mode,o.total,o.calls,o.src,o.tracking,o.carrier_status,o.flags,(SELECT SUM(qty) FROM zm_order_items i WHERE i.order_id=o.id) items, w.name wname FROM zm_orders o LEFT JOIN zm_wilayas w ON w.code=o.wilaya $where ORDER BY o.created DESC LIMIT 50 OFFSET " . (($page - 1) * 50), $p);
    $counts = [];
    foreach ($pdo->query('SELECT status, COUNT(*) n FROM zm_orders GROUP BY status') as $r) $counts[$r['status']] = (int)$r['n'];
    json_out(['ok' => true, 'rows' => $rows, 'total' => $total, 'page' => $page, 'counts' => $counts]);
}
case 'order': {
    $o = order_full($pdo, (int)($_GET['id'] ?? 0));
    if (!$o) fail('Commande introuvable', 404);
    json_out(['ok' => true, 'order' => $o, 'communes' => array_map(fn($c) => $c[0], default_communes()[(string)$o['wilaya']] ?? [])]);
}
case 'order_save': {
    $o = order_full($pdo, (int)($b['id'] ?? 0));
    if (!$o) fail('Commande introuvable', 404);
    $f = [];
    foreach (['name', 'tel', 'tel2', 'commune', 'addr', 'admin_note'] as $k) if (array_key_exists($k, $b)) $f[$k] = mb_substr(trim((string)$b[$k]), 0, $k === 'admin_note' ? 2000 : 255);
    if (isset($f['tel'])) $f['tel'] = norm_tel($f['tel']);
    if (isset($b['wilaya'])) $f['wilaya'] = max(1, min(58, (int)$b['wilaya']));
    if (isset($b['mode']) && in_array($b['mode'], ['home', 'desk', 'shop'], true)) $f['mode'] = $b['mode'];
    if (isset($b['shipping'])) { $f['shipping'] = max(0, (int)$b['shipping']); $f['total'] = max(0, (int)$o['subtotal'] - (int)$o['discount']) + $f['shipping']; }
    if ($f) {
        $f['updated'] = time();
        $pdo->prepare('UPDATE zm_orders SET ' . implode(',', array_map(fn($k) => "$k=?", array_keys($f))) . ' WHERE id=?')->execute([...array_values($f), $o['id']]);
    }
    if (!empty($b['status']) && $b['status'] !== $o['status']) {
        $o2 = order_full($pdo, (int)$o['id']);
        set_status($pdo, $o2, (string)$b['status'], $ME, (string)($b['reason'] ?? ''));
        zm_log($ME, "Commande {$o['num']} → " . (ZM_STATUS_FR[$b['status']] ?? $b['status']));
    }
    json_out(['ok' => true, 'order' => order_full($pdo, (int)$o['id'])]);
}
case 'order_create': {
    // Commande saisie à la main (Instagram, WhatsApp, téléphone) : même stock, mêmes statistiques
    $name = mb_substr(trim((string)($b['name'] ?? '')), 0, 120);
    $tel = norm_tel((string)($b['tel'] ?? '')); $tel2 = norm_tel((string)($b['tel2'] ?? ''));
    $w = (int)($b['wilaya'] ?? 0); $mode = (string)($b['mode'] ?? '');
    $commune = mb_substr(trim((string)($b['commune'] ?? '')), 0, 100); $addr = mb_substr(trim((string)($b['addr'] ?? '')), 0, 255);
    $items = (array)($b['items'] ?? []);
    if ($name === '') fail('Indiquez le nom de la cliente');
    if (!preg_match('/^0[5-7]\d{8}$/', $tel)) fail('Numéro de téléphone invalide (10 chiffres, ex. 0661234567)');
    if ($w < 1 || $w > 58) fail('Choisissez la wilaya');
    if (!in_array($mode, ['home', 'desk'], true)) fail('Choisissez le mode de livraison');
    if (!$items) fail('Ajoutez au moins un article');
    $ship = ($b['shipping'] ?? '') !== '' ? max(0, (int)$b['shipping']) : (ship_price($w, $mode) ?? 0);
    $disc = max(0, (int)($b['discount'] ?? 0));
    $status = ($b['status'] ?? '') === 'new' ? 'new' : 'confirmed';
    $src = substr(preg_replace('/[^a-z0-9_.-]/', '', strtolower((string)($b['src'] ?? 'instagram'))) ?: 'direct', 0, 40);
    $inTx = false;
    try {
        if (is_mysql()) $pdo->beginTransaction(); else $pdo->exec('BEGIN IMMEDIATE');
        $inTx = true;
        $get = $pdo->prepare('SELECT v.*, p.name pname, p.price pprice, c.name cname FROM zm_variants v JOIN zm_products p ON p.id=v.product_id LEFT JOIN zm_colors c ON c.id=v.color_id WHERE v.ref=?');
        $dec = $pdo->prepare('UPDATE zm_variants SET stock=stock-? WHERE ref=? AND stock>=?');
        $lines = []; $sub = 0;
        foreach ($items as $it) {
            $q = max(1, min(50, (int)($it['q'] ?? 1)));
            $get->execute([(string)($it['ref'] ?? '')]); $v = $get->fetch();
            if (!$v) throw new RuntimeException('Article introuvable');
            $price = ($it['price'] ?? '') !== '' ? max(0, (int)$it['price']) : ($v['price'] !== null ? (int)$v['price'] : (int)$v['pprice']);
            if ($price <= 0) throw new RuntimeException($v['pname'] . ' : indiquez un prix');
            $dec->execute([$q, $v['ref'], $q]);
            if ($dec->rowCount() !== 1) throw new RuntimeException('Plus assez de stock : ' . $v['pname'] . ' ' . $v['cname'] . ' taille ' . $v['size']);
            $sub += $price * $q;
            $lines[] = [$v['product_id'], $v['ref'], $v['pname'], (string)$v['cname'], $v['size'], $q, $price, $price * $q];
        }
        $disc = min($disc, $sub); $total = $sub - $disc + $ship;
        $pre = preg_replace('/[^A-Z0-9]/', '', strtoupper((string)(settings()['order_prefix'] ?? 'ZM'))) ?: 'ZM';
        $chk = $pdo->prepare('SELECT 1 FROM zm_orders WHERE num=?');
        do { $num = $pre . random_int(10000, 99999); $chk->execute([$num]); } while ($chk->fetch());
        $flags = [];
        if ((int)$one('SELECT COUNT(*) n FROM zm_orders WHERE tel=? AND created>?', [$tel, time() - 86400])['n'] > 0) $flags[] = 'doublon';
        if ((int)$one("SELECT COUNT(*) n FROM zm_orders WHERE tel=? AND status='returned'", [$tel])['n'] > 0) $flags[] = 'retours';
        $now = time();
        $hist = [['s' => 'new', 't' => $now, 'u' => $ME, 'x' => 'Saisie manuelle']];
        if ($status === 'confirmed') $hist[] = ['s' => 'confirmed', 't' => $now, 'u' => $ME];
        $pdo->prepare('INSERT INTO zm_orders (num,created,updated,status,name,tel,tel2,wilaya,commune,addr,mode,pay,note,admin_note,subtotal,discount,coupon,shipping,total,history,calls,src,utm,carrier,tracking,label,carrier_status,ip,flags) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,0,?,?,\'\',\'\',\'\',\'\',\'\',?)')
            ->execute([$num, $now, $now, $status, $name, $tel, $tel2, $w, $commune, $addr, $mode, 'cod', '', mb_substr(trim((string)($b['admin_note'] ?? '')), 0, 600), $sub, $disc, null, $ship, $total, json_encode($hist, JSON_UNESCAPED_UNICODE), $src, '{"manual":"1"}', implode(',', $flags)]);
        $oid = (int)$pdo->lastInsertId();
        $ins = $pdo->prepare('INSERT INTO zm_order_items (order_id,product_id,ref,name,color,size,qty,price,total) VALUES (?,?,?,?,?,?,?,?,?)');
        foreach ($lines as $l) $ins->execute([$oid, ...$l]);
        if (is_mysql()) $pdo->commit(); else $pdo->exec('COMMIT');
        $inTx = false;
    } catch (Throwable $e) {
        if ($inTx) { try { if (is_mysql()) $pdo->rollBack(); else $pdo->exec('ROLLBACK'); } catch (Throwable $x) {} }
        fail($e instanceof RuntimeException ? $e->getMessage() : 'Enregistrement impossible, réessayez.', 409);
    }
    zm_log($ME, 'Commande saisie à la main : ' . $num);
    json_out(['ok' => true, 'id' => $oid, 'num' => $num]);
}
case 'customer': {
    $tel = norm_tel((string)($_GET['tel'] ?? ''));
    $rows = $all('SELECT o.id,o.num,o.created,o.status,o.total,o.wilaya,o.commune,o.tracking,(SELECT SUM(qty) FROM zm_order_items i WHERE i.order_id=o.id) items, w.name wname FROM zm_orders o LEFT JOIN zm_wilayas w ON w.code=o.wilaya WHERE o.tel=? ORDER BY o.created DESC LIMIT 100', [$tel]);
    $its = $all('SELECT i.name, SUM(i.qty) q FROM zm_order_items i JOIN zm_orders o ON o.id=i.order_id WHERE o.tel=? GROUP BY i.name ORDER BY q DESC LIMIT 8', [$tel]);
    $bl = $one('SELECT reason FROM zm_blacklist WHERE tel=?', [$tel]);
    json_out(['ok' => true, 'rows' => $rows, 'items' => $its, 'bl' => $bl ? $bl['reason'] : null]);
}
case 'order_call': {
    $o = order_full($pdo, (int)($b['id'] ?? 0));
    if (!$o) fail('Commande introuvable', 404);
    $pdo->prepare('UPDATE zm_orders SET calls=calls+1, updated=? WHERE id=?')->execute([time(), $o['id']]);
    if (!empty($b['noanswer'])) set_status($pdo, order_full($pdo, (int)$o['id']), 'noanswer', $ME, 'Appel sans réponse');
    json_out(['ok' => true, 'order' => order_full($pdo, (int)$o['id'])]);
}
case 'orders_bulk': {
    $ids = array_map('intval', (array)($b['ids'] ?? []));
    $st = (string)($b['status'] ?? '');
    $n = 0;
    foreach ($ids as $id) { $o = order_full($pdo, $id); if ($o && in_array($st, ZM_STATUSES, true)) { set_status($pdo, $o, $st, $ME); $n++; } }
    zm_log($ME, "$n commandes → " . (ZM_STATUS_FR[$st] ?? $st));
    json_out(['ok' => true, 'n' => $n]);
}
case 'order_delete': {
    $o = order_full($pdo, (int)($b['id'] ?? 0));
    if (!$o) fail('Commande introuvable', 404);
    if (!in_array($o['status'], ZM_RESTOCK, true)) set_status($pdo, $o, 'cancelled', $ME);
    $pdo->prepare('DELETE FROM zm_order_items WHERE order_id=?')->execute([$o['id']]);
    $pdo->prepare('DELETE FROM zm_orders WHERE id=?')->execute([$o['id']]);
    zm_log($ME, "Commande {$o['num']} supprimée");
    json_out(['ok' => true]);
}
case 'export': {
    $rows = $all('SELECT o.*, w.name wname FROM zm_orders o LEFT JOIN zm_wilayas w ON w.code=o.wilaya ORDER BY created DESC');
    header('Content-Type: text/csv; charset=utf-8');
    header('Content-Disposition: attachment; filename="commandes-zarina-' . date('Y-m-d') . '.csv"');
    $out = fopen('php://output', 'w');
    fwrite($out, "\xEF\xBB\xBF");
    fputcsv($out, ['N°', 'Date', 'Statut', 'Cliente', 'Téléphone', 'Wilaya', 'Commune', 'Adresse', 'Livraison', 'Articles', 'Sous-total', 'Remise', 'Frais', 'Total', 'Transporteur', 'Suivi', 'Source', 'Note'], ';');
    $it = $pdo->prepare('SELECT qty,name,color,size FROM zm_order_items WHERE order_id=?');
    foreach ($rows as $r) {
        $it->execute([$r['id']]);
        $art = implode(' | ', array_map(fn($i) => "{$i['qty']}x {$i['name']} {$i['color']} {$i['size']}", $it->fetchAll()));
        fputcsv($out, [$r['num'], date('d/m/Y H:i', (int)$r['created']), ZM_STATUS_FR[$r['status']] ?? $r['status'], $r['name'], $r['tel'], $r['wname'], $r['commune'], $r['addr'], $r['mode'], $art, $r['subtotal'], $r['discount'], $r['shipping'], $r['total'], $r['carrier'], $r['tracking'], $r['src'], $r['note']], ';');
    }
    exit;
}

// ---------------------------------------------------------------- Transporteur
case 'carrier_get': {
    $c = carrier_cfg();
    $mask = fn($v) => $v ? substr((string)$v, 0, 4) . str_repeat('•', 8) : '';
    json_out(['ok' => true, 'cfg' => ['provider' => $c['provider'], 'ecotrack_host' => $c['ecotrack_host'] ?? '', 'id' => $c['id'] ?? '', 'token' => $mask($c['token'] ?? ''), 'key' => $mask($c['key'] ?? ''), 'hook_secret' => $mask($c['hook_secret'] ?? ''),
        'from_wilaya' => (int)($c['from_wilaya'] ?? 16), 'auto_send' => !empty($c['auto_send'])], 'list' => carrier_list(),
        'hook_url' => (((!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https://' : 'http://') . ($_SERVER['HTTP_HOST'] ?? '') . preg_replace('#/admin\.php$#', '/yalidine-hook.php', (string)($_SERVER['SCRIPT_NAME'] ?? '')))]);
}
case 'carrier_save': {
    $c = carrier_cfg();
    $p = (string)($b['provider'] ?? 'none');
    if (!isset(carrier_list()[$p])) fail('Transporteur inconnu');
    $c['provider'] = $p;
    $c['ecotrack_host'] = trim((string)($b['ecotrack_host'] ?? ''));
    $c['id'] = trim((string)($b['id'] ?? ''));
    foreach (['token', 'key', 'hook_secret'] as $k) if (isset($b[$k]) && !str_contains((string)$b[$k], '•')) $c[$k] = trim((string)$b[$k]);
    $c['from_wilaya'] = max(1, min(58, (int)($b['from_wilaya'] ?? 16)));
    set_setting('carrier', $c);
    zm_log($ME, 'Transporteur : ' . carrier_name($p));
    json_out(['ok' => true]);
}
case 'yal_centers': {
    $c = carrier_cfg();
    if ($c['provider'] !== 'yalidine') fail('Yalidine n\'est pas le transporteur choisi');
    json_out(['ok' => true, 'rows' => yal_centers($c, max(1, min(58, (int)($_GET['w'] ?? 16))))]);
}
case 'yal_communes': {
    $c = carrier_cfg();
    if ($c['provider'] !== 'yalidine') fail('Yalidine n\'est pas le transporteur choisi');
    $w = max(1, min(58, (int)($_GET['w'] ?? 16)));
    json_out(['ok' => true, 'rows' => array_values(array_map(fn($x) => (string)$x['name'], array_filter(yal_list($c, 'communes', ['wilaya_id' => $w]), fn($x) => !empty($x['is_deliverable']))))]);
}
case 'carrier_test': { [$ok, $msg] = carrier_test(carrier_cfg()); json_out(['ok' => $ok, 'msg' => $msg]); }
case 'carrier_send': {
    $c = carrier_cfg();
    if ($c['provider'] === 'none') fail('Choisissez d\'abord un transporteur dans « Livraison »');
    $ids = array_map('intval', (array)($b['ids'] ?? [$b['id'] ?? 0]));
    $res = [];
    foreach ($ids as $id) {
        $o = order_full($pdo, $id);
        if (!$o) continue;
        if ($o['tracking']) { $res[] = ['num' => $o['num'], 'ok' => false, 'msg' => 'Déjà envoyée (' . $o['tracking'] . ')']; continue; }
        [$ok, $msg, $label] = carrier_send($o, $o['items'], $c, ['stopdesk_id' => $b['stopdesk_id'] ?? '', 'commune' => $b['commune'] ?? $o['commune']]);
        if ($ok) {
            $pdo->prepare('UPDATE zm_orders SET carrier=?, tracking=?, label=?, updated=? WHERE id=?')->execute([$c['provider'], $msg, $label, time(), $o['id']]);
            set_status($pdo, order_full($pdo, $id), 'shipped', $ME, 'Envoyée à ' . carrier_name($c['provider']));
            zm_log($ME, "Commande {$o['num']} envoyée au transporteur ($msg)");
        }
        $res[] = ['num' => $o['num'], 'ok' => $ok, 'msg' => $msg];
    }
    json_out(['ok' => true, 'results' => $res]);
}
case 'carrier_sync': {
    $c = carrier_cfg();
    if ($c['provider'] === 'none') fail('Aucun transporteur configuré');
    $rows = $all("SELECT * FROM zm_orders WHERE status='shipped' AND tracking<>'' ORDER BY created DESC LIMIT 60");
    $n = 0; $ch = 0;
    foreach ($rows as $o) {
        [$txt, $map] = carrier_track($o['tracking'], $c);
        $n++;
        if ($txt !== '') $pdo->prepare('UPDATE zm_orders SET carrier_status=? WHERE id=?')->execute([mb_substr($txt, 0, 120), $o['id']]);
        if ($map) { set_status($pdo, $o, $map, 'transporteur', $txt); $ch++; }
        usleep(150000);
    }
    json_out(['ok' => true, 'checked' => $n, 'changed' => $ch]);
}
case 'carrier_rates': {
    $r = carrier_rates(carrier_cfg());
    if (!$r) fail('Le transporteur n\'a renvoyé aucun tarif (vérifiez la connexion)');
    if (!empty($b['apply'])) {
        $up = $pdo->prepare('UPDATE zm_wilayas SET home_price=?, desk_price=? WHERE code=?');
        foreach ($r as $code => [$h, $d]) $up->execute([$h, $d, $code]);
        zm_log($ME, 'Tarifs de livraison importés du transporteur');
    }
    json_out(['ok' => true, 'rates' => $r]);
}

// ---------------------------------------------------------------- Livraison (wilayas)
case 'shipping': json_out(['ok' => true, 'rows' => $all('SELECT * FROM zm_wilayas ORDER BY code')]);
case 'shipping_save': {
    $up = $pdo->prepare('UPDATE zm_wilayas SET active=?, home_price=?, desk_price=?, delay=? WHERE code=?');
    $nz = fn($v) => ($v === '' || $v === null) ? null : max(0, (int)$v);
    foreach ((array)($b['rows'] ?? []) as $r) $up->execute([empty($r['active']) ? 0 : 1, $nz($r['home_price'] ?? null), $nz($r['desk_price'] ?? null), mb_substr((string)($r['delay'] ?? ''), 0, 60), (int)$r['code']]);
    zm_log($ME, 'Tarifs de livraison modifiés');
    json_out(['ok' => true]);
}

// ---------------------------------------------------------------- Produits
case 'products': {
    $rows = $all('SELECT p.*, (SELECT SUM(stock) FROM zm_variants v WHERE v.product_id=p.id) stock, (SELECT imgs FROM zm_colors c WHERE c.product_id=p.id ORDER BY sort,id LIMIT 1) img FROM zm_products p ORDER BY sort, created DESC');
    $sold = [];
    foreach ($all("SELECT product_id, SUM(qty) q FROM zm_order_items i JOIN zm_orders o ON o.id=i.order_id WHERE o.status NOT IN ('cancelled','returned') GROUP BY product_id") as $r) $sold[$r['product_id']] = (int)$r['q'];
    foreach ($rows as &$r) { $r['img'] = jd($r['img'])[0] ?? ''; $r['sold'] = $sold[$r['id']] ?? 0; }
    json_out(['ok' => true, 'rows' => $rows, 'cats' => $all('SELECT * FROM zm_categories ORDER BY sort,name')]);
}
case 'product': { $p = product_full($pdo, (string)($_GET['id'] ?? '')); if (!$p) fail('Produit introuvable', 404); json_out(['ok' => true, 'product' => $p]); }
case 'product_save': {
    $p = $b['product'] ?? [];
    $name = trim((string)($p['name'] ?? ''));
    if ($name === '') fail('Nom du produit obligatoire');
    $id = (string)($p['id'] ?? '');
    $isNew = $id === '' || !$one('SELECT id FROM zm_products WHERE id=?', [$id]);
    if ($isNew) { $base = zm_slug($name) ?: 'produit'; $id = $base; $i = 2; while ($one('SELECT id FROM zm_products WHERE id=?', [$id])) $id = $base . '-' . $i++; }
    $cols = (array)($p['colors'] ?? []);
    if (!$cols) fail('Ajoutez au moins une couleur');
    $pdo->beginTransaction();
    try {
        $vals = [(string)($p['cat'] ?? ''), $name, (string)($p['descr'] ?? ''), max(0, (int)($p['price'] ?? 0)), !empty($p['old_price']) ? (int)$p['old_price'] : null, (string)($p['video'] ?? ''), mb_substr((string)($p['badge'] ?? ''), 0, 60), empty($p['gt']) ? 0 : 1, empty($p['active']) ? 0 : 1];
        if ($isNew) $pdo->prepare('INSERT INTO zm_products (cat,name,descr,price,old_price,video,badge,gt,active,id,sort,created) VALUES (?,?,?,?,?,?,?,?,?,?,-1,?)')->execute([...$vals, $id, time()]);
        else $pdo->prepare('UPDATE zm_products SET cat=?,name=?,descr=?,price=?,old_price=?,video=?,badge=?,gt=?,active=? WHERE id=?')->execute([...$vals, $id]);
        // couleurs + variantes : on garde les références existantes (historique des commandes)
        $old = []; foreach ($all('SELECT * FROM zm_variants WHERE product_id=?', [$id]) as $v) $old[$v['ref']] = $v;
        $pdo->prepare('DELETE FROM zm_colors WHERE product_id=?')->execute([$id]);
        $keep = [];
        $insC = $pdo->prepare('INSERT INTO zm_colors (product_id,name,hex,imgs,sort) VALUES (?,?,?,?,?)');
        foreach ($cols as $ci => $c) {
            $cn = trim((string)($c['name'] ?? '')) ?: 'Unique';
            $insC->execute([$id, $cn, (string)($c['hex'] ?? '#999999'), json_encode(array_values(array_filter((array)($c['imgs'] ?? [])))), $ci]);
            $cid = (int)$pdo->lastInsertId();
            foreach ((array)($c['sizes'] ?? []) as $si => $s) {
                $size = mb_substr(trim((string)($s['size'] ?? '')), 0, 20); if ($size === '') continue;
                $ref = trim((string)($s['ref'] ?? '')) ?: zm_ref($id, $cn, $size);
                if (isset($keep[$ref])) $ref .= '-' . $si;
                // deux produits au nom proche ne doivent jamais partager une référence
                if (!isset($old[$ref])) { $b0 = $ref; $k = 2; while (isset($keep[$ref]) || $one('SELECT 1 x FROM zm_variants WHERE ref=?', [$ref])) $ref = $b0 . '-' . $k++; }
                $keep[$ref] = 1;
                $pr = ($s['price'] ?? '') === '' || $s['price'] === null ? null : max(0, (int)$s['price']);
                if (isset($old[$ref])) $pdo->prepare('UPDATE zm_variants SET color_id=?, size=?, stock=?, price=?, sort=? WHERE ref=?')->execute([$cid, $size, max(0, (int)($s['stock'] ?? 0)), $pr, $si, $ref]);
                else $pdo->prepare('INSERT INTO zm_variants (product_id,color_id,size,ref,stock,price,sort) VALUES (?,?,?,?,?,?,?)')->execute([$id, $cid, $size, $ref, max(0, (int)($s['stock'] ?? 0)), $pr, $si]);
            }
        }
        foreach ($old as $ref => $v) if (!isset($keep[$ref])) $pdo->prepare('DELETE FROM zm_variants WHERE ref=?')->execute([$ref]);
        $pdo->commit();
    } catch (Throwable $e) { $pdo->rollBack(); error_log('ZM product: ' . $e->getMessage()); fail('Enregistrement impossible : ' . $e->getMessage()); }
    zm_log($ME, ($isNew ? 'Produit ajouté : ' : 'Produit modifié : ') . $name);
    json_out(['ok' => true, 'product' => product_full($pdo, $id)]);
}
case 'product_delete': {
    $id = (string)($b['id'] ?? '');
    $pdo->prepare('DELETE FROM zm_variants WHERE product_id=?')->execute([$id]);
    $pdo->prepare('DELETE FROM zm_colors WHERE product_id=?')->execute([$id]);
    $pdo->prepare('DELETE FROM zm_products WHERE id=?')->execute([$id]);
    zm_log($ME, "Produit supprimé : $id");
    json_out(['ok' => true]);
}
case 'product_toggle': { $pdo->prepare('UPDATE zm_products SET active=1-active WHERE id=?')->execute([(string)($b['id'] ?? '')]); json_out(['ok' => true]); }
case 'products_order': { $up = $pdo->prepare('UPDATE zm_products SET sort=? WHERE id=?'); foreach ((array)($b['ids'] ?? []) as $i => $id) $up->execute([$i, (string)$id]); json_out(['ok' => true]); }
case 'stock_overview': {
    $ps = []; $cn = [];
    foreach ($all('SELECT id,name FROM zm_categories') as $c) $cn[$c['id']] = $c['name'];
    foreach ($all('SELECT id,name,cat,active,price FROM zm_products ORDER BY sort, created DESC') as $p) $ps[$p['id']] = ['id' => $p['id'], 'name' => $p['name'], 'price' => (int)$p['price'], 'cat' => $p['cat'], 'catn' => $cn[$p['cat']] ?? '', 'active' => (int)$p['active'], 'img' => '', 'colors' => []];
    foreach ($all('SELECT * FROM zm_colors ORDER BY sort,id') as $c) {
        if (!isset($ps[$c['product_id']])) continue;
        $im = jd($c['imgs'])[0] ?? '';
        if ($ps[$c['product_id']]['img'] === '') $ps[$c['product_id']]['img'] = $im;
        $ps[$c['product_id']]['colors'][$c['id']] = ['name' => $c['name'], 'hex' => $c['hex'], 'img' => $im, 'sizes' => []];
    }
    foreach ($all('SELECT * FROM zm_variants ORDER BY sort,id') as $v) if (isset($ps[$v['product_id']]['colors'][$v['color_id']])) $ps[$v['product_id']]['colors'][$v['color_id']]['sizes'][] = ['ref' => $v['ref'], 'size' => $v['size'], 'stock' => max(0, (int)$v['stock']), 'price' => $v['price'] === null ? null : (int)$v['price']];
    foreach ($ps as &$p) $p['colors'] = array_values($p['colors']);
    $sh = []; foreach (shipping_table() as $code => $wv) $sh[$code] = [$wv['n'], $wv['home'], $wv['desk']];
    json_out(['ok' => true, 'rows' => array_values($ps), 'low' => (int)(settings()['low_stock'] ?? 1), 'ship' => $sh]);
}
case 'stock_save': { $up = $pdo->prepare('UPDATE zm_variants SET stock=? WHERE ref=?'); foreach ((array)($b['rows'] ?? []) as $r) $up->execute([max(0, (int)$r['stock']), (string)$r['ref']]); zm_log($ME, 'Stock modifié' . (!empty($b['name']) ? ' : ' . mb_substr((string)$b['name'], 0, 80) : '') . ' (' . count((array)($b['rows'] ?? [])) . ' taille(s))'); json_out(['ok' => true]); }
case 'upload': {
    if (empty($_FILES['f']) || $_FILES['f']['error'] !== UPLOAD_ERR_OK) fail('Fichier non reçu (taille maximale du serveur dépassée ?)');
    $f = $_FILES['f'];
    $fi = new finfo(FILEINFO_MIME_TYPE);
    $mime = (string)$fi->file($f['tmp_name']);
    $ext = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp', 'video/mp4' => 'mp4', 'video/quicktime' => 'mov', 'video/webm' => 'webm'][$mime] ?? null;
    if (!$ext) fail('Format non accepté (JPG, PNG, WEBP, MP4, MOV, WEBM)');
    if ($f['size'] > (str_starts_with($mime, 'video') ? 40 : 8) * 1024 * 1024) fail(str_starts_with($mime, 'video') ? 'Vidéo trop lourde (40 Mo max)' : 'Image trop lourde (8 Mo max)');
    $dir = dirname(__DIR__) . '/uploads/' . date('Y-m');
    if (!is_dir($dir)) mkdir($dir, 0755, true);
    $name = date('dHis') . '-' . bin2hex(random_bytes(3)) . '.' . $ext;
    if (str_starts_with($mime, 'image') && $ext !== 'webp' && function_exists('imagecreatefromstring')) {
        // redimensionne les grandes photos (1400 px max) pour un site rapide
        $im = @imagecreatefromstring((string)file_get_contents($f['tmp_name']));
        if ($im && $ext === 'jpg' && function_exists('exif_read_data')) {
            // photos de téléphone : on remet l'image dans le bon sens
            $ex = @exif_read_data($f['tmp_name']); $or = (int)($ex['Orientation'] ?? 1);
            $rot = [3 => 180, 6 => -90, 8 => 90][$or] ?? 0;
            if ($rot) { $r2 = imagerotate($im, $rot, 0); if ($r2) $im = $r2; }
        }
        if ($im) {
            $w = imagesx($im); $h = imagesy($im); $sx = 0; $sy = 0;
            if (($_GET['fit'] ?? '') === 'p') {
                // photos produit : même format portrait 3:4 pour une grille régulière (on garde le haut, là où est le visage)
                $r = 3 / 4;
                if ($w / $h > $r * 1.02) { $nw = (int)round($h * $r); $sx = (int)(($w - $nw) / 2); $w = $nw; }
                elseif ($w / $h < $r * 0.98) { $nh = (int)round($w / $r); $sy = (int)(($h - $nh) * 0.15); $h = $nh; }
            }
            $sc = min(1, 1400 / max($w, $h));
            $dst = imagecreatetruecolor((int)($w * $sc), (int)($h * $sc));
            imagecopyresampled($dst, $im, 0, 0, $sx, $sy, (int)($w * $sc), (int)($h * $sc), $w, $h);
            $name = preg_replace('/\.\w+$/', '.jpg', $name);
            imagejpeg($dst, "$dir/$name", 84);
            json_out(['ok' => true, 'url' => 'uploads/' . date('Y-m') . '/' . $name]);
        }
    }
    if (!move_uploaded_file($f['tmp_name'], "$dir/$name")) fail('Enregistrement du fichier impossible');
    json_out(['ok' => true, 'url' => 'uploads/' . date('Y-m') . '/' . $name]);
}

// ---------------------------------------------------------------- Catégories
case 'cats': {
    $rows = $all('SELECT c.*, (SELECT COUNT(*) FROM zm_products p WHERE p.cat=c.id) n, (SELECT COALESCE(SUM(v.stock),0) FROM zm_variants v JOIN zm_products p ON p.id=v.product_id WHERE p.cat=c.id) stock FROM zm_categories c ORDER BY sort,name');
    foreach ($rows as &$r) {
        // image proposée d'office : première photo du premier produit de la catégorie
        $im = $one('SELECT c.imgs FROM zm_colors c JOIN zm_products p ON p.id=c.product_id WHERE p.cat=? AND c.imgs LIKE ? ORDER BY p.sort, c.sort, c.id LIMIT 1', [$r['id'], '%.%']);
        $r['auto'] = $im ? (jd($im['imgs'])[0] ?? '') : '';
    }
    json_out(['ok' => true, 'rows' => $rows]);
}
case 'cats_save': {
    $pdo->beginTransaction();
    $ids = [];
    foreach ((array)($b['rows'] ?? []) as $i => $c) {
        $n = trim((string)($c['name'] ?? '')); if ($n === '') continue;
        $id = (string)($c['id'] ?? '') ?: (zm_slug($n) ?: 'cat' . $i);
        $ids[] = $id;
        $im = (string)($c['img'] ?? ''); if (!preg_match('~^(uploads|assets)/[\w./-]+\.(jpe?g|png|webp)$~i', $im) || str_contains($im, '..')) $im = '';
        if ($one('SELECT id FROM zm_categories WHERE id=?', [$id])) $pdo->prepare('UPDATE zm_categories SET name=?, sort=?, active=?, img=? WHERE id=?')->execute([$n, $i, empty($c['active']) ? 0 : 1, $im, $id]);
        else $pdo->prepare('INSERT INTO zm_categories (id,name,sort,active,img) VALUES (?,?,?,?,?)')->execute([$id, $n, $i, empty($c['active']) ? 0 : 1, $im]);
    }
    if ($ids) { $in = implode(',', array_fill(0, count($ids), '?')); $pdo->prepare("DELETE FROM zm_categories WHERE id NOT IN ($in)")->execute($ids); }
    $pdo->commit();
    json_out(['ok' => true]);
}

// ---------------------------------------------------------------- Codes promo
case 'coupons': json_out(['ok' => true, 'rows' => $all('SELECT * FROM zm_coupons ORDER BY code')]);
case 'coupon_save': {
    $code = strtoupper(preg_replace('/[^A-Z0-9_-]/i', '', (string)($b['code'] ?? '')));
    if ($code === '') fail('Code obligatoire');
    $pdo->prepare('DELETE FROM zm_coupons WHERE code=?')->execute([$code]);
    $pdo->prepare('INSERT INTO zm_coupons (code,kind,value,min_total,max_uses,uses,expires,free_ship,active) VALUES (?,?,?,?,?,?,?,?,?)')->execute([$code, ($b['kind'] ?? '') === 'percent' ? 'percent' : 'fixed', max(0, (int)($b['value'] ?? 0)), max(0, (int)($b['min_total'] ?? 0)), max(0, (int)($b['max_uses'] ?? 0)), max(0, (int)($b['uses'] ?? 0)), preg_match('/^\d{4}-\d{2}-\d{2}$/', (string)($b['expires'] ?? '')) ? $b['expires'] : '', empty($b['free_ship']) ? 0 : 1, empty($b['active']) ? 0 : 1]);
    json_out(['ok' => true]);
}
case 'coupon_delete': { $pdo->prepare('DELETE FROM zm_coupons WHERE code=?')->execute([(string)($b['code'] ?? '')]); json_out(['ok' => true]); }

// ---------------------------------------------------------------- Clientes & liste noire
case 'customers': {
    $q = trim((string)($_GET['q'] ?? ''));
    $w = $q !== '' ? 'WHERE name LIKE ? OR tel LIKE ?' : '';
    $p = $q !== '' ? ["%$q%", '%' . norm_tel($q) . '%'] : [];
    $rows = $all("SELECT tel, MAX(name) name, COUNT(*) n, SUM(status='delivered') d, SUM(status='returned') r, SUM(status='cancelled') c, SUM(CASE WHEN status='delivered' THEN total ELSE 0 END) ca, SUM(status IN ('new','confirmed','noanswer','postponed','shipped')) open, MAX(created) last, MAX(wilaya) wilaya FROM zm_orders $w GROUP BY tel ORDER BY last DESC LIMIT 300", $p);
    $bl = []; foreach ($pdo->query('SELECT * FROM zm_blacklist') as $r) $bl[$r['tel']] = $r['reason'];
    foreach ($rows as &$r) $r['bl'] = $bl[$r['tel']] ?? null;
    json_out(['ok' => true, 'rows' => $rows, 'blacklist' => $all('SELECT * FROM zm_blacklist ORDER BY created DESC')]);
}
case 'blacklist': {
    $tel = norm_tel((string)($b['tel'] ?? ''));
    if ($tel === '') fail('Numéro manquant');
    if (!empty($b['remove'])) $pdo->prepare('DELETE FROM zm_blacklist WHERE tel=?')->execute([$tel]);
    else { $pdo->prepare('DELETE FROM zm_blacklist WHERE tel=?')->execute([$tel]); $pdo->prepare('INSERT INTO zm_blacklist (tel,reason,created) VALUES (?,?,?)')->execute([$tel, mb_substr((string)($b['reason'] ?? ''), 0, 255), time()]); }
    zm_log($ME, (!empty($b['remove']) ? 'Retiré de la liste noire : ' : 'Liste noire : ') . $tel);
    json_out(['ok' => true]);
}

// ---------------------------------------------------------------- Pixels & suivi publicitaire
case 'pixels_get': {
    $p = settings()['pixels'] ?? [];
    $mask = fn($v) => $v ? substr((string)$v, 0, 6) . str_repeat('•', 10) : '';
    json_out(['ok' => true, 'px' => ['meta_id' => $p['meta_id'] ?? '', 'meta_token' => $mask($p['meta_token'] ?? ''), 'meta_test' => $p['meta_test'] ?? '', 'tiktok_id' => $p['tiktok_id'] ?? '', 'tiktok_token' => $mask($p['tiktok_token'] ?? ''), 'ga4_id' => $p['ga4_id'] ?? '', 'purchase_on' => $p['purchase_on'] ?? 'order']]);
}
case 'pixels_save': {
    $p = settings()['pixels'] ?? [];
    foreach (['meta_id', 'meta_test', 'tiktok_id', 'ga4_id'] as $k) $p[$k] = preg_replace('/[^A-Za-z0-9_-]/', '', (string)($b[$k] ?? ''));
    foreach (['meta_token', 'tiktok_token'] as $k) if (isset($b[$k]) && !str_contains((string)$b[$k], '•')) $p[$k] = trim((string)$b[$k]);
    $p['purchase_on'] = ($b['purchase_on'] ?? '') === 'delivered' ? 'delivered' : 'order';
    set_setting('pixels', $p);
    zm_log($ME, 'Pixels publicitaires modifiés');
    json_out(['ok' => true]);
}
case 'pixels_test': {
    $p = settings()['pixels'] ?? [];
    $out = [];
    if (!empty($p['meta_id']) && !empty($p['meta_token'])) {
        $body = ['data' => [['event_name' => 'PageView', 'event_time' => time(), 'action_source' => 'website', 'event_source_url' => 'https://' . ($_SERVER['HTTP_HOST'] ?? '') . '/', 'user_data' => ['client_ip_address' => client_ip(), 'client_user_agent' => (string)($_SERVER['HTTP_USER_AGENT'] ?? 'zm')]]]];
        if (!empty($p['meta_test'])) $body['test_event_code'] = $p['meta_test'];
        $r = http_req('POST', 'https://graph.facebook.com/v19.0/' . rawurlencode($p['meta_id']) . '/events?access_token=' . rawurlencode($p['meta_token']), ['Content-Type' => 'application/json'], $body, 8);
        $out[] = 'Meta : ' . ($r['code'] === 200 ? 'événement reçu ✔' : 'erreur ' . $r['code'] . ' — ' . ($r['json']['error']['message'] ?? $r['err']));
    } else $out[] = 'Meta : API de conversion non configurée (le pixel navigateur fonctionne quand même si l\'ID est renseigné)';
    if (!empty($p['tiktok_id']) && !empty($p['tiktok_token'])) {
        $r = http_req('POST', 'https://business-api.tiktok.com/open_api/v1.3/event/track/', ['Access-Token' => $p['tiktok_token'], 'Content-Type' => 'application/json'], ['event_source' => 'web', 'event_source_id' => $p['tiktok_id'], 'data' => [['event' => 'ViewContent', 'event_time' => time(), 'user' => ['ip' => client_ip()], 'page' => ['url' => 'https://' . ($_SERVER['HTTP_HOST'] ?? '') . '/']]]], 8);
        $out[] = 'TikTok : ' . ($r['code'] === 200 && (int)($r['json']['code'] ?? 1) === 0 ? 'événement reçu ✔' : 'erreur — ' . ($r['json']['message'] ?? $r['code']));
    } else $out[] = 'TikTok : API Events non configurée';
    json_out(['ok' => true, 'msg' => implode("\n", $out)]);
}

// ---------------------------------------------------------------- Réglages, utilisateurs, journal
case 'catalog_opts': {
    $s = settings();
    $pal = $s['palette'] ?? null;
    if (!is_array($pal) || !$pal) $pal = ZM_PALETTE;
    $sz = $s['size_presets'] ?? null;
    if (!is_array($sz) || !$sz) $sz = ZM_SIZE_PRESETS;
    json_out(['ok' => true, 'palette' => array_values($pal), 'sizes' => $sz]);
}
case 'catalog_opts_save': {
    if (isset($b['palette'])) {
        $pal = [];
        foreach ((array)$b['palette'] as $c) {
            $n = mb_substr(trim((string)($c['n'] ?? '')), 0, 40);
            $h = strtolower(trim((string)($c['hex'] ?? '')));
            if ($n === '' || !preg_match('/^#[0-9a-f]{6}$/', $h)) continue;
            $pal[mb_strtolower($n)] = ['n' => $n, 'hex' => $h];
        }
        set_setting('palette', array_values($pal));
    }
    if (isset($b['sizes'])) {
        $sz = [];
        foreach ((array)$b['sizes'] as $name => $list) {
            $name = mb_substr(trim((string)$name), 0, 40);
            $list = array_values(array_unique(array_filter(array_map(fn($x) => mb_substr(trim((string)$x), 0, 20), (array)$list), fn($x) => $x !== '')));
            if ($name !== '' && $list) $sz[$name] = array_slice($list, 0, 40);
        }
        set_setting('size_presets', $sz);
    }
    zm_log($ME, 'Couleurs / modèles de tailles modifiés');
    json_out(['ok' => true]);
}
case 'settings_get': {
    $s = settings();
    unset($s['pixels'], $s['carrier'], $s['schema_v'], $s['maquette'], $s['shop_pickup'], $s['yal_events'], $s['palette'], $s['size_presets']);
    json_out(['ok' => true, 'set' => $s]);
}
case 'settings_save': {
    $keys = ['shop_name', 'tel', 'whatsapp', 'email', 'notify_email', 'address', 'instagram', 'facebook', 'tiktok', 'maps', 'bm_info', 'order_prefix', 'confirm_msg'];
    foreach ($keys as $k) if (array_key_exists($k, $b)) set_setting($k, mb_substr(trim((string)$b[$k]), 0, 500));
    if (isset($b['pay_methods'])) set_setting('pay_methods', array_values(array_intersect((array)$b['pay_methods'], ['cod', 'bm'])) ?: ['cod']);
    foreach (['free_ship_from', 'low_stock'] as $k) if (array_key_exists($k, $b)) set_setting($k, max(0, (int)$b[$k]));
    zm_log($ME, 'Réglages modifiés');
    json_out(['ok' => true]);
}
case 'password': {
    $u = $one('SELECT * FROM zm_users WHERE id=?', [$_SESSION['uid']]);
    if (!password_verify((string)($b['old'] ?? ''), $u['pass'])) fail('Mot de passe actuel incorrect');
    if (strlen((string)($b['new'] ?? '')) < 8) fail('Le nouveau mot de passe doit faire au moins 8 caractères');
    $pdo->prepare('UPDATE zm_users SET pass=? WHERE id=?')->execute([password_hash((string)$b['new'], PASSWORD_DEFAULT), $u['id']]);
    zm_log($ME, 'Mot de passe changé');
    json_out(['ok' => true]);
}
case 'users': json_out(['ok' => true, 'rows' => $all('SELECT id,username,name,role,active,created,last_login FROM zm_users ORDER BY id')]);
case 'user_save': {
    $user = strtolower(preg_replace('/[^a-z0-9._-]/i', '', (string)($b['username'] ?? '')));
    if ($user === '') fail('Identifiant obligatoire');
    $role = ($b['role'] ?? '') === 'admin' ? 'admin' : 'confirm';
    $ex = $one('SELECT * FROM zm_users WHERE username=?', [$user]);
    if ($ex) {
        if ((int)$ex['id'] === (int)$_SESSION['uid'] && ($role !== 'admin' || empty($b['active']))) fail('Vous ne pouvez pas retirer vos propres droits');
        $pdo->prepare('UPDATE zm_users SET name=?, role=?, active=? WHERE id=?')->execute([mb_substr((string)($b['name'] ?? ''), 0, 100), $role, empty($b['active']) ? 0 : 1, $ex['id']]);
        if (!empty($b['pass'])) { if (strlen((string)$b['pass']) < 8) fail('Mot de passe : 8 caractères minimum'); $pdo->prepare('UPDATE zm_users SET pass=? WHERE id=?')->execute([password_hash((string)$b['pass'], PASSWORD_DEFAULT), $ex['id']]); }
    } else {
        if (strlen((string)($b['pass'] ?? '')) < 8) fail('Mot de passe : 8 caractères minimum');
        $pdo->prepare('INSERT INTO zm_users (username,name,role,pass,active,created) VALUES (?,?,?,?,1,?)')->execute([$user, mb_substr((string)($b['name'] ?? ''), 0, 100), $role, password_hash((string)$b['pass'], PASSWORD_DEFAULT), time()]);
    }
    zm_log($ME, "Utilisateur enregistré : $user ($role)");
    json_out(['ok' => true]);
}
case 'log': json_out(['ok' => true, 'rows' => $all('SELECT * FROM zm_log ORDER BY id DESC LIMIT 200')]);

default: fail('Action inconnue', 404);
}
