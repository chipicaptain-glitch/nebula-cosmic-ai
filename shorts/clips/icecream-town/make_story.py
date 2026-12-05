import json, base64, sys
# Ice Cream Town: every ice cream flavour gives you a power.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()
VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
def V(**kw):
    d = dict(VY); d.update(kw); return d
ICE = {'skin': '#cfeeff', 'shirt': '#a9dcf7', 'pants': '#8cc8ec', 'shoes': '#bfe6ff', 'hatColor': '#9fd4f5', 'accent': '#e8f7ff',
       'headphones': '#d9f1ff', 'blink': False}
cast = {'cap': V(), 'capIce': V(**ICE), 'p1': {'preset': 'girl'}, 'p2': {'preset': 'boy'}, 'mayor': {'preset': 'mayor'},
        'chef': {'preset': 'chef', 'hat': 'cap', 'hatColor': '#ff4fa3', 'shirt': '#ffffff', 'shirtDesign': 'stripe', 'accent': '#ff4fa3'},
        'tch': {'preset': 'teacher'}}
shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)
Z = 8.4
STAND = [{'type': 'table', 'at': [1.2, 0, Z - 0.4]}, {'type': 'cup', 'at': [1.0, 0.82, Z - 0.3]}, {'type': 'cup', 'at': [1.4, 0.82, Z - 0.3]},
         {'type': 'sign', 'at': [2.2, 0, Z - 0.8], 'text': 'ICE CREAM'}]
ONE = lambda who, sh='medium', mv='push', **kw: dict({'on': who, 'shot': sh, 'move': mv}, **kw)
def pw(at, who, s='sparkle'):
    return [{'sfx': 'sparkle', 'at': at}, {s: who, 'at': at}]
# ---- ACT 1: the rule
shot('plaza', ['In this town,', 'every ice cream flavor', 'gives you *a power.*'],
     {'chef': {'at': [1.2, 0, Z - 1.2], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'wave', 'at': 0, 'dur': 1.2}]},
      'p1': {'at': [-0.6, 0, Z], 'face': 'front', 'expr': 'happy', 'hold': 'cup', 'do': [{'do': 'eat', 'at': 'a power.', 'dur': 1.4}]}},
     {'on': [0.3, 1.2, Z - 0.4], 'shot': 'wide', 'move': 'push'}, pw('a power.', 'p1'), props=STAND)
shot('plaza', ['Chocolate?', '*Super strength.*'],
     {'p2': {'at': [-0.4, 0, Z], 'face': 'front', 'expr': 'proud', 'do': [{'do': 'cheer', 'at': 'Super strength.', 'dur': 1.4, 'hold': True}]}},
     {'on': [0.2, 1.4, Z], 'shot': 'full', 'move': 'push'}, pw('Super strength.', 'p2', 'burst') + [{'sfx': 'impact', 'at': 'Super strength.'}],
     props=[{'type': 'car', 'at': [0.6, 0, Z - 0.2], 'yaw': 0, 'move': {'to': [0.2, 2.0, Z - 0.2], 'at': 'Super strength.', 'dur': 0.6}}])
shot('plaza', ['Vanilla?', 'You go', '*invisible.*'],
     {'p1': {'at': [0, 0, Z], 'face': 'front', 'expr': 'laugh', 'hold': 'cup', 'do': [{'do': 'vanish', 'at': 'invisible.'}]}},
     ONE('p1', 'full'), [{'sfx': 'poof', 'at': 'invisible.'}, {'sparkle': 'p1', 'at': 'invisible.'}])
shot('plaza', ['Strawberry?', 'You can', '*only sing.*'],
     {'mayor': {'at': [0, 0, Z], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'talk', 'at': 'only sing.', 'dur': 1.8}]}},
     ONE('mayor'), [{'icon': 'note', 'on': 'mayor', 'at': 'only sing.', 'dur': 1.6}, {'sfx': 'ding', 'at': 'only sing.'}, {'say': 'La la laaa~', 'on': 'mayor', 'at': 'only sing.+0.3', 'dur': 1.4}],
     setOpts={'stage': True})
shot('plaza', ['And mint?', 'Nobody', '*ever orders mint.*'],
     {'chef': {'at': [0, 0, Z], 'face': 'front', 'expr': 'nervous', 'do': [{'do': 'shrug', 'at': 'ever orders mint.', 'dur': 1.2}]}},
     ONE('chef'), [{'icon': 'dots', 'on': 'chef', 'at': 'ever orders mint.', 'dur': 1.2}])
# ---- ACT 2: Captain wants everything
shot('plaza', ['Captain Story', 'wanted', '*every power.*'],
     {'cap': {'at': [0, 0, Z], 'face': 'front', 'expr': 'evil', 'do': [{'do': 'think', 'at': 0, 'dur': 1.4}]}},
     ONE('cap'), [{'bulb': 'cap', 'at': 'every power.'}])
