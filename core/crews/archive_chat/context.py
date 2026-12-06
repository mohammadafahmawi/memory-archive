import re

from django.db.models import Q

from core.models.memory import Memory
from core.models.photo import Photo
from core.models.term import Term

MAX_PHOTOS = 30
MAX_MEMORIES = 10
MAX_TERMS = 10
STORY_LIMIT = 400


def _keywords(question):
    return [w for w in re.findall(r"\w+", question) if len(w) >= 3][:8]


def _match(keywords, fields):
    q = Q()
    for kw in keywords:
        for field in fields:
            q |= Q(**{f"{field}__icontains": kw})
    return q


def _date(value):
    return value.strftime("%Y-%m-%d") if value else ""


def _collect(keywords):
    entries = []

    photos = Photo.objects.select_related("album").prefetch_related("people")
    if keywords:
        photos = photos.filter(
            _match(keywords, ["caption", "album__name", "album__description"])
        )
    for p in photos[:MAX_PHOTOS]:
        entries.append(
            {
                "id": f"photo:{p.pk}",
                "text": (
                    f"[photo:{p.pk}] type={p.media_type} date={_date(p.taken_at)} "
                    f"album={p.album.name if p.album else ''} "
                    f"people={', '.join(str(x) for x in p.people.all())} "
                    f"caption={p.caption}"
                ),
            }
        )

    memories = Memory.objects.all()
    if keywords:
        memories = memories.filter(_match(keywords, ["title", "story"]))
    for m in memories[:MAX_MEMORIES]:
        entries.append(
            {
                "id": f"memory:{m.pk}",
                "text": (
                    f"[memory:{m.pk}] date={_date(m.start_date)} "
                    f"title={m.title} story={m.story[:STORY_LIMIT]}"
                ),
            }
        )

    terms = Term.objects.all()
    if keywords:
        terms = terms.filter(_match(keywords, ["word", "meaning", "origin_story"]))
    for t in terms[:MAX_TERMS]:
        entries.append(
            {
                "id": f"term:{t.pk}",
                "text": (
                    f"[term:{t.pk}] word={t.word} meaning={t.meaning} "
                    f"origin={t.origin_story[:STORY_LIMIT]}"
                ),
            }
        )

    return entries


def build_context(question):
    entries = _collect(_keywords(question)) or _collect([])
    context = "\n".join(e["text"] for e in entries)
    return context, [e["id"] for e in entries]