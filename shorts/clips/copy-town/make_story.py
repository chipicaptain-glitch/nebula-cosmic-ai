import json, base64, sys
# Copy Town: in this town, whatever Captain wears, everyone copies.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()
VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
def V(**kw):
    d = dict(VY); d.update(kw); return d
def L(base, **kw):
    d = dict(base); d.update(kw); return d
STACHE = lambda b: L(b, beard='#3b2716')
CAPE = '#e8352e'
PJ = dict(shirt='#9ad0ff', pants='#9ad0ff', shirtDesign='star', accent='#ffffff')
P1, P2 = {'preset': 'girl'}, {'preset': 'boy'}
TCH, BOSS, WRK = {'preset': 'teacher'}, {'preset': 'boss'}, {'preset': 'worker'}
MAY, COP = {'preset': 'mayor'}, {'preset': 'cop'}
GMA = {'preset': 'grandma', 'expr': 'happy'}
GRAN = lambda **kw: dict({'preset': 'grandma'}, **kw)
cast = {
    'cap': V(), 'capS': STACHE(VY), 'capC': V(cape=CAPE), 'capPJ': V(**PJ),
    'capG': {'preset': 'grandma', 'skin': '#f5cd30', 'extras': ['shades'], 'hat': 'beanie', 'hatColor': '#141418'},
    'p1': P1, 'p2': P2, 'p1S': STACHE(P1), 'p2S': STACHE(P2), 'tchS': L(TCH, beard='#e8e8e8'), 'tch': TCH,
    'boss': BOSS, 'wrk': WRK, 'bossC': L(BOSS, cape=CAPE), 'wrkC': L(WRK, cape=CAPE),
    'may': MAY, 'mayPJ': L(MAY, **PJ),
    'p1G': GRAN(), 'p2G': GRAN(skin='#8d5a3b', hair='afro'), 'mayG': GRAN(hat='top', hatColor='#151515'),
    'copG': GRAN(hat='police', hatColor='#1f3a8a', extras=['shades']),
    'gma': GMA, 'gmaCap': L(GMA, shirt='#7b3fc4', shirtDesign='hoodname:CAPTAIN|STORY', accent='#ffffff', hat='beanie',
                             hatColor='#141418', headphones='#f4f4f4', extras=['shades']),
}
shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)
def swap(a, b, pos, at, face='front', ea='smirk', eb='proud'):
    return {a: {'at': pos, 'face': face, 'expr': ea, 'do': [{'do': 'vanish', 'at': at}]},
            b: {'at': pos, 'face': face, 'expr': eb, 'hidden': True, 'do': [{'do': 'appear', 'at': at}]}}
def magic(at, who):
    return [{'sfx': 'poof', 'at': at}, {'flash': True, 'at': at}, {'sparkle': who, 'at': at}]
def copies(pairs, at, step=0.25):
    """several people switch outfits one after another"""
    out, fx = {}, []
    for i, (a, b, pos, eb) in enumerate(pairs):
        t = '%s+%.2f' % (at, i * step)
        out.update(swap(a, b, pos, t, ea='blank', eb=eb)); fx += [{'sfx': 'pop', 'at': t}, {'sparkle': b, 'at': t}]
    return out, fx
PL = [0, 0, 8.4]
LP, RP = [-0.9, 0, 8.4], [0.9, 0, 8.4]
TWO = lambda a, b: {'on': [a, b], 'shot': 'full', 'move': 'push'}
I = [0, 0, 1.6]
# ---- ACT 1
shot('plaza', ['In this town,', 'whatever Captain wears,', '*everyone copies.*'],
     {'cap': {'at': [0, 0, 7.6], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'walk', 'to': [0, 0, 9.2], 'at': 0, 'dur': 2.4}]}},
     {'on': 'cap', 'shot': 'full', 'move': 'pull'}, [{'glint': 'cap', 'at': 'everyone copies.'}])
