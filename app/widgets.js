export function renderWidget(container, widget) {
  container.innerHTML = '';
  if (!widget) {
    container.classList.add('hidden');
    return;
  }
  container.classList.remove('hidden');

  const title = document.createElement('h4');
  title.className = 'widget-title';
  title.textContent = widget.title || 'Teste na prática';

  const instruction = document.createElement('p');
  instruction.className = 'widget-instruction';
  instruction.textContent = widget.instruction || '';

  container.append(title, instruction);

  if (widget.type === 'comma-toggle') {
    mountCommaToggle(container, widget);
  } else if (widget.type === 'word-swap') {
    mountWordSwap(container, widget);
  } else if (widget.type === 'text-trimmer') {
    mountTextTrimmer(container, widget);
  } else if (widget.type === 'tradeoff-slider') {
    mountTradeoffSlider(container, widget);
  } else if (widget.type === 'logic-sim') {
    mountLogicSim(container, widget);
  }
}

function mountCommaToggle(container, widget) {
  const activeSlots = new Set(widget.initialActive || []);
  const sentence = document.createElement('div');
  sentence.className = 'comma-sentence';
  const result = document.createElement('div');
  result.className = 'widget-result';

  function updateResult() {
    const key = Array.from(activeSlots).sort((a, b) => a - b).join(',');
    const meaning = widget.meanings?.[key] || widget.fallbackMeaning || 'Experimente outra combinação de vírgula para comparar o sentido.';
    result.textContent = meaning;
  }

  widget.words.forEach((word, index) => {
    const span = document.createElement('span');
    span.textContent = word;
    sentence.appendChild(span);

    if (index < widget.words.length - 1) {
      const slot = document.createElement('button');
      slot.type = 'button';
      slot.className = 'comma-slot' + (activeSlots.has(index) ? ' active' : '');
      slot.textContent = activeSlots.has(index) ? ',' : '·';
      slot.title = 'Clique para colocar ou tirar vírgula';
      slot.addEventListener('click', () => {
        if (activeSlots.has(index)) {
          activeSlots.delete(index);
          slot.classList.remove('active');
          slot.textContent = '·';
        } else {
          activeSlots.add(index);
          slot.classList.add('active');
          slot.textContent = ',';
        }
        updateResult();
      });
      sentence.appendChild(slot);
    }
  });

  container.append(sentence, result);
  updateResult();
}

function mountWordSwap(container, widget) {
  const group = document.createElement('div');
  group.className = 'swap-group';
  const result = document.createElement('div');
  result.className = 'widget-result';

  const cases = widget.cases || [];
  let selected = 0;

  function renderSelected() {
    group.querySelectorAll('.swap-btn').forEach((btn, i) => {
      btn.classList.toggle('active', i === selected);
    });
    const current = cases[selected];
    if (!current) return;
    result.innerHTML = '';
    const line1 = document.createElement('div');
    line1.innerHTML = `<strong>Frase:</strong> ${escapeHtml(current.example)}`;
    const line2 = document.createElement('div');
    line2.style.marginTop = '6px';
    line2.innerHTML = `<strong>Teste lógico:</strong> ${escapeHtml(current.logic)}`;
    result.append(line1, line2);
  }

  cases.forEach((item, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'swap-btn';
    btn.textContent = item.label;
    btn.addEventListener('click', () => {
      selected = idx;
      renderSelected();
    });
    group.appendChild(btn);
  });

  container.append(group, result);
  renderSelected();
}

function mountTextTrimmer(container, widget) {
  const removed = new Set();
  const box = document.createElement('div');
  box.className = 'trimmer-tokens';
  const result = document.createElement('div');
  result.className = 'widget-result';

  const bloatTotal = (widget.segments || []).filter((s) => s.bloat).length;

  function updateSummary() {
    if (removed.size === 0) {
      result.textContent = `Existem ${bloatTotal} excessos destacados. Clique neles para limpar o texto.`;
    } else if (removed.size < bloatTotal) {
      result.textContent = `Você cortou ${removed.size} de ${bloatTotal} excessos. Continue enxugando!`;
    } else {
      result.textContent = widget.cleanNote || 'Texto limpo! Direto ao ponto, sem perder nenhuma informação.';
    }
  }

  (widget.segments || []).forEach((seg, idx) => {
    if (!seg.bloat) {
      const span = document.createElement('span');
      span.textContent = seg.text + ' ';
      box.appendChild(span);
    } else {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'bloat-token';
      btn.textContent = seg.text;
      btn.addEventListener('click', () => {
        if (removed.has(idx)) {
          removed.delete(idx);
          btn.classList.remove('removed');
        } else {
          removed.add(idx);
          btn.classList.add('removed');
        }
        updateSummary();
      });
      box.appendChild(btn);
      box.appendChild(document.createTextNode(' '));
    }
  });

  container.append(box, result);
  updateSummary();
}

function mountTradeoffSlider(container, widget) {
  const wrap = document.createElement('div');
  wrap.className = 'slider-row';

  const label = document.createElement('label');
  const range = document.createElement('input');
  range.type = 'range';
  range.min = String(widget.min ?? 0);
  range.max = String(widget.max ?? 100);
  range.value = String(widget.initial ?? 50);

  const metrics = document.createElement('div');
  metrics.className = 'metrics-grid';

  const cardA = document.createElement('div');
  cardA.className = 'metric-card';
  const cardB = document.createElement('div');
  cardB.className = 'metric-card';
  metrics.append(cardA, cardB);

  const result = document.createElement('div');
  result.className = 'widget-result';

  function update() {
    const v = Number(range.value);
    label.textContent = `${widget.sliderLabel || 'Nível'}: ${v}%`;

    const aVal = Math.round(widget.invertA ? 100 - v : v);
    const bVal = Math.round(widget.invertB ? 100 - v : v);

    cardA.innerHTML = `<span>${escapeHtml(widget.metricA || 'Métrica A')}</span><strong>${aVal}%</strong>`;
    cardB.innerHTML = `<span>${escapeHtml(widget.metricB || 'Métrica B')}</span><strong>${bVal}%</strong>`;

    if (v < 30) {
      result.textContent = widget.lowText || 'Configuração permissiva.';
    } else if (v > 75) {
      result.textContent = widget.highText || 'Configuração restritiva.';
    } else {
      result.textContent = widget.midText || 'Equilíbrio moderado.';
    }
  }

  range.addEventListener('input', update);
  wrap.append(label, range);
  container.append(wrap, metrics, result);
  update();
}

function mountLogicSim(container, widget) {
  const controls = document.createElement('div');
  controls.className = 'swap-group';
  const codeBox = document.createElement('pre');
  codeBox.className = 'logic-code';
  const result = document.createElement('div');
  result.className = 'widget-result';

  const scenarios = widget.scenarios || [];
  let selected = 0;

  function render() {
    controls.querySelectorAll('.swap-btn').forEach((b, i) => b.classList.toggle('active', i === selected));
    const cur = scenarios[selected];
    if (!cur) return;
    codeBox.textContent = cur.code;
    result.innerHTML = `<strong>Saída:</strong> ${escapeHtml(cur.output)}<br><span style="color:#57534e">${escapeHtml(cur.why)}</span>`;
  }

  scenarios.forEach((sc, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'swap-btn';
    btn.textContent = sc.label;
    btn.addEventListener('click', () => {
      selected = idx;
      render();
    });
    controls.appendChild(btn);
  });

  container.append(controls, codeBox, result);
  render();
}

function escapeHtml(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
