import json, base64, sys
# Thanks Town: in this town, every time someone thanks you, you grow taller.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()

VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
S = 0.4
GM = {'preset': 'grandma', 'expr': 'happy'}
cast = {
    'hero': dict(VY, scale=S), 'heroB': dict(VY, scale=0.55), 'heroS': dict(VY, scale=0.7),
    'heroI': dict(VY), 'hero2': dict(VY, scale=1.35), 'hero3': dict(VY, scale=1.7), 'heroG': dict(VY, scale=3.2), 'heroH': dict(VY, scale=4.0),
    'sp1': {'preset': 'girl', 'scale': S}, 'sp2': {'preset': 'dad', 'scale': S},
    'p1': {'preset': 'girl'}, 'p2': {'preset': 'boy'}, 'p3': {'preset': 'dad'}, 'p3G': {'preset': 'dad', 'scale': 1.8},
    'mayor': {'preset': 'mayor'}, 'gma': dict(GM), 'gmaH': dict(GM, scale=4.0),
}

shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)

def grow(a, b, pos, at, face='front', ea='surprised', eb='happy'):
    return {a: {'at': pos, 'face': face, 'expr': ea, 'do': [{'do': 'vanish', 'at': at}]},
            b: {'at': pos, 'face': face, 'expr': eb, 'hidden': True, 'do': [{'do': 'appear', 'at': at}]}}
def boing(at, who=None):
    fx = [{'sfx': 'boing', 'at': at}, {'shake': 0.08, 'at': at}]
    if who: fx.append({'sparkle': who, 'at': at})
    return fx
def thanks(who, at, text='Thank you!'):
    return [{'say': text, 'on': who, 'at': at, 'dur': 0.9}]

NOTHANKS = {'sign': {'text': 'NO\n"THANK YOU"', 'icon': 'cross', 'slash': True}, 'until': 'end'}
STREET3 = {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}
H = [0.5, .3, 6.0]
# ---------------- ACT 1: rule
shot('street', ['In this town,', 'every time someone', '*thanks you...*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'happy'}, 'sp1': {'at': [-0.6, .3, 6.0], 'face': 'right', 'expr': 'happy', 'do': [{'do': 'talk', 'at': 'thanks you...', 'dur': 0.8}]}},
     {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0], 'offset': [0, -0.4, -1.8]}, thanks('sp1', 'thanks you...'))
shot('street', ['you grow', '*taller.*'],
     dict(grow('hero', 'heroB', H, 'taller.'), sp1={'at': [-0.6, .3, 6.0], 'face': 'right', 'expr': 'shock'}),
     {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.9, 0], 'offset': [0, -0.2, -1.4]}, boing('taller.', 'heroB'))
shot('plaza', ['Polite people', 'are', '*giants.*'],
     {'p3G': {'at': [0.8, 0, 7.6], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'wave', 'at': 'giants.', 'dur': 1.0}]},
      'p1': {'at': [-1.0, 0, 8.6], 'face': 'right', 'expr': 'shock'}},
     {'on': [0, 2.2, 8.0], 'shot': 'wide', 'angle': 'low', 'move': 'push'}, [{'icon': 'exclaim', 'on': 'p1', 'at': 'giants.', 'dur': 0.8}])
shot('street', ['So nobody', 'says', '"*thank you.*"'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'sus'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'angry'},
      'hero': {'at': [0, .3, 5.6], 'face': 'front', 'expr': 'smirk'}},
     STREET3, [dict(NOTHANKS, at='thank you.')])