shot('plaza', ['Because', 'he is the town', '*trendsetter.*'],
     {'p1': {'at': LP, 'face': 'front', 'expr': 'love', 'do': [{'do': 'clap', 'at': 'trendsetter.', 'dur': 0.8}]},
      'p2': {'at': RP, 'face': 'front', 'expr': 'love', 'do': [{'do': 'clap', 'at': 'trendsetter.', 'dur': 0.8}]}},
     TWO('p1', 'p2'), [{'stamp': 'TRENDY', 'at': 'trendsetter.'}, {'sfx': 'applause', 'at': 'trendsetter.'}])
# ---- ACT 2: mustache
shot('living_room', ['Monday,', 'he glued on', 'a *big beard.*'], swap('cap', 'capS', I, 'big beard.', ea='evil', eb='proud'),
     {'on': 'cap', 'shot': 'medium', 'move': 'push'}, magic('big beard.', 'capS'))
c, f = copies([('tch', 'tchS', [-1.4, 0, 2.6], 'surprised'), ('p1', 'p1S', [0, 0, 2.6], 'happy'), ('p2', 'p2S', [1.4, 0, 2.6], 'proud')], 'everyone')
shot('classroom', ['By lunch,', '*everyone*', 'had one.'], c, {'on': ['tch', 'p2'], 'shot': 'full', 'move': 'push'}, f)
shot('classroom', ['Even', 'the', '*girls.*'], {'p1S': {'at': [0, 0, 2.6], 'face': 'front', 'expr': 'proud', 'do': [{'do': 'flex', 'at': 'girls.', 'dur': 1.0}]}},
     {'on': 'p1S', 'shot': 'medium', 'move': 'zoom-in'}, [{'glint': 'p1S', 'at': 'girls.'}])
shot('classroom', ['The teacher', 'dyed his', '*white.*'],
     {'tchS': {'at': [0, 0, 2.6], 'face': 'front', 'expr': 'smirk', 'hold': 'paper', 'do': [{'do': 'nod', 'at': 'white.', 'dur': 1.0}]}},
     {'on': 'tchS', 'shot': 'medium', 'move': 'push'}, [{'sparkle': 'tchS', 'at': 'white.'}])
# ---- cape
shot('street', ['Tuesday:', 'a', '*superhero cape.*'],
     swap('cap', 'capC', [0, .3, 6.0], 'superhero cape.', ea='evil', eb='proud') | {},
     {'on': [0, 1.0, 6.0], 'shot': 'full', 'from': 'front-left', 'move': 'push'}, magic('superhero cape.', 'capC'))
c, f = copies([('boss', 'bossC', [-0.9, 0, 3.6], 'proud'), ('wrk', 'wrkC', [0.9, 0, 3.6], 'proud')], 'capes.', 0.3)
shot('office', ['The whole office', 'came to work', 'in *capes.*'], c, dict(TWO('boss', 'wrk'), **{'from': 'front-left'}), f)
shot('office', ['Nobody worked.', 'They just', '*posed.*'],
     {'bossC': {'at': [-0.9, 0, 3.6], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'flex', 'at': 'posed.', 'dur': 1.6, 'hold': True}]},
      'wrkC': {'at': [0.9, 0, 3.6], 'face': 'front', 'expr': 'proud', 'do': [{'do': 'salute', 'at': 'posed.', 'dur': 1.6, 'hold': True}]}},
     dict(TWO('bossC', 'wrkC'), **{'from': 'front-left'}), [{'sfx': 'whoosh', 'at': 'posed.'}, {'glint': 'bossC', 'at': 'posed.'}])
shot('office', ['Then the boss', 'tried to fly', '*off his desk.*'],
     {'bossC': {'at': [0, 0, 3.6], 'face': 'front', 'expr': 'proud', 'do': [{'do': 'jump', 'at': 'tried to fly', 'dur': 0.8}, {'do': 'faint', 'at': 'off his desk.', 'dur': 1.0, 'hold': True}]}},
     {'on': 'bossC', 'shot': 'wide', 'from': 'front-left', 'move': 'push'}, [{'sfx': 'thud', 'at': 'off his desk.+0.3'}, {'shake': 0.15, 'at': 'off his desk.+0.3'}])
