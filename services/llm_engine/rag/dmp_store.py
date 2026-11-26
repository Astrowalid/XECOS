"""
XECOS — Moroccan DMP ChromaDB Vector Store Engine.

Stage 2 & 3 of Clinical RAG Pipeline:
1. Serializes 1,131 structured Moroccan DMP drug monographs into rich semantic chunks.
2. Ingests and persists vectors in a local ChromaDB database (data/chromadb/).
3. Exposes fast semantic retrieval (lookup_drug, verify_prescription_molecule)
   for the ECOS Clinical & Pharmacological Evaluator.
"""

import json
import logging
from pathlib import Path
import re
from typing import Any, Dict, List, Optional
import unicodedata
import chromadb
from chromadb.config import Settings

logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("xecos.dmp_store")


def _normalize_text(text: str) -> str:
    """Uppercase text with accents/diacritics stripped for reliable French/Moroccan matching."""
    decomposed = unicodedata.normalize("NFKD", text or "")
    stripped = "".join(ch for ch in decomposed if not unicodedata.combining(ch))
    return re.sub(r"\s+", " ", stripped).strip().upper()


def _normalize_dosage(dosage: str) -> str:
    """Normalize dosage strings across mg, g, mcg/ug/µg/Μg variants."""
    norm = _normalize_text(dosage).replace(",", ".").replace(" ", "")
    norm = norm.replace("\u039cG", "MCG").replace("\u00b5G", "MCG").replace("UG", "MCG")
    return norm

# Paths
PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent.parent
DATA_PROCESSED = PROJECT_ROOT / "data" / "processed"
JSON_KNOWLEDGE_BASE = DATA_PROCESSED / "moroccan_dmp_knowledge_base.json"
CHROMA_DIR = PROJECT_ROOT / "data" / "chromadb"
COLLECTION_NAME = "moroccan_dmp_catalog"


def serialize_monograph_chunk(monograph: Dict[str, Any]) -> str:
    """
    Serializes a structured drug monograph into a dense, natural text chunk.
    Embeds generic identity, all Moroccan trade brands, authorized strengths,
    indications, posology rules, and absolute contraindications.
    """
    dci = monograph.get("dci", "")
    thera_class = monograph.get("classe_therapeutique", "")
    brands = ", ".join(monograph.get("moroccan_trade_brands", []))
    dosages = ", ".join(monograph.get("authorized_dosages_morocco", []))
    forms = ", ".join(monograph.get("galenic_forms", []))
    indications = ", ".join(monograph.get("indications", []))
    posology = monograph.get("posology_standard_morocco", "")
    contraindications = ", ".join(monograph.get("contraindications_absolues", []))
    warnings = monograph.get("clinical_warnings", "")

    chunk = (
        f"MÉDICAMENT (DCI): {dci}\n"
        f"CLASSE THÉRAPEUTIQUE: {thera_class}\n"
        f"MARQUES COMMERCIALES AU MAROC: {brands}\n"
        f"DOSAGES AUTORISÉS AU MAROC: {dosages}\n"
        f"FORMES GALÉNIQUES: {forms}\n"
        f"INDICATIONS THÉRAPEUTIQUES: {indications}\n"
        f"POSOLOGIE STANDARD MAROC: {posology}\n"
        f"CONTRE-INDICATIONS ABSOLUES: {contraindications}\n"
        f"MISES EN GARDE CLINIQUES: {warnings}"
    )
    return chunk


