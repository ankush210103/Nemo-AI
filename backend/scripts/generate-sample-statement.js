/**
 * Generates a realistic sample bank statement PDF for demos:
 *   npm run sample-statement            -> samples/sample-statement.pdf (last full month)
 * The data is fictional.
 */
import fs from 'node:fs';
import path from 'node:path';
import PDFDocument from 'pdfkit';

const now = new Date();
const year = now.getMonth() === 0 ? now.getFullYear() - 1 : now.getFullYear();
const month = now.getMonth() === 0 ? 11 : now.getMonth() - 1;
const d = (day) => new Date(year, month, day);

const rows = [
  [1, 'SALARY CREDIT - ACME TECHNOLOGIES PVT LTD', 85000, 'CR'],
  [2, 'NEFT - RENT - MR SHARMA (LANDLORD)', 22000, 'DR'],
  [3, 'UPI - BIGBASKET GROCERIES', 3150, 'DR'],
  [4, 'NETFLIX.COM SUBSCRIPTION', 649, 'DR'],
  [5, 'UPI - UBER INDIA RIDE', 420, 'DR'],
  [5, 'SPOTIFY PREMIUM', 119, 'DR'],
  [6, 'BESCOM ELECTRICITY BILL', 1840, 'DR'],
  [7, 'UPI - SWIGGY ORDER', 680, 'DR'],
  [8, 'AMAZON.IN - SHOPPING', 2899, 'DR'],
  [9, 'HDFC PERSONAL LOAN EMI', 8500, 'DR'],
  [10, 'UPI - ZOMATO ORDER', 540, 'DR'],
  [11, 'JIO FIBER BROADBAND', 999, 'DR'],
  [12, 'UPI - DMART GROCERIES', 2480, 'DR'],
  [13, 'INDIAN OIL PETROL PUMP', 2200, 'DR'],
  [14, 'PVR CINEMAS', 1100, 'DR'],
  [15, 'UPI - FREELANCE DESIGN PROJECT - RAHUL', 12000, 'CR'],
  [16, 'APOLLO PHARMACY', 760, 'DR'],
  [17, 'UPI - SWIGGY INSTAMART', 1290, 'DR'],
  [18, 'AMAZON PRIME MEMBERSHIP', 299, 'DR'],
  [19, 'UPI - OLA CABS', 380, 'DR'],
  [20, 'MYNTRA FASHION', 3499, 'DR'],
  [21, 'AIRTEL POSTPAID', 599, 'DR'],
  [22, 'UPI - STARBUCKS', 650, 'DR'],
  [23, 'CULT.FIT MEMBERSHIP', 1499, 'DR'],
  [24, 'UPI - BIGBASKET GROCERIES', 2760, 'DR'],
  [25, 'NAMMA METRO CARD RECHARGE', 500, 'DR'],
  [26, 'UPI - ZOMATO ORDER', 720, 'DR'],
  [27, 'BOOKMYSHOW - CONCERT', 1800, 'DR'],
  [28, 'UPI - DOMINOS PIZZA', 610, 'DR'],
  [28, 'INTEREST CREDIT', 312, 'CR'],
];

const fmt = (n) => n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtDate = (date) =>
  date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '-');

const outDir = path.resolve('samples');
fs.mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, 'sample-statement.pdf');

const doc = new PDFDocument({ size: 'A4', margin: 40 });
doc.pipe(fs.createWriteStream(outFile));

doc.fontSize(18).fillColor('#0E7C6B').text('Sample Bank of India (Demo)', { continued: false });
doc.fontSize(9).fillColor('#555').text('Fictional statement generated for the Nemo AI demo');
doc.moveDown();
doc.fillColor('#000').fontSize(10);
doc.text('Account holder: Alex Demo');
doc.text('Account number: XXXXXXXX4821');
doc.text(`Statement period: ${fmtDate(d(1))} to ${fmtDate(d(28))}`);
doc.moveDown();

const cols = [40, 120, 360, 440, 510];
const header = ['Date', 'Description', 'Debit', 'Credit', 'Balance'];
let y = doc.y + 4;
doc.rect(40, y - 4, 515, 18).fill('#E6F7F3');
doc.fillColor('#000').font('Helvetica-Bold');
header.forEach((h, i) => doc.text(h, cols[i], y, { width: i === 1 ? 230 : 70 }));
doc.font('Helvetica');
y += 20;

let balance = 41250.75;
doc.text('Opening balance', cols[1], y);
doc.text(fmt(balance), cols[4], y);
y += 16;

for (const [day, desc, amount, dir] of rows) {
  balance += dir === 'CR' ? amount : -amount;
  doc.text(fmtDate(d(day)), cols[0], y);
  doc.text(desc, cols[1], y, { width: 230 });
  doc.text(dir === 'DR' ? fmt(amount) : '', cols[2], y);
  doc.text(dir === 'CR' ? fmt(amount) : '', cols[3], y);
  doc.text(fmt(balance), cols[4], y);
  y += 16;
}
y += 6;
doc.font('Helvetica-Bold').text('Closing balance', cols[1], y);
doc.text(fmt(balance), cols[4], y);
doc.end();

console.log(`Sample statement written to ${outFile}`);
