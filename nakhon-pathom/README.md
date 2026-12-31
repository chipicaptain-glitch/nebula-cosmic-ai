# Nakhon Pathom, a walkable 3D town

A web page with the town around Phra Pathom Chedi as it is now: 30,332 buildings, 9,117 stretches of road, railway tracks, canals and shop names from the December 2026 map, plus a hand-modelled stupa, Sanam Chan Palace, the railway station and Phra Prathon.
Works on a phone. Drag to turn, pinch to zoom, slide the time from morning to night, switch on the festival lights.

    cd web && python3 -m http.server 8000      # then open http://localhost:8000

`index.html` is the viewer, `game.html` is the game (below). three.js 0.180.0 comes from jsDelivr, fonts from Google Fonts. There is no build step.

| File | What it makes |
|---|---|
| `web/js/temple.js`, `kit.js` | the stupa, gallery, vihans, bell towers; shared mesh and shader helpers |
| `web/js/city.js` | ground, buildings with facades by use, trees, water |
| `web/js/town.js` | road markings, tracks, shop signs, wires, lamps, fuel stations, station, tents, traffic |
| `web/js/places.js`, `sky.js`, `main.js` | palace and Phra Prathon, sun and sky, page and camera |
| `web/js/landmarks.js` | places modelled from photographs: mall, both station halls, hospital, schools, temples, church, bridge, university buildings, court, zoo |
| `web/js/play.js`, `world.js`, `cars.js`, `crowd.js`, `people.js`, `campus.js`, `sound.js` | the game: controls and screens, collisions and routes, vehicles, traffic and passers-by, people, school gates and pitches, sound |
| `web/js/ui.js`, `web/data/ui/` | what the screens of the game are made of: line icons, cards and rows, and pictures of the cars, food, clothes and faces |
| `web/js/doors.js`, `rooms.js`, `inside.js` | a door for every building, going in and out, what is inside |
| `web/js/food.js` | what is sold to eat and drink, holding it, eating it |
| `web/js/fun.js` | jump ramps, turbo, drifting and the town events |
| `web/js/gang.js` | gangs and the fight mode; nobody outside it can be touched |
| `web/js/phone.js`, `talk.js` | the phone with messages, calls for help and the camera; typed chat and what everybody is doing |
| `web/js/look.js`, `gear.js`, `tune.js` | clothes, hair and makeup; what is worn and carried; what can be changed on a car |
| `web/js/quiz.js` | questions about Nakhon Pathom that an admin puts to everybody |
| `web/js/rail.js` | the train and the job of driving it |
| `web/js/areas.js`, `districts.js` | the maps besides the town: where each lies, how one travels, and what is modelled there from photographs |
| `web/js/fish.js` | fishing |
| `web/js/home.js`, `web/app.webmanifest` | the icon on the home screen, instead of an app to install |
| `web/js/net.js`, `web/config.js` | accounts, saved progress, other players |
| `web/js/signed.js` | where the browser remembers who is signed in; every page that signs in must use it |
| `web/js/club.js`, `halls.js` | names with a password, friends, the list of servers, admins; and the two menu pages for them |
| `web/js/voice.js`, `mic-tap.js` | talking with whoever stands near |
| `web/js/newyear.js` | the New Year event |
| `web/js/party.js` | the feast on the north plaza: tunnel of light, giant goat, bell, stage, sky lanterns, drones, own fireworks and the eight missions |
| `web/js/calls.js`, `storms.js` | what an admin can call down on the town, and what it does |
| `web/js/powers.js` | flying and the other powers admins have for themselves |
| `web/js/kru.js`, `statue.js` | the food company with its bag and riders, and the statue |
| `firebase/make-rules.js` | writes `firebase/database.rules.json`; edit the rules here. `web/rules.html` copies them on a phone or tablet, for pasting into the Firebase console |
| `tools/build_data.py`, `game_data.py` | turn the raw downloads into `web/data/` |
| `tools/build_zone.py` | the same for a district: `web/data/lp/` (Lam Phaya, Bang Len) and `web/data/ku/` (Kamphaeng Saen) |
| `tools/check_*.mjs` | quick checks without a screen or a database |
| `tools/people_convert.js`, `people_textures.py` | turn Microsoft Rocketbox avatars into `web/people/` |
| `tools/ui_pictures.js` | photographs the game's own models for the menus and writes `web/data/ui/`; run it again when a car, dish, hat or person changes (`NPM=/path/to/node_modules node tools/ui_pictures.js`) |

