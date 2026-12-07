from django.template.loader import render_to_string
from django.utils.html import strip_tags
from django.core.mail import send_mail, EmailMessage, BadHeaderError
from django.conf import settings
from bs4 import BeautifulSoup

# from qpms.models import Offer

origin = settings.DEFAULT_SITE_DOMAIN
# logo = f'{origin}/assets/media/logos/logo-dark.png'


def send_verification_email(token, recipient_list, data):
    subject = 'Email Verification - Complete Your Registration'
    html_message = render_to_string('email/registration.html', {
        'first_name': data['first_name'],
        # 'logo': logo,
        'verification_url': f'{origin}/auth/verify-email/{token}'
    })
    plain_message = strip_tags(html_message)
    send_mail(subject, plain_message, settings.EMAIL_HOST_USER,
              recipient_list, html_message=html_message)


def send_forgot_password(verification_key, recipient_list):
    subject = 'Reset Your Password'
    html_message = render_to_string('email/forgot_password.html', {
        'email': recipient_list,
        # 'logo': logo,
        'verification_key': f'{origin}/auth/change-password/{verification_key}'
    })
    plain_message = strip_tags(html_message)
    send_mail(subject, plain_message, settings.EMAIL_HOST_USER,
              [recipient_list], html_message=html_message)


def send_change_password(recipient_list):
    subject = 'Password Changed Successfully'
    html_message = render_to_string('email/change_password.html', {
        'email': recipient_list,
        'signin_url': f'{origin}/auth/login',
        # 'logo': logo,
        'image': f'{origin}/assets/media/auth/ok.png'
    })
    plain_message = strip_tags(html_message)
    send_mail(subject, plain_message, settings.EMAIL_HOST_USER,
              [recipient_list], html_message=html_message)