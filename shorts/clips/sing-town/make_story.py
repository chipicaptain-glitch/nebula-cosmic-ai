import json, base64, sys, random
# Sing Town: in this town, when you sing, trees pop out of the ground around you.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()

VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
S = 0.4
cast = {
    'hero': dict(VY, scale=S), 'heroI': dict(VY),
    'sp1': {'preset': 'girl', 'scale': S}, 'sp2': {'preset': 'dad', 'scale': S},
    'p1': {'preset': 'girl'}, 'p2': {'preset': 'boy'}, 'p3': {'preset': 'dad'}, 'p4': {'preset': 'worker'},
    'tch': {'preset': 'teacher'}, 'mom': {'preset': 'mom'}, 'farmer': {'preset': 'farmer'}, 'boss': {'preset': 'boss'},
    'mayor': {'preset': 'mayor'}, 'cop': {'preset': 'cop'},
    'gma': {'preset': 'grandma', 'expr': 'happy'}, 'gmaL': {'preset': 'grandma', 'shirt': '#c0392b', 'shirtDesign': 'stripe', 'hat': 'hard', 'expr': 'cool'},
    'gpa': {'preset': 'grandpa'},
}

shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw)
    # keep trees behind the actors (camera sits on the +z side) and buried before they pop
    shift = {'plaza': 4.2, 'street': 2.0}.get(set_, 2.6)
    for pr in d.get('props', []):
        if pr['type'] == 'tree' and not pr.get('keep'):
            pr['at'][2] -= shift
            if 'move' in pr:
                pr['move']['to'][2] -= shift; pr['at'][1] = pr['move']['to'][1] - 9 * pr['scale']
    shots.append(d)

def tree(x, z, at=None, s=1.0, y=0):
    if at is None:
        return {'type': 'tree', 'at': [x, y, z], 'scale': s}
    return {'type': 'tree', 'at': [x, y - 4 * s, z], 'scale': s, 'move': {'to': [x, y, z], 'at': at, 'dur': 0.18}}

def forest(n, x0, x1, z0, z1, s=1.0, seed=3, at=None, y=0):
    r = random.Random(seed); out = []
    for k in range(n):
        t = None if at is None else (f'{at}+{0.08 * k:.2f}' if isinstance(at, str) else at + 0.08 * k)
        out.append(tree(r.uniform(x0, x1), r.uniform(z0, z1), t, s * r.uniform(0.8, 1.2), y))
    return out

def sing(who, at, dur=1.2):
    return [{'icon': 'note', 'on': who, 'at': at, 'dur': dur}]
def pop(at):
    return [{'sfx': 'pop', 'at': at}, {'punch': 0.12, 'at': at}]

