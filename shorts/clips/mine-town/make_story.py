import json, base64, sys
# Mine Town: in this town, when you say "mine", whatever you point at becomes two.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()

VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
S = 0.4
MAY = {'preset': 'mayor'}
cast = {
    'hero': dict(VY, scale=S), 'heroI': dict(VY), 'heroB': dict(VY), 'heroC': dict(VY), 'heroD': dict(VY),
    'sp1': {'preset': 'girl', 'scale': S}, 'sp2': {'preset': 'dad', 'scale': S},
    'p1': {'preset': 'girl'}, 'p2': {'preset': 'boy'}, 'chef': {'preset': 'chef'},
    'mayor': dict(MAY), 'mayorB': dict(MAY), 'mayorC': dict(MAY), 'mayorD': dict(MAY),
    'gma': {'preset': 'grandma', 'expr': 'happy'},
}

shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)

def dup(t, pos, at, **kw):
    """a copy of a prop that pops up at `pos` at time `at`"""
    x, y, z = pos
    p = {'type': t, 'at': [x, y - 8, z], 'move': {'to': pos, 'at': at, 'dur': 0.06}}
    p.update(kw); return p
def pop(at, who=None):
    fx = [{'sfx': 'pop', 'at': at}]
    if who: fx.append({'sparkle': who, 'at': at})
    return fx
def clone(pos, at, face='front', expr='surprised', **kw):
    d = {'at': pos, 'face': face, 'expr': expr, 'hidden': True, 'do': [{'do': 'appear', 'at': at}]}
    d.update(kw); return d
def mine(who, at, text='Mine!'):
    return [{'say': text, 'on': who, 'at': at, 'dur': 0.9}]

NOMINE = {'sign': {'text': 'NO\n"MINE"', 'icon': 'cross', 'slash': True}, 'until': 'end'}
STREET3 = {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}
H = [0, .3, 6.0]
P = [0, 0, 8.4]
# ---------------- ACT 1: rule
shot('street', ['In this town,', 'when you say', '"*mine...*"'],
     {'hero': {'at': [-0.3, .3, 6.0], 'face': 'front', 'expr': 'smirk', 'do': [{'do': 'point', 'at': 'mine...', 'dur': 1.0, 'dir': 'right'}]}},
     {'on': [0, 2.2, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0], 'offset': [0, -0.6, -2.2]}, mine('hero', 'mine...', 'Mine...'),
     props=[{'type': 'ball', 'at': [0.45, .3, 6.2], 'scale': 0.4}])
shot('plaza', ['whatever you point at', 'becomes *two.*'],
     {'p2': {'at': [-1.0, 0, 8.4], 'face': 'right', 'expr': 'happy', 'do': [{'do': 'point', 'at': 0, 'dur': 2.0, 'dir': 'right'}, {'expr': 'shock', 'at': 'two.'}]}},
     {'on': [0, 1.4, 8.4], 'shot': 'full', 'move': 'push'}, pop('two.') + [{'icon': 'exclaim', 'on': 'p2', 'at': 'two.', 'dur': 0.8}],
     props=[{'type': 'ball', 'at': [0.6, 0, 8.4]}, dup('ball', [1.3, 0, 8.4], 'two.', color='#2b9bd8')])
shot('street', ['So nobody', 'says', '"*mine.*"'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'scared'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'sus'},
      'hero': {'at': [0, .3, 5.6], 'face': 'front', 'expr': 'smirk'}},
     STREET3, [dict(NOMINE, at='mine.')])
