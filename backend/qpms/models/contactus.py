from django.db import models
from qpms.models import Base
from django.utils.translation import pgettext_lazy


class ContactUs(Base):
    full_name = models.CharField(
        max_length=255,
        verbose_name=pgettext_lazy('field', 'Full Name')
    )
    
    
    
    email = models.EmailField(
        blank=False,
        null=False,
        verbose_name=pgettext_lazy('field', 'Personal Email Address')
    )
    
    
    phone_number = models.CharField(
        max_length=20,
        verbose_name=pgettext_lazy('field', "Phone Number")
    )
    description = models.TextField(
        max_length=256,
        verbose_name=pgettext_lazy('field', 'Description')
    )

    def __str__(self):
        return f'{self.full_name} {self.email}'
