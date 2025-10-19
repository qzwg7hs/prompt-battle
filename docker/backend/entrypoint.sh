#!/bin/sh

cd /app/backend  
python manage.py migrate





# python manage.py createsuperuser --noinput

#gunicorn sparrow.wsgi --bind 0.0.0.0:8000 --workers 4 --threads 4

# for debug
python manage.py runserver 0.0.0.0:8000