shot('plaza', ['So he ordered', '*all four flavors.*', 'At once.'],
     {'cap': {'at': [-0.4, 0, Z], 'face': 'right', 'expr': 'grin', 'do': [{'do': 'point', 'at': 'all four flavors.', 'dur': 1.0}]},
      'chef': {'at': [1.2, 0, Z - 1.2], 'face': 'left', 'expr': 'shock'}},
     {'on': [0.4, 1.2, Z - 0.4], 'shot': 'full', 'move': 'push'}, [{'stamp': 'x 4', 'at': 'all four flavors.'}],
     props=STAND + [{'type': 'cup', 'at': [0.8, 0.82, Z - 0.3]}, {'type': 'cup', 'at': [1.6, 0.82, Z - 0.3]}])
shot('plaza', ['Chocolate first.', 'He lifted', '*a whole car.*'],
     {'cap': {'at': [-0.4, 0, Z], 'face': 'front', 'expr': 'proud', 'do': [{'do': 'cheer', 'at': 'a whole car.', 'dur': 1.4, 'hold': True}]}},
     {'on': [0.2, 1.4, Z], 'shot': 'full', 'move': 'push'}, pw('He lifted', 'cap', 'burst') + [{'sfx': 'impact', 'at': 'a whole car.'}, {'shake': 0.15, 'at': 'a whole car.'}],
     props=[{'type': 'car', 'at': [0.6, 0, Z - 0.2], 'move': {'to': [0.2, 2.0, Z - 0.2], 'at': 'a whole car.', 'dur': 0.5}}])
shot('plaza', ['Then vanilla.', '*Poof.*', 'Invisible.'],
     {'cap': {'at': [-0.4, 0, Z], 'face': 'front', 'expr': 'laugh', 'do': [{'do': 'cheer', 'at': 0, 'dur': 3.0, 'hold': True}, {'do': 'vanish', 'at': 'Poof.'}]}},
     {'on': [0.2, 1.4, Z], 'shot': 'full', 'move': 'push'}, [{'sfx': 'poof', 'at': 'Poof.'}, {'sparkle': 'cap', 'at': 'Poof.'}],
     props=[{'type': 'car', 'at': [0.2, 2.0, Z - 0.2]}])
shot('plaza', ['So now', 'a car', '*was floating by itself.*'], {'p1': {'at': [1.1, 0, Z + 0.4], 'face': 'front', 'expr': 'shock'}},
     {'on': [0.5, 1.4, Z], 'shot': 'full', 'move': 'zoom-in'}, [{'icon': 'interrobang', 'on': 'p1', 'at': 'was floating by itself.', 'dur': 1.2}, {'sfx': 'alert', 'at': 'was floating by itself.'}],
     props=[{'type': 'car', 'at': [0.2, 2.0, Z - 0.2]}])
shot('plaza', ['The owner', 'screamed', '*for an hour.*'], {'p2': {'at': [0, 0, Z], 'face': 'front', 'expr': 'scared', 'do': [{'do': 'panic', 'at': 'screamed', 'dur': 2.4}]}},
     ONE('p2'), [{'icon': 'exclaim', 'on': 'p2', 'at': 'screamed', 'dur': 1.4}, {'sfx': 'alert', 'at': 'for an hour.'}])
shot('classroom', ['Then strawberry.', 'In math class,', 'he *sang every answer.*'],
     {'cap': {'at': [0, 0, 2.6], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'dance', 'at': 'sang every answer.', 'dur': 1.6}]}},
     ONE('cap', 'full'), [{'icon': 'note', 'on': 'cap', 'at': 'sang every answer.', 'dur': 1.4}, {'say': 'Two plus two is FIIIVE~', 'on': 'cap', 'at': 'sang every answer.+0.2', 'dur': 1.6}],
     setOpts={'board': '2 + 2 = ?'})
shot('classroom', ['All', '*wrong.*', 'But beautiful.'],
     {'tch': {'at': [0, 0, 2.6], 'face': 'front', 'expr': 'cry', 'do': [{'do': 'clap', 'at': 'But beautiful.', 'dur': 1.0}]}},
     ONE('tch'), [{'stamp': 'F', 'at': 'wrong.'}, {'icon': 'heart', 'on': 'tch', 'at': 'But beautiful.', 'dur': 1.0}], setOpts={'board': '2 + 2 = ?'})
# ---- ACT 3: mint
shot('plaza', ['And then', 'came', '*mint.*'],
     {'cap': {'at': [0, 0, Z], 'face': 'front', 'expr': 'grin', 'hold': 'cup', 'do': [{'do': 'eat', 'at': 'mint.', 'dur': 1.4}]}},
     ONE('cap'), [{'sfx': 'riser', 'at': 0}])
