import json, base64, sys
# Rain Town: in this town, it rains whatever the weatherman says.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()
VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
def V(**kw):
    d = dict(VY); d.update(kw); return d
WX = V(shirtDesign='suit', shirt='#22305e', pants='#22305e', accent='#d8232a', extras=['shades', 'stache'])
cast = {'wx': WX, 'cap': V(), 'p1': {'preset': 'girl'}, 'p2': {'preset': 'boy'}, 'farmer': {'preset': 'farmer'},
        'mayor': {'preset': 'mayor'}, 'kid': {'preset': 'kid'}, 'gpa': {'preset': 'grandpa'},
        't1': {'preset': 'teacher'}, 't2': {'preset': 'teacher', 'hair': 'bun', 'shirt': '#2e8b57'}, 't3': {'preset': 'teacher', 'hair': 'afro', 'shirt': '#c0392b'}}
for i in range(1, 6): cast['c%d' % i] = V()
shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)
def rain(t, pos, at, dur=0.45, **kw):
    x, y, z = pos
    p = {'type': t, 'at': [x, y + 7, z], 'move': {'to': pos, 'at': at, 'dur': dur}}
    p.update(kw); return p
def tr(at, d):
    return at + d if isinstance(at, (int, float)) else '%s+%.2f' % (at, d)
def storm(t, at, spots, step=0.18, off=0, **kw):
    return [rain(t, p, tr(at, off + i * step), **kw) for i, p in enumerate(spots)]
def thuds(at, n=4, step=0.18, s='thud'):
    return [{'sfx': s, 'at': tr(at, i * step)} for i in range(n)]
STU = {'setOpts': {'color': '#2a5fa8'}}
WXC = {'on': 'wx', 'shot': 'medium', 'move': 'push'}
def desk(lines, expr, act=None, at=0, fx=None, cam=None, **kw):
    e = {'spot': 'center', 'face': 'front', 'expr': expr}
    if act: e['do'] = [{'do': act, 'at': at, 'dur': 1.0}]
    shot('studio', lines, {'wx': e}, cam or WXC, fx, props=[{'type': 'tv', 'at': [1.3, 0, -0.6], 'yaw': -20}], **STU, **kw)
PL = [[-2.2, 0, 8.6], [2.0, 0, 8.2], [-0.6, 0, 9.6], [1.0, 0, 9.8], [-1.6, 0, 7.4], [2.6, 0, 9.4]]
TWO = {'p1': {'at': [-0.9, 0, 8.6], 'face': 'front', 'expr': 'shock'}, 'p2': {'at': [0.9, 0, 8.6], 'face': 'front', 'expr': 'shock'}}
def two(**over):
    d = json.loads(json.dumps(TWO))
    for k, v in over.items(): d[k].update(v)
    return d
TWOC = {'on': ['p1', 'p2'], 'shot': 'full', 'move': 'push'}
# ---- ACT 1
desk(['In this town,', 'it rains', '*whatever the weatherman says.*'], 'happy', 'point', 'whatever the weatherman says.', [{'glint': 'wx', 'at': 'it rains'}])
desk(['And the new weatherman', 'is...', '*Captain Story.*'], 'proud', 'salute', 'Captain Story.', [{'sfx': 'applause', 'at': 'Captain Story.'}, {'title': 'WEATHER', 'style': 'banner', 'at': 'is...', 'dur': 1.4}])
desk(['Day one.', '"Today it will rain', '*cats and dogs!*"'], 'grin', 'talk', 'cats and dogs!', [{'icon': 'note', 'on': 'wx', 'at': 'Day one.', 'dur': 0.8}])
shot('plaza', ['It', '*did.*'], two(), TWOC, thuds('did.', 6) + [{'shake': 0.12, 'at': 'did.'}],
     props=storm('cat', 'did.', PL[:3]) + storm('dog', 'did.', PL[3:], off=0.1), hold=0.6)
shot('plaza', ['Very', '*fluffy*', 'rain.'], two(p1={'expr': 'love', 'hold': {'type': 'cat'}}, p2={'expr': 'laugh'}), TWOC,
     [{'icon': 'heart', 'on': 'p1', 'at': 'fluffy', 'dur': 1.0}], props=[{'type': 'cat', 'at': p} for p in PL[:3]] + [{'type': 'dog', 'at': p} for p in PL[3:]])
