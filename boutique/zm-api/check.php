<?php
// Diagnostic d'installation : ouvrir /zm-api/check.php
header('Content-Type: text/plain; charset=utf-8');
$ok = fn($b) => $b ? 'OK' : 'PROBLÈME';
echo "Zarina — diagnostic\n====================\n";
echo 'PHP ' . PHP_VERSION . ' : ' . $ok(version_compare(PHP_VERSION, '8.0', '>=')) . "\n";
echo 'PDO SQLite : ' . $ok(extension_loaded('pdo_sqlite')) . "\n";
echo 'cURL (transporteurs, Meta, TikTok) : ' . $ok(extension_loaded('curl')) . "\n";
echo 'Dossier data accessible en écriture : ' . $ok(is_writable(__DIR__ . '/data')) . "\n";
echo 'Dossier uploads accessible en écriture : ' . $ok(is_writable(dirname(__DIR__) . '/uploads')) . "\n";
try { require __DIR__ . '/lib.php'; $n = (int)db()->query('SELECT COUNT(*) FROM zm_products')->fetchColumn(); echo "Base de données : OK ($n produits)\n"; }
catch (Throwable $e) { echo 'Base de données : PROBLÈME — ' . $e->getMessage() . "\n"; }
