<?php
// Zarina — Webminds Admin (noyau : base de données, schéma, réglages, outils)
declare(strict_types=1);
error_reporting(E_ALL);
ini_set('display_errors', '0');
date_default_timezone_set('Africa/Algiers');

const ZM_STATUSES = ['new', 'confirmed', 'noanswer', 'postponed', 'shipped', 'delivered', 'returned', 'cancelled'];
const ZM_STATUS_FR = ['new' => 'Nouvelle', 'confirmed' => 'Confirmée', 'noanswer' => 'Injoignable', 'postponed' => 'Reportée',
    'shipped' => 'Expédiée', 'delivered' => 'Livrée', 'returned' => 'Retournée', 'cancelled' => 'Annulée'];
const ZM_RESTOCK = ['returned', 'cancelled']; // statuts qui remettent le stock

function zm_cfg(): array { static $c = null; if ($c === null) $c = require __DIR__ . '/config.php'; return $c; }
function is_mysql(): bool { return zm_cfg()['driver'] === 'mysql'; }

function db(): PDO {
    static $pdo = null;
    if ($pdo) return $pdo;
    $c = zm_cfg();
    if ($c['driver'] === 'mysql') {
        $pdo = new PDO("mysql:host={$c['mysql_host']};dbname={$c['mysql_db']};charset=utf8mb4", $c['mysql_user'], $c['mysql_pass']);
    } else {
        $dir = dirname($c['sqlite_file']);
        if (!is_dir($dir)) mkdir($dir, 0755, true);
        $pdo = new PDO('sqlite:' . $c['sqlite_file']);
        $pdo->exec('PRAGMA journal_mode = WAL');
        $pdo->exec('PRAGMA busy_timeout = 5000');
    }
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
    zm_install($pdo);
    try { $pdo->query('SELECT img FROM zm_categories LIMIT 1'); } catch (Throwable $e) { $pdo->exec('ALTER TABLE zm_categories ADD COLUMN img VARCHAR(255)'); }
    return $pdo;
}

