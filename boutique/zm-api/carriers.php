<?php
// Transporteurs (Yalidine, ZR Express / Procolis, sociétés Ecotrack) + événements serveur Meta / TikTok
declare(strict_types=1);

const ZM_ECOTRACK = [
    'dhd' => ['DHD', 'https://dhd.ecotrack.dz/'], 'conexlog' => ['Conexlog', 'https://app.conexlog-dz.com/'], 'anderson' => ['Anderson Delivery', 'https://anderson.ecotrack.dz/'],
    'areex' => ['Areex', 'https://areex.ecotrack.dz/'], 'baconsult' => ['BA Consult', 'https://bacexpress.ecotrack.dz/'], 'coyote' => ['Coyote Express', 'https://coyoteexpressdz.ecotrack.dz/'],
    'distazero' => ['Distazero', 'https://distazero.ecotrack.dz/'], 'e48hr' => ['48Hr Livraison', 'https://48hr.ecotrack.dz/'], 'fret' => ['FRET.Direct', 'https://fret.ecotrack.dz/'],
    'golivri' => ['GoLivri', 'https://golivri.ecotrack.dz/'], 'monohub' => ['Mono Hub', 'https://mono.ecotrack.dz/'], 'msmgo' => ['MSM Go', 'https://msmgo.ecotrack.dz/'],
    'negmar' => ['Negmar Express', 'https://negmar.ecotrack.dz/'], 'packers' => ['Packers', 'https://packers.ecotrack.dz/'], 'prest' => ['Prest', 'https://prest.ecotrack.dz/'],
    'rblivraison' => ['RB Livraison', 'https://rblivraison.ecotrack.dz/'], 'rex' => ['Rex Livraison', 'https://rex.ecotrack.dz/'], 'rocket' => ['Rocket Delivery', 'https://rocket.ecotrack.dz/'],
    'salva' => ['Salva Delivery', 'https://salvadelivery.ecotrack.dz/'], 'speed' => ['Speed Delivery', 'https://speeddelivery.ecotrack.dz/'], 'tsl' => ['TSL Express', 'https://tsl.ecotrack.dz/'],
    'worldexpress' => ['World Express', 'https://worldexpress.ecotrack.dz/'],
];

function carrier_list(): array {
    $l = ['none' => 'Aucun (envoi manuel)', 'yalidine' => 'Yalidine', 'procolis' => 'ZR Express (Procolis)'];
    foreach (ZM_ECOTRACK as $k => $v) $l['eco_' . $k] = $v[0] . ' (Ecotrack)';
    $l['eco_custom'] = 'Autre société Ecotrack (adresse à saisir)';
    return $l;
}
function carrier_cfg(): array { return (settings()['carrier'] ?? []) + ['provider' => 'none']; }
function carrier_name(string $p): string { return carrier_list()[$p] ?? $p; }
function eco_host(array $c): string {
    $p = substr($c['provider'], 4);
    $h = $p === 'custom' ? trim((string)($c['ecotrack_host'] ?? '')) : (ZM_ECOTRACK[$p][1] ?? '');
    if ($h !== '' && !preg_match('#^https://#', $h)) $h = 'https://' . $h;
    return rtrim($h, '/') . '/';
}
function yal_h(array $c): array { return ['X-API-ID' => (string)$c['id'], 'X-API-TOKEN' => (string)$c['token'], 'Content-Type' => 'application/json']; }
function zr_h(array $c): array { return ['token' => (string)$c['token'], 'key' => (string)$c['key'], 'Content-Type' => 'application/json']; }
function eco_h(array $c): array { return ['Authorization' => 'Bearer ' . $c['token'], 'Content-Type' => 'application/json', 'Accept' => 'application/json']; }

