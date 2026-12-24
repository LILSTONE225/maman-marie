(function () {
  "use strict";

  var defaults = {
    orange: "#ff5a1f",
    yellow: "#ffd43b",
    cocoa: "#24160f",
    cream: "#fff4d6",
    orangeDark: "#e04a12"
  };

  function escapeXml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (character) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        "\"": "&quot;",
        "'": "&apos;"
      }[character];
    });
  }

  function color(theme, key) {
    var value = theme && theme[key];
    return /^#[0-9a-f]{6}$/i.test(value || "") ? value : defaults[key];
  }

  function channel(value, start) {
    return (parseInt(value.slice(start, start + 2), 16) / 255).toFixed(4);
  }

  function wrap(value, maxCharacters) {
    var lines = [];
    String(value == null ? "" : value).replace(/\r/g, "").split("\n").forEach(function (paragraph) {
      var words = paragraph.trim().split(/\s+/).filter(Boolean);
      var line = "";
      words.forEach(function (word) {
        while (word.length > maxCharacters) {
          if (line) {
            lines.push(line);
            line = "";
          }
          lines.push(word.slice(0, maxCharacters));
          word = word.slice(maxCharacters);
        }
        if (!word) return;
        if (line && line.length + word.length + 1 > maxCharacters) {
          lines.push(line);
          line = word;
        } else {
          line = line ? line + " " + word : word;
        }
      });
      if (line) lines.push(line);
    });
    return lines.length ? lines : ["—"];
  }

  function text(x, y, value, size, fill, weight, anchor, letterSpacing, maxWidth, italic) {
    var stringValue = String(value == null ? "" : value);
    var fit = maxWidth && stringValue.length * size * 0.6 > maxWidth
      ? " textLength=\"" + maxWidth + "\" lengthAdjust=\"spacingAndGlyphs\""
      : "";
    return "<text x=\"" + x + "\" y=\"" + y + "\" fill=\"" + escapeXml(fill) +
      "\" font-family=\"" + (italic ? "Georgia, serif" : "Arial, sans-serif") +
      "\" font-size=\"" + size + "\" font-weight=\"" + weight +
      "\" text-anchor=\"" + (anchor || "start") + "\"" +
      (italic ? " font-style=\"italic\"" : "") +
      (letterSpacing ? " letter-spacing=\"" + letterSpacing + "\"" : "") +
      fit + ">" + escapeXml(stringValue) + "</text>";
  }

  function dottedLine(x1, x2, y, stroke) {
    return "<line x1=\"" + x1 + "\" y1=\"" + y + "\" x2=\"" + x2 + "\" y2=\"" + y +
      "\" stroke=\"" + stroke + "\" stroke-width=\"1.5\" stroke-dasharray=\"1 4\" stroke-linecap=\"round\"/>";
  }

  function formatPhone(value) {
    var digits = String(value || "").replace(/\D/g, "");
    if (!/^\d{8,15}$/.test(digits)) return value || "Non renseigné";
    return "+" + digits.slice(0, 3) + " " + digits.slice(3).replace(/(\d{2})(?=\d)/g, "$1 ").trim();
  }

  function create(order, options) {
    if (!options || !/^data:image\/[a-z0-9.+-]+;base64,/i.test(options.logoDataUri || "")) {
      throw new Error("Le logo doit être intégré au reçu SVG.");
    }
    if (!/^data:image\/[a-z0-9.+-]+;base64,/i.test(options.qrDataUri || "")) {
      throw new Error("Le code QR du site doit être intégré au reçu SVG.");
    }

    var theme = options.theme || {};
    var orange = color(theme, "orange");
    var yellow = color(theme, "yellow");
    var cocoa = color(theme, "cocoa");
    var cream = color(theme, "cream");
    var orangeDark = color(theme, "orangeDark");
    var qrColorMatrix = "0 0 0 0 " + channel(cocoa, 1) +
      " 0 0 0 0 " + channel(cocoa, 3) +
      " 0 0 0 0 " + channel(cocoa, 5) +
      " -0.329 -0.646 -0.125 1 0";
    var reference = "#" + String(order.id == null ? "" : order.id);
    var customerName = order.customer_name || "Client non renseigné";
    var itemLines = wrap(order.items, 84);
    if (itemLines.length > 5) {
      throw new Error("Les articles dépassent les 5 lignes disponibles sur le reçu imprimable.");
    }

    var amount = new Intl.NumberFormat("fr-FR").format(order.total_cfa);
    var businessPhone = formatPhone(options.phoneCall);
    var whatsapp = formatPhone(options.phoneWhatsapp);
    var customerPhone = order.customer_phone || "Non renseigné";
    var svg = [
      "<?xml version=\"1.0\" encoding=\"UTF-8\"?>",
      "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"187.9mm\" height=\"112.2mm\" viewBox=\"0 0 710 424\" role=\"img\" aria-labelledby=\"receipt-title receipt-desc\">",
      "<title id=\"receipt-title\">" + escapeXml("Reçu de paiement " + reference + " — Les collations de Maman Tokpa") + "</title>",
      "<desc id=\"receipt-desc\">Reçu de paiement rectangulaire au format imprimé 187,9 × 112,2 mm, avec le client, les articles, le total payé et le QR WhatsApp du site.</desc>",
      "<defs>",
      "<clipPath id=\"receipt-logo-clip\"><circle cx=\"177\" cy=\"43\" r=\"19\"/></clipPath>",
      "<filter id=\"receipt-qr-colorize\" color-interpolation-filters=\"sRGB\"><feColorMatrix type=\"matrix\" values=\"" + qrColorMatrix + "\"/></filter>",
      "</defs>",
      "<rect width=\"710\" height=\"424\" fill=\"" + cream + "\"/>",
      "<rect x=\"1.5\" y=\"1.5\" width=\"707\" height=\"421\" fill=\"#fffaf0\" stroke=\"" + orange + "\" stroke-width=\"3\"/>",
      "<path d=\"M 2 2 H 184 C 102 28 43 83 2 158 Z\" fill=\"" + cocoa + "\"/>",
      "<path d=\"M 2 145 C 40 75 99 22 176 2\" fill=\"none\" stroke=\"" + yellow + "\" stroke-width=\"5\"/>",
      "<circle cx=\"177\" cy=\"43\" r=\"22\" fill=\"" + cream + "\" stroke=\"" + yellow + "\" stroke-width=\"3\"/>",
      "<image href=\"" + escapeXml(options.logoDataUri) + "\" x=\"158\" y=\"24\" width=\"38\" height=\"38\" preserveAspectRatio=\"xMidYMid meet\" clip-path=\"url(#receipt-logo-clip)\"/>",
      text(215, 37, "LES COLLATIONS DE", 10, orangeDark, 700, "start", "1.2"),
      text(215, 61, "MAMAN TOKPA", 21, orangeDark, 700, "start", "0.5"),
      text(215, 78, "ABIDJAN · CÔTE D’IVOIRE", 9, cocoa, 500, "start", "0.7"),
      text(55, 101, "ADRESSE DE LA BOUTIQUE", 9, orangeDark, 700, "start", "0.5"),
      text(55, 114, "Abidjan, Côte d’Ivoire", 9, cocoa, 500),
      text(55, 127, "WhatsApp : " + whatsapp, 8, cocoa, 500, "start", "", 220),
      text(655, 101, "CONTACT VENDEUSE", 9, orangeDark, 700, "end", "0.5"),
      text(655, 114, "Téléphone : " + businessPhone, 8, cocoa, 500, "end", "", 225),
      text(655, 127, "WhatsApp : " + whatsapp, 8, cocoa, 500, "end", "", 225),
      "<rect x=\"260\" y=\"145\" width=\"190\" height=\"30\" rx=\"15\" fill=\"" + orangeDark + "\"/>",
      text(355, 165, "REÇU DE PAIEMENT", 14, cream, 700, "middle", "0.5", 170),
      text(650, 166, "Date : " + options.paidDate, 12, cocoa, 500, "end", "", 230, true),
      text(55, 203, "Reçu de :", 14, cocoa, 500, "start", "", 88, true),
      text(145, 203, customerName, 14, cocoa, 500, "start", "", 505, true),
      dottedLine(145, 655, 209, "#8f8170"),
      text(55, 235, "Référence :", 12, cocoa, 500, "start", "", 75, true),
      text(132, 235, reference, 12, cocoa, 500, "start", "", 185, true),
      text(405, 235, "Statut :", 12, cocoa, 500, "start", "", 58, true),
      text(465, 235, "PAYÉ", 12, orangeDark, 700, "start", "", 175, true),
      dottedLine(55, 655, 241, "#8f8170"),
      text(55, 264, "Téléphone :", 12, cocoa, 500, "start", "", 82, true),
      text(140, 264, customerPhone, 12, cocoa, 500, "start", "", 215, true),
      text(385, 264, "Date commande :", 12, cocoa, 500, "start", "", 100, true),
      text(489, 264, options.orderDate, 11, cocoa, 500, "start", "", 166, true),
      text(55, 283, "Articles / détails :", 12, cocoa, 500, "start", "", 100, true)
    ];

    itemLines.forEach(function (line, index) {
      svg.push(text(162, 283 + index * 10, line, 10, cocoa, 400, "start", "", 492, true));
    });
    svg.push(
      dottedLine(55, 518, 327, "#8f8170"),
      "<rect x=\"55\" y=\"344\" width=\"242\" height=\"40\" fill=\"#fffaf0\" stroke=\"" + orangeDark + "\" stroke-width=\"2\"/>",
      "<rect x=\"55\" y=\"344\" width=\"58\" height=\"40\" fill=\"" + orangeDark + "\"/>",
      text(84, 369, "FCFA", 10, cream, 700, "middle", "0.2"),
      text(123, 370, amount, 15, cocoa, 700, "start", "", 162),
      "<image href=\"" + escapeXml(options.qrDataUri) + "\" x=\"535\" y=\"327\" width=\"68\" height=\"68\" preserveAspectRatio=\"xMidYMid meet\" filter=\"url(#receipt-qr-colorize)\" role=\"img\" aria-label=\"QR WhatsApp du site\"><title>QR WhatsApp du site</title></image>",
      "<line x1=\"2\" y1=\"396\" x2=\"708\" y2=\"396\" stroke=\"" + yellow + "\" stroke-width=\"3\"/>",
      text(355, 414, "MERCI POUR VOTRE CONFIANCE", 11, cocoa, 700, "middle", "1", 340)
    );
    svg.push("</svg>");
    return svg.join("");
  }

  window.MMReceiptSVG = { create: create };
})();
