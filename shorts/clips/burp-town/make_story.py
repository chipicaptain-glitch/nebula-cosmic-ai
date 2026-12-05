import json, base64, sys
# Burp Town: in this town, when you burp, everyone in front of you gets blown over.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()

VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
S = 0.4
cast = {
    'hero': dict(VY, scale=S), 'heroI': dict(VY),
    'sp1': {'preset': 'girl', 'scale': S}, 'sp2': {'preset': 'dad', 'scale': S},
    'p1': {'preset': 'girl'}, 'p2': {'preset': 'boy'}, 'p3': {'preset': 'dad'}, 'bully': {'preset': 'boy', 'shirt': '#222222', 'hat': 'cap_back', 'hatColor': '#e8352e'},
    'tch': {'preset': 'teacher'}, 'mayor': {'preset': 'mayor'}, 'farmer': {'preset': 'farmer'},
    'gma': {'preset': 'grandma', 'expr': 'happy'},
}

shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)

def burp(who, at, big=False):
    fx = [{'sfx': 'burp', 'at': at, 'gain': 1.0}, {'shake': 0.2 if big else 0.1, 'at': at}, {'burst': who, 'at': at}]
    if big: fx.append({'flash': True, 'at': at})
    return fx
def blown(at, d='back'):
    return [{'do': 'fall', 'at': at, 'dur': 0.6, 'dir': d, 'hold': True, 'sfx': 'thud'}]
def soda(at):
    return [{'do': 'eat', 'at': at, 'dur': 1.2}]

NOSODA = {'sign': {'text': 'NO\nSODA', 'icon': 'cup', 'slash': True}, 'until': 'end'}
STREET3 = {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}
H = [0, .3, 6.0]
# ---------------- ACT 1: rule
shot('street', ['In this town,', 'when you', '*burp...*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'strain', 'hold': 'cup', 'do': [{'expr': 'talk', 'at': 'burp...'}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, burp('hero', 'burp...'))
shot('plaza', ['everyone in front of you', 'gets *blown over.*'],
     {'p3': {'at': [-1.7, 0, 8.4], 'face': 'right', 'expr': 'strain', 'do': [{'expr': 'talk', 'at': 'blown over.'}]},
      'p1': {'at': [0.0, 0, 8.4], 'face': 'left', 'expr': 'blank', 'do': blown('blown over.+0.1')},
      'p2': {'at': [1.3, 0, 8.4], 'face': 'left', 'expr': 'blank', 'do': blown('blown over.+0.18')}},
     {'on': [-0.2, 1.3, 8.4], 'shot': 'wide', 'move': 'push'}, burp('p3', 'blown over.'))
shot('plaza', ['Like', 'a *leaf blower.*'],
     {'p1': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'dizzy', 'base': 'lie'}},
     {'on': [0, 0.6, 8.4], 'shot': 'full', 'angle': 'high', 'move': 'push'}, [{'icon': 'star', 'on': 'p1', 'at': 'leaf blower.', 'dur': 1.0}])
shot('street', ['So nobody', 'drinks', '*soda.*'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'scared'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'sus'},
      'hero': {'at': [0, .3, 5.6], 'face': 'front', 'expr': 'smirk'}},
     STREET3, [dict(NOSODA, at='soda.')])
