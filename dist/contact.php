<?php
declare(strict_types=1);

/**
 * Terra Core Technical Services — Enquiry Form Handler
 * Configured from src/site.config.json at build time.
 */

$RECIPIENT   = 'info@bluecoretechuae.com';
$BRAND       = 'Terra Core Technical Services';
$THANK_YOU   = 'thank-you.html';

$isAjax = (
    (!empty($_SERVER['HTTP_X_REQUESTED_WITH']) && strtolower($_SERVER['HTTP_X_REQUESTED_WITH']) === 'xmlhttprequest') ||
    (isset($_SERVER['HTTP_ACCEPT']) && stripos($_SERVER['HTTP_ACCEPT'], 'application/json') !== false)
);

function respond(bool $ok, string $message, int $code = 200, bool $isAjax = false, string $redirect = ''): void {
    if ($isAjax) {
        http_response_code($code);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $ok, 'message' => $message, 'redirect' => $redirect]);
        exit;
    }
    if ($ok && $redirect !== '') {
        header('Location: ' . $redirect, true, 303);
        exit;
    }
    http_response_code($code);
    header('Content-Type: text/html; charset=utf-8');
    echo '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Enquiry</title><link rel="stylesheet" href="assets/css/styles.css"></head><body><main class="container message-page"><h1>' . ($ok ? 'Thank you' : 'Unable to send') . '</h1><p>' . htmlspecialchars($message, ENT_QUOTES, 'UTF-8') . '</p><div class="btn-row"><a class="btn btn-primary" href="contact.html">Back to Contact</a></div></main></body></html>';
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    respond(false, 'Method not allowed.', 405, $isAjax);
}

// Honeypot check
if (!empty($_POST['company_website'] ?? '')) {
    respond(true, 'Thank you. Your enquiry has been received.', 200, $isAjax, $THANK_YOU);
}

$clean = static function (string $key, int $max = 300): string {
    $val = trim((string)($_POST[$key] ?? ''));
    $val = str_replace(["\r", "\n"], ' ', $val);
    return mb_substr($val, 0, $max, 'UTF-8');
};

$name     = $clean('name', 120);
$phone    = $clean('phone', 60);
$email    = $clean('email', 160);
$service  = $clean('service', 160);
$location = $clean('location', 160);
$message  = mb_substr(trim((string)($_POST['message'] ?? '')), 0, 4000, 'UTF-8');

if ($name === '' || mb_strlen($name, 'UTF-8') < 2) {
    respond(false, 'Please enter your name.', 422, $isAjax);
}
if ($phone === '' && $email === '') {
    respond(false, 'Please provide a phone number or email address.', 422, $isAjax);
}
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) {
    respond(false, 'Please enter a valid email address.', 422, $isAjax);
}
if ($message === '' || mb_strlen($message, 'UTF-8') < 10) {
    respond(false, 'Please describe your project or enquiry (at least 10 characters).', 422, $isAjax);
}

$subject = sprintf('[Website Enquiry] %s — %s', $service !== '' ? $service : 'General Enquiry', $name);
$bodyLines = [
    "New website enquiry for {$BRAND}",
    str_repeat('=', 48),
    "Name:     {$name}",
    "Phone:    " . ($phone !== '' ? $phone : 'Not provided'),
    "Email:    " . ($email !== '' ? $email : 'Not provided'),
    "Service:  " . ($service !== '' ? $service : 'Not specified'),
    "Location: " . ($location !== '' ? $location : 'Not specified'),
    "",
    "Message:",
    $message,
    "",
    str_repeat('-', 48),
    "Submitted: " . gmdate('Y-m-d H:i:s') . " UTC",
];

$host = preg_replace('/[^a-zA-Z0-9.-]/', '', (string)($_SERVER['SERVER_NAME'] ?? 'terracoreuae.com'));
$headers = [
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    "From: {$BRAND} Website <no-reply@{$host}>",
];
if ($email !== '') {
    $headers[] = "Reply-To: {$name} <{$email}>";
}

$sent = @mail($RECIPIENT, $subject, implode("\r\n", $bodyLines), implode("\r\n", $headers));
if (!$sent) {
    respond(false, 'Your enquiry could not be sent automatically right now. Please call us or reach us on WhatsApp.', 500, $isAjax);
}

respond(true, 'Thank you. Your enquiry has been sent.', 200, $isAjax, $THANK_YOU);
