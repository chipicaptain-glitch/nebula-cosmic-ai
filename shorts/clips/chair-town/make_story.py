import json, base64, sys
# Chair Town: in this town, if you sit in someone's chair, you become them (and they become you).
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()

VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
CAPLOOK = {'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff', 'hat': 'beanie',
           'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
ME = {'skin': '#f5cd30', 'extras': ['shades']}   # Captain's face inside someone else's outfit
def L(**kw): return dict(kw)
cast = {
    'heroI': dict(VY), 'hero': dict(VY, scale=0.4),
    'tch': {'preset': 'teacher'}, 'heroTch': dict({'preset': 'teacher'}, **ME), 'tchCap': dict({'preset': 'teacher'}, **CAPLOOK),
    'den': {'preset': 'dentist'}, 'heroDen': dict({'preset': 'dentist'}, **ME), 'denCap': dict({'preset': 'dentist'}, **CAPLOOK),
    'boss': {'preset': 'boss'}, 'heroBoss': dict({'preset': 'boss'}, **ME), 'bossCap': dict({'preset': 'boss'}, **CAPLOOK),
    'p1': {'preset': 'girl'}, 'p2': {'preset': 'boy'}, 'p3': {'preset': 'dad'},
    'p1Boss': {'preset': 'girl', 'shirtDesign': 'suit', 'shirt': '#22252b', 'accent': '#e8352e', 'extras': ['glasses']},
    'p3Baby': {'preset': 'dad', 'shirt': '#ffb3d1', 'hat': 'bunny', 'hatColor': '#ffffff'},
    'mayor': {'preset': 'mayor'}, 'farmer': {'preset': 'farmer'},
    'farmMayor': {'preset': 'farmer', 'hat': 'top', 'hatColor': '#151515', 'shirtDesign': 'suit', 'shirt': '#e0a600', 'accent': '#c0182b'},
    'mayorFarm': {'preset': 'mayor', 'hat': 'cowboy', 'hatColor': '#8a5a2b', 'shirtDesign': 'overalls', 'shirt': '#c0392b'},
    'gma': {'preset': 'grandma', 'expr': 'happy'}, 'heroGran': dict({'preset': 'grandma'}, **ME),
    'gmaCap': dict({'preset': 'grandma'}, **CAPLOOK),
}

shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)

def swap(pairs, at):
    """pairs: list of (old, new, pos, face, expr_old, expr_new, base)"""
    c = {}
    for old, new, pos, face, eo, en, base in pairs:
        c[old] = {'at': pos, 'face': face, 'expr': eo, 'base': base, 'do': [{'do': 'vanish', 'at': at}]}
        c[new] = {'at': pos, 'face': face, 'expr': en, 'base': base, 'hidden': True, 'do': [{'do': 'appear', 'at': at}]}
    return c
def poof(at, *who):
    fx = [{'sfx': 'poof', 'at': at}, {'flash': True, 'at': at}]
    for w in who: fx.append({'sparkle': w, 'at': at})
    return fx
def chair(pos, yaw=0, **kw):
    x, y, z = pos; d = {'type': 'chair', 'at': [x, y, z - 0.25], 'yaw': yaw}; d.update(kw); return d

A, B = [-0.9, 0, 2.7], [0.9, 0, 2.7]
# ---------------- ACT 1: rule
shot('classroom', ['In this town,', 'if you sit in', "*someone else's* chair..."],
     {'heroI': {'at': A, 'face': 'front', 'expr': 'smirk', 'base': 'sit'}, 'tch': {'at': B, 'face': 'left', 'expr': 'shock'}},
     {'on': [0, 1.2, 2.7], 'shot': 'full', 'move': 'push'}, [{'icon': 'exclaim', 'on': 'tch', 'at': "someone else's", 'dur': 0.8}],
     props=[chair(A)], setOpts={'board': 'SEATING\nPLAN'})
shot('classroom', ['you *become them.*'],
     swap([('heroI', 'heroTch', A, 'front', 'smirk', 'shock', 'sit'), ('tch', 'tchCap', B, 'left', 'shock', 'shock', None)], 'become them.'),
     {'on': [0, 1.2, 2.7], 'shot': 'full', 'move': 'push'}, poof('become them.', 'heroTch', 'tchCap'),
     props=[chair(A)], setOpts={'board': 'SEATING\nPLAN'})