function zm_install(PDO $pdo): void {
    try { $pdo->query('SELECT 1 FROM zm_settings LIMIT 1'); return; } catch (Throwable $e) {}
    $ai = is_mysql() ? 'INT AUTO_INCREMENT PRIMARY KEY' : 'INTEGER PRIMARY KEY AUTOINCREMENT';
    $t = is_mysql() ? 'MEDIUMTEXT' : 'TEXT';
    $e = is_mysql() ? ' ENGINE=InnoDB DEFAULT CHARSET=utf8mb4' : '';
    $sql = [
        "CREATE TABLE zm_settings (k VARCHAR(64) PRIMARY KEY, v $t)$e",
        "CREATE TABLE zm_users (id $ai, username VARCHAR(64) UNIQUE, name VARCHAR(100), role VARCHAR(20), pass VARCHAR(255), active INT DEFAULT 1, created INT, last_login INT)$e",
        "CREATE TABLE zm_categories (id VARCHAR(40) PRIMARY KEY, name VARCHAR(120), sort INT DEFAULT 0, active INT DEFAULT 1, img VARCHAR(255))$e",
        "CREATE TABLE zm_products (id VARCHAR(60) PRIMARY KEY, cat VARCHAR(40), name VARCHAR(190), descr $t, price INT, old_price INT NULL, video VARCHAR(255), badge VARCHAR(60), gt INT DEFAULT 0, active INT DEFAULT 1, sort INT DEFAULT 0, created INT)$e",
        "CREATE TABLE zm_colors (id $ai, product_id VARCHAR(60), name VARCHAR(60), hex VARCHAR(10), imgs $t, sort INT DEFAULT 0)$e",
        "CREATE TABLE zm_variants (id $ai, product_id VARCHAR(60), color_id INT, size VARCHAR(20), ref VARCHAR(80) UNIQUE, stock INT DEFAULT 0, price INT NULL, sort INT DEFAULT 0)$e",
        "CREATE TABLE zm_wilayas (code INT PRIMARY KEY, name VARCHAR(100), name_ar VARCHAR(100), active INT DEFAULT 1, home_price INT NULL, desk_price INT NULL, delay VARCHAR(60))$e",
        "CREATE TABLE zm_orders (id $ai, num VARCHAR(20) UNIQUE, created INT, updated INT, status VARCHAR(20), name VARCHAR(190), tel VARCHAR(30), tel2 VARCHAR(30), wilaya INT, commune VARCHAR(100), addr VARCHAR(255), mode VARCHAR(10), pay VARCHAR(10), note $t, admin_note $t, subtotal INT, discount INT DEFAULT 0, coupon VARCHAR(40), shipping INT, total INT, history $t, calls INT DEFAULT 0, src VARCHAR(40), utm $t, carrier VARCHAR(30), tracking VARCHAR(80), label VARCHAR(255), carrier_status VARCHAR(120), assigned INT NULL, ip VARCHAR(64), flags VARCHAR(120))$e",
        "CREATE TABLE zm_order_items (id $ai, order_id INT, product_id VARCHAR(60), ref VARCHAR(80), name VARCHAR(190), color VARCHAR(60), size VARCHAR(20), qty INT, price INT, total INT)$e",
        "CREATE TABLE zm_coupons (code VARCHAR(40) PRIMARY KEY, kind VARCHAR(10), value INT, min_total INT DEFAULT 0, max_uses INT DEFAULT 0, uses INT DEFAULT 0, expires VARCHAR(10), free_ship INT DEFAULT 0, active INT DEFAULT 1)$e",
        "CREATE TABLE zm_blacklist (tel VARCHAR(30) PRIMARY KEY, reason VARCHAR(255), created INT)$e",
        "CREATE TABLE zm_visits (day VARCHAR(10), sid VARCHAR(40), src VARCHAR(40), dev VARCHAR(10), PRIMARY KEY (day, sid))$e",
        "CREATE TABLE zm_events (day VARCHAR(10), ev VARCHAR(20), pid VARCHAR(60), src VARCHAR(40), n INT DEFAULT 0, PRIMARY KEY (day, ev, pid, src))$e",
        "CREATE TABLE zm_log (id $ai, t INT, user VARCHAR(64), action VARCHAR(190))$e",
        "CREATE INDEX zm_oi_order ON zm_order_items(order_id)",
        "CREATE INDEX zm_var_prod ON zm_variants(product_id)",
        "CREATE INDEX zm_ord_created ON zm_orders(created)",
        "CREATE INDEX zm_ord_tel ON zm_orders(tel)",
    ];
    foreach ($sql as $q) $pdo->exec($q);
    zm_seed($pdo);
}

function zm_seed(PDO $pdo): void {
    $S = json_decode((string)file_get_contents(__DIR__ . '/seed.json'), true);
    $pdo->beginTransaction();
    $ins = $pdo->prepare('INSERT INTO zm_categories (id,name,sort,active) VALUES (?,?,?,1)');
    foreach ($S['cats'] as $i => $c) $ins->execute([$c['id'], $c['name'], $i]);
    $insP = $pdo->prepare('INSERT INTO zm_products (id,cat,name,descr,price,old_price,video,badge,gt,active,sort,created) VALUES (?,?,?,?,?,?,?,?,?,1,?,?)');
    $insC = $pdo->prepare('INSERT INTO zm_colors (product_id,name,hex,imgs,sort) VALUES (?,?,?,?,?)');
    $insV = $pdo->prepare('INSERT INTO zm_variants (product_id,color_id,size,ref,stock,price,sort) VALUES (?,?,?,?,?,NULL,?)');
    $n = count($S['products']);
    foreach ($S['products'] as $i => $p) {
        $insP->execute([$p['id'], $p['cat'], $p['name'], $p['descr'], $p['price'], $p['old'] ?? null, $p['video'] ?? '', $p['badge'] ?? '', empty($p['gt']) ? 0 : 1, $i, time() - ($n - $i) * 60]);
        foreach ($p['colors'] as $j => $c) {
            $insC->execute([$p['id'], $c['name'], $c['hex'], json_encode($c['imgs']), $j]);
            $cid = (int)$pdo->lastInsertId();
            foreach ($c['sizes'] as $k => $s) $insV->execute([$p['id'], $cid, (string)$s, zm_ref($p['id'], $c['name'], (string)$s), $S['default_stock'], $k]);
        }
    }
    $ins = $pdo->prepare('INSERT INTO zm_wilayas (code,name,name_ar,active,home_price,desk_price,delay) VALUES (?,?,?,1,?,?,?)');
    foreach (json_decode((string)file_get_contents(__DIR__ . '/wilayas.json'), true) as $w) $ins->execute([$w['code'], $w['fr'], $w['ar'], $w['home'], $w['desk'], $w['delay']]);
    $ins = $pdo->prepare('INSERT INTO zm_settings (k,v) VALUES (?,?)');
    foreach ($S['settings'] as $k => $v) $ins->execute([$k, json_encode($v, JSON_UNESCAPED_UNICODE)]);
    $c = zm_cfg();
    $pdo->prepare('INSERT INTO zm_users (username,name,role,pass,active,created) VALUES (?,?,?,?,1,?)')->execute([$c['admin_user'], 'Administrateur', 'admin', $c['admin_pass_hash'], time()]);
    $pdo->commit();
}

