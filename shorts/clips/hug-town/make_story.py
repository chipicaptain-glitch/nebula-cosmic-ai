import json, base64, sys
# Hug Town: in this town, nobody uses money. You pay with hugs.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()
VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
def V(**kw):
    d = dict(VY); d.update(kw); return d
S = 0.4
cast = {'cap': V(), 'scap': V(scale=S), 'p1': {'preset': 'girl'}, 'p2': {'preset': 'boy'}, 'chef': {'preset': 'chef'},
        'scop': {'preset': 'cop', 'scale': S}, 'tch': {'preset': 'teacher'}, 'boss': {'preset': 'boss'}, 'wrk': {'preset': 'worker'},
        'cop': {'preset': 'cop'}, 'farmer': {'preset': 'farmer'}, 'mayor': {'preset': 'mayor'}}
shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)
def pair(a, b, at, pos=(0, 0, 8.4), ea='happy', eb='happy', gap=0.5, dur=1.4, extra_b=None):
    x, y, z = pos
    A = {'at': [x - gap, y, z], 'face': 'right', 'expr': ea, 'do': [{'do': 'hug', 'at': at, 'dur': dur}]}
    B = {'at': [x + gap, y, z], 'face': 'left', 'expr': eb, 'do': [{'do': 'hug', 'at': at, 'dur': dur}]}
    if extra_b: B.update(extra_b)
    return {a: A, b: B}
def hugfx(at, who, price=None):
    f = [{'icon': 'heart', 'on': who, 'at': at, 'dur': 1.0}, {'sfx': 'ding', 'at': at}]
    if price: f.append({'stamp': price, 'at': at + '+0.4'})
    return f
P = [0, 0, 8.4]
CAM2 = lambda a, b, mv='push', **kw: dict({'on': [a, b], 'shot': 'full', 'from': 'front', 'move': mv}, **kw)
FS = 'from'
# ---- ACT 1
shot('plaza', ['In this town,', 'nobody uses money.', 'You pay with *hugs.*'], pair('p1', 'p2', 'hugs.'),
     CAM2('p1', 'p2'), hugfx('hugs.', 'p1') + [{'sign': {'text': 'NO\nMONEY', 'icon': 'dollar', 'slash': True}, 'at': 'nobody uses money.', 'until': 'end'}])
shot('plaza', ['A pizza?', '*Two hugs.*'], pair('cap', 'chef', 'Two hugs.'), CAM2('cap', 'chef'),
     hugfx('Two hugs.', 'chef', '2 HUGS'), props=[{'type': 'pizza', 'at': [0.9, 0, 9.0]}])
shot('plaza', ['A new phone?', '*Fifty.*', 'Long ones.'], pair('cap', 'p2', 'Fifty.', dur=2.6, eb='love'), CAM2('cap', 'p2'),
     hugfx('Fifty.', 'p2', '50 HUGS') + [{'icon': 'phone', 'on': 'cap', 'at': 'A new phone?', 'dur': 1.0}])
shot('plaza', ['Captain Story', 'was the *richest*', 'kid in town.'],
     {'cap': {'at': P, 'face': 'front', 'expr': 'cool', 'do': [{'do': 'flex', 'at': 'richest', 'dur': 1.2}]}},
     {'on': 'cap', 'shot': 'medium', 'move': 'push'}, [{'glint': 'cap', 'at': 'richest'}, {'stamp': '1,000 HUGS', 'at': 'kid in town.'}])
shot('plaza', ['Because', 'he hugs', '*everyone.*'],
     {'cap': {'at': [0, 0, 7.6], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'cheer', 'at': 'everyone.', 'dur': 1.0}]},
      'p1': {'at': [-1.4, 0, 8.6], 'face': 'front', 'expr': 'love'}, 'p2': {'at': [1.4, 0, 8.6], 'face': 'front', 'expr': 'love'}},
     {'on': [0, 1.2, 8.2], 'shot': 'wide', 'move': 'push'}, [{'icon': 'heart', 'on': 'p1', 'at': 'everyone.', 'dur': 1.0}, {'icon': 'heart', 'on': 'p2', 'at': 'everyone.', 'dur': 1.0}])
