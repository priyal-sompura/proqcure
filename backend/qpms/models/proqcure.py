from django.db import models
from django.utils.translation import pgettext_lazy
from django.utils.translation import gettext_lazy as _

from qpms.models import Base
from qpms.storage_backends import ImageCategoryStorage, ThumbnailCategoryStorage


class AssignmentTypesChoices(models.IntegerChoices):
    MANUAL = 1, _('Manual')
    AUTOMATIC = 2, _('Automatic')


class StatusChoices(models.IntegerChoices):
    PUBLISHED = 1, _('Published')
    UNPUBLISHED = 2, _('Unpublished')


class ProQCureCategory(Base):
    name = models.CharField(
        max_length=128,
        verbose_name=pgettext_lazy('field','Name'),
        unique=True
    )
    parent_category = models.ForeignKey(
        'self',
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name='subcategories'
    )
    description = models.TextField(
        max_length=255,
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Description')
    )
    thumbnail = models.FileField(
        storage=ThumbnailCategoryStorage(),
        blank=True,
        null=True
    )
    image = models.FileField(
        storage=ImageCategoryStorage(),
        blank=True,
        null=True
    )
    status = models.IntegerField(
        choices=StatusChoices.choices,
        default=StatusChoices.PUBLISHED,
        verbose_name=pgettext_lazy('field', 'Status')
    )
    meta_title = models.CharField(
        max_length=128,
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Meta Title')
    )
    meta_tag_description = models.CharField(
        max_length=255,
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Meta Description')
    )
    meta_tag_keywords = models.CharField(
        max_length=255,
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Meta Tag')
    )
    assignment_type = models.IntegerField(
        choices=AssignmentTypesChoices.choices, 
        default=AssignmentTypesChoices.MANUAL,
        verbose_name=pgettext_lazy('field', 'Assignment Type')
    )
    is_active = models.BooleanField(
        default=True,
        verbose_name=pgettext_lazy('field', 'Is Active')
    )


    def __str__(self):
        return self.name
