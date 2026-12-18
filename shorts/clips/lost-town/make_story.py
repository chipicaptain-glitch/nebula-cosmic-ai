import json, base64, sys
# Lost Town: in this town, anything you lose walks back to you by itself.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()
VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
def V(**kw):
    d = dict(VY); d.update(kw); return d
cast = {'cap': V(), 'scap': V(scale=0.4), 'p1': {'preset': 'girl'}, 'tch': {'preset': 'teacher'}, 'dent': {'preset': 'dentist'},
        'mom': {'preset': 'mom'}, 'gma': {'preset': 'grandma', 'expr': 'happy'}, 'cop': {'preset': 'cop'}}
shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)
def comes(t, frm, to, at, dur=1.6, **kw):
    p = {'type': t, 'at': frm, 'move': {'to': to, 'at': at, 'dur': dur}}
    p.update(kw); return p
def steps(at, n=4, step=0.3):
    return [{'sfx': 'tick', 'at': '%s+%.2f' % (at, i * step)} for i in range(n)]
Z = 8.4
C = [0, 0, Z]
ONE = lambda who, sh='medium', mv='push', **kw: dict({'on': who, 'shot': sh, 'move': mv}, **kw)
# ---- ACT 1
shot('plaza', ['In this town,', 'if you lose something,', '*it walks back to you.*'],
     {'p1': {'at': [-0.6, 0, Z], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'point', 'at': 'it walks back to you.', 'dur': 1.4}]}},
     {'on': [0, 1.0, Z], 'shot': 'full', 'move': 'push'}, steps('it walks back to you.'),
     props=[comes('phone', [2.6, 0, Z + 0.3], [0.2, 0, Z + 0.3], 'it walks back to you.', 1.8)])
shot('plaza', ['Lost your keys?', 'Your phone?', '*Your dog?*'],
     {'p1': {'at': [-0.6, 0, Z], 'face': 'front', 'expr': 'laugh', 'do': [{'do': 'clap', 'at': 'Your dog?', 'dur': 0.8}]}},
     {'on': [0, 1.0, Z], 'shot': 'full', 'move': 'push'}, steps('Your dog?'),
     props=[{'type': 'phone', 'at': [0.2, 0, Z + 0.3]}, comes('dog', [2.8, 0, Z + 0.2], [0.6, 0, Z + 0.2], 'Your dog?', 1.4, yaw=-90)])
shot('plaza', ['They', 'always', '*come home.*'], {'p1': {'at': [-0.6, 0, Z], 'face': 'front', 'expr': 'love'}},
     {'on': [0, 1.0, Z], 'shot': 'full', 'move': 'push'}, [{'icon': 'heart', 'on': 'p1', 'at': 'come home.', 'dur': 1.0}],
     props=[{'type': 'phone', 'at': [0.2, 0, Z + 0.3]}, {'type': 'dog', 'at': [0.6, 0, Z + 0.2], 'yaw': -60}])
shot('plaza', ['A pizza', 'lost in 2019?', '*Still walking.*'], {'p1': {'at': [-0.6, 0, Z], 'face': 'front', 'expr': 'sus'}}, {'on': [0, 1.0, Z], 'shot': 'full', 'move': 'push'},
     steps('Still walking.', 5) + [{'title': 'DAY 2,000', 'at': 'Still walking.', 'dur': 1.4}],
     props=[comes('pizza', [2.6, 0, Z + 0.4], [0.6, 0, Z + 0.4], 0, 4.0)])
# ---- ACT 2: Captain tries to lose things
shot('bedroom', ['Captain Story', 'hates', '*his alarm clock.*'],
     {'cap': {'spot': 'bedside', 'face': 'front', 'expr': 'angry', 'hold': {'type': 'alarm', 'arm': 'R'}}}, ONE('cap', 'full'), [{'sfx': 'alert', 'at': 'his alarm clock.'}, {'icon': 'anger', 'on': 'cap', 'at': 'hates', 'dur': 1.0}])
