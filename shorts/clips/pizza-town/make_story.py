import json, base64, sys, random
# Pizza Town: in this town, when you say "pizza", a pizza falls from the sky.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()

VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
S = 0.4
cast = {
    'hero': dict(VY, scale=S), 'heroI': dict(VY),
    'sp1': {'preset': 'girl', 'scale': S}, 'sp2': {'preset': 'dad', 'scale': S},
    'p1': {'preset': 'girl'}, 'p2': {'preset': 'boy'}, 'p3': {'preset': 'dad'},
    'tch': {'preset': 'teacher'}, 'mom': {'preset': 'mom'}, 'chef': {'preset': 'chef'}, 'farmer': {'preset': 'farmer'},
    'mayor': {'preset': 'mayor'}, 'boss': {'preset': 'boss'}, 'cop': {'preset': 'cop'}, 'copS': {'preset': 'cop', 'scale': S},
    'gma': {'preset': 'grandma', 'expr': 'happy'}, 'gpa': {'preset': 'grandpa'},
}

shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)

def pizza(x, z, at=None, s=1.0, y=0):
    s = s * 3.0
    if at is None:
        return {'type': 'pizza', 'at': [x, y, z], 'scale': s}
    return {'type': 'pizza', 'at': [x, y + 9, z], 'scale': s, 'move': {'to': [x, y, z], 'at': at, 'dur': 0.3}}

def rain(n, x0, x1, z0, z1, s=1.0, seed=3, at=None, y=0, every=0.1):
    r = random.Random(seed); out = []
    for k in range(n):
        t = None if at is None else (f'{at}+{every * k:.2f}' if isinstance(at, str) else at + every * k)
        out.append(pizza(r.uniform(x0, x1), r.uniform(z0, z1), t, s, y + r.uniform(0, 0.3) if at is None else y))
    return out

def thud(at):
    return [{'sfx': 'thud', 'at': f'{at}+0.3' if isinstance(at, str) else at + 0.3}, {'punch': 0.12, 'at': f'{at}+0.3' if isinstance(at, str) else at + 0.3}]

NOPIZZA = {'sign': {'text': 'DO NOT SAY\nTHE P-WORD', 'icon': 'stop', 'slash': True}, 'until': 'end'}
# ---------------- ACT 1
shot('street', ['In this town,', 'when you say', '*"pizza"...*'],
     {'hero': {'at': [0, .3, 5.8], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'talk', 'at': '"pizza"...', 'dur': 0.6}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'say': 'Pizza!', 'on': 'hero', 'at': '"pizza"...', 'dur': 0.9}])
shot('plaza', ['a pizza', 'falls from', 'the *sky.*'],
     {'p3': {'at': [0, 0, 8.6], 'face': 'front', 'expr': 'happy', 'do': [{'expr': 'shock', 'at': 'sky.+0.3'}]}},
     {'on': [0, 1.6, 8.6], 'shot': 'full', 'move': 'push'}, [{'sfx': 'whoosh', 'at': 'sky.'}] + thud('sky.'), props=[pizza(0.9, 9.0, 'sky.')])
shot('plaza', ['Hot.', 'Fresh.', '*Extra cheese.*'],
     {'p3': {'at': [0, 0, 8.6], 'face': 'front', 'expr': 'love', 'do': [{'do': 'eat', 'at': 'Fresh.', 'dur': 1.2}]}},
     {'on': 'p3', 'shot': 'medium', 'move': 'push'}, [{'icon': 'heart', 'on': 'p3', 'at': 'Extra cheese.', 'dur': 1.0}], props=[pizza(0.9, 9.0)])
shot('street', ['But it falls', '*fast.*'],
     {'sp2': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'faint', 'at': 'fast.+0.3', 'dur': 1.0}]}},
     {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}, [{'say': 'Pizza?', 'on': 'sp2', 'at': 0, 'dur': 0.8}] + thud('fast.'),
     props=[pizza(0, 6.0, 'fast.', 0.5, 1.0)])
shot('street', ['So nobody', 'says it.', '*Ever.*'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'nervous'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'sus'},
      'hero': {'at': [0, .3, 5.6], 'face': 'front', 'expr': 'smirk'}},
     {'on': [0, 2.1, 5.8], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}, [dict(NOPIZZA, at='Ever.')])