# ---- ACT 2: the cop
shot('street', ['Then he got', 'a', '*parking ticket.*'],
     {'scop': {'at': [-0.6, .3, 6.0], 'face': 'right', 'expr': 'angry', 'hold': 'paper', 'do': [{'do': 'point', 'at': 'parking ticket.', 'dur': 1.0}]},
      'scap': {'at': [0.6, .3, 6.0], 'face': 'left', 'expr': 'shock'}},
     {'on': ['scop', 'scap'], 'shot': 'full', 'move': 'push'}, [{'sfx': 'alert', 'at': 'parking ticket.'}])
shot('street', ['"That\'s', '*one hundred*', 'hugs."'],
     {'scop': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'furious', 'do': [{'do': 'slam', 'at': 'one hundred', 'dur': 0.8}]}},
     {'on': 'scop', 'shot': 'medium', 'move': 'zoom-in'}, [{'stamp': '100 HUGS', 'at': 'one hundred'}])
shot('street', ['But the cop', '*hates*', 'hugs.'],
     {'scop': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'disgust', 'do': [{'do': 'headshake', 'at': 'hates', 'dur': 1.2}]}},
     {'on': 'scop', 'shot': 'medium', 'move': 'push'}, [{'icon': 'anger', 'on': 'scop', 'at': 'hates', 'dur': 1.0}])
shot('street', ['Hug one.', 'Hug fifty.', '*Hug ninety-nine...*'],
     {'scap': {'at': [-0.17, .3, 6.0], 'face': 'right', 'expr': 'strain', 'do': [{'do': 'hug', 'at': 0, 'dur': 3.6}]},
      'scop': {'at': [0.17, .3, 6.0], 'face': 'left', 'expr': 'angry', 'do': [{'expr': 'blank', 'at': 'Hug fifty.'}, {'expr': 'smile', 'at': 'Hug ninety-nine...'}]}},
     {'on': ['scop', 'scap'], 'shot': 'full', 'move': 'push'},
     [{'flicker': ['day', 'sunset'], 'at': 'Hug fifty.', 'every': 0.3, 'until': 'end'}, {'sfx': 'tick', 'at': 'Hug one.'}, {'sfx': 'tick', 'at': 'Hug fifty.'}])
shot('street', ['The cop', '*cried.*', 'Happy tears.'],
     {'scop': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'cry', 'do': [{'do': 'cry', 'at': 'cried.', 'dur': 2.0}]}},
     {'on': 'scop', 'shot': 'medium', 'move': 'zoom-in'}, [{'icon': 'heart', 'on': 'scop', 'at': 'Happy tears.', 'dur': 1.2}])
# ---- ACT 3: inflation
shot('classroom', ['Late for school?', '*Ten hugs.*', 'From the teacher.'], pair('cap', 'tch', 'Ten hugs.', pos=(0, 0, 2.6), ea='cringe', eb='love'),
     CAM2('cap', 'tch'), hugfx('Ten hugs.', 'tch', '10 HUGS'))
shot('office', ['The boss', 'paid salaries', '*in hugs.*'], pair('boss', 'wrk', 'in hugs.', pos=(0, 0, 3.6), ea='smirk', eb='cringe'),
     CAM2('boss', 'wrk'), hugfx('in hugs.', 'boss', 'PAYDAY'))
shot('office', ['Very', '*sweaty*', 'hugs.'], {'wrk': {'at': [0, 0, 3.6], 'face': 'front', 'expr': 'disgust', 'do': [{'do': 'shake', 'at': 'sweaty', 'dur': 1.0}]}},
     {'on': 'wrk', 'shot': 'medium', 'move': 'zoom-in'}, [{'icon': 'sweat', 'on': 'wrk', 'at': 'sweaty', 'dur': 1.2}, {'sfx': 'boing', 'at': 'sweaty'}])
