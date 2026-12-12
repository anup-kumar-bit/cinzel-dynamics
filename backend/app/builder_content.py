import json
import re
import uuid

import nh3
from fastapi import HTTPException
from pydantic import ValidationError
from sqlalchemy.orm import Session

from .models import ContentRevision

ELEMENT_TYPES = {
    "richtext", "picture", "button", "link", "icon", "shape", "line", "badge", "list", "map", "socials", "form",
    "image", "gallery", "cards", "features", "steps", "quote", "faq", "video", "stats",
    "hero", "image-text", "cta", "spacer",
}
MAX_REVISIONS = 20

_ALLOWED_TAGS = {
    "p", "br", "span", "strong", "b", "em", "i", "u", "s", "a", "ul", "ol", "li",
    "h1", "h2", "h3", "h4", "blockquote", "pre", "code", "sub", "sup", "div", "img",
}
_ALLOWED_ATTRS = {
    "*": {"class", "style"},
    "a": {"href", "target"},
    "img": {"src", "alt", "title", "width", "height"},
    "li": {"data-list"},
    "pre": {"spellcheck"},
}
_ALLOWED_STYLES = {"color", "background-color", "text-align"}
_DATA_IMAGE = re.compile(r"data:image/(png|jpe?g|gif|webp);base64,", re.I)


def _filter_attr(tag: str, attr: str, value: str):
    # data: URLs only for images pasted inline into older pages.
    if value.strip().lower().startswith("data:") and not (tag == "img" and attr == "src" and _DATA_IMAGE.match(value.strip())):
        return None
    return value


def clean_html(html: str) -> str:
    return nh3.clean(
        html,
        tags=_ALLOWED_TAGS,
        attributes=_ALLOWED_ATTRS,
        attribute_filter=_filter_attr,
        filter_style_properties=_ALLOWED_STYLES,
        url_schemes={"http", "https", "mailto", "tel", "data"},
    )


def _walk(node, depth: int = 0):
    if depth > 24:
        raise HTTPException(status_code=422, detail="Sections are nested too deeply")
    if isinstance(node, dict):
        return {k: clean_html(v) if k == "html" and isinstance(v, str) else _walk(v, depth + 1) for k, v in node.items()}
    if isinstance(node, list):
        return [_walk(item, depth + 1) for item in node]
    return node


def _check_types(sections: list) -> None:
    for section in sections:
        if not isinstance(section, dict) or section.get("type") != "grid":
            raise HTTPException(status_code=422, detail="Each section must be a grid section")
        elements = section.get("elements") or []
        if not isinstance(elements, list):
            raise HTTPException(status_code=422, detail="Section elements must be a list")
        for element in elements:
            if not isinstance(element, dict) or element.get("type") not in ELEMENT_TYPES:
                raise HTTPException(status_code=422, detail=f"Unknown element type '{(element or {}).get('type')}'")
            desktop = (element.get("layout") or {}).get("desktop")
            if not isinstance(desktop, dict):
                raise HTTPException(status_code=422, detail="Every element needs a desktop position")


def parse_form_data(model, raw: str):
    """Validates a multipart `data` JSON field, turning schema errors into a readable 422."""
    try:
        return model.model_validate(json.loads(raw))
    except (ValidationError, json.JSONDecodeError) as exc:
        if isinstance(exc, json.JSONDecodeError):
            raise HTTPException(status_code=422, detail="'data' is not valid JSON")
        detail = "; ".join(f"{'.'.join(str(p) for p in e['loc'])}: {e['msg'].removeprefix('Value error, ')}" for e in exc.errors())
        raise HTTPException(status_code=422, detail=detail)


def clean_sections(sections: list) -> list:
    _check_types(sections)
    return _walk(sections)


def record_revision(db: Session, entity_type: str, entity_id: uuid.UUID, content) -> None:
    if not content:
        return
    db.add(ContentRevision(entity_type=entity_type, entity_id=entity_id, content=content))
    db.flush()
    stale = (
        db.query(ContentRevision.id)
        .filter(ContentRevision.entity_type == entity_type, ContentRevision.entity_id == entity_id)
        .order_by(ContentRevision.created_at.desc())
        .offset(MAX_REVISIONS)
        .all()
    )
    if stale:
        db.query(ContentRevision).filter(ContentRevision.id.in_([row.id for row in stale])).delete(
            synchronize_session=False
        )