/** Test des identifiants : [ok, message] */
function carrier_test(array $c): array {
    $p = $c['provider'];
    if ($p === 'none') return [false, 'Aucun transporteur choisi'];
    if ($p === 'yalidine') { $r = http_req('GET', 'https://api.yalidine.app/v1/wilayas/', yal_h($c)); return [$r['code'] === 200, $r['code'] === 200 ? 'Connexion Yalidine réussie' : 'Refusé par Yalidine (code ' . $r['code'] . ')']; }
    if ($p === 'procolis') { $r = http_req('GET', 'https://procolis.com/api_v1/token', zr_h($c)); $ok = $r['code'] === 200 && (($r['json']['Statut'] ?? '') === 'Accès activé'); return [$ok, $ok ? 'Connexion ZR Express réussie' : 'Refusé par ZR Express (code ' . $r['code'] . ')']; }
    $r = http_req('GET', eco_host($c) . 'api/v1/get/wilayas', eco_h($c));
    return [$r['code'] === 200, $r['code'] === 200 ? 'Connexion réussie' : 'Refusé (code ' . $r['code'] . ($r['err'] ? ', ' . $r['err'] : '') . ')'];
}

/** Envoi d'une commande au transporteur : [ok, tracking|message, label] */
function carrier_send(array $o, array $items, array $c, array $opt = []): array {
    $p = $c['provider'];
    $w = shipping_table(true)[(int)$o['wilaya']] ?? ['n' => ''];
    $prod = implode(', ', array_map(fn($i) => $i['qty'] . ' x ' . $i['name'] . ' ' . trim($i['color'] . ' ' . $i['size']), $items));
    $amount = (int)$o['total'];
    if ($p === 'yalidine') {
        $parts = preg_split('/\s+/', trim($o['name']), 2);
        $from = shipping_table(true)[(int)($c['from_wilaya'] ?? 16)]['n'] ?? 'Alger';
        $d = ['order_id' => $o['num'], 'from_wilaya_name' => $from, 'firstname' => $parts[0], 'familyname' => $parts[1] ?? $parts[0], 'contact_phone' => $o['tel'],
            'address' => $o['addr'] ?: $o['commune'], 'to_commune_name' => $opt['commune'] ?? $o['commune'], 'to_wilaya_name' => $w['n'], 'product_list' => mb_substr($prod, 0, 250),
            'price' => $amount, 'do_insurance' => false, 'declared_value' => $amount, 'length' => 30, 'width' => 25, 'height' => 8, 'weight' => 1, 'freeshipping' => false,
            'is_stopdesk' => $o['mode'] === 'desk', 'has_exchange' => false];
        if ($o['mode'] === 'desk') { if (empty($opt['stopdesk_id'])) return [false, 'Pour Yalidine en bureau, indiquez l\'identifiant du bureau (stopdesk_id)', '']; $d['stopdesk_id'] = (int)$opt['stopdesk_id']; }
        $r = http_req('POST', 'https://api.yalidine.app/v1/parcels/', yal_h($c), [$d]);
        $res = $r['json'][$o['num']] ?? null;
        if ($res && (($res['success'] ?? false) === true || ($res['status'] ?? '') === 'true' || !empty($res['tracking']))) return [true, (string)$res['tracking'], (string)($res['label'] ?? '')];
        return [false, 'Yalidine : ' . ($res['message'] ?? ('erreur ' . $r['code'] . ' ' . mb_substr($r['body'], 0, 200))), ''];
    }
    if ($p === 'procolis') {
        $d = ['Colis' => [['Tracking' => '', 'TypeLivraison' => $o['mode'] === 'desk' ? '1' : '0', 'TypeColis' => '0', 'Confrimee' => '1', 'Client' => $o['name'], 'MobileA' => $o['tel'],
            'MobileB' => $o['tel2'] ?? '', 'Adresse' => $o['addr'] ?: $o['commune'], 'IDWilaya' => (string)$o['wilaya'], 'Commune' => $opt['commune'] ?? $o['commune'], 'Total' => (string)$amount,
            'Note' => mb_substr((string)$o['note'], 0, 200), 'TProduit' => mb_substr($prod, 0, 250), 'id_Externe' => $o['num'], 'Source' => 'Zarina']]];
        $r = http_req('POST', 'https://procolis.com/api_v1/add_colis', zr_h($c), $d);
        $res = $r['json']['Colis'][0] ?? null;
        if ($res && ($res['MessageRetour'] ?? '') === 'Good') return [true, (string)($res['Tracking'] ?? ''), ''];
        return [false, 'ZR Express : ' . ($res['MessageRetour'] ?? ('erreur ' . $r['code'])), ''];
    }
    if (str_starts_with($p, 'eco_')) {
        $d = ['reference' => $o['num'], 'nom_client' => $o['name'], 'telephone' => $o['tel'], 'adresse' => $o['addr'] ?: $o['commune'], 'commune' => $opt['commune'] ?? $o['commune'],
            'code_wilaya' => (int)$o['wilaya'], 'montant' => $amount, 'remarque' => mb_substr((string)$o['note'], 0, 250), 'produit' => mb_substr($prod, 0, 250), 'type' => 1, 'stop_desk' => $o['mode'] === 'desk' ? 1 : 0];
        if (!empty($o['tel2'])) $d['telephone_2'] = $o['tel2'];
        $r = http_req('POST', eco_host($c) . 'api/v1/create/order', eco_h($c), $d);
        $j = $r['json'] ?? [];
        if (!empty($j['success']) || !empty($j['tracking'])) return [true, (string)($j['tracking'] ?? ''), ''];
        return [false, 'Transporteur : ' . ($j['message'] ?? ('erreur ' . $r['code'] . ' ' . mb_substr($r['body'], 0, 200))), ''];
    }
    return [false, 'Aucun transporteur configuré', ''];
}