shot('plaza', ['Then', 'prices', '*went up.*'], {'mayor': {'at': P, 'face': 'front', 'expr': 'evil', 'do': [{'do': 'point', 'at': 'went up.', 'dur': 1.0}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, [{'stamp': 'x 10', 'at': 'went up.'}, {'sfx': 'riser', 'at': 'prices'}], setOpts={'stage': True})
HUGALL = {}
for i, (a, x) in enumerate((('p1', -2.0), ('p2', -1.2), ('chef', -0.4), ('cap', 0.4), ('tch', 1.2), ('farmer', 2.0))):
    HUGALL[a] = {'at': [x, 0, 8.4 + (0.4 if i % 2 else 0)], 'face': 'right' if i % 2 == 0 else 'left', 'expr': 'strain', 'do': [{'do': 'hug', 'at': 0, 'dur': 3.4}]}
shot('plaza', ['Now everybody', 'hugs', '*all day long.*'], HUGALL, {'on': [0, 1.2, 8.4], 'shot': 'wide', 'move': 'pull'},
     [{'icon': 'heart', 'on': 'chef', 'at': 'hugs', 'dur': 0.8}, {'icon': 'sweat', 'on': 'cap', 'at': 'all day long.', 'dur': 1.0}])
shot('plaza', ['Nobody', 'can', '*move.*'], HUGALL, {'on': [0, 1.2, 8.4], 'shot': 'full', 'move': 'zoom-in'}, [{'sfx': 'boop', 'at': 'move.'}])
# ---- ACT 4: the house
shot('plaza', ['Captain', 'wanted to buy', '*a house.*'], {'cap': {'at': P, 'face': 'front', 'expr': 'happy', 'do': [{'do': 'think', 'at': 0, 'dur': 1.4}]}},
     {'on': 'cap', 'shot': 'medium', 'move': 'push'}, [{'bulb': 'cap', 'at': 'a house.'}])
shot('plaza', ['Price:', '*one million hugs.*'], {'cap': {'at': P, 'face': 'front', 'expr': 'shock'}},
     {'on': 'cap', 'shot': 'close', 'move': 'zoom-in'}, [{'stamp': '1,000,000 HUGS', 'at': 'one million hugs.'}, {'shake': 0.15, 'at': 'one million hugs.'}])
shot('plaza', ['So he hugged.', 'And hugged.', '*For a year.*'], pair('cap', 'farmer', 0, dur=3.6, ea='sleepy', eb='happy'),
     CAM2('cap', 'farmer'), [{'flicker': ['day', 'night'], 'at': 'And hugged.', 'every': 0.22, 'until': 'end'}, {'title': '365 DAYS LATER', 'at': 'For a year.', 'dur': 1.2}])
shot('plaza', ['Hug', '*nine hundred ninety-nine thousand,*', 'nine hundred ninety-nine.'],
     {'cap': {'at': P, 'face': 'front', 'expr': 'dizzy', 'do': [{'do': 'tremble', 'at': 0, 'dur': 3.0}]}},
     {'on': 'cap', 'shot': 'medium', 'move': 'push'}, [{'stamp': '999,999', 'at': 'nine hundred ninety-nine.'}], mood='sunset')
shot('plaza', ['One hug left.', 'And who', 'walked by?'], {}, {'on': [0, 1.3, 8.4], 'shot': 'wide', 'move': 'push'}, [{'sfx': 'riser', 'at': 0}], mood='sunset')
shot('plaza', ['*The cop.*'], {'cop': {'at': [0, 0, 7.6], 'face': 'front', 'expr': 'love', 'do': [{'do': 'walk', 'to': [0, 0, 8.6], 'at': 0, 'dur': 1.4}]}},
     {'on': 'cop', 'shot': 'full', 'move': 'zoom-in'}, [{'icon': 'heart', 'on': 'cop', 'at': 'The cop.', 'dur': 1.2}], mood='sunset', hold=0.6)
shot('plaza', ['He hugged Captain.', 'And', '*never let go.*'], pair('cop', 'cap', 'He hugged Captain.', dur=4.0, ea='love', eb='shock'),
     CAM2('cop', 'cap'), [{'icon': 'heart', 'on': 'cop', 'at': 'never let go.', 'dur': 1.4}, {'sfx': 'boing', 'at': 'He hugged Captain.'}], mood='sunset')
shot('plaza', ['That was', '*three weeks ago.*'], pair('cop', 'cap', 0, dur=3.0, ea='love', eb='dead'),
     CAM2('cop', 'cap'), [{'title': '3 WEEKS LATER', 'at': 'three weeks ago.', 'dur': 1.4}], mood='night', hold=1.0, out='fade')
story = {'title': 'Hug Town', 'logline': 'In a town where you pay with hugs, Captain Story saves up one million hugs for a house.', 'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
json.dump(story, open(OUT, 'w')); print(len(shots), 'shots')
