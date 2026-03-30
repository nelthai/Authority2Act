from fastapi import APIRouter, Depends, HTTPException
from sqlmodel import Session, select
from pydantic import BaseModel
from typing import Optional

from server.database import get_session
from server.models import Customer, ATADocument

router = APIRouter(prefix="/api/customers", tags=["customers"])


class CustomerCreate(BaseModel):
    name: str
    short_code: Optional[str] = None
    contact: Optional[str] = None
    email: Optional[str] = None


class CustomerUpdate(BaseModel):
    name: Optional[str] = None
    short_code: Optional[str] = None
    contact: Optional[str] = None
    email: Optional[str] = None


@router.get("")
def list_customers(session: Session = Depends(get_session)):
    customers = session.exec(select(Customer).order_by(Customer.created_at.desc())).all()
    result = []
    for c in customers:
        atas = session.exec(
            select(ATADocument).where(ATADocument.customer_id == c.id).order_by(ATADocument.created_at.desc())
        ).all()
        latest_status = atas[0].status if atas else None
        result.append({
            "id": c.id,
            "name": c.name,
            "short_code": c.short_code,
            "contact": c.contact,
            "email": c.email,
            "created_at": c.created_at.isoformat(),
            "ata_count": len(atas),
            "latest_status": latest_status,
        })
    return result


@router.post("", status_code=201)
def create_customer(data: CustomerCreate, session: Session = Depends(get_session)):
    customer = Customer(**data.model_dump())
    session.add(customer)
    session.commit()
    session.refresh(customer)
    return customer


@router.get("/{customer_id}")
def get_customer(customer_id: str, session: Session = Depends(get_session)):
    customer = session.get(Customer, customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    atas = session.exec(
        select(ATADocument).where(ATADocument.customer_id == customer_id).order_by(ATADocument.created_at.desc())
    ).all()
    return {
        "id": customer.id,
        "name": customer.name,
        "short_code": customer.short_code,
        "contact": customer.contact,
        "email": customer.email,
        "created_at": customer.created_at.isoformat(),
        "atas": [
            {
                "id": a.id,
                "token": a.token,
                "version": a.version,
                "status": a.status,
                "selected_products": a.products_list,
                "created_at": a.created_at.isoformat(),
                "updated_at": a.updated_at.isoformat(),
            }
            for a in atas
        ],
    }


@router.put("/{customer_id}")
def update_customer(customer_id: str, data: CustomerUpdate, session: Session = Depends(get_session)):
    customer = session.get(Customer, customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    for key, value in data.model_dump(exclude_unset=True).items():
        setattr(customer, key, value)
    session.add(customer)
    session.commit()
    session.refresh(customer)
    return customer


@router.delete("/{customer_id}", status_code=204)
def delete_customer(customer_id: str, session: Session = Depends(get_session)):
    customer = session.get(Customer, customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")
    session.delete(customer)
    session.commit()
