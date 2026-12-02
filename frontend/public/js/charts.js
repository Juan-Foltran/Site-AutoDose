import { units } from './data.js';

const SVG_NS = 'http://www.w3.org/2000/svg';
function svgElement(tag, attributes = {}, text = '') {
  const element = document.createElementNS(SVG_NS, tag);
  Object.entries(attributes).forEach(([name, value]) => element.setAttribute(name, value));
  if (text) element.textContent = text;
  return element;
}

export function withdrawalChart(buckets) {
  const svg = svgElement('svg', {
    viewBox: '0 0 580 225', class: 'bar-chart', role: 'img',
    'aria-labelledby': 'withdrawal-chart-title withdrawal-chart-description',
  });
  svg.append(svgElement('title', { id: 'withdrawal-chart-title' }, 'Unidades retiradas por dia'));
  svg.append(svgElement('desc', { id: 'withdrawal-chart-description' }, `${buckets.length} dias. Os valores de cada dia estão na tabela após o gráfico.`));
  const maximum = Math.max(1, ...buckets.map((row) => row.quantity));
  const top = maximum <= 4 ? 4 : Math.ceil(maximum / 4) * 4;
  const left = 45, width = 520, bottom = 188, height = 145;
  for (let tick = 0; tick <= 4; tick++) {
    const y = bottom - tick * height / 4;
    svg.append(svgElement('line', { x1: left, x2: left + width, y1: y, y2: y, class: 'chart-gridline' }));
    svg.append(svgElement('text', { x: left - 10, y: y + 4, 'text-anchor': 'end' }, new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 }).format(top * tick / 4)));
  }
  const step = width / buckets.length;
  buckets.forEach((row, index) => {
    const x = left + index * step + step / 2;
    const barHeight = row.quantity / top * height;
    const bar = svgElement('rect', {
      x: x - step * .29, y: bottom - barHeight, width: step * .58,
      height: barHeight, rx: 3, class: index === buckets.length - 1 ? 'chart-bar-current' : 'chart-bar',
    });
    const date = new Date(`${row.date}T12:00:00`);
    const label = date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
    bar.append(svgElement('title', {}, `${label}: ${units(row.quantity)}`));
    svg.append(bar);
    if (buckets.length === 7 || index % 5 === 0 || index === buckets.length - 1) {
      svg.append(svgElement('text', { x, y: bottom + 24, 'text-anchor': 'middle' }, label));
    }
    if (buckets.length === 7 && row.quantity > 0) {
      svg.append(svgElement('text', { x, y: bottom - barHeight - 8, 'text-anchor': 'middle', class: 'chart-value' }, new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 }).format(row.quantity)));
    }
  });
  return svg;
}
