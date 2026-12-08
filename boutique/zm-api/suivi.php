<?php
// Suivi de commande par le client (numéro + téléphone)
require __DIR__ . '/lib.php';
rate_limit('suivi', 20, 600);
$num = strtoupper(trim((string)($_GET['n'] ?? '')));
$tel = norm_tel((string)($_GET['t'] ?? ''));
if ($num === '' || $tel === '') json_out(['ok' => true, 'order' => null]);
$st = db()->prepare('SELECT num,status,total,tracking,carrier,created FROM zm_orders WHERE num=? AND tel=?');
$st->execute([$num, $tel]);
$o = $st->fetch();
if (!$o) { usleep(300000); json_out(['ok' => true, 'order' => null]); }
json_out(['ok' => true, 'order' => ['num' => $o['num'], 'status' => $o['status'], 'label' => ZM_STATUS_FR[$o['status']] ?? $o['status'], 'total' => (int)$o['total'], 'tracking' => $o['tracking'], 'date' => date('d/m/Y', (int)$o['created'])]]);
