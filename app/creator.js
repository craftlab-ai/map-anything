const CUSTOM_MAPS_KEY = 'map-anything:custom-maps';
const API_KEY_STORAGE = 'map-anything:api-key';

export function loadCustomMaps() {
  try {
    const raw = localStorage.getItem(CUSTOM_MAPS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveCustomMap(mapData) {
  const existing = loadCustomMaps().filter((m) => m.id !== mapData.id);
  existing.unshift(mapData);
  localStorage.setItem(CUSTOM_MAPS_KEY, JSON.stringify(existing));
}

export function buildMapPrompt(topic, level, goal) {
  const slug = slugify(topic) || 'meu-mapa';
  return `Crie um mapa de aprendizagem completo em JSON válido (apenas o JSON, sem texto fora) sobre: "${topic}".
Público/Nível: ${level}. Objetivo: ${goal}. Idioma: pt-BR.

Regras obrigatórias do JSON:
- Campos raiz: "id" ("${slug}"), "title", "subtitle", "category", "language" ("pt-BR"), "estimatedMinutes" (número), "nodes" (array com 5 a 7 etapas cobrindo o tema por completo do básico ao prático).
- Cada item em "nodes" deve ter:
  - "id": slug único (ex: "etapa-1")
  - "title": título curto (ex: "1. Conceito base")
  - "summary": resumo em 1 frase
  - "minutes": número (2 ou 3)
  - "requires": array de ids anteriores (ao menos 1 nó inicial com [])
  - "position": { "col": 0..3, "row": 0..2 } sem sobrepor nós na mesma coluna/linha
  - "levels": { "intuition": "...", "analogy": "...", "practice": "...", "deep": "..." }
  - "widget": opcional, usando um destes tipos: "word-swap" (com cases: [{label, example, logic}]), "text-trimmer" (com segments: [{text, bloat}], cleanNote), "comma-toggle" (com words, initialActive, meanings), "tradeoff-slider" (com sliderLabel, metricA, metricB, lowText, midText, highText) ou "logic-sim" (com scenarios: [{label, code, output, why}]).
  - "checkpoint": { "scenario": "...", "options": ["...", "...", "..."], "answer": 0, "explanation": "..." }`;
}

export function parseAndValidateMap(rawText) {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const data = JSON.parse(cleaned);

  if (Array.isArray(data.children) && !Array.isArray(data.nodes)) {
    return convertTreeToMap(data);
  }

  if (!data.id || !data.title || !Array.isArray(data.nodes) || data.nodes.length < 2) {
    throw new Error('O JSON precisa ter "id", "title" e pelo menos 2 etapas em "nodes" (ou uma árvore com "title" e "children").');
  }

  const ids = new Set(data.nodes.map((n) => n.id));
  for (const node of data.nodes) {
    if (!node.id || !node.title) {
      throw new Error(`Etapa "${node.id || '?'}" está sem "id" ou "title".`);
    }
    if (!node.levels) {
      node.levels = defaultLevels(node.title, data.title);
    }
    if (!node.checkpoint) {
      node.checkpoint = defaultCheckpoint(node.title);
    }
    for (const dep of node.requires || []) {
      if (!ids.has(dep)) {
        throw new Error(`Etapa "${node.id}" aponta para pré-requisito inexistente "${dep}".`);
      }
    }
  }
  return data;
}

function defaultLevels(nodeTitle, mapTitle) {
  return {
    intuition: `Conceito-chave de ${mapTitle}: "${nodeTitle}". Entenda o papel desta etapa dentro do tema antes de avançar para os próximos ramos.`,
    analogy: `Pense em "${nodeTitle}" como uma peça conectada do quebra-cabeça de ${mapTitle}: cada etapa anterior prepara o terreno para esta.`,
    practice: `Revise os subtemas ligados a "${nodeTitle}" e tente explicar com suas próprias palavras para alguém em 30 segundos.`,
    deep: `Aprofunde conectando "${nodeTitle}" com os conceitos seguintes do mapa e buscando exemplos reais da área.`
  };
}

function defaultCheckpoint(nodeTitle) {
  return {
    scenario: `Você revisou "${nodeTitle}" e está pronto para destravar as próximas etapas deste ramo?`,
    options: [
      `Sim, entendi a função de "${nodeTitle}" e quero avançar.`,
      'Ainda não — preciso reler a aba Intuição.'
    ],
    answer: 0,
    explanation: `Etapa "${nodeTitle}" concluída! As conexões seguintes foram liberadas.`
  };
}

function convertTreeToMap(tree) {
  const rootTitle = String(tree.title || 'Novo Mapa').trim();
  const mapId = slugify(rootTitle) || 'mapa-personalizado';
  const nodes = [];
  const usedIds = new Set();
  let nextLeafRow = 0;

  function uniqueId(title, fallbackIndex) {
    const base = slugify(title) || `etapa-${fallbackIndex}`;
    let candidate = base;
    let suffix = 2;
    while (usedIds.has(candidate)) {
      candidate = `${base}-${suffix++}`;
    }
    usedIds.add(candidate);
    return candidate;
  }

  function walk(item, depth, parentId) {
    const title = String(item.title || `Etapa ${nodes.length + 1}`).trim();
    const id = uniqueId(title, nodes.length + 1);
    const children = Array.isArray(item.children) ? item.children : [];

    const childTitles = children.map((c) => c.title).filter(Boolean);
    const summary = childTitles.length
      ? `Abrange: ${childTitles.slice(0, 3).join(', ')}${childTitles.length > 3 ? '...' : ''}`
      : `Tópico essencial dentro de ${rootTitle}.`;

    const index = nodes.length;
    nodes.push({
      id,
      title,
      summary,
      minutes: 2,
      requires: parentId ? [parentId] : [],
      position: { col: depth, row: 0 },
      levels: defaultLevels(title, rootTitle),
      checkpoint: defaultCheckpoint(title)
    });

    if (children.length === 0) {
      nodes[index].position.row = nextLeafRow++;
      return nodes[index].position.row;
    }

    const childRows = children.map((child) => walk(child, depth + 1, id));
    const minRow = Math.min(...childRows);
    const maxRow = Math.max(...childRows);
    nodes[index].position.row = Math.round((minRow + maxRow) / 2);
    return nodes[index].position.row;
  }

  walk(tree, 0, null);

  if (nodes.length < 2) {
    throw new Error('A árvore precisa ter pelo menos 2 itens.');
  }

  return {
    id: mapId,
    title: rootTitle,
    subtitle: `Mapa de aprendizagem gerado a partir da estrutura de ${rootTitle} (${nodes.length} etapas).`,
    category: 'Mapa Personalizado',
    language: 'pt-BR',
    estimatedMinutes: nodes.length * 2,
    nodes
  };
}

async function generateWithGemini(apiKey, prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: 'application/json' }
    })
  });
  if (!res.ok) throw new Error(`Erro Gemini (${res.status}). Verifique sua API key.`);
  const json = await res.json();
  return json.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

