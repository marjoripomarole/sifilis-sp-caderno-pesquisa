#!/usr/bin/env python3
"""
Gera dist/cascata.json e copia as 4 figuras (PNG + SVG) para dist/figuras/
para a aba 06 (Cascata & Modelos · IPVS 2022) do Caderno de Pesquisa.

Execução (a partir da pasta 'Site caderno de pesquisa'):
  python3 scripts/build_cascata.py
"""

from __future__ import annotations

import csv
import json
import shutil
import unicodedata
from pathlib import Path

SITE_DIR = Path(__file__).resolve().parents[1]
ROOT = SITE_DIR.parent
DIST = SITE_DIR / "dist"
BOL_DIR = ROOT / "Boletim Sífilis 2026 — STS até 2025 — 12 nov 2026"
SIN_DIR = ROOT / "Análise SINAN individual 2018–2024 — 07 dez 2026"
ECO_DIR = ROOT / "Análise ecológica STS 2018–2025 — 07 dez 2026"


def read_csv(path: Path) -> list[dict]:
    with path.open(encoding="utf-8-sig") as fh:
        return list(csv.DictReader(fh))


def norm_key(s: str) -> str:
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode("ascii")
    s = " ".join(s.upper().replace("-", " ").replace("'", " ").replace(" /", "/").replace("/ ", "/").split())
    return {
        "FREGUESIA DO O/BRASILANDIA": "FREGUESIA/BRASILANDIA",
        "MOOCA/ARICANDUVA/FORMOSA/CARRAO": "MOOCA/ARICANDUVA",
        "MUNICIPIO DE SAO PAULO": "MUNICIPIO",
    }.get(s, s)


def fnum(v: str) -> float | None:
    s = (v or "").strip()
    if not s:
        return None
    try:
        return float(s)
    except ValueError:
        return None


