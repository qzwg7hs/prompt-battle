import json
import random
import asyncio
from channels.generic.websocket import AsyncWebsocketConsumer
from asgiref.sync import sync_to_async
from django.db import transaction

IDEAS = [
    "a dragon made of clouds",
    "a lonely robot in a rainy city",
    "a library floating in space",
    "a futuristic samurai",
    "an enchanted forest at dusk",
    "a giant whale swimming through the sky",
    "a castle built on the back of a turtle",
    "a post-apocalyptic market at sunrise",
    "a city powered by glowing crystals",
    "a knight made of shattered glass",
    "a cat exploring an alien planet",
    "a phoenix reborn from digital flames",
    "a tree with stars instead of leaves",
    "a train traveling across the ocean surface",
    "a ghost ship sailing through the clouds",
    "a warrior standing on a frozen volcano",
    "an astronaut discovering an underwater world",
    "a forgotten temple floating in the desert sky",
    "a neon samurai riding a motorcycle",
    "a peaceful village inside a giant mushroom",
    "a cyberpunk fox in the rain",
    "a time traveler lost in a medieval city",
    "a mechanical garden blooming at midnight",
    "a portal opening in the middle of a storm",
    "a lighthouse guiding spaceships through fog",
    "a carnival in a parallel dimension",
    "a dream collapsing into pixels",
    "a mirror reflecting a different reality",
    "a magician dueling with shadows",
    "a child holding a universe in a jar",
]


PROMPT_SECONDS = 45
VOTE_SECONDS = 45
ACTIVE_PLAYERS = {}

class RoomConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.room_code = self.scope['url_route']['kwargs']['room_code']
        self.room_group_name = f"room_{self.room_code}"

        query = self.scope["query_string"].decode()
        params = dict(q.split("=", 1) for q in query.split("&") if "=" in q)
        self.nickname = params.get("nickname")

        if not self.nickname:
            await self.close(code=4001)
            return

        valid = await self.check_player_in_room(self.nickname)
        if not valid:
            await self.close(code=4001)
            return

        await self.channel_layer.group_add(self.room_group_name, self.channel_name)
        # NEW: add per-user group
        await self.channel_layer.group_add(f"user_{self.nickname}", self.channel_name)

        await self.accept()

        #players = await self.get_players_list()
        ACTIVE_PLAYERS.setdefault(self.room_code, set()).add(self.nickname)
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                "type": "room_message",
                "event": "player_list",
                "data": {"players": list(ACTIVE_PLAYERS[self.room_code])},
            },
        )

        state = await self.get_state()
        await self.send(text_data=json.dumps({
            "type": "initial_state",
            "data": state,
            "nickname": self.nickname
        }))

    @sync_to_async
    def check_player_in_room(self, nickname):
        from .models import Room
        try:
            room = Room.objects.prefetch_related("players").get(code=self.room_code)
            return room.players.filter(nickname=nickname).exists()
        except Room.DoesNotExist:
            return False

    async def disconnect(self, close_code):
        await self.channel_layer.group_discard(self.room_group_name, self.channel_name)
        # NEW: remove personal group
        await self.channel_layer.group_discard(f"user_{self.nickname}", self.channel_name)

        if hasattr(self, "nickname"):
            if self.room_code in ACTIVE_PLAYERS and self.nickname in ACTIVE_PLAYERS[self.room_code]:
                ACTIVE_PLAYERS[self.room_code].remove(self.nickname)
                await self.channel_layer.group_send(
                    self.room_group_name,
                    {
                        "type": "room_message",
                        "event": "player_list",
                        "data": list(ACTIVE_PLAYERS[self.room_code]),
                    },
                )

    async def receive(self, text_data):
        data = json.loads(text_data)
        action = data.get("action")

        if action == "start_game":
            asyncio.create_task(self.run_game())
        elif action == "submit":
            await self.handle_submission(data)
        elif action == "vote":
            await self.handle_vote(data)
        elif action == "ping":
            await self.send(text_data=json.dumps({
                "type": "pong",
                "nickname": self.nickname
            }))

    # ---------- Game Orchestration ----------

    async def run_game(self):
        room = await self.get_room()
        total_rounds = getattr(room, "total_rounds", 3)

        await self.set_room_started(True)
        await self.broadcast_state()

        for round_number in range(1, total_rounds + 1):
            idea = random.choice(IDEAS)
            round_obj = await self.create_round(round_number, idea)

            players = await self.get_players_list()
            if len(players) < 2:
                await self.send_system_message("Not enough players to continue.")
                break

            pairings = self.pair_players(players)
            await self.create_matches(round_obj, pairings)


            pair_ideas = {}
            for pair in pairings:
                pair_ideas[pair["match_id"]] = random.choice(IDEAS)
            # NEW: Send each player their personal prompt privately
            for pair in pairings:
                a = pair["a"]
                b = pair["b"]
                match_id = pair["match_id"]
                idea = pair_ideas[match_id]
                # Send to player A
                if a:
                    await self.channel_layer.group_send(
                        f"user_{a}",
                        {
                            "type": "room_message",
                            "event": "round_start",
                            "data": {
                                "round": round_number,
                                "idea": idea,
                                "match_id": match_id,
                                "opponent": b,
                                "prompt_seconds": PROMPT_SECONDS,
                            },
                        },
                    )

                # Send to player B
                if b:
                    await self.channel_layer.group_send(
                        f"user_{b}",
                        {
                            "type": "room_message",
                            "event": "round_start",
                            "data": {
                                "round": round_number,
                                "idea": idea,
                                "match_id": match_id,
                                "opponent": a,
                                "prompt_seconds": PROMPT_SECONDS,
                            },
                        },
                    )

            await asyncio.sleep(PROMPT_SECONDS)

            submissions = await self.get_round_submissions(round_obj)
            voting_payload = await self.build_voting_payload(pairings, submissions)

            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    "type": "room_message",
                    "event": "voting_start",
                    "data": {
                        "round": round_number,
                        "matches": voting_payload,
                        "vote_seconds": VOTE_SECONDS,
                    },
                },
            )

            await asyncio.sleep(VOTE_SECONDS)

            tally = await self.tally_votes_and_update_scores(round_obj, pairings)
            leaderboard = await self.get_leaderboard()
            await self.channel_layer.group_send(
                self.room_group_name,
                {
                    "type": "room_message",
                    "event": "round_end",
                    "data": {
                        "round": round_number,
                        "tally": tally,
                        "leaderboard": leaderboard,
                    },
                },
            )
            await asyncio.sleep(7)
        await self.set_room_started(False)
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                "type": "room_message",
                "event": "game_over",
                "data": {"leaderboard": await self.get_leaderboard()},
            },
        )
        await self.cleanup_rounds()
        
    @sync_to_async
    def cleanup_rounds(self):
        from .models import Round
        """
        Deletes all rounds and related submissions for this room after the game ends.
        """
        try:
            Round.objects.all().delete()
        except Exception as e:
            print(f"Room {self.room_code} does not exist for cleanup.")
    async def broadcast_state(self):
        state = await self.get_state()
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                "type": "room_message",
                "event": "state_update",
                "data": state,
            },
        )

    @sync_to_async
    def build_voting_payload(self, pairings, submissions):
        voting_payload = []
        for p in pairings:
            a_data = submissions.get(p["a"]) if p["a"] else None
            b_data = submissions.get(p["b"]) if p["b"] else None
            voting_payload.append({
                "match_id": p["match_id"],
                "a": a_data,
                "b": b_data,
            })
        return voting_payload

    def pair_players(self, players):
        nicknames = [p["nickname"] for p in players]
        random.shuffle(nicknames)
        pairings = []
        i = 0
        match_idx = 1
        while i < len(nicknames) - 1:
            pairings.append({"match_id": f"m{match_idx}", "a": nicknames[i], "b": nicknames[i + 1]})
            i += 2
            match_idx += 1
        if i == len(nicknames) - 1:
            pairings.append({"match_id": f"m{match_idx}", "a": nicknames[i], "b": None})
        return pairings

    # ---------- DB Methods ----------
    @sync_to_async
    def get_room(self):
        from .models import Room
        return Room.objects.get(code=self.room_code)

    @sync_to_async
    def set_room_started(self, val: bool):
        from .models import Room
        room = Room.objects.get(code=self.room_code)
        room.started = val
        room.save()

    @sync_to_async
    def create_round(self, number, idea):
        from .models import Room, Round
        room = Room.objects.get(code=self.room_code)
        return Round.objects.create(room=room, number=number, vague_idea=idea)

    @sync_to_async
    def create_matches(self, round_obj, pairings):
        return True

    @sync_to_async
    def get_players_list(self):
        from .models import Room
        room = Room.objects.prefetch_related("players").get(code=self.room_code)
        return [{"nickname": p.nickname, "score": p.score} for p in room.players.all()]

    @sync_to_async
    def save_submission(self, round_number, player_nickname, match_id, prompt_text, image_url=None):
        from .models import Room, Round, Player, Submission
        from generation.utils import generate_image, check_job_status
        room = Room.objects.get(code=self.room_code)
        r = Round.objects.get(room=room, number=round_number)
        player = Player.objects.get(nickname=player_nickname, room=room)
        job_id = generate_image(prompt_text)
        result_url = check_job_status(job_id)
        sub = Submission.objects.create(round=r, player=player, prompt_text=prompt_text, result_url=result_url)
        return {"submission_id": str(sub.id), "prompt_text": sub.prompt_text}

    @sync_to_async
    def get_round_submissions(self, round_obj):
        from .models import Submission
        subs = Submission.objects.filter(round=round_obj)
        return {s.player.nickname: {"id": str(s.id), "prompt": s.prompt_text, "votes": s.votes, "result_url":s.result_url} for s in subs}

    @sync_to_async
    def record_vote_db(self, voter_nickname, submission_id):
        from .models import Room, Player, Submission
        from voting.models import Vote
        room = Room.objects.get(code=self.room_code)
        voter = Player.objects.get(nickname=voter_nickname, room=room)
        try:
            submission = Submission.objects.get(id=submission_id, round__room=room)
        except Submission.DoesNotExist:
            return {"error": "submission not found"}
        Vote.objects.create(voter=voter, round=submission.round, submission=submission)
        submission.votes += 1
        submission.save()
        return {"ok": True}

    @sync_to_async
    def tally_votes_and_update_scores(self, round_obj, pairings):
        from .models import Room, Submission
        result = []
        for p in pairings:
            a = p["a"]
            b = p.get("b")
            room = Room.objects.get(code=self.room_code)
            r = round_obj
            sub_a = Submission.objects.filter(round=r, player__nickname=a, player__room=room).first()
            sub_b = Submission.objects.filter(round=r, player__nickname=b, player__room=room).first() if b else None

            votes_a = sub_a.votes if sub_a else 0
            votes_b = sub_b.votes if sub_b else 0
            if sub_a:
                sub_a.player.score += votes_a
                sub_a.player.save()
            if sub_b:
                sub_b.player.score += votes_b
                sub_b.player.save()

            result.append({
                "match_id": p["match_id"],
                "a": {"nickname": a, "submission_id": str(sub_a.id) if sub_a else None, "votes": votes_a},
                "b": {"nickname": b, "submission_id": str(sub_b.id) if sub_b else None, "votes": votes_b},
            })
        return result

    @sync_to_async
    def get_leaderboard(self):
        from .models import Room
        room = Room.objects.prefetch_related("players").get(code=self.room_code)
        players = room.players.order_by("-score")
        return [{"nickname": p.nickname, "score": p.score} for p in players]

    # ---------- Handlers ----------

    async def handle_submission(self, data):
        round_num = data.get("round")
        match_id = data.get("match_id")
        prompt = data.get("prompt")
        nickname = data.get("nickname", self.nickname)
        saved = await self.save_submission(round_num, nickname, match_id, prompt, image_url=None)
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                "type": "room_message",
                "event": "submission_received",
                "data": {"nickname": nickname, "submission": saved, "match_id": match_id},
            },
        )

    async def handle_vote(self, data):
        submission_id = data.get("submission_id")
        voter = data.get("voter", self.nickname)
        res = await self.record_vote_db(voter, submission_id)
        await self.channel_layer.group_send(
            self.room_group_name,
            {
                "type": "room_message",
                "event": "vote_registered",
                "data": {"submission_id": submission_id, "voter": voter, "result": res},
            },
        )

    async def room_message(self, event):
        await self.send(text_data=json.dumps({"type": event["event"], "data": event["data"]}))

    async def send_system_message(self, text):
        await self.channel_layer.group_send(
            self.room_group_name,
            {"type": "room_message", "event": "system", "data": {"message": text}},
        )

    @sync_to_async
    def get_state(self):
        from .models import Room
        try:
            room = Room.objects.prefetch_related('players', 'rounds__submissions').get(code=self.room_code)
        except Room.DoesNotExist:
            return {'error': 'Room not found'}

        rounds_data = []
        for r in room.rounds.all().order_by('-id')[:1]:
            submissions = [
                {
                    'player': s.player.nickname,
                    'prompt': s.prompt_text,
                    'votes': s.votes
                }
                for s in r.submissions.all()
            ]
            rounds_data.append({
                'id': r.id,
                'vague_idea': r.vague_idea,
                'voting_started': r.voting_started,
                'ended': r.ended,
                'submissions': submissions
            })

        return {
            'room': room.code,
            'started': room.started,
            'players': [{'nickname': p.nickname, 'score': p.score} for p in room.players.all()],
            'rounds': rounds_data
        }
