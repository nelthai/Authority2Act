import json
import secrets
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from pydantic import BaseModel
from typing import Optional

from server.database import get_session
from server.models import Customer, ATADocument, ATAResponse
from server.services.question_service import load_questions, get_questions_for_products, PRODUCT_CATALOG

router = APIRouter(prefix="/api", tags=["ata"])


class ATACreate(BaseModel):
    customer_id: str
    selected_products: list[str]


class ATAUpdateProducts(BaseModel):
    selected_products: list[str]


class ATAUpdateStatus(BaseModel):
    status: str  # draft | complete | exported


class ResponseUpdate(BaseModel):
    answer: str  # yes | no | conditional | not_applicable
    notification: Optional[str] = None
    applicable_products: Optional[list[str]] = None
    notes: Optional[str] = None


class BulkResponseUpdate(BaseModel):
    responses: list[dict]


def _generate_token() -> str:
    return secrets.token_urlsafe(18)[:24]


@router.get("/products")
def list_products():
    return PRODUCT_CATALOG


@router.get("/questions")
def list_questions(products: Optional[str] = None):
    if products:
        product_ids = [p.strip() for p in products.split(",")]
        return get_questions_for_products(product_ids)
    return load_questions()


@router.post("/ata", status_code=201)
def create_ata(data: ATACreate, session: Session = Depends(get_session)):
    customer = session.get(Customer, data.customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    # Determine version number
    existing = session.exec(
        select(ATADocument).where(ATADocument.customer_id == data.customer_id)
    ).all()
    version = len(existing) + 1

    ata = ATADocument(
        customer_id=data.customer_id,
        token=_generate_token(),
        version=version,
        selected_products=json.dumps(data.selected_products),
    )
    session.add(ata)
    session.commit()
    session.refresh(ata)

    # Create response rows for applicable questions
    questions = get_questions_for_products(data.selected_products)
    product_set = set(data.selected_products)
    for q in questions:
        q_products = set(q.get("products", []))
        applicable = list(q_products & product_set) if q_products else data.selected_products
        response = ATAResponse(
            ata_id=ata.id,
            question_id=q["id"],
            answer="not_applicable",
            applicable_products=json.dumps(applicable),
        )
        session.add(response)
    session.commit()

    return {
        "id": ata.id,
        "token": ata.token,
        "version": ata.version,
        "status": ata.status,
        "selected_products": ata.products_list,
        "created_at": ata.created_at.isoformat(),
    }


def _ata_detail(ata: ATADocument, session: Session, customer: Optional[Customer] = None):
    if not customer:
        customer = session.get(Customer, ata.customer_id)
    responses = session.exec(
        select(ATAResponse).where(ATAResponse.ata_id == ata.id)
    ).all()
    return {
        "id": ata.id,
        "customer_id": ata.customer_id,
        "customer_name": customer.name if customer else None,
        "customer_short_code": customer.short_code if customer else None,
        "token": ata.token,
        "version": ata.version,
        "status": ata.status,
        "selected_products": ata.products_list,
        "created_at": ata.created_at.isoformat(),
        "updated_at": ata.updated_at.isoformat(),
        "responses": [
            {
                "id": r.id,
                "question_id": r.question_id,
                "answer": r.answer,
                "notification": r.notification,
                "applicable_products": json.loads(r.applicable_products),
                "notes": r.notes,
                "updated_at": r.updated_at.isoformat(),
            }
            for r in responses
        ],
    }


@router.get("/ata/{ata_id}")
def get_ata(ata_id: str, session: Session = Depends(get_session)):
    ata = session.get(ATADocument, ata_id)
    if not ata:
        raise HTTPException(status_code=404, detail="ATA not found")
    return _ata_detail(ata, session)


@router.get("/ata/token/{token}")
def get_ata_by_token(token: str, session: Session = Depends(get_session)):
    ata = session.exec(select(ATADocument).where(ATADocument.token == token)).first()
    if not ata:
        raise HTTPException(status_code=404, detail="ATA not found")
    return _ata_detail(ata, session)


@router.patch("/ata/{ata_id}/products")
def update_ata_products(ata_id: str, data: ATAUpdateProducts, session: Session = Depends(get_session)):
    ata = session.get(ATADocument, ata_id)
    if not ata:
        raise HTTPException(status_code=404, detail="ATA not found")
    if ata.status != "draft":
        raise HTTPException(status_code=400, detail="Cannot modify a completed ATA")

    old_products = set(ata.products_list)
    new_products = set(data.selected_products)
    ata.selected_products = json.dumps(data.selected_products)
    ata.updated_at = datetime.now(timezone.utc)

    # Remove responses for questions no longer applicable
    existing_responses = session.exec(
        select(ATAResponse).where(ATAResponse.ata_id == ata.id)
    ).all()
    existing_qids = {r.question_id for r in existing_responses}

    new_questions = get_questions_for_products(data.selected_products)
    new_qids = {q["id"] for q in new_questions}

    for r in existing_responses:
        if r.question_id not in new_qids:
            session.delete(r)

    # Add responses for newly applicable questions
    for q in new_questions:
        if q["id"] not in existing_qids:
            q_products = set(q.get("products", []))
            applicable = list(q_products & new_products) if q_products else data.selected_products
            response = ATAResponse(
                ata_id=ata.id,
                question_id=q["id"],
                applicable_products=json.dumps(applicable),
            )
            session.add(response)

    session.add(ata)
    session.commit()
    session.refresh(ata)
    return _ata_detail(ata, session)


@router.patch("/ata/{ata_id}/status")
def update_ata_status(ata_id: str, data: ATAUpdateStatus, session: Session = Depends(get_session)):
    ata = session.get(ATADocument, ata_id)
    if not ata:
        raise HTTPException(status_code=404, detail="ATA not found")
    if data.status not in ("draft", "complete", "exported"):
        raise HTTPException(status_code=400, detail="Invalid status")
    ata.status = data.status
    ata.updated_at = datetime.now(timezone.utc)
    session.add(ata)
    session.commit()
    session.refresh(ata)
    return _ata_detail(ata, session)


@router.put("/ata/{ata_id}/responses/{question_id}")
def update_response(ata_id: str, question_id: str, data: ResponseUpdate, session: Session = Depends(get_session)):
    ata = session.get(ATADocument, ata_id)
    if not ata:
        raise HTTPException(status_code=404, detail="ATA not found")
    if ata.status != "draft":
        raise HTTPException(status_code=400, detail="Cannot modify a completed ATA")

    response = session.exec(
        select(ATAResponse).where(ATAResponse.ata_id == ata_id, ATAResponse.question_id == question_id)
    ).first()
    if not response:
        raise HTTPException(status_code=404, detail="Response not found")

    response.answer = data.answer
    response.notification = data.notification if data.answer in ("yes", "conditional") else None
    response.notes = data.notes
    if data.applicable_products is not None:
        response.applicable_products = json.dumps(data.applicable_products)
    response.updated_at = datetime.now(timezone.utc)

    ata.updated_at = datetime.now(timezone.utc)
    session.add(response)
    session.add(ata)
    session.commit()
    session.refresh(response)
    return {
        "id": response.id,
        "question_id": response.question_id,
        "answer": response.answer,
        "notification": response.notification,
        "applicable_products": json.loads(response.applicable_products),
        "notes": response.notes,
        "updated_at": response.updated_at.isoformat(),
    }


@router.put("/ata/{ata_id}/responses")
def bulk_update_responses(ata_id: str, data: BulkResponseUpdate, session: Session = Depends(get_session)):
    ata = session.get(ATADocument, ata_id)
    if not ata:
        raise HTTPException(status_code=404, detail="ATA not found")
    if ata.status != "draft":
        raise HTTPException(status_code=400, detail="Cannot modify a completed ATA")

    for item in data.responses:
        response = session.exec(
            select(ATAResponse).where(
                ATAResponse.ata_id == ata_id,
                ATAResponse.question_id == item["question_id"],
            )
        ).first()
        if not response:
            continue
        response.answer = item.get("answer", response.answer)
        if response.answer in ("yes", "conditional"):
            response.notification = item.get("notification", response.notification)
        else:
            response.notification = None
        response.notes = item.get("notes", response.notes)
        if "applicable_products" in item:
            response.applicable_products = json.dumps(item["applicable_products"])
        response.updated_at = datetime.now(timezone.utc)
        session.add(response)

    ata.updated_at = datetime.now(timezone.utc)
    session.add(ata)
    session.commit()
    return _ata_detail(ata, session)
