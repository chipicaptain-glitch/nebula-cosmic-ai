import json, base64, sys, random
# Whistle Town: in this town, when you whistle, every dog in town comes running.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()

VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
S = 0.4
cast = {
    'hero': dict(VY, scale=S), 'heroI': dict(VY),
    'sp1': {'preset': 'girl', 'scale': S}, 'sp2': {'preset': 'dad', 'scale': S},
    'p1': {'preset': 'girl'}, 'p2': {'preset': 'boy'}, 'p3': {'preset': 'dad'},
    'tch': {'preset': 'teacher'}, 'cop': {'preset': 'cop'}, 'mom': {'preset': 'mom'}, 'thief': {'preset': 'villain'},
    'mayor': {'preset': 'mayor'}, 'ref': {'preset': 'worker', 'shirt': '#222222', 'shirtDesign': 'stripe', 'accent': '#ffffff'},
    'gma': {'preset': 'grandma', 'expr': 'happy'}, 'gpa': {'preset': 'grandpa'}, 'boss': {'preset': 'boss'},
}

shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)

def whistle(who, at):
    return [{'icon': 'note', 'on': who, 'at': at, 'dur': 0.9}, {'sfx': 'blip', 'at': at}]

def dogs(n, x0, x1, z0, z1, s=1.0, seed=3, at=None, frm=None, y=0):
    """dogs; with `at` they run in from `frm` offset (dx, dz) at that time"""
    r = random.Random(seed); out = []
    for k in range(n):
        x, z = r.uniform(x0, x1), r.uniform(z0, z1)
        d = {'type': 'dog', 'at': [x, y, z], 'yaw': r.uniform(-60, 60), 'scale': s}
        if at is not None:
            dx, dz = frm
            base, off = (at.split('+') + ['0'])[:2] if isinstance(at, str) else (None, 0)
            d['at'] = [x + dx, y, z + dz]
            t = (f'{base}+{float(off) + 0.06 * k:.2f}' if base is not None else at + 0.06 * k)
            d['move'] = {'to': [x, y, z], 'at': t, 'dur': 0.7}
        out.append(d)
    return out