def main() -> None:
    sin_meta = json.loads((SIN_DIR / "resumo_execucao.json").read_text(encoding="utf-8"))
    eco_meta = json.loads((ECO_DIR / "resumo_execucao.json").read_text(encoding="utf-8"))

    # IPVS 2022 + OSS + Seade NV 2025 lookup
    ipvs_rows = read_csv(ECO_DIR / "sts_ipvs_2022.csv")
    ipvs_map = {norm_key(r["sts_2026"]): r for r in ipvs_rows}
    oss_rows = read_csv(ECO_DIR / "sts_oss_contratos_2026.csv")
    oss_map = {norm_key(r["territorio"]): r for r in oss_rows}

    # 26 STS + Município em 2025 com IPVS 2022 e OSS (RAST)
    s25_raw = read_csv(BOL_DIR / "sts_indicadores_cuidado_2025.csv")
    sts_table = []
    for r in s25_raw:
        if r["nivel"] not in {"sts", "municipio"}:
            continue
        k = norm_key(r["territorio"])
        ip = ipvs_map[k]
        osr = oss_map.get(k, {})
        sts_table.append({
            "territorio": r["territorio"],
            "nivel": r["nivel"],
            "crs": r["crs_2026"] if r["nivel"] == "sts" else "MUNICÍPIO",
            "oss": osr.get("oss", "—") if r["nivel"] == "sts" else "10 OSS (22 contratos)",
            "contrato": osr.get("contrato_rast", ""),
            "pop_2022": int(float(r["populacao_censo2022"])),
            "nv_2025": int(round(float(r["nv_estimados_2025"]))),
            "nv_seade_2025": int(round(float(osr["nv_seade_2025"]))) if osr.get("nv_seade_2025") else None,
            "pct_mae_ge30": fnum(osr.get("pct_mae_ge30_2025", "")),
            "natalidade": fnum(r["natalidade_1000hab_2025"]),
            "ipvs_alta_pct": fnum(ip["ipvs_alta_muito_alta_pct"]),
            "ipvs_g1_pct": fnum(ip["g1_baixissima_pct"]),
            "ipvs_escore": fnum(ip["ipvs_escore_medio_1a6"]),
            "esf_pct": fnum(r["cobertura_esf_dez2025"]),
            "ubs_total": int(float(r["ubs_set2026"])),
            "ubs_esf_pura_pct": fnum(r["pct_ubs_esf_pura_set2026"]),
            "tdsa": fnum(r["sa_td_2025"]),
            "sg_casos": int(float(r["sg_casos_2025"])),
            "tdsg": fnum(r["sg_tdsg_2025"]),
            "tri1_pct": fnum(r["sg_tri1_pct_2025"]),
            "parceiro_pct": fnum(r["sg_parceiro_tratado_pct_2025"]),
            "trat_adeq_pct": fnum(r["sg_trat_adequado_pct_2025"]),
            "sc_casos": int(float(r["sc_casos_2025"])),
            "tisc": fnum(r["sc_tisc_2025"]),
            "sc_sg_pct": fnum(r["ttv_casos_sc_div_sg_pct_2025"]),
        })

    # Etapa 2 (painel longitudinal)
    e2_keep = [
        "E2_M5_TDSG_26STS_2018_2025",
        "E2_S2_TDSG_23STS_2018_2025",
        "E2_S8_TDSG_26STS_2015_2025",
        "E2_M1_TISC_26STS_2018_2025_bruto",
        "E2_M2_TISC_26STS_2018_2025_ajTDSG",
        "E2_M3_TISC_26STS_2018_2025_ajLogTDSG",
        "E2_M4_TISC_26STS_2018_2025_lag1",
        "E2_S1_TISC_23STS_2018_2025_ajTDSG",
        "E2_S4_TISC_26STS_semPandemia",
        "E2_S5_TISC_26STS_2015_2025_ajTDSG",
        "E2_M6_SCSG_26STS_2018_2025",
        "E2_S3_SCSG_23STS_2018_2025",
        "E2_S10_TISC_26STS_2018_2025_ESFxIPVS",
    ]
    e2_rows = []
    for r in read_csv(ECO_DIR / "etapa2_painel_sts_modelos.csv"):
        if r["modelo_id"] in e2_keep and "esf" in r["termo"]:
            e2_rows.append({
                "id": r["modelo_id"],
                "desc": r["descricao"],
                "est": r["estimador"],
                "termo": r["rotulo_termo"],
                "n_obs": int(r["n_obs"]),
                "n_sts": int(r["n_sts"]),
                "rti": fnum(r["rti"]),
                "lo": fnum(r["rti_ic95_inf"]),
                "hi": fnum(r["rti_ic95_sup"]),
                "var_pct": fnum(r["var_pct"]),
                "p": fnum(r["p_valor"]),
                "disp": fnum(r["pearson_chi2_df"]),
                "alpha": fnum(r["nb2_alpha_mle"]),
            })

    # Etapa 3 (corte transversal 2025: NB2_HC3_t [principal] e NB2_HC1 [referência])
    e3_rows = []
    for r in read_csv(ECO_DIR / "etapa3_sts_2025_modelos_nb_poisson.csv"):
        if r["estimador"] not in {"NB2_HC3_t", "NB2_HC1"}:
            continue
        e3_rows.append({
            "est": r["estimador"],
            "amostra": "26" if r["amostra"].startswith("26") else "23",
            "df_t": int(r["df_t"]) if r.get("df_t") else None,
            "desfecho": "tisc" if r["desfecho"].startswith("TISC") else "scsg",
            "pred": r["preditor"],
            "rotulo": r["rotulo_preditor"],
            "escala": r["escala"],
            "spec": r["especificacao"],
            "controles": r["controles"],
            "rti": fnum(r["rti"]),
            "lo": fnum(r["rti_ic95_inf"]),
            "hi": fnum(r["rti_ic95_sup"]),
            "var_pct": fnum(r["var_pct"]),
            "p": fnum(r["p_valor"]),
            "p_hc1_z": fnum(r.get("p_valor_hc1_z", "")),
            "max_hat": fnum(r.get("max_hat", "")),
            "alpha": fnum(r["nb2_alpha_mle"]),
        })

    # Robustez Etapa 3 (M6 + conjunto)
    rob_e3 = []
    for r in read_csv(ECO_DIR / "etapa3_sts_2025_robustez_inferencia.csv"):
        rob_e3.append({
            "modelo": r["modelo"],
            "rotulo": r["rotulo"],
            "escala": r["escala"],
            "rti": fnum(r["nb2_rti"]),
            "lo": fnum(r["ic95_hc3_t_inf"]),
            "hi": fnum(r["ic95_hc3_t_sup"]),
            "max_hat": fnum(r["max_hat"]),
            "p_hc1_z": fnum(r["p_hc1_z"]),
            "p_hc3_t": fnum(r["p_hc3_exato_t"]),
            "p_ols_hc3": fnum(r["ols_log_p_hc3_t"]),
            "r_perm": fnum(r["perm_5000_r_parcial"]),
            "p_perm": fnum(r["perm_5000_p"]),
            "crs_fe_rti": fnum(r["crs_fe_rti"]),
            "crs_fe_p_hc1": fnum(r["crs_fe_p_hc1_t"]),
            "crs_fe_p_hc3": fnum(r["crs_fe_p_hc3_t"]),
        })

    # Poder estatístico Etapa 2 (MDE 80%)
    poder_e2 = {
        r["modelo_id"]: {
            "se": fnum(r["se_cluster"]),
            "mde80_z_pct": fnum(r["mde80_z_queda_pct"]),
            "mde80_t_pct": fnum(r["mde80_t_queda_pct"]),
            "incl_089": r["inclui_efeito_089_no_ic95"] == "True",
        }
        for r in read_csv(ECO_DIR / "etapa2_poder_estatistico_esf.csv")
    }

    # Algoritmo reverso / VDRL (SINAN Capital 2018–2025p)
    vdrl_serie = []
    for r in read_csv(SIN_DIR / "etapa1_vdrl_algoritmo_reverso_2015_2025.csv"):
        if int(r["ano"]) < 2018:
            continue
        vdrl_serie.append({
            "ano": r["ano"],
            "sg_n": int(r["sg_n"]),
            "reag_pct": fnum(r["sg_vdrl_reag_pct"]),
            "nr_pct": fnum(r["sg_vdrl_nr_pct"]),
            "nreal_pct": fnum(r["sg_vdrl_nreal_pct"]),
            "ge16_n": int(r["sg_titer_ge16_pow2_n"]),
            "ge16_pct": fnum(r["sg_titer_ge16_pow2_pct"]),
            "nr_pen72_pct": fnum(r["sg_nr_pen72_pct"]),
            "nr_parc_pen72_pct": fnum(r["sg_nr_parc_trat_pen72_pct"]),
            "sc_n": int(r["sc_n"]),
            "raz_bruta": fnum(r["razao_bruta_sc_div_sg_pct"]),
            "raz_ativa": fnum(r["razao_ativa_sc_ge16_div_sg_ge16_pow2_pct"]),
            "rn_nr_pct": fnum(r["sc_vivo_rn_nr_pct"]),
        })

    # Etapa 4 (modelos individuais principais + novas sensibilidades VDRL)
    e4_keep_sg = {
        "SG_M1_parceiro_nao_tratado": "SG · Parceiro não tratado (TRATPARC = Não vs. Sim)",
        "SG_M1_sens_vdrl_ge16": "SG · Parceiro não tratado — SÓ VDRL ≥ 1:16 (ativa alto título)",
        "SG_M1_sens_aj_vdrl": "SG · Parceiro não tratado — ajustado por faixa de VDRL",
        "SG_M2_diag_apos_1tri": "SG · Diagnóstico após 1º trimestre (2º/3º vs. 1º tri)",
    }
    e4_keep_sc = {
        "SC_M1_diag_tardio_com_prenatal": "SC · Diag. materno tardio entre mães c/ pré-natal",
        "SC_M2A_desfecho_grave_sociodemo": "SC · Desfecho grave — Modelo A (sociodemográfico)",
        "SC_M2_aborto_vs_vivo": "SC · Aborto por sífilis vs. nascido vivo",
        "SC_M2_aborto_sens_vdrl_ge16": "SC · Aborto vs. vivo — SÓ mãe VDRL ≥ 1:16 (alto título)",
        "SC_M2_natimorto_obito_modeloB": "SC · Natimorto ou óbito por SC vs. vivo (Modelo B)",
        "SC_M3_rn_sem_tratamento_poisson": "SC · RN vivo sem tratamento (Poisson robusta)",
        "SC_M3_rn_sem_trat_aj_vdrl": "SC · RN vivo sem tratamento — ajustado por VDRL (RN e mãe)",
        "SC_M4_rn_sem_liquor": "SC · RN vivo sem VDRL no líquor",
    }
    var_labels = {
        "faixa_etaria": "Faixa etária",
        "idade_agr": "Faixa etária",
        "raca": "Raça/cor",
        "raca_agr": "Raça/cor",
        "escol": "Escolaridade",
        "trimestre": "Trimestre diag.",
        "clinica": "Classificação",
        "vdrl_cat": "Faixa VDRL",
        "rn_vdrl_cat": "VDRL do RN",
        "mae_vdrl_cat": "VDRL materno parto",
        "prenatal": "Pré-natal",
        "diagmae": "Momento diag.",
        "diagmae_agr": "Momento diag.",
        "ano_diag": "Ano diag.",
    }
    e4_models = {}
    for fn, keep in [
        (SIN_DIR / "etapa4a_modelos_sg_2018_2024.csv", e4_keep_sg),
        (SIN_DIR / "etapa4b_modelos_sc_2018_2024.csv", e4_keep_sc),
    ]:
        for r in read_csv(fn):
            mid = r["modelo_id"]
            if mid not in keep:
                continue
            bucket = e4_models.setdefault(mid, {
                "id": mid,
                "titulo": keep[mid],
                "n": int(r["n_modelo"]),
                "eventos": int(r["eventos_modelo"]),
                "prev_pct": fnum(r["prevalencia_modelo_pct"]),
                "medida": r["medida"],
                "linhas": [],
            })
            bucket["linhas"].append({
                "var": var_labels.get(r["variavel"], r["variavel"]),
                "cat": r["categoria"],
                "n": int(r["n_cat"]),
                "prev": fnum(r["prevalencia_cat_pct"]),
                "ref": r["referencia"] == "Sim",
                "bruto": fnum(r["bruto_est"]),
                "aj": fnum(r["ajust_est"]),
                "lo": fnum(r["ajust_ic95_inf"]),
                "hi": fnum(r["ajust_ic95_sup"]),
                "p": fnum(r["ajust_p"]),
            })

    # Motivos parceiro não tratado (TPMOTPARC)
    motivos = []
    for r in read_csv(SIN_DIR / "etapa1_descritiva_sg_2018_2024.csv"):
        if "TPMOTPARC" in r["variavel"]:
            motivos.append({
                "cat": r["categoria"],
                "n": int(r["n"]),
                "pct": fnum(r["pct"]),
            })

    # Tempo de tratamento materno (DT_DIAG - TRA_DT) & prova objetiva de SC
    sc_tempo_obj = []
    for r in read_csv(SIN_DIR / "etapa1_sc_tratamento_tempo_e_prova_objetiva_2018_2025.csv"):
        sc_tempo_obj.append({
            "periodo": r["periodo"],
            "nv_n": int(r["sc_vivos_n"]),
            "v4x_pct": fnum(r["obj_rn_ge4x_mae_pct"]),
            "liq_pct": fnum(r["obj_liquor_alt_ou_reag_pct"]),
            "rx_pct": fnum(r["obj_rx_alt_pct"]),
            "obj_estrita_pct": fnum(r["obj_qualquer_estrita_pct"]),
            "sem_obj_pct": fnum(r["sem_prova_objetiva_com_icteri_pct"]),
            "pn_val_n": int(r["nv_diag_pn_data_valida_0_300d_n"]),
            "lt30_pct": fnum(r["trat_lt30d_pct"]),
            "ge90_pct": fnum(r["trat_ge90d_pct"]),
            "tri1_t_pct": fnum(r["trat_150_300d_1tri_pct"]),
            "ge90_h_pct": fnum(r["trat_ge90d_mae_vdrl_ge16_pct"]),
            "tri1_inad_pct": fnum(r["trat_150_300d_inadequado_pct"]),
        })

    # Validação externa Seade 2025 + proxies saúde suplementar + OSS
    sens_ext = []
    for r in read_csv(ECO_DIR / "etapa3_sts_2025_sens_seade_e_oss.csv"):
        sens_ext.append({
            "spec": r["especificacao"],
            "df_t": int(r["df_t"]),
            "max_hat": fnum(r["max_hat"]),
            "rti": fnum(r["rti"]),
            "lo": fnum(r["ic95_hc3_t_inf"]),
            "hi": fnum(r["ic95_hc3_t_sup"]),
            "p_hc3": fnum(r["p_hc3_t"]),
            "p_hc1": fnum(r["p_hc1_z"]),
        })

    payload = {
        "updatedAt": "2026-12-12",
        "resumo": {
            "sg_n_2018_2024": sin_meta["sg_total_2018_2024_dt_diag"],
            "sc_n_2018_2024": sin_meta["sc_total_2018_2024_dt_diag"],
            "ipvs_correlacoes": eco_meta["ipvs_correlacoes_26sts"],
            "ipvs_fonte": eco_meta["ipvs_fonte"],
            "n_modelos_sinan": sin_meta["n_modelos_ajustados"],
            "n_specs_etapa2": eco_meta["etapa2_n_modelos"],
            "n_ajustes_etapa3": eco_meta["etapa3_n_linhas_modelos"],
            "esf_delta": eco_meta.get("etapa2_esf_delta_2018_2025", {}),
            "seade_nv_2025": eco_meta.get("etapa3_seade_nv_2025_validacao", {}),
            "oss_resumo": eco_meta.get("etapa3_oss_resumo", {}),
        },
        "sts2025": sts_table,
        "vdrl_serie": vdrl_serie,
        "sc_tempo_obj": sc_tempo_obj,
        "etapa2": e2_rows,
        "poder_e2": poder_e2,
        "etapa3": e3_rows,
        "robustez_e3": rob_e3,
        "sens_seade_oss": sens_ext,
        "etapa4": list(e4_models.values()),
        "motivos_parceiro": motivos,
        "figuras": [
            {
                "id": "fig5",
                "num": "Figura 5",
                "titulo": "Resultado do VDRL em gestantes e razão SC/SG por título (SINAN, 2015–2024)",
                "legenda": "SG total sobe +38,2% (2021–2024), enquanto as notificações com VDRL ≥ 1:16 caem −18,3% e as com VDRL não reagente vão a 21,8% (23,7% em 2025p). A razão SC(≥1:16)/SG(≥1:16) fica em 16–17% desde 2021, mas depende do corte: cai com ≥ 1:8 e sobe com ≥ 1:64.",
                "png": "figuras/fig5_algoritmo_reverso_vdrl_sp_2015_2025.png",
                "svg": "figuras/fig5_algoritmo_reverso_vdrl_sp_2015_2025.svg",
            },
            {
                "id": "fig1",
                "num": "Figura 1",
                "titulo": "Paradoxo da cascata de cuidado (2015–2025)",
                "legenda": "Diagnóstico no 1º trimestre (43,2% → 76,9%) e prescrição adequada (85,3% → 99,1%, incluindo 99,2% de 7,2M UI em VDRL NR) sobem, enquanto parceiro tratado cai (54,3% → 39,0%). Em SC, nascidos vivos caíram ~42% com abortos estáveis (134 → 133).",
                "png": "figuras/fig1_paradoxo_cascata_sp_2015_2025.png",
                "svg": "figuras/fig1_paradoxo_cascata_sp_2015_2025.svg",
            },
            {
                "id": "fig2",
                "num": "Figura 2",
                "titulo": "Motivos oficiais de não tratamento da parceria (2018–2024)",
                "legenda": "TPMOTPARC entre 23.676 gestantes com parceiro não tratado no SINAN Capital: 39,1% sem contato, 34,7% lacuna de registro/seguimento (em branco caiu de 10,1% para 3,8%), 22,6% falhas de convocação/adesão ('convocado não compareceu' dobrou) e 3,7% sorologia NR.",
                "png": "figuras/fig2_motivos_parceiro_nao_tratado_2018_2024.png",
                "svg": "figuras/fig2_motivos_parceiro_nao_tratado_2018_2024.svg",
            },
            {
                "id": "fig3",
                "num": "Figura 3",
                "titulo": "Forest plots dos modelos individuais (SINAN 2018–2024)",
                "legenda": "Razões de Prevalência ajustadas (Poisson robusta HC1, IC 95%) em SG e SC, sem usar TRA_ESQUEM como preditor. Consulte no seletor da Etapa 4 as novas sensibilidades estratificadas/ajustadas por título de VDRL.",
                "png": "figuras/fig3_forest_plots_sinan_2018_2024.png",
                "svg": "figuras/fig3_forest_plots_sinan_2018_2024.svg",
            },
            {
                "id": "fig4",
                "num": "Figura 4",
                "titulo": "26 STS em 2025: estrutura vs. processo (NB2 HC3 exato + IPVS 2022)",
                "legenda": "Dispersão ESF × parceiro tratado (ρ = +0,056; p = 0,78), parceiro tratado × TISC com curva NB2 (HC3 exato, t: p = 0,039 bruto; p = 0,049 aj. TDSG+IPVS) e forest plot NB2 HC3 exato (1º tri: p = 0,079, não significativo).",
                "png": "figuras/fig4_sts_2025_cuidado_x_tisc.png",
                "svg": "figuras/fig4_sts_2025_cuidado_x_tisc.svg",
            },
        ],
    }

    (DIST / "cascata.json").write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    # Copiar figuras PNG e SVG para dist/figuras/
    fig_dest = DIST / "figuras"
    fig_dest.mkdir(parents=True, exist_ok=True)
    copied = []
    for p in sorted((ECO_DIR / "figuras").iterdir()):
        if p.suffix.lower() in {".png", ".svg"}:
            shutil.copy2(p, fig_dest / p.name)
            copied.append(p.name)

    print(f"OK — dist/cascata.json ({(DIST / 'cascata.json').stat().st_size} bytes) | {len(copied)} figuras copiadas.")


if __name__ == "__main__":
    main()
