import { jsPDF } from 'jspdf';
import QRCode from 'qrcode';

export function downloadQrPng(qrDataUrl, restaurantSlug, tableLabel) {
  const link = document.createElement('a');
  link.href = qrDataUrl;
  link.download = `${restaurantSlug}-${tableLabel.replace(/\s+/g, '-').toLowerCase()}-qr.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function downloadQrCardPdf({ restaurant, table, menuUrl }) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a5', // 148 x 210 mm printable table tent card
  });

  const qrDataUrl = await QRCode.toDataURL(menuUrl, {
    width: 600,
    margin: 2,
    color: { dark: '#0f172a', light: '#ffffff' },
  });

  // Outer card frame
  doc.setFillColor(255, 247, 237);
  doc.rect(0, 0, 148, 210, 'F');

  // Top header band
  doc.setFillColor(234, 88, 12);
  doc.rect(0, 0, 148, 36, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(restaurant.name || 'Restaurant Menu', 74, 17, { align: 'center', maxWidth: 130 });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('SCAN TO VIEW DIGITAL MENU & ORDER', 74, 27, { align: 'center' });

  // White QR container
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(24, 46, 100, 108, 6, 6, 'F');
  doc.setDrawColor(253, 186, 116);
  doc.setLineWidth(0.7);
  doc.roundedRect(24, 46, 100, 108, 6, 6, 'S');

  doc.addImage(qrDataUrl, 'PNG', 32, 52, 84, 84);

  // Table badge inside card
  doc.setFillColor(15, 23, 42);
  doc.roundedRect(44, 140, 60, 10, 3, 3, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(table.label || `Table ${table.tableNumber}`, 74, 146.8, { align: 'center' });

  // Instructions
  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('How to Order', 74, 168, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text('1. Point your phone camera at the QR code', 74, 175, { align: 'center' });
  doc.text('2. Browse menu, customize & send order on WhatsApp', 74, 181, { align: 'center' });
  doc.text('3. Play waiting-time quiz & explore nearby spots!', 74, 187, { align: 'center' });

  // Footer
  doc.setTextColor(148, 163, 184);
  doc.setFontSize(8);
  doc.text('Powered by DineQR', 74, 202, { align: 'center' });

  const safeName = (table.label || `table-${table.tableNumber}`).replace(/\s+/g, '-').toLowerCase();
  doc.save(`${restaurant.slug}-${safeName}-card.pdf`);
}
