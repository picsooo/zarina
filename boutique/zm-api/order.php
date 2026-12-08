<?php
// Création d'une commande depuis le site (prix, stock et frais vérifiés côté serveur)
require __DIR__ . '/lib.php';
require __DIR__ . '/carriers.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST') fail('Méthode non autorisée', 405);

$b = body();
// Vérification d'un code promo (sans créer de commande)
if (($b['action'] ?? '') === 'coupon') {
    rate_limit('coupon', 20, 600);
    $r = coupon_apply((string)($b['code'] ?? ''), max(0, (int)($b['subtotal'] ?? 0)));
    if (is_string($r)) fail($r);
    json_out(['ok' => true, 'discount' => $r[0], 'free_ship' => $r[1], 'code' => $r[2]]);
}

rate_limit('order', 6, 900);
$name = trim((string)($b['name'] ?? ''));
$tel = norm_tel((string)($b['tel'] ?? ''));
$tel2 = norm_tel((string)($b['tel2'] ?? ''));
$w = (int)($b['wilaya'] ?? 0);
$commune = mb_substr(trim((string)($b['commune'] ?? '')), 0, 100);
$addr = mb_substr(trim((string)($b['addr'] ?? '')), 0, 255);
$mode = (string)($b['mode'] ?? '');
$pay = (string)($b['pay'] ?? 'cod');
$note = mb_substr(trim((string)($b['note'] ?? '')), 0, 600);
$items = $b['items'] ?? [];
$ctx = is_array($b['ctx'] ?? null) ? $b['ctx'] : [];

if (!empty($b['website'])) fail('Requête refusée', 403); // piège à robots
if ($name === '' || mb_strlen($name) > 120) fail('Indiquez votre nom');
if (!preg_match('/^0[5-7]\d{8}$/', $tel)) fail('Numéro de téléphone invalide (ex. 0661 23 45 67)');
if ($tel2 !== '' && !preg_match('/^0[2-7]\d{7,8}$/', $tel2)) $tel2 = '';
if ($w < 1 || $w > 58) fail('Choisissez votre wilaya');
if (!in_array($mode, ['home', 'desk', 'shop'], true)) fail('Choisissez le mode de livraison');
if ($mode !== 'shop' && $commune === '') fail('Choisissez votre commune');
if ($mode === 'home' && $addr === '') fail('Indiquez votre adresse');
if (!is_array($items) || !$items || count($items) > 30) fail('Panier vide');

$s = settings();
if (!in_array($pay, $s['pay_methods'] ?? ['cod'], true)) $pay = 'cod';
$st = db()->prepare('SELECT reason FROM zm_blacklist WHERE tel=?');
$st->execute([$tel]);
if ($st->fetch()) fail('Commande impossible avec ce numéro. Contactez la boutique sur WhatsApp.', 403);
$ship = ship_price($w, $mode);
if ($ship === null) fail('Livraison indisponible pour cette wilaya ou ce mode');