shot('street', ['But Captain Story', 'was the', '*shortest* kid in class.'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'sad', 'do': [{'do': 'shrug', 'at': 'shortest', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'icon': 'sweat', 'on': 'hero', 'at': 'shortest', 'dur': 0.8}])
shot('street', ['And he', 'had a', '*plan.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'evil', 'do': [{'do': 'think', 'at': 0, 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'bulb': 'hero', 'at': 'plan.'}])
# ---------------- ACT 2: abuse
P = [0, 0, 8.4]
shot('plaza', ['Monday.', 'He helped', '*everyone.*'],
     {'heroI': {'at': [-0.6, 0, 8.4], 'face': 'front', 'expr': 'happy', 'hold': 'box'},
      'p1': {'at': [1.0, 0, 8.4], 'face': 'left', 'expr': 'happy'}},
     {'on': [0, 1.4, 8.4], 'shot': 'full', 'move': 'push'}, [{'sparkle': 'heroI', 'at': 'everyone.'}])
shot('plaza', ['"Thank you!"', '"Thank you!"', '"*Thank you!*"'],
     {'p1': {'at': [-1.5, 0, 8.8], 'face': 'right', 'expr': 'happy'}, 'p2': {'at': [1.6, 0, 8.8], 'face': 'left', 'expr': 'happy'},
      'heroI': {'at': [0, 0, 8.0], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'vanish', 'at': '#1'}]},
      'hero2': {'at': [0, 0, 8.0], 'face': 'front', 'expr': 'happy', 'hidden': True, 'do': [{'do': 'appear', 'at': '#1'}, {'do': 'vanish', 'at': '#2'}]},
      'hero3': {'at': [0, 0, 8.0], 'face': 'front', 'expr': 'cool', 'hidden': True, 'do': [{'do': 'appear', 'at': '#2'}]}},
     {'on': [0, 1.8, 8.4], 'shot': 'wide', 'move': 'push'},
     thanks('p1', '#0') + thanks('p2', '#1') + thanks('p1', '#2') + boing('#1') + boing('#2', 'hero3'))
shot('street', ['Tuesday,', 'he stepped', 'over *traffic.*'],
     {'heroS': {'at': [0, .3, 5.4], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'walk', 'at': 0, 'to': [0, .3, 6.2], 'dur': 2.0}]}},
     {'on': [0, 2.4, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 1.0, 0]}, [{'icon': 'star', 'on': 'heroS', 'at': 'traffic.', 'dur': 0.8}],
     props=[{'type': 'car', 'at': [-1.4, .3, 5.9], 'scale': 0.4, 'yaw': 90, 'move': {'to': [1.4, .3, 5.9], 'at': 0, 'dur': 2.4}}])
shot('farm', ['He picked apples', 'from', 'the *very top.*'],
     {'hero3': {'at': [0, 0, 1.2], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'point', 'at': 'very top.', 'dur': 1.0, 'dir': 'up'}]}},
     {'on': [0, 2.6, 1.4], 'shot': 'wide', 'move': 'push'}, [{'sparkle': 'hero3', 'at': 'very top.'}],
     props=[{'type': 'tree', 'at': [-1.6, 0, 0.2], 'scale': 1.3}, {'type': 'tree', 'at': [1.6, 0, 0.2], 'scale': 1.3}])
# ---------------- ACT 3: business
shot('street', ['Then he', 'started', 'a *business.*'],
     {'heroS': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'proud', 'do': [{'do': 'salute', 'at': 'business.', 'dur': 0.8}]}},
     {'on': 'heroS', 'shot': 'medium', 'move': 'push'}, [{'sign': {'text': 'GIANT\nHELP', 'icon': 'star', 'slash': False}, 'at': 'business.', 'until': 'end'}])
shot('plaza', ['Cat', 'stuck', 'in a *tree?*'],
     {'p1': {'at': [0.8, 0, 8.6], 'face': 'front', 'expr': 'cry', 'do': [{'do': 'point', 'at': 'tree?', 'dur': 1.0, 'dir': 'up'}]}},
     {'on': [0, 2.2, 8.0], 'shot': 'wide', 'move': 'push'}, [{'icon': 'question', 'on': 'p1', 'at': 'tree?', 'dur': 0.8}],
     props=[{'type': 'tree', 'at': [-0.8, 0, 7.6], 'scale': 1.4}, {'type': 'cat', 'at': [-0.8, 3.6, 7.9], 'scale': 1.2}])
shot('plaza', ['Easy.', '"*Thank you!*"', 'Taller again.'],
     {'hero3': {'at': [0.2, 0, 8.2], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'point', 'at': 'Easy.', 'dur': 1.0, 'dir': 'up'}]},
      'p1': {'at': [1.5, 0, 8.8], 'face': 'left', 'expr': 'happy'}},
     {'on': [0, 2.2, 8.0], 'shot': 'wide', 'move': 'push'}, thanks('p1', 'Thank you!') + boing('Taller again.', 'hero3'),
     props=[{'type': 'tree', 'at': [-0.8, 0, 7.6], 'scale': 1.4},
            {'type': 'cat', 'at': [-0.8, 3.6, 7.9], 'scale': 1.2, 'move': {'to': [1.5, 1.0, 9.1], 'at': 'Easy.', 'dur': 0.8}}])
