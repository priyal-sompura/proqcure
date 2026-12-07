from django.db import models
from django.utils.translation import pgettext_lazy

from qpms.models import Base


class Product(Base):
    name = models.CharField(
        max_length=32,
        verbose_name=pgettext_lazy('field', 'Product Name')
    )
    description = models.JSONField(
        max_length=1028,
        verbose_name=pgettext_lazy('field', 'Description')
    )

    def __str__(self):
        return self.name
