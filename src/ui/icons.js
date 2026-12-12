const SVG_NS = 'http://www.w3.org/2000/svg';

export const SVG_SPECS = {
  sparkle: {
    fill: 'currentColor',
    stroke: 'none',
    nodes: [
      ['path', { d: 'M12 2.25l2.35 6.4 6.4 2.35-6.4 2.35L12 19.75l-2.35-6.4L3.25 11l6.4-2.35L12 2.25z' }],
      ['path', { d: 'M18.5 3l.85 2.15L21.5 6l-2.15.85L18.5 9l-.85-2.15L15.5 6l2.15-.85L18.5 3z' }],
    ],
  },
  translate: {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.9',
    nodes: [
      ['path', { d: 'M4 6h9' }],
      ['path', { d: 'M8.5 4v2' }],
      ['path', { d: 'M6 6c0 4 2.8 7 6.5 8.5' }],
      ['path', { d: 'M11.5 6c-.5 3.6-3.1 6.7-6.5 8.5' }],
      ['path', { d: 'M13.5 19.5l3.25-8.5 3.25 8.5' }],
      ['path', { d: 'M14.6 17h4.3' }],
    ],
  },
  settings: {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.9',
    nodes: [
      ['line', { x1: '4', y1: '7', x2: '20', y2: '7' }],
      ['circle', { cx: '9', cy: '7', r: '2.2', fill: 'currentColor' }],
      ['line', { x1: '4', y1: '17', x2: '20', y2: '17' }],
      ['circle', { cx: '15', cy: '17', r: '2.2', fill: 'currentColor' }],
    ],
  },
  close: {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '2',
    nodes: [
      ['path', { d: 'M6 6l12 12' }],
      ['path', { d: 'M18 6L6 18' }],
    ],
  },
  check: {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '2.2',
    nodes: [['path', { d: 'M5 13l4 4L19 7' }]],
  },
  refresh: {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.9',
    nodes: [
      ['path', { d: 'M20 11a8 8 0 0 0-14.6-4.2L4 8.5' }],
      ['path', { d: 'M4 4v4.5h4.5' }],
      ['path', { d: 'M4 13a8 8 0 0 0 14.6 4.2L20 15.5' }],
      ['path', { d: 'M20 20v-4.5h-4.5' }],
    ],
  },
  chevronDown: {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '2',
    nodes: [['path', { d: 'M6 9l6 6 6-6' }]],
  },
  chevronsUpDown: {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.9',
    nodes: [
      ['path', { d: 'M8 9l4-4 4 4' }],
      ['path', { d: 'M8 15l4 4 4-4' }],
    ],
  },
  search: {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.9',
    nodes: [
      ['circle', { cx: '11', cy: '11', r: '6.5' }],
      ['path', { d: 'M16 16l4 4' }],
    ],
  },
  stop: {
    fill: 'currentColor',
    stroke: 'none',
    nodes: [['rect', { x: '6', y: '6', width: '12', height: '12', rx: '2.5' }]],
  },
  arrowUp: {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '2',
    nodes: [
      ['path', { d: 'M12 19V5' }],
      ['path', { d: 'M6 11l6-6 6 6' }],
    ],
  },
  arrowDown: {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '2',
    nodes: [
      ['path', { d: 'M12 5v14' }],
      ['path', { d: 'M6 13l6 6 6-6' }],
    ],
  },
  globe: {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.8',
    nodes: [
      ['circle', { cx: '12', cy: '12', r: '9' }],
      ['path', { d: 'M3.6 9h16.8' }],
      ['path', { d: 'M3.6 15h16.8' }],
      ['path', { d: 'M12 3a13.5 13.5 0 0 1 0 18' }],
      ['path', { d: 'M12 3a13.5 13.5 0 0 0 0 18' }],
    ],
  },
  key: {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.8',
    nodes: [
      ['circle', { cx: '8', cy: '15', r: '4' }],
      ['path', { d: 'M11 12l9-9' }],
      ['path', { d: 'M17 6l2.5 2.5' }],
      ['path', { d: 'M15 8l2 2' }],
    ],
  },
  trash: {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.8',
    nodes: [
      ['path', { d: 'M4 7h16' }],
      ['path', { d: 'M10 4h4' }],
      ['path', { d: 'M6 7l1 13h10l1-13' }],
    ],
  },
  copy: {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.8',
    nodes: [
      ['rect', { x: '9', y: '9', width: '11', height: '11', rx: '2' }],
      ['path', { d: 'M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1' }],
    ],
  },
  download: {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: '1.8',
    nodes: [
      ['path', { d: 'M12 4v11' }],
      ['path', { d: 'M7 11l5 5 5-5' }],
      ['path', { d: 'M4 19h16' }],
    ],
  },
};

export function createSvgIcon(name, size = 16) {
  const spec = SVG_SPECS[name];
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('fill', spec ? spec.fill : 'none');
  if (spec && spec.stroke !== 'none') {
    svg.setAttribute('stroke', spec.stroke);
    svg.setAttribute('stroke-width', spec.strokeWidth || '1.8');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
  }
  if (spec) {
    for (const [tag, attrs] of spec.nodes) {
      const el = document.createElementNS(SVG_NS, tag);
      for (const [k, v] of Object.entries(attrs)) {
        el.setAttribute(k, v);
      }
      svg.appendChild(el);
    }
  }
  return svg;
}
