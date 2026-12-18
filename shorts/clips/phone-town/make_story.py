import json, base64, sys
# Phone Town: in this town, every time you check your phone, you get one year older.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()

VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
S = 0.4
ADULT = dict(VY, beard='#3b2716')
OLD = dict(VY, beard='#e8e8e8')
cast = {
    'hero': dict(VY, scale=S), 'heroA': dict(ADULT, scale=S), 'heroAI': dict(ADULT), 'heroO': dict(OLD),
    'sp1': {'preset': 'girl', 'scale': S}, 'sp2': {'preset': 'dad', 'scale': S}, 'spG': {'preset': 'grandpa', 'scale': S},
    'p1': {'preset': 'girl'}, 'p2': {'preset': 'boy'}, 'p3': {'preset': 'dad'}, 'gp': {'preset': 'grandpa'},
    'gp2': {'preset': 'grandpa', 'shirt': '#e8352e'}, 'gm2': {'preset': 'grandma', 'shirt': '#2b9bd8'},
    'mayor': {'preset': 'mayor'}, 'mayorO': {'preset': 'mayor', 'beard': '#e8e8e8'},
    'gma': {'preset': 'grandma', 'expr': 'happy'}, 'gmaB': {'preset': 'grandma', 'beard': '#e8e8e8', 'expr': 'happy'},
}

shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)

def poof(a, b, pos, at, ea='blank', eb='shock', face='front', ha='phone', hb='phone'):
    """swap actor a for b at time `at`"""
    A = {'at': pos, 'face': face, 'expr': ea, 'do': [{'do': 'vanish', 'at': at}]}
    B = {'at': pos, 'face': face, 'expr': eb, 'hidden': True, 'do': [{'do': 'appear', 'at': at}]}
    if ha: A['hold'] = ha
    if hb: B['hold'] = hb
    return {a: A, b: B}
def puff(at, who):
    return [{'sfx': 'pop', 'at': at}, {'sparkle': who, 'at': at}, {'shake': 0.08, 'at': at}]

