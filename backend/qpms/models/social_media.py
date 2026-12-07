from django.db import models
from django.utils.translation import pgettext_lazy
from django.utils.translation import gettext_lazy as _


from qpms.models.base import Base

class SocialMedia(Base):
    name = models.CharField(
        max_length=255, 
        verbose_name=pgettext_lazy('field', 'SocialMedia ID'),
        unique=True
        )
    is_active = models.BooleanField(
        default=True,
        verbose_name=pgettext_lazy('field', 'Is Active')
    )

    def __str__(self):
        return self.name
    

class CompanySocialMedia(Base):
    company = models.ForeignKey(
        'Company',
        related_name='company_social_media',
        verbose_name=pgettext_lazy('field', 'Company ID'),
        on_delete=models.CASCADE
        )
    social_media = models.ForeignKey(
        'SocialMedia',
        related_name='social_media',
        verbose_name=pgettext_lazy('field', 'CompanySocialMedia ID'),
        on_delete=models.CASCADE
    )
    url = models.URLField(
        verbose_name=pgettext_lazy('field', 'URL'),
    )
    
    class Meta:
        unique_together = ('company', 'social_media')

    def __str__(self):
        return self.name

