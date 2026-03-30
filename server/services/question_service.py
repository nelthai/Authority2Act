import json
import os
from functools import lru_cache

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "data")


@lru_cache(maxsize=1)
def load_questions() -> list[dict]:
    with open(os.path.join(DATA_DIR, "questions.json"), "r") as f:
        return json.load(f)


def get_questions_for_products(product_ids: list[str]) -> list[dict]:
    """Return questions that have at least one overlapping product, or no products (universal)."""
    questions = load_questions()
    result = []
    product_set = set(product_ids)
    for q in questions:
        q_products = set(q.get("products", []))
        if len(q_products) == 0 or q_products & product_set:
            result.append(q)
    return result


PRODUCT_CATALOG = [
    {"id": "entra", "name": "Microsoft Entra ID"},
    {"id": "mde", "name": "Microsoft Defender for Endpoint"},
    {"id": "o365", "name": "Microsoft Office 365"},
    {"id": "okta", "name": "Okta"},
    {"id": "crowdstrike", "name": "CrowdStrike Falcon"},
    {"id": "sentinelone", "name": "SentinelOne"},
]
