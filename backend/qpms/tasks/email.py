import logging
from django.conf import settings
from celery import shared_task
from django_mail_admin.models import EmailTemplate
from django.template import Context, Template
from django.core.mail import EmailMessage


logger = logging.getLogger(__name__)


@shared_task(bind=True)
def send_email_function(self, to_email, template_name, context, cc=None):
    template = EmailTemplate.objects.get(name=template_name)

    template_to_render = Template(template.email_html_text)

    rendered_html = template_to_render.render(Context(context))

    email = EmailMessage(template.subject, '', settings.DEFAULT_FROM_EMAIL, to_email)

    email.content_subtype = 'html'
    email.body = rendered_html

    email.send()