shot('street', ['But Captain Story', 'had a', '*plan.*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'evil', 'do': [{'do': 'think', 'at': 0, 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'bulb': 'hero', 'at': 'plan.'}])
# ---------------- ACT 2: abuse
shot('living_room', ['Monday.', 'One dollar.', '"*Mine.*"'],
     {'heroI': {'at': [-0.5, 0, 1.6], 'face': 'front', 'expr': 'evil', 'do': [{'do': 'point', 'at': 'Mine.', 'dur': 1.0, 'dir': 'right'}]}},
     {'on': [0, 1.4, 1.6], 'shot': 'full', 'move': 'push'}, mine('heroI', 'Mine.') + pop('Mine.+0.2'),
     props=[{'type': 'money', 'at': [0.6, 0.9, 1.8], 'scale': 0.6}, dup('money', [0.9, 0.9, 2.0], 'Mine.+0.2', scale=0.6)])
shot('living_room', ['"Mine."', '"Mine."', '"*Mine.*"'],
     {'heroI': {'at': [-0.5, 0, 1.6], 'face': 'front', 'expr': 'laugh', 'do': [{'do': 'point', 'at': 0, 'dur': 2.4, 'dir': 'right'}]}},
     {'on': [0, 1.4, 1.6], 'shot': 'full', 'move': 'zoom-in'}, pop('#0') + pop('#1') + pop('#2') + [{'shake': 0.1, 'at': '#2'}],
     props=[{'type': 'money', 'at': [0.6, 0.9, 1.8], 'scale': 0.6}, {'type': 'money', 'at': [0.9, 0.9, 2.0], 'scale': 0.6},
            dup('money', [0.6, 1.2, 1.9], '#0', scale=0.6), dup('money', [0.9, 1.2, 2.1], '#1', scale=0.6),
            dup('money', [0.75, 1.5, 2.0], '#2', scale=0.9), dup('money', [0.3, 0.9, 2.2], '#2', scale=0.9)])
shot('living_room', ['Tuesday.', 'One cake.', '"*Mine.*"'],
     {'heroI': {'at': [-0.5, 0, 1.6], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'point', 'at': 'Mine.', 'dur': 1.0, 'dir': 'right'}]}},
     {'on': [0, 1.4, 1.6], 'shot': 'full', 'move': 'push'}, mine('heroI', 'Mine.') + pop('Mine.+0.2'),
     props=[{'type': 'cake', 'at': [0.6, 0.9, 1.8], 'scale': 0.5}, dup('cake', [1.1, 0.9, 1.8], 'Mine.+0.2', scale=0.5)])
shot('living_room', ['He ate', '*sixty-four* cakes.'],
     {'heroI': {'spot': 'center', 'face': 'front', 'expr': 'happy', 'do': [{'do': 'eat', 'at': 0, 'dur': 2.0}]}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, [{'stamp': 'x 64', 'at': 'sixty-four'}],
     props=[{'type': 'cake', 'at': [1.2, 0.9, 1.8], 'scale': 0.5}])
shot('classroom', ['Wednesday.', 'Only one', '*answer sheet?*'],
     {'heroI': {'at': [0, 0, 1.8], 'face': 'front', 'expr': 'smirk', 'hold': 'paper', 'do': [{'do': 'point', 'at': 'answer sheet?', 'dur': 1.0}]}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, [{'icon': 'check', 'on': 'heroI', 'at': 'answer sheet?', 'dur': 0.9}], setOpts={'board': 'FINAL EXAM'})
shot('classroom', ['"*Mine.*"', 'Now the whole class', 'got an *A.*'],
     {'p1': {'at': [-1.0, 0, 1.6], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'cheer', 'at': 'A.', 'dur': 1.0}]},
      'p2': {'at': [1.0, 0, 1.6], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'cheer', 'at': 'A.', 'dur': 1.0}]}},
     {'on': ['p1', 'p2'], 'shot': 'full', 'move': 'push'}, [{'stamp': 'A+', 'at': 'A.'}], setOpts={'board': 'FINAL EXAM'})
# ---------------- ACT 3: business
shot('street', ['Then he', 'opened', 'a *copy shop.*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'proud', 'do': [{'do': 'salute', 'at': 'copy shop.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'sign': {'text': 'COPY\nSHOP', 'icon': 'star', 'slash': False}, 'at': 'copy shop.', 'until': 'end'}])
shot('plaza', ['Only', 'one pizza', 'for *ten* kids?'],
     {'chef': {'at': [-0.6, 0, 8.4], 'face': 'front', 'expr': 'nervous', 'do': [{'do': 'shrug', 'at': 'ten', 'dur': 0.8}]}},
     {'on': [0, 1.4, 8.4], 'shot': 'full', 'move': 'push'}, [{'icon': 'sweat', 'on': 'chef', 'at': 'ten', 'dur': 0.8}],
     props=[{'type': 'pizza', 'at': [0.7, 1.0, 8.6], 'scale': 1.4}])
shot('plaza', ['"Mine. Mine.', '*Mine.*"', 'Pizza party.'],
     {'heroI': {'at': [-0.6, 0, 8.4], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'point', 'at': 0, 'dur': 2.0, 'dir': 'right'}, {'do': 'cheer', 'at': 'Pizza party.', 'dur': 1.0}]}},
     {'on': [0, 1.4, 8.4], 'shot': 'full', 'move': 'push'}, pop('#0') + pop('#1') + pop('Mine.') + [{'title': 'PIZZA PARTY', 'style': 'banner', 'at': 'Pizza party.', 'dur': 1.2}],
     props=[{'type': 'pizza', 'at': [0.7, 1.0, 8.6], 'scale': 1.4}, dup('pizza', [0.7, 1.4, 8.6], '#0', scale=1.4),
            dup('pizza', [0.7, 1.8, 8.6], '#1', scale=1.4), dup('pizza', [0.7, 2.2, 8.6], 'Mine.', scale=1.4)])
