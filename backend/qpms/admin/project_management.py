from django.contrib import admin
from qpms.models import Project


class ProjectAdmin(admin.ModelAdmin):
    list_display = ('name','code', 'organization', 'parent_project')


admin.site.register(Project, ProjectAdmin)