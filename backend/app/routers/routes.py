import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from ..builder_content import clean_sections, parse_form_data, record_revision
from ..cloudinary_utils import delete_image
from ..database import get_db
from ..models import AdminUser, ContentRevision, Route
from ..schemas import RouteIn, RouteOut
from ..security import get_current_admin

router = APIRouter(tags=["routes"])


async def _parse_route_form(request: Request) -> RouteIn:
    form = await request.form()
    raw = form.get("data")
    if raw is None:
        raise HTTPException(status_code=422, detail="Missing 'data' field")
    return parse_form_data(RouteIn, raw)


def _route_fields(payload: RouteIn) -> dict:
    sections = payload.content.get("sections")
    return {
        "slug": payload.slug,
        "nav_name": payload.nav_name,
        "title": payload.title,
        "template": "custom",
        "content": {"version": 3, "sections": clean_sections(sections if isinstance(sections, list) else [])},
        "seo": payload.seo.model_dump(),
        "status": payload.status,
        "sort_order": payload.sort_order,
    }


async def _delete_legacy_images(content: dict | None) -> None:
    """Pages from the retired templates own their uploads; builder pages use the shared media library."""
    content = content or {}
    images = [content.get("heroImage")] + [s.get("image") for s in content.get("sections") or [] if isinstance(s, dict)]
    for image in images:
        if isinstance(image, dict) and image.get("public_id"):
            await delete_image(image["public_id"])


@router.get("/routes", response_model=list[RouteOut])
def list_routes(db: Session = Depends(get_db), _admin: AdminUser = Depends(get_current_admin)):
    return db.query(Route).order_by(Route.sort_order, Route.created_at).all()


@router.get("/routes/{route_id}", response_model=RouteOut)
def get_route(route_id: uuid.UUID, db: Session = Depends(get_db), _admin: AdminUser = Depends(get_current_admin)):
    route = db.get(Route, route_id)
    if not route:
        raise HTTPException(status_code=404, detail="Route not found")
    return route


def _conflict_detail(exc: IntegrityError, slug: str) -> str:
    if "ck_routes_template" in str(exc.orig):
        return "This template isn't allowed by the database yet; run the latest migration"
    return f"Slug '{slug}' is already in use"


@router.post("/routes", response_model=RouteOut, status_code=201)
async def create_route(
    request: Request, db: Session = Depends(get_db), _admin: AdminUser = Depends(get_current_admin)
):
    payload = await _parse_route_form(request)
    route = Route(**_route_fields(payload))
    db.add(route)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail=_conflict_detail(exc, payload.slug))
    db.refresh(route)
    return route


@router.put("/routes/{route_id}", response_model=RouteOut)
async def update_route(
    route_id: uuid.UUID,
    request: Request,
    db: Session = Depends(get_db),
    _admin: AdminUser = Depends(get_current_admin),
):
    route = db.get(Route, route_id)
    if not route:
        raise HTTPException(status_code=404, detail="Route not found")

    payload = await _parse_route_form(request)
    fields = _route_fields(payload)
    if fields["content"] != route.content:
        record_revision(db, "route", route.id, {"template": route.template, "content": route.content})
    for key, value in fields.items():
        setattr(route, key, value)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail=_conflict_detail(exc, payload.slug))
    db.refresh(route)
    return route


@router.patch("/routes/{route_id}/publish", response_model=RouteOut)
def publish_route(
    route_id: uuid.UUID, db: Session = Depends(get_db), _admin: AdminUser = Depends(get_current_admin)
):
    route = db.get(Route, route_id)
    if not route:
        raise HTTPException(status_code=404, detail="Route not found")
    route.status = "published"
    route.published_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(route)
    return route


@router.patch("/routes/{route_id}/unpublish", response_model=RouteOut)
def unpublish_route(
    route_id: uuid.UUID, db: Session = Depends(get_db), _admin: AdminUser = Depends(get_current_admin)
):
    route = db.get(Route, route_id)
    if not route:
        raise HTTPException(status_code=404, detail="Route not found")
    route.status = "draft"
    db.commit()
    db.refresh(route)
    return route


@router.delete("/routes/{route_id}", status_code=204)
async def delete_route(
    route_id: uuid.UUID, db: Session = Depends(get_db), _admin: AdminUser = Depends(get_current_admin)
):
    route = db.get(Route, route_id)
    if not route:
        raise HTTPException(status_code=404, detail="Route not found")

    if route.template != "custom":
        await _delete_legacy_images(route.content)

    db.query(ContentRevision).filter(ContentRevision.entity_type == "route", ContentRevision.entity_id == route.id).delete()
    db.delete(route)
    db.commit()
    return None


@router.get("/public/routes", response_model=list[RouteOut])
def list_public_routes(db: Session = Depends(get_db)):
    return db.query(Route).filter(Route.status == "published").order_by(Route.sort_order, Route.created_at).all()


@router.get("/public/routes/{slug}", response_model=RouteOut)
def get_public_route(slug: str, db: Session = Depends(get_db)):
    route = db.query(Route).filter(Route.slug == slug, Route.status == "published").first()
    if not route:
        raise HTTPException(status_code=404, detail="Not found")
    return route
