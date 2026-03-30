import os
from sqlmodel import SQLModel, create_engine, Session

DATABASE_DIR = os.environ.get("ATA_DATA_DIR", os.path.join(os.path.dirname(__file__), "data"))
DATABASE_URL = f"sqlite:///{os.path.join(DATABASE_DIR, 'ata.db')}"

engine = create_engine(DATABASE_URL, echo=False, connect_args={"check_same_thread": False})


def init_db():
    os.makedirs(DATABASE_DIR, exist_ok=True)
    SQLModel.metadata.create_all(engine)


def get_session():
    with Session(engine) as session:
        yield session
