import { GraphRenderer } from './graph-renderer.js';
import { renderWidget } from './widgets.js';
import { initCreator, loadCustomMaps } from './creator.js';

const STORAGE_PREFIX = 'map-anything:progress:';

const els = {
  selector: document.getElementById('map-selector'),
  progressFill: document.getElementById('progress-fill'),
  progressText: document.getElementById('progress-text'),
  btnNext: document.getElementById('btn-next'),
  btnFree: document.getElementById('btn-free-mode'),
  btnReset: document.getElementById('btn-reset'),
  mapCategory: document.getElementById('map-category'),
  mapTitle: document.getElementById('map-title'),
  mapSubtitle: document.getElementById('map-subtitle'),
  viewport: document.getElementById('graph-viewport'),
  stage: document.getElementById('graph-stage'),
  edges: document.getElementById('graph-edges'),
  nodes: document.getElementById('graph-nodes'),
  zoomIn: document.getElementById('zoom-in'),
  zoomOut: document.getElementById('zoom-out'),
  zoomFit: document.getElementById('zoom-fit'),
  drawer: document.getElementById('node-drawer'),
  drawerEmpty: document.getElementById('drawer-empty'),
  drawerContent: document.getElementById('drawer-content'),
  btnEmptyStart: document.getElementById('btn-empty-start'),
  drawerStatus: document.getElementById('drawer-status'),
  drawerMinutes: document.getElementById('drawer-minutes'),
  drawerClose: document.getElementById('drawer-close'),
  drawerTitle: document.getElementById('drawer-title'),
  drawerSummary: document.getElementById('drawer-summary'),
  lockedNotice: document.getElementById('locked-notice'),
  lockedPrereqs: document.getElementById('locked-prereqs'),
  lessonBody: document.getElementById('lesson-body'),
  textIntuition: document.getElementById('text-intuition'),
  textAnalogy: document.getElementById('text-analogy'),
  textPractice: document.getElementById('text-practice'),
  textDeep: document.getElementById('text-deep'),
  widgetMount: document.getElementById('widget-mount'),
  cpScenario: document.getElementById('cp-scenario'),
  cpOptions: document.getElementById('cp-options'),
  cpFeedback: document.getElementById('cp-feedback')
};

const state = {
  maps: [],
  currentMap: null,
  mastered: new Set(),
  selectedNodeId: null,
  freeMode: false
};

const renderer = new GraphRenderer(els.viewport, els.stage, els.edges, els.nodes, (id) => {
  selectNode(id);
});

function loadMastered(mapId) {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + mapId);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function saveMastered() {
  if (!state.currentMap) return;
  localStorage.setItem(STORAGE_PREFIX + state.currentMap.id, JSON.stringify([...state.mastered]));
}

function getNodeState(nodeId) {
  if (state.mastered.has(nodeId)) return 'mastered';
  if (state.freeMode) return 'available';
  const node = state.currentMap?.nodes.find((n) => n.id === nodeId);
  if (!node) return 'locked';
  const depsDone = (node.requires || []).every((dep) => state.mastered.has(dep));
  return depsDone ? 'available' : 'locked';
}

function updateProgress() {
  const total = state.currentMap?.nodes.length || 0;
  const done = state.mastered.size;
  const pct = total ? Math.round((done / total) * 100) : 0;
  els.progressFill.style.width = `${pct}%`;
  els.progressText.textContent = `${done}/${total} (${pct}%)`;
}

function renderGraph() {
  if (!state.currentMap) return;
  renderer.render(state.currentMap, getNodeState, state.selectedNodeId);
  updateProgress();
}

function setMap(mapId) {
  const found = state.maps.find((m) => m.id === mapId) || state.maps[0];
  if (!found) return;
  state.currentMap = found;
  state.mastered = loadMastered(found.id);
  state.selectedNodeId = null;

  els.mapCategory.textContent = found.category;
  els.mapTitle.textContent = found.title;
  els.mapSubtitle.textContent = found.subtitle;
  els.selector.value = found.id;

  closeDrawer();
  renderGraph();
  requestAnimationFrame(() => renderer.fitToView(found.nodes));
}

function closeDrawer() {
  state.selectedNodeId = null;
  els.drawer.classList.add('empty');
  els.drawerEmpty.classList.remove('hidden');
  els.drawerContent.classList.add('hidden');
  renderGraph();
}

function switchTab(tabName) {
  document.querySelectorAll('.tab').forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.tab === tabName);
  });
  document.querySelectorAll('.tab-panel').forEach((panel) => {
    panel.classList.toggle('active', panel.id === `tab-${tabName}`);
  });
}

