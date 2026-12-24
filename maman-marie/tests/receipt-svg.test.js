"use strict";

var assert = require("node:assert/strict");
var fs = require("node:fs");
var path = require("node:path");
var test = require("node:test");
var vm = require("node:vm");

var context = { window: {} };
var source = fs.readFileSync(path.join(__dirname, "..", "admin", "receipt-svg.js"), "utf8");
vm.runInNewContext(source, context);

function createReceipt(overrides, options) {
  var order = Object.assign({
    id: 42,
    customer_name: "Aminata K.",
    customer_phone: "+225 07 00 00 00 00",
    items: "Cracky x 5\nArachides grillées x 2",
    total_cfa: 1500
  }, overrides || {});
  var settings = Object.assign({
    logoDataUri: "data:image/png;base64,AA==",
    qrDataUri: "data:image/jpeg;base64,Qg==",
    orderDate: "24/12/2026 10:00",
    paidDate: "24/12/2026 10:15",
    phoneCall: "2250172123328",
    phoneWhatsapp: "2250172123328",
    theme: { orange: "#123456", cocoa: "#345678" }
  }, options || {});
  return context.window.MMReceiptSVG.create(order, settings);
}

test("generates a fixed-size landscape SVG receipt matching the reference layout", function () {
  var svg = createReceipt();
  assert.match(svg, /width="187\.9mm" height="112\.2mm" viewBox="0 0 710 424"/);
  assert.match(svg, /data:image\/png;base64,AA==/);
  assert.match(svg, /data:image\/jpeg;base64,Qg==/);
  assert.match(svg, /id="receipt-qr-colorize"/);
  assert.match(svg, /<image href="data:image\/jpeg;base64,Qg==" x="535" y="327" width="68" height="68"[^>]*filter="url\(#receipt-qr-colorize\)"/);
  assert.match(svg, /values="0 0 0 0 0\.2039 0 0 0 0 0\.3373 0 0 0 0 0\.4706 -0\.329 -0\.646 -0\.125 1 0"/);
  assert.match(svg, /x="535" y="327" width="68" height="68"/);
  assert.match(svg, /#123456/);
  assert.match(svg, /REÇU DE PAIEMENT/);
  assert.match(svg, /Référence/);
  assert.match(svg, /Date : 24\/12\/2026 10:15/);
  assert.match(svg, /Aminata K\./);
  assert.match(svg, /Cracky x 5/);
  assert.match(svg, /1[\u00a0\u202f]500/);
  assert.match(svg, /FCFA/);
  assert.match(svg, /WhatsApp : \+225 01 72 12 33 28/);
  assert.match(svg, /QR WhatsApp du site/);
  assert.doesNotMatch(svg, /Signature \/ cachet/);
  assert.match(svg, /y="414"[^>]*>MERCI POUR VOTRE CONFIANCE/);
  assert.doesNotMatch(svg, /<rect x="2" y="396" width="706" height="26"/);
  assert.match(svg, /PAYÉ/);
});

test("escapes customer and item text before placing it in SVG", function () {
  var svg = createReceipt({
    customer_name: "A <script> & Co",
    items: "Produit <img src=x onerror=alert(1)>"
  });
  assert.match(svg, /A &lt;script&gt; &amp; Co/);
  assert.match(svg, /Produit &lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(svg, /<script>|<img/);
});

test("fits the order details shown in the admin and keeps the print size fixed", function () {
  var details = "– Produit : Cracky\n– Prix unitaire de détail : 100\nFCFA\n– Quantité : 10 unité(s)\n– Sous-total : 1 000 FCFA";
  var svg = createReceipt({ items: details });
  assert.match(svg, /width="187\.9mm" height="112\.2mm" viewBox="0 0 710 424"/);
  assert.match(svg, /– Sous-total : 1 000 FCFA/);

  var excessiveDetails = Array(40).fill("Produit local quantité 12 prix 500 FCFA").join("\n");
  assert.throws(function () {
    createReceipt({ items: excessiveDetails });
  }, /5 lignes disponibles/);
});

test("requires embedded logo and QR images so the SVG is self-contained", function () {
  assert.throws(function () {
    context.window.MMReceiptSVG.create({}, { logoDataUri: "../assets/img/logo.png" });
  }, /intégré au reçu SVG/);
  assert.throws(function () {
    context.window.MMReceiptSVG.create({}, { logoDataUri: "data:image/png;base64,AA==" });
  }, /code QR du site doit être intégré/);
});
