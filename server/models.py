import uuid
import json
from datetime import datetime, timezone
from typing import Optional
from sqlmodel import SQLModel, Field


def _uuid() -> str:
    return str(uuid.uuid4())


def _now() -> datetime:
    return datetime.now(timezone.utc)


class Customer(SQLModel, table=True):
    __tablename__ = "customers"

    id: str = Field(default_factory=_uuid, primary_key=True)
    name: str
    short_code: Optional[str] = None
    contact: Optional[str] = None
    email: Optional[str] = None
    created_at: datetime = Field(default_factory=_now)


class ATADocument(SQLModel, table=True):
    __tablename__ = "ata_documents"

    id: str = Field(default_factory=_uuid, primary_key=True)
    customer_id: str = Field(foreign_key="customers.id")
    token: str = Field(index=True, unique=True)
    version: int = 1
    status: str = "draft"  # draft | complete | exported
    selected_products: str = "[]"  # JSON array of product IDs
    created_at: datetime = Field(default_factory=_now)
    updated_at: datetime = Field(default_factory=_now)

    @property
    def products_list(self) -> list[str]:
        return json.loads(self.selected_products)

    @products_list.setter
    def products_list(self, value: list[str]):
        self.selected_products = json.dumps(value)


class ATAResponse(SQLModel, table=True):
    __tablename__ = "ata_responses"

    id: str = Field(default_factory=_uuid, primary_key=True)
    ata_id: str = Field(foreign_key="ata_documents.id")
    question_id: str
    answer: str = "not_applicable"  # yes | no | conditional | not_applicable
    notification: Optional[str] = None  # consult | inform | neither | null
    applicable_products: str = "[]"  # JSON array
    notes: Optional[str] = None
    updated_at: datetime = Field(default_factory=_now)
