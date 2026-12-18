import json, base64, sys
# Yawn Town: in this town, when you yawn, everyone who sees it falls asleep.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()

VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
S = 0.4
cast = {
    'hero': dict(VY, scale=S), 'heroI': dict(VY),
    'sp1': {'preset': 'girl', 'scale': S}, 'sp2': {'preset': 'dad', 'scale': S},
    'p1': {'preset': 'girl'}, 'p2': {'preset': 'boy'}, 'p3': {'preset': 'dad'}, 'p4': {'preset': 'worker'},
    'tch': {'preset': 'teacher'}, 'mom': {'preset': 'mom'}, 'mayor': {'preset': 'mayor'},
    'gma': {'preset': 'grandma', 'expr': 'happy'},
}

shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)

def yawn(who, at):
    return [{'icon': 'yawn', 'on': who, 'at': at, 'dur': 1.0}]
def nap(at):
    return [{'do': 'sleepstand', 'at': at, 'dur': 0.6, 'hold': True}, {'expr': 'asleep', 'at': at}]
def zzz(who, at, dur=1.4):
    return [{'icon': 'zzz', 'on': who, 'at': at, 'dur': dur}]

NOYAWN = {'sign': {'text': 'NO\nYAWNING', 'icon': 'yawn', 'slash': True}, 'until': 'end'}
STREET3 = {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}
# ---------------- ACT 1: rule
shot('street', ['In this town,', 'when you', '*yawn...*'],
     {'hero': {'at': [0, .3, 5.8], 'face': 'front', 'expr': 'sleepy', 'do': [{'do': 'yawn', 'at': 'yawn...', 'dur': 1.2}, {'expr': 'yawn', 'at': 'yawn...'}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, yawn('hero', 'yawn...'))
shot('plaza', ['everyone who sees it', 'falls *asleep.*'],
     {'p1': {'at': [-1.4, 0, 8.4], 'face': 'front', 'expr': 'surprised', 'do': nap('asleep.')},
      'p2': {'at': [0, 0, 8.6], 'face': 'front', 'expr': 'surprised', 'do': nap('asleep.')},
      'p3': {'at': [1.4, 0, 8.4], 'face': 'front', 'expr': 'surprised', 'do': nap('asleep.')}},
     {'on': ['p1', 'p3'], 'shot': 'full', 'move': 'push'}, zzz('p2', 'asleep.') + [{'sfx': 'boop', 'at': 'asleep.'}])
shot('plaza', ['Right where', 'they *stand.*'],
     {'p3': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'asleep', 'do': [{'do': 'sleepstand', 'at': 0, 'dur': 0.5, 'hold': True}]}},
     {'on': 'p3', 'shot': 'medium', 'move': 'push'}, zzz('p3', 'stand.'))
shot('street', ['So nobody', 'yawns', 'in *public.*'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'scared'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'sus'},
      'hero': {'at': [0, .3, 5.6], 'face': 'front', 'expr': 'smirk'}},
     STREET3, [dict(NOYAWN, at='public.')])
shot('street', ['But Captain Story', 'had a', '*plan.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'evil', 'do': [{'do': 'think', 'at': 0, 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'bulb': 'hero', 'at': 'plan.'}])
# ---------------- ACT 2: abuse
shot('classroom', ['Monday.', 'Surprise', '*math test.*'],
     {'tch': {'spot': 'teacher', 'expr': 'evil', 'do': [{'do': 'point', 'at': 'math test.', 'dur': 0.8}]}},
     {'on': 'tch', 'shot': 'full', 'move': 'push'}, [{'punch': 0.14, 'at': 'math test.'}], setOpts={'board': 'TEST\n7 x 8 = ?'})
shot('classroom', ['Captain', '*yawned.*'],
     {'heroI': {'at': [0, 0, 1.8], 'face': 'front', 'expr': 'smirk', 'do': [{'do': 'yawn', 'at': 'yawned.', 'dur': 1.2}, {'expr': 'yawn', 'at': 'yawned.'}]}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, yawn('heroI', 'yawned.'), setOpts={'board': 'TEST\n7 x 8 = ?'})
shot('classroom', ['The teacher', 'fell asleep', 'standing *up.*'],
     {'tch': {'spot': 'teacher', 'expr': 'blank', 'do': nap('fell asleep')}},
     {'on': 'tch', 'shot': 'full', 'move': 'push'}, zzz('tch', 'up.'), setOpts={'board': 'TEST\n7 x 8 = ?'})
shot('classroom', ['Test', '*cancelled.*'],
     {'heroI': {'at': [0, 0, 1.8], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'cheer', 'at': 'cancelled.', 'dur': 0.8}]}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, [{'stamp': 'CANCELLED!', 'at': 'cancelled.'}], setOpts={'board': 'TEST\n7 x 8 = ?'})
shot('bedroom', ['Tuesday.', '"Clean', 'your *room!*"'],
     {'mom': {'spot': 'center', 'face': 'front', 'expr': 'furious', 'do': [{'do': 'point', 'at': 'room!', 'dur': 0.8}]}},
     {'on': 'mom', 'shot': 'full', 'move': 'push'}, [{'icon': 'anger', 'on': 'mom', 'at': 'room!', 'dur': 0.8}])
shot('bedroom', ['One yawn,', 'and mom', 'was *snoring.*'],
     {'mom': {'spot': 'center', 'face': 'front', 'expr': 'surprised', 'do': nap('and mom')}},
     {'on': 'mom', 'shot': 'full', 'move': 'push'}, zzz('mom', 'snoring.', 1.6))
shot('living_room', ['He played games', '*all day.*'],
     {'heroI': {'spot': 'sofa', 'expr': 'happy', 'hold': 'phone'}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, [{'icon': 'star', 'on': 'heroI', 'at': 'all day.', 'dur': 1.0}])
# ---------------- ACT 3: business
shot('street', ['Wednesday,', 'he opened', 'a *business.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'proud', 'do': [{'do': 'salute', 'at': 'business.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'sign': {'text': 'SLEEP\nDOCTOR', 'icon': 'sleep', 'slash': False}, 'at': 'business.', 'until': 'end'}])
shot('bedroom', ['Kids', "won't go", 'to *bed?*'],
     {'p2': {'spot': 'center', 'face': 'front', 'expr': 'laugh', 'do': [{'do': 'jump', 'at': 0, 'dur': 0.7}, {'do': 'jump', 'at': 'to bed?', 'dur': 0.7}]}},
     {'on': 'p2', 'shot': 'full', 'move': 'push'}, [{'icon': 'exclaim', 'on': 'p2', 'at': 'bed?', 'dur': 0.8}], mood='night')
shot('bedroom', ['One yawn.', '*Done.*'],
     {'p2': {'spot': 'center', 'face': 'front', 'expr': 'surprised', 'do': nap('Done.')}},
     {'on': 'p2', 'shot': 'full', 'move': 'push'}, zzz('p2', 'Done.') + [{'sfx': 'ding', 'at': 'Done.'}], mood='night')
shot('living_room', ['Parents', 'cried', '*happy tears.*'],
     {'p3': {'spot': 'center', 'face': 'front', 'expr': 'cry', 'do': [{'do': 'cry', 'at': 0, 'dur': 1.8}]}},
     {'on': 'p3', 'shot': 'medium', 'move': 'push'}, [{'icon': 'heart', 'on': 'p3', 'at': 'happy tears.', 'dur': 1.0}], mood='night')
shot('street', ['He was', 'the *richest*', 'kid in town.'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'flex', 'at': 'richest', 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'angle': 'low', 'move': 'push'}, [{'icon': 'dollar', 'on': 'hero', 'at': 'richest', 'dur': 1.2}],
     props=[{'type': 'money', 'at': [0.5, 0.3, 6.4], 'scale': 0.5}])
# ---------------- ACT 4: live TV
shot('studio', ['Then he', 'went on', '*live TV.*'],
     {'heroI': {'spot': 'center', 'face': 'front', 'expr': 'proud', 'do': [{'do': 'wave', 'at': 'live TV.', 'dur': 0.8}]}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, [{'title': 'LIVE', 'style': 'banner', 'at': 'live TV.', 'dur': 1.2}],
     setOpts={'color': '#3a7bd5'})
shot('studio', ['The whole town', 'was *watching.*'],
     {'heroI': {'spot': 'center', 'face': 'front', 'expr': 'nervous'}},
     {'on': 'heroI', 'shot': 'close', 'move': 'push'}, [{'icon': 'sweat', 'on': 'heroI', 'at': 'watching.', 'dur': 0.8}],
     setOpts={'color': '#3a7bd5'})
shot('studio', ['And it', 'was *late...*'],
     {'heroI': {'spot': 'center', 'face': 'front', 'expr': 'sleepy', 'do': [{'do': 'yawn', 'at': 'late...', 'dur': 1.4}, {'expr': 'yawn', 'at': 'late...'}]}},
     {'on': 'heroI', 'shot': 'close', 'move': 'zoom-in'}, yawn('heroI', 'late...') + [{'punch': 0.2, 'at': 'late...'}],
     setOpts={'color': '#3a7bd5'})
shot('living_room', ['Every viewer', 'fell *asleep.*'],
     {'p1': {'spot': 'sofa', 'expr': 'blank', 'do': [{'expr': 'asleep', 'at': 'asleep.'}]}},
     {'on': 'p1', 'shot': 'full', 'move': 'push'}, zzz('p1', 'asleep.', 1.4), mood='night')
shot('street', ['Drivers', 'fell asleep', 'at the *green light.*'],
     {'sp1': {'at': [-1.0, .3, 6.0], 'face': 'front', 'expr': 'blank', 'do': nap('fell asleep')},
      'sp2': {'at': [1.0, .3, 6.0], 'face': 'front', 'expr': 'blank', 'do': nap('fell asleep')}},
     STREET3, zzz('sp1', 'green light.') + [{'sfx': 'honk', 'at': 'green light.'}], mood='night')
shot('plaza', ['The mayor', 'fell asleep', 'in his *speech.*'],
     {'mayor': {'spot': 'podium', 'expr': 'talk', 'do': [{'do': 'talk', 'at': 0, 'dur': 0.8}] + nap('fell asleep')}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, zzz('mayor', 'speech.'), setOpts={'stage': True}, mood='night')
shot('farm', ['Even', 'the *chickens.*'],
     {}, {'on': [0, 1.0, 2.0], 'shot': 'full', 'move': 'push'},
     [{'icon': 'zzz', 'pos': [0.35, 0.4], 'at': 'chickens.', 'dur': 1.2}, {'icon': 'zzz', 'pos': [0.65, 0.45], 'at': 'chickens.', 'dur': 1.2}],
     props=[{'type': 'chicken', 'at': [-0.9, 0, 2.0], 'scale': 1.6, 'yaw': 30}, {'type': 'chicken', 'at': [0.9, 0, 2.2], 'scale': 1.6, 'yaw': -30}],
     mood='night')
shot('plaza', ['The town', 'slept', 'for *three days.*'],
     {}, {'on': [0, 1.6, 8], 'shot': 'wide', 'angle': 'high', 'move': 'crane-up'},
     [{'title': '3 DAYS', 'style': 'banner', 'at': 'three days.', 'dur': 1.2}], mood='night')
# ---------------- ACT 5: law
shot('plaza', ['When the mayor', 'woke up,', 'he was *furious.*'],
     {'mayor': {'spot': 'podium', 'expr': 'furious', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'furious.', 'times': 2}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, [{'icon': 'anger', 'on': 'mayor', 'at': 'furious.', 'dur': 0.8}], setOpts={'stage': True})
shot('plaza', ['No.', 'More.', '*Yawning.*'],
     {'mayor': {'spot': 'podium', 'expr': 'angry', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'No.'}, {'do': 'slam', 'at': 'More.'}, {'do': 'slam', 'at': 'Yawning.'}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, [dict(NOYAWN, at='Yawning.')], setOpts={'stage': True})
shot('street', ['Everyone', 'held it', '*in.*'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'strain'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'strain'},
      'hero': {'at': [0, .3, 6.4], 'face': 'front', 'expr': 'strain'}},
     {'on': [0, 2.1, 6.2], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}, [dict(NOYAWN, at=0, instant=True), {'shake': 0.06, 'at': 'in.'}])
shot('street', ["Captain's", 'business', 'was *over.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'sad', 'do': [{'do': 'shrug', 'at': 'over.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'pull'}, [{'sfx': 'boop', 'at': 'over.'}], mood='sunset')
# ---------------- ACT 6: grandma
shot('bedroom', ['That night,', 'grandma', 'read him a *story.*'],
     {'gma': {'spot': 'bedside', 'face': 'front', 'expr': 'happy', 'hold': {'type': 'book', 'arm': 'R'}}},
     {'on': 'gma', 'shot': 'full', 'move': 'push'}, [{'icon': 'heart', 'on': 'gma', 'at': 'story.', 'dur': 1.0}], mood='night')
shot('bedroom', ['The most', '*boring* story', 'ever told.'],
     {'gma': {'spot': 'bedside', 'face': 'front', 'expr': 'talk', 'hold': {'type': 'book', 'arm': 'R'}, 'do': [{'do': 'talk', 'at': 0, 'dur': 2.0}]}},
     {'on': 'gma', 'shot': 'medium', 'move': 'push'}, [{'icon': 'dots', 'on': 'gma', 'at': 'boring', 'dur': 1.4}], mood='night')
shot('bedroom', ['Captain', 'held it', '*in...*'],
     {'heroI': {'spot': 'center', 'face': 'front', 'expr': 'strain', 'do': [{'do': 'tremble', 'at': 0, 'dur': 1.6}]}},
     {'on': 'heroI', 'shot': 'close', 'move': 'zoom-in'}, [{'icon': 'sweat', 'on': 'heroI', 'at': 'in...', 'dur': 0.8}], mood='night')
shot('bedroom', ['Then *grandma*', '*yawned.*'],
     {'gma': {'spot': 'bedside', 'face': 'front', 'expr': 'sleepy', 'hold': {'type': 'book', 'arm': 'R'}, 'do': [{'do': 'yawn', 'at': 'yawned.', 'dur': 1.4}, {'expr': 'yawn', 'at': 'yawned.'}]}},
     {'on': 'gma', 'shot': 'medium', 'move': 'zoom-out'}, yawn('gma', 'yawned.') + [{'flash': True, 'at': 'yawned.'}, {'shake': 0.15, 'at': 'yawned.'}], mood='night', hold=0.5)
shot('bedroom', ['Captain', 'was out', 'in one *second.*'],
     {'heroI': {'spot': 'center', 'face': 'front', 'expr': 'surprised', 'do': nap('was out')}},
     {'on': 'heroI', 'shot': 'full', 'move': 'push'}, zzz('heroI', 'second.', 1.6) + [{'sfx': 'boop', 'at': 'second.'}], mood='night')
# ---------------- ACT 7: button
shot('plaza', ['That was', 'three', 'years ago.'], {}, {'on': [0, 1.6, 8], 'shot': 'wide', 'move': 'static'},
     [{'title': '3 YEARS LATER', 'at': 0, 'dur': 2.2}], mood='sunset')
shot('street', ['Grandma', 'runs the', '*business* now.'],
     {'gma': {'at': [0, 0, 5.2], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'flex', 'at': 'business', 'dur': 1.0}]}},
     {'on': 'gma', 'shot': 'full', 'move': 'push'}, [{'sign': {'text': 'SLEEP\nDOCTOR', 'icon': 'sleep', 'slash': False}, 'at': 'business', 'until': 'end'}])
shot('bedroom', ['And Captain?', 'Still', '*asleep.*'],
     {'heroI': {'spot': 'center', 'face': 'front', 'expr': 'asleep', 'do': [{'do': 'sleepstand', 'at': 0, 'dur': 0.5, 'hold': True}]}},
     {'on': 'heroI', 'shot': 'full', 'move': 'push'}, zzz('heroI', 'asleep.', 2.0) + [{'glint': 'heroI', 'at': 'asleep.'}],
     hold=0.8, out='fade')

story = {'title': 'Yawn Town',
         'logline': 'In a town where one yawn puts everyone who sees it to sleep, Captain runs a sleep business until grandma yawns back.',
         'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
json.dump(story, open(OUT, 'w'))
print(len(shots), 'shots')
