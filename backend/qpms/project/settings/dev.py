from . import *


QPMS_ENV = 'dev'

SLACK_WEBHOOK_URL = os.getenv('SLACK_WEBHOOK_URL','test')

DEFAULT_SITE_DOMAIN = os.getenv('DEFAULT_SITE_DOMAIN', 'http://localhost:4200')