FROM python:3.11.5-alpine

RUN apk update && apk add --no-cache \
    python3-dev \
    gcc \
    g++ \
    libc-dev \
    linux-headers \
    libffi-dev \
    openssl-dev

WORKDIR /app

RUN pip install --upgrade pip

ADD ./requirements.txt /app/
RUN pip install -r requirements.txt

ADD ./promptbattle /app/backend
ADD ./docker /app/docker


RUN chmod +x /app/docker/backend/server-entrypoint.sh