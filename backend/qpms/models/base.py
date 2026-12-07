from django.db import models
from django.utils.translation import pgettext_lazy
from django.conf import settings


MALE = 'Male'
FEMALE = 'Female'
OTHER = 'Other'
GENDER_IN_CHOICES = [
    (MALE, 'Male'),
    (FEMALE, 'Female'),
    (OTHER, 'Other')
]

RATINGS = [
    (1, 'Extremely Poor'),
    (2, 'Bad'),
    (3,'Average'),
    (4, 'Good'),
    (5, 'Excellent')
]


class Base(models.Model):
    created_at = models.DateTimeField(
        auto_now_add=True,
        verbose_name=pgettext_lazy('field', 'Created at')
    )
    updated_at = models.DateTimeField(
        auto_now=True,
        verbose_name=pgettext_lazy('field', 'Updated at')
    )
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name=pgettext_lazy('field', 'Created by'),
        on_delete=models.CASCADE,
        related_name='%(class)s_created_by',
        blank=True,
        null=True,
    )
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        verbose_name=pgettext_lazy('field', 'Updated by'),
        on_delete=models.CASCADE,
        related_name='%(class)s_updated_by',
        blank=True,
        null=True,
    )

    class Meta:
        abstract = True



class NoRelationUserBase(models.Model):
    created_at = models.DateTimeField(
        auto_now_add=True,
        verbose_name=pgettext_lazy('field', 'Created at')
    )
    updated_at = models.DateTimeField(
        auto_now=True,
        verbose_name=pgettext_lazy('field', 'Updated at')
    )
    created_by = models.IntegerField(
        verbose_name=pgettext_lazy('field', 'Created by'),
        blank=True,
        null=True,
    )
    updated_by = models.IntegerField(
        verbose_name=pgettext_lazy('field', 'Updated by'),
        blank=True,
        null=True,
    )

    class Meta:
        abstract = True


class BaseWithCreatedAtUpdatedAt(models.Model):
    created_at = models.DateTimeField(
        auto_now_add=True,
        verbose_name=pgettext_lazy('field', 'Created at')
    )
    updated_at = models.DateTimeField(
        auto_now=True,
        verbose_name=pgettext_lazy('field', 'Updated at')
    )

    class Meta:
        abstract = True
