from django.urls import path
from .views import CreateRoomView, JoinRoomView, GetRoomView, GetLeaderboards, RoomCheckView

urlpatterns = [
    path('<int:pk>/', GetRoomView.as_view(), name='get-room'),
    path('<int:pk>/leaderboard/', GetLeaderboards.as_view(), name='get-leaderboards'),
    path('create/', CreateRoomView.as_view()),
    path('join/', JoinRoomView.as_view()),
    path('check/<str:code>/', RoomCheckView.as_view())
]