desk(['Day two.', '"Light showers', 'of *pizza!*"'], 'happy', 'cheer', 'of pizza!')
shot('plaza', ['The whole town', 'ate', '*lunch from the sky.*'],
     {'p1': {'at': [-0.9, 0, 8.6], 'face': 'front', 'expr': 'happy', 'base': 'idle', 'do': [{'do': 'eat', 'at': 'ate', 'dur': 1.8}]},
      'p2': {'at': [0.9, 0, 8.6], 'face': 'front', 'expr': 'laugh', 'do': [{'do': 'cheer', 'at': 'lunch from the sky.', 'dur': 1.0}]}}, TWOC,
     thuds(0, 6, s='pop'), props=storm('pizza', 0, PL, 0.2))
# ---- ACT 2
desk(['Day three.', 'Captain', 'had a *cold.*'], 'sad', 'tremble', 0, [{'icon': 'sneeze', 'on': 'wx', 'at': 'cold.', 'dur': 1.0}])
desk(['"Today: a chance', 'of *CHI-*', '*CHI-CHOOO!*"'], 'strain', 'shake', 'CHI-CHOOO!', [{'shake': 0.2, 'at': 'CHI-CHOOO!'}, {'sfx': 'impact', 'at': 'CHI-CHOOO!'}],
     cam={'on': 'wx', 'shot': 'close', 'move': 'zoom-in'})
shot('farm', ['It rained', '*chickens.*', 'Hundreds.'],
     {'farmer': {'spot': 'center', 'face': 'front', 'expr': 'shock', 'do': [{'do': 'panic', 'at': 'chickens.', 'dur': 2.0}]}},
     {'on': 'farmer', 'shot': 'full', 'move': 'pull'}, thuds('chickens.', 6) + [{'stamp': 'x 500', 'at': 'Hundreds.'}],
     props=storm('chicken', 'chickens.', [[-1.4, 0, 0.6], [1.4, 0, 0.8], [-0.6, 0, 1.6], [0.8, 0, 1.8], [-2.0, 0, -0.6], [2.0, 0, -0.4]]))
shot('farm', ['The farmer', 'was', '*very happy.*'],
     {'farmer': {'spot': 'center', 'face': 'front', 'expr': 'laugh', 'do': [{'do': 'cheer', 'at': 'very happy.', 'dur': 1.0}]}},
     {'on': 'farmer', 'shot': 'full', 'move': 'push'}, [{'icon': 'dollar', 'on': 'farmer', 'at': 'very happy.', 'dur': 1.0}],
     props=[{'type': 'chicken', 'at': p} for p in [[-1.4, 0, 0.6], [1.4, 0, 0.8], [-0.6, 0, 1.6], [0.8, 0, 1.8]]])
