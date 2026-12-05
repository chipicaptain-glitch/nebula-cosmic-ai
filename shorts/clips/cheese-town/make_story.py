import json, base64, sys
# Cheese Town: in this town, when you say "cheese", you freeze into a statue.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()

VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
STONE = {'skin': '#a7a7a2', 'shirt': '#94948f', 'pants': '#85857f', 'shoes': '#8c8c86', 'hairColor': '#7c7c77',
         'hatColor': '#7c7c77', 'accent': '#b0b0aa', 'headphones': '#9c9c96', 'beard': '#8a8a85', 'blink': False}
def stone(base):
    d = dict(base); d.update({k: v for k, v in STONE.items() if k != 'beard' or 'beard' in base}); return d
S = 0.4
cast = {
    'hero': dict(VY, scale=S), 'heroI': dict(VY), 'heroS': stone(VY),
    'sp1': {'preset': 'girl', 'scale': S}, 'sp2': {'preset': 'dad', 'scale': S},
    'p1': {'preset': 'girl'}, 'p2': {'preset': 'boy'}, 'p3': {'preset': 'dad'},
    'p1S': stone({'preset': 'girl'}), 'p2S': stone({'preset': 'boy'}), 'p3S': stone({'preset': 'dad'}),
    'tch': {'preset': 'teacher'}, 'tchS': stone({'preset': 'teacher'}),
    'mom': {'preset': 'mom'}, 'momS': stone({'preset': 'mom'}),
    'mayor': {'preset': 'mayor'}, 'mayorS': stone({'preset': 'mayor'}),
    'chef': {'preset': 'chef'}, 'gma': {'preset': 'grandma', 'expr': 'happy'},
}

shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)

def freeze(a, b, pos, at, face='front', ea='grin', eb='grin', extra=None):
    A = {'at': pos, 'face': face, 'expr': ea, 'do': [{'do': 'vanish', 'at': at}]}
    B = {'at': pos, 'face': face, 'expr': eb, 'hidden': True, 'do': [{'do': 'appear', 'at': at}]}
    if extra: A.update(extra); B.update(extra)
    return {a: A, b: B}
def snap(at):
    return [{'flash': True, 'at': at}, {'sfx': 'stamp', 'at': at, 'gain': 0.7}]
def statue(pos, face='front', expr='grin'):
    return {'at': pos, 'face': face, 'expr': expr}

NOPHOTO = {'sign': {'text': 'NO\nPHOTOS', 'icon': 'phone', 'slash': True}, 'until': 'end'}
NOCHEESE = {'sign': {'text': 'NO\nCHEESE', 'icon': 'cross', 'slash': True}, 'until': 'end'}
STREET3 = {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}
H = [0, .3, 6.0]
P = [0, 0, 8.4]
# ---------------- ACT 1: rule
shot('street', ['In this town,', 'when you say', '"*cheese...*"'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'grin', 'do': [{'do': 'talk', 'at': 'cheese...', 'dur': 0.6}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'say': 'Cheese!', 'on': 'hero', 'at': 'cheese...', 'dur': 1.0}])
shot('plaza', ['you *freeze.*'],
     freeze('p3', 'p3S', P, 'freeze.', ea='grin', extra={'hold': 'phone'}),
     {'on': [0, 1.5, 8.4], 'shot': 'full', 'move': 'push'}, snap('freeze.'))
shot('plaza', ['Like a statue.', 'For one', '*whole hour.*'],
     {'p3S': dict(statue(P), hold='phone')},
     {'on': 'p3S', 'shot': 'full', 'move': 'push'}, [{'icon': 'clock', 'on': 'p3S', 'at': 'whole hour.', 'dur': 1.0}],
     props=[{'type': 'chicken', 'at': [0, 2.25, 8.4], 'scale': 0.7, 'yaw': 30}])
shot('street', ['So nobody', 'takes', '*photos.*'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'scared'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'sus'},
      'hero': {'at': [0, .3, 5.6], 'face': 'front', 'expr': 'smirk'}},
     STREET3, [dict(NOPHOTO, at='photos.')])
