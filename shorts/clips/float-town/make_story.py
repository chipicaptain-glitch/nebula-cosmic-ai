import json, base64, sys
# Float Town: in this town, every Tuesday, gravity turns off.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()
VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
def V(**kw):
    d = dict(VY); d.update(kw); return d
cast = {'cap': V(), 'capW': V(shirtDesign='hoodname:CAPTAIN|STORY'), 'capH': V(hat='hard', hatColor='#ffd400'),
        'p1': {'preset': 'girl'}, 'p2': {'preset': 'boy'}, 'tch': {'preset': 'teacher'}, 'k1': {'preset': 'kid'},
        'farmer': {'preset': 'farmer'}, 'boss': {'preset': 'boss'}, 'mayor': {'preset': 'mayor'}, 'gpa': {'preset': 'grandpa', 'hair': 'afro', 'hairColor': '#d9d9d9'}, 'gpaB': {'preset': 'grandpa', 'hair': 'bald'}}
shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)
def up(pos, h, at, dur=2.0, **kw):
    x, y, z = pos
    d = {'at': [x, y, z], 'face': 'front', 'base': 'float', 'do': [{'do': 'slide', 'to': [x, y + h, z], 'at': at, 'dur': dur}]}
    d.update(kw); return d
def drift(t, pos, h, at, dur=2.5, **kw):
    x, y, z = pos
    p = {'type': t, 'at': [x, y, z], 'move': {'to': [x, y + h, z], 'at': at, 'dur': dur}}
    p.update(kw); return p
Z = 8.4
# ---- ACT 1
shot('plaza', ['In this town,', 'every Tuesday,', '*gravity turns off.*'],
     {'p1': up([-0.9, 0, Z], 2.0, 'gravity turns off.', expr='shock'), 'p2': up([0.9, 0, Z], 2.6, 'gravity turns off.', expr='laugh')},
     {'on': [0, 2.0, Z], 'shot': 'wide', 'move': 'static'}, [{'sfx': 'whoosh_long', 'at': 'gravity turns off.'}, {'title': 'TUESDAY', 'style': 'banner', 'at': 'every Tuesday,', 'dur': 1.2}])
shot('plaza', ['Everyone', '*floats*', 'to work.'],
     {'boss': up([0, 0.6, Z], 0.6, 0, 3.0, expr='blank', hold='laptop'), 'p1': {'at': [-1.4, 1.6, Z + 0.4], 'face': 'front', 'base': 'float', 'expr': 'happy'},
      'p2': {'at': [1.4, 2.0, Z - 0.4], 'face': 'front', 'base': 'float', 'expr': 'happy'}},
     {'on': [0, 1.8, Z], 'shot': 'wide', 'move': 'push'}, [{'sfx': 'swish', 'at': 'floats'}])
shot('plaza', ['Captain Story', '*loves*', 'Tuesdays.'],
     {'cap': {'at': [0, 1.6, Z], 'face': 'front', 'base': 'float', 'expr': 'laugh', 'do': [{'do': 'spin', 'at': 'loves', 'dur': 1.6}]}},
     {'on': [0, 1.7, Z], 'shot': 'wide', 'move': 'push'}, [{'sparkle': 'cap', 'at': 'loves'}, {'sfx': 'whoosh', 'at': 'loves'}])
shot('bedroom', ['He does homework', 'on the', '*ceiling.*'],
     {'cap': {'at': [0, 2.0, 1.0], 'face': 'front', 'base': 'float', 'expr': 'cool', 'hold': 'book'}},
     {'on': [0, 1.6, 1.0], 'shot': 'wide', 'move': 'push'}, [{'icon': 'star', 'on': 'cap', 'at': 'ceiling.', 'dur': 1.0}])
# ---- ACT 2: tour of chaos
shot('classroom', ['At school,', 'the teacher', '*floated away.*'],
     {'tch': up([-0.6, 0, 1.6], 3.4, 'floated away.', 2.4, expr='scared'), 'k1': {'at': [0.8, 0, 2.8], 'face': 'front', 'expr': 'laugh', 'do': [{'do': 'laugh', 'at': 'floated away.', 'dur': 1.6}]}},
     {'on': [0.1, 1.6, 2.2], 'shot': 'wide', 'move': 'static'}, [{'sfx': 'whoosh_long', 'at': 'floated away.'}], setOpts={'board': 'TEST TODAY'})
