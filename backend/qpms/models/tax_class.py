from django.db import models
from django.utils.translation import pgettext_lazy
from django.utils.translation import gettext_lazy as _

from qpms.models import Base, Organization


class TypeChoices(models.IntegerChoices):
    PERCENTAGE = 1, _("Percentage")
    FIXED = 2, _("Fixed")


class TaxClass(Base):
    organization = models.ForeignKey(
        Organization, 
        related_name='organization_taxes',
        verbose_name=pgettext_lazy('field', 'Organization'),
        on_delete=models.CASCADE
    )
    name = models.CharField(
        max_length=255,
        verbose_name=pgettext_lazy('field', 'Name')
    )
    type = models.IntegerField(
        choices=TypeChoices.choices,
        default=TypeChoices.PERCENTAGE,
        verbose_name=pgettext_lazy('field', 'Type')
    )
    value = models.IntegerField(
        verbose_name=pgettext_lazy('field', 'Value')
    )

    class Meta:
        unique_together = ('organization', 'name')