<?php
// Communes d'une wilaya (formulaire de commande)
require __DIR__ . '/lib.php';
$w = (string)(int)($_GET['w'] ?? 0);
$c = default_communes()[$w] ?? [];
header('Cache-Control: public, max-age=86400');
json_out(['ok' => true, 'communes' => array_map(fn($x) => $x[0], $c)]);
