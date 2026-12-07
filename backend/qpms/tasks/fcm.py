from datetime import datetime
from firebase_admin.messaging import Message, Notification
from celery import shared_task
from fcm_django.models import FCMDevice

from qpms.models import FCMNotification


@shared_task(bind=True)
def send_fcm_push_notification(self, title, body, user_ids, image_url=None):
    user_ids = list(set(user_ids))
    for user_id in user_ids:
        fcm_device = FCMDevice.objects.filter(user_id=user_id).first()
        FCMNotification.objects.create(
            created_at=datetime.now(),
            updated_at=datetime.now(),
            user_id=user_id,
            device=fcm_device.id,
            message=body,
            is_sent = False,
            is_read = False
        )

    if image_url:
        notification = Notification(title=title, body=body, image=image_url)
    else:
        notification = Notification(title=title, body=body)

    fcm_devices = FCMDevice.objects.filter(user_id__in=user_ids)
    fcm_devices.send_message(
        Message(notification=notification)
    )