NOPHONE = {'sign': {'text': 'NO\nPHONES', 'icon': 'phone', 'slash': True}, 'until': 'end'}
STREET3 = {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}
H = [0, .3, 6.0]
# ---------------- ACT 1: rule
shot('street', ['In this town,', 'every time you', '*check your phone...*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'happy', 'hold': 'phone', 'do': [{'do': 'look', 'at': 'check your phone...', 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'icon': 'phone', 'on': 'hero', 'at': 'check your phone...', 'dur': 1.0}])
shot('street', ['you get', 'one year', '*older.*'],
     poof('sp2', 'spG', H, 'older.', ea='happy'),
     {'on': 'spG', 'shot': 'medium', 'move': 'push'}, puff('older.', 'spG'))
shot('plaza', ['Teenagers', 'look like', '*grandpas.*'],
     {'gp': {'at': [-1.2, 0, 8.4], 'face': 'front', 'expr': 'happy', 'hold': 'phone'},
      'gp2': {'at': [1.2, 0, 8.4], 'face': 'front', 'expr': 'cool', 'hold': 'phone', 'do': [{'do': 'dance', 'at': 'grandpas.', 'dur': 1.4}]}},
     {'on': ['gp', 'gp2'], 'shot': 'full', 'move': 'push'}, [{'icon': 'question', 'pos': [0.5, 0.25], 'at': 'grandpas.', 'dur': 0.9}])
shot('street', ['So nobody', 'owns', 'a *phone.*'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'scared'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'sus'},
      'hero': {'at': [0, .3, 5.6], 'face': 'front', 'expr': 'smirk'}},
     STREET3, [dict(NOPHONE, at='phone.')])
shot('street', ['But Captain Story', 'wanted to be', 'a *grown-up.*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'evil', 'do': [{'do': 'think', 'at': 0, 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'bulb': 'hero', 'at': 'grown-up.'}])
# ---------------- ACT 2: abuse
shot('street', ['He checked', 'his phone...', '*ten times.*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'evil', 'hold': 'phone', 'do': [{'do': 'look', 'at': 'his phone...', 'dur': 1.6}]}},
     {'on': 'hero', 'shot': 'close', 'move': 'zoom-in'},
     [{'icon': 'phone', 'on': 'hero', 'at': 'his phone...', 'dur': 0.6}, {'icon': 'phone', 'on': 'hero', 'at': 'ten times.', 'dur': 0.8}, {'punch': 0.15, 'at': 'ten times.'}])
shot('street', ['*Poof.*', 'Grown-up', 'Captain.'],
     poof('hero', 'heroA', H, 'Poof.', ea='evil', eb='cool', hb=None),
     {'on': 'heroA', 'shot': 'medium', 'move': 'push'}, puff('Poof.', 'heroA') + [{'glint': 'heroA', 'at': 'Captain.'}])
shot('living_room', ['No more', '*bedtime.*'],
     {'heroAI': {'spot': 'sofa', 'expr': 'happy', 'hold': 'phone', 'do': [{'do': 'cheer', 'at': 'bedtime.', 'dur': 0.8}]}},
     {'on': 'heroAI', 'shot': 'medium', 'move': 'push'}, [{'icon': 'clock', 'on': 'heroAI', 'at': 'bedtime.', 'dur': 1.0}], mood='night')
shot('street', ['He bought', 'a *car.*'],
     {'heroA': {'at': [-0.5, .3, 6.0], 'face': 'front', 'expr': 'proud', 'do': [{'do': 'point', 'at': 'car.', 'dur': 0.8, 'dir': 'right'}]}},
     {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}, [{'sparkle': 'heroA', 'at': 'car.'}],
     props=[{'type': 'car', 'at': [0.7, .3, 5.8], 'scale': 0.4, 'yaw': 90}])
shot('classroom', ['He even', 'became', 'the *teacher.*'],
     {'heroAI': {'spot': 'teacher', 'expr': 'cool', 'do': [{'do': 'point', 'at': 'teacher.', 'dur': 0.8}]}},
     {'on': 'heroAI', 'shot': 'full', 'move': 'push'}, [{'punch': 0.12, 'at': 'teacher.'}], setOpts={'board': 'NO\nHOMEWORK'})
shot('classroom', ['Homework', '*banned.*'],
     {'heroAI': {'spot': 'teacher', 'expr': 'happy', 'do': [{'do': 'cheer', 'at': 'banned.', 'dur': 0.8}]}},
     {'on': 'heroAI', 'shot': 'medium', 'move': 'push'}, [{'stamp': 'BANNED!', 'at': 'banned.'}], setOpts={'board': 'NO\nHOMEWORK'})
# ---------------- ACT 3: business
shot('street', ['Then he', 'started', 'a *business.*'],
     {'heroA': {'at': H, 'face': 'front', 'expr': 'proud', 'do': [{'do': 'salute', 'at': 'business.', 'dur': 0.8}]}},
     {'on': 'heroA', 'shot': 'medium', 'move': 'push'}, [{'sign': {'text': 'AGE\nSHOP', 'icon': 'clock', 'slash': False}, 'at': 'business.', 'until': 'end'}])
shot('plaza', ['Too young', 'to drive?'],
     {'p2': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'sad', 'do': [{'do': 'shrug', 'at': 'drive?', 'dur': 0.8}]}},
     {'on': 'p2', 'shot': 'full', 'move': 'push'}, [{'icon': 'sweat', 'on': 'p2', 'at': 'drive?', 'dur': 0.8}])
shot('plaza', ['Check one phone.', '*Poof.*', 'Old enough.'],
     poof('p2', 'p3', [0, 0, 8.4], 'Poof.', ea='nervous', eb='happy'),
     {'on': [0, 1.5, 8.4], 'shot': 'full', 'move': 'push'}, puff('Poof.', 'p3') + [{'icon': 'check', 'on': 'p3', 'at': 'Old enough.', 'dur': 0.9}])
shot('street', ['He was', 'the *richest*', 'grown-up in town.'],
     {'heroA': {'at': H, 'face': 'front', 'expr': 'cool', 'do': [{'do': 'flex', 'at': 'richest', 'dur': 1.0}]}},
     {'on': 'heroA', 'shot': 'medium', 'angle': 'low', 'move': 'push'}, [{'icon': 'dollar', 'on': 'heroA', 'at': 'richest', 'dur': 1.2}],
     props=[{'type': 'money', 'at': [0.5, 0.3, 6.4], 'scale': 0.5}])
# ---------------- ACT 4: turn
shot('plaza', ['Then', 'a new game', '*came out.*'],
     {'p1': {'at': [-1.2, 0, 8.4], 'face': 'front', 'expr': 'love', 'hold': 'phone'}, 'p2': {'at': [1.2, 0, 8.4], 'face': 'front', 'expr': 'love', 'hold': 'phone'}},
     {'on': ['p1', 'p2'], 'shot': 'full', 'move': 'push'}, [{'icon': 'star', 'pos': [0.5, 0.25], 'at': 'came out.', 'dur': 1.0}])
shot('plaza', ['Everyone', 'played it', '*all night.*'],
     {'p1': {'at': [-1.2, 0, 8.4], 'face': 'front', 'expr': 'blank', 'hold': 'phone', 'do': [{'do': 'look', 'at': 0, 'dur': 2.0}]},
      'p2': {'at': [1.2, 0, 8.4], 'face': 'front', 'expr': 'blank', 'hold': 'phone', 'do': [{'do': 'look', 'at': 0, 'dur': 2.0}]}},
     {'on': ['p1', 'p2'], 'shot': 'full', 'move': 'push'}, [{'icon': 'phone', 'on': 'p1', 'at': 'played it', 'dur': 0.8}, {'icon': 'phone', 'on': 'p2', 'at': 'all night.', 'dur': 0.8}], mood='night')
shot('plaza', ['Even', '*Captain.*'],
     {'heroAI': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'blank', 'hold': 'phone', 'do': [{'do': 'look', 'at': 0, 'dur': 1.6}]}},
     {'on': 'heroAI', 'shot': 'medium', 'move': 'push'}, [{'icon': 'phone', 'on': 'heroAI', 'at': 'Captain.', 'dur': 0.8}], mood='night')
shot('plaza', ['By morning,', 'the whole town', 'was *ninety.*'],
     {'gm2': {'at': [-1.2, 0, 8.4], 'face': 'front', 'expr': 'shock', 'hold': 'phone'}, 'gp2': {'at': [1.2, 0, 8.4], 'face': 'front', 'expr': 'shock', 'hold': 'phone'},
      'heroO': {'at': [0, 0, 8.8], 'face': 'front', 'expr': 'shock', 'hold': 'phone'}},
     {'on': ['gm2', 'gp2'], 'shot': 'full', 'move': 'push'}, [{'shake': 0.12, 'at': 'ninety.'}, {'sfx': 'boing', 'at': 'ninety.'}])
shot('plaza', ['Nobody', 'could read', 'the *screen.*'],
     {'gp': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'sus', 'hold': 'phone', 'do': [{'do': 'look', 'at': 0, 'dur': 2.0}]}},
     {'on': 'gp', 'shot': 'medium', 'move': 'push'}, [{'icon': 'question', 'on': 'gp', 'at': 'screen.', 'dur': 1.0}])
shot('plaza', ['The mayor', 'turned', '*one hundred.*'],
     poof('mayor', 'mayorO', [0, 0, 8.4], 'one hundred.', ea='happy', eb='furious', ha='phone', hb='phone'),
     {'on': [0, 1.5, 8.4], 'shot': 'full', 'move': 'push'}, puff('one hundred.', 'mayorO'))
# ---------------- ACT 5: law
shot('plaza', ['He made', 'a', '*new law.*'],
     {'mayorO': {'spot': 'podium', 'expr': 'furious', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'new law.', 'times': 2}]}},
     {'on': 'mayorO', 'shot': 'medium', 'move': 'push'}, setOpts={'stage': True})