shot('street', ['He was', 'the *tallest*', 'kid in the world.'],
     {'heroB': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'flex', 'at': 'tallest', 'dur': 1.0}]}},
     {'on': 'heroB', 'shot': 'medium', 'angle': 'low', 'move': 'push'}, [{'icon': 'star', 'on': 'heroB', 'at': 'tallest', 'dur': 1.2}])
# ---------------- ACT 4: turn
shot('plaza', ['Then', 'the whole town', 'thanked him.'],
     {'p1': {'at': [-1.4, 0, 8.6], 'face': 'front', 'expr': 'happy'}, 'p2': {'at': [0, 0, 8.8], 'face': 'front', 'expr': 'happy'},
      'p3': {'at': [1.4, 0, 8.6], 'face': 'front', 'expr': 'happy'}},
     {'on': ['p1', 'p3'], 'shot': 'full', 'move': 'push'},
     thanks('p1', 'the whole town') + thanks('p3', 'thanked him.', 'THANKS!') + [{'sfx': 'applause', 'at': 'thanked him.'}])
shot('plaza', ['At', '*the same time.*'],
     {'heroG': {'at': [0, 0, 2.0], 'face': 'front', 'expr': 'shock'}},
     {'raw': {'from': {'pos': [0, 2.0, 32], 'look': [0, 8, 2], 'fov': 55}, 'to': {'pos': [0, 2.0, 29], 'look': [0, 8.5, 2], 'fov': 55}}}, boing('the same time.') + [{'shake': 0.2, 'at': 'the same time.'}])
shot('plaza', ['He grew', 'above', 'the *clouds.*'],
     {'heroH': {'at': [0, 0, -6.0], 'face': 'front', 'expr': 'shock'}},
     {'raw': {'from': {'pos': [0, 2.0, 31], 'look': [0, 10, -6], 'fov': 58}, 'to': {'pos': [0, 2.0, 29.5], 'look': [0, 10.5, -6], 'fov': 58}}}, [{'icon': 'exclaim', 'pos': [0.5, 0.15], 'at': 'clouds.', 'dur': 0.8}])
shot('plaza', ['Planes', 'had to', '*go around him.*'],
     {'heroH': {'at': [0, 0, -6.0], 'face': 'front', 'expr': 'nervous'}},
     {'raw': {'from': {'pos': [0, 2.0, 31], 'look': [0, 10, -6], 'fov': 58}, 'to': {'pos': [0, 2.0, 29.5], 'look': [0, 10.5, -6], 'fov': 58}}}, [{'icon': 'sweat', 'pos': [0.5, 0.2], 'at': 'go around him.', 'dur': 0.8}])
# ---------------- ACT 5: law
shot('plaza', ['The mayor', 'made a', '*new law.*'],
     {'mayor': {'spot': 'podium', 'expr': 'furious', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'new law.', 'times': 2}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, setOpts={'stage': True})
shot('plaza', ['No.', 'More.', '*Thank you.*'],
     {'mayor': {'spot': 'podium', 'expr': 'angry', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'No.'}, {'do': 'slam', 'at': 'More.'}, {'do': 'slam', 'at': 'Thank you.'}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, [dict(NOTHANKS, at='Thank you.')], setOpts={'stage': True})
shot('street', ['Now', 'everyone', 'just says "*cool.*"'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'cool'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'cool'}},
     STREET3, [dict(NOTHANKS, at=0, instant=True), {'say': 'Cool.', 'on': 'sp2', 'at': 'cool.', 'dur': 1.0}])
shot('plaza', ["Captain's", 'business', 'was *over.*'],
     {'heroH': {'at': [0, 0, -6.0], 'face': 'front', 'expr': 'sad', 'do': [{'do': 'shrug', 'at': 'over.', 'dur': 1.0}]}},
     {'raw': {'from': {'pos': [0, 2.0, 31], 'look': [0, 10, -6], 'fov': 58}, 'to': {'pos': [0, 2.0, 29.5], 'look': [0, 10.5, -6], 'fov': 58}}}, [{'sfx': 'boop', 'at': 'over.'}], mood='sunset')
# ---------------- ACT 6: grandma
shot('plaza', ['Then grandma', 'climbed up', 'with a *sweater.*'],
     {'gma': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'happy', 'hold': 'box', 'do': [{'do': 'wave', 'at': 'sweater.', 'dur': 1.0}]}},
     {'on': 'gma', 'shot': 'full', 'move': 'push'}, [{'icon': 'heart', 'on': 'gma', 'at': 'sweater.', 'dur': 1.0}], mood='sunset')