shot('plaza', ['Nobody told him', 'what mint', '*does.*'],
     {'cap': {'at': [0, 0, Z], 'face': 'front', 'expr': 'strain', 'hold': 'cup', 'do': [{'do': 'tremble', 'at': 'does.', 'dur': 1.4}]}},
     ONE('cap', 'close', 'zoom-in'), [{'icon': 'sweat', 'on': 'cap', 'at': 'does.', 'dur': 1.0}])
shot('plaza', ['*BRAIN FREEZE.*'],
     {'cap': {'at': [0, 0, Z], 'face': 'front', 'expr': 'shock', 'do': [{'do': 'vanish', 'at': 'BRAIN FREEZE.'}]},
      'capIce': {'at': [0, 0, Z], 'face': 'front', 'expr': 'shock', 'hidden': True, 'do': [{'do': 'appear', 'at': 'BRAIN FREEZE.'}]}},
     ONE('cap', 'full', 'zoom-in'), [{'sfx': 'glitch', 'at': 'BRAIN FREEZE.'}, {'flash': True, 'at': 'BRAIN FREEZE.'}, {'shake': 0.2, 'at': 'BRAIN FREEZE.'}, {'sparkle': 'capIce', 'at': 'BRAIN FREEZE.'}], hold=0.8)
shot('plaza', ['Frozen solid.', '*For a week.*'],
     {'capIce': {'at': [0, 0, Z], 'face': 'front', 'expr': 'shock'},
      'p2': {'at': [-1.8, 0, Z + 0.6], 'face': 'right', 'expr': 'happy', 'do': [{'do': 'walk', 'to': [1.8, 0, Z + 0.6], 'at': 0, 'dur': 3.0}]}},
     {'on': [0, 1.2, Z], 'shot': 'wide', 'move': 'push'}, [{'title': '7 DAYS LATER', 'at': 'For a week.', 'dur': 1.2}], mood='sunset')
shot('plaza', ['Dogs', 'liked him', '*a lot.*'], {'capIce': {'at': [0, 0, Z], 'face': 'front', 'expr': 'shock'}},
     {'on': [0, 1.0, Z], 'shot': 'full', 'move': 'push'}, [{'sfx': 'boing', 'at': 'a lot.'}, {'icon': 'sweat', 'on': 'capIce', 'at': 'a lot.', 'dur': 1.0}],
     props=[{'type': 'dog', 'at': [0.5, 0, Z + 0.3], 'yaw': -90}, {'type': 'dog', 'at': [-0.5, 0, Z + 0.3], 'yaw': 90}], mood='sunset')
shot('plaza', ['The town', 'put up', 'a *sign.*'],
     {'capIce': {'at': [0, 0, Z], 'face': 'front', 'expr': 'shock'}}, {'on': [0.3, 1.2, Z], 'shot': 'wide', 'move': 'push'},
     [{'sfx': 'stamp', 'at': 'sign.'}], props=[{'type': 'sign', 'at': [0.7, 0, Z + 0.7], 'text': 'DO NOT LICK'}])
shot('plaza', ['Now he is', 'the most popular', '*statue in town.*'],
     {'capIce': {'at': [0, 0, Z], 'face': 'front', 'expr': 'shock'},
      'p1': {'at': [-1.0, 0, Z + 0.4], 'face': 'front', 'expr': 'happy', 'hold': 'phone', 'do': [{'do': 'cheer', 'at': 'statue in town.', 'dur': 1.0}]}},
     {'on': [0, 1.2, Z], 'shot': 'wide', 'move': 'push'}, [{'flash': True, 'at': 'statue in town.'}, {'sfx': 'ding', 'at': 'statue in town.'}],
     props=[{'type': 'sign', 'at': [0.7, 0, Z + 0.7], 'text': 'DO NOT LICK'}], hold=1.0, out='fade', mood='sunset')
story = {'title': 'Ice Cream Town', 'logline': 'In a town where every ice cream flavour gives you a power, Captain Story orders all of them at once.', 'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
# street shots: use small copies
for k in ('cap', 'p1'):
    cast['s' + k] = dict(cast[k], scale=0.4)
for sh in shots:
    if sh['set'] == 'street':
        for k in list(sh['cast']):
            e = sh['cast'].pop(k); e.pop('scale', None); sh['cast']['s' + k] = e
        for f in sh.get('fx', []):
            for key in ('sparkle', 'burst', 'on'):
                if f.get(key) in ('cap', 'p1'): f[key] = 's' + f[key]
json.dump(story, open(OUT, 'w')); print(len(shots), 'shots')
