import logging
import os
import subprocess
import tempfile

from django.core.files import File

logger = logging.getLogger(__name__)

OPTIMIZED_SUFFIX = "_opt.mp4"
THUMB_WIDTH = 400
TIMEOUT = 900


def get_ffmpeg():
    """مسار ffmpeg: من مكتبة imageio-ffmpeg، وإلا من النظام."""
    try:
        import imageio_ffmpeg

        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return "ffmpeg"


def _run(command):
    result = subprocess.run(
        command,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE,
        timeout=TIMEOUT,
    )
    if result.returncode != 0:
        tail = result.stderr.decode(errors="ignore")[-400:]
        raise RuntimeError(f"ffmpeg failed: {tail}")


def make_thumbnail_file(ffmpeg, video_path, thumb_path):
    """يلتقط صورة من الفيديو (ثانية 1، وإذا كان أقصر فمن البداية)."""
    for second in ("1", "0"):
        try:
            _run(
                [
                    ffmpeg, "-y", "-ss", second, "-i", video_path,
                    "-frames:v", "1",
                    "-vf", f"scale='min({THUMB_WIDTH},iw)':-2",
                    "-q:v", "4",
                    thumb_path,
                ]
            )
            if os.path.exists(thumb_path) and os.path.getsize(thumb_path) > 0:
                return True
        except Exception:
            logger.warning("Thumbnail at second %s failed for %s", second, video_path)
    return False


def transcode_file(ffmpeg, source_path, output_path):
    """نسخة أخف: الضلع الأقصر 720 كحد أقصى، وبيانات التشغيل بأول الملف."""
    scale = (
        "scale='if(gt(iw,ih),-2,min(720,iw))':'if(gt(iw,ih),min(720,ih),-2)'"
    )
    _run(
        [
            ffmpeg, "-y", "-i", source_path,
            "-vf", scale,
            "-c:v", "libx264", "-preset", "veryfast", "-crf", "28",
            "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-b:a", "96k",
            "-movflags", "+faststart",
            "-map_metadata", "0",
            output_path,
        ]
    )


def add_video_thumbnail(photo):
    """صورة مصغّرة سريعة للفيديو عند الرفع (بدون تحويل الفيديو)."""
    if not photo.video or photo.thumbnail:
        return photo
    try:
        ffmpeg = get_ffmpeg()
        with tempfile.TemporaryDirectory() as tmp:
            thumb_path = os.path.join(tmp, "thumb.jpg")
            if make_thumbnail_file(ffmpeg, photo.video.path, thumb_path):
                base = os.path.splitext(os.path.basename(photo.video.name))[0]
                with open(thumb_path, "rb") as handle:
                    photo.thumbnail.save(
                        f"{base}_thumb.jpg", File(handle), save=False
                    )
                photo.save(update_fields=["thumbnail"])
    except Exception:
        logger.exception("Could not make a thumbnail for video %s", photo.pk)
    return photo


def optimize_video(photo):
    """يستبدل الفيديو بنسخة أخف مع صورة مصغّرة. يرجع True عند النجاح."""
    if not photo.video:
        return False
    if photo.video.name.endswith(OPTIMIZED_SUFFIX):
        return False

    ffmpeg = get_ffmpeg()
    old_name = photo.video.name
    source_path = photo.video.path
    base = os.path.splitext(os.path.basename(old_name))[0]

    with tempfile.TemporaryDirectory() as tmp:
        out_video = os.path.join(tmp, "out.mp4")
        out_thumb = os.path.join(tmp, "thumb.jpg")

        transcode_file(ffmpeg, source_path, out_video)
        has_thumb = make_thumbnail_file(ffmpeg, out_video, out_thumb)

        with open(out_video, "rb") as handle:
            photo.video.save(f"{base}{OPTIMIZED_SUFFIX}", File(handle), save=False)
        if has_thumb and not photo.thumbnail:
            with open(out_thumb, "rb") as handle:
                photo.thumbnail.save(f"{base}_thumb.jpg", File(handle), save=False)

    photo.save(update_fields=["video", "thumbnail"])
    photo.video.storage.delete(old_name)
    return True