`NPT_RAW=/path/to/raw PYTHONHASHSEED=1 python3 tools/build_data.py buildings trees roads extras ground:far ground:city ground:temple ground:palace clear`, then `python3 tools/tracks.py` (`clear` cuts houses back from the streets and out of each other: the two surveys do not agree, and 4,160 houses stood on a road)
`NPT_RAW=/path/to/raw python3 tools/game_data.py`
`NPT_RAW=/path/to/raw/of/the/districts python3 tools/build_zone.py lp` (or `ku`)
The raw downloads are not included.

## The game

Walk, run, drive, work for coins, buy things, race, and play with friends in a town of your own. 48 real places to check in at.

- **Jobs (`life.js`):** motorcycle taxi, food rider, parcel van, songthaew, ambulance, fire engine, police, town clean-up. Each lends its vehicle and uniform, tasks keep coming until you quit, and every five jobs raise the pay by 10% up to level 10.
- **Inside every building (`doors.js`, `rooms.js`, `inside.js`):** each of the 30,210 mapped buildings has at least one door, 45,229 in all; a row of shophouses has one per unit. Most stand open and are walked through; temples, modelled landmarks and 371 doors with no space of their own behind them have a button instead, and their room is kept under the ground. A room is built when somebody comes near (six at most) and thrown away afterwards. The sign over the door decides what is inside (`KINDS`: about 30 sorts, from noodle shop to church), otherwise the kind of building does.
- **Districts (`areas.js`, `districts.js`):** Lam Phaya in Bang Len (floating market, Wat Lam Phaya, hanging footbridge, fishing ponds) and Kamphaeng Saen (pink trumpet tree road, insect park, Phra Phirun pond, the university gate, evening street stalls). One map is open at a time, because a tablet cannot hold two: driving to the end of a main road, or the page *ไปที่*, saves and opens the page again over there with the same car on the same server. Positions travel in metres from the stupa, so everybody is on one map for `net.js`. Players in a district see each other only with the third set of database rules.
- **Fishing (`fish.js`):** any bank or jetty in Bang Len except in front of the temple, where fish are protected. Pull when the float goes under, hold to reel, let go before the line turns red. Nine kinds from 0.2 to 90 kg, 24 coins on average. Friends do not see the rod.
- **1,028 shops sell something:** food, coffee, groceries, medicine, clothes, gold. The menu follows the name on the sign where it says what is cooked. The shop page lists the nearest ones by kind.
- **Food (`food.js`):** 20 things. What is bought is in the hand, eaten with a button or Q, standing, walking or on a chair in the shop, and does its good when it is finished. Up to eight more wait in the bag. Friends see it: it travels in the `w` field with the clothes.
- **Stalls (`stalls.js`):** food and hat stalls in front of the stupa, a car yard on the main road. Food gives a few minutes of faster running, better pay and so on; clothes and cars stay with the account. You have to stand at the shop to buy.
- **Competitions:** a lap round the stupa block, across town to Sanam Chandra, motorcycles to Wat Phai Lom, a foot race, golden flags. Alone against three town racers, or invite the people online (20 seconds to join, then only people race).
- **Town events (`fun.js`):** a new one every three minutes, worked out from the clock, so everybody in town gets the same one at the same time without a server. In turn: *โปรยทาน* (150 coins with ribbons fall at the stupa front or near one of three temples), *รถทองโปรยเหรียญ* (a golden pickup drives 0.8 to 1.3 km through real streets and drops coins to drive over; parked cars on its way are put aside until it has passed) and *ล่าหีบสมบัติ* (a chest beside a street, found by the hot and cold text). A card offers it 12 seconds before; the coloured line under the money and the "แข่ง" menu lead there too. Counts of the other players come with the `e` field that races already used.
- **Driving for fun (`fun.js`, `drive` in `play.js`):** a turbo that refills by itself and faster with drifts and jumps, a drift button (Space on a keyboard, Shift for turbo) that scores angle and speed, and 12 ramps on real two-way streets at least 9.6 m wide with 84 m straight on both sides. Best jump and best drift are saved with the account.
- **Private servers (`net.js`):** a six-character code or a link `game.html?s=code`, up to 16 people. The owner can make all cars free, remove people and close it. Typed chat works only there; the shared town has ready-made phrases.
- **Servers (`halls.js`):** the menu lists the shared towns and every server players have opened to all, with how many are in each. A new one can take 2, 4, 6, 8, 12 or 16 people and be listed or by code only. The limit is held by the database rules (numbered places), not by the page.
- **Names and friends (`club.js`):** an account can be just a name and a password. There is no way to recover a lost password, because no address is asked for. Friends are added by name or from the list of people here, and only friends and admins can see where somebody is.
- **Admins (`club.js`):** four accounts in Firebase Authentication, one of them the owner. They sign in through two doors: a first code all four share, then a name with its own password. What Firebase holds for each is `code:password`, so neither half opens anything alone; the first code is also the password of an account called `gate`, which is how the page can ask about it. Their ids are in the code and the rules; the codes and passwords are nowhere in this repository. `game.html?admin` opens the sign-in. They can speak to everybody at the top of the screen, give coins, set the weather and the hour, call events and fireworks, invite everybody over, mute, remove or ban a player, and close a server. The owner can suspend the other three. Every one of these is checked by the rules.
- **Disasters and spells (`storms.js`):** an admin picks one on the page ภัยพิบัติ, for this server or for all. Earthquake, flood, tornado, meteors, lightning, blackout; double coins, low gravity, giants, mice, freeze, gather. Everybody is warned five seconds ahead and sees the same thing at the same moment, also people who come in late, because each is worked out from its start time alone. It travels in the `meet` node, so the database rules did not change. Nothing strikes within 165 m of the stupa, people in a race are left alone, and staying through a disaster pays 100 coins.
- **Powers (`powers.js`):** fly (V, or the button), run three times as fast, giant, mouse, unseen, through walls, any car for free. Players see them only on accounts in the list of admins, so a changed copy of the game cannot fake them for others. No flying within 62 m of the stupa.
- **Kru Guide Im Aroi Co., Ltd. (`kru.js`):** the food rider works for a made-up company, with its own badge, box on the bike, backpack, vest and helmet; up to three of its riders are about in the town. **Kru Duepang (`statue.js`)** stands in a small park; both come from a cartoon by the owner of this game.
- **Weather (`sky.js`):** sun, cloud, rain with wet streets, storm with lightning and thunder, fog, snow.
- **Voice (`voice.js`):** off until switched on. Up to nine nearby players (five on phones), heard to 45 m and fainter with distance. Sound goes straight between players (WebRTC, one public STUN server, so the players' network addresses are visible to each other); where that fails it goes through the database at telephone quality, about 5 KB a second while somebody speaks. Nothing is recorded. Tested with two Chromium pages on one machine, not on real iPhones or iPads or across networks.
- **New Year (`newyear.js`):** 25 December to 3 January, Thai time, or whenever an admin says. Numbers in lights, a countdown and a tree on the north plaza, one present a day with a party hat, twelve hidden boxes a day, fireworks every hour on the hour and for four minutes at midnight. `party.js` adds a tunnel of light, the goat of the year 2570, a bell, a stage with a band and sky lanterns; drones fly at :15 and :45 and right after the midnight fireworks. Everybody can light a firework, let a lantern go, dance and hold a sparkler, and those nearby see it: a short word (`ny~rocket~hue~key`) goes out in the live record's field `j`, the one the gang mode uses for blows, so nothing of this works while fighting. Eight missions a day pay 60 coins each; four give the 2027 glasses, all eight the goat band and 2,570 coins. Photographs get a frame. Check of the times and letters: `NPM=… node tools/check_party.mjs`.
Phone: always sideways, even with rotation locked (the page turns itself; it stands upright while you type). Drag on the left to walk, on the right to look. Keyboard: WASD or arrows, Shift to run, Space to jump or brake, E to get in and out.

It picks one of three ways to keep accounts, in this order:

| Where it runs | Accounts | Other players |
|---|---|---|
| your own site, `web/config.js` filled in | Google, Facebook, Apple, e-mail, phone, or as a guest | everyone on the site, in rooms |
| a Claude artifact | the visitor's Claude account | people the artifact is shared with who are signed in |
| anywhere else | none, progress stays in the browser | no |

### เปิดให้ทุกคนสมัครเล่น (Firebase ของคุณเอง)

1. เข้า https://console.firebase.google.com แล้วสร้างโปรเจกต์
2. Authentication > Sign-in method เปิดวิธีที่อยากให้ใช้ (Google กับอีเมลเปิดได้ทันที ส่วน Facebook กับ Apple ต้องไปขอรหัสจากเจ้านั้นก่อน)
3. Realtime Database > Create database เลือกสิงคโปร์ แบบ locked mode
4. Project settings > Your apps > Web คัดลอกค่า config มาใส่ใน `web/config.js` แล้วลบวิธีที่ไม่ได้เปิดออกจาก `providers` (ใส่ของโปรเจกต์ `nakhon-game` ไว้แล้ว)
5. วางเนื้อหาของ `firebase/database.rules.json` ในแท็บ Rules แล้วกด Publish (ไฟล์นี้เปลี่ยนเมื่อไรต้องวางใหม่ ถ้ายังเป็นชุดเก่า เกมเล่นได้ตามเดิมแต่สร้างเซิร์ฟส่วนตัวและคุยกันไม่ได้)
6. เปิดเว็บ เลือกทางใดทางหนึ่ง
   - ไม่มีคอม: GitHub Pages ที่ Settings > Pages > Deploy from a branch เลือก branch และ `/ (root)` แล้วเพิ่ม `ชื่อบัญชี.github.io` ใน Authentication > Settings > Authorized domains หน้าแรกคือ `index.html` ที่โฟลเดอร์บนสุดของ repo ทุกครั้งที่ push เว็บอัปเดตเอง แต่กฎต้องวางเอง
   - มีคอม: ที่โฟลเดอร์ `firebase` สั่ง `npx firebase-tools login` แล้ว `npx firebase-tools deploy --only hosting,database` ได้ทั้งเว็บและกฎ

ค่าใน config เปิดเผยได้ ตัวที่กันข้อมูลคือ `firebase/database.rules.json` ห้ามข้ามขั้นที่ 5
แผนฟรี (Spark) ออนไลน์พร้อมกันได้ [ไม่เกิน 100 คน](https://firebase.google.com/docs/database/usage/limits) ส่วนสมัครด้วยเบอร์โทร [ต้องใช้แผนจ่ายเงิน Blaze](https://firebase.google.com/pricing) คิดเงินต่อ SMS ถ้าใช้แผนฟรีให้ลบ `'phone'` ออก

Tested against the Firebase emulator with two browsers (sign-up, wrong password, saving, seeing each other, private servers, race invitations, chat, removing someone, refusing writes to someone else's data or server, and running on the previous rules). Real Google, Facebook, Apple and SMS sign-in have not been tested: they need a real project.

## The street race

`web/race.html` is a second game on the same town: three closed circuits on real streets, eight cars, always landscape on a phone. No account; best laps stay in the player's own browser.

| Circuit | Length | Streets |
| --- | --- | --- |
| วงแหวนองค์พระ | 1.82 km | ซ้ายพระ, หน้าพระ, ขวาพระ, หลังพระ |
| คตกฤช พุทธรักษา | 2.29 km | ขวาพระ, คตกฤช, ทวาราวดี, หน้าพระ, พุทธรักษา, ราชวิถี and two unnamed streets |
| ราชวิถี หน้าวัง | 3.18 km | ราชวิถี, หน้าวัง, พญาพาน, หลังพระ |

- `tools/tracks.py` lays the circuits on the street map and writes `web/data/tracks.json` (about 3 s).
- `web/js/track.js` lap geometry, the quickest line, barriers, fence, boards, stands. `racers.js` the three cars and their liveries. `pace.js` driving rules, rivals, driver aids. `fans.js` the crowd. `fx.js` tyre marks, smoke, sparks. `duo.js` and `lobby.js` two players. `race.js` the race and the screen.
- **Drifting.** Hold drift and steer in: the wheel sets the slide angle. Sparks turn blue, orange, then pink the longer it is held, and letting go gives a push that lasts longer for each colour. Steering the other way, held, swings the tail across. On easy the car keeps itself on the road and swings by itself in S-bends; on hard nothing helps.
- **Drift meeting** (the second kind of race, alone or with a friend). Points come from angle, speed and time spent sliding, half as much again beside the barrier or beside another sliding car, and linked drifts multiply up to five times. A hard hit loses the points not yet banked. The numbers are this game's own, not a real rulebook's. Rules are in `pace.js` (`mark`, `bank`, `spill`).
- Keys: W A S D or arrows, Space drift, Shift turbo, C camera, R back to the road, P pause. A gamepad works too, but has not been tried on a real one.
- **Two on one screen.** Left half and right half, each with its own car, camera, screen and shadow picture, in either kind of race, with or without the six rivals. No account or network needed. On a phone each half has its own wheel, brake, turbo and drift button. On a computer player 1 has W A S D, Space drift, left Shift turbo, R; player 2 has the arrows, Enter drift, right Shift turbo, Backspace. One gamepad goes to player 2, two gamepads to 1 and 2 (not tried on real ones). Whoever finishes first is driven on until the other is home, for a minute at most, and the score is kept until you leave the page. Split races save no personal records. In `race.js` a `player` holds hands, eyes and screen, and `halves` draws the town once per car: about 1.5 to 1.8 times the triangles of one view, so far detail is cut sooner.
- **Two players, two devices.** One opens a room, the other follows its link (`#room-k7m2`), looks up the owner's name in the list of open rooms, or types the four-letter code. `lobby.js` is the screens, `duo.js` the rooms and the sync. Each machine decides about its own car; one drives the rivals and the other takes over if it drops out. The start is called on a shared clock.
  - On claude.ai the page declares the `room` capability. Only people signed in to Claude whom the owner invited can meet there; a visitor with just a public link can race alone.
  - On your own website fill in `web/config.js` (Firebase, with Anonymous sign-in switched on) and deploy the rules in `firebase/`. Then anyone with the link can join without signing up.
  - With neither, two windows on one computer can race each other.
- Add `?shot` to get `window.api` for tests and filming.
- `teaser/race_film.js`, `race_sound.js` and `race_score.py` make the clip: every frame is the game itself, the engine and tyre sounds are the ones the game asked for, and the music is computed.

What is real: the course of every street, its name, the buildings and the canal beside it. What is not: the road closure, the event, the teams, the cars and their speeds. The road is widened to 7.6 to 12.4 m between barriers; on คตกฤช พุทธรักษา 23 small building footprints step back by up to 3.4 m, on ราชวิถี หน้าวัง 5 by up to 0.8 m. The barriers, fence and boards follow photographs of the Bang Saen street circuit.

## What is measured and what is not

- **From the map:** building outlines, roads, bridges, tracks, platforms, water, highway footbridges, traffic lights, car parks, fuel stations, shop names and positions.
- **From satellites:** ground and large-roof colours and the white tents (6 December 2026), building heights (2023), tree positions and heights.
- **Worked out:** the use of most buildings, which wall a sign hangs on, road widths by class, bridge heights.
- **Invented:** facade patterns, wall colours, rooftop clutter, poles and wires, lamp posts, parked cars, traffic, trains, the shape of the other shopping centres. In the game also the gates of most schools, flagpoles, people and how they walk about. The insides of all buildings, the menus and what each shop sells, the stalls, the car yard, the prices, the uniforms, all job tasks, the town events and the ramps are made up; the workplaces are the real places on the map.
- **From photographs:** the places in `landmarks.js`. Each stands on its mapped outline; proportions are read off the pictures, and backs, roofs and small ornament that no picture showed are guesses. The king's statue at Phrapathom Witthayalai and the pens in the zoo are placed by eye. No usable photograph was found of the Mueang police station, Thepakorn hospital, Bangkok Hospital Sanam Chan or most of the municipal schools, so those keep the generic look.
- **Stupa:** 120.45 m high, proportions measured from photographs, small ornament simplified. The older stupa inside is an impression.

## Sources

| Used for | Source |
|---|---|
| Buildings, roads, water, places | [Overture Maps](https://overturemaps.org) 2026-12-16.0, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL), Google Open Buildings (CC BY 4.0), Microsoft ML Buildings (ODbL), Overture Places |
| Building heights | [Google Open Buildings 2.5D Temporal](https://sites.research.google/gr/open-buildings/temporal/), 2023 (CC BY 4.0) |
| Trees | [Meta/WRI Canopy Height](https://registry.opendata.aws/dataforgood-fb-forests/) (CC BY 4.0) |
| Ground colour | contains modified Copernicus Sentinel data 2026 (Sentinel-2, 6 December 2026) |
| History and dimensions | Thai Wikipedia, [Dhammathai](https://www.dhammathai.org/watthai/dbview.php?No=13), [Silpa Wattanatham](https://www.silpa-mag.com/?p=144387), [Thairath](https://www.thairath.co.th/money/business_marketing/trends/2767277) |
| Shapes (photographs looked at, none included) | Wikimedia Commons users Preecha.MJ, กสิณธร ราชโอรส, Disthan, Supanut Arunoprayote, Z3144228 and the Nakhon Pathom Hospital picture; centralpattana.co.th, thelist.group, bangkokbiznews.com, tsco.or.th, rn.ac.th, nc.ac.th, lemon8-app.com, online-news.biz, sangha14.org, khunnaiver.blogspot.com, palanla.com, catholichaab.com, pantip.com, nakhonpathomcity.go.th, travel.trueid.net |
| People and their movements | [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), MIT licence, © 2020 Microsoft; reduced and re-packed |

`web/data/buildings.json`, `roads.json`, `town.json` and `play.json` are derived from OpenStreetMap and stay under the ODbL.

## Teaser

`teaser/` makes the 31-second landscape teaser. The pictures are filmed inside the running game with free cameras, the music and sounds are written in numpy, and nothing comes from a video or music generator. The voice-over is Microsoft's synthetic Thai voice (Niwat).

```sh
cd teaser                                   # needs playwright, numpy, scipy, Pillow, ffmpeg
for s in "dawn 144" "climb 144" "pass 36" "side 36" "bike 36" "bridge 36" "rajini 36" "station 36" "palace 36" "central 36" \
         "phrapathom 18" "hospital 18" "church 18" "vihara 18" "cast 72" "night 216"; do set -- $s; node shoot.js $1 0 $2 frames; done
node text.js fonts words                    # fonts: kanit500.ttf, kanit600.ttf, srisakdi700.ttf from Google Fonts (OFL)
python3 score.py score.wav
python3 speak.py lines.json voice/m && python3 voice.py score.wav lines.json voice/m mix.wav      # Thai voice-over, optional
python3 comp.py frames words mix.wav teaser.mp4                                                   # or score.wav for music alone
```

### The second one, being played

54 seconds of the game with its own camera, map and buttons. `play_film.js` steps the game one frame at a time and works the real joystick and buttons with two scripted thumbs, so what is said on the screen (coins, places, 3-2-1, first across the line) is what the game itself said. `play_cut.json` holds the cuts, the lines spoken and the captions.

```sh
for s in start gate hall sleep cave jobs win fire cop shop gt count final drift pals hello night; do node play_film.js $s frames; done
node text.js fonts words
python3 play_score.py music.wav && python3 play_sound.py frames music.wav both.wav          # the music, then what the game would have sounded like
python3 -c "import json; json.dump(json.load(open('play_cut.json'))['voice'], open('said.json', 'w'))"
python3 speak.py said.json voice/n && python3 voice.py both.wav said.json voice/n mix.wav play,title,open,date
python3 play_comp.py frames words mix.wav trailer2.mp4
```

The four friends in it are staged: they are drawn by the game's own code for other players, but nobody was at the other end.

The line-up of ten characters is staged for the camera. The frames and the finished film are not kept in the repository.

### The update film

44 seconds of what was added after the second trailer: walking into any building, the shops, food in the hand, the town events, the ramps, the new menus and going to a friend. It is made the same way, with the shots in `update_shots.js`, the cuts and lines in `update_cut.json` and the music in `update_score.py`. `CUT=update_cut.json` tells the sound and the assembly which film it is.

```sh
export CUT=update_cut.json SIZE=960x540 DPR=2                                  # a small screen filmed sharp, so the buttons are big enough to read on a phone
for s in enter home fruit hair jewel buy eat stroll rain gold chest jump pages friends dusk; do node play_film.js $s frames; done
node text.js fonts words
python3 update_score.py music.wav && python3 play_sound.py frames music.wav both.wav
python3 -c "import json; json.dump(json.load(open('update_cut.json'))['voice'], open('said.json', 'w'))"
python3 speak.py said.json voice/u && python3 voice.py both.wav said.json voice/u mix.wav new,title,open
python3 play_comp.py frames words mix.wav update.mp4
```

The three friends are staged here too, and each event was started at the moment the camera needed it. In the game an event comes round every three minutes.

### Both update films in one

68 seconds: New Year, presents, servers, friends, the microphone and signing up with only a name, then everything from the first update film, filmed again with today's menus. The new shots are in `update2_shots.js`, the cuts and lines in `update2_cut.json`, and `update2_score.py` puts a new opening before the first film's music. The steps are the ones above with `CUT=update2_cut.json` and these shots:

```sh
for s in year gift box servers pals mic name enter home fruit hair jewel buy eat stroll rain gold chest jump pages last; do node play_film.js $s frames; done
```

It is sent as one small 720p file, so a phone on a slow line can start it while it loads:

```sh
for n in 1 2; do ffmpeg -y -i master.mp4 -vf scale=1280:720:flags=lanczos -c:v libx264 -preset slower -b:v 1100k -maxrate 2600k -bufsize 5200k -pix_fmt yuv420p -pass $n -c:a aac -b:a 96k -movflags +faststart update2.mp4; done
```

The other players, the list of servers and the voices' marks are staged: those pages are the game's own, filled in for the camera. The countdown is the game's own at a clock set to New Year's Eve.

### How to get in

35 seconds, upright, for TikTok: real phone screenshots with a ring round what to press and a zoom into it. TikTok's own browser refuses the game page, so the clip shows copying the link and opening it in Safari. `SIZE=844x390 node play_film.js start <folder>` films the game as a phone shows it, `how_film.js` draws the frames, `how_sound.py` makes the music and the taps, and `how_cut.json` holds every time, ring and line. The screenshots are not in the repo.
