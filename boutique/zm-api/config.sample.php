<?php
// ================= CONFIGURATION ZARINA MODE (Webminds Admin) =================
// Base de données : 'sqlite' (aucune configuration, un simple fichier, recommandé)
// ou 'mysql' (remplir les 4 lignes ci-dessous avec la base créée dans cPanel).
return [
    'driver'      => 'sqlite',
    'sqlite_file' => __DIR__ . '/data/.ht.zarina.sqlite',

    'mysql_host'  => 'localhost',
    'mysql_db'    => '',
    'mysql_user'  => '',
    'mysql_pass'  => '',

    // Compte administrateur créé au premier lancement (mot de passe stocké chiffré, à changer dans Réglages)
    'admin_user'      => 'admin',
    'admin_pass_hash' => '', // à remplir : password_hash('VotreMotDePasse', PASSWORD_DEFAULT)
];
