import mimetypes
import os
import re

from django.conf import settings
from django.http import FileResponse, Http404, HttpResponse, StreamingHttpResponse
from django.utils._os import safe_join
from rest_framework.authtoken.models import Token

RANGE_RE = re.compile(r"bytes=(\d*)-(\d*)")
CHUNK = 64 * 1024


def _read_range(file, length):
    try:
        remaining = length
        while remaining > 0:
            data = file.read(min(CHUNK, remaining))
            if not data:
                break
            remaining -= len(data)
            yield data
    finally:
        file.close()


def _is_logged_in(request):
    """الصور محمية: لازم كوكي media_token تطابق توكن مستخدم موجود."""
    key = request.COOKIES.get("media_token", "")
    return bool(key) and Token.objects.filter(key=key).exists()


def serve_media(request, path):
    """تقديم ملفات media للمسجّلين فقط، مع دعم Range (لتشغيل الفيديو على Safari)."""
    if not _is_logged_in(request):
        return HttpResponse(status=403)

    try:
        full = safe_join(settings.MEDIA_ROOT, path)
    except Exception:
        raise Http404

    if not os.path.isfile(full):
        raise Http404

    size = os.path.getsize(full)
    content_type = mimetypes.guess_type(full)[0] or "application/octet-stream"
    header = request.headers.get("Range", "").strip()
    match = RANGE_RE.match(header)

    if not match or (match.group(1) == "" and match.group(2) == ""):
        response = FileResponse(open(full, "rb"), content_type=content_type)
        response["Content-Length"] = str(size)
        response["Accept-Ranges"] = "bytes"
        response["Cache-Control"] = "private, max-age=3600"
        return response

    start_text, end_text = match.groups()
    if start_text == "":
        start = max(size - int(end_text), 0)
        end = size - 1
    else:
        start = int(start_text)
        end = int(end_text) if end_text else size - 1
    end = min(end, size - 1)

    if start >= size or start > end:
        response = HttpResponse(status=416)
        response["Content-Range"] = f"bytes */{size}"
        return response

    length = end - start + 1
    file = open(full, "rb")
    file.seek(start)

    response = StreamingHttpResponse(
        _read_range(file, length), status=206, content_type=content_type
    )
    response["Content-Length"] = str(length)
    response["Content-Range"] = f"bytes {start}-{end}/{size}"
    response["Accept-Ranges"] = "bytes"
    response["Cache-Control"] = "private, max-age=3600"
    return response