async function generateWithOpenAI(apiKey, prompt) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      response_format: { type: 'json_object' },
      messages: [{ role: 'user', content: prompt }]
    })
  });
  if (!res.ok) throw new Error(`Erro OpenAI (${res.status}). Verifique sua API key.`);
  const json = await res.json();
  return json.choices?.[0]?.message?.content || '';
}

export function initCreator(onMapReady) {
  const modal = document.getElementById('creator-modal');
  const btnOpen = document.getElementById('btn-create-map');
  const btnClose = document.getElementById('creator-close');
  const topicInput = document.getElementById('topic-input');
  const levelInput = document.getElementById('level-input');
  const goalInput = document.getElementById('goal-input');
  const providerInput = document.getElementById('provider-input');
  const apikeyInput = document.getElementById('apikey-input');
  const btnAiGen = document.getElementById('btn-ai-generate');
  const btnCopyPrompt = document.getElementById('btn-copy-prompt');
  const jsonPaste = document.getElementById('json-paste');
  const saveLocalRepo = document.getElementById('save-local-repo');
  const btnImportJson = document.getElementById('btn-import-json');
  const statusEl = document.getElementById('creator-status');

  try {
    apikeyInput.value = localStorage.getItem(API_KEY_STORAGE) || '';
  } catch {
    // ignore storage errors
  }

  function showStatus(type, msg) {
    statusEl.className = `creator-status ${type}`;
    statusEl.textContent = msg;
  }

  function openModal() {
    modal.classList.remove('hidden');
    statusEl.className = 'creator-status hidden';
    topicInput.focus();
  }

  function closeModal() {
    modal.classList.add('hidden');
  }

  async function persistAndOpen(mapData) {
    saveCustomMap(mapData);
    if (saveLocalRepo.checked) {
      try {
        await fetch('/api/maps', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(mapData)
        });
      } catch {
        // Static hosting has no POST /api/maps; localStorage already saved it
      }
    }
    onMapReady(mapData);
    closeModal();
  }

  btnOpen.addEventListener('click', openModal);
  btnClose.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  btnCopyPrompt.addEventListener('click', async () => {
    const topic = topicInput.value.trim();
    if (!topic) {
      showStatus('err', 'Digite primeiro o tema que você quer aprender.');
      topicInput.focus();
      return;
    }
    const prompt = buildMapPrompt(topic, levelInput.value, goalInput.value);
    try {
      await navigator.clipboard.writeText(prompt);
      showStatus('ok', 'Prompt copiado! Cole no ChatGPT, Claude ou Gemini e depois cole o JSON devolvido na caixa abaixo.');
    } catch {
      jsonPaste.value = prompt;
      showStatus('info', 'Não foi possível copiar automaticamente — o prompt foi colocado na caixa abaixo para você copiar.');
    }
  });

  btnImportJson.addEventListener('click', async () => {
    const raw = jsonPaste.value.trim();
    if (!raw) {
      showStatus('err', 'Cole o JSON gerado pela IA antes de clicar em Abrir mapa.');
      return;
    }
    try {
      const mapData = parseAndValidateMap(raw);
      await persistAndOpen(mapData);
    } catch (err) {
      showStatus('err', `JSON inválido: ${err.message}`);
    }
  });

  btnAiGen.addEventListener('click', async () => {
    const topic = topicInput.value.trim();
    const apiKey = apikeyInput.value.trim();
    if (!topic) {
      showStatus('err', 'Digite o tema que você quer aprender.');
      return;
    }
    if (!apiKey) {
      showStatus('err', 'Informe sua API key ou use o botão "1. Copiar Prompt" logo abaixo (gratuito).');
      return;
    }
    try {
      localStorage.setItem(API_KEY_STORAGE, apiKey);
      btnAiGen.disabled = true;
      showStatus('info', 'Gerando seu mapa completo com IA...');
      const prompt = buildMapPrompt(topic, levelInput.value, goalInput.value);
      const raw =
        providerInput.value === 'openai'
          ? await generateWithOpenAI(apiKey, prompt)
          : await generateWithGemini(apiKey, prompt);
      const mapData = parseAndValidateMap(raw);
      await persistAndOpen(mapData);
    } catch (err) {
      showStatus('err', err.message);
    } finally {
      btnAiGen.disabled = false;
    }
  });
}

function slugify(str) {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
}
