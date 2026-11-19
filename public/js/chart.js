const COLORS = { grid: '#334155', text: '#94a3b8', temp: '#3b82f6', target: '#f59e0b' };
const PAD = { left: 30, right: 10, top: 16, bottom: 24 };

function drawText(ctx, message, x, y) {
  ctx.fillStyle = COLORS.text;
  ctx.font = '14px system-ui';
  ctx.fillText(message, x, y);
}

/** Draws the temperature line and the dashed target line on a canvas. */
export function drawChart(canvas, rows) {
  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;

  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, width, height);

  if (rows.length < 2) {
    drawText(ctx, 'Waiting for data...', 12, 24);
    return;
  }

  const values = rows.flatMap((r) => [r.temp, r.target]);
  const min = Math.min(...values) - 1;
  const max = Math.max(...values) + 1;
  const x = (i) => PAD.left + (width - PAD.left - PAD.right) * i / (rows.length - 1);
  const y = (v) => height - PAD.bottom - (height - PAD.top - PAD.bottom) * (v - min) / (max - min);

  const plot = (series) => {
    ctx.beginPath();
    series.forEach((v, i) => (i ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(i), y(v))));
    ctx.stroke();
  };

  ctx.lineWidth = 1;
  ctx.strokeStyle = COLORS.grid;
  ctx.fillStyle = COLORS.text;
  ctx.font = '11px system-ui';
  for (let k = 0; k <= 4; k++) {
    const v = min + (max - min) * k / 4;
    ctx.beginPath();
    ctx.moveTo(PAD.left, y(v));
    ctx.lineTo(width - PAD.right, y(v));
    ctx.stroke();
    ctx.fillText(v.toFixed(0), 4, y(v) + 4);
  }

  ctx.setLineDash([6, 4]);
  ctx.strokeStyle = COLORS.target;
  plot(rows.map((r) => r.target));

  ctx.setLineDash([]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = COLORS.temp;
  plot(rows.map((r) => r.temp));

  ctx.fillStyle = COLORS.text;
  ctx.font = '11px system-ui';
  const first = new Date(rows[0].createdAt).toLocaleTimeString();
  const last = new Date(rows[rows.length - 1].createdAt).toLocaleTimeString();
  ctx.fillText(first, PAD.left, height - 6);
  ctx.fillText(last, width - PAD.right - ctx.measureText(last).width, height - 6);
}