shot('classroom', ['Test', '*cancelled.*'],
     {'k1': {'at': [0, 0, 2.6], 'face': 'front', 'expr': 'laugh', 'do': [{'do': 'cheer', 'at': 'cancelled.', 'dur': 1.2}]}},
     {'on': 'k1', 'shot': 'medium', 'move': 'push'}, [{'stamp': 'CANCELLED', 'at': 'cancelled.'}, {'sfx': 'applause', 'at': 'cancelled.'}], setOpts={'board': 'TEST TODAY'})
CH = [[-1.3, 0, 0.8], [1.2, 0, 1.0], [-0.4, 0, 1.8], [0.6, 0, 2.0]]
shot('farm', ['On the farm,', 'chickens', '*finally flew.*'],
     {'farmer': {'at': [0, 0, 1.0], 'face': 'front', 'expr': 'shock', 'do': [{'do': 'point', 'dir': 'up', 'at': 'finally flew.', 'dur': 1.4}]}},
     {'on': [0, 1.4, 1.2], 'shot': 'full', 'move': 'crane-up'}, [{'sfx': 'boing', 'at': 'finally flew.'}],
     props=[drift('chicken', p, 2.0 + i * 0.4, 'finally flew.', 2.4) for i, p in enumerate(CH)])
shot('farm', ['They', 'were very', '*proud.*'], {}, {'on': [0, 2.4, 1.2], 'shot': 'full', 'move': 'push'}, [{'sfx': 'ding', 'at': 'proud.'}],
     props=[{'type': 'chicken', 'at': [p[0], 2.2 + i * 0.4, p[2]], 'yaw': i * 60} for i, p in enumerate(CH)])
PAP = [[-1.4, 0.8, 2.6], [1.2, 1.0, 2.8], [-0.6, 1.4, 3.2], [0.5, 1.7, 3.0], [-1.0, 2.0, 3.4], [1.5, 2.2, 3.2]]
shot('office', ['In the office,', 'paperwork', '*went everywhere.*'],
     {'boss': {'at': [0, 0.4, 3.6], 'face': 'front', 'base': 'float', 'expr': 'furious', 'do': [{'do': 'panic', 'at': 'went everywhere.', 'dur': 1.8}]}},
     {'on': 'boss', 'shot': 'full', 'move': 'push'}, [{'sfx': 'swish', 'at': 'went everywhere.'}],
     props=[drift('paper', p, 0.8, 'paperwork', 2.6) for p in PAP])
shot('plaza', ['And grandpa', 'got', '*his first haircut*', 'in years.'],
     {'gpa': {'at': [0, 1.2, Z], 'face': 'front', 'base': 'float', 'expr': 'happy', 'do': [{'do': 'cheer', 'at': 'his first haircut', 'dur': 1.0}]}},
     {'on': 'gpa', 'shot': 'medium', 'move': 'push'}, [{'icon': 'question', 'on': 'gpa', 'at': 'in years.', 'dur': 1.0}])
shot('plaza', ['Because', 'his toupee', '*flew away.*'],
     {'gpa': {'at': [0, 1.2, Z], 'face': 'front', 'base': 'float', 'expr': 'happy', 'do': [{'do': 'vanish', 'at': 'flew away.'}]},
      'gpaB': {'at': [0, 1.2, Z], 'face': 'front', 'base': 'float', 'expr': 'shock', 'hidden': True, 'do': [{'do': 'appear', 'at': 'flew away.'}]}},
     {'on': 'gpa', 'shot': 'medium', 'move': 'zoom-in'}, [{'sfx': 'whoosh', 'at': 'flew away.'}, {'icon': 'exclaim', 'on': 'gpa', 'at': 'flew away.', 'dur': 1.0}])
shot('farm', ['The cows?', '*Don\'t ask.*'],
     {'farmer': {'at': [0, 0, 1.0], 'face': 'front', 'expr': 'dead', 'do': [{'do': 'facepalm', 'at': "Don't ask.", 'dur': 1.6}]}},
     {'on': 'farmer', 'shot': 'medium', 'move': 'zoom-in'}, [{'sfx': 'boop', 'at': "Don't ask."}])
shot('plaza', ['Everyone else', 'just', '*held on tight.*'],
     {'p1': {'at': [0, 1.4, Z], 'face': 'front', 'base': 'float', 'expr': 'scared', 'do': [{'do': 'tremble', 'at': 'held on tight.', 'dur': 1.6}]}},
     {'on': [0, 1.4, Z], 'shot': 'wide', 'move': 'push'}, [{'icon': 'sweat', 'on': 'p1', 'at': 'held on tight.', 'dur': 1.0}])