NOWHISTLE = {'sign': {'text': 'NO\nWHISTLING', 'icon': 'note', 'slash': True}, 'until': 'end'}
# ---------------- ACT 1
shot('street', ['In this town,', 'when you', '*whistle...*'],
     {'hero': {'at': [0, .3, 5.8], 'face': 'front', 'expr': 'smile', 'do': [{'expr': 'talk', 'at': 'whistle...'}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, whistle('hero', 'whistle...'))
shot('plaza', ['every dog', 'in town', 'comes *running.*'],
     {'p3': {'at': [0, 0, 8.6], 'face': 'front', 'expr': 'surprised', 'do': [{'expr': 'shock', 'at': 'running.'}]}},
     {'on': [0, 1.4, 8.6], 'shot': 'full', 'move': 'push'}, [{'sfx': 'grr', 'at': 'running.'}, {'shake': 0.1, 'at': 'running.'}],
     props=dogs(6, -2.0, 2.0, 9.0, 10.4, 0.9, 5, 'running.', (0, -8)))
shot('plaza', ['Every.', 'Single.', '*Dog.*'],
     {'p3': {'at': [0, 0, 8.6], 'face': 'front', 'expr': 'cringe'}},
     {'on': [0, 1.4, 8.6], 'shot': 'full', 'move': 'push'}, [{'sfx': 'grr', 'at': 'Dog.'}],
     props=dogs(6, -2.0, 2.0, 9.0, 10.4, 0.9, 5) + dogs(5, -2.4, 2.4, 7.4, 8.2, 0.9, 9, 'Dog.', (6, 0)))
shot('street', ['So nobody', '*whistles.*', 'Ever.'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'nervous'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'sus'},
      'hero': {'at': [0, .3, 5.6], 'face': 'front', 'expr': 'smirk'}},
     {'on': [0, 2.1, 5.8], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}, [dict(NOWHISTLE, at='Ever.')])
shot('street', ['But Captain Story', 'loved', '*dogs.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'love', 'do': [{'do': 'hug', 'at': 'dogs.', 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'icon': 'heart', 'on': 'hero', 'at': 'dogs.', 'dur': 1.0}])
# ---------------- ACT 2
shot('classroom', ['Monday.', '"Where is', 'your *homework?*"'],
     {'tch': {'spot': 'teacher', 'expr': 'angry', 'do': [{'do': 'point', 'at': 'homework?', 'dur': 0.8}]}},
     {'on': 'tch', 'shot': 'full', 'move': 'push'}, [{'icon': 'anger', 'on': 'tch', 'at': 'homework?', 'dur': 0.8}], setOpts={'board': 'HOMEWORK'})
shot('classroom', ['*Whistle.*', '"The dog', 'ate it."'],
     {'heroI': {'at': [0.4, 0, 1.6], 'face': 'front', 'expr': 'cool'}},
     {'on': [0, 1.4, 1.6], 'shot': 'full', 'move': 'push'}, whistle('heroI', 'Whistle.') + [{'sfx': 'grr', 'at': 'ate it."'}],
     props=dogs(5, -1.8, 1.8, 2.0, 3.0, 0.9, 11, 'Whistle.+0.2', (-6, 0)) + [{'type': 'paper', 'at': [-0.6, 0.3, 2.4]}], setOpts={'board': 'HOMEWORK'})
shot('plaza', ['Tuesday.', 'A *thief.*'],
     {'thief': {'at': [1.4, 0, 8.6], 'face': 'left', 'expr': 'evil', 'do': [{'do': 'run', 'at': 0, 'to': [-1.4, 0, 8.6], 'dur': 1.6}]}},
     {'on': [0, 1.4, 8.6], 'shot': 'full', 'move': 'track-left'}, props=[{'type': 'money', 'at': [1.4, 1.0, 8.4]}])
shot('plaza', ['*Whistle.*', 'Caught.'],
     {'thief': {'at': [0, 0, 8.6], 'face': 'front', 'expr': 'scared', 'do': [{'do': 'scared', 'at': 'Caught.', 'dur': 1.0}]}},
     {'on': [0, 1.4, 8.6], 'shot': 'full', 'move': 'push'}, [{'sfx': 'blip', 'at': 'Whistle.'}, {'sfx': 'grr', 'at': 'Caught.'}, {'stamp': 'CAUGHT!', 'at': 'Caught.'}],
     props=dogs(6, -2.0, 2.0, 9.0, 10.2, 0.9, 13, 'Whistle.+0.2', (0, -8)))
shot('living_room', ['Wednesday.', '"Take out', 'the *trash!*"'],
     {'mom': {'spot': 'center', 'face': 'front', 'expr': 'furious', 'do': [{'do': 'talk', 'at': 0, 'dur': 1.2}]}},
     {'on': 'mom', 'shot': 'full', 'move': 'push'}, [{'icon': 'anger', 'on': 'mom', 'at': 'trash!', 'dur': 0.8}])
shot('living_room', ['*Whistle.*', 'The dogs', 'took it out.'],
     {'mom': {'spot': 'center', 'face': 'front', 'expr': 'shock'}},
     {'on': 'mom', 'shot': 'full', 'move': 'push'}, [{'sfx': 'blip', 'at': 'Whistle.'}, {'icon': 'interrobang', 'on': 'mom', 'at': 'took it out.', 'dur': 0.8}],
     props=[{'type': 'box', 'at': [1.0, 0.3, 2.0], 'move': {'to': [5, 0.3, 2.0], 'at': 'took it out.', 'dur': 1.0}}] +
           dogs(3, 0.4, 1.6, 2.2, 2.8, 0.9, 17))
# ---------------- ACT 3
shot('street', ['Thursday,', 'he started', 'a *dog-walking business.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'proud', 'do': [{'do': 'salute', 'at': 'business.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'})
shot('plaza', ['One whistle.', 'A *hundred* dogs.'],
     {'heroI': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'cheer', 'at': 'hundred', 'dur': 1.0}]}},
     {'on': [0, 1.6, 8.6], 'shot': 'wide', 'move': 'push'}, whistle('heroI', 'One whistle.'),
     props=dogs(14, -3.0, 3.0, 9.0, 11.5, 0.9, 19, 'hundred', (0, -10)))
shot('street', ['Lonely?', '*Whistle.*', 'Instant *friends.*'],
     {'sp1': {'at': [0, .3, 5.8], 'face': 'front', 'expr': 'sad', 'do': [{'expr': 'laugh', 'at': 'friends.'}]}},
     {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}, whistle('sp1', 'Whistle.'),
     props=dogs(6, -1.6, 1.6, 6.2, 7.0, 0.4, 53, 'Whistle.+0.1', (6, 0), y=0.3))
shot('street', ['He was', 'the *richest*', 'dog walker in town.'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'flex', 'at': 'richest', 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'angle': 'low', 'move': 'push'}, [{'icon': 'dollar', 'on': 'hero', 'at': 'richest', 'dur': 1.2}],
     props=[{'type': 'money', 'at': [0.5, 0.3, 6.4], 'scale': 0.5}])
# ---------------- ACT 4: turn
shot('plaza', ['Then came', 'the town', '*football final.*'],
     {'p1': {'at': [-1.4, 0, 8.6], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'cheer', 'at': 'football final.', 'dur': 1.0}]},
      'p2': {'at': [1.4, 0, 8.6], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'cheer', 'at': 'football final.', 'dur': 1.0}]}},
     {'on': ['p1', 'p2'], 'shot': 'full', 'move': 'push'}, [{'sfx': 'applause', 'at': 0}], props=[{'type': 'ball', 'at': [0, 0, 9.4]}])
