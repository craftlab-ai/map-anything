const COL_GAP = 290;
const ROW_GAP = 154;
const NODE_W = 220;
const NODE_H = 120;
const PADDING = 60;

export class GraphRenderer {
  constructor(viewport, stage, svgEl, nodesEl, onSelectNode) {
    this.viewport = viewport;
    this.stage = stage;
    this.svgEl = svgEl;
    this.nodesEl = nodesEl;
    this.onSelectNode = onSelectNode;

    this.scale = 1;
    this.tx = 20;
    this.ty = 20;
    this.dragging = false;
    this.dragStart = { x: 0, y: 0 };

    this.bindPanZoom();
  }

  bindPanZoom() {
    this.viewport.addEventListener('pointerdown', (e) => {
      if (e.target.closest('.map-node') || e.target.closest('.zoom-toolbar')) return;
      this.dragging = true;
      this.dragStart = { x: e.clientX - this.tx, y: e.clientY - this.ty };
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      this.tx = e.clientX - this.dragStart.x;
      this.ty = e.clientY - this.dragStart.y;
      this.applyTransform();
    });

    window.addEventListener('pointerup', () => {
      this.dragging = false;
    });

    this.viewport.addEventListener('wheel', (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.08 : 0.92;
      this.setZoom(this.scale * factor);
    }, { passive: false });
  }

  setZoom(nextScale) {
    this.scale = Math.min(1.6, Math.max(0.25, nextScale));
    this.applyTransform();
  }

  applyTransform() {
    this.stage.style.transform = `translate(${this.tx}px, ${this.ty}px) scale(${this.scale})`;
  }

  fitToView(nodes) {
    if (!nodes || nodes.length === 0) return;
    const maxCol = Math.max(...nodes.map((n) => n.position?.col ?? 0));
    const maxRow = Math.max(...nodes.map((n) => n.position?.row ?? 0));
    const totalW = PADDING * 2 + maxCol * COL_GAP + NODE_W;
    const totalH = PADDING * 2 + maxRow * ROW_GAP + NODE_H;

    const rect = this.viewport.getBoundingClientRect();
    const scaleX = (rect.width - 30) / totalW;
    const scaleY = (rect.height - 30) / totalH;
    this.scale = Math.min(1.05, Math.max(0.28, Math.min(scaleX, scaleY)));
    this.tx = Math.max(16, (rect.width - totalW * this.scale) / 2);
    this.ty = Math.max(16, (rect.height - totalH * this.scale) / 2);
    this.applyTransform();
  }

  render(mapData, getNodeState, selectedId) {
    this.svgEl.innerHTML = '';
    this.nodesEl.innerHTML = '';

    const nodes = mapData.nodes || [];
    const coords = new Map();

    const maxCol = Math.max(0, ...nodes.map((n) => n.position?.col ?? 0));
    const maxRow = Math.max(0, ...nodes.map((n) => n.position?.row ?? 0));
    const stageW = PADDING * 2 + maxCol * COL_GAP + NODE_W;
    const stageH = PADDING * 2 + maxRow * ROW_GAP + NODE_H;

    this.svgEl.setAttribute('width', String(stageW));
    this.svgEl.setAttribute('height', String(stageH));

    nodes.forEach((node) => {
      const x = PADDING + (node.position?.col ?? 0) * COL_GAP;
      const y = PADDING + (node.position?.row ?? 0) * ROW_GAP;
      coords.set(node.id, { x, y });
    });

    // Draw Bezier connections
    nodes.forEach((node) => {
      const target = coords.get(node.id);
      (node.requires || []).forEach((depId) => {
        const source = coords.get(depId);
        if (!source || !target) return;

        const x1 = source.x + NODE_W;
        const y1 = source.y + NODE_H / 2;
        const x2 = target.x;
        const y2 = target.y + NODE_H / 2;
        const cx = (x1 + x2) / 2;

        const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        path.setAttribute('d', `M ${x1} ${y1} C ${cx} ${y1}, ${cx} ${y2}, ${x2} ${y2}`);

        const depState = getNodeState(depId);
        const curState = getNodeState(node.id);
        let cls = 'edge-path';
        if (depState === 'mastered' && curState === 'mastered') cls += ' mastered';
        else if (depState === 'mastered') cls += ' unlocked';
        path.setAttribute('class', cls);

        this.svgEl.appendChild(path);
      });
    });

    // Draw node cards
    nodes.forEach((node) => {
      const { x, y } = coords.get(node.id);
      const state = getNodeState(node.id);

      const card = document.createElement('button');
      card.type = 'button';
      card.className = `map-node ${state}${selectedId === node.id ? ' selected' : ''}`;
      card.style.left = `${x}px`;
      card.style.top = `${y}px`;

      const top = document.createElement('div');
      top.className = 'node-top';

      const badge = document.createElement('span');
      badge.className = 'node-state-label';
      badge.textContent =
        state === 'mastered' ? '✅ Dominado' : state === 'available' ? '🔵 Liberado' : '🔒 Trancado';

      const time = document.createElement('span');
      time.className = 'node-time';
      time.textContent = `${node.minutes || 2} min`;

      top.append(badge, time);

      const title = document.createElement('h3');
      title.className = 'node-title';
      title.textContent = node.title;

      const summary = document.createElement('p');
      summary.className = 'node-summary';
      summary.textContent = node.summary;

      card.append(top, title, summary);
      card.addEventListener('click', () => this.onSelectNode(node.id));
      this.nodesEl.appendChild(card);
    });
  }
}
