import re
from core.views.secret_note import secret_notes
from core.views.chat import chat
from django.conf import settings
from django.contrib import admin
from django.urls import path, re_path
from core.views.auth import register, login, me, user_list, change_password
from core.views.album import album_create, album_list, album_detail, album_update, album_delete
from core.views.person import (
    person_create, person_list, person_detail, person_update, person_delete,
    person_post_add, person_post_delete,
)
from core.views.photo import (
    photo_upload, photo_list, photo_detail, photo_update, photo_delete,
    photo_star, photo_set_people, photo_set_terms,
)
from core.views.comment import comment_create, comment_update, comment_delete
from core.views.memory import memory_create, memory_list, memory_detail, memory_update, memory_delete
from core.views.term import term_create, term_list, term_detail, term_update, term_delete
from core.views.case import case_create, case_list, case_detail, case_vote, case_delete
from core.views.book import (
    book_create, book_list, book_detail, book_update, book_delete,
    book_photo_add, book_photo_remove, book_chapter_reorder,
)
from core.views.upload import album_upload
from core.views.intro import intro_media, intro_me
from core.views.stats import group_stats
from core.views.media import serve_media


urlpatterns = [
    path("api/secret-notes/", secret_notes),
    path("api/chat/", chat, name="archive-chat"),
    path("api/stats/", group_stats, name="group-stats"),
    path("api/intro/me/", intro_me, name="intro-me"),
    path("api/intro/", intro_media, name="intro-media"),
    path("api/albums/<int:pk>/upload/", album_upload, name="album-upload"),
    path("api/books/<int:pk>/chapters/<int:memory_id>/reorder/", book_chapter_reorder, name="book-chapter-reorder"),
    path("api/books/<int:pk>/update/", book_update, name="book-update"),
    path("api/books/<int:pk>/photos/add/", book_photo_add, name="book-photo-add"),
    path("api/books/<int:pk>/photos/<int:photo_id>/remove/", book_photo_remove, name="book-photo-remove"),
    path("api/books/", book_list, name="book-list"),
    path("api/books/create/", book_create, name="book-create"),
    path("api/books/<int:pk>/", book_detail, name="book-detail"),
    path("api/books/<int:pk>/delete/", book_delete, name="book-delete"),
    path("api/photos/<int:pk>/star/", photo_star, name="photo-star"),
    path("api/photos/<int:pk>/people/", photo_set_people, name="photo-set-people"),
    path("api/photos/<int:pk>/terms/", photo_set_terms, name="photo-set-terms"),
    path("api/cases/", case_list, name="case-list"),
    path("api/cases/create/", case_create, name="case-create"),
    path("api/cases/<int:pk>/", case_detail, name="case-detail"),
    path("api/cases/<int:pk>/vote/", case_vote, name="case-vote"),
    path("api/cases/<int:pk>/delete/", case_delete, name="case-delete"),
    path("api/terms/", term_list, name="term-list"),
    path("api/terms/create/", term_create, name="term-create"),
    path("api/terms/<int:pk>/", term_detail, name="term-detail"),
    path("api/terms/<int:pk>/update/", term_update, name="term-update"),
    path("api/terms/<int:pk>/delete/", term_delete, name="term-delete"),
    path("api/auth/register/", register, name="auth-register"),
    path("api/auth/login/", login, name="auth-login"),
    path("api/auth/me/", me, name="auth-me"),
    path("api/auth/change-password/", change_password, name="auth-change-password"),
    path("api/users/", user_list, name="user-list"),
    path("admin/", admin.site.urls),
    path("api/albums/", album_list, name="album-list"),
    path("api/albums/create/", album_create, name="album-create"),
    path("api/people/", person_list, name="person-list"),
    path("api/people/create/", person_create, name="person-create"),
    path("api/people/<int:pk>/posts/", person_post_add, name="person-post-add"),
    path("api/people/<int:pk>/posts/<int:post_id>/delete/", person_post_delete, name="person-post-delete"),
    path("api/photos/upload/", photo_upload, name="photo-upload"),
    path("api/photos/", photo_list, name="photo-list"),
    path("api/comments/create/", comment_create, name="comment-create"),
    path("api/memories/", memory_list, name="memory-list"),
    path("api/memories/create/", memory_create, name="memory-create"),
    path("api/albums/<int:pk>/", album_detail, name="album-detail"),
    path("api/photos/<int:pk>/", photo_detail, name="photo-detail"),
    path("api/memories/<int:pk>/", memory_detail, name="memory-detail"),
    path("api/people/<int:pk>/", person_detail, name="person-detail"),
    path("api/albums/<int:pk>/update/", album_update, name="album-update"),
    path("api/albums/<int:pk>/delete/", album_delete, name="album-delete"),
    path("api/people/<int:pk>/delete/", person_delete, name="person-delete"),
    path("api/photos/<int:pk>/delete/", photo_delete, name="photo-delete"),
    path("api/comments/<int:pk>/delete/", comment_delete, name="comment-delete"),
    path("api/memories/<int:pk>/delete/", memory_delete, name="memory-delete"),
    path("api/people/<int:pk>/update/", person_update, name="person-update"),
    path("api/photos/<int:pk>/update/", photo_update, name="photo-update"),
    path("api/comments/<int:pk>/update/", comment_update, name="comment-update"),
    path("api/memories/<int:pk>/update/", memory_update, name="memory-update"),
]

if settings.DEBUG:
    media_prefix = re.escape(settings.MEDIA_URL.lstrip("/"))
    urlpatterns += [
        re_path(rf"^{media_prefix}(?P<path>.*)$", serve_media, name="media"),
    ]