shot('street', ['But Captain Story', 'was', '*hungry.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'evil', 'do': [{'do': 'think', 'at': 0, 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'bulb': 'hero', 'at': 'hungry.'}])
# ---------------- ACT 2
shot('classroom', ['Monday.', 'Lunch was', '*broccoli.*'],
     {'tch': {'spot': 'teacher', 'expr': 'happy', 'do': [{'do': 'talk', 'at': 0, 'dur': 0.8}]}},
     {'on': 'tch', 'shot': 'full', 'move': 'push'}, [{'icon': 'cross', 'pos': [0.5, 0.3], 'at': 'broccoli.', 'dur': 0.8}], setOpts={'board': 'HEALTHY\nLUNCH'})
shot('classroom', ['"Pizza."', 'Lunch for', '*everyone.*'],
     {'heroI': {'at': [0, 0, 1.6], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'cheer', 'at': 'everyone.', 'dur': 0.8}]}},
     {'on': [0, 1.4, 1.6], 'shot': 'full', 'move': 'push'}, [{'say': 'Pizza.', 'on': 'heroI', 'at': 0, 'dur': 0.7}] + thud(0.2),
     props=rain(5, -2.0, 2.0, 0.4, 1.0, 0.9, 3, 0.2, every=0.15), setOpts={'board': 'HEALTHY\nLUNCH'})
shot('living_room', ['Tuesday.', 'Mom forgot', '*dinner.*'],
     {'mom': {'spot': 'center', 'face': 'front', 'expr': 'nervous', 'do': [{'do': 'facepalm', 'at': 'dinner.', 'dur': 1.0}]}},
     {'on': 'mom', 'shot': 'full', 'move': 'push'}, [{'icon': 'sweat', 'on': 'mom', 'at': 'dinner.', 'dur': 0.8}])
shot('living_room', ['"Pizza."', '*Dinner.*'],
     {'mom': {'spot': 'center', 'face': 'front', 'expr': 'shock', 'do': [{'expr': 'love', 'at': 'Dinner.'}]}},
     {'on': 'mom', 'shot': 'full', 'move': 'push'}, thud('Dinner.'), props=[pizza(0.9, 1.8, 'Dinner.', 1.0, 0.9), {'type': 'table', 'at': [0.9, 0, 1.8]}])
shot('plaza', ['Wednesday.', 'A *bully.*'],
     {'p2': {'at': [1.2, 0, 8.6], 'face': 'heroI', 'expr': 'evil', 'do': [{'do': 'flex', 'at': 'bully.', 'dur': 1.0}]},
      'heroI': {'at': [-1.2, 0, 8.6], 'face': 'p2', 'expr': 'sus'}},
     {'on': ['heroI', 'p2'], 'shot': 'full', 'move': 'push'}, [{'icon': 'anger', 'on': 'p2', 'at': 'bully.', 'dur': 0.8}])
shot('plaza', ['"Pizza."', '*Problem solved.*'],
     {'p2': {'at': [1.2, 0, 8.6], 'face': 'front', 'expr': 'dizzy', 'do': [{'do': 'faint', 'at': 'Problem solved.', 'dur': 1.0}]},
      'heroI': {'at': [-1.2, 0, 8.6], 'face': 'front', 'expr': 'cool'}},
     {'on': ['heroI', 'p2'], 'shot': 'full', 'move': 'push'}, thud(0.1), props=[pizza(1.2, 8.6, 0.1, 0.7, 2.3)])
# ---------------- ACT 3
shot('street', ['Thursday,', 'he opened', 'a *pizza shop.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'proud', 'do': [{'do': 'salute', 'at': 'pizza shop.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'sign': {'text': 'FREE\nDELIVERY', 'icon': 'star', 'slash': False}, 'at': 'pizza shop.', 'until': 'end'}])
shot('plaza', ['No oven.', 'No chef.', 'Just *one word.*'],
     {'heroI': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'talk', 'at': 'one word.', 'dur': 0.6}]}},
     {'on': [0, 1.6, 8.4], 'shot': 'full', 'move': 'push'}, [{'say': 'Pizza.', 'on': 'heroI', 'at': 'one word.', 'dur': 0.8}] + thud('one word.'),
     props=rain(4, -2.2, 2.2, 8.8, 9.6, 1.0, 5, 'one word.'))
shot('plaza', ['Parties.', 'Schools.', '*Hospitals.*'],
     {'p1': {'at': [-1.4, 0, 8.4], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'cheer', 'at': 'Hospitals.', 'dur': 1.0}]},
      'p2': {'at': [1.4, 0, 8.4], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'eat', 'at': 'Schools.', 'dur': 1.0}]}},
     {'on': ['p1', 'p2'], 'shot': 'full', 'move': 'push'}, thud('#0') + thud('#1') + thud('#2'),
     props=[pizza(-0.4, 9.0, '#0'), pizza(0.4, 9.2, '#1'), pizza(0, 9.6, '#2')])
shot('street', ['He was', 'the *richest*', 'kid in town.'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'flex', 'at': 'richest', 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'angle': 'low', 'move': 'push'}, [{'icon': 'dollar', 'on': 'hero', 'at': 'richest', 'dur': 1.2}],
     props=[{'type': 'money', 'at': [0.5, 0.3, 6.4], 'scale': 0.5}])
