<?php
// Données du site (chargées par index.html avant assets/shop.js)
require __DIR__ . '/lib.php';
header('Content-Type: application/javascript; charset=utf-8');
header('Cache-Control: no-store');
try {
    $s = settings();
    $px = $s['pixels'] ?? [];
    $ship = [];
    foreach (shipping_table() as $code => $w) $ship[$code] = [$w['n'], $w['home'], $w['desk'], $w['delay']];
    $data = catalog() + [
        'api' => 'zm-api/',
        'ship' => $ship,
        'set' => ['name' => $s['shop_name'], 'tel' => $s['tel'], 'wa' => preg_replace('/\D/', '', (string)$s['whatsapp']), 'addr' => $s['address'], 'ig' => $s['instagram'], 'fb' => $s['facebook'], 'tt' => $s['tiktok'], 'maps' => $s['maps'],
            'pay' => array_values($s['pay_methods'] ?? ['cod']), 'bm' => $s['bm_info'] ?? '', 'pickup' => !empty($s['shop_pickup']), 'freeFrom' => (int)($s['free_ship_from'] ?? 0),
            'maquette' => !empty($s['maquette']), 'confirm' => $s['confirm_msg'] ?? ''],
        'px' => ['meta' => $px['meta_id'] ?? '', 'tiktok' => $px['tiktok_id'] ?? '', 'ga4' => $px['ga4_id'] ?? ''],
    ];
    echo 'window.ZM=' . json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES) . ';';
} catch (Throwable $e) {
    error_log('ZM catalog: ' . $e->getMessage());
    echo '/* catalogue indisponible */';
}
