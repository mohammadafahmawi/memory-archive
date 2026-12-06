from .album import album_create, album_list, album_detail, album_update, album_delete
from .person import person_create, person_list, person_detail, person_update, person_delete
from .photo import photo_upload, photo_list, photo_detail, photo_update, photo_delete
from .comment import comment_create, comment_update, comment_delete
from .memory import memory_create, memory_list, memory_detail, memory_update, memory_delete
from .auth import register, login, me
from .term import term_create, term_list, term_detail, term_update, term_delete
from .case import case_create, case_list, case_detail, case_vote, case_delete
from .photo import photo_upload, photo_list, photo_detail, photo_update, photo_delete, photo_star
from .book import (
    book_create, book_list, book_detail, book_update, book_delete,
    book_photo_add, book_photo_remove, book_chapter_reorder,
)
from .upload import album_upload
from .intro import intro_media
from .stats import group_stats
from .secret_note import secret_notes
from .chat import chat