function zm_ref(string $pid, string $color, string $size): string {
    $c = strtoupper(substr(preg_replace('/[^a-z0-9]/', '', zm_slug($color)), 0, 4));
    return strtoupper(substr(preg_replace('/[^a-z0-9]/i', '', $pid), 0, 10)) . '-' . ($c ?: 'U') . '-' . preg_replace('/[^A-Z0-9]/', '', strtoupper($size));
}

function zm_slug(string $s): string {
    $s = strtolower(trim((string)(@iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $s) ?: $s)));
    return trim((string)preg_replace('/[^a-z0-9]+/', '-', $s), '-');
}

function settings(): array {
    static $cache = null;
    if ($cache !== null) return $cache;
    $out = [];
    foreach (db()->query('SELECT k,v FROM zm_settings') as $r) $out[$r['k']] = json_decode((string)$r['v'], true);
    return $cache = $out;
}
function set_setting(string $k, $v): void {
    $pdo = db();
    $pdo->prepare('DELETE FROM zm_settings WHERE k=?')->execute([$k]);
    $pdo->prepare('INSERT INTO zm_settings (k,v) VALUES (?,?)')->execute([$k, json_encode($v, JSON_UNESCAPED_UNICODE)]);
}

function jd($s, $def = []) { if (!is_string($s) || $s === '') return $def; $d = json_decode($s, true); return $d ?? $def; }
function json_out($data, int $code = 200): void {
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}
function fail(string $msg, int $code = 400): void { json_out(['ok' => false, 'error' => $msg], $code); }
function body(): array { $d = json_decode((string)file_get_contents('php://input') ?: '[]', true); return is_array($d) ? $d : []; }
function norm_tel(string $t): string { $t = preg_replace('/\D+/', '', $t); if (str_starts_with($t, '213')) $t = '0' . substr($t, 3); return $t; }
function da(int $n): string { return number_format($n, 0, ',', ' ') . ' DA'; }
function client_ip(): string { return substr((string)($_SERVER['REMOTE_ADDR'] ?? ''), 0, 64); }

/** Catalogue pour le site (format lu par assets/shop.js) */
function catalog(): array {
    $pdo = db();
    $cats = $pdo->query('SELECT id,name,img FROM zm_categories WHERE active=1 ORDER BY sort,name')->fetchAll();
    $cols = [];
    foreach ($pdo->query('SELECT * FROM zm_colors ORDER BY sort,id') as $c) $cols[$c['product_id']][$c['id']] = ['n' => $c['name'], 'hex' => $c['hex'], 'imgs' => jd($c['imgs']), 'sizes' => []];
    foreach ($pdo->query('SELECT * FROM zm_variants ORDER BY sort,id') as $v) {
        if (!isset($cols[$v['product_id']][$v['color_id']])) continue;
        $cols[$v['product_id']][$v['color_id']]['sizes'][] = ['s' => $v['size'], 'ref' => $v['ref'], 'st' => max(0, (int)$v['stock'])] + ($v['price'] !== null ? ['p' => (int)$v['price']] : []);
    }
    $out = [];
    foreach ($pdo->query('SELECT * FROM zm_products WHERE active=1 ORDER BY sort,created DESC') as $p) {
        $o = ['id' => $p['id'], 'c' => $p['cat'], 'n' => $p['name'], 'd' => $p['descr'], 'price' => (int)$p['price'], 'cols' => array_values($cols[$p['id']] ?? [])];
        if (!$o['cols']) continue;
        if ($p['old_price']) $o['old'] = (int)$p['old_price'];
        if ($p['video']) $o['v'] = $p['video'];
        if ($p['badge']) $o['t'] = $p['badge'];
        if ($p['gt']) $o['gt'] = 1;
        $out[] = $o;
    }
    return ['cats' => $cats, 'products' => $out];
}

