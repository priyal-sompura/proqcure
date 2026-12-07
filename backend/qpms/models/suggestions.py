from django.db import models
from django.utils.translation import pgettext_lazy
from django.utils.translation import gettext_lazy as _

from qpms.models.base import Base

class Suggestions(Base):
    organization = models.ForeignKey(
        'Organization',
        related_name='organization_suggestion',
        verbose_name=pgettext_lazy('field','Organization'),
        on_delete=models.CASCADE
    )
    user = models.ForeignKey(
        'User',
        related_name='user_suggestion',
        on_delete=models.CASCADE,
        verbose_name=pgettext_lazy('field','User')
    )
    suggestion = models.TextField(
        verbose_name=pgettext_lazy('field','Suggestion')
    )