shot('street', ['But Captain Story', 'had a', '*plan.*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'evil', 'hold': 'cup', 'do': [{'do': 'think', 'at': 0, 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'bulb': 'hero', 'at': 'plan.'}])
# ---------------- ACT 2: abuse
shot('plaza', ['Monday.', 'The school', '*bully.*'],
     {'bully': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'evil', 'do': [{'do': 'flex', 'at': 'bully.', 'dur': 1.0}]}},
     {'on': 'bully', 'shot': 'full', 'angle': 'low', 'move': 'push'}, [{'icon': 'anger', 'on': 'bully', 'at': 'bully.', 'dur': 0.8}])
shot('plaza', ['One sip.', 'One *burp.*'],
     {'heroI': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'cool', 'hold': 'cup', 'do': soda('One sip.') + [{'expr': 'talk', 'at': 'burp.'}]}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, burp('heroI', 'burp.'))
shot('plaza', ['The bully', 'flew into', 'the *fountain.*'],
     {'bully': {'at': [0, 0, 6.8], 'face': 'front', 'expr': 'shock', 'do': [{'do': 'float', 'at': 'flew into'}, {'do': 'slide', 'at': 'flew into', 'to': [0, 0.9, 2.2], 'dur': 0.8, 'sfx': 'whoosh_long'}]}},
     {'on': [0, 1.6, 5.0], 'shot': 'wide', 'move': 'static'}, [{'shake': 0.12, 'at': 'fountain.'}, {'sfx': 'boing', 'at': 'fountain.'}])
shot('classroom', ['Tuesday.', 'Pop quiz?'],
     {'tch': {'spot': 'teacher', 'expr': 'evil', 'hold': 'paper', 'do': [{'do': 'point', 'at': 'Pop quiz?', 'dur': 0.8}]}},
     {'on': 'tch', 'shot': 'full', 'move': 'push'}, setOpts={'board': 'POP QUIZ'})
shot('classroom', ['*Burp.*', 'Quiz papers', 'everywhere.'],
     {'tch': {'spot': 'teacher', 'expr': 'shock', 'do': blown('Burp.+0.1')}},
     {'on': 'tch', 'shot': 'full', 'move': 'handheld'}, [{'sfx': 'burp', 'at': 'Burp.'}, {'shake': 0.15, 'at': 'Burp.'}],
     props=[{'type': 'paper', 'at': [-0.6, 1.4, -1.0], 'scale': 1.2, 'move': {'to': [-1.8, 2.6, -2.6], 'at': 'Burp.', 'dur': 1.0}},
            {'type': 'paper', 'at': [0.6, 1.4, -1.0], 'scale': 1.2, 'move': {'to': [1.8, 2.4, -2.6], 'at': 'Burp.', 'dur': 1.0}}],
     setOpts={'board': 'POP QUIZ'})
shot('classroom', ['Quiz', '*cancelled.*'],
     {'heroI': {'at': [0, 0, 1.8], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'cheer', 'at': 'cancelled.', 'dur': 0.8}]}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, [{'stamp': 'CANCELLED!', 'at': 'cancelled.'}], setOpts={'board': 'POP QUIZ'})
# ---------------- ACT 3: business
shot('street', ['Wednesday,', 'he started', 'a *business.*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'proud', 'hold': 'cup', 'do': [{'do': 'salute', 'at': 'business.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'sign': {'text': 'BURP\nCLEANING', 'icon': 'star', 'slash': False}, 'at': 'business.', 'until': 'end'}])
shot('farm', ['Leaves', 'in your *yard?*'],
     {'farmer': {'spot': 'center', 'face': 'front', 'expr': 'sad', 'do': [{'do': 'shrug', 'at': 'yard?', 'dur': 0.8}]}},
     {'on': 'farmer', 'shot': 'full', 'move': 'push'}, [{'icon': 'sweat', 'on': 'farmer', 'at': 'yard?', 'dur': 0.8}],
     props=[{'type': 'box', 'at': [-1.0, 0, 1.6], 'scale': 0.6}, {'type': 'box', 'at': [1.0, 0, 1.8], 'scale': 0.6}])
shot('farm', ['One *burp.*', 'Spotless.'],
     {'heroI': {'spot': 'center', 'face': 'front', 'expr': 'cool', 'hold': 'cup', 'do': [{'expr': 'talk', 'at': 'burp.'}, {'expr': 'proud', 'at': 'Spotless.'}]}},
     {'on': 'heroI', 'shot': 'full', 'move': 'push'}, burp('heroI', 'burp.') + [{'sparkle': 'heroI', 'at': 'Spotless.'}],
     props=[{'type': 'box', 'at': [-1.0, 0, 1.6], 'scale': 0.6, 'move': {'to': [-4.0, 2.0, -4.0], 'at': 'burp.', 'dur': 0.6}},
            {'type': 'box', 'at': [1.0, 0, 1.8], 'scale': 0.6, 'move': {'to': [4.0, 2.0, -4.0], 'at': 'burp.', 'dur': 0.6}}])