shot('plaza', ['And the referee', 'had a', '*whistle.*'],
     {'ref': {'at': [0, 0, 8.6], 'face': 'front', 'expr': 'proud'}},
     {'on': 'ref', 'shot': 'medium', 'move': 'push'}, [{'glint': 'ref', 'at': 'whistle.'}])
shot('plaza', ['*TWEEEET!*'],
     {'ref': {'at': [0, 0, 8.6], 'face': 'front', 'expr': 'talk'}},
     {'on': 'ref', 'shot': 'close', 'move': 'zoom-in'}, whistle('ref', 'TWEEEET!') + [{'punch': 0.25, 'at': 'TWEEEET!'}, {'flash': True, 'at': 'TWEEEET!'}], hold=0.4)
shot('plaza', ['Every dog', 'in town', '*arrived.*'],
     {'p1': {'at': [-1.4, 0, 8.0], 'face': 'front', 'expr': 'shock', 'do': [{'do': 'panic', 'at': 'arrived.', 'dur': 1.6}]},
      'ref': {'at': [1.4, 0, 8.0], 'face': 'front', 'expr': 'scared'}},
     {'on': [0, 1.6, 8.4], 'shot': 'wide', 'angle': 'high', 'move': 'push'}, [{'sfx': 'grr', 'at': 'arrived.'}, {'shake': 0.15, 'at': 'arrived.'}],
     props=dogs(18, -3.4, 3.4, 8.6, 12.0, 0.9, 23, 'arrived.', (0, -12)))
shot('plaza', ['They took', 'the *ball.*'],
     {}, {'on': [0, 1.0, 9.0], 'shot': 'full', 'move': 'push'}, [{'sfx': 'boing', 'at': 'ball.'}],
     props=[{'type': 'ball', 'at': [0, 0, 9.4], 'move': {'to': [8, 0, 9.4], 'at': 'ball.', 'dur': 1.0}}, {'type': 'dog', 'at': [0.6, 0, 9.4], 'yaw': -90, 'move': {'to': [8.6, 0, 9.4], 'at': 'ball.', 'dur': 1.0}}])
