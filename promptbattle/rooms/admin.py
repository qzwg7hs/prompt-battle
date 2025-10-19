from django.contrib import admin

# Register your models here.
from .models import Room, Player, Round, Submission



admin.site.register(Room)
admin.site.register(Player)
admin.site.register(Round)
admin.site.register(Submission)