/** Suivi : [statut texte du transporteur, statut boutique déduit|null] */
function carrier_track(string $tracking, array $c): array {
    $p = $c['provider'];
    $txt = '';
    if ($p === 'yalidine') { $r = http_req('GET', 'https://api.yalidine.app/v1/parcels/' . rawurlencode($tracking), yal_h($c)); $txt = (string)($r['json']['data'][0]['last_status'] ?? ''); }
    elseif ($p === 'procolis') { $r = http_req('POST', 'https://procolis.com/api_v1/lire', zr_h($c), ['Colis' => [['Tracking' => $tracking]]]); $txt = (string)($r['json']['Colis'][0]['Situation'] ?? ''); }
    elseif (str_starts_with($p, 'eco_')) { $r = http_req('GET', eco_host($c) . 'api/v1/get/tracking/info?tracking=' . rawurlencode($tracking), eco_h($c)); $j = $r['json'] ?? []; $act = $j['activity'] ?? []; $txt = (string)(is_array($act) && $act ? (end($act)['status'] ?? '') : ($j['status'] ?? '')); }
    $l = mb_strtolower($txt);
    $map = null;
    if (preg_match('/retour|return|rembours|annul|refus/u', $l)) $map = 'returned';
    elseif (preg_match('/livr[ée]|delivered|encaiss/u', $l) && !preg_match('/en cours|non livr|en livraison/u', $l)) $map = 'delivered';
    return [$txt, $map];
}

/** Tarifs du transporteur → [code wilaya => [home, desk]] */
function carrier_rates(array $c): array {
    $p = $c['provider'];
    $out = [];
    if ($p === 'procolis') {
        $r = http_req('POST', 'https://procolis.com/api_v1/tarification', zr_h($c));
        foreach (($r['json'] ?? []) as $w) if (isset($w['IDWilaya'])) $out[(int)$w['IDWilaya']] = [(int)($w['Domicile'] ?? 0) ?: null, (int)($w['Stopdesk'] ?? 0) ?: null];
    } elseif (str_starts_with($p, 'eco_')) {
        $r = http_req('GET', eco_host($c) . 'api/v1/get/fees', eco_h($c));
        foreach (($r['json']['livraison'] ?? []) as $w) if (isset($w['wilaya_id'])) $out[(int)$w['wilaya_id']] = [(int)($w['tarif'] ?? 0) ?: null, (int)($w['tarif_stopdesk'] ?? 0) ?: null];
    } elseif ($p === 'yalidine') {
        $from = (int)($c['from_wilaya'] ?? 16);
        for ($i = 1; $i <= 58; $i++) {
            $r = http_req('GET', "https://api.yalidine.app/v1/fees/?from_wilaya_id=$from&to_wilaya_id=$i", yal_h($c), null, 8);
            $pc = $r['json']['per_commune'] ?? [];
            if ($pc) { $f = reset($pc); $out[$i] = [(int)($f['express_home'] ?? 0) ?: null, (int)($f['express_desk'] ?? 0) ?: null]; }
            usleep(220000);
        }
    }
    return $out;
}