shot('street', ['But Captain Story', 'had a', '*plan.*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'evil', 'hold': 'phone', 'do': [{'do': 'think', 'at': 0, 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'bulb': 'hero', 'at': 'plan.'}])
# ---------------- ACT 2: abuse
T = [0, 0, 2.0]
shot('classroom', ['Monday.', 'Too much', '*homework.*'],
     {'tch': {'at': T, 'face': 'front', 'expr': 'evil', 'do': [{'do': 'point', 'at': 'homework.', 'dur': 0.8}]}},
     {'on': 'tch', 'shot': 'full', 'move': 'push'}, [{'punch': 0.12, 'at': 'homework.'}], setOpts={'board': 'HOMEWORK\nPAGE 1-500'})
shot('classroom', ['Captain said,', '"Smile!', 'Say *cheese!*"'],
     {'heroI': {'at': [0, 0, 1.8], 'face': 'front', 'expr': 'evil', 'hold': 'phone', 'do': [{'do': 'talk', 'at': 'Smile!', 'dur': 1.0}]}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, [{'icon': 'phone', 'on': 'heroI', 'at': 'cheese!', 'dur': 0.8}], setOpts={'board': 'HOMEWORK\nPAGE 1-500'})
shot('classroom', ['"*Cheese.*"', 'Frozen.'],
     freeze('tch', 'tchS', T, 'Cheese.'),
     {'on': [0, 1.5, 2.0], 'shot': 'full', 'move': 'push'}, snap('Cheese.') + [{'say': 'Cheese!', 'on': 'tch', 'at': 0, 'dur': 0.6}],
     setOpts={'board': 'HOMEWORK\nPAGE 1-500'})
shot('classroom', ['One hour', 'of', '*free time.*'],
     {'heroI': {'at': [0, 0, 1.8], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'dance', 'at': 0, 'dur': 2.0}]}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, [{'icon': 'note', 'on': 'heroI', 'at': 'free time.', 'dur': 1.0}], setOpts={'board': 'HOMEWORK\nPAGE 1-500'})
M = [0, 0, 1.0]
shot('living_room', ['Tuesday.', '"Eat your', '*vegetables!*"'],
     {'mom': {'at': M, 'face': 'front', 'expr': 'furious', 'do': [{'do': 'point', 'at': 'vegetables!', 'dur': 0.8}]}},
     {'on': 'mom', 'shot': 'full', 'move': 'push'}, [{'icon': 'anger', 'on': 'mom', 'at': 'vegetables!', 'dur': 0.8}])
shot('living_room', ['"Say *cheese!*"', 'Mom', '*froze.*'],
     freeze('mom', 'momS', M, 'froze.', ea='furious', eb='furious'),
     {'on': [0, 1.5, 1.0], 'shot': 'full', 'move': 'push'}, snap('froze.'))
shot('living_room', ['Dinner', 'was', '*cake.*'],
     {'heroI': {'spot': 'center', 'face': 'front', 'expr': 'happy', 'do': [{'do': 'eat', 'at': 0, 'dur': 2.0}]}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, [{'icon': 'heart', 'on': 'heroI', 'at': 'cake.', 'dur': 1.0}],
     props=[{'type': 'cake', 'at': [1.2, 0.9, 1.8], 'scale': 0.55}])
# ---------------- ACT 3: business
shot('street', ['Wednesday,', 'he started', 'a *business.*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'proud', 'hold': 'phone', 'do': [{'do': 'salute', 'at': 'business.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'sign': {'text': 'STATUE\nMAKER', 'icon': 'star', 'slash': False}, 'at': 'business.', 'until': 'end'}])
shot('plaza', ['The mayor', 'wanted', 'a *statue.*'],
     {'mayor': {'at': P, 'face': 'front', 'expr': 'proud', 'do': [{'do': 'flex', 'at': 'statue.', 'dur': 1.0}]}},
     {'on': 'mayor', 'shot': 'full', 'move': 'push'}, [{'icon': 'star', 'on': 'mayor', 'at': 'statue.', 'dur': 1.0}])
shot('plaza', ['"Say *cheese!*"', 'One free', '*statue.*'],
     freeze('mayor', 'mayorS', P, 'cheese!+0.3', ea='grin', eb='grin'),
     {'on': [0, 1.5, 8.4], 'shot': 'full', 'move': 'push'}, snap('cheese!+0.3') + [{'sparkle': 'mayorS', 'at': 'statue.'}])
shot('plaza', ['The pigeons', '*loved* it.'],
     {'mayorS': statue(P)},
     {'on': 'mayorS', 'shot': 'medium', 'move': 'push'}, [{'icon': 'heart', 'pos': [0.5, 0.2], 'at': 'loved', 'dur': 1.0}],
     props=[{'type': 'chicken', 'at': [0, 2.4, 8.4], 'scale': 0.7, 'yaw': -20}])
shot('street', ['He was', 'the *richest*', 'photographer in town.'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'cool', 'hold': 'phone', 'do': [{'do': 'flex', 'at': 'richest', 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'angle': 'low', 'move': 'push'}, [{'icon': 'dollar', 'on': 'hero', 'at': 'richest', 'dur': 1.2}],
     props=[{'type': 'money', 'at': [0.5, 0.3, 6.4], 'scale': 0.5}])
# ---------------- ACT 4: turn
shot('plaza', ['Then', 'a cheese shop', '*opened.*'],
     {'chef': {'at': P, 'face': 'front', 'expr': 'happy', 'do': [{'do': 'wave', 'at': 'opened.', 'dur': 1.0}]}},
     {'on': 'chef', 'shot': 'full', 'move': 'push'}, [{'title': 'GRAND OPENING', 'style': 'banner', 'at': 'opened.', 'dur': 1.4}])
shot('plaza', ['The owner', 'yelled...', '"*Free cheese!*"'],
     {'chef': {'at': P, 'face': 'front', 'expr': 'laugh', 'do': [{'do': 'cheer', 'at': 'Free cheese!', 'dur': 1.0}]}},
     {'on': 'chef', 'shot': 'medium', 'move': 'zoom-in'}, [{'say': 'FREE CHEESE!', 'on': 'chef', 'at': 'Free cheese!', 'dur': 1.2}])
shot('plaza', ['And everyone', 'said', '*cheese.*'],
     dict(**freeze('p1', 'p1S', [-1.4, 0, 8.4], 'cheese.'), **freeze('p2', 'p2S', [0, 0, 8.7], 'cheese.+0.15'), **freeze('p3', 'p3S', [1.4, 0, 8.4], 'cheese.+0.3')),
     {'on': [0, 1.5, 8.4], 'shot': 'wide', 'move': 'push'}, snap('cheese.'))
shot('plaza', ['The whole town', 'froze', 'for *a week.*'],
     {'p1S': statue([-1.4, 0, 8.4]), 'p2S': statue([0, 0, 8.7]), 'p3S': statue([1.4, 0, 8.4])},
     {'on': [0, 1.6, 8], 'shot': 'wide', 'angle': 'high', 'move': 'crane-up'},
     [{'title': '1 WEEK', 'style': 'banner', 'at': 'a week.', 'dur': 1.2}], mood='night')
shot('plaza', ['Tourists', 'thought it was', 'a *museum.*'],
     {'p1S': statue([-1.4, 0, 8.4]), 'p2S': statue([0, 0, 8.7]), 'p3S': statue([1.4, 0, 8.4])},
     {'on': [0, 1.5, 8.4], 'shot': 'wide', 'move': 'push'}, [{'sign': {'text': 'MUSEUM', 'icon': 'star', 'slash': False}, 'at': 'museum.', 'until': 'end'}],
     props=[{'type': 'chicken', 'at': [0, 2.25, 8.7], 'scale': 0.7}])
# ---------------- ACT 5: law
shot('plaza', ['When the mayor', 'unfroze,', 'he was *furious.*'],
     {'mayor': {'spot': 'podium', 'expr': 'furious', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'furious.', 'times': 2}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, [{'icon': 'anger', 'on': 'mayor', 'at': 'furious.', 'dur': 0.8}], setOpts={'stage': True})
shot('plaza', ['No.', 'More.', '*Cheese.*'],
     {'mayor': {'spot': 'podium', 'expr': 'angry', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'No.'}, {'do': 'slam', 'at': 'More.'}, {'do': 'slam', 'at': 'Cheese.'}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, [dict(NOCHEESE, at='Cheese.')], setOpts={'stage': True})
shot('street', ['Now', 'everyone says', '"*broccoli*" in photos.'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'grin', 'hold': 'phone'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'grin'}},
     STREET3, [dict(NOCHEESE, at=0, instant=True), {'say': 'Broccoli!', 'on': 'sp2', 'at': 'broccoli', 'dur': 1.0}, {'flash': True, 'at': 'in photos.'}])
shot('street', ["Captain's", 'business', 'was *over.*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'sad', 'do': [{'do': 'shrug', 'at': 'over.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'pull'}, [{'sfx': 'boop', 'at': 'over.'}], mood='sunset')
# ---------------- ACT 6: grandma
G = [0, 0, 1.0]
shot('living_room', ['Then grandma', 'wanted', 'a *family photo.*'],
     {'gma': {'at': G, 'face': 'front', 'expr': 'happy', 'hold': 'phone', 'do': [{'do': 'point', 'at': 'family photo.', 'dur': 0.8}]}},
     {'on': 'gma', 'shot': 'full', 'move': 'push'}, [{'icon': 'heart', 'on': 'gma', 'at': 'family photo.', 'dur': 1.0}])
shot('living_room', ['Captain', '*smiled.*'],
     {'heroI': {'at': G, 'face': 'front', 'expr': 'grin'}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, [{'glint': 'heroI', 'at': 'smiled.'}])
shot('living_room', ['Grandma', 'said...', '"*CHEESE!*"'],
     {'gma': {'at': G, 'face': 'front', 'expr': 'laugh', 'hold': 'phone', 'do': [{'do': 'talk', 'at': 'CHEESE!', 'dur': 0.8}]}},
     {'on': 'gma', 'shot': 'medium', 'move': 'zoom-in'}, [{'say': 'CHEESE!', 'on': 'gma', 'at': 'CHEESE!', 'dur': 1.0}, {'punch': 0.2, 'at': 'CHEESE!'}])
shot('living_room', ['Not once.', '*Five hundred*', 'times.'],
     freeze('heroI', 'heroS', G, 'Not once.'),
     {'on': [0, 1.5, 1.0], 'shot': 'full', 'move': 'push'},
     snap('Not once.') + [{'flash': True, 'at': 'Five hundred'}, {'flash': True, 'at': 'times.'}, {'stamp': 'x 500', 'at': 'Five hundred'}])
# ---------------- ACT 7: button
shot('plaza', ['That was', 'three', 'weeks ago.'], {}, {'on': [0, 1.6, 8], 'shot': 'wide', 'move': 'static'},
     [{'title': '3 WEEKS LATER', 'at': 0, 'dur': 2.2}], mood='sunset')
shot('living_room', ['Grandma', 'uses him', 'as a *coat rack.*'],
     {'heroS': dict(statue([-0.8, 0, 1.0]), hold='paper'), 'gma': {'at': [0.9, 0, 1.3], 'face': 'left', 'expr': 'happy', 'do': [{'do': 'point', 'at': 'coat rack.', 'dur': 0.8, 'dir': 'left'}]}},
     {'on': ['heroS', 'gma'], 'shot': 'full', 'move': 'push'}, [{'sparkle': 'heroS', 'at': 'coat rack.'}])
shot('living_room', ['And Captain?', 'Still', '*smiling.*'],
     {'heroS': statue(G)},
     {'on': 'heroS', 'shot': 'medium', 'move': 'push'}, [{'glint': 'heroS', 'at': 'smiling.'}], hold=0.8, out='fade')

story = {'title': 'Cheese Town',
         'logline': 'In a town where saying cheese freezes you into a statue, Captain sells free statues until grandma takes 500 family photos.',
         'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
json.dump(story, open(OUT, 'w'))
print(len(shots), 'shots')
