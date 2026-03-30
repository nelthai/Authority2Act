import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlmodel import Session, select

from server.database import get_session
from server.models import Customer, ATADocument, ATAResponse
from server.services.export_service import generate_ata_document

router = APIRouter(prefix="/api", tags=["export"])


@router.get("/ata/{ata_id}/export")
def export_ata(ata_id: str, session: Session = Depends(get_session)):
    ata = session.get(ATADocument, ata_id)
    if not ata:
        raise HTTPException(status_code=404, detail="ATA not found")

    customer = session.get(Customer, ata.customer_id)
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    responses = session.exec(
        select(ATAResponse).where(ATAResponse.ata_id == ata.id)
    ).all()

    response_data = [
        {
            "question_id": r.question_id,
            "answer": r.answer,
            "notification": r.notification,
            "applicable_products": json.loads(r.applicable_products),
            "notes": r.notes,
        }
        for r in responses
    ]

    buffer = generate_ata_document(
        customer_name=customer.name,
        customer_short_code=customer.short_code,
        version=ata.version,
        selected_products=ata.products_list,
        responses=response_data,
    )

    # Update status to exported
    ata.status = "exported"
    ata.updated_at = datetime.now(timezone.utc)
    session.add(ata)
    session.commit()

    short = customer.short_code or customer.name.replace(" ", "_")
    filename = f"ATA_{short}_v{ata.version}.docx"

    return StreamingResponse(
        buffer,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
