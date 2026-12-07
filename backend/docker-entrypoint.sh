#!/bin/bash
python manage.py migrate
python manage.py createcachetable
python manage.py collectstatic --clear --noinput
python manage.py collectstatic --noinput

touch /srv/logs/gunicorn.log
touch /srv/logs/access.log
tail -n 0 -f /srv/logs/*.log &

echo Starting celery beat
exec celery -A qpms.project.celery beat &

echo Starting celery worker
exec celery -A qpms.project.celery worker &

echo Starting nginx

echo Starting Gunicorn

exec gunicorn qpms.project.wsgi:application \
  --name qpms \
  --bind unix:django_app.sock \
  --workers 3 \
  --log-level=info \
  --log-file=/srv/logs/gunicorn.log \
  --access-logfile=/srv/logs/access.log &
exec service nginx start
