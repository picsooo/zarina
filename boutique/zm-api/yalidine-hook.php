<?php
// Webhook Yalidine : mise à jour automatique des statuts de colis
// URL à déclarer dans le tableau de bord Yalidine (Webhooks) : https://VOTRE-DOMAINE/zm-api/yalidine-hook.php
require __DIR__ . '/lib.php';
require __DIR__ . '/carriers.php';

// 1) Validation CRC : Yalidine vérifie régulièrement l'URL. Ne jamais retirer ce bloc.
if (isset($_GET['crc_token'])) {
    header('Content-Type: text/plain; charset=utf-8');
    echo (string)$_GET['crc_token'];
    exit;
}
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(200); exit; }

// 2) Signature HMAC-SHA256 du corps brut, avec la clé secrète du webhook
$raw = (string)file_get_contents('php://input');
$c = carrier_cfg();
$secret = (string)($c['hook_secret'] ?? '');
$sig = (string)($_SERVER['HTTP_X_YALIDINE_SIGNATURE'] ?? '');
if ($secret === '' || $sig === '' || !hash_equals(hash_hmac('sha256', $raw, $secret), strtolower($sig))) { http_response_code(400); echo 'bad signature'; exit; }

$p = json_decode($raw, true);
if (!is_array($p)) { http_response_code(400); exit; }
$events = $p['events'] ?? (isset($p['data']) ? [$p] : []);

$pdo = db();
// Événements déjà traités (Yalidine peut renvoyer le même événement)
$seen = settings()['yal_events'] ?? [];
$find = $pdo->prepare('SELECT * FROM zm_orders WHERE tracking=? OR num=? LIMIT 1');
$upd = $pdo->prepare('UPDATE zm_orders SET carrier_status=?, updated=? WHERE id=?');
foreach ($events as $ev) {
    $id = (string)($ev['event_id'] ?? '');
    if ($id !== '' && in_array($id, $seen, true)) continue;
    $d = $ev['data'] ?? $ev;
    $tracking = (string)($d['tracking'] ?? '');
    $num = (string)($d['order_id'] ?? '');
    $status = (string)($d['status'] ?? $d['last_status'] ?? '');
    if ($status === '' || ($tracking === '' && $num === '')) continue;
    $find->execute([$tracking ?: '-', $num ?: '-']);
    $o = $find->fetch();
    if (!$o) continue;
    $txt = $status . (!empty($d['reason']) ? ' (' . $d['reason'] . ')' : '');
    $upd->execute([mb_substr($txt, 0, 120), time(), $o['id']]);
    $map = carrier_map_status($status);
    if ($map && $o['status'] !== $map && in_array($o['status'], ['shipped', 'confirmed'], true)) {
        // même logique que l'admin : historique + remise en stock si retour
        $o['history'] = jd($o['history']);
        $h = $o['history'];
        $was = in_array($o['status'], ZM_RESTOCK, true);
        if (!$was && in_array($map, ZM_RESTOCK, true)) {
            $s = $pdo->prepare('SELECT ref, qty FROM zm_order_items WHERE order_id=?'); $s->execute([$o['id']]);
            foreach ($s->fetchAll() as $i) $pdo->prepare('UPDATE zm_variants SET stock=stock+? WHERE ref=?')->execute([$i['qty'], $i['ref']]);
        }
        $h[] = ['s' => $map, 't' => time(), 'u' => 'Yalidine', 'x' => $txt];
        $pdo->prepare('UPDATE zm_orders SET status=?, updated=?, history=? WHERE id=?')->execute([$map, time(), json_encode($h, JSON_UNESCAPED_UNICODE), $o['id']]);
        if ($map === 'delivered' && ((settings()['pixels']['purchase_on'] ?? 'order') === 'delivered')) {
            $s = $pdo->prepare('SELECT product_id,name,qty,price FROM zm_order_items WHERE order_id=?'); $s->execute([$o['id']]);
            try { server_purchase($o, $s->fetchAll(), jd($o['utm'] ?? '')); } catch (Throwable $e) { error_log('ZM capi: ' . $e->getMessage()); }
        }
    }
    if ($id !== '') $seen[] = $id;
}
set_setting('yal_events', array_slice($seen, -300));
http_response_code(200);
echo 'ok';
