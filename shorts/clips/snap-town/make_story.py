import json, base64, sys
# Snap Town: in this town, when you snap your fingers, day turns into night (and back).
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()

VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
S = 0.4
cast = {
    'hero': dict(VY, scale=S), 'heroI': dict(VY),
    'sp1': {'preset': 'girl', 'scale': S}, 'sp2': {'preset': 'dad', 'scale': S},
    'p1': {'preset': 'girl'}, 'p2': {'preset': 'boy'}, 'p3': {'preset': 'worker'},
    'dj': {'preset': 'gamer', 'shirt': '#e8352e', 'hat': 'cap_back', 'hatColor': '#ffd400', 'headphones': '#222222', 'extras': ['shades']},
    'tch': {'preset': 'teacher'}, 'mom': {'preset': 'mom'}, 'mayor': {'preset': 'mayor'},
    'gma': {'preset': 'grandma', 'expr': 'happy'},
}

shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)

def snapdo(at):
    return [{'do': 'point', 'at': at, 'dur': 0.5}]
def snap(at, to=None):
    fx = [{'sfx': 'tick', 'at': at, 'gain': 1.0}, {'punch': 0.08, 'at': at}]
    if to: fx.append({'mood': to, 'at': at})
    return fx
def strobe(at, every=0.25):
    return [{'flicker': ['day', 'night'], 'at': at, 'every': every, 'until': 'end'}]