shot('plaza', ['Then', 'the *referee.*'],
     {'ref': {'at': [0, 0, 8.6], 'face': 'left', 'expr': 'scared', 'do': [{'do': 'run', 'at': 'referee.', 'to': [-6, 0, 8.6], 'dur': 1.2}]}},
     {'on': [0, 1.4, 8.6], 'shot': 'full', 'move': 'static'}, [{'sfx': 'grr', 'at': 'referee.'}],
     props=[{'type': 'dog', 'at': [1.6, 0, 8.6], 'yaw': -90, 'move': {'to': [-5, 0, 8.6], 'at': 'referee.+0.2', 'dur': 1.2}},
            {'type': 'dog', 'at': [2.4, 0, 9.0], 'yaw': -90, 'move': {'to': [-4, 0, 9.0], 'at': 'referee.+0.3', 'dur': 1.2}}])
shot('street', ['Dogs', 'in every', '*street.*'],
     {}, {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}, props=dogs(10, -2.2, 2.2, 5.0, 7.0, 0.4, 29, y=0.3))
shot('office', ['Dogs', 'in every', '*meeting.*'],
     {'boss': {'spot': 'center', 'face': 'front', 'expr': 'blank'}},
     {'on': 'boss', 'shot': 'full', 'move': 'push'}, props=dogs(6, -2.0, 2.0, 1.6, 3.0, 0.9, 31))
shot('classroom', ['A dog', 'even passed', 'the *math test.*'],
     {'tch': {'at': [1.4, 0, 1.0], 'face': 'front', 'expr': 'shock'}},
     {'on': [0.6, 1.4, 1.6], 'shot': 'full', 'move': 'push'}, [{'stamp': 'A+', 'at': 'math test.'}],
     props=[{'type': 'dog', 'at': [-0.4, 0, 1.8], 'scale': 1.1}, {'type': 'paper', 'at': [-0.4, 0.9, 1.9]}], setOpts={'board': 'MATH'})
shot('clinic', ['Dogs', 'at the', '*dentist.*'],
     {'heroI': {'spot': 'chair', 'expr': 'shock'}},
     {'on': [0, 1.4, 1.6], 'shot': 'full', 'move': 'push'}, [{'sfx': 'grr', 'at': 'dentist.'}], props=dogs(4, -1.6, 1.6, 1.8, 2.8, 0.9, 59))
# ---------------- ACT 5: law
shot('plaza', ['So the mayor', 'made a', '*new law.*'],
     {'mayor': {'spot': 'podium', 'expr': 'furious', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'new law.', 'times': 2}]}},
     {'on': 'mayor', 'shot': 'close', 'move': 'push'}, setOpts={'stage': True})
shot('plaza', ['No.', 'More.', '*Whistling.*'],
     {'mayor': {'spot': 'podium', 'expr': 'angry', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': '#0'}, {'do': 'slam', 'at': '#1'}, {'do': 'slam', 'at': '#2'}]}},
     {'on': 'mayor', 'shot': 'close', 'move': 'push'}, [dict(NOWHISTLE, at='Whistling.')], setOpts={'stage': True})
shot('street', ['Songs', 'lost their', '*best part.*'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'sad'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'sad'}},
     {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}, [dict(NOWHISTLE, at=0, instant=True), {'icon': 'dots', 'on': 'sp1', 'at': 'best part.', 'dur': 1.0}])
shot('street', ["Captain's", 'business', 'was *over.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'sad', 'do': [{'do': 'shrug', 'at': 'over.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'pull'}, [{'sfx': 'boop', 'at': 'over.'}], mood='sunset')
# ---------------- ACT 6: grandma
shot('living_room', ['Then', 'he visited', '*grandma.*'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'happy', 'do': [{'do': 'wave', 'at': 'grandma.', 'dur': 0.8}]}},
     {'on': 'gma', 'shot': 'full', 'move': 'push'}, [{'icon': 'heart', 'on': 'gma', 'at': 'grandma.', 'dur': 1.0}])
