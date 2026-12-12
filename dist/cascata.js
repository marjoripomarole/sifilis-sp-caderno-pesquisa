(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (v, d = 1) => (v == null || Number.isNaN(v)) ? '—' : Number(v).toFixed(d).replace('.', ',');
  const fmtInt = v => (v == null || Number.isNaN(v)) ? '—' : Math.round(Number(v)).toLocaleString('pt-BR');
  const fmtP = p => {
    if (p == null || Number.isNaN(p)) return '—';
    if (p < 0.001) return '< 0,001';
    return Number(p).toFixed(3).replace('.', ',');
  };
  const q = sel => document.querySelector(sel);

  function miniForest(est, lo, hi, minV = 0.45, maxV = 2.0) {
    if (est == null || lo == null || hi == null) return '';
    const w = 132, h = 20, pad = 6;
    const toX = v => {
      const lv = Math.log(Math.max(minV, Math.min(maxV, v)));
      const l0 = Math.log(minV), l1 = Math.log(maxV);
      return pad + ((lv - l0) / (l1 - l0)) * (w - 2 * pad);
    };
    const x1 = toX(1), xLo = toX(lo), xHi = toX(hi), xE = toX(est);
    const col = lo > 1 ? '#c84b31' : (hi < 1 ? '#007e70' : '#64748b');
    return `<svg class="cas-bar" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true">`
      + `<line x1="${x1.toFixed(1)}" y1="2" x2="${x1.toFixed(1)}" y2="${h - 2}" stroke="#94a3b8" stroke-dasharray="2,2" stroke-width="1"/>`
      + `<line x1="${xLo.toFixed(1)}" y1="${h / 2}" x2="${xHi.toFixed(1)}" y2="${h / 2}" stroke="${col}" stroke-width="2.2" stroke-linecap="round"/>`
      + `<circle cx="${xE.toFixed(1)}" cy="${h / 2}" r="3.4" fill="${col}"/>`
      + `</svg>`;
  }

  let D = null;
  const state = {
    e3Est: 'NB2_HC3_t',
    e3Amostra: '26',
    e3Desfecho: 'tisc',
    e3Spec: 'M6_aj_TDSG_IPVS',
    e2Est: 'Poisson_FE_cluster',
    e4Id: 'SG_M1_parceiro_nao_tratado',
    stsFiltro: 'all',
    stsSort: 'tisc',
    stsDir: 'desc',
  };

  function renderVdrl() {
    const wrap = q('#cas-vdrl-table');
    if (!wrap || !D || !D.vdrl_serie) return;
    wrap.innerHTML = `<table><thead><tr>
      <th scope="col">Ano</th>
      <th scope="col" class="num">SG (n)</th>
      <th scope="col" class="num">VDRL reag.</th>
      <th scope="col" class="num">VDRL NR (TT+)</th>
      <th scope="col" class="num">Não real.</th>
      <th scope="col" class="num">SG ≥ 1:16 (n)</th>
      <th scope="col" class="num">7,2M UI em NR</th>
      <th scope="col" class="num">Parc. 7,2M em NR</th>
      <th scope="col" class="num">SC (n)</th>
      <th scope="col" class="num">SC/SG bruta</th>
      <th scope="col" class="num">SC/SG em ≥ 1:16</th>
      <th scope="col" class="num">RN vivo NR</th>
    </tr></thead><tbody>${D.vdrl_serie.map(r => {
      const isPart = r.ano === '2025';
      const hi = r.ano === '2024' ? 'cas-sig-bad' : '';
      return `<tr class="${hi}">
        <td><strong>${esc(r.ano)}${isPart ? 'p*' : ''}</strong></td>
        <td class="value">${fmtInt(r.sg_n)}</td>
        <td class="value">${fmt(r.reag_pct, 1)}%</td>
        <td class="value"><strong>${fmt(r.nr_pct, 1)}%</strong></td>
        <td class="value">${fmt(r.nreal_pct, 1)}%</td>
        <td class="value">${fmtInt(r.ge16_n)} (${fmt(r.ge16_pct, 1)}%)</td>
        <td class="value">${fmt(r.nr_pen72_pct, 1)}%</td>
        <td class="value">${fmt(r.nr_parc_pen72_pct, 1)}%</td>
        <td class="value">${fmtInt(r.sc_n)}</td>
        <td class="value">${fmt(r.raz_bruta, 1)}%</td>
        <td class="value"><strong>${fmt(r.raz_ativa, 1)}%</strong></td>
        <td class="value">${fmt(r.rn_nr_pct, 1)}%</td>
      </tr>`;
    }).join('')}</tbody></table>`;
  }

  function renderTempoObj() {
    const wrap = q('#cas-tempo-table');
    if (!wrap || !D || !D.sc_tempo_obj) return;
    wrap.innerHTML = `<table><thead><tr>
      <th scope="col">Período</th>
      <th scope="col" class="num">RN vivos SC</th>
      <th scope="col" class="num">RN ≥4× mãe</th>
      <th scope="col" class="num">Prova obj. estrita</th>
      <th scope="col" class="num">Sem prova obj.*</th>
      <th scope="col" class="num">NV PN c/ TRA_DT</th>
      <th scope="col" class="num">&lt;30d (tardio)</th>
      <th scope="col" class="num">≥90d antes parto</th>
      <th scope="col" class="num">≥90d c/ mãe ≥1:16</th>
      <th scope="col" class="num">1º tri inadequado</th>
    </tr></thead><tbody>${D.sc_tempo_obj.map(r => {
      const hi = r.periodo === '2018-2024' ? 'cas-mun-row' : (r.periodo === '2024' ? 'cas-sig-bad' : '');
      const lbl = r.periodo === '2025_parcial' ? '2025p*' : r.periodo;
      return `<tr class="${hi}">
        <td><strong>${esc(lbl)}</strong></td>
        <td class="value">${fmtInt(r.nv_n)}</td>
        <td class="value">${fmt(r.v4x_pct, 1)}%</td>
        <td class="value">${fmt(r.obj_estrita_pct, 1)}%</td>
        <td class="value"><strong>${fmt(r.sem_obj_pct, 1)}%</strong></td>
        <td class="value">${fmtInt(r.pn_val_n)}</td>
        <td class="value">${fmt(r.lt30_pct, 1)}%</td>
        <td class="value"><strong>${fmt(r.ge90_pct, 1)}%</strong></td>
        <td class="value"><strong>${fmt(r.ge90_h_pct, 1)}%</strong></td>
        <td class="value">${fmt(r.tri1_inad_pct, 1)}%</td>
      </tr>`;
    }).join('')}</tbody></table>`;
  }

  function renderSensExt() {
    const wrap = q('#cas-seade-oss-table');
    if (!wrap || !D || !D.sens_seade_oss) return;
    wrap.innerHTML = `<table><thead><tr>
      <th scope="col">Especificação externa — % Parceiro tratado (+10 p.p.)</th>
      <th scope="col" class="num">gl</th>
      <th scope="col" class="num">máx. hᵢᵢ</th>
      <th scope="col">Efeito visual (HC3, t)</th>
      <th scope="col" class="num">RTI</th>
      <th scope="col" class="num">IC 95% (HC3, t)</th>
      <th scope="col" class="num">p HC3 (t)</th>
      <th scope="col" class="num">p HC1 (z)</th>
    </tr></thead><tbody>${D.sens_seade_oss.map(r => {
      const sig = r.p_hc3 != null && r.p_hc3 < 0.05;
      return `<tr class="${sig ? 'cas-sig-good' : ''}">
        <td><strong>${esc(r.spec)}</strong></td>
        <td class="value">${r.df_t}</td>
        <td class="value">${fmt(r.max_hat, 3)}</td>
        <td>${miniForest(r.rti, r.lo, r.hi, 0.50, 1.20)}</td>
        <td class="value"><strong>${fmt(r.rti, 3)}</strong></td>
        <td class="value">${fmt(r.lo, 3)}–${fmt(r.hi, 3)}</td>
        <td class="value"><strong>${fmtP(r.p_hc3)}</strong></td>
        <td class="value">${fmtP(r.p_hc1)}</td>
      </tr>`;
    }).join('')}</tbody></table>`;
  }

  function renderRobustez() {
    const wrap = q('#cas-rob-table');
    if (!wrap || !D || !D.robustez_e3) return;
    wrap.innerHTML = `<table><thead><tr>
      <th scope="col">Preditor (26 STS, aj. TDSG + IPVS 2022)</th>
      <th scope="col" class="num">RTI</th>
      <th scope="col" class="num">IC 95% (HC3, t)</th>
      <th scope="col" class="num">máx. hᵢᵢ</th>
      <th scope="col" class="num">p HC1 (z)</th>
      <th scope="col" class="num">p HC3 (t)</th>
      <th scope="col" class="num">p OLS HC3</th>
      <th scope="col" class="num">p Perm. 5.000×</th>
      <th scope="col" class="num">p CRS-FE (HC3)</th>
    </tr></thead><tbody>${D.robustez_e3.map(r => {
      const sig = r.p_hc3_t != null && r.p_hc3_t < 0.05;
      return `<tr class="${sig ? 'cas-sig-good' : ''}">
        <td><strong>${esc(r.rotulo)}</strong></td>
        <td class="value">${fmt(r.rti, 2)}</td>
        <td class="value">${fmt(r.lo, 2)}–${fmt(r.hi, 2)}</td>
        <td class="value">${fmt(r.max_hat, 3)}</td>
        <td class="value">${fmtP(r.p_hc1_z)}</td>
        <td class="value"><strong>${fmtP(r.p_hc3_t)}</strong></td>
        <td class="value">${fmtP(r.p_ols_hc3)}</td>
        <td class="value">${fmtP(r.p_perm)}</td>
        <td class="value">${r.crs_fe_p_hc3 != null ? fmtP(r.crs_fe_p_hc3) : '—'}</td>
      </tr>`;
    }).join('')}</tbody></table>`;
  }

  function renderFiguras() {
    const box = q('#cas-figuras');
    if (!box || !D) return;
    box.innerHTML = D.figuras.map(f => `
      <article class="panel cas-fig-card">
        <div class="panel-title">
          <div>
            <p class="eyebrow">${esc(f.num.toUpperCase())}</p>
            <h3>${esc(f.titulo)}</h3>
          </div>
          <div class="cas-fig-links">
            <a class="button secondary btn-sm" href="${esc(f.png)}" target="_blank" rel="noopener">PNG 300 DPI ↗</a>
            <a class="button secondary btn-sm" href="${esc(f.svg)}" download>SVG ↓</a>
          </div>
        </div>
        <a class="cas-fig-thumb" href="${esc(f.png)}" target="_blank" rel="noopener" title="Abrir em tamanho completo">
          <img src="${esc(f.png)}" alt="${esc(f.titulo)}" loading="lazy">
        </a>
        <p class="chart-context">${esc(f.legenda)}</p>
      </article>
    `).join('');
  }

  function renderE3() {
    const wrap = q('#cas-e3-table');
    if (!wrap || !D) return;
    const availSpecs = state.e3Desfecho === 'tisc'
      ? ['M1_bruto', 'M2_aj_TDSG', 'M5_aj_IPVS', 'M6_aj_TDSG_IPVS', 'M7_aj_TDSG_IPVS_escore', 'M3_aj_TDSG_nat', 'M4_aj_TDSA']
      : ['M1_bruto', 'M2_aj_TDSG', 'M5_aj_IPVS', 'M6_aj_TDSG_IPVS', 'M3_aj_TDSG_nat'];
    if (!availSpecs.includes(state.e3Spec)) state.e3Spec = 'M6_aj_TDSG_IPVS';

    document.querySelectorAll('#cas-e3-specs button').forEach(btn => {
      const ok = availSpecs.includes(btn.dataset.valor);
      btn.disabled = !ok;
      btn.setAttribute('aria-pressed', String(btn.dataset.valor === state.e3Spec));
    });

    const rows = D.etapa3.filter(r =>
      r.est === state.e3Est && r.amostra === state.e3Amostra && r.desfecho === state.e3Desfecho && r.spec === state.e3Spec
    );
    const isHc3 = state.e3Est === 'NB2_HC3_t';
    wrap.innerHTML = `<table><thead><tr>
      <th scope="col">Preditor</th>
      <th scope="col">Escala</th>
      <th scope="col">Efeito visual (log)</th>
      <th scope="col" class="num">RTI</th>
      <th scope="col" class="num">IC 95%</th>
      <th scope="col" class="num">Var. (%)</th>
      <th scope="col" class="num">${isHc3 ? 'p HC3 (t)' : 'p HC1 (z)'}</th>
      <th scope="col" class="num">máx. hᵢᵢ</th>
      <th scope="col" class="num">α (NB2)</th>
    </tr></thead><tbody>${rows.map(r => {
      const sig = r.p != null && r.p < 0.05;
      const cls = sig ? (r.rti < 1 ? 'cas-sig-good' : 'cas-sig-bad') : '';
      return `<tr class="${cls}">
        <td><strong>${esc(r.rotulo)}</strong></td>
        <td>${esc(r.escala)}</td>
        <td>${miniForest(r.rti, r.lo, r.hi, 0.45, 1.35)}</td>
        <td class="value"><strong>${fmt(r.rti, 2)}</strong></td>
        <td class="value">${fmt(r.lo, 2)}–${fmt(r.hi, 2)}</td>
        <td class="value">${r.var_pct > 0 ? '+' : ''}${fmt(r.var_pct, 1)}%</td>
        <td class="value"><strong>${fmtP(r.p)}</strong></td>
        <td class="value">${fmt(r.max_hat, 3)}</td>
        <td class="value">${fmt(r.alpha, 3)}</td>
      </tr>`;
    }).join('')}</tbody></table>`;

    const nota = q('#cas-e3-nota');
    if (nota && rows[0]) {
      const estTxt = isHc3
        ? `<code>NB2</code> com <strong>HC3 exato de MacKinnon–White</strong> [1/(1−hᵢᵢ)] + <code>t(gl = ${rows[0].df_t ?? '—'})</code> (principal)`
        : `<code>NB2</code> com <code>HC1 (z)</code> (referência anticonservadora em N pequeno)`;
      nota.innerHTML = `<strong>Especificação ativa:</strong> ${estTxt} · ${state.e3Amostra === '26' ? '26 STS' : '23 STS (excl. Butantã, Lapa/Pinheiros e Sé/Santa Cecília)'} · desfecho <strong>${state.e3Desfecho === 'tisc' ? 'TISC (offset log NV)' : 'Razão SC/SG (offset log SG)'}</strong> · controles: <strong>${esc(rows[0].controles)}</strong>.`;
    }
  }

  function renderE2() {
    const wrap = q('#cas-e2-table');
    if (!wrap || !D) return;
    const rows = D.etapa2.filter(r => r.est === state.e2Est);
    wrap.innerHTML = `<table><thead><tr>
      <th scope="col">Especificação do painel</th>
      <th scope="col">Termo</th>
      <th scope="col" class="num">STS-ano</th>
      <th scope="col">Efeito visual</th>
      <th scope="col" class="num">RTI</th>
      <th scope="col" class="num">IC 95%</th>
      <th scope="col" class="num">Valor-p</th>
      <th scope="col" class="num">MDE 80%</th>
      <th scope="col" class="num">χ²/gl</th>
    </tr></thead><tbody>${rows.map(r => {
      const sig = r.p != null && r.p < 0.05;
      const cls = sig ? 'cas-sig-info' : '';
      const pm = (D.poder_e2 && r.est === 'Poisson_FE_cluster' && !r.termo.includes('Interação')) ? D.poder_e2[r.id] : null;
      return `<tr class="${cls}">
        <td>${esc(r.desc)}</td>
        <td>${esc(r.termo)}</td>
        <td class="value">${fmtInt(r.n_obs)}</td>
        <td>${miniForest(r.rti, r.lo, r.hi, 0.65, 1.35)}</td>
        <td class="value"><strong>${fmt(r.rti, 3)}</strong></td>
        <td class="value">${fmt(r.lo, 3)}–${fmt(r.hi, 3)}</td>
        <td class="value">${fmtP(r.p)}</td>
        <td class="value">${pm ? `${fmt(pm.mde80_z_pct, 1)}%` : '—'}</td>
        <td class="value">${fmt(r.disp, 2)}</td>
      </tr>`;
    }).join('')}</tbody></table>`;
  }

  function renderE4() {
    const wrap = q('#cas-e4-table');
    const info = q('#cas-e4-info');
    if (!wrap || !D) return;
    const mod = D.etapa4.find(m => m.id === state.e4Id) || D.etapa4[0];
    if (!mod) return;
    const isRare = mod.id.startsWith('SC_M3_rn_sem_trat');
    const maxV = mod.id === 'SC_M3_rn_sem_trat_aj_vdrl' ? 30.0 : (isRare ? 9.0 : (mod.id.includes('natimorto') ? 4.0 : 2.2));
    const minV = isRare ? 0.3 : 0.45;
    if (info) {
      info.innerHTML = `<strong>${esc(mod.titulo)}</strong> · <code>n = ${fmtInt(mod.n)}</code> · eventos = <code>${fmtInt(mod.eventos)}</code> (${fmt(mod.prev_pct, 2)}%) · estimador: Poisson com variância robusta <code>HC1</code> (${esc(mod.medida)} ajustada).`;
    }
    wrap.innerHTML = `<table><thead><tr>
      <th scope="col">Variável</th>
      <th scope="col">Categoria</th>
      <th scope="col" class="num">n</th>
      <th scope="col" class="num">Prev. (%)</th>
      <th scope="col" class="num">Bruto</th>
      <th scope="col">Ajustado (IC 95%)</th>
      <th scope="col" class="num">RPa</th>
      <th scope="col" class="num">IC 95%</th>
      <th scope="col" class="num">Valor-p</th>
    </tr></thead><tbody>${mod.linhas.map(l => {
      const sig = !l.ref && l.p != null && l.p < 0.05;
      const cls = l.ref ? 'cas-ref' : (sig ? (l.aj > 1 ? 'cas-sig-bad' : 'cas-sig-good') : '');
      return `<tr class="${cls}">
        <td>${esc(l.var)}</td>
        <td>${esc(l.cat)}${l.ref ? ' <span class="pill trad">Ref.</span>' : ''}</td>
        <td class="value">${fmtInt(l.n)}</td>
        <td class="value">${fmt(l.prev, 1)}%</td>
        <td class="value">${l.ref ? '1,00' : fmt(l.bruto, 2)}</td>
        <td>${l.ref ? '' : miniForest(l.aj, l.lo, l.hi, minV, maxV)}</td>
        <td class="value"><strong>${l.ref ? '1,00' : fmt(l.aj, 2)}</strong></td>
        <td class="value">${l.ref ? '—' : `${fmt(l.lo, 2)}–${fmt(l.hi, 2)}`}</td>
        <td class="value">${l.ref ? '—' : fmtP(l.p)}</td>
      </tr>`;
    }).join('')}</tbody></table>`;
  }

  function renderStsTable() {
    const wrap = q('#cas-sts-table');
    if (!wrap || !D) return;
    const cols = [
      ['territorio', 'STS / Território', false],
      ['crs', 'CRS', false],
      ['oss', 'OSS (RAST)', false],
      ['ipvs_alta_pct', 'IPVS 5+6 (%)', true],
      ['esf_pct', 'ESF (%)', true],
      ['ubs_esf_pura_pct', 'UBS ESF pura (%)', true],
      ['tdsg', 'TDSG', true],
      ['tri1_pct', '1º tri (%)', true],
      ['parceiro_pct', 'Parceiro (%)', true],
      ['trat_adeq_pct', 'Prescr. adeq. (%)', true],
      ['tisc', 'TISC', true],
      ['sc_sg_pct', 'SC/SG (%)', true],
    ];
    let rows = D.sts2025.filter(r => r.nivel === 'sts');
    const mun = D.sts2025.find(r => r.nivel === 'municipio');
    if (state.stsFiltro === 'norte') rows = rows.filter(r => r.crs === 'NORTE');
    else if (state.stsFiltro === 'outras') rows = rows.filter(r => r.crs !== 'NORTE');

    const k = state.stsSort;
    const mult = state.stsDir === 'asc' ? 1 : -1;
    rows.sort((a, b) => {
      if (typeof a[k] === 'string') return mult * a[k].localeCompare(b[k], 'pt-BR');
      return mult * ((a[k] ?? -Infinity) - (b[k] ?? -Infinity));
    });
    if (mun) rows.push(mun);

    wrap.innerHTML = `<table><thead><tr>${cols.map(([key, lbl, isNum]) => {
      const sorted = state.stsSort === key ? (state.stsDir === 'asc' ? 'ascending' : 'descending') : 'none';
      return `<th scope="col" class="${isNum ? 'num' : ''}" aria-sort="${sorted}"><button type="button" data-sort="${key}">${esc(lbl)}</button></th>`;
    }).join('')}</tr></thead><tbody>${rows.map(r => {
      const cls = r.nivel === 'municipio' ? 'cas-mun-row' : (r.crs === 'NORTE' ? 'norte' : '');
      return `<tr class="${cls}">
        <td>${esc(r.territorio)}</td>
        <td>${esc(r.crs)}</td>
        <td title="${esc(r.contrato || '')}">${esc(r.oss || '—')}</td>
        <td class="value">${fmt(r.ipvs_alta_pct, 1)}%</td>
        <td class="value">${fmt(r.esf_pct, 1)}%</td>
        <td class="value">${fmt(r.ubs_esf_pura_pct, 1)}%</td>
        <td class="value">${fmt(r.tdsg, 1)}</td>
        <td class="value">${fmt(r.tri1_pct, 1)}%</td>
        <td class="value"><strong>${fmt(r.parceiro_pct, 1)}%</strong></td>
        <td class="value">${fmt(r.trat_adeq_pct, 1)}%</td>
        <td class="value"><strong>${fmt(r.tisc, 1)}</strong></td>
        <td class="value">${fmt(r.sc_sg_pct, 1)}%</td>
      </tr>`;
    }).join('')}</tbody></table>`;

    wrap.querySelectorAll('th button').forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.sort;
        if (state.stsSort === key) state.stsDir = state.stsDir === 'desc' ? 'asc' : 'desc';
        else { state.stsSort = key; state.stsDir = (key === 'territorio' || key === 'crs' || key === 'oss') ? 'asc' : 'desc'; }
        renderStsTable();
      });
    });
  }

  function wireControls() {
    document.querySelectorAll('#cas-e3-ctrl button').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = btn.dataset.tipo, v = btn.dataset.valor;
        if (t === 'est') state.e3Est = v;
        if (t === 'amostra') state.e3Amostra = v;
        if (t === 'desfecho') state.e3Desfecho = v;
        if (t === 'spec') state.e3Spec = v;
        btn.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        renderE3();
      });
    });
    document.querySelectorAll('#cas-e2-ctrl button').forEach(btn => {
      btn.addEventListener('click', () => {
        state.e2Est = btn.dataset.valor;
        btn.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        renderE2();
      });
    });
    const sel = q('#cas-e4-select');
    if (sel && D) {
      sel.innerHTML = D.etapa4.map(m => `<option value="${esc(m.id)}">${esc(m.titulo)}</option>`).join('');
      sel.value = state.e4Id;
      sel.addEventListener('change', () => { state.e4Id = sel.value; renderE4(); });
    }
    document.querySelectorAll('#cas-sts-ctrl button').forEach(btn => {
      btn.addEventListener('click', () => {
        state.stsFiltro = btn.dataset.valor;
        btn.parentElement.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
        renderStsTable();
      });
    });
  }

  if (!q('#cascata')) return;
  fetch('cascata.json', { cache: 'no-store' })
    .then(r => { if (!r.ok) throw new Error('Falha ao carregar cascata.json'); return r.json(); })
    .then(json => {
      D = json;
      wireControls();
      renderVdrl();
      renderTempoObj();
      renderFiguras();
      renderE3();
      renderRobustez();
      renderSensExt();
      renderE2();
      renderE4();
      renderStsTable();
    })
    .catch(() => {
      const el = q('#cas-e3-table');
      if (el) el.innerHTML = '<p class="notice">Não foi possível carregar <code>cascata.json</code>. Sirva a pasta <code>dist/</code> via servidor HTTP local ou Vercel.</p>';
    });
})();