shot('classroom', ['Their clothes.', 'Their job.', '*Everything.*'],
     {'heroTch': {'at': [0, 0, 1.8], 'face': 'front', 'expr': 'surprised', 'do': [{'do': 'look', 'at': 0, 'dur': 2.0}]}},
     {'on': 'heroTch', 'shot': 'medium', 'move': 'push'}, [{'icon': 'question', 'on': 'heroTch', 'at': 'Everything.', 'dur': 0.8}], setOpts={'board': 'SEATING\nPLAN'})
shot('street', ['So in this town,', 'you *never*', "take a seat."],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'sus'}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'sign': {'text': 'RESERVED', 'icon': 'stop', 'slash': False}, 'at': 'never', 'until': 'end'}])
shot('street', ['But Captain Story', 'was tired', 'of being a *kid.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'evil', 'do': [{'do': 'think', 'at': 0, 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'bulb': 'hero', 'at': 'kid.'}])
# ---------------- ACT 2: swaps
shot('classroom', ['Monday,', 'he sat in', "the *teacher's* chair."],
     swap([('heroI', 'heroTch', A, 'front', 'evil', 'evil', 'sit'), ('tch', 'tchCap', B, 'left', 'blank', 'shock', None)], "teacher's"),
     {'on': [0, 1.2, 2.7], 'shot': 'full', 'move': 'push'}, poof("teacher's", 'heroTch', 'tchCap'), props=[chair(A)], setOpts={'board': 'MATH'})
shot('classroom', ['Homework:', 'pages *one*', 'to *one thousand.*'],
     {'heroTch': {'at': [0, 0, 2.4], 'face': 'front', 'expr': 'evil', 'do': [{'do': 'point', 'at': 'one thousand.', 'dur': 0.8}]}},
     {'on': 'heroTch', 'shot': 'full', 'move': 'push'}, [{'stamp': 'PAGE 1-1000', 'at': 'one thousand.'}], setOpts={'board': 'HOMEWORK\nPAGE 1-1000'})
shot('classroom', ['For the', '*teacher.*'],
     {'tchCap': {'at': [0, 0, 1.8], 'face': 'front', 'expr': 'cry', 'hold': 'paper', 'do': [{'do': 'cry', 'at': 'teacher.', 'dur': 1.4}]}},
     {'on': 'tchCap', 'shot': 'medium', 'move': 'push'}, [{'icon': 'sweat', 'on': 'tchCap', 'at': 'teacher.', 'dur': 0.8}], setOpts={'board': 'HOMEWORK\nPAGE 1-1000'})
shot('clinic', ['Tuesday.', 'The dentist.', '"*Open wide.*"'],
     {'den': {'spot': 'doctor', 'expr': 'evil', 'do': [{'do': 'point', 'at': 'Open wide.', 'dur': 0.8}]}, 'heroI': {'spot': 'chair', 'expr': 'scared'}},
     {'on': ['den', 'heroI'], 'shot': 'full', 'move': 'push'}, [{'icon': 'sweat', 'on': 'heroI', 'at': 'Open wide.', 'dur': 0.8}])
shot('clinic', ['Captain', 'jumped onto', "the *dentist's* stool."],
     {'heroI': {'spot': 'chair', 'expr': 'evil', 'do': [{'do': 'vanish', 'at': "dentist's"}]},
      'denCap': {'spot': 'chair', 'expr': 'shock', 'hidden': True, 'do': [{'do': 'appear', 'at': "dentist's"}]},
      'den': {'spot': 'doctor', 'expr': 'blank', 'do': [{'do': 'vanish', 'at': "dentist's"}]},
      'heroDen': {'spot': 'doctor', 'expr': 'evil', 'hidden': True, 'do': [{'do': 'appear', 'at': "dentist's"}]}},
     {'on': ['den', 'heroI'], 'shot': 'full', 'move': 'push'}, poof("dentist's", 'heroDen', 'denCap'))
shot('clinic', ['Now', 'the dentist', 'got a *lollipop.*'],
     {'denCap': {'spot': 'chair', 'expr': 'cry'}, 'heroDen': {'spot': 'doctor', 'expr': 'happy', 'do': [{'do': 'point', 'at': 'lollipop.', 'dur': 0.8}]}},
     {'on': ['denCap', 'heroDen'], 'shot': 'full', 'move': 'push'}, [{'icon': 'heart', 'on': 'heroDen', 'at': 'lollipop.', 'dur': 1.0}])
shot('office', ['Wednesday,', "the *boss's*", 'chair.'],
     swap([('heroI', 'heroBoss', A, 'front', 'evil', 'cool', 'sit'), ('boss', 'bossCap', B, 'left', 'angry', 'shock', None)], "boss's"),
     {'on': [0, 1.2, 2.7], 'shot': 'full', 'move': 'push'}, poof("boss's", 'heroBoss', 'bossCap'), props=[chair(A)])
shot('office', ['Day off', 'for', '*everyone.*'],
     {'heroBoss': {'at': [0, 0, 1.6], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'cheer', 'at': 'everyone.', 'dur': 1.0}]}},
     {'on': 'heroBoss', 'shot': 'medium', 'angle': 'low', 'move': 'push'}, [{'stamp': 'DAY OFF', 'at': 'everyone.'}, {'sfx': 'applause', 'at': 'everyone.+0.3'}])