shot('living_room', ['"Tea,', '*sweetie?*"'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'happy', 'do': [{'do': 'talk', 'at': 0, 'dur': 1.0}]}},
     {'on': 'gma', 'shot': 'medium', 'move': 'push'}, props=[{'type': 'cup', 'at': [0.8, 0.9, 1.8]}])
shot('living_room', ['She put', 'the kettle', '*on.*'],
     {'heroI': {'spot': 'sofa', 'expr': 'smile', 'do': [{'expr': 'shock', 'at': 'on.'}]}},
     {'on': 'heroI', 'shot': 'full', 'move': 'push'}, [{'icon': 'exclaim', 'on': 'heroI', 'at': 'on.', 'dur': 0.8}])
shot('living_room', ['And kettles...', '*whistle.*'],
     {'heroI': {'spot': 'sofa', 'expr': 'scared'}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'zoom-in'}, [{'sfx': 'alert', 'at': 'whistle.'}, {'icon': 'note', 'pos': [0.5, 0.3], 'at': 'whistle.', 'dur': 1.0}, {'shake': 0.12, 'at': 'whistle.'}])
shot('street', ['Every dog', 'in town...'],
     {}, {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}, [{'sfx': 'grr', 'at': 0}],
     props=dogs(12, -2.4, 2.4, 5.0, 7.0, 0.4, 37, 0.1, (8, 0), y=0.3))
shot('living_room', ['came for', "*grandma's tea.*"],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'shock', 'do': [{'expr': 'laugh', 'at': 'tea.'}]},
      'heroI': {'at': [-1.6, 0, 1.0], 'face': 'front', 'expr': 'shock'}},
     {'on': [0, 1.6, 1.6], 'shot': 'wide', 'move': 'push'}, [{'sfx': 'grr', 'at': 'came for'}, {'shake': 0.15, 'at': 'came for'}],
     props=dogs(10, -2.4, 2.4, 1.8, 3.2, 0.9, 41, 'came for', (6, 0)))
# ---------------- ACT 7: button
shot('plaza', ['That was', 'three', 'years ago.'], {}, {'on': [0, 1.6, 8], 'shot': 'wide', 'move': 'static'},
     [{'title': '3 YEARS LATER', 'at': 0, 'dur': 2.2}], mood='sunset')
shot('living_room', ['Grandma', 'now has', '*four hundred dogs.*'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'love'}},
     {'on': [0, 1.6, 1.6], 'shot': 'wide', 'move': 'pull'}, [{'icon': 'heart', 'on': 'gma', 'at': 'four hundred dogs.', 'dur': 1.0}],
     props=dogs(16, -2.6, 2.6, 1.4, 3.4, 0.9, 43))
shot('street', ['And Captain', 'walks them.', '*Every. Single. Day.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'dead', 'do': [{'do': 'walk', 'at': 0, 'to': [0, .3, 6.6], 'dur': 3.0}]}},
     {'on': [0, 2.1, 6.2], 'shot': 'medium', 'move': 'pull', 'look': [0, 0.7, 0]}, [{'icon': 'sweat', 'on': 'hero', 'at': 'Every.', 'dur': 1.0}],
     props=dogs(10, -2.0, 2.0, 6.6, 7.8, 0.4, 47, y=0.3))
shot('plaza', ['The mayor?', 'He got', 'a *cat.*'],
     {'mayor': {'at': [0, 0, 8.6], 'face': 'front', 'expr': 'smirk'}},
     {'on': [0, 1.4, 8.6], 'shot': 'full', 'move': 'push'}, [{'icon': 'heart', 'on': 'mayor', 'at': 'cat.', 'dur': 1.0}],
     props=[{'type': 'cat', 'at': [0.9, 0, 9.0]}], hold=0.8, out='fade')

story = {'title': 'Whistle Town',
         'logline': 'In a town where whistling calls every dog in town, Captain runs a dog-walking empire until grandma puts the kettle on.',
         'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
json.dump(story, open(OUT, 'w'))
print(len(shots), 'shots')
