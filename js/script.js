// ============================================================
// UTILIDADES
// ============================================================

/** Muestra una pestaña por id */
function showTab(id) {
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  const map = { inicio: 0, escA: 1, escB: 2, escC: 3, escD: 4, escE: 5, casos: 6, conclusiones: 7 };
  if (map[id] !== undefined) document.querySelectorAll('.nav-btn')[map[id]].classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/** Valida que un valor sea número positivo */
function validar(val, min = 0) {
  return !isNaN(val) && val > min;
}

/** Muestra un mensaje de error en input */
function markError(id) {
  const el = document.getElementById(id);
  el.classList.add('error');
  el.addEventListener('input', () => el.classList.remove('error'), { once: true });
}

/** Crea un bloque de métrica */
function metrica(label, valor, sub, clase = '') {
  return `<div class="metric ${clase}">
    <div class="metric-label">${label}</div>
    <div class="metric-val ${clase === 'danger' ? 'red' : clase === 'ok' ? 'green' : 'accent'}">${valor}</div>
    ${sub ? `<div class="metric-sub">${sub}</div>` : ''}
  </div>`;
}

// Registro de charts activos para destruirlos antes de recrear
const charts = {};
function destroyChart(id) {
  if (charts[id]) { charts[id].destroy(); delete charts[id]; }
}

// Colores Chart.js coherentes con la paleta
const CH = {
  accent:  '#e07a3a',
  accent2: '#f0975a',
  red:     '#d45a3a',
  green:   '#78bb50',
  muted:   '#8a8078',
  surface2:'#2a2623',
  text:    '#ede8e0',
  grid:    'rgba(255,255,255,0.06)'
};

function chartDefaults() {
  return {
    responsive: true,
    maintainAspectRatio: true,
    plugins: {
      legend: { labels: { color: CH.text, font: { family: 'DM Sans', size: 12 } } }
    },
    scales: {
      x: { ticks: { color: CH.muted, font: { size: 11 } }, grid: { color: CH.grid } },
      y: { ticks: { color: CH.muted, font: { size: 11 } }, grid: { color: CH.grid } }
    }
  };
}

// ============================================================
// ESCENARIO A — Carburantes
// ============================================================

function calcA() {
  const ri = parseFloat(document.getElementById('a-reserva').value);
  const cd = parseFloat(document.getElementById('a-consumo').value);
  const rd = parseFloat(document.getElementById('a-reabast').value);
  const nc = parseFloat(document.getElementById('a-critico').value);

  let ok = true;
  if (!validar(ri, 0)) { markError('a-reserva'); ok = false; }
  if (!validar(cd, 0)) { markError('a-consumo'); ok = false; }
  if (isNaN(rd) || rd < 0) { markError('a-reabast'); ok = false; }
  if (!validar(nc, -1) || nc >= ri) { markError('a-critico'); ok = false; }
  if (!ok) return;

  const neto = cd - rd;
  let diasCritico, diasAgota, labelDC, labelDA;

  if (neto <= 0) {
    labelDC = '∞'; labelDA = '∞';
    diasCritico = Infinity; diasAgota = Infinity;
  } else {
    diasCritico = Math.ceil((ri - nc) / neto);
    diasAgota   = Math.ceil(ri / neto);
    labelDC = diasCritico <= 0 ? 'Ya crítico' : `${diasCritico} días`;
    labelDA = `${diasAgota} días`;
  }

  // Métricas
  const claseD = neto <= 0 ? 'ok' : diasCritico <= 3 ? 'danger' : 'warn';
  document.getElementById('a-metrics').innerHTML =
    metrica('Consumo neto/día', `${neto.toFixed(0)} L`, 'consumo − reabastecimiento', neto <= 0 ? 'ok' : 'warn') +
    metrica('Días al nivel crítico', labelDC, `Crítico: ${nc.toLocaleString()} L`, claseD) +
    metrica('Días hasta agotarse', labelDA, 'sin reabastecimiento extra', diasAgota <= 5 ? 'danger' : 'warn');

  // Mensaje + consejo
  const msg = document.getElementById('a-msg');
  const consejo = document.getElementById('a-consejo');
  if (neto <= 0) {
    msg.className = 'status-msg ok';
    msg.textContent = '✓ El reabastecimiento supera el consumo. La reserva es sostenible.';
    consejo.classList.add('hidden');
  } else if (diasCritico <= 0) {
    msg.className = 'status-msg danger';
    msg.textContent = '⚠ La reserva ya está por debajo del nivel crítico. Se requiere abastecimiento inmediato.';
    consejo.classList.remove('hidden');
    consejo.innerHTML = `<i class="fa-solid fa-lightbulb"></i> Para ganar tiempo, raciona el consumo a <strong>${Math.round(neto * 0.7)} L/día</strong> (−30%). Eso extendería la reserva ${Math.round(diasAgota / 0.7 - diasAgota)} días más.`;
  } else if (diasCritico <= 3) {
    msg.className = 'status-msg danger';
    msg.textContent = `⚠ ALERTA: la reserva llegará al nivel crítico en ${diasCritico} día(s). Planifica el abastecimiento urgente.`;
    consejo.classList.remove('hidden');
    const ahorroD = Math.round((ri - nc) / (neto * 0.7));
    consejo.innerHTML = `<i class="fa-solid fa-lightbulb"></i> Reduciendo el consumo diario a <strong>${Math.round(neto * 0.7 + rd)} L/día</strong> ganarías hasta <strong>${ahorroD} días</strong> antes de llegar al nivel crítico.`;
  } else {
    msg.className = 'status-msg warning';
    msg.textContent = `La reserva llegará al nivel crítico en ${diasCritico} días. Con consumo normal se agota en ${diasAgota} días.`;
    consejo.classList.remove('hidden');
    const litroExtra = Math.round((diasCritico * neto - (ri - nc)) / diasCritico);
    consejo.innerHTML = `<i class="fa-solid fa-lightbulb"></i> Si aumentas el reabastecimiento en <strong>${litroExtra} L/día</strong>, podrías mantener la reserva sobre el nivel crítico indefinidamente.`;
  }

  // Tabla + datos para chart
  const tbody = document.getElementById('a-tabla');
  tbody.innerHTML = '';
  const labels = [], dataReserva = [];
  let reserva = ri;
  const maxDias = Math.min(diasAgota === Infinity ? 15 : diasAgota + 2, 15);

  for (let d = 1; d <= maxDias; d++) {
    reserva = Math.max(0, reserva + rd - cd);
    const critica = reserva <= nc;
    const agotada = reserva <= 0;
    const estado = agotada
      ? '<span style="color:var(--red)">AGOTADO</span>'
      : critica ? '<span style="color:var(--accent)">CRÍTICO</span>'
      : '<span style="color:var(--green2)">Normal</span>';
    tbody.innerHTML += `<tr>
      <td>${d}</td>
      <td class="num ${agotada ? 'danger-cell' : critica ? 'warn-cell' : ''}">${Math.round(reserva).toLocaleString()}</td>
      <td style="text-align:right">${estado}</td>
    </tr>`;
    labels.push(`Día ${d}`);
    dataReserva.push(Math.round(reserva));
    if (agotada) break;
  }

  // Gráfico
  destroyChart('a');
  charts['a'] = new Chart(document.getElementById('a-chart'), {
    type: 'line',
    data: {
      labels,
      datasets: [
        { label: 'Reserva (L)', data: dataReserva, borderColor: CH.accent, backgroundColor: 'rgba(224,122,58,0.12)', fill: true, tension: 0.3, pointRadius: 4 },
        { label: `Nivel crítico (${nc.toLocaleString()} L)`, data: Array(labels.length).fill(nc), borderColor: CH.red, borderDash: [6, 3], pointRadius: 0, fill: false }
      ]
    },
    options: { ...chartDefaults(), plugins: { ...chartDefaults().plugins, title: { display: true, text: 'Evolución de la reserva de carburante', color: CH.text, font: { size: 13 } } } }
  });

  document.getElementById('a-results').classList.remove('hidden');
}

function limpiarA() {
  ['a-reserva', 'a-consumo', 'a-reabast', 'a-critico'].forEach(id => { document.getElementById(id).value = ''; });
  document.getElementById('a-results').classList.add('hidden');
  destroyChart('a');
}

// ============================================================
// ESCENARIO B — Precios
// ============================================================

let prods = [];

function renderProds() {
  const cont = document.getElementById('b-productos');
  cont.innerHTML = '';
  prods.forEach((p, i) => {
    const row = document.createElement('div');
    row.className = 'prod-row';
    row.innerHTML = `
      <input type="text"   value="${p.nombre}" placeholder="Arroz"  onchange="prods[${i}].nombre=this.value">
      <input type="number" value="${p.pAnt||''}"  placeholder="0"  min="0" step="0.01" onchange="prods[${i}].pAnt=parseFloat(this.value)||0">
      <input type="number" value="${p.pAct||''}"  placeholder="0"  min="0" step="0.01" onchange="prods[${i}].pAct=parseFloat(this.value)||0">
      <input type="number" value="${p.cant||''}"  placeholder="0"  min="0" step="0.5"  onchange="prods[${i}].cant=parseFloat(this.value)||0">
      <button class="btn-remove" onclick="removeProd(${i})" title="Eliminar">×</button>`;
    cont.appendChild(row);
  });
}

function addProd() { prods.push({ nombre: '', pAnt: 0, pAct: 0, cant: 0 }); renderProds(); }
function removeProd(i) { prods.splice(i, 1); renderProds(); }

function calcB() {
  if (prods.length === 0) { alert('Agrega al menos un producto.'); return; }
  const validos = prods.filter(p => p.nombre && p.pAnt > 0 && p.pAct > 0 && p.cant > 0);
  if (validos.length === 0) { alert('Completa nombre, precios y cantidad de al menos un producto.'); return; }

  let gastAnt = 0, gastAct = 0;
  const tbody = document.getElementById('b-tabla');
  const labelsB = [], dataAnt = [], dataAct = [];
  tbody.innerHTML = '';

  validos.forEach(p => {
    const ga  = p.pAnt * p.cant;
    const gac = p.pAct * p.cant;
    const pct = ((p.pAct - p.pAnt) / p.pAnt * 100);
    const diff = gac - ga;
    gastAnt += ga; gastAct += gac;
    labelsB.push(p.nombre);
    dataAnt.push(parseFloat(ga.toFixed(2)));
    dataAct.push(parseFloat(gac.toFixed(2)));
    tbody.innerHTML += `<tr>
      <td>${p.nombre}</td>
      <td class="num">${ga.toFixed(2)}</td>
      <td class="num">${gac.toFixed(2)}</td>
      <td class="num ${pct > 30 ? 'danger-cell' : pct > 15 ? 'warn-cell' : 'ok-cell'}">${pct.toFixed(1)}%</td>
      <td class="num danger-cell">+${diff.toFixed(2)} Bs</td>
    </tr>`;
  });

  const diff = gastAct - gastAnt;
  const pct  = gastAnt > 0 ? (diff / gastAnt * 100) : 0;

  document.getElementById('b-metrics').innerHTML =
    metrica('Gasto anterior', `Bs ${gastAnt.toFixed(2)}`, 'por mes', 'ok') +
    metrica('Gasto actual',   `Bs ${gastAct.toFixed(2)}`, 'por mes', 'warn') +
    metrica('Incremento',     `+Bs ${diff.toFixed(2)}`,  `+${pct.toFixed(1)}%`, 'danger');

  const msg = document.getElementById('b-msg');
  const consejo = document.getElementById('b-consejo');
  msg.className = 'status-msg ' + (pct > 30 ? 'danger' : pct > 15 ? 'warning' : 'ok');
  msg.textContent = pct > 30
    ? `⚠ El gasto familiar aumentó un ${pct.toFixed(1)}%. Impacto severo en el presupuesto.`
    : pct > 15
    ? `El gasto subió un ${pct.toFixed(1)}%. Se recomienda revisar prioridades de compra.`
    : `El aumento es del ${pct.toFixed(1)}%. Impacto moderado en el presupuesto.`;

  consejo.classList.remove('hidden');
  const kgArroz = (diff / 13).toFixed(1); // precio actual arroz ~13 Bs/kg
  consejo.innerHTML = `<i class="fa-solid fa-lightbulb"></i> Con el dinero extra que gastas al mes (Bs ${diff.toFixed(2)}) podrías haber comprado <strong>${kgArroz} kg de arroz</strong> al precio anterior. Eso evidencia la pérdida real del poder adquisitivo.`;

  destroyChart('b');
  charts['b'] = new Chart(document.getElementById('b-chart'), {
    type: 'bar',
    data: {
      labels: labelsB,
      datasets: [
        { label: 'Gasto anterior (Bs)', data: dataAnt, backgroundColor: 'rgba(90,154,58,0.7)', borderColor: CH.green, borderWidth: 1 },
        { label: 'Gasto actual (Bs)',   data: dataAct, backgroundColor: 'rgba(212,90,58,0.7)', borderColor: CH.red,   borderWidth: 1 }
      ]
    },
    options: { ...chartDefaults(), plugins: { ...chartDefaults().plugins, title: { display: true, text: 'Comparación de gasto mensual por producto', color: CH.text, font: { size: 13 } } } }
  });

  document.getElementById('b-results').classList.remove('hidden');
}

function limpiarB() { prods = []; renderProds(); document.getElementById('b-results').classList.add('hidden'); destroyChart('b'); }

// ============================================================
// ESCENARIO C — Transporte
// ============================================================

function calcC() {
  const dn = parseFloat(document.getElementById('c-dist-norm').value);
  const dd = parseFloat(document.getElementById('c-dist-desv').value);
  const ck = parseFloat(document.getElementById('c-costo-km').value);
  const vj = parseFloat(document.getElementById('c-viajes').value);

  let ok = true;
  if (!validar(dn, 0)) { markError('c-dist-norm'); ok = false; }
  if (!validar(dd, 0) || dd <= dn) { markError('c-dist-desv'); ok = false; }
  if (!validar(ck, 0)) { markError('c-costo-km'); ok = false; }
  if (!validar(vj, 0)) { markError('c-viajes'); ok = false; }
  if (!ok) { alert('Verifica los datos. La distancia con desvío debe ser mayor que la normal.'); return; }

  const costNorm   = dn * ck;
  const costDesv   = dd * ck;
  const diffViaje  = costDesv - costNorm;
  const diffSemanal  = diffViaje * vj;
  const diffMensual  = diffSemanal * 4;
  const pct = ((diffViaje / costNorm) * 100);

  document.getElementById('c-metrics').innerHTML =
    metrica('Costo viaje normal', `Bs ${costNorm.toFixed(2)}`, `${dn} km × Bs ${ck}`, 'ok') +
    metrica('Costo con desvío',   `Bs ${costDesv.toFixed(2)}`, `${dd} km × Bs ${ck}`, 'warn') +
    metrica('Extra por semana',   `Bs ${diffSemanal.toFixed(2)}`, `${vj} viajes/semana`, 'danger') +
    metrica('Extra por mes',      `Bs ${diffMensual.toFixed(2)}`, '×4 semanas', 'danger');

  const msg = document.getElementById('c-msg');
  const consejo = document.getElementById('c-consejo');
  msg.className = 'status-msg ' + (pct > 50 ? 'danger' : pct > 25 ? 'warning' : 'ok');
  msg.textContent = `El desvío aumenta el costo por viaje un ${pct.toFixed(1)}%. Al mes, la familia gasta Bs ${diffMensual.toFixed(2)} extra solo en transporte.`;

  consejo.classList.remove('hidden');
  const salMin = 3300;
  const porcentaje = (diffMensual / salMin * 100).toFixed(1);
  consejo.innerHTML = `<i class="fa-solid fa-lightbulb"></i> Esos Bs ${diffMensual.toFixed(2)} extra al mes representan el <strong>${porcentaje}% del salario mínimo boliviano</strong> (Bs 3,300). Si el bloqueo dura un mes, muchas familias deben elegir entre comer o moverse.`;

  destroyChart('c');
  charts['c'] = new Chart(document.getElementById('c-chart'), {
    type: 'bar',
    data: {
      labels: ['Por viaje', 'Por semana', 'Por mes'],
      datasets: [
        { label: 'Ruta normal (Bs)', data: [parseFloat(costNorm.toFixed(2)), parseFloat((costNorm * vj).toFixed(2)), parseFloat((costNorm * vj * 4).toFixed(2))], backgroundColor: 'rgba(90,154,58,0.7)', borderColor: CH.green, borderWidth: 1 },
        { label: 'Con desvío (Bs)',  data: [parseFloat(costDesv.toFixed(2)), parseFloat((costDesv * vj).toFixed(2)), parseFloat((costDesv * vj * 4).toFixed(2))], backgroundColor: 'rgba(212,90,58,0.7)', borderColor: CH.red,   borderWidth: 1 }
      ]
    },
    options: { ...chartDefaults(), plugins: { ...chartDefaults().plugins, title: { display: true, text: 'Costo normal vs costo con desvío', color: CH.text, font: { size: 13 } } } }
  });

  document.getElementById('c-results').classList.remove('hidden');
}

function limpiarC() {
  ['c-dist-norm', 'c-dist-desv', 'c-costo-km', 'c-viajes'].forEach(id => { document.getElementById(id).value = ''; });
  document.getElementById('c-results').classList.add('hidden');
  destroyChart('c');
}

// ============================================================
// ESCENARIO D — Presupuesto familiar
// ============================================================

// Canasta básica boliviana — precios 2026
const canasta = [
  { nombre: 'Arroz (kg)',            precio: 13,   cant: 5 },
  { nombre: 'Pan de batalla (u)',    precio: 0.80, cant: 60 },
  { nombre: 'Carne de res (kg)',     precio: 40,   cant: 2 },
  { nombre: 'Carne de pollo (kg)',   precio: 22,   cant: 3 },
  { nombre: 'Aceite (L)',            precio: 22,   cant: 3 },
  { nombre: 'Azúcar (kg)',           precio: 9.30, cant: 3 },
  { nombre: 'Harina (kg)',           precio: 7.20, cant: 3 },
  { nombre: 'Papa (kg)',             precio: 7,    cant: 5 },
  { nombre: 'Huevo (docena)',        precio: 15,   cant: 4 },
  { nombre: 'Leche (L)',             precio: 6,    cant: 8 },
];

function renderD() {
  const cont = document.getElementById('d-lista');
  cont.innerHTML = '';
  canasta.forEach((p, i) => {
    const row = document.createElement('div');
    row.className = 'prod-row-d';
    row.innerHTML = `
      <label>${p.nombre}</label>
      <input type="number" id="d-precio-${i}" value="${p.precio}" min="0" step="0.01" placeholder="Bs">
      <input type="number" id="d-cant-${i}"  value="${p.cant}"  min="0" step="0.5"  placeholder="Cant.">`;
    cont.appendChild(row);
  });
}

function calcD() {
  const presup = parseFloat(document.getElementById('d-presup').value);
  if (!validar(presup, 0)) { markError('d-presup'); alert('Ingresa un presupuesto válido mayor a 0.'); return; }

  let total = 0;
  const labelsD = [], dataD = [];

  canasta.forEach((p, i) => {
    const precio = parseFloat(document.getElementById(`d-precio-${i}`).value) || 0;
    const cant   = parseFloat(document.getElementById(`d-cant-${i}`).value)   || 0;
    const subtotal = precio * cant;
    total += subtotal;
    labelsD.push(p.nombre.split(' ')[0]);
    dataD.push(parseFloat(subtotal.toFixed(2)));
  });

  const saldo  = presup - total;
  const pct    = (total / presup * 100);
  const alcanza = saldo >= 0;

  document.getElementById('d-metrics').innerHTML =
    metrica('Total canasta', `Bs ${total.toFixed(2)}`, 'gasto mensual estimado', alcanza ? 'ok' : 'danger') +
    metrica('Presupuesto',   `Bs ${presup.toFixed(2)}`, 'ingreso familiar', '') +
    metrica(alcanza ? 'Saldo restante' : 'Monto faltante',
            `${alcanza ? '' : '-'}Bs ${Math.abs(saldo).toFixed(2)}`,
            alcanza ? 'disponible tras la compra' : 'presupuesto insuficiente',
            alcanza ? 'ok' : 'danger') +
    metrica('% del presupuesto', `${pct.toFixed(1)}%`, 'destinado a alimentos', pct > 90 ? 'danger' : pct > 70 ? 'warn' : 'ok');

  const msg = document.getElementById('d-msg');
  const consejo = document.getElementById('d-consejo');

  if (!alcanza) {
    msg.className = 'status-msg danger';
    msg.textContent = `⚠ El presupuesto NO alcanza. Falta Bs ${Math.abs(saldo).toFixed(2)} para cubrir la canasta básica.`;
    consejo.classList.remove('hidden');
    const productosElim = Math.ceil(Math.abs(saldo) / (total / canasta.length));
    consejo.innerHTML = `<i class="fa-solid fa-lightbulb"></i> Con este ingreso, la familia tendría que <strong>reducir o eliminar ${productosElim} producto(s)</strong> de la canasta básica. Esto refleja la pérdida del poder adquisitivo real en Bolivia 2026.`;
  } else if (pct > 80) {
    msg.className = 'status-msg warning';
    msg.textContent = `El ${pct.toFixed(1)}% del presupuesto se va en alimentos. Queda Bs ${saldo.toFixed(2)} para transporte, salud y servicios.`;
    consejo.classList.remove('hidden');
    consejo.innerHTML = `<i class="fa-solid fa-lightbulb"></i> Con solo Bs ${saldo.toFixed(2)} restantes para otros gastos, un imprevisto (medicamento, reparación) ya <strong>desequilibra el presupuesto familiar</strong>. La vulnerabilidad económica es alta.`;
  } else {
    msg.className = 'status-msg ok';
    msg.textContent = `El presupuesto alcanza. Saldo tras la compra: Bs ${saldo.toFixed(2)} (${(100 - pct).toFixed(1)}% libre).`;
    consejo.classList.remove('hidden');
    consejo.innerHTML = `<i class="fa-solid fa-lightbulb"></i> El ${(100 - pct).toFixed(1)}% restante (Bs ${saldo.toFixed(2)}) debe cubrir transporte, servicios básicos y salud. Administrarlo bien es clave en el contexto actual.`;
  }

  destroyChart('d');
  charts['d'] = new Chart(document.getElementById('d-chart'), {
    type: 'doughnut',
    data: {
      labels: labelsD,
      datasets: [{
        data: dataD,
        backgroundColor: [
          '#e07a3a','#d45a3a','#f0975a','#78bb50','#5a9a3a',
          '#c86a2a','#e8904a','#b04a2a','#90c860','#a05a1a'
        ],
        borderColor: '#1a1817',
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { position: 'right', labels: { color: CH.text, font: { size: 11 }, boxWidth: 14, padding: 8 } },
        title: { display: true, text: 'Distribución del gasto en canasta básica', color: CH.text, font: { size: 13 } }
      }
    }
  });

  document.getElementById('d-results').classList.remove('hidden');
}

function resetD() {
  document.getElementById('d-presup').value = '';
  renderD();
  document.getElementById('d-results').classList.add('hidden');
  destroyChart('d');
}

// ============================================================
// ESCENARIO E — Pánico
// ============================================================

function calcE() {
  const dn  = parseFloat(document.getElementById('e-demanda').value);
  const pct = parseFloat(document.getElementById('e-porc').value);
  const st  = parseFloat(document.getElementById('e-stock').value);
  const fam = parseFloat(document.getElementById('e-familias').value);

  let ok = true;
  if (!validar(dn, 0))  { markError('e-demanda'); ok = false; }
  if (isNaN(pct) || pct < 0) { markError('e-porc'); ok = false; }
  if (!validar(st, 0))  { markError('e-stock'); ok = false; }
  if (!validar(fam, 0)) { markError('e-familias'); ok = false; }
  if (!ok) { alert('Completa todos los campos con valores válidos.'); return; }

  const dp         = dn * (1 + pct / 100);
  const diasNorm   = Math.floor(st / dn);
  const diasPan    = dp > 0 ? Math.floor(st / dp) : Infinity;
  const stockRest  = Math.max(0, st - dp);
  const uPorFam    = (dp / fam).toFixed(1);

  document.getElementById('e-metrics').innerHTML =
    metrica('Demanda normal',    `${dn.toFixed(0)} u/día`, 'sin pánico', 'ok') +
    metrica('Demanda con pánico',`${dp.toFixed(0)} u/día`, `+${pct}% por rumor`, 'danger') +
    metrica('Días sin pánico',   diasNorm === Infinity ? '∞' : `${diasNorm} días`, 'stock normal', 'ok') +
    metrica('Días con pánico',   diasPan  === 0 ? '< 1 día' : `${diasPan} días`, 'stock con pánico', 'danger');

  const msg = document.getElementById('e-msg');
  const consejo = document.getElementById('e-consejo');

  if (dp >= st) {
    msg.className = 'status-msg danger';
    msg.textContent = `⚠ La demanda de pánico (${dp.toFixed(0)} u) SUPERA el stock disponible (${st} u). El desabastecimiento es inmediato.`;
  } else if (diasPan <= 1) {
    msg.className = 'status-msg danger';
    msg.textContent = `⚠ El stock se agota en ${diasPan} día(s) con pánico. Sin el rumor duraría ${diasNorm} días.`;
  } else {
    msg.className = 'status-msg warning';
    msg.textContent = `El rumor reduce el abastecimiento de ${diasNorm} a ${diasPan} días — ${diasNorm - diasPan} días menos.`;
  }

  consejo.classList.remove('hidden');
  consejo.innerHTML = `<i class="fa-solid fa-lightbulb"></i> Con pánico, cada familia compra ~<strong>${uPorFam} unidades/día</strong> en lugar de ${(dn / fam).toFixed(1)}. Si el stock fuera de ${Math.round(dp * 3)} unidades (3 días de demanda real), se podría absorber el pánico sin desabastecimiento.`;

  // Chart: comparación stock con y sin pánico
  const labsE = [];
  const dataNorm = [], dataPan = [];
  let sNorm = st, sPan = st;
  const maxD = Math.max(diasNorm + 1, diasPan + 2, 2);
  for (let d = 0; d <= Math.min(maxD, 14); d++) {
    labsE.push(d === 0 ? 'Inicio' : `Día ${d}`);
    dataNorm.push(Math.max(0, Math.round(sNorm)));
    dataPan.push(Math.max(0, Math.round(sPan)));
    sNorm -= dn;
    sPan  -= dp;
  }

  destroyChart('e');
  charts['e'] = new Chart(document.getElementById('e-chart'), {
    type: 'line',
    data: {
      labels: labsE,
      datasets: [
        { label: 'Stock sin pánico', data: dataNorm, borderColor: CH.green, backgroundColor: 'rgba(90,154,58,0.1)', fill: true, tension: 0.3, pointRadius: 4 },
        { label: 'Stock con pánico', data: dataPan,  borderColor: CH.red,   backgroundColor: 'rgba(212,90,58,0.12)', fill: true, tension: 0.3, pointRadius: 4 }
      ]
    },
    options: { ...chartDefaults(), plugins: { ...chartDefaults().plugins, title: { display: true, text: 'Evolución del stock: demanda normal vs pánico', color: CH.text, font: { size: 13 } } } }
  });

  document.getElementById('e-results').classList.remove('hidden');
}

function limpiarE() {
  ['e-demanda', 'e-porc', 'e-stock', 'e-familias'].forEach(id => { document.getElementById(id).value = ''; });
  document.getElementById('e-results').classList.add('hidden');
  destroyChart('e');
}

// ============================================================
// SIMULADOR RÁPIDO (inicio)
// ============================================================

function quickUpdate() {
  const tipo = document.getElementById('quick-type').value;
  const cont = document.getElementById('quick-fields');
  if (tipo === 'carb') {
    cont.innerHTML = `
      <input type="number" id="q1" placeholder="Reserva inicial (litros), ej. 5000">
      <input type="number" id="q2" placeholder="Consumo diario (L/día), ej. 800">
      <input type="number" id="q3" placeholder="Reabastecimiento diario (L/día), ej. 200">`;
  } else if (tipo === 'precio') {
    cont.innerHTML = `
      <input type="number" id="q1" placeholder="Precio anterior (Bs), ej. 8">
      <input type="number" id="q2" placeholder="Precio actual (Bs), ej. 13">
      <input type="number" id="q3" placeholder="Cantidad mensual, ej. 10">`;
  } else {
    cont.innerHTML = `
      <input type="number" id="q1" placeholder="Stock disponible (u), ej. 200">
      <input type="number" id="q2" placeholder="Demanda normal (u/día), ej. 50">
      <input type="number" id="q3" placeholder="Aumento por pánico (%), ej. 40">`;
  }
  document.getElementById('quick-result').classList.add('hidden');
}

function calcQuick() {
  const tipo = document.getElementById('quick-type').value;
  const v1 = parseFloat(document.getElementById('q1')?.value);
  const v2 = parseFloat(document.getElementById('q2')?.value);
  const v3 = parseFloat(document.getElementById('q3')?.value);
  const res = document.getElementById('quick-result');

  if ([v1, v2, v3].some(isNaN) || v1 <= 0 || v2 <= 0) {
    res.textContent = 'Completa los tres campos con valores positivos.';
    res.classList.remove('hidden');
    return;
  }

  let txt = '';
  if (tipo === 'carb') {
    const neto = v2 - v3;
    if (neto <= 0) txt = '✓ Con ese reabastecimiento, la reserva es sostenible.';
    else { const d = Math.ceil(v1 / neto); txt = `⚡ La reserva se agota en ${d} días. Con consumo actual: ${v2} L/día − ${v3} L reabast. = ${neto} L/día de consumo neto.`; }
  } else if (tipo === 'precio') {
    const pct = ((v2 - v1) / v1 * 100);
    const diff = (v2 - v1) * v3;
    txt = `⚡ El precio subió un ${pct.toFixed(1)}%. Gastas Bs ${diff.toFixed(2)} más al mes por este producto.`;
  } else {
    const dp = v2 * (1 + v3 / 100);
    const dias = dp > 0 ? Math.floor(v1 / dp) : '∞';
    txt = `⚡ Con pánico, la demanda sube a ${dp.toFixed(0)} u/día. El stock de ${v1} unidades dura ${dias} día(s).`;
  }

  res.textContent = txt;
  res.classList.remove('hidden');
}

// ============================================================
// CARGA DE CASOS
// ============================================================

function loadCaseA(ri, cd, rd, nc) {
  showTab('escA');
  document.getElementById('a-reserva').value = ri;
  document.getElementById('a-consumo').value = cd;
  document.getElementById('a-reabast').value = rd;
  document.getElementById('a-critico').value = nc;
  calcA();
}

function loadCaseB() {
  showTab('escB');
  prods = [
    { nombre: 'Arroz', pAnt: 8, pAct: 13, cant: 10 },
    { nombre: 'Papa',  pAnt: 7, pAct: 10, cant: 8  },
    { nombre: 'Aceite',pAnt: 18,pAct: 28, cant: 4  }
  ];
  renderProds();
  calcB();
}

function loadCaseC(dn, dd, ck, vj) {
  showTab('escC');
  document.getElementById('c-dist-norm').value = dn;
  document.getElementById('c-dist-desv').value = dd;
  document.getElementById('c-costo-km').value  = ck;
  document.getElementById('c-viajes').value    = vj;
  calcC();
}

function loadCaseD() {
  showTab('escD');
  document.getElementById('d-presup').value = 3300;
  calcD();
}

function loadCaseE(dn, pct, st, fam) {
  showTab('escE');
  document.getElementById('e-demanda').value  = dn;
  document.getElementById('e-porc').value     = pct;
  document.getElementById('e-stock').value    = st;
  document.getElementById('e-familias').value = fam;
  calcE();
}

// ============================================================
// INIT
// ============================================================

// Renderizar lista D y quick sim al cargar
renderD();
quickUpdate();