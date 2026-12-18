import json, base64, sys
# Sorry Town: in this town, when you say "sorry", you turn invisible.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()

VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
S = 0.4
cast = {
    'hero': dict(VY, scale=S), 'heroI': dict(VY),
    'sp1': {'preset': 'girl', 'scale': S}, 'sp2': {'preset': 'dad', 'scale': S},
    'p1': {'preset': 'girl'}, 'p2': {'preset': 'boy'}, 'p3': {'preset': 'dad'},
    'tch': {'preset': 'teacher'}, 'mom': {'preset': 'mom'}, 'boss': {'preset': 'boss'}, 'mayor': {'preset': 'mayor'},
    'gma': {'preset': 'grandma', 'expr': 'happy'},
}

shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)

def gone(who, at):
    return [{'sparkle': who, 'at': at}, {'sfx': 'pop', 'at': at}]
def sorry(who, at, text='Sorry!'):
    return [{'say': text, 'on': who, 'at': at, 'dur': 0.9}]

NOSORRY = {'sign': {'text': 'NO\nSORRY', 'icon': 'cross', 'slash': True}, 'until': 'end'}
STREET3 = {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}
H = [0, .3, 6.0]
# ---------------- ACT 1: rule
shot('street', ['In this town,', 'when you say', '"*sorry...*"'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'nervous', 'do': [{'do': 'talk', 'at': 'sorry...', 'dur': 0.6}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, sorry('hero', 'sorry...', 'Sorry...'))
shot('street', ['you turn', '*invisible.*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'surprised', 'do': [{'do': 'vanish', 'at': 'invisible.'}]}},
     STREET3, gone('hero', 'invisible.') + [{'icon': 'question', 'pos': [0.5, 0.35], 'at': 'invisible.+0.4', 'dur': 1.0}])
shot('plaza', ['For one', 'whole', '*minute.*'],
     {}, {'on': [0, 1.2, 8.4], 'shot': 'full', 'move': 'push'}, [{'icon': 'clock', 'pos': [0.5, 0.3], 'at': 'minute.', 'dur': 1.0}],
     props=[{'type': 'cup', 'at': [-1.2, 1.1, 8.4], 'scale': 1.2, 'move': {'to': [1.2, 1.3, 8.4], 'at': 0, 'dur': 2.4}}])
shot('street', ['So nobody', 'ever', '*apologizes.*'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'angry'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'sus'},
      'hero': {'at': [0, .3, 5.6], 'face': 'front', 'expr': 'smirk'}},
     STREET3, [dict(NOSORRY, at='apologizes.')])
shot('street', ['But Captain Story', 'had a', '*plan.*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'evil', 'do': [{'do': 'think', 'at': 0, 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'bulb': 'hero', 'at': 'plan.'}])
# ---------------- ACT 2: abuse
shot('living_room', ['Monday.', '"Who broke', 'the *TV?*"'],
     {'mom': {'spot': 'center', 'face': 'front', 'expr': 'furious', 'do': [{'do': 'talk', 'at': 0, 'dur': 1.4}]}},
     {'on': 'mom', 'shot': 'full', 'move': 'push'}, [{'icon': 'anger', 'on': 'mom', 'at': 'TV?', 'dur': 0.8}])
shot('living_room', ['"*Sorry.*"', 'And he', 'was *gone.*'],
     {'heroI': {'spot': 'center', 'face': 'front', 'expr': 'smirk', 'do': [{'do': 'vanish', 'at': 'gone.'}]}},
     {'on': [0, 1.5, 1.0], 'shot': 'full', 'move': 'push'}, sorry('heroI', 'Sorry.') + gone('heroI', 'gone.'))
shot('living_room', ['Mom', 'yelled at', 'the *sofa.*'],
     {'mom': {'at': [0.6, 0, 1.2], 'face': 'left', 'expr': 'furious', 'do': [{'do': 'point', 'at': 'yelled at', 'dur': 1.4, 'dir': 'left'}]}},
     {'on': [-0.3, 1.4, 1.2], 'shot': 'wide', 'move': 'push'}, [{'icon': 'anger', 'on': 'mom', 'at': 'sofa.', 'dur': 0.8}])
shot('classroom', ['Tuesday,', 'he ate cake', 'in *class.*'],
     {'tch': {'spot': 'teacher', 'expr': 'shock', 'do': [{'do': 'point', 'at': 'class.', 'dur': 0.8}]}},
     {'on': 'tch', 'shot': 'full', 'move': 'push'}, [{'icon': 'interrobang', 'on': 'tch', 'at': 'class.', 'dur': 1.0}],
     props=[{'type': 'cake', 'at': [-1.6, 1.2, 0.6], 'scale': 0.6, 'move': {'to': [1.6, 1.2, 0.6], 'at': 'he ate cake', 'dur': 1.8}}],
     setOpts={'board': 'QUIET\nPLEASE'})
shot('plaza', ['Wednesday,', 'he skipped', 'the *line.*'],
     {'p1': {'at': [-1.4, 0, 8.4], 'face': 'right', 'expr': 'blank'}, 'p2': {'at': [0, 0, 8.4], 'face': 'right', 'expr': 'sleepy'},
      'p3': {'at': [1.4, 0, 8.4], 'face': 'right', 'expr': 'shock'}},
     {'on': ['p1', 'p3'], 'shot': 'full', 'move': 'push'}, [{'icon': 'question', 'on': 'p3', 'at': 'line.', 'dur': 0.9}],
     props=[{'type': 'cup', 'at': [-2.4, 1.1, 9.2], 'scale': 1.0, 'move': {'to': [2.4, 1.1, 9.2], 'at': 'he skipped', 'dur': 1.6}}])
# ---------------- ACT 3: business
shot('street', ['Then he', 'opened', 'a *school.*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'proud', 'do': [{'do': 'salute', 'at': 'school.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'sign': {'text': 'SORRY\nSCHOOL', 'icon': 'star', 'slash': False}, 'at': 'school.', 'until': 'end'}])
shot('office', ['Some people', 'just *can\'t*', 'say sorry.'],
     {'boss': {'spot': 'center', 'face': 'front', 'expr': 'strain', 'do': [{'do': 'tremble', 'at': 0, 'dur': 2.0}]}},
     {'on': 'boss', 'shot': 'medium', 'move': 'push'}, [{'say': 'S... sor...', 'on': 'boss', 'at': "can't", 'dur': 1.4}])
shot('office', ['Captain', 'taught them.'],
     {'heroI': {'at': [-1.1, 0, 2.6], 'face': 'right', 'expr': 'cool', 'do': [{'do': 'point', 'at': 'taught them.', 'dur': 1.0, 'dir': 'right'}]},
      'boss': {'at': [1.1, 0, 2.6], 'face': 'left', 'expr': 'nervous'}},
     {'on': ['heroI', 'boss'], 'shot': 'full', 'move': 'push'})
shot('office', ['"*Sorry!*"', 'Boss', '*gone.*'],
     {'boss': {'spot': 'center', 'face': 'front', 'expr': 'happy', 'do': [{'do': 'vanish', 'at': 'gone.'}]}},
     {'on': [0, 1.5, 1.0], 'shot': 'full', 'move': 'push'}, sorry('boss', 'Sorry!') + gone('boss', 'gone.') + [{'sfx': 'cheer', 'at': 'gone.+0.3'}])
shot('street', ['He was', 'the *richest*', 'kid nobody could see.'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'cool', 'do': [{'do': 'flex', 'at': 'richest', 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'angle': 'low', 'move': 'push'}, [{'icon': 'dollar', 'on': 'hero', 'at': 'richest', 'dur': 1.2}],
     props=[{'type': 'money', 'at': [0.5, 0.3, 6.4], 'scale': 0.5}])
# ---------------- ACT 4: turn
shot('plaza', ['Soon', '*everyone*', 'learned it.'],
     {'p1': {'at': [-1.2, 0, 8.4], 'face': 'front', 'expr': 'happy'}, 'p2': {'at': [0, 0, 8.6], 'face': 'front', 'expr': 'happy'},
      'p3': {'at': [1.2, 0, 8.4], 'face': 'front', 'expr': 'happy'}},
     {'on': ['p1', 'p3'], 'shot': 'full', 'move': 'push'}, [{'sparkle': 'p2', 'at': 'everyone'}])
shot('plaza', ['*Sorry.*', '*Sorry.*', '*Sorry.*'],
     {'p1': {'at': [-1.2, 0, 8.4], 'face': 'front', 'expr': 'smirk', 'do': [{'do': 'vanish', 'at': '#0'}]},
      'p2': {'at': [0, 0, 8.6], 'face': 'front', 'expr': 'smirk', 'do': [{'do': 'vanish', 'at': '#1'}]},
      'p3': {'at': [1.2, 0, 8.4], 'face': 'front', 'expr': 'smirk', 'do': [{'do': 'vanish', 'at': '#2'}]}},
     {'on': [0, 1.5, 8.4], 'shot': 'full', 'move': 'push'}, gone('p1', '#0') + gone('p2', '#1') + gone('p3', '#2'))
shot('plaza', ['The town', 'looked', '*empty.*'],
     {}, {'on': [0, 1.6, 8], 'shot': 'wide', 'angle': 'high', 'move': 'crane-up'},
     [{'sfx': 'boop', 'at': 'empty.'}],
     props=[{'type': 'cup', 'at': [-2.0, 1.1, 7.5], 'scale': 1.0, 'move': {'to': [0.5, 1.1, 7.5], 'at': 0, 'dur': 2.4}},
            {'type': 'phone', 'at': [1.6, 1.2, 8.5], 'scale': 1.4, 'move': {'to': [3.0, 1.2, 8.0], 'at': 0, 'dur': 2.4}}])
shot('street', ['Cars', 'drove', '*themselves.*'],
     {}, STREET3, [{'icon': 'exclaim', 'pos': [0.5, 0.35], 'at': 'themselves.', 'dur': 0.8}],
     props=[{'type': 'car', 'at': [-3.0, .3, 4.8], 'scale': 0.45, 'move': {'to': [3.0, .3, 4.8], 'at': 0, 'dur': 2.6}}])
shot('plaza', ['The mayor', 'gave a speech', 'to *nobody.*'],
     {'mayor': {'spot': 'podium', 'expr': 'sus', 'do': [{'do': 'look', 'at': 'nobody.', 'dur': 1.2}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, [{'icon': 'question', 'on': 'mayor', 'at': 'nobody.', 'dur': 1.0}], setOpts={'stage': True})
# ---------------- ACT 5: law
shot('plaza', ['He was', '*furious.*'],
     {'mayor': {'spot': 'podium', 'expr': 'furious', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'furious.', 'times': 2}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, [{'icon': 'anger', 'on': 'mayor', 'at': 'furious.', 'dur': 0.8}], setOpts={'stage': True})
shot('plaza', ['No.', 'More.', '*Sorry.*'],
     {'mayor': {'spot': 'podium', 'expr': 'angry', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'No.'}, {'do': 'slam', 'at': 'More.'}, {'do': 'slam', 'at': 'Sorry.'}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, [dict(NOSORRY, at='Sorry.')], setOpts={'stage': True})
shot('street', ['Now', 'everyone', 'is *rude.*'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'angry'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'furious'},
      'hero': {'at': [0, .3, 6.4], 'face': 'front', 'expr': 'nervous'}},
     {'on': [0, 2.1, 6.2], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}, [dict(NOSORRY, at=0, instant=True), {'icon': 'anger', 'on': 'sp2', 'at': 'rude.', 'dur': 0.8}])
shot('street', ["Captain's", 'school', 'was *closed.*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'sad', 'do': [{'do': 'shrug', 'at': 'closed.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'pull'}, [{'sfx': 'boop', 'at': 'closed.'}], mood='sunset')
# ---------------- ACT 6: grandma
shot('living_room', ['But grandma', 'is very', '*polite.*'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'happy', 'do': [{'do': 'bow', 'at': 'polite.', 'dur': 1.0}]}},
     {'on': 'gma', 'shot': 'full', 'move': 'push'}, [{'icon': 'heart', 'on': 'gma', 'at': 'polite.', 'dur': 1.0}])
shot('living_room', ['She bumped', 'the table.', '"*Sorry.*"'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'surprised', 'do': [{'do': 'vanish', 'at': 'Sorry.+0.3'}]}},
     {'on': [0, 1.5, 1.0], 'shot': 'full', 'move': 'push'}, [{'shake': 0.08, 'at': 'the table.'}] + sorry('gma', 'Sorry.') + gone('gma', 'Sorry.+0.3'))
shot('living_room', ['Every sorry', 'adds', '*a minute.*'],
     {}, {'on': [0, 1.5, 1.0], 'shot': 'full', 'move': 'push'},
     [{'title': '+1 MINUTE', 'style': 'banner', 'at': 'adds', 'dur': 1.4}, {'icon': 'clock', 'pos': [0.5, 0.4], 'at': 'a minute.', 'dur': 1.0}],
     props=[{'type': 'cup', 'at': [-1.0, 1.0, 1.2], 'scale': 1.0, 'move': {'to': [0.8, 1.1, 1.2], 'at': 0, 'dur': 2.0}}])
shot('living_room', ['Grandma said sorry', '*ten thousand*', 'times.'],
     {}, {'on': [0, 1.5, 1.0], 'shot': 'full', 'move': 'zoom-in'},
     [{'stamp': 'SORRY x 10,000', 'at': 'ten thousand'}])
# ---------------- ACT 7: button
shot('plaza', ['That was', 'three', 'years ago.'], {}, {'on': [0, 1.6, 8], 'shot': 'wide', 'move': 'static'},
     [{'title': '3 YEARS LATER', 'at': 0, 'dur': 2.2}], mood='sunset')
shot('living_room', ['Nobody', 'has seen', 'grandma *since.*'],
     {}, {'on': [0, 1.5, 1.0], 'shot': 'full', 'move': 'push'}, [{'icon': 'question', 'pos': [0.5, 0.35], 'at': 'since.', 'dur': 1.0}],
     props=[{'type': 'cup', 'at': [-1.0, 1.0, 1.2], 'scale': 1.0, 'move': {'to': [0.8, 1.1, 1.2], 'at': 0, 'dur': 2.6}}])
shot('living_room', ['But every Sunday,', 'cookies', '*appear.*'],
     {'heroI': {'spot': 'center', 'face': 'front', 'expr': 'happy', 'do': [{'do': 'eat', 'at': 'cookies', 'dur': 1.6}]}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, [{'sparkle': 'heroI', 'at': 'appear.'}],
     props=[{'type': 'cake', 'at': [1.2, 2.2, 1.8], 'scale': 0.55, 'move': {'to': [1.2, 0.9, 1.8], 'at': 'cookies', 'dur': 1.0}}])
shot('living_room', ['And Captain', 'always says', '"*Thank you.*"'],
     {'heroI': {'spot': 'center', 'face': 'front', 'expr': 'happy', 'do': [{'do': 'bow', 'at': 'Thank you.', 'dur': 1.0}]}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, [{'say': 'Thank you!', 'on': 'heroI', 'at': 'Thank you.', 'dur': 1.2}, {'glint': 'heroI', 'at': 'Thank you.+0.6'}],
     hold=0.8, out='fade')

story = {'title': 'Sorry Town',
         'logline': 'In a town where saying sorry turns you invisible, Captain runs a sorry school until polite grandma disappears for good.',
         'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
json.dump(story, open(OUT, 'w'))
print(len(shots), 'shots')