shot('living_room', ['The boss', 'played games', '*all day.*'],
     {'bossCap': {'spot': 'sofa', 'expr': 'laugh', 'hold': 'phone'}},
     {'on': 'bossCap', 'shot': 'medium', 'move': 'push'}, [{'icon': 'star', 'on': 'bossCap', 'at': 'all day.', 'dur': 1.0}])
# ---------------- ACT 3: chaos
shot('plaza', ['Then came', 'a birthday party.', 'With *musical chairs.*'],
     {'p1': {'at': [-1.4, 0, 8.6], 'face': 'right', 'expr': 'happy', 'do': [{'do': 'dance', 'at': 0, 'dur': 2.6}]},
      'p2': {'at': [0, 0, 8.6], 'face': 'right', 'expr': 'happy', 'do': [{'do': 'dance', 'at': 0, 'dur': 2.6}]},
      'p3': {'at': [1.4, 0, 8.6], 'face': 'right', 'expr': 'happy', 'do': [{'do': 'dance', 'at': 0, 'dur': 2.6}]}},
     {'on': [0, 1.4, 8.6], 'shot': 'wide', 'move': 'push'}, [{'icon': 'note', 'pos': [0.5, 0.25], 'at': 'musical chairs.', 'dur': 1.2}],
     props=[{'type': 'balloon', 'at': [-2.4, 0, 7.6]}, {'type': 'balloon', 'at': [2.4, 0, 7.6], 'color': '#2b9bd8'}, {'type': 'cake', 'at': [0, 0, 7.2], 'scale': 0.8}])
shot('plaza', ['The music', '*stopped.*'],
     swap([('p1', 'p1Boss', [-1.4, 0, 8.6], 'front', 'happy', 'shock', 'sit'), ('p3', 'p3Baby', [1.4, 0, 8.6], 'front', 'happy', 'cry', 'sit')], 'stopped.'),
     {'on': [0, 1.2, 8.6], 'shot': 'wide', 'move': 'push'}, poof('stopped.', 'p1Boss', 'p3Baby'),
     props=[chair([-1.4, 0, 8.6]), chair([1.4, 0, 8.6])])
shot('plaza', ['Kids', 'became *bosses.*', 'Dads became *babies.*'],
     {'p1Boss': {'at': [-1.0, 0, 8.6], 'face': 'front', 'expr': 'cool'}, 'p3Baby': {'at': [1.0, 0, 8.6], 'face': 'front', 'expr': 'cry', 'do': [{'do': 'cry', 'at': 'babies.', 'dur': 1.2}]}},
     {'on': ['p1Boss', 'p3Baby'], 'shot': 'full', 'move': 'push'}, [{'icon': 'dollar', 'on': 'p1Boss', 'at': 'bosses.', 'dur': 0.8}, {'icon': 'sweat', 'on': 'p3Baby', 'at': 'babies.', 'dur': 0.8}])
shot('farm', ['The mayor', 'sat on', 'a *hay bale.*'],
     {'mayorFarm': {'spot': 'center', 'face': 'front', 'expr': 'shock', 'base': 'sit'}},
     {'on': 'mayorFarm', 'shot': 'full', 'move': 'push'}, poof('mayor', 'mayorFarm'))