shot('plaza', ['A *giant* sweater.', 'She knitted it', 'for *ten years.*'],
     {'gma': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'proud', 'hold': 'box'}},
     {'on': 'gma', 'shot': 'medium', 'move': 'push'}, [{'icon': 'clock', 'on': 'gma', 'at': 'ten years.', 'dur': 1.0}], mood='sunset')
shot('plaza', ['Captain', 'forgot the law...', '"*Thank you, grandma!*"'],
     {'heroH': {'at': [0, 0, -6.0], 'face': 'front', 'expr': 'love'}},
     {'raw': {'from': {'pos': [0, 2.0, 31], 'look': [0, 10, -6], 'fov': 58}, 'to': {'pos': [0, 2.0, 29.5], 'look': [0, 10.5, -6], 'fov': 58}}},
     [{'say': 'Thank you, grandma!', 'pos': [0.5, 0.2], 'at': 'Thank you, grandma!', 'dur': 1.4}, {'sfx': 'riser', 'at': 'forgot the law...'}], mood='sunset')
shot('plaza', ['*BOING.*'],
     {'gmaH': {'at': [3.4, 0, -7.0], 'face': 'front', 'expr': 'shock'}, 'heroH': {'at': [-3.4, 0, -6.0], 'face': 'front', 'expr': 'shock'}},
     {'raw': {'from': {'pos': [0, 2.0, 31], 'look': [0, 10, -6], 'fov': 58}, 'to': {'pos': [0, 2.0, 29.5], 'look': [0, 10.5, -6], 'fov': 58}}}, boing('BOING.') + [{'shake': 0.25, 'at': 'BOING.'}, {'flash': True, 'at': 'BOING.'}],
     mood='sunset', hold=0.5)
# ---------------- ACT 7: button
shot('plaza', ['That was', 'three', 'years ago.'], {}, {'on': [0, 1.6, 8], 'shot': 'wide', 'move': 'static'},
     [{'title': '3 YEARS LATER', 'at': 0, 'dur': 2.2}], mood='sunset')
shot('plaza', ['Now', 'they have tea', 'above the *clouds.*'],
     {'gmaH': {'at': [3.4, 0, -7.0], 'face': 'left', 'expr': 'happy'}, 'heroH': {'at': [-3.4, 0, -6.0], 'face': 'right', 'expr': 'happy'}},
     {'raw': {'from': {'pos': [0, 2.0, 31], 'look': [0, 10, -6], 'fov': 58}, 'to': {'pos': [0, 2.0, 29.5], 'look': [0, 10.5, -6], 'fov': 58}}}, [{'icon': 'heart', 'pos': [0.5, 0.15], 'at': 'clouds.', 'dur': 1.2}])
shot('plaza', ['And Captain', 'never says', '*thank you* again.'],
     {'heroH': {'at': [-3.4, 0, -6.0], 'face': 'front', 'expr': 'nervous'}, 'gmaH': {'at': [3.4, 0, -7.0], 'face': 'left', 'expr': 'happy'}},
     {'raw': {'from': {'pos': [0, 2.0, 31], 'look': [0, 10, -6], 'fov': 58}, 'to': {'pos': [0, 2.0, 29.5], 'look': [0, 10.5, -6], 'fov': 58}}}, [{'glint': 'heroH', 'at': 'thank you'}], hold=0.8, out='fade')

story = {'title': 'Thanks Town',
         'logline': 'In a town where every thank-you makes you taller, the shortest kid becomes a giant until he thanks grandma.',
         'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
json.dump(story, open(OUT, 'w'))
print(len(shots), 'shots')
