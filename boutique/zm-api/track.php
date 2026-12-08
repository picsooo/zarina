<?php
// Statistiques de visite (anonymes) : pages vues, fiches produits, paniers, débuts de commande
require __DIR__ . '/lib.php';
if ($_SERVER['REQUEST_METHOD'] !== 'POST') json_out(['ok' => true]);
$b = body();
$ev = (string)($b['e'] ?? '');
if (!in_array($ev, ['pv', 'view', 'cart', 'checkout'], true)) json_out(['ok' => true]);
$sid = preg_replace('/[^a-z0-9]/i', '', (string)($b['sid'] ?? ''));
if (strlen($sid) < 8) json_out(['ok' => true]);
$ua = strtolower((string)($_SERVER['HTTP_USER_AGENT'] ?? ''));
if (preg_match('/bot|crawl|spider|preview|facebookexternalhit|headless/', $ua)) json_out(['ok' => true]);
$src = substr(preg_replace('/[^a-z0-9_.-]/', '', strtolower((string)($b['src'] ?? 'direct'))) ?: 'direct', 0, 40);
$pid = substr(preg_replace('/[^a-z0-9-]/', '', (string)($b['pid'] ?? '')), 0, 60);
$day = date('Y-m-d');
$pdo = db();
try {
    if ($ev === 'pv') {
        $dev = preg_match('/mobile|android|iphone/', $ua) ? 'mobile' : 'desktop';
        $pdo->prepare(is_mysql() ? 'INSERT IGNORE INTO zm_visits (day,sid,src,dev) VALUES (?,?,?,?)' : 'INSERT OR IGNORE INTO zm_visits (day,sid,src,dev) VALUES (?,?,?,?)')->execute([$day, $sid, $src, $dev]);
    }
    $q = is_mysql() ? 'INSERT INTO zm_events (day,ev,pid,src,n) VALUES (?,?,?,?,1) ON DUPLICATE KEY UPDATE n=n+1'
                    : 'INSERT INTO zm_events (day,ev,pid,src,n) VALUES (?,?,?,?,1) ON CONFLICT(day,ev,pid,src) DO UPDATE SET n=n+1';
    $pdo->prepare($q)->execute([$day, $ev, $pid, $src]);
} catch (Throwable $e) { error_log('ZM track: ' . $e->getMessage()); }
json_out(['ok' => true]);