# ---- pajamas
shot('bedroom', ['Wednesday,', 'he', '*overslept.*'], {'capPJ': {'spot': 'center', 'face': 'front', 'expr': 'sleepy', 'do': [{'do': 'yawn', 'at': 'overslept.', 'dur': 1.4}]}},
     {'on': 'capPJ', 'shot': 'full', 'move': 'push'}, [{'icon': 'zzz', 'on': 'capPJ', 'at': 0, 'dur': 2.0}, {'sfx': 'snore', 'at': 'overslept.'}])
shot('street', ['He ran outside', 'in his', '*pajamas.*'],
     {'capPJ': {'at': [0, .3, 4.6], 'face': 'front', 'expr': 'shock', 'do': [{'do': 'run', 'to': [0, .3, 6.4], 'at': 0, 'dur': 1.8}]}},
     {'on': [0, 1.0, 6.0], 'shot': 'full', 'move': 'pull'}, [{'icon': 'exclaim', 'on': 'capPJ', 'at': 'pajamas.', 'dur': 1.0}])
c, f = copies([('may', 'mayPJ', PL, 'sleepy')], 'pajamas.')
shot('plaza', ['The mayor', 'gave his speech', 'in *pajamas.*'], c, {'on': 'may', 'shot': 'full', 'move': 'push'}, f)
shot('street', ['Every shop', 'sold out', '*of pajamas.*'], {'capPJ': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'proud'}},
     {'on': [0, 1.0, 6.0], 'shot': 'full', 'move': 'push'}, [{'stamp': 'SOLD OUT', 'at': 'of pajamas.'}])
shot('plaza', ['And', 'fell asleep', '*on stage.*'], {'mayPJ': {'at': PL, 'face': 'front', 'expr': 'asleep', 'do': [{'do': 'sleepstand', 'at': 0, 'dur': 3.0}]}},
     {'on': 'mayPJ', 'shot': 'medium', 'move': 'zoom-in'}, [{'icon': 'zzz', 'on': 'mayPJ', 'at': 'fell asleep', 'dur': 1.6}, {'sfx': 'snore', 'at': 'on stage.'}])
# ---- ACT 3: grandma's dress
shot('living_room', ['Captain', 'wanted to', '*test it.*'], {'cap': {'at': I, 'face': 'front', 'expr': 'evil', 'do': [{'do': 'think', 'at': 0, 'dur': 1.4}]}},
     {'on': 'cap', 'shot': 'medium', 'move': 'push'}, [{'bulb': 'cap', 'at': 'test it.'}])
shot('living_room', ['"Grandma,', 'can I borrow', '*your dress?*"'],
     {'cap': {'at': [0.9, 0, 1.6], 'face': 'left', 'expr': 'grin', 'do': [{'do': 'talk', 'at': 'your dress?', 'dur': 0.6}]},
      'gma': {'at': [-0.9, 0, 1.6], 'face': 'right', 'expr': 'sus'}}, TWO('gma', 'cap'), [{'icon': 'question', 'on': 'gma', 'at': 'your dress?', 'dur': 1.0}])
shot('living_room', ['*Swap.*'],
     dict(swap('cap', 'capG', [0.9, 0, 1.6], 'Swap.', face='left', ea='grin', eb='proud'), **swap('gma', 'gmaCap', [-0.9, 0, 1.6], 'Swap.', face='right', ea='sus', eb='cool')),
     TWO('gma', 'cap'), magic('Swap.', 'capG') + [{'sparkle': 'gmaCap', 'at': 'Swap.'}], hold=0.6)