// ---------------------------------------------------------------- Événements serveur (Meta Conversions API, TikTok Events API)
function zm_h(string $v): string { return hash('sha256', mb_strtolower(trim($v))); }
function zm_phone_e164(string $tel): string { $t = norm_tel($tel); return '213' . ltrim($t, '0'); }

function server_purchase(array $o, array $items, array $ctx): void {
    $px = settings()['pixels'] ?? [];
    $ids = array_values(array_unique(array_map(fn($i) => $i['product_id'], $items)));
    $url = (string)($ctx['url'] ?? '');
    $ua = (string)($_SERVER['HTTP_USER_AGENT'] ?? '');
    if (!empty($px['meta_id']) && !empty($px['meta_token'])) {
        $parts = preg_split('/\s+/', trim($o['name']), 2);
        $ud = ['ph' => [zm_h(zm_phone_e164($o['tel']))], 'fn' => [zm_h($parts[0])], 'ct' => [zm_h((string)$o['commune'])], 'country' => [zm_h('dz')], 'client_ip_address' => client_ip(), 'client_user_agent' => $ua];
        if (!empty($parts[1])) $ud['ln'] = [zm_h($parts[1])];
        if (!empty($ctx['fbp'])) $ud['fbp'] = (string)$ctx['fbp'];
        if (!empty($ctx['fbc'])) $ud['fbc'] = (string)$ctx['fbc'];
        $ev = ['event_name' => 'Purchase', 'event_time' => time(), 'event_id' => $o['num'], 'action_source' => 'website', 'event_source_url' => $url, 'user_data' => $ud,
            'custom_data' => ['currency' => 'DZD', 'value' => (int)$o['total'], 'content_type' => 'product', 'content_ids' => $ids, 'num_items' => array_sum(array_map(fn($i) => (int)$i['qty'], $items))]];
        $body = ['data' => [$ev]];
        if (!empty($px['meta_test'])) $body['test_event_code'] = $px['meta_test'];
        http_req('POST', 'https://graph.facebook.com/v19.0/' . rawurlencode($px['meta_id']) . '/events?access_token=' . rawurlencode($px['meta_token']), ['Content-Type' => 'application/json'], $body, 5);
    }
    if (!empty($px['tiktok_id']) && !empty($px['tiktok_token'])) {
        $user = ['phone' => zm_h('+' . zm_phone_e164($o['tel'])), 'ip' => client_ip(), 'user_agent' => $ua];
        if (!empty($ctx['ttclid'])) $user['ttclid'] = (string)$ctx['ttclid'];
        if (!empty($ctx['ttp'])) $user['ttp'] = (string)$ctx['ttp'];
        $body = ['event_source' => 'web', 'event_source_id' => $px['tiktok_id'], 'data' => [[
            'event' => 'PlaceAnOrder', 'event_time' => time(), 'event_id' => $o['num'], 'user' => $user, 'page' => ['url' => $url],
            'properties' => ['currency' => 'DZD', 'value' => (int)$o['total'], 'content_type' => 'product', 'contents' => array_map(fn($i) => ['content_id' => $i['product_id'], 'content_name' => $i['name'], 'quantity' => (int)$i['qty'], 'price' => (int)$i['price']], $items)]]]];
        http_req('POST', 'https://business-api.tiktok.com/open_api/v1.3/event/track/', ['Access-Token' => $px['tiktok_token'], 'Content-Type' => 'application/json'], $body, 5);
    }
}
