<?php
/*
 * Entry page for Sales Builder v2, shipped next to the built app.html.
 *
 * The build names the page app.html, so this file is the only directory index on any web server
 * (nginx and Apache both pick index.php when there is no index.html), as in sales-builder/projectv5.
 *
 * It mirrors sales-builder/projectv5/index.php: when the portal link carries a projectID (and its
 * var token), AccessebilityChecker starts the PHP session that every later /comphp call relies on.
 * Without a projectID the page is served unchanged and the app shows its "link incomplete" message.
 */

$projectID = isset($_REQUEST['projectID']) ? (string) $_REQUEST['projectID'] : '';

if ($projectID !== '') {
    chdir(__DIR__); // advanceSecureCheck reads "config.xml" relative to this folder, as in projectv5
    include $_SERVER['DOCUMENT_ROOT'] . DIRECTORY_SEPARATOR . 'AutoLoader.php';
    lib\AccessebilityChecker::advanceSecureCheck('config.xml');
}

header('Content-Type: text/html; charset=UTF-8');
header('Cache-Control: no-store, no-cache, must-revalidate');
readfile(__DIR__ . DIRECTORY_SEPARATOR . 'app.html');
