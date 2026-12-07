# -*- coding: utf-8 -*-

import requests
import json
import re

import logging.config  # needed when logging_config doesn't start with logging.config
from copy import copy
from django.conf import settings
from django.utils.module_loading import import_string


class SlackHandler(logging.Handler):

    def __init__(self, reporter_class=None):
        super().__init__()
        self.reporter_class = import_string(reporter_class or settings.DEFAULT_EXCEPTION_REPORTER)

    def emit(self, record):
        try:
            # ignore pattern
            if re.search("Invalid HTTP_HOST header.*You may need to add.*to ALLOWED_HOSTS", record.getMessage()):
                return

            request = record.request
            subject = '%s (qpms-%s): %s' % (
                record.levelname,
                settings.QPMS_ENV,
                record.getMessage()
            )
        except Exception:
            request = None
            subject = '%s (qpms-%s): %s' % (
                record.levelname,
                settings.QPMS_ENV,
                record.getMessage()
            )

        subject = self.format_subject(subject)

        # Since we add a nicely formatted traceback on our own, create a copy
        # of the log record without the exception data.
        no_exc_record = copy(record)
        no_exc_record.exc_info = None
        no_exc_record.exc_text = None

        if record.exc_info:
            exc_info = record.exc_info
        else:
            exc_info = (None, record.getMessage(), None)

        parameters = 'GET:'
        try:
            parameters += '%s' % (json.dumps(request.GET))
        except:
            pass

        reporter = self.reporter_class(request, *exc_info)
        message = "%s\n%s\n%s" % (self.format(no_exc_record), parameters, reporter.get_traceback_text())
        self.send_notification(subject, message)

    @staticmethod
    def send_notification(subject, message):

        requests.post(
            settings.SLACK_WEBHOOK_URL,
            data=json.dumps({
                'text': subject,
                "attachments": [
                    {
                        "text": message
                    }
                ]
            })
        )

    @staticmethod
    def format_subject(subject):
        """
        Escape CR and LF characters.
        """
        return subject.replace('\n', '\\n').replace('\r', '\\r')
