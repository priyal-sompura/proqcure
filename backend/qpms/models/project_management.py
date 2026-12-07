from django.db import models
from django.utils.translation import pgettext_lazy
from django.utils.translation import gettext_lazy as _

from qpms.models import Base
from qpms.models.organization import CompanyType


class Status(models.IntegerChoices):
    ACTIVE = 1, _('Active')
    INACTIVE = 2, _('InActive')


class Project(Base):
    organization = models.ForeignKey(
        'Organization',
        related_name='Project',
        verbose_name=pgettext_lazy('field', 'organization'),
        on_delete=models.CASCADE
    )
    name = models.CharField(
        max_length=128,
        verbose_name=pgettext_lazy('field', 'Project Name')
    )
    code = models.CharField(
        max_length=50,
        verbose_name=pgettext_lazy('field', 'Project Code')
    )
    total_estimated_cost = models.FloatField(
        blank=True,
        null=True,
    verbose_name=pgettext_lazy('field', 'Estimated Cost')
    )
    details = models.TextField(
        verbose_name=pgettext_lazy('field', 'Project Details')
    )
    site_address = models.CharField(
        max_length=255,
        verbose_name=pgettext_lazy('field', 'Site Address')
    )
    allocate_material = models.BooleanField(
        default=False,
        verbose_name=pgettext_lazy('field', 'Allocate Material')
    )
    parent_project = models.ForeignKey(
        'self',
        on_delete=models.SET_NULL,
        blank=True,
        null=True,
        related_name='children',
        verbose_name=pgettext_lazy('field', 'Parent Project')
    )

    class Meta:
        unique_together = (('organization', 'parent_project', 'name'), ('organization', 'parent_project', 'code'))

    def __str__(self):
        return self.name