shot('plaza', ['No.', 'More.', '*Phones.*'],
     {'mayorO': {'spot': 'podium', 'expr': 'angry', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'No.'}, {'do': 'slam', 'at': 'More.'}, {'do': 'slam', 'at': 'Phones.'}]}},
     {'on': 'mayorO', 'shot': 'medium', 'move': 'push'}, [dict(NOPHONE, at='Phones.')], setOpts={'stage': True})
shot('street', ['Everyone', 'read', '*books* again.'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'sad', 'hold': 'book'}, 'spG': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'sad', 'hold': 'book'}},
     STREET3, [dict(NOPHONE, at=0, instant=True)])
shot('street', ["Captain's", 'business', 'was *over.*'],
     {'heroA': {'at': H, 'face': 'front', 'expr': 'sad', 'do': [{'do': 'shrug', 'at': 'over.', 'dur': 0.8}]}},
     {'on': 'heroA', 'shot': 'medium', 'move': 'pull'}, [{'sfx': 'boop', 'at': 'over.'}], mood='sunset')
# ---------------- ACT 6: grandma
shot('living_room', ['Then grandma', 'found', 'his *phone.*'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'surprised', 'hold': 'phone'}},
     {'on': 'gma', 'shot': 'full', 'move': 'push'}, [{'icon': 'exclaim', 'on': 'gma', 'at': 'phone.', 'dur': 0.8}])
