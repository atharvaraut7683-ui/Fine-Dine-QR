function normalizeWhatsappNumber(rawNumber) {
  const digits = String(rawNumber || '').replace(/\D/g, '');
  if (!digits) return '';
  // Default 10-digit Indian mobile numbers to country code 91 if omitted
  if (digits.length === 10) {
    return `91${digits}`;
  }
  return digits;
}

function buildWhatsAppOrderSummary({ restaurant, settings, order }) {
  const currency = settings?.currencySymbol || '₹';
  const lines = [];

  lines.push(`*New Order — ${restaurant.name}*`);
  lines.push(`Order ID: *${order.orderNumber}*`);
  lines.push(`Table: *${order.tableLabel || order.tableNumber}*`);

  if (order.customerName) {
    lines.push(`Customer: ${order.customerName}`);
  }
  if (order.customerPhone) {
    lines.push(`Phone: ${order.customerPhone}`);
  }

  lines.push('');
  lines.push('*Order Items:*');

  order.items.forEach((item, idx) => {
    const variantPart = item.variant?.name ? ` (${item.variant.name})` : '';
    lines.push(`${idx + 1}. ${item.name}${variantPart} x ${item.quantity} — ${currency}${item.itemTotal.toFixed(2)}`);

    if (item.addOns && item.addOns.length > 0) {
      const addOnText = item.addOns.map((a) => `${a.name} (+${currency}${a.price})`).join(', ');
      lines.push(`   + Add-ons: ${addOnText}`);
    }
    if (item.sauces && item.sauces.length > 0) {
      const sauceText = item.sauces
        .map((s) => (s.price > 0 ? `${s.name} (+${currency}${s.price})` : s.name))
        .join(', ');
      lines.push(`   + Sauces: ${sauceText}`);
    }
    if (item.specialInstructions) {
      lines.push(`   _Note: ${item.specialInstructions}_`);
    }
  });

  lines.push('');
  lines.push(`Subtotal: ${currency}${order.subtotal.toFixed(2)}`);

  if (order.gstAmount > 0) {
    lines.push(`GST (${order.gstPercentage}%): ${currency}${order.gstAmount.toFixed(2)}`);
  }
  if (order.discountAmount > 0) {
    lines.push(`Discount${order.couponCode ? ` (${order.couponCode})` : ''}: -${currency}${order.discountAmount.toFixed(2)}`);
  }

  lines.push(`*Total Amount: ${currency}${order.totalAmount.toFixed(2)}*`);

  if (order.specialInstructions) {
    lines.push('');
    lines.push(`Special Instructions: ${order.specialInstructions}`);
  }

  lines.push('');
  lines.push('Sent via DineQR');

  return lines.join('\n');
}

function buildWhatsAppClickToChatUrl({ whatsappNumber, messageText }) {
  const normalized = normalizeWhatsappNumber(whatsappNumber);
  if (!normalized) return '';
  return `https://wa.me/${normalized}?text=${encodeURIComponent(messageText)}`;
}

module.exports = {
  normalizeWhatsappNumber,
  buildWhatsAppOrderSummary,
  buildWhatsAppClickToChatUrl,
};
