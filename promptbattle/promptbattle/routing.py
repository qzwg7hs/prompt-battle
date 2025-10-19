from django.urls import re_path
from rooms.consumers import RoomConsumer

websocket_urlpatterns = [
    re_path(r'ws/rooms/(?P<room_code>\w+)/$', RoomConsumer.as_asgi()),
]