shot('street', ['So he threw it', 'into', '*the river.*'],
     {'scap': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'evil', 'scale': 1, 'do': [{'do': 'slam', 'at': 'the river.', 'dur': 0.8}]}},
     {'on': 'scap', 'shot': 'full', 'move': 'push'}, [{'sfx': 'whoosh', 'at': 'the river.'}, {'sfx': 'swish', 'at': 'the river.+0.6'}],
     props=[comes('alarm', [0.4, 0.9, 6.0], [3.5, 2.0, 2.0], 'the river.', 0.6)])
shot('bedroom', ['Next morning,', 'it was', '*back.*'], {'cap': {'spot': 'bedside', 'face': 'front', 'expr': 'asleep', 'do': [{'do': 'sleepstand', 'at': 0, 'dur': 2.0}]}}, ONE('cap', 'full'),
     [{'sfx': 'alert', 'at': 'back.'}, {'shake': 0.12, 'at': 'back.'}, {'expr': 'shock', 'at': 'back.'}] + steps('it was', 3),
     props=[comes('alarm', [2.4, 0, 2.4], [0.7, 0, 2.0], 'Next morning,', 2.0)])
shot('bedroom', ['Wet.', '*Angry.*', 'And extra loud.'], {'cap': {'spot': 'bedside', 'face': 'front', 'expr': 'scared', 'do': [{'do': 'tremble', 'at': 'Angry.', 'dur': 2.0}]}},
     ONE('cap', 'full'), [{'sfx': 'alert', 'at': 'Angry.'}, {'sfx': 'alert', 'at': 'And extra loud.'}, {'shake': 0.2, 'at': 'And extra loud.'}],
     props=[{'type': 'alarm', 'at': [0.8, 0, 1.8], 'scale': 1.4}])
shot('classroom', ['Then he "lost"', 'his', '*homework.*'],
     {'cap': {'at': [0, 0, 2.6], 'face': 'front', 'expr': 'smirk', 'do': [{'do': 'shrug', 'at': 'homework.', 'dur': 1.0}]}},
     ONE('cap', 'full'), [{'say': 'The dog ate it!', 'on': 'cap', 'at': 'homework.', 'dur': 1.4}], setOpts={'board': 'HOMEWORK DUE'})
shot('classroom', ['It walked in', 'and sat', '*on his desk.*'],
     {'cap': {'at': [0, 0, 2.6], 'face': 'front', 'expr': 'shock'}, 'tch': {'at': [-1.4, 0, 2.6], 'face': 'right', 'expr': 'smirk'}},
     {'on': ['tch', 'cap'], 'shot': 'full', 'move': 'push'}, steps('It walked in', 4) + [{'stamp': 'F', 'at': 'on his desk.+0.4'}],
     props=[comes('paper', [2.6, 0, 2.8], [0.5, 0.9, 2.9], 'It walked in', 2.0, text='HOMEWORK')], setOpts={'board': 'HOMEWORK DUE'})
shot('clinic', ['So he "lost"', 'his', '*dentist appointment.*'],
     {'cap': {'at': [0, 0, 1.8], 'face': 'front', 'expr': 'evil', 'do': [{'do': 'sneak', 'to': [1.0, 0, 2.4], 'at': 'dentist appointment.', 'dur': 1.6}]}},
     ONE('cap', 'full'), [{'sfx': 'swish', 'at': 'dentist appointment.'}])
shot('living_room', ['The dentist', 'walked', '*to his house.*'],
     {'dent': {'at': [-2.4, 0, 1.6], 'face': 'right', 'expr': 'evil', 'do': [{'do': 'walk', 'to': [-0.6, 0, 1.6], 'at': 0, 'dur': 2.0}]},
      'cap': {'spot': 'sofa', 'expr': 'shock'}},
     {'on': [-0.4, 1.0, 1.6], 'shot': 'wide', 'move': 'push'}, [{'sfx': 'alert', 'at': 'to his house.'}])