# ---- ACT 3: the tree
shot('plaza', ['Captain', 'had a', '*great idea.*'],
     {'cap': {'at': [0, 0.8, Z], 'face': 'front', 'base': 'float', 'expr': 'evil', 'do': [{'do': 'think', 'at': 0, 'dur': 1.4}]}},
     {'on': 'cap', 'shot': 'medium', 'move': 'push'}, [{'bulb': 'cap', 'at': 'great idea.'}])
shot('plaza', ['He floated', 'higher than', '*anyone ever.*'],
     {'cap': up([0, 0.8, Z], 4.0, 0, 3.4, expr='laugh')},
     {'on': [0, 2.2, Z], 'shot': 'wide', 'move': 'static'}, [{'sfx': 'riser', 'at': 0}, {'sparkle': 'cap', 'at': 'anyone ever.'}])
shot('plaza', ['Best view', '*in town.*'],
     {'cap': {'at': [0, 3.8, Z], 'face': 'front', 'base': 'float', 'expr': 'cool', 'do': [{'do': 'stretch', 'at': 'in town.', 'dur': 1.6}]}},
     {'on': 'cap', 'shot': 'full', 'angle': 'high', 'move': 'push'}, [{'glint': 'cap', 'at': 'in town.'}], mood='sunset')
shot('plaza', ['He', '*fell asleep*', 'up there.'],
     {'cap': {'at': [0, 3.8, Z], 'face': 'front', 'base': 'float', 'expr': 'asleep'}},
     {'on': 'cap', 'shot': 'medium', 'move': 'push'}, [{'icon': 'zzz', 'on': 'cap', 'at': 'fell asleep', 'dur': 2.0}, {'sfx': 'snore', 'at': 'up there.'}], mood='night')
shot('plaza', ['Then', 'the clock hit', '*midnight.*'], {}, {'on': [0, 1.6, 7.0], 'shot': 'wide', 'move': 'static'},
     [{'title': '12:00 WEDNESDAY', 'at': 'midnight.', 'dur': 1.4}, {'sfx': 'alert', 'at': 'midnight.'}], mood='night')
shot('plaza', ['*Gravity', 'came back.*'],
     {'cap': {'at': [0, 3.8, Z], 'face': 'front', 'base': 'float', 'expr': 'shock', 'do': [{'do': 'slide', 'to': [0, 0, Z], 'at': 'came back.', 'dur': 0.45}]}},
     {'on': [0, 2.0, Z], 'shot': 'wide', 'move': 'static'},
     [{'sfx': 'whoosh_long', 'at': 'Gravity'}, {'sfx': 'thud', 'at': 'came back.+0.45'}, {'shake': 0.25, 'at': 'came back.+0.45'}], mood='night', hold=0.6)
shot('plaza', ['Right into', '*the fountain.*'],
     {'cap': {'at': [0, 0.2, 1.6], 'face': 'front', 'expr': 'dizzy'}},
     {'on': 'cap', 'shot': 'full', 'move': 'zoom-in'}, [{'sfx': 'swish', 'at': 'the fountain.'}, {'icon': 'sweat', 'on': 'cap', 'at': 'the fountain.', 'dur': 1.2}], mood='night')
# ---- button
shot('living_room', ['Now Captain', 'wears a helmet', '*every Wednesday.*'],
     {'capH': {'at': [0, 0, 1.6], 'face': 'front', 'expr': 'sad', 'do': [{'do': 'nod', 'at': 'every Wednesday.', 'dur': 1.0}]}},
     {'on': 'capH', 'shot': 'full', 'move': 'push'}, [{'glint': 'capH', 'at': 'wears a helmet'}])
shot('living_room', ['And', '*sleeps on the floor.*', 'Just in case.'],
     {'capH': {'at': [0, 0, 1.6], 'face': 'front', 'base': 'lie', 'expr': 'asleep'}},
     {'on': 'capH', 'shot': 'full', 'angle': 'high', 'move': 'push'}, [{'icon': 'zzz', 'on': 'capH', 'at': 'Just in case.', 'dur': 1.4}], mood='night', hold=1.0, out='fade')
story = {'title': 'Float Town', 'logline': 'In a town where gravity turns off every Tuesday, Captain Story floats higher than anyone ever.', 'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
for sh in shots:
    for a in sh['cast'].values(): a.pop('do_extra', None)
json.dump(story, open(OUT, 'w')); print(len(shots), 'shots')
