from __future__ import annotations

import json
from pathlib import Path

from phenorx.data.knowledge_base_loader import load_knowledge_base
from phenorx.engine.genotype_parser import genotype_to_activity
from phenorx.engine.pipeline import run_pipeline, load_default_allele_map


ROOT = Path(__file__).resolve().parents[1]
KB_PATH = ROOT / "data" / "knowledge_base.json"
PATIENTS_PATH = ROOT / "data" / "demo_patients.json"
PROCESSED_DIR = ROOT / "data" / "processed"


def main() -> None:
    knowledge_base = load_knowledge_base(KB_PATH)
    allele_function_map = load_default_allele_map(PROCESSED_DIR)

    patients = json.loads(PATIENTS_PATH.read_text(encoding="utf-8"))
    outputs = []

    for patient in patients:
        out = run_pipeline(
            patient,
            knowledge_base=knowledge_base,
            allele_function_map=allele_function_map,
        )
        outputs.append(out)

    print(json.dumps(outputs, indent=2))


if __name__ == "__main__":
    main()

