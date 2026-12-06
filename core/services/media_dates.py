import logging
import os
import re
import struct
from datetime import datetime, timedelta, timezone as dt_timezone

from django.utils import timezone

logger = logging.getLogger(__name__)

FILENAME_DATE = re.compile(
    r"(?<!\d)((?:19|20)\d{2})[-_.]?(\d{2})[-_.]?(\d{2})"
    r"(?:[-_. T]?(\d{2})[-_.]?(\d{2})[-_.]?(\d{2})\d{0,3})?(?!\d)"
)

MP4_EPOCH = datetime(1904, 1, 1, tzinfo=dt_timezone.utc)


def date_from_filename(name):
    """يقرأ تاريخ التصوير من اسم الملف. إذا ما في وقت نعتبره 12 ظهراً."""
    base = os.path.basename(name or "")
    for match in FILENAME_DATE.finditer(base):
        year, month, day, hour, minute, second = match.groups()
        try:
            naive = datetime(
                int(year),
                int(month),
                int(day),
                int(hour) if hour else 12,
                int(minute) if minute else 0,
                int(second) if second else 0,
            )
        except ValueError:
            continue
        if naive.year > datetime.now().year + 1:
            continue
        return timezone.make_aware(naive)
    return None


def _find_box(file, start, end, wanted):
    """يبحث عن صندوق (box) داخل ملف MP4 بدون قراءة محتوى الفيديو."""
    pos = start
    while pos + 8 <= end:
        file.seek(pos)
        header = file.read(8)
        if len(header) < 8:
            return None
        size, kind = struct.unpack(">I4s", header)
        header_len = 8
        if size == 1:
            extended = file.read(8)
            if len(extended) < 8:
                return None
            size = struct.unpack(">Q", extended)[0]
            header_len = 16
        elif size == 0:
            size = end - pos
        if size < header_len:
            return None
        if kind == wanted:
            return pos + header_len, pos + size
        pos += size
    return None


def read_video_date(file):
    """تاريخ إنشاء الفيديو من داخل ملف MP4 أو MOV، أو None."""
    file.seek(0, 2)
    total = file.tell()

    moov = _find_box(file, 0, total, b"moov")
    if not moov:
        return None
    mvhd = _find_box(file, moov[0], moov[1], b"mvhd")
    if not mvhd:
        return None

    file.seek(mvhd[0])
    version = file.read(1)
    file.read(3)
    if not version:
        return None
    if version[0] == 1:
        raw = file.read(8)
        if len(raw) < 8:
            return None
        seconds = struct.unpack(">Q", raw)[0]
    else:
        raw = file.read(4)
        if len(raw) < 4:
            return None
        seconds = struct.unpack(">I", raw)[0]

    if seconds == 0:
        return None
    try:
        value = MP4_EPOCH + timedelta(seconds=seconds)
    except OverflowError:
        return None

    now = timezone.now()
    if value.year < 2000 or value > now + timedelta(days=1):
        return None
    return value


def process_video(photo):
    taken_at = None
    try:
        with photo.video.open("rb") as file:
            taken_at = read_video_date(file)
    except Exception:
        logger.warning("Could not read the date from video %s", photo.pk)

    if taken_at is None:
        taken_at = date_from_filename(photo.video.name)

    if taken_at and photo.taken_at is None:
        photo.taken_at = taken_at
        photo.save(update_fields=["taken_at"])
    return photo