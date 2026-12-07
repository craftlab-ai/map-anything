import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const mapsDir = path.join(rootDir, 'maps');

const ALLOWED_WIDGETS = new Set(['comma-toggle', 'word-swap', 'text-trimmer', 'tradeoff-slider', 'logic-sim']);

function validateMap(mapData, folderName) {
  const errors = [];
  const requiredTop = ['id', 'title', 'subtitle', 'category', 'language', 'nodes'];
  for (const field of requiredTop) {
    if (!mapData[field]) errors.push(`Missing top-level field "${field}".`);
  }
  if (mapData.id && mapData.id !== folderName) {
    errors.push(`Map id "${mapData.id}" does not match folder name "${folderName}".`);
  }
  if (!Array.isArray(mapData.nodes) || mapData.nodes.length < 2) {
    errors.push('Map must contain at least 2 nodes.');
    return errors;
  }

  const nodeMap = new Map();
  for (const node of mapData.nodes) {
    if (!node.id) {
      errors.push('Found a node without an "id".');
      continue;
    }
    if (nodeMap.has(node.id)) {
      errors.push(`Duplicate node id "${node.id}".`);
    }
    nodeMap.set(node.id, node);
  }

  for (const node of mapData.nodes) {
    const prefix = `Node "${node.id}"`;
    for (const field of ['title', 'summary', 'requires', 'position', 'levels', 'checkpoint']) {
      if (node[field] === undefined || node[field] === null) {
        errors.push(`${prefix}: missing "${field}".`);
      }
    }

    if (Array.isArray(node.requires)) {
      for (const dep of node.requires) {
        if (!nodeMap.has(dep)) {
          errors.push(`${prefix}: unknown prerequisite "${dep}".`);
        }
        if (dep === node.id) {
          errors.push(`${prefix}: cannot require itself.`);
        }
      }
    }

    if (node.levels) {
      for (const lvl of ['intuition', 'analogy', 'practice', 'deep']) {
        if (typeof node.levels[lvl] !== 'string' || node.levels[lvl].trim().length < 10) {
          errors.push(`${prefix}: levels.${lvl} must be at least 10 characters.`);
        }
      }
    }

    if (node.widget) {
      if (!ALLOWED_WIDGETS.has(node.widget.type)) {
        errors.push(`${prefix}: unsupported widget type "${node.widget.type}".`);
      }
    }

    if (node.checkpoint) {
      const cp = node.checkpoint;
      if (!Array.isArray(cp.options) || cp.options.length < 2) {
        errors.push(`${prefix}: checkpoint.options must have at least 2 options.`);
      } else if (typeof cp.answer !== 'number' || cp.answer < 0 || cp.answer >= cp.options.length) {
        errors.push(`${prefix}: checkpoint.answer index out of range.`);
      }
      if (!cp.scenario || !cp.explanation) {
        errors.push(`${prefix}: checkpoint must include scenario and explanation.`);
      }
    }
  }

  // Detect cycles in DAG via DFS
  const state = new Map(); // 0=unvisited, 1=visiting, 2=visited
  function hasCycle(nodeId) {
    const cur = state.get(nodeId) || 0;
    if (cur === 1) return true;
    if (cur === 2) return false;
    state.set(nodeId, 1);
    const node = nodeMap.get(nodeId);
    for (const dep of node?.requires || []) {
      if (nodeMap.has(dep) && hasCycle(dep)) return true;
    }
    state.set(nodeId, 2);
    return false;
  }

  for (const id of nodeMap.keys()) {
    if (hasCycle(id)) {
      errors.push(`Dependency cycle detected involving node "${id}".`);
      break;
    }
  }

  const rootCount = mapData.nodes.filter((n) => Array.isArray(n.requires) && n.requires.length === 0).length;
  if (rootCount === 0) {
    errors.push('Map must have at least one root node (requires: []).');
  }

  return errors;
}

function main() {
  if (!fs.existsSync(mapsDir)) {
    console.error('maps/ directory not found.');
    process.exit(1);
  }

  const dirs = fs.readdirSync(mapsDir, { withFileTypes: true }).filter((d) => d.isDirectory());
  let hasError = false;

  for (const dir of dirs) {
    const filePath = path.join(mapsDir, dir.name, 'map.json');
    if (!fs.existsSync(filePath)) {
      console.error(`[FAIL] ${dir.name}: missing map.json`);
      hasError = true;
      continue;
    }

    try {
      const raw = fs.readFileSync(filePath, 'utf8');
      const data = JSON.parse(raw);
      const errors = validateMap(data, dir.name);
      if (errors.length > 0) {
        console.error(`[FAIL] ${dir.name}:`);
        for (const err of errors) console.error(`  - ${err}`);
        hasError = true;
      } else {
        console.log(`[OK]   ${dir.name} (${data.nodes.length} nodes)`);
      }
    } catch (err) {
      console.error(`[FAIL] ${dir.name}: invalid JSON (${err.message})`);
      hasError = true;
    }
  }

  if (hasError) process.exit(1);
  console.log(`\nAll ${dirs.length} map(s) passed validation.`);
}

main();