shot('living_room', ['"Open', '*wide.*"'],
     {'dent': {'at': [-0.6, 0, 1.6], 'face': 'right', 'expr': 'evil', 'do': [{'do': 'point', 'at': 'wide.', 'dur': 1.0}]}, 'cap': {'spot': 'sofa', 'expr': 'scared'}},
     {'on': 'dent', 'shot': 'medium', 'move': 'zoom-in'}, [{'icon': 'sweat', 'on': 'dent', 'at': 'wide.', 'dur': 0.8}, {'sfx': 'riser', 'at': 0}])
shot('living_room', ['After that,', 'Captain never lost', '*anything. Ever.*'],
     {'cap': {'at': [0, 0, 1.6], 'face': 'front', 'expr': 'nervous', 'hold': 'phone', 'do': [{'do': 'nod', 'at': 'anything. Ever.', 'dur': 1.0}]}},
     ONE('cap', 'full'), [{'icon': 'sweat', 'on': 'cap', 'at': 'anything. Ever.', 'dur': 1.0}])
# ---- ACT 3: Captain gets lost
shot('street', ['Then one day,', 'Captain', '*got lost.*'],
     {'scap': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'nervous', 'scale': 1, 'do': [{'do': 'look', 'at': 'got lost.', 'dur': 1.6}]}},
     {'on': 'scap', 'shot': 'full', 'move': 'pull'}, [{'icon': 'question', 'on': 'scap', 'at': 'got lost.', 'dur': 1.2}], mood='sunset')
shot('street', ['And his legs', 'started walking', '*by themselves.*'],
     {'scap': {'at': [-1.6, .3, 6.0], 'face': 'right', 'expr': 'shock', 'scale': 1, 'do': [{'do': 'walk', 'to': [1.6, .3, 6.0], 'at': 'started walking', 'dur': 2.4}]}},
     {'on': [0, 1.0, 6.0], 'shot': 'wide', 'move': 'track-right'}, [{'icon': 'exclaim', 'on': 'scap', 'at': 'by themselves.', 'dur': 1.0}] + steps('started walking', 6), mood='sunset')
shot('street', ['Because', 'someone', '*lost him.*'], {}, {'on': [0, 1.2, 6.0], 'shot': 'wide', 'move': 'push'}, [{'sfx': 'riser', 'at': 0}], mood='sunset')
shot('living_room', ['Grandma.', 'She', '*was waiting.*'],
     {'gma': {'spot': 'sofa', 'expr': 'happy'}}, ONE('gma', 'full'), [{'icon': 'heart', 'on': 'gma', 'at': 'was waiting.', 'dur': 1.2}], mood='sunset')
shot('living_room', ['"You forgot', 'to visit me', '*for a month.*"'],
     {'gma': {'at': [-0.7, 0, 1.6], 'face': 'front', 'expr': 'angry', 'do': [{'do': 'point', 'at': 'for a month.', 'dur': 1.2}]},
      'cap': {'at': [0.7, 0, 1.6], 'face': 'front', 'expr': 'nervous'}},
     {'on': ['gma', 'cap'], 'shot': 'full', 'move': 'push'}, [{'icon': 'anger', 'on': 'gma', 'at': 'for a month.', 'dur': 1.0}], mood='sunset')
shot('living_room', ['Now he visits', '*every day.*', 'By force.'],
     {'gma': {'at': [-0.55, 0, 1.6], 'face': 'front', 'expr': 'love', 'do': [{'do': 'hug', 'at': 'every day.', 'dur': 2.4}]},
      'cap': {'at': [0.55, 0, 1.6], 'face': 'front', 'expr': 'dead'}},
     {'on': ['gma', 'cap'], 'shot': 'full', 'from': 'front', 'move': 'push'}, [{'sfx': 'boing', 'at': 'By force.'}, {'icon': 'heart', 'on': 'gma', 'at': 'every day.', 'dur': 1.4}],
     mood='night', hold=1.0, out='fade')
story = {'title': 'Lost Town', 'logline': 'In a town where lost things walk back to you, Captain Story tries to lose his alarm clock, his homework and his dentist.', 'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
for sh in shots:
    for a in sh['cast'].values(): a.pop('scale', None)
json.dump(story, open(OUT, 'w')); print(len(shots), 'shots')