NOSING = {'sign': {'text': 'NO\nSINGING', 'icon': 'note', 'slash': True}, 'until': 'end'}
# ---------------- ACT 1
shot('street', ['In this town,', 'when you', '*sing...*'],
     {'hero': {'at': [0, .3, 5.8], 'face': 'front', 'expr': 'happy', 'do': [{'expr': 'talk', 'at': 'sing...'}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, sing('hero', 'sing...'))
shot('plaza', ['a tree', 'pops out', 'of the *ground.*'],
     {'p3': {'at': [-0.8, 0, 8.6], 'face': 'front', 'expr': 'happy', 'do': [{'expr': 'shock', 'at': 'ground.'}]}},
     {'on': [0, 1.6, 8.6], 'shot': 'full', 'move': 'push'}, sing('p3', 0) + pop('ground.'), props=[tree(1.0, 9.2, 'ground.')])
shot('plaza', ['Every.', 'Single.', '*Note.*'],
     {'p3': {'at': [-0.8, 0, 8.6], 'face': 'front', 'expr': 'cringe'}},
     {'on': [0, 1.6, 8.6], 'shot': 'full', 'move': 'push'}, pop('#0') + pop('#1') + pop('#2'),
     props=[tree(1.0, 9.2), tree(-2.0, 9.6, '#0', 0.9), tree(2.2, 10.0, '#1', 0.9), tree(0, 10.6, '#2', 1.1)])
shot('street', ['So nobody', '*sings.*', 'Ever.'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'nervous'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'sus'},
      'hero': {'at': [0, .3, 5.6], 'face': 'front', 'expr': 'smirk'}},
     {'on': [0, 2.1, 5.8], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}, [dict(NOSING, at='Ever.')])
shot('street', ['But Captain Story', 'had a', '*green idea.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'evil', 'do': [{'do': 'think', 'at': 0, 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'bulb': 'hero', 'at': 'green idea.'}])
# ---------------- ACT 2
shot('classroom', ['Monday.', '*Pop quiz.*'],
     {'tch': {'spot': 'teacher', 'expr': 'evil', 'do': [{'do': 'point', 'at': 'Pop quiz.', 'dur': 0.8}]}},
     {'on': 'tch', 'shot': 'full', 'move': 'push'}, [{'punch': 0.14, 'at': 'Pop quiz.'}], setOpts={'board': 'POP QUIZ'})
shot('classroom', ['He sang.', 'The classroom', 'became a *jungle.*'],
     {'tch': {'spot': 'teacher', 'expr': 'shock', 'do': [{'do': 'scared', 'at': 'jungle.', 'dur': 1.0}]}},
     {'on': 'tch', 'shot': 'full', 'move': 'pull'}, [{'sfx': 'blip', 'at': 'He sang.'}] + pop('jungle.'),
     props=[dict(tree(x, z, f'jungle.+{k*0.08:.2f}', 0.8), keep=True) for k, (x, z) in enumerate([(-2.6, -1.6), (2.6, -1.6), (-3.0, 0.2), (3.0, 0.2), (0, -3.0)])], setOpts={'board': 'POP QUIZ'})
shot('classroom', ['Quiz', '*cancelled.*'],
     {'heroI': {'at': [0, 0, 1.8], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'cheer', 'at': 'cancelled.', 'dur': 0.8}]}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, [{'stamp': 'CANCELLED', 'at': 'cancelled.'}],
     props=forest(4, -2.6, 2.6, 0.4, 1.0, 0.8, 5), setOpts={'board': 'POP QUIZ'})
shot('living_room', ['Tuesday.', '"Go to', 'your *room!*"'],
     {'mom': {'spot': 'center', 'face': 'front', 'expr': 'furious', 'do': [{'do': 'point', 'at': 'room!', 'dur': 0.8}]}},
     {'on': 'mom', 'shot': 'full', 'move': 'push'}, [{'icon': 'anger', 'on': 'mom', 'at': 'room!', 'dur': 0.8}])
shot('living_room', ['He sang.', 'Now his room', 'has a *treehouse.*'],
     {'mom': {'spot': 'center', 'face': 'front', 'expr': 'blank'}},
     {'on': 'mom', 'shot': 'full', 'move': 'push'}, [{'sfx': 'blip', 'at': 'He sang.'}] + pop('treehouse.'),
     props=[tree(1.4, 1.6, 'treehouse.', 1.3), tree(-1.6, 2.0, 'treehouse.+0.1', 1.1)])
shot('plaza', ['Wednesday.', 'Too *hot.*'],
     {'p1': {'at': [-1.2, 0, 8.6], 'face': 'front', 'expr': 'sad'}, 'p2': {'at': [1.2, 0, 8.6], 'face': 'front', 'expr': 'cry'}},
     {'on': ['p1', 'p2'], 'shot': 'full', 'move': 'push'}, [{'icon': 'sweat', 'on': 'p1', 'at': 'hot.', 'dur': 1.0}, {'icon': 'fire', 'on': 'p2', 'at': 'hot.', 'dur': 1.0}])
shot('plaza', ['One song.', 'Instant *shade.*'],
     {'p1': {'at': [-1.2, 0, 8.6], 'face': 'front', 'expr': 'happy'}, 'p2': {'at': [1.2, 0, 8.6], 'face': 'front', 'expr': 'happy'}},
     {'on': ['p1', 'p2'], 'shot': 'full', 'move': 'push'}, [{'sfx': 'blip', 'at': 'One song.'}] + pop('shade.'),
     props=[tree(-2.4, 9.4, 'shade.', 1.2), tree(2.4, 9.4, 'shade.+0.1', 1.2), tree(0, 10.4, 'shade.+0.2', 1.3)])
# ---------------- ACT 3
shot('street', ['Thursday,', 'he started', 'a *business.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'proud', 'do': [{'do': 'salute', 'at': 'business.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'sign': {'text': 'TREES\nFOR SALE', 'icon': 'note', 'slash': False}, 'at': 'business.', 'until': 'end'}])
shot('farm', ['Farmers', 'paid him', 'to sing *apples.*'],
     {'farmer': {'spot': 'center', 'face': 'front', 'expr': 'happy', 'do': [{'do': 'clap', 'at': 'apples.', 'dur': 0.8}]}},
     {'on': 'farmer', 'shot': 'full', 'move': 'push'}, pop('apples.'), props=[tree(-1.6, 1.0, 'apples.'), tree(1.6, 1.0, 'apples.+0.1')])
shot('street', ['He was', 'the *richest*', 'singer in town.'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'flex', 'at': 'richest', 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'angle': 'low', 'move': 'push'}, [{'icon': 'dollar', 'on': 'hero', 'at': 'richest', 'dur': 1.2}],
     props=[{'type': 'money', 'at': [0.5, 0.3, 6.4], 'scale': 0.5}])
# ---------------- ACT 4: turn
shot('plaza', ['Then came', 'the town', '*talent show.*'],
     {'mayor': {'spot': 'podium', 'expr': 'proud', 'do': [{'do': 'talk', 'at': 0, 'dur': 1.5}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, [{'sfx': 'applause', 'at': 'talent show.'}], setOpts={'stage': True})
shot('plaza', ['And the act', 'was a', '*choir.*'],
     {'p1': {'at': [-1.6, 0, 8.4], 'face': 'front', 'expr': 'happy'}, 'p2': {'at': [0, 0, 8.6], 'face': 'front', 'expr': 'happy'},
      'p3': {'at': [1.6, 0, 8.4], 'face': 'front', 'expr': 'happy'}},
     {'on': ['p1', 'p3'], 'shot': 'full', 'move': 'push'}, [{'icon': 'exclaim', 'on': 'p2', 'at': 'choir.', 'dur': 0.8}])
shot('plaza', ['Fifty people.', '*One song.*'],
     {'p1': {'at': [-1.6, 0, 8.4], 'face': 'front', 'expr': 'talk'}, 'p2': {'at': [0, 0, 8.6], 'face': 'front', 'expr': 'talk'},
      'p3': {'at': [1.6, 0, 8.4], 'face': 'front', 'expr': 'talk'}},
     {'on': ['p1', 'p3'], 'shot': 'full', 'move': 'push'}, sing('p1', 0, 2.0) + sing('p2', 0.2, 2.0) + sing('p3', 0.4, 2.0) + [{'sfx': 'riser', 'at': 0}])
shot('plaza', ['The *forest*', 'came fast.'],
     {'p1': {'at': [-1.6, 0, 8.0], 'face': 'front', 'expr': 'shock'}, 'p3': {'at': [1.6, 0, 8.0], 'face': 'front', 'expr': 'scared'}},
     {'on': [0, 1.8, 8.4], 'shot': 'wide', 'angle': 'high', 'move': 'pull'}, pop('forest') + [{'shake': 0.15, 'at': 'came fast.'}],
     props=forest(14, -4, 4, 8.8, 12.5, 1.0, 9, 'forest'))
shot('street', ['Trees', 'in every', '*road.*'],
     {}, {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}, pop('road.'),
     props=forest(7, -2.4, 2.4, 5.0, 7.0, 0.45, 11, 'Trees', 0.3) + [{'type': 'car', 'at': [0, 0.3, 6.6], 'scale': 0.4}])
shot('office', ['Trees', 'in every', '*meeting.*'],
     {'boss': {'spot': 'center', 'face': 'front', 'expr': 'blank'}},
     {'on': 'boss', 'shot': 'full', 'move': 'push'}, pop('meeting.'), props=forest(4, -2.6, 2.6, 1.0, 2.4, 0.8, 13, 'meeting.'))
shot('plaza', ['A cop', 'got stuck', 'in a *branch.*'],
     {'cop': {'at': [0, 0.0, 8.6], 'face': 'front', 'expr': 'cringe', 'do': [{'do': 'tremble', 'at': 0, 'dur': 1.6}]}},
     {'on': 'cop', 'shot': 'full', 'move': 'push'}, [{'icon': 'sweat', 'on': 'cop', 'at': 'branch.', 'dur': 1.0}],
     props=[dict(tree(1.4, 7.4, s=1.2), keep=True)])
shot('plaza', ['And people', 'kept singing', '*to stay calm.*'],
     {'p1': {'at': [-1.2, 0, 8.4], 'face': 'front', 'expr': 'nervous'}, 'p2': {'at': [1.2, 0, 8.4], 'face': 'front', 'expr': 'nervous'}},
     {'on': ['p1', 'p2'], 'shot': 'full', 'move': 'push'}, sing('p1', 0, 2.0) + sing('p2', 0.3, 2.0) + pop('to stay calm.'),
     props=forest(6, -3, 3, 9.0, 11, 1.0, 15) + [tree(0, 9.4, 'to stay calm.', 1.2)])
# ---------------- ACT 5: law
shot('plaza', ['So the mayor', 'made a', '*new law.*'],
     {'mayor': {'spot': 'podium', 'expr': 'furious', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'new law.', 'times': 2}]}},
     {'on': 'mayor', 'shot': 'close', 'move': 'push'}, setOpts={'stage': True})
shot('plaza', ['No.', 'More.', '*Singing.*'],
     {'mayor': {'spot': 'podium', 'expr': 'angry', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': '#0'}, {'do': 'slam', 'at': '#1'}, {'do': 'slam', 'at': '#2'}]}},
     {'on': 'mayor', 'shot': 'close', 'move': 'push'}, [dict(NOSING, at='Singing.')], setOpts={'stage': True})
shot('street', ['Radios', 'played', '*silence.*'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'sad'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'blank'}},
     {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}, [dict(NOSING, at=0, instant=True), {'icon': 'dots', 'on': 'sp1', 'at': 'silence.', 'dur': 1.0}])
shot('street', ['Even birds', 'had to', '*hum.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'sus'}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'icon': 'note', 'pos': [0.7, 0.25], 'at': 'hum.', 'dur': 1.0}])
shot('street', ["Captain's", 'business', 'was *over.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'sad', 'do': [{'do': 'shrug', 'at': 'over.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'pull'}, [{'sfx': 'boop', 'at': 'over.'}], mood='sunset')
# ---------------- ACT 6: grandma
shot('living_room', ['Then came', "grandma's", '*birthday.*'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'happy', 'do': [{'do': 'wave', 'at': 0, 'dur': 0.8}]}},
     {'on': 'gma', 'shot': 'full', 'move': 'push'}, [{'icon': 'heart', 'on': 'gma', 'at': 'birthday.', 'dur': 1.0}],
     props=[{'type': 'cake', 'at': [1.7, 0, 0.8]}, {'type': 'balloon', 'at': [-1.4, 0, 1.0]}])
shot('living_room', ['And every family', 'knows', 'what comes *next.*'],
     {'heroI': {'at': [-1.4, 0, 1.0], 'face': 'front', 'expr': 'nervous'}, 'gpa': {'at': [1.4, 0, 1.0], 'face': 'front', 'expr': 'nervous'},
      'gma': {'spot': 'center', 'face': 'front', 'expr': 'happy'}},
     {'on': ['heroI', 'gpa'], 'shot': 'full', 'move': 'push'}, [dict(NOSING, at=0, instant=True), {'icon': 'sweat', 'on': 'heroI', 'at': 'next.', 'dur': 1.0}])
shot('living_room', ['"Happy', 'birthday', '*to you...*"'],
     {'gpa': {'at': [1.4, 0, 1.0], 'face': 'front', 'expr': 'talk'}, 'heroI': {'at': [-1.4, 0, 1.0], 'face': 'gpa', 'expr': 'shock'}},
     {'on': ['heroI', 'gpa'], 'shot': 'full', 'move': 'push'}, sing('gpa', 0, 2.0) + [{'icon': 'exclaim', 'on': 'heroI', 'at': 'to you...', 'dur': 0.8}])
shot('living_room', ['Grandpa', '*forgot.*'],
     {'gpa': {'at': [0, 0, 1.4], 'face': 'front', 'expr': 'happy', 'do': [{'expr': 'dead', 'at': 'forgot.'}]}},
     {'on': 'gpa', 'shot': 'close', 'move': 'zoom-in'}, [{'punch': 0.25, 'at': 'forgot.'}, {'sfx': 'impact', 'at': 'forgot.'}])
shot('living_room', ['Then', '*everyone*', 'joined in.'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'love'}, 'heroI': {'at': [-1.4, 0, 1.0], 'face': 'front', 'expr': 'talk'},
      'gpa': {'at': [1.4, 0, 1.0], 'face': 'front', 'expr': 'talk'}},
     {'on': [0, 1.6, 1.6], 'shot': 'wide', 'move': 'pull'}, sing('heroI', 'everyone', 2.0) + sing('gpa', 'everyone', 2.0) + pop('joined in.'),
     props=forest(5, -2.6, 2.6, 2.2, 3.4, 0.9, 17, 'joined in.'))
shot('plaza', ['The *whole town*', 'sang along.'],
     {}, {'on': [0, 1.8, 8], 'shot': 'wide', 'angle': 'high', 'move': 'crane-up'}, pop('whole town') + [{'sfx': 'applause', 'at': 'sang along.'}],
     props=forest(20, -5, 5, 6.5, 13, 1.0, 19, 'whole town'), mood='sunset')
# ---------------- ACT 7: button
shot('plaza', ['That was', 'three', 'years ago.'], {}, {'on': [0, 1.6, 8], 'shot': 'wide', 'move': 'static'},
     [{'title': '3 YEARS LATER', 'at': 0, 'dur': 2.2}], props=forest(20, -5, 5, 6.5, 13, 1.0, 19), mood='sunset')
shot('plaza', ['The town', 'is a', '*forest* now.'],
     {'p1': {'at': [-1.2, 0, 8.4], 'face': 'front', 'expr': 'blank'}, 'p2': {'at': [1.2, 0, 8.4], 'face': 'front', 'expr': 'sus'}},
     {'on': ['p1', 'p2'], 'shot': 'full', 'move': 'push'}, props=forest(10, -3.5, 3.5, 8.9, 12, 1.0, 21))
shot('farm', ['Grandma', 'became a', '*lumberjack.*'],
     {'gmaL': {'spot': 'center', 'face': 'front', 'do': [{'do': 'flex', 'at': 'lumberjack.', 'dur': 1.0}]}},
     {'on': 'gmaL', 'shot': 'full', 'move': 'push'}, [{'sparkle': 'gmaL', 'at': 'lumberjack.'}],
     props=forest(4, -2.6, 2.6, -0.6, 0.4, 1.0, 23))
shot('street', ['And Captain?', 'He still', 'hums in the *shower.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'cool', 'do': [{'expr': 'talk', 'at': 'shower.'}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, sing('hero', 'shower.') + pop('shower.+0.3'),
     props=[tree(0.6, 6.6, 'shower.+0.3', 0.5, 0.3)], hold=0.8, out='fade')

story = {'title': 'Sing Town',
         'logline': 'In a town where singing makes trees pop out of the ground, Captain sells instant forests until grandma\'s birthday song.',
         'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
json.dump(story, open(OUT, 'w'))
print(len(shots), 'shots')
