import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from server.database import init_db
from server.routes.customers import router as customers_router
from server.routes.ata import router as ata_router
from server.routes.export import router as export_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(title="Authority to Act", version="1.0.0", lifespan=lifespan)

app.include_router(customers_router)
app.include_router(ata_router)
app.include_router(export_router)

# Serve React static build if it exists
CLIENT_DIST = os.path.join(os.path.dirname(os.path.dirname(__file__)), "client", "dist")

if os.path.isdir(CLIENT_DIST):
    app.mount("/assets", StaticFiles(directory=os.path.join(CLIENT_DIST, "assets")), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        """Serve the React SPA for all non-API routes."""
        file_path = os.path.join(CLIENT_DIST, full_path)
        if os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(os.path.join(CLIENT_DIST, "index.html"))