# ---------------- ACT 4: turn
shot('farm', ['Then', 'a rooster', 'heard him.'],
     {}, {'on': [0, 1.4, 1.0], 'shot': 'full', 'move': 'push'}, [{'icon': 'question', 'pos': [0.5, 0.3], 'at': 'heard him.', 'dur': 0.8}],
     props=[{'type': 'rooster', 'at': [0, 0, 1.0], 'scale': 1.4}])
shot('farm', ['And roosters', 'repeat', '*everything.*'],
     {}, {'on': [0, 1.2, 1.0], 'shot': 'full', 'move': 'zoom-in'}, [{'say': 'PIZZAAA!', 'pos': [0.5, 0.3], 'at': 'everything.', 'dur': 1.0}, {'punch': 0.2, 'at': 'everything.'}],
     props=[{'type': 'rooster', 'at': [0, 0, 1.0], 'scale': 1.4}])
shot('farm', ['Every.', 'Single.', '*Morning.*'],
     {'farmer': {'spot': 'center', 'face': 'front', 'expr': 'shock', 'do': [{'do': 'panic', 'at': 'Morning.', 'dur': 1.5}]}},
     {'on': 'farmer', 'shot': 'full', 'move': 'pull'}, thud('#0') + thud('#1') + thud('#2'),
     props=rain(9, -3, 3, -0.6, 1.6, 1.0, 7, '#0', every=0.18))
shot('street', ['Pizza', 'on the', '*roads.*'],
     {}, {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}, thud('roads.'),
     props=rain(12, -2.4, 2.4, 5.0, 7.0, 0.45, 9, 'Pizza', 0.3, 0.12))
shot('office', ['Pizza', 'in the', '*printer.*'],
     {'boss': {'spot': 'center', 'face': 'front', 'expr': 'blank'}},
     {'on': 'boss', 'shot': 'full', 'move': 'push'}, thud('printer.'), props=rain(5, -2.0, 2.0, 1.8, 2.8, 0.9, 11, 'printer.'))
shot('plaza', ['A cop', 'slipped on', '*pepperoni.*'],
     {'cop': {'at': [0, 0, 8.6], 'face': 'front', 'expr': 'shock', 'do': [{'do': 'fall', 'at': 'pepperoni.', 'dur': 1.0}]}},
     {'on': 'cop', 'shot': 'full', 'move': 'push'}, [{'sfx': 'thud', 'at': 'pepperoni.+0.4'}], props=rain(5, -2, 2, 8.8, 9.8, 1.0, 13))
shot('plaza', ['People', 'stopped', '*eating* it.'],
     {'p1': {'at': [-1.2, 0, 8.4], 'face': 'front', 'expr': 'disgust'}, 'p3': {'at': [1.2, 0, 8.4], 'face': 'front', 'expr': 'dead'}},
     {'on': ['p1', 'p3'], 'shot': 'full', 'move': 'push'}, [{'icon': 'skull', 'on': 'p3', 'at': 'eating', 'dur': 1.0}], props=rain(8, -2.6, 2.6, 8.8, 10.4, 1.0, 15))
shot('plaza', ['And the pizzas', 'got', '*bigger.*'],
     {'p3': {'at': [-1.4, 0, 8.4], 'face': 'front', 'expr': 'scared', 'do': [{'do': 'scared', 'at': 'bigger.', 'dur': 1.0}]}},
     {'on': [0, 1.8, 8.6], 'shot': 'full', 'move': 'pull'}, thud('bigger.') + [{'shake': 0.2, 'at': 'bigger.+0.3'}],
     props=[pizza(1.2, 9.2, 'bigger.', 1.4)])
# ---------------- ACT 5: law
shot('plaza', ['So the mayor', 'made a', '*new law.*'],
     {'mayor': {'spot': 'podium', 'expr': 'furious', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'new law.', 'times': 2}]}},
     {'on': 'mayor', 'shot': 'close', 'move': 'push'}, setOpts={'stage': True})
