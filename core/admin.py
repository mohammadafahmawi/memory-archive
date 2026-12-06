from django.contrib import admin
from core.models import Album, Person, Photo, Comment, Memory, Term, Case, CaseVote, PhotoStar, Book, BookEntry

admin.site.register(Book)
admin.site.register(BookEntry)
admin.site.register(Album)
admin.site.register(Person)
admin.site.register(Photo)
admin.site.register(Comment)
admin.site.register(Memory)
admin.site.register(Term)
admin.site.register(Case)
admin.site.register(CaseVote)
admin.site.register(PhotoStar)

from core.models.secret_note import SecretNote


@admin.register(SecretNote)
class SecretNoteAdmin(admin.ModelAdmin):
    list_display = ("user", "created_at", "text")
    list_filter = ("user",)
    ordering = ("-created_at",)