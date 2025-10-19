from rest_framework import generics, status
from rest_framework.response import Response
from .models import Room, Player
from .serializers import RoomSerializer, PlayerSerializer

class CreateRoomView(generics.CreateAPIView):
    serializer_class = RoomSerializer

    def post(self, request, *args, **kwargs):
        host_username = request.data.get('host')
        max_number_of_people = request.data.get('max_number')
        room = Room.objects.create(host=host_username, max_number_of_people=max_number_of_people)
        Player.objects.create(nickname=host_username, room=room)
        return Response(RoomSerializer(room).data, status=status.HTTP_201_CREATED)

class GetRoomView(generics.RetrieveAPIView):
    serializer_class = RoomSerializer

    def get(self, request, *args, **kwargs):
        room_id = kwargs.get('pk')  # or 'id', depending on your URL conf
        try:
            room = Room.objects.get(id=room_id)
        except Room.DoesNotExist:
            return Response({'error': 'Room not found'}, status=status.HTTP_404_NOT_FOUND)
        
        return Response(RoomSerializer(room).data, status=status.HTTP_200_OK)


class GetLeaderboards(generics.RetrieveAPIView):
    serializer_class = PlayerSerializer

    def get(self, request, *args, **kwargs):
        room_id = kwargs.get('pk')
        try:
            room = Room.objects.get(id=room_id)
        except Room.DoesNotExist:
            return Response({'error': 'Room not found'}, status=status.HTTP_404_NOT_FOUND)
        
        # Get all players in this room ordered by score (descending)
        players = Player.objects.filter(room=room).order_by('-score')

        serializer = PlayerSerializer(players, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)
class JoinRoomView(generics.CreateAPIView):
    serializer_class = PlayerSerializer

    def post(self, request, *args, **kwargs):
        nickname = request.data.get('nickname')
        code = request.data.get('code')
        try:
            room = Room.objects.get(code=code)
        except Room.DoesNotExist:
            return Response({'error': 'Room not found'}, status=404)

        player = Player.objects.create(nickname=nickname, room=room)
        return Response({
            'player': PlayerSerializer(player).data,
            'room_code': room.code,
            'max_number_of_people': room.max_number_of_people,
            'current_players': list(room.players.values_list('nickname', flat=True)),
        })



class RoomCheckView(generics.RetrieveAPIView):
    serializer_class = RoomSerializer

    def get(self, request,  *args, **kwargs):
        code = kwargs.get('code')
        try:
            room = Room.objects.get(code=code)
        except Room.DoesNotExist:
            return Response({'error': 'Room not found'}, status=status.HTTP_404_NOT_FOUND)

        return Response({'found':True}, status=status.HTTP_200_OK)