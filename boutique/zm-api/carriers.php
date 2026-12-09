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

// ---------------------------------------------------------------- Yalidine : listes officielles (wilayas, communes, bureaux) mises en cache 7 jours
const YAL_API = 'https://api.yalidine.app/v1/';
function zm_norm(string $s): string {
    $s = mb_strtolower(trim($s));
    $s = strtr($s, ['à'=>'a','â'=>'a','ä'=>'a','é'=>'e','è'=>'e','ê'=>'e','ë'=>'e','î'=>'i','ï'=>'i','ô'=>'o','ö'=>'o','ù'=>'u','û'=>'u','ü'=>'u','ç'=>'c','œ'=>'oe']);
    return preg_replace('/[^a-z0-9]/', '', $s);
}
/** Liste paginée Yalidine (wilayas, communes, centers), en cache */
function yal_list(array $c, string $res, array $q = [], bool $fresh = false): array {
    $f = dirname(zm_cfg()['sqlite_file']) . '/.ht.yal_' . $res . '_' . md5(json_encode($q)) . '.json';
    if (!$fresh && is_file($f) && filemtime($f) > time() - 7 * 86400) { $d = json_decode((string)file_get_contents($f), true); if (is_array($d) && $d) return $d; }
    $out = [];
    for ($page = 1; $page <= 10; $page++) {
        $r = http_req('GET', YAL_API . $res . '/?' . http_build_query($q + ['page' => $page, 'page_size' => 1000]), yal_h($c));
        if ($r['code'] !== 200 || !is_array($r['json'])) break;
        foreach (($r['json']['data'] ?? []) as $row) $out[] = $row;
        if (empty($r['json']['has_more'])) break;
    }
    if ($out) @file_put_contents($f, json_encode($out, JSON_UNESCAPED_UNICODE));
    return $out;
}
function yal_wilaya_name(array $c, int $code): string {
    foreach (yal_list($c, 'wilayas') as $w) if ((int)$w['id'] === $code) return (string)$w['name'];
    return (string)(shipping_table(true)[$code]['n'] ?? '');
}
/** Trouve la commune Yalidine correspondant au nom saisi : [nom exact Yalidine | null, suggestions] */
function yal_commune(array $c, int $w, string $name): array {
    $list = yal_list($c, 'communes', ['wilaya_id' => $w]);
    $n = zm_norm($name);
    $names = array_map(fn($x) => (string)$x['name'], $list);
    foreach ($names as $x) if (zm_norm($x) === $n) return [$x, []];
    $part = array_values(array_filter($names, fn($x) => $n !== '' && (str_contains(zm_norm($x), $n) || str_contains($n, zm_norm($x)))));
    if (count($part) === 1) return [$part[0], []];
    if (!$part) { usort($names, fn($a, $b) => levenshtein(zm_norm($a), $n) <=> levenshtein(zm_norm($b), $n)); $part = array_slice($names, 0, 4); }
    return [null, array_slice($part, 0, 6)];
}
/** Bureaux (stop desk) Yalidine d'une wilaya */
function yal_centers(array $c, int $w): array {
    return array_map(fn($x) => ['id' => (int)$x['center_id'], 'name' => (string)$x['name'], 'address' => (string)($x['address'] ?? ''), 'commune' => (string)$x['commune_name']], yal_list($c, 'centers', ['wilaya_id' => $w]));
}
/** Statut transporteur → statut boutique */
function carrier_map_status(string $txt): ?string {
    $l = mb_strtolower(trim($txt));
    if ($l === '') return null;
    if (preg_match('/retour|return|rembours|annul|refus/u', $l)) return 'returned';
    if (preg_match('/(^|[^a-z])(livr[ée]e?s?|delivered|encaiss[ée]e?s?)($|[^a-zé])/u', $l) && !preg_match('/en cours|non livr|en livraison|pour livreur/u', $l)) return 'delivered';
    return null;
}
function zr_h(array $c): array { return ['token' => (string)$c['token'], 'key' => (string)$c['key'], 'Content-Type' => 'application/json']; }
function eco_h(array $c): array { return ['Authorization' => 'Bearer ' . $c['token'], 'Content-Type' => 'application/json', 'Accept' => 'application/json']; }