shot('living_room', ['She checked', 'the weather...', '*a hundred times.*'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'happy', 'hold': 'phone', 'do': [{'do': 'look', 'at': 0, 'dur': 2.4}]}},
     {'on': 'gma', 'shot': 'medium', 'move': 'zoom-in'},
     [{'icon': 'phone', 'on': 'gma', 'at': 'the weather...', 'dur': 0.6}, {'icon': 'phone', 'on': 'gma', 'at': 'a hundred times.', 'dur': 0.8}, {'sfx': 'riser', 'at': 0}])
shot('living_room', ['*Poof.*'],
     poof('gma', 'gmaB', [0, 0, 1.0], 'Poof.', ea='happy', eb='surprised'),
     {'on': [0, 1.5, 1.0], 'shot': 'full', 'move': 'zoom-out'}, puff('Poof.', 'gmaB') + [{'flash': True, 'at': 'Poof.'}], hold=0.6)
shot('living_room', ['Now', 'she has', 'a *beard.*'],
     {'gmaB': {'at': [0, 0, 1.0], 'face': 'front', 'expr': 'proud', 'hold': 'phone', 'do': [{'do': 'flex', 'at': 'beard.', 'dur': 1.0}]}},
     {'on': 'gmaB', 'shot': 'medium', 'move': 'push'}, [{'sparkle': 'gmaB', 'at': 'beard.'}])
# ---------------- ACT 7: button
shot('plaza', ['That was', 'three', 'years ago.'], {}, {'on': [0, 1.6, 8], 'shot': 'wide', 'move': 'static'},
     [{'title': '3 YEARS LATER', 'at': 0, 'dur': 2.2}], mood='sunset')
shot('living_room', ['Grandma', 'is two hundred.', '*Still* checking the weather.'],
     {'gmaB': {'spot': 'sofa', 'expr': 'happy', 'hold': 'phone'}},
     {'on': 'gmaB', 'shot': 'medium', 'move': 'push'}, [{'icon': 'phone', 'on': 'gmaB', 'at': 'Still', 'dur': 1.0}])
shot('living_room', ['And Captain?', 'Still waiting', 'for the *update.*'],
     {'heroO': {'spot': 'center', 'face': 'front', 'expr': 'blank', 'hold': 'phone', 'do': [{'do': 'look', 'at': 0, 'dur': 2.0}]}},
     {'on': 'heroO', 'shot': 'medium', 'move': 'push'}, [{'icon': 'clock', 'on': 'heroO', 'at': 'update.', 'dur': 1.2}, {'glint': 'heroO', 'at': 'update.'}],
     hold=0.8, out='fade')

story = {'title': 'Phone Town',
         'logline': 'In a town where checking your phone makes you a year older, Captain sells ages until grandma checks the weather.',
         'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
json.dump(story, open(OUT, 'w'))
print(len(shots), 'shots')