function selectNode(nodeId) {
  const node = state.currentMap?.nodes.find((n) => n.id === nodeId);
  if (!node) return;
  state.selectedNodeId = nodeId;
  renderGraph();

  const nodeState = getNodeState(nodeId);
  els.drawer.classList.remove('empty');
  els.drawerEmpty.classList.add('hidden');
  els.drawerContent.classList.remove('hidden');

  els.drawerStatus.className = `status-badge ${nodeState}`;
  els.drawerStatus.textContent =
    nodeState === 'mastered' ? '✅ Dominado' : nodeState === 'available' ? '🔵 Liberado' : '🔒 Trancado';
  els.drawerMinutes.textContent = `~${node.minutes || 2} min`;
  els.drawerTitle.textContent = node.title;
  els.drawerSummary.textContent = node.summary;

  if (nodeState === 'locked') {
    els.lockedNotice.classList.remove('hidden');
    els.lessonBody.classList.add('hidden');
    els.lockedPrereqs.innerHTML = '';
    (node.requires || []).forEach((depId) => {
      if (state.mastered.has(depId)) return;
      const depNode = state.currentMap.nodes.find((n) => n.id === depId);
      if (!depNode) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'prereq-chip';
      btn.textContent = `Ir para: ${depNode.title}`;
      btn.addEventListener('click', () => selectNode(depId));
      els.lockedPrereqs.appendChild(btn);
    });
    return;
  }

  els.lockedNotice.classList.add('hidden');
  els.lessonBody.classList.remove('hidden');
  switchTab('intuition');

  els.textIntuition.textContent = node.levels.intuition;
  els.textAnalogy.textContent = node.levels.analogy;
  els.textPractice.textContent = node.levels.practice;
  els.textDeep.textContent = node.levels.deep;

  renderWidget(els.widgetMount, node.widget);
  renderCheckpoint(node);
}

function renderCheckpoint(node) {
  const cp = node.checkpoint;
  els.cpScenario.textContent = cp.scenario;
  els.cpOptions.innerHTML = '';
  els.cpFeedback.className = 'cp-feedback hidden';
  els.cpFeedback.textContent = '';

  const alreadyMastered = state.mastered.has(node.id);

  cp.options.forEach((optText, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cp-option';
    btn.textContent = optText;

    if (alreadyMastered && idx === cp.answer) {
      btn.classList.add('correct');
    }

    btn.addEventListener('click', () => {
      els.cpOptions.querySelectorAll('.cp-option').forEach((b) => b.classList.remove('correct', 'wrong'));
      if (idx === cp.answer) {
        btn.classList.add('correct');
        state.mastered.add(node.id);
        saveMastered();
        els.cpFeedback.className = 'cp-feedback ok';
        els.cpFeedback.textContent = `✅ Correto! ${cp.explanation}`;
        els.drawerStatus.className = 'status-badge mastered';
        els.drawerStatus.textContent = '✅ Dominado';
        renderGraph();
      } else {
        btn.classList.add('wrong');
        els.cpFeedback.className = 'cp-feedback err';
        els.cpFeedback.textContent = 'Quase! Releia a dica na aba "Intuição" ou teste no bloco "Na Prática" e tente outra opção.';
      }
    });

    els.cpOptions.appendChild(btn);
  });

  if (alreadyMastered) {
    els.cpFeedback.className = 'cp-feedback ok';
    els.cpFeedback.textContent = `✅ Etapa já dominada! ${cp.explanation}`;
  }
}

function openNextRecommended() {
  if (!state.currentMap) return;
  const next = state.currentMap.nodes.find((n) => getNodeState(n.id) === 'available');
  if (next) {
    selectNode(next.id);
    return;
  }
  const first = state.currentMap.nodes[0];
  if (first) selectNode(first.id);
}

function refreshSelector() {
  els.selector.innerHTML = '';
  state.maps.forEach((m) => {
    const opt = document.createElement('option');
    opt.value = m.id;
    opt.textContent = `${m.title} (${m.nodes.length} etapas)`;
    els.selector.appendChild(opt);
  });
}

async function init() {
  let data;
  try {
    const res = await fetch('/api/maps');
    if (!res.ok) throw new Error('API unavailable');
    data = await res.json();
  } catch {
    const res = await fetch('./maps/index.json');
    data = await res.json();
  }
  const serverMaps = data.maps || [];
  const serverIds = new Set(serverMaps.map((m) => m.id));
  const customMaps = loadCustomMaps().filter((m) => !serverIds.has(m.id));
  state.maps = [...customMaps, ...serverMaps];

  refreshSelector();

  initCreator((newMap) => {
    state.maps = [newMap, ...state.maps.filter((m) => m.id !== newMap.id)];
    refreshSelector();
    setMap(newMap.id);
  });

  const preferred = state.maps.find((m) => m.id === 'logica-programacao')?.id || state.maps[0]?.id;
  if (preferred) setMap(preferred);
}

els.selector.addEventListener('change', (e) => setMap(e.target.value));
els.btnNext.addEventListener('click', openNextRecommended);
els.btnEmptyStart.addEventListener('click', openNextRecommended);
els.drawerClose.addEventListener('click', closeDrawer);

els.btnFree.addEventListener('click', () => {
  state.freeMode = !state.freeMode;
  els.btnFree.setAttribute('aria-pressed', String(state.freeMode));
  els.btnFree.textContent = `Modo livre: ${state.freeMode ? 'On' : 'Off'}`;
  if (state.selectedNodeId) selectNode(state.selectedNodeId);
  else renderGraph();
});

els.btnReset.addEventListener('click', () => {
  if (!state.currentMap) return;
  state.mastered.clear();
  saveMastered();
  if (state.selectedNodeId) selectNode(state.selectedNodeId);
  else renderGraph();
});

document.querySelectorAll('.tab').forEach((tab) => {
  tab.addEventListener('click', () => switchTab(tab.dataset.tab));
});

els.zoomIn.addEventListener('click', () => renderer.setZoom(renderer.scale * 1.15));
els.zoomOut.addEventListener('click', () => renderer.setZoom(renderer.scale * 0.85));
els.zoomFit.addEventListener('click', () => renderer.fitToView(state.currentMap?.nodes));

init();