c, f = copies([('p1', 'p1G', [-2.0, 0, 8.0], 'happy'), ('p2', 'p2G', [-0.7, 0, 8.6], 'happy'), ('may', 'mayG', [0.7, 0, 8.6], 'proud')], 'grandmas.')
c['copG'] = {'at': [2.0, 0, 8.0], 'face': 'front', 'expr': 'angry', 'hidden': True, 'do': [{'do': 'appear', 'at': 'grandmas.+0.75'}]}
f += [{'sfx': 'pop', 'at': 'grandmas.+0.75'}]
shot('plaza', ['The next day,', 'the whole town', 'was *grandmas.*'], c, {'on': [0, 1.2, 8.4], 'shot': 'wide', 'move': 'pull'}, f)
shot('plaza', ['Even', 'the', '*cop.*'], {'copG': {'at': PL, 'face': 'front', 'expr': 'angry', 'do': [{'do': 'salute', 'at': 'cop.', 'dur': 1.2}]}},
     {'on': 'copG', 'shot': 'medium', 'move': 'zoom-in'}, [{'stamp': 'GRANNY COP', 'at': 'cop.'}])
shot('plaza', ['Everyone', 'baked cookies', 'and *pinched cheeks.*'],
     {'p1G': {'at': LP, 'face': 'front', 'expr': 'love', 'do': [{'do': 'clap', 'at': 'baked cookies', 'dur': 0.8}]},
      'p2G': {'at': RP, 'face': 'front', 'expr': 'happy', 'do': [{'do': 'wave', 'at': 'pinched cheeks.', 'dur': 1.2}]}},
     TWO('p1G', 'p2G'), [{'icon': 'heart', 'on': 'p1G', 'at': 'pinched cheeks.', 'dur': 1.0}, {'sfx': 'boing', 'at': 'pinched cheeks.'}],
     props=[{'type': 'cake', 'at': [0, 0, 9.4], 'scale': 0.6}])
shot('plaza', ['Bedtime', 'was', '*7 PM.*'], {'mayG': {'at': PL, 'face': 'front', 'expr': 'sleepy', 'do': [{'do': 'yawn', 'at': '7 PM.', 'dur': 1.4}]}},
     {'on': 'mayG', 'shot': 'medium', 'move': 'push'}, [{'icon': 'clock', 'on': 'mayG', 'at': '7 PM.', 'dur': 1.0}], mood='sunset')
# ---- ACT 4: twist
shot('plaza', ['And grandma?', 'She was wearing', "*Captain's hoodie.*"],
     {'gmaCap': {'at': [0, 0, 7.4], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'walk', 'to': [0, 0, 9.2], 'at': 0, 'dur': 2.6}]}},
     {'on': 'gmaCap', 'shot': 'full', 'move': 'pull'}, [{'glint': 'gmaCap', 'at': "Captain's hoodie."}])
shot('plaza', ['So now', 'she is', 'the *trendsetter.*'], {'gmaCap': {'at': PL, 'face': 'front', 'expr': 'cool', 'do': [{'do': 'dance', 'at': 'the trendsetter.', 'dur': 1.6}]}},
     {'on': 'gmaCap', 'shot': 'medium', 'move': 'push'}, [{'stamp': 'TRENDY', 'at': 'the trendsetter.'}, {'sfx': 'applause', 'at': 'the trendsetter.'}])
shot('living_room', ['And Captain', 'is stuck', '*in the dress.*'], {'capG': {'at': I, 'face': 'front', 'expr': 'cry', 'do': [{'do': 'cry', 'at': 'in the dress.', 'dur': 1.6}]}},
     {'on': 'capG', 'shot': 'full', 'move': 'push'}, [{'icon': 'sweat', 'on': 'capG', 'at': 'is stuck', 'dur': 1.0}])
shot('living_room', ['Forever.'], {'capG': {'at': I, 'face': 'front', 'expr': 'dead'}},
     {'on': 'capG', 'shot': 'medium', 'move': 'zoom-in'}, [{'sfx': 'boop', 'at': 'Forever.'}], hold=1.0, out='fade')
story = {'title': 'Copy Town', 'logline': 'In a town where everyone copies what Captain Story wears, he borrows grandma\'s dress.', 'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
json.dump(story, open(OUT, 'w')); print(len(shots), 'shots')