shot('plaza', ['The mayor', 'called.', '"Say something *NICE!*"'],
     {'mayor': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'angry', 'hold': 'phone', 'do': [{'do': 'slam', 'at': 'NICE!', 'dur': 0.8}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, [{'icon': 'anger', 'on': 'mayor', 'at': 'NICE!', 'dur': 1.0}])
desk(['"Okay...', 'tomorrow it will rain', '*MONEY!*"'], 'evil', 'point', 'MONEY!', [{'sparkle': 'wx', 'at': 'MONEY!'}])
shot('plaza', ['Everyone', 'was', '*rich!*'],
     {'p1': {'at': [-0.9, 0, 8.6], 'face': 'front', 'expr': 'laugh', 'do': [{'do': 'dance', 'at': 0, 'dur': 2.4}]},
      'p2': {'at': [0.9, 0, 8.6], 'face': 'front', 'expr': 'laugh', 'do': [{'do': 'dance', 'at': 0, 'dur': 2.4}]}}, TWOC,
     thuds(0, 6, s='ding') + [{'icon': 'dollar', 'on': 'p2', 'at': 'rich!', 'dur': 1.0}], props=storm('money', 0, PL, 0.16))
shot('plaza', ['For', '*five minutes.*', 'Then it rained...'], two(p1={'expr': 'sad'}, p2={'expr': 'sus'}), TWOC,
     [{'icon': 'clock', 'on': 'p1', 'at': 'five minutes.', 'dur': 1.0}], props=[{'type': 'money', 'at': p} for p in PL])
shot('plaza', ['*bills.*', 'Lots of bills.'], two(p1={'expr': 'cry', 'do': [{'do': 'cry', 'at': 'Lots of bills.', 'dur': 1.4}]}, p2={'expr': 'dead'}), TWOC,
     thuds('bills.', 6, s='swish') + [{'stamp': 'PAY NOW', 'at': 'Lots of bills.'}], props=storm('paper', 'bills.', PL))
# ---- ACT 3
shot('classroom', ['The kids', 'begged him:', '"Say *no school!*"'],
     {'kid': {'at': [0, 0, 2.6], 'face': 'front', 'expr': 'nervous', 'do': [{'do': 'talk', 'at': 'no school!', 'dur': 0.6}]}},
     {'on': 'kid', 'shot': 'full', 'move': 'push'}, [{'icon': 'interrobang', 'on': 'kid', 'at': 'begged him:', 'dur': 1.0}], setOpts={'board': 'MATH TEST'})
desk(['"Tomorrow:', '*no school.*', 'Only... teachers."'], 'happy', 'talk', 'Only... teachers.', [{'icon': 'check', 'on': 'wx', 'at': 'no school.', 'dur': 0.8}])
TC = {}
for i, (t, x) in enumerate((('t1', -1.4), ('t2', 0.0), ('t3', 1.4))):
    TC[t] = {'at': [x, 0, 2.6], 'face': 'front', 'expr': 'evil', 'hidden': True, 'do': [{'do': 'appear', 'at': 'teachers+%.2f' % (i * 0.3)}]}
shot('classroom', ['It rained', '*teachers.*'], TC, {'on': ['t1', 't3'], 'shot': 'full', 'move': 'push'},
     thuds('teachers.', 3, 0.3, 'impact') + [{'shake': 0.15, 'at': 'teachers.'}], setOpts={'board': 'MATH TEST'}, hold=0.6)
shot('classroom', ['Three', 'math tests.', '*Per hour.*'],
     {'kid': {'at': [0, 0, 2.6], 'face': 'front', 'expr': 'cry', 'do': [{'do': 'cry', 'at': 'Per hour.', 'dur': 1.4}]}},
     {'on': 'kid', 'shot': 'medium', 'move': 'zoom-in'}, [{'stamp': 'F', 'at': 'Per hour.'}], setOpts={'board': 'MATH TEST x3'})
# ---- ACT 4
desk(['Last show.', 'He was', '*very* tired.'], 'sleepy', 'yawn', 'very', [{'icon': 'zzz', 'on': 'wx', 'at': 'tired.', 'dur': 1.0}], mood='night')
desk(['"Tomorrow\'s weather...', 'brought to you by...', '*Captain Story.*"'], 'sleepy', 'talk', 'Captain Story.',
     [{'sfx': 'riser', 'at': 0}], cam={'on': 'wx', 'shot': 'close', 'move': 'zoom-in'}, mood='night')
desk(['*Oops.*'], 'shock', fx=[{'shake': 0.12, 'at': 'Oops.'}, {'sfx': 'alert', 'at': 'Oops.'}], cam={'on': 'wx', 'shot': 'close', 'move': 'static'}, hold=0.6)
CL = {}
for i, (x, z) in enumerate(((-2.2, 7.4), (2.2, 7.4), (-1.1, 8.4), (1.1, 8.4), (0, 9.4))):
    CL['c%d' % (i + 1)] = {'at': [x, 0, z], 'face': 'front', 'expr': 'happy', 'hidden': True, 'do': [{'do': 'appear', 'at': 'Captains.+%.2f' % (i * 0.22)}]}
shot('plaza', ['It rained', '*Captains.*'], CL, {'on': [0, 1.2, 8.4], 'shot': 'wide', 'move': 'pull'},
     thuds('Captains.', 5, 0.22, 'impact') + [{'shake': 0.18, 'at': 'Captains.'}], hold=0.8)
CL2 = {k: {'at': v['at'], 'face': 'front', 'expr': 'laugh', 'do': [{'do': 'dance', 'at': 0, 'dur': 3.0}]} for k, v in CL.items()}
shot('plaza', ['Now the town', 'has', '*a thousand Captains.*'], CL2, {'on': [0, 1.2, 8.4], 'shot': 'wide', 'move': 'push'},
     [{'stamp': 'x 1000', 'at': 'a thousand Captains.'}])
shot('plaza', ['And', 'not one', '*umbrella.*'],
     {'gpa': {'at': [0, 0, 8.6], 'face': 'front', 'expr': 'dizzy', 'do': [{'do': 'facepalm', 'at': 'umbrella.', 'dur': 1.4}]}},
     {'on': 'gpa', 'shot': 'full', 'move': 'push'}, [{'icon': 'sweat', 'on': 'gpa', 'at': 'umbrella.', 'dur': 1.0}], mood='sunset', hold=0.8, out='fade')
story = {'title': 'Rain Town', 'logline': 'In a town where it rains whatever the weatherman says, Captain Story gets the job.', 'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
json.dump(story, open(OUT, 'w')); print(len(shots), 'shots')
