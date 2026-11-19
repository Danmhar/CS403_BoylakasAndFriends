'use strict';

function formatCell(value) {
  if (value === null || value === undefined) return '';
  const text = String(value);
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Builds CSV text from a header list and an array of row arrays. */
function toCsv(headers, rows) {
  const lines = [headers.join(',')];
  rows.forEach((row) => lines.push(row.map(formatCell).join(',')));
  return lines.join('\n');
}

module.exports = { toCsv };
