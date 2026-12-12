import uuid
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool
from starlette.datastructures import UploadFile

import cloudinary.uploader

from ..builder_content import clean_sections
from ..cloudinary_utils import delete_image
from ..database import get_db
from ..models import AdminUser, ContentRevision, MediaAsset, SavedSection
from ..schemas import MediaAssetOut, RevisionOut, SavedSectionIn, SavedSectionOut
from ..security import get_current_admin

router = APIRouter(tags=["builder"])

MAX_UPLOAD_BYTES = 10 * 1024 * 1024
ALLOWED_TYPES = {"image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml"}


@router.get("/media", response_model=list[MediaAssetOut])
def list_media(db: Session = Depends(get_db), _admin: AdminUser = Depends(get_current_admin)):
    return db.query(MediaAsset).order_by(MediaAsset.created_at.desc()).all()


@router.post("/media", response_model=list[MediaAssetOut], status_code=201)
async def upload_media(request: Request, db: Session = Depends(get_db), _admin: AdminUser = Depends(get_current_admin)):
    form = await request.form()
    files = [value for _key, value in form.multi_items() if isinstance(value, UploadFile)]
    if not files:
        raise HTTPException(status_code=422, detail="No files were sent")

    created = []
    for file in files:
        if file.content_type not in ALLOWED_TYPES:
            raise HTTPException(status_code=415, detail=f"“{file.filename}” isn't a JPG, PNG, WebP, GIF or SVG")
        contents = await file.read()
        if len(contents) > MAX_UPLOAD_BYTES:
            raise HTTPException(status_code=413, detail=f"“{file.filename}” is over 10 MB")
        result = await run_in_threadpool(cloudinary.uploader.upload, contents, folder="cinzel-panel/media")
        asset = MediaAsset(
            url=result["secure_url"],
            public_id=result["public_id"],
            filename=file.filename or "",
            width=result.get("width"),
            height=result.get("height"),
            bytes=result.get("bytes"),
        )
        db.add(asset)
        created.append(asset)

    db.commit()
    for asset in created:
        db.refresh(asset)
    return created


@router.delete("/media/{media_id}", status_code=204)
async def delete_media(media_id: uuid.UUID, db: Session = Depends(get_db), _admin: AdminUser = Depends(get_current_admin)):
    asset = db.get(MediaAsset, media_id)
    if not asset:
        raise HTTPException(status_code=404, detail="Image not found")
    await delete_image(asset.public_id)
    db.delete(asset)
    db.commit()
    return None


@router.get("/saved-sections", response_model=list[SavedSectionOut])
def list_saved_sections(db: Session = Depends(get_db), _admin: AdminUser = Depends(get_current_admin)):
    return db.query(SavedSection).order_by(SavedSection.created_at.desc()).all()


@router.post("/saved-sections", response_model=SavedSectionOut, status_code=201)
def create_saved_section(
    payload: SavedSectionIn, db: Session = Depends(get_db), _admin: AdminUser = Depends(get_current_admin)
):
    section = clean_sections([payload.section])[0]
    saved = SavedSection(name=payload.name.strip() or "Untitled", section=section)
    db.add(saved)
    db.commit()
    db.refresh(saved)
    return saved


@router.delete("/saved-sections/{saved_id}", status_code=204)
def delete_saved_section(
    saved_id: uuid.UUID, db: Session = Depends(get_db), _admin: AdminUser = Depends(get_current_admin)
):
    saved = db.get(SavedSection, saved_id)
    if not saved:
        raise HTTPException(status_code=404, detail="Saved section not found")
    db.delete(saved)
    db.commit()
    return None


@router.get("/revisions/{entity_type}/{entity_id}", response_model=list[RevisionOut])
def list_revisions(
    entity_type: Literal["route", "blog"],
    entity_id: uuid.UUID,
    db: Session = Depends(get_db),
    _admin: AdminUser = Depends(get_current_admin),
):
    return (
        db.query(ContentRevision)
        .filter(ContentRevision.entity_type == entity_type, ContentRevision.entity_id == entity_id)
        .order_by(ContentRevision.created_at.desc())
        .all()
    )