shot('street', ['He was', 'the *richest*', 'kid in town.'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'cool', 'do': [{'do': 'flex', 'at': 'richest', 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'angle': 'low', 'move': 'push'}, [{'icon': 'dollar', 'on': 'hero', 'at': 'richest', 'dur': 1.2}],
     props=[{'type': 'money', 'at': [0.5, 0.3, 6.4], 'scale': 0.5}, {'type': 'money', 'at': [-0.5, 0.3, 6.4], 'scale': 0.5}])
# ---------------- ACT 4: turn
shot('plaza', ['Then', 'the mayor', 'tried it.'],
     {'mayor': {'at': P, 'face': 'front', 'expr': 'evil', 'do': [{'do': 'think', 'at': 0, 'dur': 1.4}]}},
     {'on': 'mayor', 'shot': 'full', 'move': 'push'}, [{'bulb': 'mayor', 'at': 'tried it.'}])
shot('plaza', ['He pointed', 'at a mirror...', '"*Mine.*"'],
     {'mayor': {'at': [-0.7, 0, 8.4], 'face': 'front', 'expr': 'proud', 'do': [{'do': 'point', 'at': 'Mine.', 'dur': 1.0}]},
      'mayorB': clone([0.7, 0, 8.4], 'Mine.+0.2', expr='shock')},
     {'on': [0, 1.4, 8.4], 'shot': 'full', 'move': 'push'}, mine('mayor', 'Mine.') + pop('Mine.+0.2', 'mayorB'))
shot('plaza', ['Two mayors.', 'Both', 'yelled "*mine!*"'],
     {'mayor': {'at': [-0.7, 0, 8.4], 'face': 'right', 'expr': 'furious', 'do': [{'do': 'point', 'at': 'mine!', 'dur': 1.0, 'dir': 'right'}]},
      'mayorB': {'at': [0.7, 0, 8.4], 'face': 'left', 'expr': 'furious', 'do': [{'do': 'point', 'at': 'mine!', 'dur': 1.0, 'dir': 'left'}]},
      'mayorC': clone([-1.9, 0, 8.6], 'mine!+0.2', expr='shock'), 'mayorD': clone([1.9, 0, 8.6], 'mine!+0.3', expr='shock')},
     {'on': [0, 1.4, 8.4], 'shot': 'wide', 'move': 'push'}, pop('mine!+0.2', 'mayorC') + pop('mine!+0.3', 'mayorD'))
shot('plaza', ['By lunch,', 'there were', '*five hundred* mayors.'],
     {'mayor': {'at': [-1.4, 0, 8.4], 'face': 'front', 'expr': 'furious'}, 'mayorB': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'angry'},
      'mayorC': {'at': [1.4, 0, 8.4], 'face': 'front', 'expr': 'furious'}, 'mayorD': {'at': [0.7, 0, 7.0], 'face': 'front', 'expr': 'angry'}},
     {'on': [0, 1.6, 8], 'shot': 'wide', 'angle': 'high', 'move': 'crane-up'}, [{'stamp': 'x 500', 'at': 'five hundred'}])
# ---------------- ACT 5: law
shot('plaza', ['The mayors', 'made a', '*new law.*'],
     {'mayor': {'spot': 'podium', 'expr': 'furious', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'new law.', 'times': 2}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, setOpts={'stage': True})
shot('plaza', ['No.', 'More.', '*Mine.*'],
     {'mayor': {'spot': 'podium', 'expr': 'angry', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'No.'}, {'do': 'slam', 'at': 'More.'}, {'do': 'slam', 'at': 'Mine.'}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, [dict(NOMINE, at='Mine.')], setOpts={'stage': True})
shot('street', ['Now everyone', 'only says', '"*ours.*"'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'smile'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'smile'}},
     STREET3, [dict(NOMINE, at=0, instant=True), {'say': 'Ours!', 'on': 'sp1', 'at': 'ours.', 'dur': 1.0}])
shot('street', ["Captain's", 'shop', 'was *closed.*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'sad', 'do': [{'do': 'shrug', 'at': 'closed.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'pull'}, [{'sfx': 'boop', 'at': 'closed.'}], mood='sunset')
# ---------------- ACT 6: grandma
shot('living_room', ['Then grandma', 'hugged him.'],
     {'gma': {'at': [-0.9, 0, 1.2], 'face': 'right', 'expr': 'love', 'do': [{'do': 'hug', 'at': 'hugged him.', 'dur': 1.4}]},
      'heroI': {'at': [0.9, 0, 1.2], 'face': 'left', 'expr': 'happy'}},
     {'on': ['gma', 'heroI'], 'shot': 'full', 'move': 'push'}, [{'icon': 'heart', 'on': 'gma', 'at': 'hugged him.', 'dur': 1.0}])
shot('living_room', ['"My favorite', 'grandson.', '*Mine.*"'],
     {'gma': {'at': [-0.9, 0, 1.2], 'face': 'right', 'expr': 'happy', 'do': [{'do': 'point', 'at': 'Mine.', 'dur': 1.0, 'dir': 'right'}]},
      'heroI': {'at': [0.9, 0, 1.2], 'face': 'left', 'expr': 'shock'}},
     {'on': ['gma', 'heroI'], 'shot': 'full', 'move': 'zoom-in'}, mine('gma', 'Mine.', 'Mine!') + [{'sfx': 'riser', 'at': 0}])
shot('living_room', ['*Poof.*', 'Two Captains.'],
     {'heroI': {'at': [-1.0, 0, 1.2], 'face': 'front', 'expr': 'shock'},
      'heroB': clone([1.0, 0, 1.2], 'Poof.', expr='shock')},
     {'on': [0, 1.4, 1.2], 'shot': 'wide', 'move': 'push'}, pop('Poof.', 'heroB') + [{'flash': True, 'at': 'Poof.'}])
shot('living_room', ['Both pointed', 'at each other...', '"*MINE!*"'],
     {'heroI': {'at': [-1.0, 0, 1.2], 'face': 'right', 'expr': 'angry', 'do': [{'do': 'point', 'at': 'MINE!', 'dur': 1.0, 'dir': 'right'}]},
      'heroB': {'at': [1.0, 0, 1.2], 'face': 'left', 'expr': 'angry', 'do': [{'do': 'point', 'at': 'MINE!', 'dur': 1.0, 'dir': 'left'}]},
      'heroC': clone([-1.8, 0, 1.6], 'MINE!+0.2', expr='shock'), 'heroD': clone([1.8, 0, 1.6], 'MINE!+0.3', expr='shock')},
     {'on': [0, 1.4, 1.3], 'shot': 'wide', 'move': 'push'}, pop('MINE!+0.2', 'heroC') + pop('MINE!+0.3', 'heroD') + [{'shake': 0.12, 'at': 'MINE!'}])
# ---------------- ACT 7: button
shot('plaza', ['That was', 'three', 'years ago.'], {}, {'on': [0, 1.6, 8], 'shot': 'wide', 'move': 'static'},
     [{'title': '3 YEARS LATER', 'at': 0, 'dur': 2.2}], mood='sunset')
shot('plaza', ['There are', '*ten thousand*', 'Captains.'],
     {'heroI': {'at': [-1.8, 0, 8.6], 'face': 'front', 'expr': 'cool'}, 'heroB': {'at': [0, 0, 8.6], 'face': 'front', 'expr': 'cool'},
      'heroC': {'at': [1.8, 0, 8.6], 'face': 'front', 'expr': 'cool'}, 'heroD': {'at': [0.9, 0, 6.6], 'face': 'front', 'expr': 'cool'}},
     {'on': [0, 1.6, 8], 'shot': 'wide', 'angle': 'high', 'move': 'crane-up'}, [{'stamp': 'x 10,000', 'at': 'ten thousand'}], mood='sunset')
shot('living_room', ['And grandma', 'knits', '*every* hoodie.'],
     {'gma': {'spot': 'sofa', 'expr': 'happy', 'do': [{'do': 'type', 'at': 0, 'dur': 2.4}]}},
     {'on': 'gma', 'shot': 'medium', 'move': 'push'}, [{'icon': 'heart', 'on': 'gma', 'at': 'every', 'dur': 1.0}, {'glint': 'gma', 'at': 'hoodie.'}],
     hold=0.8, out='fade')

story = {'title': 'Mine Town',
         'logline': 'In a town where saying mine doubles whatever you point at, Captain runs a copy shop until grandma calls him hers.',
         'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
json.dump(story, open(OUT, 'w'))
print(len(shots), 'shots')
