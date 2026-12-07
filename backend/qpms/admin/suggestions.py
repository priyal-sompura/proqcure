from django.contrib import admin
from qpms.models import Suggestions


class SuggestionsAdmin(admin.ModelAdmin):
    list_display = ('user','suggestion')


admin.site.register(Suggestions, SuggestionsAdmin)