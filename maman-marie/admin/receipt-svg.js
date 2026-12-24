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

  function layout(size, customer, items) {
    var maxCharacters = Math.max(48, Math.floor((size - 168) / 12));
    var customerLines = wrap(customer, maxCharacters);
    var itemLines = wrap(items, maxCharacters);
    var itemStart = 660 + (customerLines.length - 1) * 26;
    var totalY = itemStart + itemLines.length * 30 + 22;
    var footerY = totalY + 132;
    return {
      customerLines: customerLines,
      itemLines: itemLines,
      itemStart: itemStart,
      totalY: totalY,
      footerY: footerY,
      requiredSize: footerY + 142
    };
  }

  function text(x, y, value, size, fill, weight, anchor, letterSpacing) {
    return "<text x=\"" + x + "\" y=\"" + y + "\" fill=\"" + escapeXml(fill) +
      "\" font-family=\"Arial, sans-serif\" font-size=\"" + size + "\" font-weight=\"" + weight +
      "\" text-anchor=\"" + (anchor || "start") + "\"" +
      (letterSpacing ? " letter-spacing=\"" + letterSpacing + "\"" : "") +
      ">" + escapeXml(value) + "</text>";
  }

  function create(order, options) {
    if (!options || !/^data:image\/[a-z0-9.+-]+;base64,/i.test(options.logoDataUri || "")) {
      throw new Error("Le logo doit être intégré au reçu SVG.");
    }

    var theme = options.theme || {};
    var orange = color(theme, "orange");
    var yellow = color(theme, "yellow");
    var cocoa = color(theme, "cocoa");
    var cream = color(theme, "cream");
    var orangeDark = color(theme, "orangeDark");
    var reference = "#" + String(order.id == null ? "" : order.id);
    var customerName = order.customer_name || "Client non renseigné";
    var currentLayout = layout(1080, customerName, order.items);
    var size = 1080;

    if (currentLayout.requiredSize > size) {
      var low = size;
      var high = currentLayout.requiredSize;
      while (low < high) {
        var middle = Math.floor((low + high) / 2);
        if (layout(middle, customerName, order.items).requiredSize <= middle) high = middle;
        else low = middle + 1;
      }
      size = high;
      currentLayout = layout(size, customerName, order.items);
    }

    var cardX = 32;
    var cardWidth = size - cardX * 2;
    var contentX = 64;
    var contentWidth = size - contentX * 2;
    var metadataGap = 12;
    var metadataWidth = (contentWidth - metadataGap * 2) / 3;
    var customerNameY = 518;
    var customerPhoneY = customerNameY + (currentLayout.customerLines.length - 1) * 26 + 34;
    var customerHeight = customerPhoneY + 24 - 454;
    var logoX = 82;
    var logoY = 78;
    var center = size / 2;
    var total = new Intl.NumberFormat("fr-FR").format(order.total_cfa) + " FCFA";
    var phone = "";
    if (/^\d{8,15}$/.test(options.phoneWhatsapp || "")) {
      phone = "+" + options.phoneWhatsapp.slice(0, 3) + " " +
        options.phoneWhatsapp.slice(3).replace(/(\d{2})(?=\d)/g, "$1 ").trim();
    }
    var svg = [
      "<?xml version=\"1.0\" encoding=\"UTF-8\"?>",
      "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"" + size + "\" height=\"" + size +
        "\" viewBox=\"0 0 " + size + " " + size + "\" role=\"img\" aria-labelledby=\"receipt-title receipt-desc\">",
      "<title id=\"receipt-title\">" + escapeXml("Reçu de paiement " + reference + " — Les collations de Maman Tokpa") + "</title>",
      "<desc id=\"receipt-desc\">Reçu carré de paiement confirmé, avec le client, les articles et le total payé.</desc>",
      "<defs>",
      "<clipPath id=\"receipt-logo-clip\"><circle cx=\"" + (logoX + 58) + "\" cy=\"" + (logoY + 58) + "\" r=\"51\"/></clipPath>",
      "<filter id=\"receipt-shadow\" x=\"-10%\" y=\"-10%\" width=\"120%\" height=\"130%\"><feDropShadow dx=\"0\" dy=\"12\" stdDeviation=\"14\" flood-color=\"" + cocoa + "\" flood-opacity=\".18\"/></filter>",
      "</defs>",
      "<rect width=\"" + size + "\" height=\"" + size + "\" fill=\"" + cream + "\"/>",
      "<rect x=\"" + cardX + "\" y=\"" + cardX + "\" width=\"" + cardWidth + "\" height=\"" + cardWidth + "\" rx=\"38\" fill=\"#fffaf0\" stroke=\"" + yellow + "\" stroke-width=\"3\" filter=\"url(#receipt-shadow)\"/>",
      "<rect x=\"" + cardX + "\" y=\"" + cardX + "\" width=\"" + cardWidth + "\" height=\"220\" rx=\"36\" fill=\"" + cocoa + "\"/>",
      "<rect x=\"" + cardX + "\" y=\"200\" width=\"" + cardWidth + "\" height=\"52\" fill=\"" + cocoa + "\"/>",
      "<path d=\"M 32 32 H 330 C 230 76 135 156 32 250 Z\" fill=\"" + orange + "\"/>",
      "<path d=\"M 32 238 C 112 155 189 89 275 51\" fill=\"none\" stroke=\"" + yellow + "\" stroke-width=\"5\" opacity=\".92\"/>",
      "<circle cx=\"" + (logoX + 58) + "\" cy=\"" + (logoY + 58) + "\" r=\"57\" fill=\"" + cream + "\" stroke=\"" + yellow + "\" stroke-width=\"5\"/>",
      "<image href=\"" + escapeXml(options.logoDataUri) + "\" x=\"" + (logoX + 7) + "\" y=\"" + (logoY + 7) +
        "\" width=\"102\" height=\"102\" preserveAspectRatio=\"xMidYMid meet\" clip-path=\"url(#receipt-logo-clip)\"/>",
      text(230, 98, "LES COLLATIONS DE", 18, yellow, 700, "start", "2"),
      text(230, 148, "MAMAN TOKPA", 38, cream, 700),
      text(230, 187, "ABIDJAN · CÔTE D’IVOIRE", 16, cream, 500, "start", "1"),
      "<rect x=\"" + (size - 232) + "\" y=\"78\" width=\"160\" height=\"58\" rx=\"29\" fill=\"" + yellow + "\"/>",
      text(size - 152, 115, "PAYÉ", 23, cocoa, 700, "middle", "1"),
      text(contentX, 302, "REÇU DE PAIEMENT", 29, cocoa, 700, "start", "1.5"),
      text(contentX, 328, "Preuve de règlement de votre commande", 17, "#62584f", 400),
      "<line x1=\"" + contentX + "\" y1=\"341\" x2=\"" + (size - contentX) + "\" y2=\"341\" stroke=\"" + yellow + "\" stroke-width=\"3\"/>"
    ];

    [
      ["RÉFÉRENCE", reference],
      ["DATE DE COMMANDE", options.orderDate],
      ["PAIEMENT REÇU", options.paidDate]
    ].forEach(function (entry, index) {
      var x = contentX + index * (metadataWidth + metadataGap);
      svg.push(
        "<rect x=\"" + x + "\" y=\"354\" width=\"" + metadataWidth + "\" height=\"88\" rx=\"15\" fill=\"" + cream + "\" stroke=\"#e6d6a8\" stroke-width=\"2\"/>",
        text(x + 18, 382, entry[0], 13, "#62584f", 700, "start", ".7"),
        text(x + 18, 418, entry[1], 17, cocoa, 700)
      );
    });

    svg.push(
      "<rect x=\"" + contentX + "\" y=\"454\" width=\"" + contentWidth + "\" height=\"" + customerHeight +
        "\" rx=\"18\" fill=\"" + cream + "\" stroke=\"#e6d6a8\" stroke-width=\"2\"/>",
      "<rect x=\"" + contentX + "\" y=\"454\" width=\"8\" height=\"" + customerHeight + "\" rx=\"4\" fill=\"" + orange + "\"/>",
      text(88, 486, "CLIENT", 14, orangeDark, 700, "start", "1.2")
    );
    currentLayout.customerLines.forEach(function (line, index) {
      svg.push(text(88, customerNameY + index * 26, line, 22, cocoa, 700));
    });
    svg.push(
      text(88, customerPhoneY, "WhatsApp : " + (order.customer_phone || "Non renseigné"), 17, "#62584f", 500),
      text(contentX, currentLayout.itemStart - 40, "ARTICLES / DÉTAILS", 18, cocoa, 700, "start", ".7"),
      "<line x1=\"" + contentX + "\" y1=\"" + (currentLayout.itemStart - 25) + "\" x2=\"" +
        (size - contentX) + "\" y2=\"" + (currentLayout.itemStart - 25) + "\" stroke=\"#e6d6a8\" stroke-width=\"2\"/>"
    );

    currentLayout.itemLines.forEach(function (line, index) {
      svg.push(text(contentX + 12, currentLayout.itemStart + index * 30, "• " + line, 20, cocoa, 400));
    });

    svg.push(
      "<rect x=\"" + contentX + "\" y=\"" + currentLayout.totalY + "\" width=\"" + contentWidth +
        "\" height=\"96\" rx=\"20\" fill=\"" + cocoa + "\"/>",
      "<rect x=\"" + contentX + "\" y=\"" + currentLayout.totalY + "\" width=\"10\" height=\"96\" rx=\"5\" fill=\"" + orange + "\"/>",
      text(contentX + 30, currentLayout.totalY + 40, "TOTAL PAYÉ", 16, cream, 700, "start", "1"),
      text(size - contentX - 28, currentLayout.totalY + 67, total, 30, yellow, 700, "end"),
      "<line x1=\"" + contentX + "\" y1=\"" + currentLayout.footerY + "\" x2=\"" +
        (size - contentX) + "\" y2=\"" + currentLayout.footerY + "\" stroke=\"" + yellow + "\" stroke-width=\"3\"/>",
      text(center, currentLayout.footerY + 36, "MERCI POUR VOTRE CONFIANCE", 18, orangeDark, 700, "middle", "1"),
      text(center, currentLayout.footerY + 68, "Les collations de Maman Tokpa · Abidjan", 16, "#62584f", 500, "middle")
    );
    if (phone) svg.push(text(center, currentLayout.footerY + 98, "WhatsApp : " + phone, 15, "#62584f", 500, "middle"));
    svg.push("</svg>");
    return svg.join("");
  }

  window.MMReceiptSVG = { create: create };
})();
