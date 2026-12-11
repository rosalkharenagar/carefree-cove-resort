import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

export function exportTableToPDF({ title, subtitle, columns, rows, filename }) {
  const doc = new jsPDF();
  doc.setFontSize(18);
  doc.setTextColor(27, 59, 43);
  doc.text(title, 14, 20);

  if (subtitle) {
    doc.setFontSize(10);
    doc.setTextColor(95, 107, 99);
    doc.text(subtitle, 14, 27);
  }

  autoTable(doc, {
    startY: subtitle ? 33 : 27,
    head: [columns],
    body: rows,
    headStyles: { fillColor: [27, 59, 43] },
    styles: { fontSize: 9 },
  });

  doc.save(`${filename}.pdf`);
}

export function exportDataToExcel({ sheetName, data, filename }) {
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName || 'Report');
  XLSX.writeFile(workbook, `${filename}.xlsx`);
}

export function exportReceiptToPDF(receipt, resortSettings = {}) {
  const doc = new jsPDF();
  const sym = 'PHP ';

  doc.setFontSize(20);
  doc.setTextColor(27, 59, 43);
  doc.text(resortSettings.resort_name || 'Carefree Cove Resort', 14, 22);

  doc.setFontSize(9.5);
  doc.setTextColor(95, 107, 99);
  doc.text(resortSettings.resort_address || '', 14, 28);
  doc.text(`${resortSettings.resort_email || ''} | ${resortSettings.resort_phone || ''}`, 14, 34);

  doc.setDrawColor(228, 217, 197);
  doc.line(14, 40, 196, 40);

  doc.setFontSize(14);
  doc.setTextColor(27, 59, 43);
  doc.text(`Official Payment Receipt: ${receipt.receipt_number || 'PENDING'}`, 14, 50);

  doc.setFontSize(10);
  doc.setTextColor(36, 43, 38);
  doc.text(`Booking Code: ${receipt.booking_code}`, 14, 60);
  doc.text(`Guest Name: ${receipt.customer_name}`, 14, 66);
  doc.text(`Email: ${receipt.customer_email}`, 14, 72);
  doc.text(`Payment Method: ${receipt.payment_method}`, 120, 60);
  doc.text(`Reference: ${receipt.transaction_reference || 'N/A'}`, 120, 66);
  doc.text(`Status: ${receipt.verification_status}`, 120, 72);

  autoTable(doc, {
    startY: 82,
    head: [['Accommodation', 'Units', 'Rate/Night', 'Subtotal']],
    body: (receipt.items || []).map((item) => [
      item.accommodation_name,
      item.units_booked,
      `${sym}${Number(item.rate_per_night).toFixed(2)}`,
      `${sym}${Number(item.subtotal).toFixed(2)}`,
    ]),
    headStyles: { fillColor: [27, 59, 43] },
  });

  const finalY = doc.lastAutoTable.finalY + 12;
  doc.setFontSize(11);
  doc.text(`Amount Paid This Transaction: ${sym}${Number(receipt.amount).toFixed(2)}`, 14, finalY);
  doc.text(`Total Reservation Amount: ${sym}${Number(receipt.total_due).toFixed(2)}`, 14, finalY + 7);
  doc.text(`Total Paid to Date: ${sym}${Number(receipt.amount_paid).toFixed(2)} (${receipt.payment_status})`, 14, finalY + 14);

  doc.save(`Receipt-${receipt.receipt_number || receipt.id}.pdf`);
}
