from django.db import models
from rooms.models import Round, Player, Submission
# Create your models here.
class Vote(models.Model):
    round = models.ForeignKey(Round, related_name='votes', on_delete=models.CASCADE)
    voter = models.ForeignKey(Player, related_name='votes_made', on_delete=models.CASCADE)
    submission = models.ForeignKey(Submission, related_name='votes_received', on_delete=models.CASCADE)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('round', 'voter', 'submission')

    def __str__(self):
        return f"{self.voter.nickname} → {self.submission.player.nickname} (Round {self.round.id})"