NOSNAP = {'sign': {'text': 'NO\nSNAPPING', 'icon': 'clap', 'slash': True}, 'until': 'end'}
STREET3 = {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}
H = [0, .3, 6.0]
P = [0, 0, 8.4]
# ---------------- ACT 1: rule
shot('street', ['In this town,', 'when you snap', 'your *fingers...*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'smirk', 'do': snapdo('fingers...')}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, snap('fingers...'))
shot('street', ['day', 'turns into', '*night.*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'cool'}},
     {'on': 'hero', 'shot': 'cowboy', 'move': 'push'}, snap('night.', 'night'))
shot('street', ['Snap again...', '*morning.*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'happy', 'do': snapdo('morning.')}},
     {'on': 'hero', 'shot': 'cowboy', 'move': 'push'}, snap('morning.', 'day'), mood='night')
shot('street', ['So nobody', '*snaps.*'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'scared'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'sus'},
      'hero': {'at': [0, .3, 5.6], 'face': 'front', 'expr': 'smirk'}},
     STREET3, [dict(NOSNAP, at='snaps.')])
shot('street', ['But Captain Story', 'had a', '*plan.*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'evil', 'do': [{'do': 'think', 'at': 0, 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'bulb': 'hero', 'at': 'plan.'}])
# ---------------- ACT 2: abuse
T = [0, 0, 2.0]
shot('classroom', ['Monday.', 'Math class.', 'Two *hours* left.'],
     {'tch': {'at': T, 'face': 'front', 'expr': 'talk', 'do': [{'do': 'talk', 'at': 0, 'dur': 2.4}]}},
     {'on': 'tch', 'shot': 'full', 'move': 'push'}, [{'icon': 'clock', 'on': 'tch', 'at': 'hours', 'dur': 1.0}], setOpts={'board': 'MATH\n2 + 2 = ?'})
shot('classroom', ['*Snap.*', '"Oh!', 'Goodnight, class!"'],
     {'tch': {'at': T, 'face': 'front', 'expr': 'sleepy', 'do': [{'do': 'yawn', 'at': 'Oh!', 'dur': 1.2}, {'do': 'wave', 'at': 'Goodnight, class!', 'dur': 1.0}]}},
     {'on': 'tch', 'shot': 'full', 'move': 'push'}, snap('Snap.', 'night') + [{'say': 'Goodnight!', 'on': 'tch', 'at': 'Goodnight, class!', 'dur': 1.0}],
     setOpts={'board': 'MATH\n2 + 2 = ?'})
shot('bedroom', ['Tuesday.', 'Bedtime', 'at *eight.*'],
     {'mom': {'spot': 'center', 'face': 'front', 'expr': 'angry', 'do': [{'do': 'point', 'at': 'eight.', 'dur': 0.8}]}},
     {'on': 'mom', 'shot': 'full', 'move': 'push'}, [{'icon': 'clock', 'on': 'mom', 'at': 'eight.', 'dur': 1.0}], mood='night')
shot('bedroom', ['*Snap.*', 'Morning.', 'No bedtime!'],
     {'heroI': {'spot': 'center', 'face': 'front', 'expr': 'evil', 'do': snapdo('Snap.') + [{'do': 'cheer', 'at': 'No bedtime!', 'dur': 1.0}]}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, snap('Snap.', 'day'), mood='night')
shot('living_room', ['He played games', 'for *three days*', 'straight.'],
     {'heroI': {'spot': 'sofa', 'expr': 'happy', 'hold': 'phone'}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, strobe(0, 0.5) + [{'icon': 'star', 'on': 'heroI', 'at': 'three days', 'dur': 1.0}])
# ---------------- ACT 3: business
shot('street', ['Then he', 'started', 'a *business.*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'proud', 'do': [{'do': 'salute', 'at': 'business.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'sign': {'text': 'NAP\nTAXI', 'icon': 'sleep', 'slash': False}, 'at': 'business.', 'until': 'end'}])
shot('office', ['Tired', 'at *work?*'],
     {'p3': {'spot': 'center', 'face': 'front', 'expr': 'sleepy', 'do': [{'do': 'yawn', 'at': 'work?', 'dur': 1.2}]}},
     {'on': 'p3', 'shot': 'full', 'move': 'push'}, [{'icon': 'yawn', 'on': 'p3', 'at': 'work?', 'dur': 1.0}])
shot('office', ['*Snap.*', 'Night.', 'Nap time.'],
     {'p3': {'spot': 'center', 'face': 'front', 'expr': 'asleep', 'do': [{'do': 'sleepstand', 'at': 'Nap time.', 'dur': 0.6, 'hold': True}]}},
     {'on': 'p3', 'shot': 'full', 'move': 'push'}, snap('Snap.', 'night') + [{'icon': 'zzz', 'on': 'p3', 'at': 'Nap time.', 'dur': 1.4}, {'sfx': 'snore', 'at': 'Nap time.'}])
shot('street', ['He was', 'the *richest*', 'kid in town.'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'cool', 'do': [{'do': 'flex', 'at': 'richest', 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'angle': 'low', 'move': 'push'}, [{'icon': 'dollar', 'on': 'hero', 'at': 'richest', 'dur': 1.2}],
     props=[{'type': 'money', 'at': [0.5, 0.3, 6.4], 'scale': 0.5}])
# ---------------- ACT 4: turn
shot('plaza', ['Then', 'a DJ', 'came to town.'],
     {'dj': {'spot': 'podium', 'expr': 'cool', 'do': [{'do': 'dance', 'at': 0, 'dur': 2.4}]}},
     {'on': 'dj', 'shot': 'medium', 'move': 'push'}, [{'icon': 'note', 'on': 'dj', 'at': 'came to town.', 'dur': 1.0}], setOpts={'stage': True})
shot('plaza', ['He snapped', '*to the beat.*'],
     {'dj': {'spot': 'podium', 'expr': 'laugh', 'do': [{'do': 'dance', 'at': 0, 'dur': 2.4}]}},
     {'on': 'dj', 'shot': 'medium', 'move': 'handheld'}, strobe('to the beat.', 0.22) + [{'sfx': 'tick', 'at': 'to the beat.'}], setOpts={'stage': True})
shot('plaza', ['Day.', 'Night.', 'Day. *Night.*'],
     {'p1': {'at': [-1.2, 0, 8.4], 'face': 'front', 'expr': 'dizzy'}, 'p2': {'at': [1.2, 0, 8.4], 'face': 'front', 'expr': 'dizzy'}},
     {'on': ['p1', 'p2'], 'shot': 'full', 'move': 'handheld'}, strobe(0, 0.2))
shot('farm', ['Roosters', 'went', '*crazy.*'],
     {}, {'on': [0, 1.0, 2.0], 'shot': 'full', 'move': 'handheld'}, strobe(0, 0.2) + [{'icon': 'exclaim', 'pos': [0.5, 0.3], 'at': 'crazy.', 'dur': 0.8}],
     props=[{'type': 'rooster', 'at': [0, 0, 2.0], 'scale': 1.6}])
shot('plaza', ['The mayor', 'got', '*jet lag.*'],
     {'mayor': {'at': P, 'face': 'front', 'expr': 'dizzy', 'do': [{'do': 'spin', 'at': 'jet lag.', 'dur': 1.0}]}},
     {'on': 'mayor', 'shot': 'full', 'move': 'push'}, strobe(0, 0.3))
# ---------------- ACT 5: law
shot('plaza', ['So he', 'made a', '*new law.*'],
     {'mayor': {'spot': 'podium', 'expr': 'furious', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'new law.', 'times': 2}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, setOpts={'stage': True})
shot('plaza', ['No.', 'More.', '*Snapping.*'],
     {'mayor': {'spot': 'podium', 'expr': 'angry', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'No.'}, {'do': 'slam', 'at': 'More.'}, {'do': 'slam', 'at': 'Snapping.'}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, [dict(NOSNAP, at='Snapping.')], setOpts={'stage': True})
shot('street', ['Everyone', 'wore', '*mittens.*'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'sad'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'sad'}},
     STREET3, [dict(NOSNAP, at=0, instant=True)])
shot('street', ["Captain's", 'business', 'was *over.*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'sad', 'do': [{'do': 'shrug', 'at': 'over.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'pull'}, [{'sfx': 'boop', 'at': 'over.'}], mood='sunset')
# ---------------- ACT 6: grandma
shot('living_room', ['Then grandma', 'heard', 'her *favorite song.*'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'love'}},
     {'on': 'gma', 'shot': 'full', 'move': 'push'}, [{'icon': 'note', 'on': 'gma', 'at': 'favorite song.', 'dur': 1.2}])
shot('living_room', ['She', 'snapped', '*along.*'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'laugh', 'do': [{'do': 'dance', 'at': 'snapped', 'dur': 2.4}]}},
     {'on': 'gma', 'shot': 'medium', 'move': 'handheld'}, strobe('snapped', 0.22) + [{'sfx': 'tick', 'at': 'snapped'}])
shot('living_room', ['For', '*three hours.*'],
     {'heroI': {'spot': 'center', 'face': 'front', 'expr': 'dizzy', 'do': [{'do': 'tremble', 'at': 0, 'dur': 2.0}]}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'zoom-in'}, strobe(0, 0.18) + [{'icon': 'clock', 'on': 'heroI', 'at': 'three hours.', 'dur': 1.0}])
shot('plaza', ['The town', 'lived', '*two thousand* days.'],
     {}, {'on': [0, 1.6, 8], 'shot': 'wide', 'angle': 'high', 'move': 'crane-up'}, strobe(0, 0.15) + [{'stamp': '2,000 DAYS', 'at': 'two thousand'}])
# ---------------- ACT 7: button
shot('plaza', ['That was', 'last', '*Tuesday.*'], {}, {'on': [0, 1.6, 8], 'shot': 'wide', 'move': 'static'},
     [{'title': 'LAST TUESDAY', 'at': 0, 'dur': 2.2}], mood='sunset')
shot('plaza', ['Everyone', 'is now', '*five years* older.'],
     {'p1': {'at': [-1.2, 0, 8.4], 'face': 'front', 'expr': 'shock'}, 'p2': {'at': [1.2, 0, 8.4], 'face': 'front', 'expr': 'shock'}},
     {'on': ['p1', 'p2'], 'shot': 'full', 'move': 'push'}, [{'icon': 'exclaim', 'on': 'p1', 'at': 'five years', 'dur': 0.8}])
shot('bedroom', ['And Captain?', 'Still', '*sleepy.*'],
     {'heroI': {'spot': 'center', 'face': 'front', 'expr': 'sleepy', 'do': [{'do': 'yawn', 'at': 'sleepy.', 'dur': 1.4}]}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, [{'icon': 'zzz', 'on': 'heroI', 'at': 'sleepy.', 'dur': 1.4}, {'glint': 'heroI', 'at': 'Still'}],
     mood='night', hold=0.8, out='fade')

story = {'title': 'Snap Town',
         'logline': 'In a town where a finger snap flips day and night, Captain runs a nap taxi until grandma snaps along to her favorite song.',
         'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
json.dump(story, open(OUT, 'w'))
print(len(shots), 'shots')