/** Livraison : [code => [...]] */
function shipping_table(bool $all = false): array {
    $t = [];
    foreach (db()->query('SELECT * FROM zm_wilayas ORDER BY code') as $w) {
        if (!$all && !$w['active']) continue;
        $t[(int)$w['code']] = ['n' => $w['name'], 'ar' => $w['name_ar'], 'on' => (bool)$w['active'], 'home' => $w['home_price'] === null ? null : (int)$w['home_price'], 'desk' => $w['desk_price'] === null ? null : (int)$w['desk_price'], 'delay' => $w['delay']];
    }
    return $t;
}
function ship_price(int $w, string $mode): ?int {
    $s = settings();
    if ($mode === 'shop') return null; // retrait en boutique supprimé : livraison uniquement
    $t = shipping_table();
    if (!isset($t[$w])) return null;
    return $mode === 'desk' ? $t[$w]['desk'] : ($mode === 'home' ? $t[$w]['home'] : null);
}
// Nuancier de couleurs proposé dans l'admin (modifiable dans Catégories > Couleurs)
const ZM_PALETTE = [
    ['n' => 'Noir', 'hex' => '#1d1714'], ['n' => 'Blanc', 'hex' => '#f4f1ea'], ['n' => 'Écru', 'hex' => '#efe6d2'], ['n' => 'Beige', 'hex' => '#d9c6a8'],
    ['n' => 'Camel', 'hex' => '#b88a53'], ['n' => 'Marron', 'hex' => '#5a3a2a'], ['n' => 'Chocolat', 'hex' => '#4a2a20'], ['n' => 'Taupe', 'hex' => '#8b7d6b'],
    ['n' => 'Gris', 'hex' => '#8a8a8a'], ['n' => 'Anthracite', 'hex' => '#3a3a3c'], ['n' => 'Rouge', 'hex' => '#b3262b'], ['n' => 'Bordeaux', 'hex' => '#6d1f2a'],
    ['n' => 'Rose poudré', 'hex' => '#e8c4c0'], ['n' => 'Fuchsia', 'hex' => '#c2185b'], ['n' => 'Mauve', 'hex' => '#b08cc0'], ['n' => 'Violet', 'hex' => '#5e3a87'],
    ['n' => 'Bleu ciel', 'hex' => '#9cc6e4'], ['n' => 'Bleu roi', 'hex' => '#2747b8'], ['n' => 'Bleu marine', 'hex' => '#23306b'], ['n' => 'Bleu nuit', 'hex' => '#1f2a4a'],
    ['n' => 'Jean', 'hex' => '#3e5878'], ['n' => 'Turquoise', 'hex' => '#45c3c9'], ['n' => "Vert d'eau", 'hex' => '#a8d5c2'], ['n' => 'Vert', 'hex' => '#2f7a5e'],
    ['n' => 'Vert olive', 'hex' => '#6b6a3c'], ['n' => 'Kaki', 'hex' => '#7a7444'], ['n' => 'Moutarde', 'hex' => '#c9a227'], ['n' => 'Orange', 'hex' => '#d9772b'],
    ['n' => 'Corail', 'hex' => '#e8735f'], ['n' => 'Doré', 'hex' => '#c9aa7f'], ['n' => 'Argenté', 'hex' => '#c0c0c0'], ['n' => 'Léopard', 'hex' => '#b88a53'],
];
const ZM_SIZE_PRESETS = [
    'Du 36 au 50' => ['36', '38', '40', '42', '44', '46', '48', '50'], 'Du 38 au 46' => ['38', '40', '42', '44', '46'],
    'Grandes tailles 44-56' => ['44', '46', '48', '50', '52', '54', '56'], 'S / M / L / XL' => ['S', 'M', 'L', 'XL'], 'Taille unique' => ['Standard'],
];