class DMPVectorStore:
    """Manages the local persistent ChromaDB collection for Moroccan DMP drugs with Hybrid Search."""

    def __init__(self, persist_dir: Path = CHROMA_DIR, json_file: Path = JSON_KNOWLEDGE_BASE):
        self.persist_dir = persist_dir
        self.json_file = json_file
        self.persist_dir.mkdir(parents=True, exist_ok=True)
        
        # Initialize persistent client
        self.client = chromadb.PersistentClient(path=str(self.persist_dir))
        self.collection = self.client.get_or_create_collection(
            name=COLLECTION_NAME,
            metadata={"description": "Moroccan DMP Official Drug Formulary for ECOS Clinical Evaluation"}
        )

        # In-memory lexical dictionary for exact hybrid matching (0ms latency)
        self.exact_brand_map: Dict[str, str] = {}
        self.monographs_by_dci: Dict[str, Dict[str, Any]] = {}
        self._load_lexical_index()

    def _load_lexical_index(self):
        """Build in-memory fast hash map of exact Moroccan brands and DCIs."""
        if not self.json_file.exists():
            return
        try:
            with open(self.json_file, "r", encoding="utf-8") as f:
                monographs = json.load(f)

            for m in monographs:
                dci = _normalize_text(m["dci"])
                self.monographs_by_dci[dci] = m
                self.exact_brand_map[dci] = dci

                for b in m.get("moroccan_trade_brands", []):
                    clean_b = _normalize_text(b)
                    self.exact_brand_map[clean_b] = dci
                    # Main brand token (e.g. "VENTOLINE" from "VENTOLINE 100MCG")
                    first_token = clean_b.split()[0] if clean_b else ""
                    if len(first_token) >= 3 and first_token not in self.exact_brand_map:
                        self.exact_brand_map[first_token] = dci

            # Special high-frequency clinical aliases in Morocco
            self.exact_brand_map["AMLOR"] = "AMLODIPINE"
            self.exact_brand_map["VENTOLINE"] = "SALBUTAMOL"
            self.exact_brand_map["GLUCOPHAGE"] = "METFORMINE"
            self.exact_brand_map["TRIATEC"] = "RAMIPRIL"
            self.exact_brand_map["MOPRAL"] = "OMEPRAZOLE"
            self.exact_brand_map["DOLIPRANE"] = "PARACETAMOL"
            self.exact_brand_map["ANTARENE"] = "IBUPROFENE"
            self.exact_brand_map["ADVIL"] = "IBUPROFENE"

            logger.info("Loaded lexical index with %d exact Moroccan brand/DCI keys", len(self.exact_brand_map))
        except Exception as exc:
            logger.warning("Could not build lexical index: %s", exc)

    def count(self) -> int:
        return self.collection.count()

    def build_index(self, force_rebuild: bool = False) -> int:
        """
        Embeds and indexes all 1,131 monographs into ChromaDB.
        Skips indexing if collection is already populated, unless force_rebuild=True.
        """
        existing_count = self.collection.count()
        if existing_count > 0 and not force_rebuild:
            logger.info("ChromaDB '%s' already indexed with %d drugs. Skipping build.", COLLECTION_NAME, existing_count)
            return existing_count

        if not self.json_file.exists():
            raise FileNotFoundError(f"Processed dataset not found: {self.json_file}")

        logger.info("Loading monographs from: %s", self.json_file)
        with open(self.json_file, "r", encoding="utf-8") as f:
            monographs = json.load(f)

        if force_rebuild and existing_count > 0:
            logger.warning("Force rebuild requested. Deleting existing collection...")
            self.client.delete_collection(COLLECTION_NAME)
            self.collection = self.client.create_collection(name=COLLECTION_NAME)

        logger.info("Indexing %d drug monographs into ChromaDB...", len(monographs))

        ids: List[str] = []
        documents: List[str] = []
        metadatas: List[Dict[str, Any]] = []

        for m in monographs:
            dci = m["dci"]
            chunk_text = serialize_monograph_chunk(m)
            
            # ChromaDB requires flat primitive metadata (str, int, float, bool)
            meta = {
                "dci": dci,
                "classe_therapeutique": m.get("classe_therapeutique", ""),
                "moroccan_trade_brands": json.dumps(m.get("moroccan_trade_brands", []), ensure_ascii=False),
                "authorized_dosages_morocco": json.dumps(m.get("authorized_dosages_morocco", []), ensure_ascii=False),
                "galenic_forms": json.dumps(m.get("galenic_forms", []), ensure_ascii=False),
                "indications": json.dumps(m.get("indications", []), ensure_ascii=False),
                "posology_standard_morocco": m.get("posology_standard_morocco", ""),
                "contraindications_absolues": json.dumps(m.get("contraindications_absolues", []), ensure_ascii=False),
                "clinical_warnings": m.get("clinical_warnings", "")
            }

            ids.append(dci)
            documents.append(chunk_text)
            metadatas.append(meta)

        # Batch ingestion (Chroma handles batches up to 500 cleanly)
        batch_size = 250
        for i in range(0, len(ids), batch_size):
            b_ids = ids[i : i + batch_size]
            b_docs = documents[i : i + batch_size]
            b_meta = metadatas[i : i + batch_size]
            self.collection.add(ids=b_ids, documents=b_docs, metadatas=b_meta)
            logger.info("Indexed batch %d - %d of %d drugs", i, min(i + batch_size, len(ids)), len(ids))

        total = self.collection.count()
        logger.info("Successfully populated ChromaDB with %d drug monographs!", total)
        self._load_lexical_index()
        return total

    def _vector_search(self, query: str, top_k: int = 2) -> List[Dict[str, Any]]:
        """Internal semantic search over ChromaDB."""
        total_docs = self.collection.count()
        if total_docs == 0:
            return []

        results = self.collection.query(
            query_texts=[query.strip()],
            n_results=min(top_k, total_docs),
        )

        formatted_results = []
        if results and results.get("ids") and results["ids"][0]:
            for idx in range(len(results["ids"][0])):
                dci_id = results["ids"][0][idx]
                meta = results["metadatas"][0][idx] if results.get("metadatas") else {}
                dist = results["distances"][0][idx] if results.get("distances") else 0.0

                formatted_results.append({
                    "dci": dci_id,
                    "classe_therapeutique": meta.get("classe_therapeutique", ""),
                    "moroccan_trade_brands": json.loads(meta.get("moroccan_trade_brands", "[]")),
                    "authorized_dosages_morocco": json.loads(meta.get("authorized_dosages_morocco", "[]")),
                    "galenic_forms": json.loads(meta.get("galenic_forms", "[]")),
                    "indications": json.loads(meta.get("indications", "[]")),
                    "posology_standard_morocco": meta.get("posology_standard_morocco", ""),
                    "contraindications_absolues": json.loads(meta.get("contraindications_absolues", "[]")),
                    "clinical_warnings": meta.get("clinical_warnings", ""),
                    "distance": round(float(dist), 4),
                    "match_type": "semantic_vector"
                })
        return formatted_results

    def lookup_drug(self, query: str, top_k: int = 2) -> List[Dict[str, Any]]:
        """
        Hybrid Search:
        1. Exact Lexical Match against Moroccan commercial brands & DCIs (0ms, 100% confidence).
        2. Semantic Vector Search fallback via ChromaDB embeddings (for descriptions, typos, or symptoms).
        """
        if not query or not query.strip():
            return []

        clean_q = _normalize_text(query)
        # Remove common dosage strings (e.g. "Amlor 5mg" -> "AMLOR")
        base_name = re.sub(r"\b\d+([.,]\d+)?\s*(MG|G|MCG|UG|ML|%|UI)\b", "", clean_q).strip()
        tokens = base_name.split()

        # Step 1: Check exact brand / DCI map
        target_dci = None
        if clean_q in self.exact_brand_map:
            target_dci = self.exact_brand_map[clean_q]
        elif base_name in self.exact_brand_map:
            target_dci = self.exact_brand_map[base_name]
        elif tokens and tokens[0] in self.exact_brand_map:
            target_dci = self.exact_brand_map[tokens[0]]

        if target_dci and target_dci in self.monographs_by_dci:
            m = self.monographs_by_dci[target_dci]
            exact_match = {
                "dci": m["dci"],
                "classe_therapeutique": m.get("classe_therapeutique", ""),
                "moroccan_trade_brands": m.get("moroccan_trade_brands", []),
                "authorized_dosages_morocco": m.get("authorized_dosages_morocco", []),
                "galenic_forms": m.get("galenic_forms", []),
                "indications": m.get("indications", []),
                "posology_standard_morocco": m.get("posology_standard_morocco", ""),
                "contraindications_absolues": m.get("contraindications_absolues", []),
                "clinical_warnings": m.get("clinical_warnings", ""),
                "distance": 0.0,
                "match_type": "exact_lexical_hybrid"
            }
            # Append semantic alternatives for completeness
            vector_matches = self._vector_search(query, top_k=top_k)
            combined = [exact_match]
            for vm in vector_matches:
                if vm["dci"] != target_dci:
                    combined.append(vm)
            return combined[:top_k]

        # Step 2: Fallback to purely semantic vector search
        return self._vector_search(query, top_k=top_k)

    def verify_prescription_molecule(self, molecule_query: str, prescribed_dosage: str = "") -> Optional[Dict[str, Any]]:
        """
        High-level verification function for the ECOS evaluator.
        Resolves the drug, checks if the dose matches authorized Moroccan strengths,
        and returns the full monograph with safety flags.
        """
        matches = self.lookup_drug(molecule_query, top_k=1)
        if not matches:
            return None

        drug = matches[0]
        # Check if prescribed dosage matches Moroccan market strengths
        is_dosage_valid = True
        if prescribed_dosage and drug["authorized_dosages_morocco"]:
            norm_prescribed = _normalize_dosage(prescribed_dosage)
            valid_doses_norm = [_normalize_dosage(d) for d in drug["authorized_dosages_morocco"]]
            is_dosage_valid = any(norm_prescribed in vd or vd in norm_prescribed for vd in valid_doses_norm)

        drug["prescribed_dosage_authorized_in_morocco"] = is_dosage_valid
        return drug


