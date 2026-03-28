from __future__ import annotations

from pathlib import Path
import json
from typing import Any, Dict, Optional

from .genotype_parser import genotype_to_activity
from .pass1_classify import classify_medications
from .pass2_phenoconvert import compute_effective_activity
from .pass3_evaluate import evaluate_drug_risks
from .models import EnzymeEffectiveState, EnzymeBaseline, DrugClassificationCell, InteractionResult
from phenorx.data.knowledge_base_loader import load_knowledge_base


def _cell_to_json(cell: DrugClassificationCell) -> Dict[str, Any]:
    return {
        "role": cell.role,
        "strength": cell.strength,
        "inhibitor_strength": cell.inhibitor_strength,
        "inducer_strength": cell.inducer_strength,
        "substrate_sensitivity": cell.substrate_sensitivity,
        "substrate_type": cell.substrate_type,
        "fm_cyp": cell.fm_cyp,
        "aucr_strong_inhibitor": cell.aucr_strong_inhibitor,
        "therapeutic_window": cell.therapeutic_window,
        "data_source": cell.data_source,
        "alternative_drugs": cell.alternative_drugs,
        "evidence_sources": cell.evidence_sources,
    }


def _enzyme_effective_to_json(state: EnzymeEffectiveState) -> Dict[str, Any]:
    return {
        "baseline_activity_score": state.baseline_activity_score,
        "baseline_phenotype": state.baseline_phenotype,
        "effective_activity_score": state.effective_activity_score,
        "effective_phenotype": state.effective_phenotype,
        "dominant_perpetrator_drug": state.dominant_perpetrator_drug,
        "perpetrator_strength": state.perpetrator_strength,
        "delta": state.delta,
    }


def _interaction_to_json(r: InteractionResult) -> Dict[str, Any]:
    return {
        "drug_name": r.drug_name,
        "enzyme_name": r.enzyme_name,
        "baseline_phenotype": r.baseline_phenotype,
        "effective_phenotype": r.effective_phenotype,
        "perpetrator_drug": r.perpetrator_drug,
        "predicted_aucr": r.predicted_aucr,
        "exposure_classification": r.exposure_classification,
        "clinical_consequence": r.clinical_consequence,
        "risk_level": r.risk_level,
        "alternative_drugs": r.alternative_drugs,
        "evidence_sources": r.evidence_sources,
    }


def run_pipeline(
    patient: Dict[str, Any],
    knowledge_base: Dict[Any, Any],
    *,
    allele_function_map: Optional[Dict[str, Dict[str, float]]] = None,
) -> Dict[str, Any]:
    """
    Orchestrates the three-pass pipeline and returns outputs for:
      1) Enzyme Activity Dashboard
      2) Drug Classification Matrix
      3) Interaction Report
    """
    genotypes = patient.get("genotypes") or {}
    medications = patient.get("medications") or []

    enzyme_baselines = genotype_to_activity(genotypes, allele_function_map=allele_function_map)
    drug_matrix = classify_medications(medications, knowledge_base)
    effective_enzymes = compute_effective_activity(enzyme_baselines, drug_matrix)
    interactions = evaluate_drug_risks(
        drug_matrix=drug_matrix, effective_enzymes=effective_enzymes, enzyme_baselines=enzyme_baselines
    )

    enzyme_dashboard = {enzyme: _enzyme_effective_to_json(state) for enzyme, state in effective_enzymes.items()}
    drug_matrix_json: Dict[str, Any] = {}
    for drug_name, enzyme_map in drug_matrix.items():
        drug_matrix_json[drug_name] = {enzyme: _cell_to_json(cell) for enzyme, cell in enzyme_map.items()}

    interactions_json = [_interaction_to_json(r) for r in interactions]

    return {
        "patient_id": patient.get("patient_id"),
        "enzyme_dashboard": enzyme_dashboard,
        "drug_matrix": drug_matrix_json,
        "interactions": interactions_json,
    }


def load_default_allele_map(processed_dir: str | Path) -> Optional[Dict[str, Dict[str, float]]]:
    p = Path(processed_dir)
    # expected: data/processed/cpic_allele_function_map.json
    map_path = p / "cpic_allele_function_map.json"
    if not map_path.exists():
        return None
    return json.loads(map_path.read_text(encoding="utf-8"))


def load_default_knowledge_base(repo_root: str | Path) -> Dict[Any, Any]:
    kb_path = Path(repo_root) / "data" / "knowledge_base.json"
    return load_knowledge_base(kb_path)