shot('plaza', ['So now the farmer', 'runs the town.', '*Pizza every day.*'],
     {'farmMayor': {'spot': 'podium', 'expr': 'happy', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'Pizza every day.', 'times': 2}]}},
     {'on': 'farmMayor', 'shot': 'medium', 'move': 'push'}, [{'stamp': 'PIZZA LAW', 'at': 'Pizza every day.'}, {'sfx': 'applause', 'at': 'Pizza every day.+0.3'}],
     setOpts={'stage': True})
# ---------------- ACT 4: grandma
G = [-0.8, 0, 2.0]
shot('living_room', ['But one chair', 'nobody touched.', "*Grandma's.*"],
     {'gma': {'at': [0.9, 0, 2.0], 'face': 'left', 'expr': 'happy'}},
     {'on': [-0.2, 1.2, 2.0], 'shot': 'wide', 'move': 'push'}, [{'sfx': 'riser', 'at': 0}, {'glint': 'gma', 'at': "Grandma's."}],
     props=[chair(G)])
shot('living_room', ['Captain', 'sat down.'],
     swap([('heroI', 'heroGran', G, 'front', 'smirk', 'shock', 'sit'), ('gma', 'gmaCap', [0.9, 0, 2.0], 'left', 'surprised', 'cool', None)], 'sat down.'),
     {'on': [0, 1.3, 2.0], 'shot': 'full', 'move': 'push'}, poof('sat down.', 'heroGran', 'gmaCap'), props=[chair(G)], hold=0.5)
shot('classroom', ['Grandma', 'went to school', 'as Captain.'],
     {'gmaCap': {'at': [0, 0, 1.8], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'salute', 'at': 'as Captain.', 'dur': 0.8}]}},
     {'on': 'gmaCap', 'shot': 'medium', 'move': 'push'}, [{'stamp': 'A+', 'at': 'as Captain.'}], setOpts={'board': 'TEST\nGRADE: A+'})
shot('living_room', ['Captain', 'went to', '*bingo night.*'],
     {'heroGran': {'spot': 'sofa', 'expr': 'blank', 'hold': 'paper'}},
     {'on': 'heroGran', 'shot': 'medium', 'move': 'push'}, [{'title': 'BINGO NIGHT', 'style': 'banner', 'at': 'bingo night.', 'dur': 1.4}], mood='night')
shot('living_room', ['He won.', '*Two hundred*', 'times.'],
     {'heroGran': {'spot': 'center', 'face': 'front', 'expr': 'proud', 'hold': 'trophy', 'do': [{'do': 'cheer', 'at': 'He won.', 'dur': 1.0}]}},
     {'on': 'heroGran', 'shot': 'medium', 'move': 'push'}, [{'stamp': 'x 200', 'at': 'Two hundred'}, {'sfx': 'applause', 'at': 'He won.'}], mood='night')
# ---------------- ACT 5: button
shot('plaza', ['That was', 'three', 'years ago.'], {}, {'on': [0, 1.6, 8], 'shot': 'wide', 'move': 'static'},
     [{'title': '3 YEARS LATER', 'at': 0, 'dur': 2.2}], mood='sunset')
shot('street', ['Grandma', 'is in', '*college.*'],
     {'gmaCap': {'at': [0, 0, 5.0], 'face': 'front', 'expr': 'cool', 'hold': 'book'}},
     {'on': 'gmaCap', 'shot': 'full', 'move': 'push'}, [{'icon': 'star', 'on': 'gmaCap', 'at': 'college.', 'dur': 1.0}])
shot('living_room', ['And Captain', 'never wants', 'his chair *back.*'],
     {'heroGran': {'at': G, 'face': 'front', 'expr': 'happy', 'base': 'sit'}},
     {'on': 'heroGran', 'shot': 'medium', 'move': 'push'}, [{'glint': 'heroGran', 'at': 'back.'}], props=[chair(G)], hold=0.8, out='fade')

story = {'title': 'Chair Town',
         'logline': "In a town where sitting in someone's chair turns you into them, Captain becomes teacher, dentist and boss until he sits in grandma's chair.",
         'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
json.dump(story, open(OUT, 'w'))
print(len(shots), 'shots')
