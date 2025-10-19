from django.db import models
from django.utils import timezone
import uuid

class Room(models.Model):
    code = models.CharField(max_length=8, unique=True, default='', blank=True)
    host = models.CharField(max_length=100)
    created_at = models.DateTimeField(auto_now_add=True)
    started = models.BooleanField(default=False)
    current_round = models.IntegerField(default=1)
    max_number_of_people = models.IntegerField(default=2, null=True, blank=True)
    def save(self, *args, **kwargs):
        CODE_LEN = 5
        if not self.code:
            self.code = uuid.uuid4().hex[:CODE_LEN].upper()
        super().save(*args, **kwargs)

class Player(models.Model):
    nickname = models.CharField(max_length=100)
    room = models.ForeignKey(Room, related_name='players', on_delete=models.CASCADE)
    score = models.IntegerField(default=0)
    is_ready = models.BooleanField(default=False)
    class Meta:
        unique_together = [('nickname', 'room')]
    def __str__(self):
        return self.nickname


class Round(models.Model):
    room = models.ForeignKey('Room', related_name='rounds', on_delete=models.CASCADE)
    vague_idea = models.CharField(max_length=255)
    started_at = models.DateTimeField(default=timezone.now)
    voting_started = models.BooleanField(default=False)
    ended = models.BooleanField(default=False)
    number = models.IntegerField(default=1)
    def __str__(self):
        return f"Round {self.id} in Room {self.room.code}"


class Submission(models.Model):
    round = models.ForeignKey(Round, related_name='submissions', on_delete=models.CASCADE)
    player = models.ForeignKey('Player', related_name='submissions', on_delete=models.CASCADE)
    prompt_text = models.TextField()
    votes = models.IntegerField(default=0)
    result_url = models.URLField(null=True, default=None)
    def __str__(self):
        return f"{self.player.nickname} - Round {self.round.id}"