function default_communes(): array { static $c = null; if ($c === null) $c = json_decode((string)@file_get_contents(__DIR__ . '/communes-dz.json'), true) ?: []; return $c; }

/** Code promo : renvoie [remise, livraison offerte] ou un message d'erreur */
function coupon_apply(string $code, int $subtotal) {
    $code = strtoupper(trim($code));
    if ($code === '') return [0, false, null];
    $st = db()->prepare('SELECT * FROM zm_coupons WHERE code=? AND active=1');
    $st->execute([$code]);
    $c = $st->fetch();
    if (!$c) return 'Code promo invalide';
    if ($c['expires'] && $c['expires'] < date('Y-m-d')) return 'Ce code promo a expiré';
    if ($c['max_uses'] > 0 && $c['uses'] >= $c['max_uses']) return 'Ce code promo n\'est plus disponible';
    if ($subtotal < (int)$c['min_total']) return 'Ce code demande un minimum de ' . da((int)$c['min_total']);
    $d = $c['kind'] === 'percent' ? (int)round($subtotal * min(100, (int)$c['value']) / 100) : min($subtotal, (int)$c['value']);
    return [$d, (bool)$c['free_ship'], $code];
}

/** Anti-abus simple par IP */
function rate_limit(string $key, int $max, int $win): void {
    $f = dirname(zm_cfg()['sqlite_file']) . '/.ht.rl_' . $key . '_' . md5(client_ip()) . '.json';
    if (!is_dir(dirname($f))) mkdir(dirname($f), 0755, true);
    $hits = array_filter(jd(@file_get_contents($f)), fn($t) => $t > time() - $win);
    if (count($hits) >= $max) fail('Trop de demandes, réessayez dans quelques minutes.', 429);
    $hits[] = time();
    @file_put_contents($f, json_encode(array_values($hits)));
}

function zm_log(string $user, string $action): void {
    try { db()->prepare('INSERT INTO zm_log (t,user,action) VALUES (?,?,?)')->execute([time(), $user, mb_substr($action, 0, 190)]); } catch (Throwable $e) {}
}

/** Requête HTTP sortante (transporteurs, Meta, TikTok) */
function http_req(string $method, string $url, array $headers = [], $body = null, int $timeout = 12): array {
    $ch = curl_init($url);
    $h = [];
    foreach ($headers as $k => $v) $h[] = "$k: $v";
    curl_setopt_array($ch, [CURLOPT_CUSTOMREQUEST => $method, CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => $timeout, CURLOPT_CONNECTTIMEOUT => 6, CURLOPT_HTTPHEADER => $h, CURLOPT_FOLLOWLOCATION => true]);
    if ($body !== null) curl_setopt($ch, CURLOPT_POSTFIELDS, is_string($body) ? $body : json_encode($body, JSON_UNESCAPED_UNICODE));
    $res = curl_exec($ch);
    $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $err = curl_error($ch);
    curl_close($ch);
    return ['code' => $code, 'body' => is_string($res) ? $res : '', 'json' => is_string($res) ? json_decode($res, true) : null, 'err' => $err];
}

/** E-mail de notification (nouvelle commande) */
function zm_notify(string $subject, string $html, string $text): void {
    $to = array_filter(array_map('trim', preg_split('/[,;\s]+/', (string)(settings()['notify_email'] ?? ''))), fn($e) => (bool)filter_var($e, FILTER_VALIDATE_EMAIL));
    if (!$to) return;
    $host = preg_replace(['/^www\./', '/:\d+$/'], '', strtolower((string)($_SERVER['HTTP_HOST'] ?? 'localhost')));
    $bd = 'zm' . bin2hex(random_bytes(8));
    $hdr = "From: Zarina <noreply@$host>\r\nMIME-Version: 1.0\r\nContent-Type: multipart/alternative; boundary=\"$bd\"";
    $b = "--$bd\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($text))
       . "--$bd\r\nContent-Type: text/html; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\n\r\n" . chunk_split(base64_encode($html)) . "--$bd--";
    foreach ($to as $a) { try { @mail($a, '=?UTF-8?B?' . base64_encode($subject) . '?=', $b, $hdr); } catch (Throwable $e) {} }
}