shot('plaza', ['Never.', 'Say.', '*The P-word.*'],
     {'mayor': {'spot': 'podium', 'expr': 'angry', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': '#0'}, {'do': 'slam', 'at': '#1'}, {'do': 'slam', 'at': '#2'}]}},
     {'on': 'mayor', 'shot': 'close', 'move': 'push'}, [dict(NOPIZZA, at='The P-word.')], setOpts={'stage': True})
shot('street', ['The rooster', 'went to', '*jail.*'],
     {'copS': {'at': [0.8, 0.3, 6.0], 'face': 'front', 'expr': 'proud'}},
     {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}, [{'stamp': 'GUILTY', 'at': 'jail.'}],
     props=[{'type': 'rooster', 'at': [-0.4, 0.3, 6.0], 'scale': 0.5}])
shot('street', ["Captain's", 'shop', 'was *over.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'sad', 'do': [{'do': 'shrug', 'at': 'over.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'pull'}, [{'sfx': 'boop', 'at': 'over.'}], mood='sunset')
# ---------------- ACT 6: grandma
shot('living_room', ['Then grandma', 'got a', '*new kitten.*'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'love'}},
     {'on': 'gma', 'shot': 'full', 'move': 'push'}, [{'icon': 'heart', 'on': 'gma', 'at': 'new kitten.', 'dur': 1.0}],
     props=[{'type': 'cat', 'at': [1.0, 0, 1.8], 'scale': 0.8}])
shot('living_room', ['"What\'s', 'her name,', '*grandma?*"'],
     {'heroI': {'spot': 'sofa', 'expr': 'smile', 'do': [{'do': 'talk', 'at': 0, 'dur': 1.0}]}},
     {'on': 'heroI', 'shot': 'full', 'move': 'push'})
shot('living_room', ['Grandma', '*smiled.*'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'happy'}},
     {'on': 'gma', 'shot': 'close', 'move': 'zoom-in'}, [{'sparkle': 'gma', 'at': 'smiled.'}, {'sfx': 'riser', 'at': 0}])
shot('living_room', ['*"Pizza."*'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'happy', 'do': [{'do': 'talk', 'at': 0, 'dur': 0.6}]}, 'heroI': {'at': [-1.6, 0, 1.0], 'face': 'front', 'expr': 'shock'}},
     {'on': ['heroI', 'gma'], 'shot': 'full', 'move': 'static'}, thud('#0') + [{'shake': 0.15, 'at': '#0+0.3'}],
     props=rain(6, -2.4, 2.4, 1.4, 2.6, 0.9, 17, '#0', every=0.12), hold=0.6)
shot('living_room', ['"Here,', 'Pizza!', 'Here, *Pizza!*"'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'happy', 'do': [{'do': 'wave', 'at': 0, 'dur': 2.0}]}},
     {'on': 'gma', 'shot': 'full', 'move': 'pull'}, thud('#1') + thud('#2'),
     props=rain(12, -2.8, 2.8, 1.0, 3.0, 0.9, 19, '#1', every=0.1))
shot('plaza', ['The whole town', 'was', '*buried.*'],
     {}, {'on': [0, 1.6, 8], 'shot': 'wide', 'angle': 'high', 'move': 'crane-up'}, [{'shake': 0.2, 'at': 'buried.'}, {'sfx': 'impact', 'at': 'buried.'}],
     props=rain(24, -5, 5, 6, 12, 1.2, 21, 'The whole town', every=0.07), mood='sunset')
# ---------------- ACT 7: button
shot('plaza', ['That was', 'three', 'years ago.'], {}, {'on': [0, 1.6, 8], 'shot': 'wide', 'move': 'static'},
     [{'title': '3 YEARS LATER', 'at': 0, 'dur': 2.2}], props=rain(24, -5, 5, 6, 12, 1.2, 21), mood='sunset')
shot('living_room', ['The cat', 'is', 'very *fat.*'],
     {}, {'on': [0, 1.0, 1.8], 'shot': 'full', 'move': 'push'}, [{'icon': 'heart', 'pos': [0.5, 0.3], 'at': 'fat.', 'dur': 1.0}],
     props=[{'type': 'cat', 'at': [0, 0, 1.8], 'scale': 2.2}] + rain(4, -2, 2, 2.2, 2.8, 0.9, 23))
shot('street', ['And Captain?', 'He', '*only eats salad.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'dead', 'do': [{'do': 'eat', 'at': 'only eats salad.', 'dur': 1.4}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'icon': 'sweat', 'on': 'hero', 'at': 'only eats salad.', 'dur': 1.0}])
shot('street', ['The rooster?', 'Still', 'in *jail.*'],
     {'copS': {'at': [0.8, 0.3, 6.0], 'face': 'front', 'expr': 'sleepy'}},
     {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}, [{'say': 'Pizza...', 'pos': [0.35, 0.35], 'at': 'jail.', 'dur': 1.0}],
     props=[{'type': 'rooster', 'at': [-0.4, 0.3, 6.0], 'scale': 0.5}], hold=0.8, out='fade')

story = {'title': 'Pizza Town',
         'logline': 'In a town where saying "pizza" drops one from the sky, Captain runs a free pizza shop until grandma names her kitten.',
         'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
json.dump(story, open(OUT, 'w'))
print(len(shots), 'shots')
