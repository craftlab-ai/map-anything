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
  const slug = slugify(topic) || 'my-map';
  return `Create a complete learning map in valid JSON (only JSON, no surrounding text) about: "${topic}".
Audience/Level: ${level}. Goal: ${goal}. Language: en.

Required JSON rules:
- Root fields: "id" ("${slug}"), "title", "subtitle", "category", "language" ("en"), "estimatedMinutes" (number), "nodes" (array of 5 to 7 steps covering the topic from fundamentals to practice).
- Each item in "nodes" must have:
  - "id": unique slug (e.g. "step-1")
  - "title": short title (e.g. "1. Core concept")
  - "summary": 1-sentence summary
  - "minutes": number (2 or 3)
  - "requires": array of prerequisite node ids (at least 1 root node with [])
  - "position": { "col": 0..3, "row": 0..2 } without overlapping nodes
  - "levels": { "intuition": "...", "analogy": "...", "practice": "...", "deep": "..." }
  - "widget": optional, using one of: "word-swap" (cases: [{label, example, logic}]), "text-trimmer" (segments: [{text, bloat}], cleanNote), "comma-toggle" (words, initialActive, meanings), "tradeoff-slider" (sliderLabel, metricA, metricB, lowText, midText, highText), or "logic-sim" (scenarios: [{label, code, output, why}]).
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
    throw new Error('JSON must include "id", "title", and at least 2 steps in "nodes" (or a tree with "title" and "children").');
  }

  const ids = new Set(data.nodes.map((n) => n.id));
  for (const node of data.nodes) {
    if (!node.id || !node.title) {
      throw new Error(`Step "${node.id || '?'}" is missing "id" or "title".`);
    }
    if (!node.levels) {
      node.levels = defaultLevels(node.title, data.title);
    }
    if (!node.checkpoint) {
      node.checkpoint = defaultCheckpoint(node.title);
    }
    for (const dep of node.requires || []) {
      if (!ids.has(dep)) {
        throw new Error(`Step "${node.id}" points to unknown prerequisite "${dep}".`);
      }
    }
  }
  return data;
}

function defaultLevels(nodeTitle, mapTitle) {
  return {
    intuition: `Key concept in ${mapTitle}: "${nodeTitle}". Understand its role before moving to the next branches.`,
    analogy: `Think of "${nodeTitle}" as a connected puzzle piece in ${mapTitle}: each previous step prepares you for this one.`,
    practice: `Review the subtopics under "${nodeTitle}" and try explaining it in your own words in 30 seconds.`,
    deep: `Go deeper by connecting "${nodeTitle}" to the next concepts in the map and looking up real-world examples.`
  };
}

function defaultCheckpoint(nodeTitle) {
  return {
    scenario: `Have you reviewed "${nodeTitle}" and are you ready to unlock the next steps in this branch?`,
    options: [
      `Yes, I understand "${nodeTitle}" and want to move forward.`,
      'Not yet — I want to re-read the Intuition tab.'
    ],
    answer: 0,
    explanation: `Step "${nodeTitle}" completed! Connected steps are now unlocked.`
  };
}

function convertTreeToMap(tree) {
  const rootTitle = String(tree.title || 'New Map').trim();
  const mapId = slugify(rootTitle) || 'custom-map';
  const nodes = [];
  const usedIds = new Set();
  let nextLeafRow = 0;

  function uniqueId(title, fallbackIndex) {
    const base = slugify(title) || `step-${fallbackIndex}`;
    let candidate = base;
    let suffix = 2;
    while (usedIds.has(candidate)) {
      candidate = `${base}-${suffix++}`;
    }
    usedIds.add(candidate);
    return candidate;
  }

  function walk(item, depth, parentId) {
    const title = String(item.title || `Step ${nodes.length + 1}`).trim();
    const id = uniqueId(title, nodes.length + 1);
    const children = Array.isArray(item.children) ? item.children : [];

    const childTitles = children.map((c) => c.title).filter(Boolean);
    const summary = childTitles.length
      ? `Covers: ${childTitles.slice(0, 3).join(', ')}${childTitles.length > 3 ? '...' : ''}`
      : `Essential topic within ${rootTitle}.`;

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
    throw new Error('The tree must have at least 2 items.');
  }

  return {
    id: mapId,
    title: rootTitle,
    subtitle: `Learning map generated from the structure of ${rootTitle} (${nodes.length} steps).`,
    category: 'Custom Map',
    language: 'en',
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
  if (!res.ok) throw new Error(`Gemini error (${res.status}). Check your API key.`);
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
  if (!res.ok) throw new Error(`OpenAI error (${res.status}). Check your API key.`);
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
      showStatus('err', 'Enter the topic you want to learn first.');
      topicInput.focus();
      return;
    }
    const prompt = buildMapPrompt(topic, levelInput.value, goalInput.value);
    try {
      await navigator.clipboard.writeText(prompt);
      showStatus('ok', 'Prompt copied! Paste it into ChatGPT, Claude, or Gemini, then paste the returned JSON below.');
    } catch {
      jsonPaste.value = prompt;
      showStatus('info', 'Could not copy automatically — the prompt has been placed in the box below.');
    }
  });

  btnImportJson.addEventListener('click', async () => {
    const raw = jsonPaste.value.trim();
    if (!raw) {
      showStatus('err', 'Paste the JSON generated by the AI before clicking Open map.');
      return;
    }
    try {
      const mapData = parseAndValidateMap(raw);
      await persistAndOpen(mapData);
    } catch (err) {
      showStatus('err', `Invalid JSON: ${err.message}`);
    }
  });

  btnAiGen.addEventListener('click', async () => {
    const topic = topicInput.value.trim();
    const apiKey = apikeyInput.value.trim();
    if (!topic) {
      showStatus('err', 'Enter the topic you want to learn.');
      return;
    }
    if (!apiKey) {
      showStatus('err', 'Enter your API key or use "1. Copy Prompt" below (free).');
      return;
    }
    try {
      localStorage.setItem(API_KEY_STORAGE, apiKey);
      btnAiGen.disabled = true;
      showStatus('info', 'Generating your complete learning map with AI...');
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