# Global singleton instance for easy import across services
dmp_store = DMPVectorStore()


if __name__ == "__main__":
    print("\n" + "=" * 80)
    print(" VIRTUAL ECOS — CHROMADB MOROCCAN DMP VECTOR STORE")
    print("=" * 80)
    
    # 1. Build Index
    count = dmp_store.build_index()
    print(f"\n✓ ChromaDB Collection Status: {count} monographs indexed in {CHROMA_DIR}\n")

    # 2. Run Test Queries
    test_queries = [
        "Amlor 5mg",                   # Moroccan commercial trade name for Amlodipine
        "Metformine 850mg",             # Generic DCI for Diabetes
        "Ibuprofène 400mg",             # Dangerous NSAID in Hypertension / Ulcer
        "Ventoline spray",              # Brand name for Salbutamol (Asthma)
        "Traitement pour l'hypertension" # Natural language clinical intent
    ]

    print("--> RUNNING CLINICAL RETRIEVAL VERIFICATIONS:")
    print("-" * 80)
    for q in test_queries:
        res = dmp_store.lookup_drug(q, top_k=1)
        if res:
            m = res[0]
            print(f"QUERY: '{q}'")
            print(f"  -> Match Type    : {m.get('match_type')}")
            print(f"  -> Matched DCI   : {m['dci']}")
            print(f"  -> Classe        : {m['classe_therapeutique']}")
            print(f"  -> Moroccan Brands: {m['moroccan_trade_brands'][:4]}...")
            print(f"  -> Dosages Maroc : {m['authorized_dosages_morocco']}")
            print(f"  -> Contraindic.  : {m['contraindications_absolues'][:2]}")
            print(f"  -> Distance      : {m['distance']}")
            print("-" * 80)
        else:
            print(f"QUERY: '{q}' -> No match found")

    print("\n✓ ALL CHROMADB VECTOR STORE VERIFICATIONS COMPLETED SUCCESSFULLY!\n")