class ZmErr extends Exception {}
$pdo = db();
$inTx = false;
try {
    if (is_mysql()) $pdo->beginTransaction(); else $pdo->exec('BEGIN IMMEDIATE');
    $inTx = true;
    $lines = [];
    $sub = 0;
    $get = $pdo->prepare('SELECT v.*, p.name pname, p.price pprice, p.active, c.name cname FROM zm_variants v JOIN zm_products p ON p.id=v.product_id LEFT JOIN zm_colors c ON c.id=v.color_id WHERE v.ref=?' . (is_mysql() ? ' FOR UPDATE' : ''));
    $dec = $pdo->prepare('UPDATE zm_variants SET stock=stock-? WHERE ref=? AND stock>=?');
    foreach ($items as $it) {
        $ref = (string)($it['ref'] ?? '');
        $q = (int)($it['q'] ?? 0);
        if ($q < 1 || $q > 20) throw new ZmErr('Quantité invalide');
        $get->execute([$ref]);
        $v = $get->fetch();
        if (!$v || !$v['active']) throw new ZmErr('Un article n\'est plus disponible, actualisez la page.');
        $price = $v['price'] !== null ? (int)$v['price'] : (int)$v['pprice'];
        if ($price <= 0) throw new ZmErr($v['pname'] . ' : prix sur demande, contactez-nous sur WhatsApp.');
        $dec->execute([$q, $ref, $q]);
        if ($dec->rowCount() !== 1) throw new ZmErr('Plus assez de stock : ' . $v['pname'] . ' ' . $v['cname'] . ' taille ' . $v['size']);
        $sub += $price * $q;
        $lines[] = ['product_id' => $v['product_id'], 'ref' => $ref, 'name' => $v['pname'], 'color' => (string)$v['cname'], 'size' => $v['size'], 'qty' => $q, 'price' => $price, 'total' => $price * $q];
    }
    $disc = 0; $code = null;
    if (!empty($b['coupon'])) {
        $r = coupon_apply((string)$b['coupon'], $sub);
        if (is_string($r)) throw new ZmErr($r);
        [$disc, $fs, $code] = $r;
        if ($fs) $ship = 0;
        if ($code) $pdo->prepare('UPDATE zm_coupons SET uses=uses+1 WHERE code=?')->execute([$code]);
    }
    $free = (int)($s['free_ship_from'] ?? 0);
    if ($free > 0 && $sub - $disc >= $free) $ship = 0;
    $total = max(0, $sub - $disc) + $ship;
    $pre = preg_replace('/[^A-Z0-9]/', '', strtoupper((string)($s['order_prefix'] ?? 'ZM'))) ?: 'ZM';
    $chk = $pdo->prepare('SELECT 1 FROM zm_orders WHERE num=?');
    do { $num = $pre . random_int(10000, 99999); $chk->execute([$num]); } while ($chk->fetch());
    // Signalements : commande en double (même numéro < 24 h), client avec retours
    $flags = [];
    $c = $pdo->prepare('SELECT COUNT(*) FROM zm_orders WHERE tel=? AND created>?'); $c->execute([$tel, time() - 86400]);
    if ((int)$c->fetchColumn() > 0) $flags[] = 'doublon';
    $c = $pdo->prepare("SELECT COUNT(*) FROM zm_orders WHERE tel=? AND status='returned'"); $c->execute([$tel]);
    if ((int)$c->fetchColumn() > 0) $flags[] = 'retours';
    $src = substr(preg_replace('/[^a-z0-9_.-]/', '', strtolower((string)($ctx['src'] ?? 'direct'))) ?: 'direct', 0, 40);
    $utm = array_map(fn($v) => mb_substr((string)$v, 0, 300), array_intersect_key($ctx, array_flip(['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'ref', 'fbp', 'fbc', 'ttclid', 'ttp', 'url'])));
    $now = time();
    $pdo->prepare('INSERT INTO zm_orders (num,created,updated,status,name,tel,tel2,wilaya,commune,addr,mode,pay,note,admin_note,subtotal,discount,coupon,shipping,total,history,calls,src,utm,carrier,tracking,label,carrier_status,ip,flags) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,\'\',?,?,?,?,?,?,0,?,?,\'\',\'\',\'\',\'\',?,?)')
        ->execute([$num, $now, $now, 'new', $name, $tel, $tel2, $w, $commune, $addr, $mode, $pay, $note, $sub, $disc, $code, $ship, $total, json_encode([['s' => 'new', 't' => $now, 'u' => 'site']]), $src, json_encode($utm, JSON_UNESCAPED_UNICODE), client_ip(), implode(',', $flags)]);
    $oid = (int)$pdo->lastInsertId();
    $ins = $pdo->prepare('INSERT INTO zm_order_items (order_id,product_id,ref,name,color,size,qty,price,total) VALUES (?,?,?,?,?,?,?,?,?)');
    foreach ($lines as $l) $ins->execute([$oid, $l['product_id'], $l['ref'], $l['name'], $l['color'], $l['size'], $l['qty'], $l['price'], $l['total']]);
    if (is_mysql()) $pdo->commit(); else $pdo->exec('COMMIT');
    $inTx = false;
} catch (Throwable $e) {
    if ($inTx) { try { if (is_mysql()) $pdo->rollBack(); else $pdo->exec('ROLLBACK'); } catch (Throwable $x) {} }
    if (!($e instanceof ZmErr)) error_log('ZM order: ' . $e->getMessage());
    fail($e instanceof ZmErr ? $e->getMessage() : 'Erreur serveur, réessayez.', 409);
}

$o = ['num' => $num, 'name' => $name, 'tel' => $tel, 'commune' => $commune, 'total' => $total];
// Événements serveur Meta / TikTok (si configurés) : envoyés à la commande
$px = $s['pixels'] ?? [];
if (($px['purchase_on'] ?? 'order') === 'order') { try { server_purchase($o, $lines, $ctx); } catch (Throwable $e) { error_log('ZM capi: ' . $e->getMessage()); } }
// E-mail à la boutique
$MODES = ['home' => 'À domicile', 'desk' => 'Bureau / stop desk', 'shop' => 'Retrait en boutique'];
$wl = shipping_table(true)[$w]['n'] ?? $w;
$rows = '';
foreach ($lines as $l) $rows .= '<tr><td style="padding:6px 0">' . htmlspecialchars($l['qty'] . ' × ' . $l['name'] . ' — ' . $l['color'] . ' ' . $l['size']) . '</td><td style="text-align:right">' . da($l['total']) . '</td></tr>';
zm_notify("Nouvelle commande $num — " . da($total),
    '<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#1d1714"><h2 style="font-family:Georgia,serif;color:#7a2e24">Commande ' . $num . '</h2><p><b>' . htmlspecialchars($name) . '</b> · ' . $tel . '<br>' . htmlspecialchars($MODES[$mode] . ' — ' . $wl . ($commune ? ', ' . $commune : '')) . '<br>' . htmlspecialchars($addr) . '</p><table style="width:100%;border-top:1px solid #ddd">' . $rows . '</table><p style="text-align:right">Livraison : ' . da($ship) . ($disc ? '<br>Remise : −' . da($disc) : '') . '<br><b style="font-size:18px">Total : ' . da($total) . '</b></p>' . ($note ? '<p style="background:#f3ede4;padding:10px">Note : ' . htmlspecialchars($note) . '</p>' : '') . '</div>',
    "Commande $num\n$name · $tel\n" . $MODES[$mode] . " — $wl $commune\n$addr\n\n" . implode("\n", array_map(fn($l) => "{$l['qty']} x {$l['name']} {$l['color']} {$l['size']} : " . da($l['total']), $lines)) . "\n\nTotal : " . da($total));
json_out(['ok' => true, 'num' => $num, 'total' => $total, 'shipping' => $ship, 'discount' => $disc, 'items' => array_map(fn($l) => ['id' => $l['product_id'], 'q' => $l['qty'], 'p' => $l['price'], 'n' => $l['name']], $lines)]);
