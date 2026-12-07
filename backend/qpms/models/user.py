import uuid
from django.contrib.auth.models import AbstractUser, Group, Permission
from django.db import models
from django.utils.translation import pgettext_lazy
from django.dispatch import receiver
from django.db.models.signals import post_save

from qpms.models.base import GENDER_IN_CHOICES, BaseWithCreatedAtUpdatedAt
from qpms.models.base import Base


class User(AbstractUser):
    email = models.EmailField(
        unique = True,
        verbose_name = pgettext_lazy('field', 'Email Address')
    )
    country_code =models.CharField(
        max_length=20,
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', "Country Code")
    )
    phone_number = models.CharField(
        max_length = 20,
        blank = True,
        null = True,
        unique =  True,
        verbose_name = pgettext_lazy('field', 'Phone Number')
    )
    gender = models.CharField(
        max_length = 6,
        choices = GENDER_IN_CHOICES,
        null = True,
        blank = True,
        verbose_name = pgettext_lazy('field', 'Gender')
    )
    agree_terms = models.BooleanField(
        verbose_name = pgettext_lazy('field', 'Agree Terms'),
        default = False
    )

    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = [
        'username', 'first_name', 'last_name', 'password', 'phone_number'
    ]


class ForgotPassword(Base):
    user = models.ForeignKey(
        'User',
        verbose_name = pgettext_lazy('field', 'User'),
        on_delete = models.CASCADE,
        related_name = 'change_password'
    )
    verification_key = models.UUIDField(
        verbose_name = pgettext_lazy('field', 'Verification Key'),
        default = uuid.uuid4()
    )
    is_used = models.BooleanField(
        verbose_name = pgettext_lazy('field', 'Already Used'),
        default = False
    )

    class Meta:
        unique_together = ('user', 'verification_key')



class EmailVerification(BaseWithCreatedAtUpdatedAt):
    user = models.ForeignKey(
        'User',
        verbose_name=pgettext_lazy('field', 'User'),
        on_delete=models.CASCADE,
        related_name='email_verifications'
    )
    email = models.EmailField(
        verbose_name=pgettext_lazy('field', "Email")
    )
    verification_key = models.UUIDField(
        verbose_name=pgettext_lazy('field', "Verification Key")
    )
    verified_at = models.DateTimeField(
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', "Verified At")
    )
    is_used = models.BooleanField(
        verbose_name=pgettext_lazy('field', 'Already Used'),
        default=False
    )

    class Meta:
        unique_together = ('user', 'verification_key')


class Address(Base):
    country = models.CharField(
        max_length=255,
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Country')
    )
    state = models.CharField(
        max_length=255,
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'State')
    )
    city = models.CharField(
        max_length=255,
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'City')
    )
    postal_code = models.CharField(
        max_length=100,
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Postal Code')
    )
    address_line_1 = models.TextField(
        max_length=500,
        blank=True,
        null=True,
        verbose_name=pgettext_lazy('field', 'Address Line 1')
    )
    address_line_2 = models.TextField(
        blank=True,
        null=True,
        max_length=500,
        verbose_name=pgettext_lazy('field', 'Address Line 2')
    )


@receiver(post_save, sender=User)
def save_user_organization_profile(sender, instance, created, **kwargs):
    """
    Set-up ProqcureMartUser
    """

    from qpms.models import ProqcureMartUser

    if created:
        user = instance
        if not ProqcureMartUser.objects.filter(user=user).exists():
            ProqcureMartUser.objects.create(user=user)
