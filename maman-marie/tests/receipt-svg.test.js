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
    orderDate: "24/12/2026 10:00",
    paidDate: "24/12/2026 10:15",
    phoneWhatsapp: "2250172123328",
    theme: { orange: "#123456" }
  }, options || {});
  return context.window.MMReceiptSVG.create(order, settings);
}

test("generates a square SVG receipt with the brand, payment details, logo, and custom palette", function () {
  var svg = createReceipt();
  assert.match(svg, /width="1080" height="1080" viewBox="0 0 1080 1080"/);
  assert.match(svg, /data:image\/png;base64,AA==/);
  assert.match(svg, /#123456/);
  assert.match(svg, /REÇU DE PAIEMENT/);
  assert.match(svg, /RÉFÉRENCE/);
  assert.match(svg, /Aminata K\./);
  assert.match(svg, /Cracky x 5/);
  assert.match(svg, /1[\u00a0\u202f]500 FCFA/);
  assert.match(svg, /WhatsApp : \+225 01 72 12 33 28/);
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

test("expands its square canvas to keep long item details inside the receipt", function () {
  var details = Array(40).fill("Produit local quantité 12 prix 500 FCFA").join("\n");
  var svg = createReceipt({ items: details });
  var dimensions = svg.match(/width="(\d+)" height="(\d+)" viewBox="0 0 (\d+) (\d+)"/);
  assert.ok(dimensions);
  assert.equal(dimensions[1], dimensions[2]);
  assert.equal(dimensions[3], dimensions[4]);
  assert.ok(Number(dimensions[1]) > 1080);
  assert.match(svg, /Produit local quantité 12 prix 500 FCFA/);
});

test("requires an embedded logo so the downloaded SVG remains self-contained", function () {
  assert.throws(function () {
    context.window.MMReceiptSVG.create({}, { logoDataUri: "../assets/img/logo.png" });
  }, /intégré au reçu SVG/);
});
