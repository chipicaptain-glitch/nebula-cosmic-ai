import json, base64, sys
# Hiccup Town: in this town, when you hiccup, you swap places with the nearest person.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()

VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
S = 0.4
cast = {
    'hero': dict(VY, scale=S), 'heroI': dict(VY),
    'sp1': {'preset': 'girl', 'scale': S}, 'sp2': {'preset': 'dad', 'scale': S},
    'p1': {'preset': 'girl'}, 'p2': {'preset': 'boy'}, 'p3': {'preset': 'dad'},
    'tch': {'preset': 'teacher'}, 'cop': {'preset': 'cop'}, 'mayor': {'preset': 'mayor'},
    'gma': {'preset': 'grandma', 'expr': 'happy'},
}

shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)

def hic(who, at):
    return [{'icon': 'exclaim', 'on': who, 'at': at, 'dur': 0.5}, {'sfx': 'boing', 'at': at, 'gain': 0.8}]
def go(to, at):
    return [{'do': 'slide', 'at': at, 'to': to, 'dur': 0.1}]
def swapfx(at):
    return [{'sfx': 'whoosh', 'at': at}, {'flash': True, 'at': at}]

NOHIC = {'sign': {'text': 'NO\nSODA', 'icon': 'cup', 'slash': True}, 'until': 'end'}
STREET3 = {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}
H = [0, .3, 6.0]
A, B = [-1.1, 0, 8.4], [1.1, 0, 8.4]
# ---------------- ACT 1: rule
shot('street', ['In this town,', 'when you', '*hiccup...*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'surprised', 'do': [{'do': 'jump', 'at': 'hiccup...', 'dur': 0.4}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, hic('hero', 'hiccup...'))
shot('plaza', ['you swap places', 'with the *nearest person.*'],
     {'p1': {'at': A, 'face': 'front', 'expr': 'surprised', 'do': [{'do': 'jump', 'at': 'nearest person.', 'dur': 0.4}] + go(B, 'nearest person.+0.2') + [{'expr': 'shock', 'at': 'nearest person.+0.3'}]},
      'p3': {'at': B, 'face': 'front', 'expr': 'blank', 'do': go(A, 'nearest person.+0.2') + [{'expr': 'shock', 'at': 'nearest person.+0.3'}]}},
     {'on': [0, 1.4, 8.4], 'shot': 'wide', 'move': 'push'}, hic('p1', 'nearest person.') + swapfx('nearest person.+0.2'))
shot('plaza', ['*Every*', 'single', 'hiccup.'],
     {'p1': {'at': B, 'face': 'front', 'expr': 'nervous', 'do': go(A, '#0') + go(B, 'hiccup.')},
      'p3': {'at': A, 'face': 'front', 'expr': 'dizzy', 'do': go(B, '#0') + go(A, 'hiccup.')}},
     {'on': [0, 1.4, 8.4], 'shot': 'wide', 'move': 'push'}, swapfx('#0') + swapfx('hiccup.'))
shot('street', ['So nobody', 'drinks', '*soda.*'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'scared'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'sus'},
      'hero': {'at': [0, .3, 5.6], 'face': 'front', 'expr': 'smirk', 'hold': 'cup'}},
     STREET3, [dict(NOHIC, at='soda.')])
shot('street', ['But Captain Story', 'had a', '*plan.*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'evil', 'hold': 'cup', 'do': [{'do': 'think', 'at': 0, 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'bulb': 'hero', 'at': 'plan.'}])
# ---------------- ACT 2: abuse
DESK, FRONT = [0, 0, 1.8], [0, 0, -1.6]
shot('classroom', ['Monday.', 'Detention.', 'Again.'],
     {'heroI': {'at': DESK, 'face': 'front', 'expr': 'sad'}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, [{'icon': 'clock', 'on': 'heroI', 'at': 'Again.', 'dur': 1.0}], setOpts={'board': 'DETENTION'})
shot('classroom', ['One sip...', '*hic.*'],
     {'heroI': {'at': DESK, 'face': 'front', 'expr': 'evil', 'hold': 'cup', 'do': [{'do': 'eat', 'at': 'One sip...', 'dur': 0.8}, {'do': 'jump', 'at': 'hic.', 'dur': 0.4}] + go(FRONT, 'hic.+0.15')},
      'tch': {'at': FRONT, 'face': 'front', 'expr': 'blank', 'do': go(DESK, 'hic.+0.15') + [{'expr': 'shock', 'at': 'hic.+0.3'}]}},
     {'on': [0, 1.5, 0.4], 'shot': 'wide', 'move': 'push'}, hic('heroI', 'hic.') + swapfx('hic.+0.15'), setOpts={'board': 'DETENTION'})
shot('classroom', ['Now the teacher', 'had', '*detention.*'],
     {'tch': {'at': DESK, 'face': 'front', 'expr': 'cry'}},
     {'on': 'tch', 'shot': 'medium', 'move': 'push'}, [{'stamp': 'DETENTION', 'at': 'detention.'}], setOpts={'board': 'DETENTION'})
shot('plaza', ['Tuesday.', 'The longest line', 'for *ice cream.*'],
     {'heroI': {'at': [-1.6, 0, 8.4], 'face': 'right', 'expr': 'sad'}, 'p2': {'at': [0, 0, 8.4], 'face': 'right', 'expr': 'blank'},
      'p1': {'at': [1.6, 0, 8.4], 'face': 'right', 'expr': 'happy'}},
     {'on': [0, 1.4, 8.4], 'shot': 'wide', 'move': 'push'}, [{'icon': 'clock', 'on': 'heroI', 'at': 'ice cream.', 'dur': 1.0}])
shot('plaza', ['*Hic.*', '*Hic.*', 'First in line.'],
     {'heroI': {'at': [-1.6, 0, 8.4], 'face': 'right', 'expr': 'evil', 'do': go([0, 0, 8.4], '#0') + go([1.6, 0, 8.4], '#1') + [{'do': 'cheer', 'at': 'First in line.', 'dur': 1.0}]},
      'p2': {'at': [0, 0, 8.4], 'face': 'right', 'expr': 'blank', 'do': go([-1.6, 0, 8.4], '#0') + [{'expr': 'shock', 'at': '#0+0.2'}]},
      'p1': {'at': [1.6, 0, 8.4], 'face': 'right', 'expr': 'happy', 'do': go([0, 0, 8.4], '#1') + [{'expr': 'shock', 'at': '#1+0.2'}]}},
     {'on': [0, 1.4, 8.4], 'shot': 'wide', 'move': 'push'}, hic('heroI', '#0') + swapfx('#0') + hic('heroI', '#1') + swapfx('#1'))
# ---------------- ACT 3: business
shot('street', ['Then he', 'started', 'a *business.*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'proud', 'hold': 'cup', 'do': [{'do': 'salute', 'at': 'business.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'sign': {'text': 'SWAP\nSHOP', 'icon': 'star', 'slash': False}, 'at': 'business.', 'until': 'end'}])
shot('street', ['Stuck', 'in *traffic?*'],
     {'sp2': {'at': [-0.6, .3, 6.0], 'face': 'front', 'expr': 'angry'}},
     STREET3, [{'icon': 'anger', 'on': 'sp2', 'at': 'traffic?', 'dur': 0.8}],
     props=[{'type': 'car', 'at': [0.6, .3, 5.6], 'scale': 0.45, 'yaw': 90}])
shot('plaza', ['One *hic,*', 'and you are', 'already *home.*'],
     {'p3': {'at': A, 'face': 'front', 'expr': 'surprised', 'do': [{'do': 'jump', 'at': 'hic,', 'dur': 0.4}] + go(B, 'hic,+0.15') + [{'expr': 'happy', 'at': 'home.'}]},
      'gma': {'at': B, 'face': 'front', 'expr': 'happy', 'do': go(A, 'hic,+0.15') + [{'expr': 'surprised', 'at': 'hic,+0.3'}]}},
     {'on': [0, 1.4, 8.4], 'shot': 'wide', 'move': 'push'}, hic('p3', 'hic,') + swapfx('hic,+0.15') + [{'icon': 'check', 'on': 'p3', 'at': 'home.', 'dur': 0.8}])
shot('street', ['He was', 'the *richest*', 'kid in town.'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'cool', 'do': [{'do': 'flex', 'at': 'richest', 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'angle': 'low', 'move': 'push'}, [{'icon': 'dollar', 'on': 'hero', 'at': 'richest', 'dur': 1.2}],
     props=[{'type': 'money', 'at': [0.5, 0.3, 6.4], 'scale': 0.5}])
# ---------------- ACT 4: turn
shot('plaza', ['Then', 'the mayor', 'got *hiccups.*'],
     {'mayor': {'spot': 'podium', 'expr': 'surprised', 'do': [{'do': 'jump', 'at': 'hiccups.', 'dur': 0.4}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, hic('mayor', 'hiccups.'), setOpts={'stage': True})
shot('plaza', ['In the middle', 'of his', '*speech.*'],
     {'mayor': {'spot': 'podium', 'expr': 'nervous', 'do': [{'do': 'talk', 'at': 0, 'dur': 1.6}, {'do': 'vanish', 'at': 'speech.+0.1'}]},
      'cop': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'blank', 'hidden': True, 'do': [{'do': 'appear', 'at': 'speech.+0.1'}]}},
     {'on': 'mayor', 'shot': 'full', 'move': 'push'}, hic('mayor', 'speech.') + swapfx('speech.+0.1'), setOpts={'stage': True})
shot('plaza', ['Now a cop', 'was giving', 'the *speech.*'],
     {'cop': {'spot': 'podium', 'expr': 'nervous', 'do': [{'do': 'talk', 'at': 0, 'dur': 2.0}]}},
     {'on': 'cop', 'shot': 'medium', 'move': 'push'}, [{'icon': 'sweat', 'on': 'cop', 'at': 'speech.', 'dur': 0.8}], setOpts={'stage': True})
shot('farm', ['And the mayor', 'was in', 'a *chicken coop.*'],
     {'mayor': {'spot': 'center', 'face': 'front', 'expr': 'shock'}},
     {'on': 'mayor', 'shot': 'full', 'move': 'push'}, hic('mayor', 'chicken coop.'),
     props=[{'type': 'chicken', 'at': [-1.0, 0, 1.4], 'scale': 1.4, 'yaw': 40}, {'type': 'chicken', 'at': [1.0, 0, 1.5], 'scale': 1.4, 'yaw': -40}])
shot('farm', ['He hiccuped', 'for', '*three days.*'],
     {'mayor': {'spot': 'center', 'face': 'front', 'expr': 'dizzy', 'do': [{'do': 'jump', 'at': '#0', 'dur': 0.4}, {'do': 'jump', 'at': 'three days.', 'dur': 0.4}]}},
     {'on': 'mayor', 'shot': 'full', 'move': 'handheld'}, hic('mayor', '#0') + hic('mayor', 'three days.') + [{'title': '3 DAYS', 'style': 'banner', 'at': 'three days.', 'dur': 1.2}],
     mood='sunset')
# ---------------- ACT 5: law
shot('plaza', ['When he', 'got back,', 'he was *furious.*'],
     {'mayor': {'spot': 'podium', 'expr': 'furious', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'furious.', 'times': 2}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, [{'icon': 'anger', 'on': 'mayor', 'at': 'furious.', 'dur': 0.8}], setOpts={'stage': True})
shot('plaza', ['No.', 'More.', '*Soda.*'],
     {'mayor': {'spot': 'podium', 'expr': 'angry', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'No.'}, {'do': 'slam', 'at': 'More.'}, {'do': 'slam', 'at': 'Soda.'}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, [dict(NOHIC, at='Soda.')], setOpts={'stage': True})
shot('street', ["Captain's", 'shop', 'was *closed.*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'sad', 'do': [{'do': 'shrug', 'at': 'closed.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'pull'}, [dict(NOHIC, at=0, instant=True), {'sfx': 'boop', 'at': 'closed.'}], mood='sunset')
# ---------------- ACT 6: grandma
G, C = [-1.0, 0, 1.2], [1.0, 0, 1.2]
shot('living_room', ['Then grandma', 'got', '*hiccups.*'],
     {'gma': {'at': G, 'face': 'front', 'expr': 'surprised', 'do': [{'do': 'jump', 'at': 'hiccups.', 'dur': 0.4}]},
      'heroI': {'at': C, 'face': 'front', 'expr': 'nervous'}},
     {'on': ['gma', 'heroI'], 'shot': 'full', 'move': 'push'}, hic('gma', 'hiccups.'))
shot('living_room', ['*Hic.*', '*Hic.*', '*Hic.*'],
     {'gma': {'at': G, 'face': 'front', 'expr': 'surprised', 'do': go(C, '#0') + go(G, '#1') + go(C, '#2')},
      'heroI': {'at': C, 'face': 'front', 'expr': 'dizzy', 'do': go(G, '#0') + go(C, '#1') + go(G, '#2')}},
     {'on': [0, 1.4, 1.2], 'shot': 'full', 'move': 'handheld'}, swapfx('#0') + swapfx('#1') + swapfx('#2'))
shot('living_room', ['She hiccups', 'every', '*two seconds.*'],
     {'heroI': {'spot': 'center', 'face': 'front', 'expr': 'dizzy', 'do': [{'do': 'spin', 'at': 'two seconds.', 'dur': 1.0}]}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'zoom-in'}, [{'icon': 'clock', 'on': 'heroI', 'at': 'two seconds.', 'dur': 1.0}, {'flash': True, 'at': 'every'}])
shot('living_room', ['And she', 'never', '*stopped.*'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'happy'}},
     {'on': 'gma', 'shot': 'medium', 'move': 'push'}, hic('gma', 'stopped.'))
# ---------------- ACT 7: button
shot('plaza', ['That was', 'three', 'years ago.'], {}, {'on': [0, 1.6, 8], 'shot': 'wide', 'move': 'static'},
     [{'title': '3 YEARS LATER', 'at': 0, 'dur': 2.2}], mood='sunset')
shot('living_room', ['Captain', 'has been', 'swapped *fifty million* times.'],
     {'heroI': {'at': C, 'face': 'front', 'expr': 'dizzy'}, 'gma': {'at': G, 'face': 'front', 'expr': 'happy'}},
     {'on': ['gma', 'heroI'], 'shot': 'full', 'move': 'push'}, [{'stamp': 'x 50,000,000', 'at': 'fifty million'}])
shot('living_room', ['He has never', 'finished', 'a *sandwich.*'],
     {'heroI': {'spot': 'center', 'face': 'front', 'expr': 'sad', 'hold': 'cup', 'do': [{'do': 'eat', 'at': 'sandwich.', 'dur': 0.6}, {'do': 'vanish', 'at': 'sandwich.+0.6'}]}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, swapfx('sandwich.+0.6') + [{'icon': 'question', 'pos': [0.5, 0.35], 'at': 'sandwich.+0.9', 'dur': 1.0}],
     hold=1.0, out='fade')

story = {'title': 'Hiccup Town',
         'logline': 'In a town where every hiccup swaps you with the nearest person, Captain runs a swap shop until grandma gets hiccups forever.',
         'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
json.dump(story, open(OUT, 'w'))
print(len(shots), 'shots')