/** Test des identifiants : [ok, message] */
function carrier_test(array $c): array {
    $p = $c['provider'];
    if ($p === 'none') return [false, 'Aucun transporteur choisi'];
    if ($p === 'yalidine') { $r = http_req('GET', YAL_API . 'wilayas/', yal_h($c)); return [$r['code'] === 200, $r['code'] === 200 ? 'Connexion Yalidine réussie' : 'Refusé par Yalidine (code ' . $r['code'] . ')']; }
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
        $wc = (int)$o['wilaya'];
        $wname = yal_wilaya_name($c, $wc);
        $from = yal_wilaya_name($c, (int)($c['from_wilaya'] ?? 16));
        if ($wname === '' || $from === '') return [false, 'Yalidine : liste des wilayas indisponible (vérifiez la connexion)', ''];
        $desk = $o['mode'] === 'desk';
        $sid = (int)($opt['stopdesk_id'] ?? 0);
        if ($desk) {
            $centers = yal_centers($c, $wc);
            if (!$sid) {
                $cn = zm_norm((string)($opt['commune'] ?? $o['commune']));
                $same = array_values(array_filter($centers, fn($x) => zm_norm($x['commune']) === $cn));
                if (count($same) === 1) $sid = $same[0]['id']; elseif (count($centers) === 1) $sid = $centers[0]['id'];
            }
            $ctr = array_values(array_filter($centers, fn($x) => $x['id'] === $sid))[0] ?? null;
            if (!$ctr) return [false, 'Choisissez le bureau Yalidine de la cliente (' . count($centers) . ' bureaux dans la wilaya)', ''];
            $commune = $ctr['commune'];
        } else {
            [$commune, $sugg] = yal_commune($c, $wc, (string)($opt['commune'] ?? $o['commune']));
            if (!$commune) return [false, 'Commune « ' . ($opt['commune'] ?? $o['commune']) . ' » inconnue chez Yalidine' . ($sugg ? '. Proches : ' . implode(', ', $sugg) : '') . '. Corrigez la commune dans la commande.', ''];
        }
        // Le total encaissé inclut déjà nos frais de livraison : freeshipping=true pour que Yalidine ne les ajoute pas une 2e fois
        $d = ['order_id' => $o['num'], 'from_wilaya_name' => $from, 'firstname' => $parts[0], 'familyname' => $parts[1] ?? $parts[0], 'contact_phone' => $o['tel'],
            'address' => $o['addr'] ?: $commune, 'to_commune_name' => $commune, 'to_wilaya_name' => $wname, 'product_list' => mb_substr($prod, 0, 250),
            'price' => $amount, 'do_insurance' => false, 'declared_value' => $amount, 'length' => 30, 'width' => 25, 'height' => 8, 'weight' => 1, 'freeshipping' => true,
            'is_stopdesk' => $desk, 'has_exchange' => false];
        if ($desk) $d['stopdesk_id'] = $sid;
        $r = http_req('POST', YAL_API . 'parcels/', yal_h($c), [$d]);
        $res = $r['json'][$o['num']] ?? null;
        if ($res && (($res['success'] ?? false) === true || ($res['success'] ?? '') === 'true' || !empty($res['tracking']))) return [true, (string)$res['tracking'], (string)($res['label'] ?? '')];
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
    if ($p === 'yalidine') { $r = http_req('GET', YAL_API . 'parcels/' . rawurlencode($tracking), yal_h($c)); $txt = (string)($r['json']['data'][0]['last_status'] ?? ''); }
    elseif ($p === 'procolis') { $r = http_req('POST', 'https://procolis.com/api_v1/lire', zr_h($c), ['Colis' => [['Tracking' => $tracking]]]); $txt = (string)($r['json']['Colis'][0]['Situation'] ?? ''); }
    elseif (str_starts_with($p, 'eco_')) { $r = http_req('GET', eco_host($c) . 'api/v1/get/tracking/info?tracking=' . rawurlencode($tracking), eco_h($c)); $j = $r['json'] ?? []; $act = $j['activity'] ?? []; $txt = (string)(is_array($act) && $act ? (end($act)['status'] ?? '') : ($j['status'] ?? '')); }
    $map = carrier_map_status($txt);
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
        @set_time_limit(240);
        for ($i = 1; $i <= 58; $i++) {
            $r = http_req('GET', YAL_API . "fees/?from_wilaya_id=$from&to_wilaya_id=$i", yal_h($c), null, 8);
            $pc = $r['json']['per_commune'] ?? [];
            if ($pc) { $f = reset($pc); $out[$i] = [(int)($f['express_home'] ?? 0) ?: null, (int)($f['express_desk'] ?? 0) ?: null]; }
            usleep(1300000); // Yalidine : 50 requêtes / minute maximum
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