shot('street', ['He was', 'the *richest*', 'kid in town.'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'cool', 'do': [{'do': 'flex', 'at': 'richest', 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'angle': 'low', 'move': 'push'}, [{'icon': 'dollar', 'on': 'hero', 'at': 'richest', 'dur': 1.2}],
     props=[{'type': 'money', 'at': [0.5, 0.3, 6.4], 'scale': 0.5}])
# ---------------- ACT 4: turn
shot('plaza', ['Then', 'came the', '*soda festival.*'],
     {'p1': {'at': [-1.2, 0, 8.4], 'face': 'front', 'expr': 'happy', 'hold': 'cup'}, 'p2': {'at': [1.2, 0, 8.4], 'face': 'front', 'expr': 'happy', 'hold': 'cup'}},
     {'on': ['p1', 'p2'], 'shot': 'full', 'move': 'push'}, [{'title': 'SODA FEST', 'style': 'banner', 'at': 'soda festival.', 'dur': 1.4}],
     props=[{'type': 'balloon', 'at': [-2.4, 0, 7.4]}, {'type': 'balloon', 'at': [2.4, 0, 7.4], 'color': '#2b9bd8'}])
shot('plaza', ['The mayor', 'drank', '*ten.*'],
     {'mayor': {'spot': 'podium', 'expr': 'happy', 'hold': 'cup', 'do': soda(0) + [{'expr': 'strain', 'at': 'ten.'}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, [{'icon': 'sweat', 'on': 'mayor', 'at': 'ten.', 'dur': 0.8}], setOpts={'stage': True})
shot('plaza', ['And', 'then...', '*BURP.*'],
     {'mayor': {'spot': 'podium', 'expr': 'strain', 'do': [{'expr': 'talk', 'at': 'BURP.'}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'zoom-out'}, burp('mayor', 'BURP.', big=True) + [{'sfx': 'riser', 'at': 0}], setOpts={'stage': True}, hold=0.5)
shot('plaza', ['The whole crowd', 'went *flying.*'],
     {'p1': {'at': [-1.2, 0, 8.4], 'face': 'front', 'expr': 'shock', 'do': [{'do': 'float', 'at': 'flying.'}, {'do': 'slide', 'at': 'flying.', 'to': [-4.0, 5.0, 14.0], 'dur': 0.9, 'sfx': 'whoosh_long'}]},
      'p2': {'at': [1.2, 0, 8.4], 'face': 'front', 'expr': 'shock', 'do': [{'do': 'float', 'at': 'flying.+0.1'}, {'do': 'slide', 'at': 'flying.+0.1', 'to': [4.0, 5.0, 14.0], 'dur': 0.9}]}},
     {'on': [0, 1.6, 8.0], 'shot': 'wide', 'move': 'static'}, [{'shake': 0.15, 'at': 'flying.'}])
shot('street', ['Cars', 'flipped', '*over.*'],
     {}, STREET3, [{'shake': 0.12, 'at': 'over.'}, {'sfx': 'impact', 'at': 'over.'}],
     props=[{'type': 'car', 'at': [0.4, .3, 5.4], 'scale': 0.45, 'yaw': 90, 'move': {'to': [0.4, 1.2, 4.6], 'at': 'flipped', 'dur': 0.6}}])
shot('farm', ['Chickens', 'landed', 'in *the next town.*'],
     {}, {'on': [0, 1.0, 2.0], 'shot': 'full', 'move': 'push'}, [{'icon': 'exclaim', 'pos': [0.5, 0.3], 'at': 'the next town.', 'dur': 0.8}],
     props=[{'type': 'chicken', 'at': [0, 0, 2.0], 'scale': 1.6, 'move': {'to': [0, 9.0, -6.0], 'at': 'landed', 'dur': 1.0}}])
# ---------------- ACT 5: law
shot('plaza', ['The mayor', 'made a', '*new law.*'],
     {'mayor': {'spot': 'podium', 'expr': 'furious', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'new law.', 'times': 2}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, setOpts={'stage': True})
shot('plaza', ['No.', 'More.', '*Soda.*'],
     {'mayor': {'spot': 'podium', 'expr': 'angry', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'No.'}, {'do': 'slam', 'at': 'More.'}, {'do': 'slam', 'at': 'Soda.'}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, [dict(NOSODA, at='Soda.')], setOpts={'stage': True})
shot('street', ['Everyone', 'drank', '*water.*'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'sad', 'hold': 'cup'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'sad', 'hold': 'cup'}},
     STREET3, [dict(NOSODA, at=0, instant=True)])
shot('street', ["Captain's", 'business', 'was *over.*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'sad', 'do': [{'do': 'shrug', 'at': 'over.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'pull'}, [{'sfx': 'boop', 'at': 'over.'}], mood='sunset')
# ---------------- ACT 6: grandma
shot('living_room', ['Then grandma', 'found', 'his *last soda.*'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'surprised', 'hold': 'cup'}},
     {'on': 'gma', 'shot': 'full', 'move': 'push'}, [{'icon': 'exclaim', 'on': 'gma', 'at': 'last soda.', 'dur': 0.8}])
shot('living_room', ['She drank it', 'in one *gulp.*'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'happy', 'hold': 'cup', 'do': soda(0) + [{'expr': 'strain', 'at': 'gulp.'}]}},
     {'on': 'gma', 'shot': 'medium', 'move': 'push'}, [{'sfx': 'pop', 'at': 'gulp.'}])
shot('living_room', ['Captain', 'was standing', 'right in *front.*'],
     {'heroI': {'spot': 'center', 'face': 'front', 'expr': 'scared', 'do': [{'do': 'tremble', 'at': 0, 'dur': 2.0}]}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'zoom-in'}, [{'icon': 'sweat', 'on': 'heroI', 'at': 'front.', 'dur': 0.8}, {'sfx': 'riser', 'at': 0}])
shot('living_room', ['*BUUURP.*'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'strain', 'do': [{'expr': 'talk', 'at': 'BUUURP.'}]}},
     {'on': 'gma', 'shot': 'close', 'move': 'zoom-out'}, burp('gma', 'BUUURP.', big=True), hold=0.6)
shot('plaza', ['Captain', 'flew', 'to *the moon.*'],
     {'heroI': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'shock', 'do': [{'do': 'float', 'at': 0}, {'do': 'slide', 'at': 0, 'to': [0, 30, 4], 'dur': 1.6, 'sfx': 'whoosh_long'}]}},
     {'on': [0, 1.6, 8.4], 'shot': 'wide', 'angle': 'worm', 'move': 'static'}, [{'icon': 'star', 'pos': [0.5, 0.15], 'at': 'the moon.', 'dur': 1.0}], mood='night')
# ---------------- ACT 7: button
shot('plaza', ['That was', 'three', 'years ago.'], {}, {'on': [0, 1.6, 8], 'shot': 'wide', 'move': 'static'},
     [{'title': '3 YEARS LATER', 'at': 0, 'dur': 2.2}], mood='sunset')
shot('plaza', ['Grandma', 'is the town', '*burp champion.*'],
     {'gma': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'proud', 'hold': 'trophy', 'do': [{'do': 'cheer', 'at': 'burp champion.', 'dur': 1.0}]}},
     {'on': 'gma', 'shot': 'full', 'move': 'push'}, [{'sparkle': 'gma', 'at': 'burp champion.'}], mood='sunset')
shot('studio', ['And Captain?', 'Still', '*on the moon.*'],
     {'heroI': {'spot': 'center', 'face': 'front', 'expr': 'happy', 'base': 'float', 'do': [{'do': 'wave', 'at': 'on the moon.', 'dur': 1.0}]}},
     {'on': 'heroI', 'shot': 'full', 'move': 'push'}, [{'glint': 'heroI', 'at': 'on the moon.'}], setOpts={'color': '#10142e'},
     mood='night', hold=0.8, out='fade')

story = {'title': 'Burp Town',
         'logline': 'In a town where one burp blows over everyone in front of you, Captain runs a burp cleaning service until grandma finds his last soda.',
         'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
json.dump(story, open(OUT, 'w'))
print(len(shots), 'shots')
