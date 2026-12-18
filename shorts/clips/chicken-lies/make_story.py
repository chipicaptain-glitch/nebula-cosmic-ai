import json, base64, sys
# Chicken Lies: in this town, every lie makes a chicken pop out of the ground.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()

VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
SWEATER = dict(VY, shirt='#d23a3a', shirtDesign='heart', accent='#ffffff')
S = 0.4
cast = {
    'hero': dict(VY, scale=S), 'heroI': dict(VY), 'heroX': SWEATER,
    'cust': {'preset': 'dad', 'scale': S}, 'p1': {'preset': 'girl', 'scale': S}, 'p2': {'preset': 'boy', 'scale': S},
    'tch': {'preset': 'teacher'}, 'mom': {'preset': 'mom'}, 'dent': {'preset': 'dentist'},
    'mayor': {'preset': 'mayor', 'expr': 'smirk'}, 'gma': {'preset': 'grandma', 'expr': 'happy'},
    'chef': {'preset': 'chef'}, 'gpa': {'preset': 'grandpa'},
}

shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)

def chick(x, z, at=None, s=1.0, yaw=0, y=0):
    """a chicken; with `at` it pops up out of the ground at that time"""
    if at is None:
        return {'type': 'chicken', 'at': [x, y, z], 'yaw': yaw, 'scale': s}
    return {'type': 'chicken', 'at': [x, y - 3 * s, z], 'yaw': yaw, 'scale': s,
            'move': {'to': [x, y, z], 'at': at, 'dur': 0.14}}

def pop(at, who=None):
    f = [{'sfx': 'boing', 'at': at}, {'punch': 0.14, 'at': at}]
    if who: f.append({'say': 'BAWK!', 'on': who, 'at': at, 'dur': 0.8})
    return f

def flock(n, x0, x1, z0, z1, s=1.0, seed=3):
    import random
    r = random.Random(seed)
    return [chick(r.uniform(x0, x1), r.uniform(z0, z1), s=s, yaw=r.uniform(-90, 90)) for _ in range(n)]

TB = 'SPELLING TEST\n1. chicken'
# ---------------- ACT 1: the rule
shot('street', ['In this town,', 'if you tell', 'a *lie...*'],
     {'hero': {'at': [0, .3, 4.4], 'do': [{'do': 'walk', 'at': 0, 'to': [0, .3, 6.4], 'dur': 1.2}, {'expr': 'smirk', 'at': 'a lie...'}]}},
     {'on': 'hero', 'shot': 'full', 'move': 'push'},
     [{'punch': 0.16, 'at': 'a lie...'}])
shot('street', ['a *chicken*', 'pops out', 'of the ground.'],
     {'p1': {'at': [-1.0, .3, 6.2], 'face': 'p2', 'expr': 'smile', 'do': [{'do': 'talk', 'at': 0, 'dur': 0.6}, {'expr': 'shock', 'at': 'chicken'}]},
      'p2': {'at': [1.0, .3, 6.2], 'face': 'p1', 'expr': 'surprised'}},
     {'on': [0, 2.1, 6.2], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]},
     [{'say': 'I love your\nhaircut!', 'on': 'p1', 'at': 0, 'dur': 0.9}] + pop('chicken'),
     props=[chick(0, 6.6, 'chicken', 0.45)])
shot('street', ['Every.', 'Single.', '*Time.*'],
     {'p1': {'at': [-1.0, .3, 6.2], 'face': 'front', 'expr': 'cringe'}, 'p2': {'at': [1.0, .3, 6.2], 'face': 'front', 'expr': 'sus'}},
     {'on': [0, 2.1, 6.2], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]},
     pop('#0') + pop('#1') + pop('#2'),
     props=[chick(0, 6.6, s=0.45), chick(-0.5, 6.9, '#0', 0.45), chick(0.5, 7.0, '#1', 0.45), chick(0.1, 7.3, '#2', 0.45)])
shot('street', ['So nobody', 'lies.', '*Ever.*'],
     {'p1': {'at': [-1.5, .3, 6.0], 'face': 'front'}, 'p2': {'at': [1.5, .3, 6.0], 'face': 'front'},
      'hero': {'at': [0, .3, 5.4], 'face': 'front', 'expr': 'smirk'}},
     {'on': 'hero', 'shot': 'wide', 'angle': 'high', 'move': 'push'},
     [{'sign': {'text': 'NO\nLYING', 'icon': 'stop', 'slash': False}, 'at': 'Ever.', 'until': 'end'}])
shot('street', ['But Captain Story', 'found a', '*business plan.*'],
     {'hero': {'at': [0, .3, 6.2], 'face': 15, 'expr': 'surprised',
               'do': [{'expr': 'smirk', 'at': 'found a'}, {'do': 'point', 'dir': 'up', 'at': 'found a', 'dur': 0.9}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push', 'look': [0, 0.2, 0]},
     [{'bulb': 'hero', 'at': 'found a'}, {'icon': 'dollar', 'on': 'hero', 'at': 'business plan.', 'dur': 1.2}, {'punch': 0.15, 'at': 'business plan.'}])

# ---------------- ACT 2: the exploit
TP = [2.8, 0, 2.6]
shot('classroom', ['Monday.', '"Did you do', 'your *homework?*"'],
     {'heroI': {'spot': 'desk2', 'expr': 'blank'}, 's1': {'spot': 'desk1'}, 's3': {'spot': 'desk3'},
      'tch': {'at': TP, 'face': 'heroI', 'expr': 'sus', 'do': [{'do': 'talk', 'at': 'Did you do', 'dur': 1.0}]}},
     {'on': ['heroI', 'tch'], 'shot': 'full', 'from': 'front-left', 'move': 'push'},
     [{'icon': 'question', 'on': 'tch', 'at': 'your homework?', 'dur': 1.0}], setOpts={'board': TB})
shot('classroom', ['"*Yes.*"'],
     {'heroI': {'spot': 'desk2', 'expr': 'cool', 'do': [{'do': 'nod', 'at': 0, 'dur': 0.5}]}},
     {'on': 'heroI', 'shot': 'medium', 'from': 'front-right', 'move': 'push'},
     [{'say': 'Yes.', 'on': 'heroI', 'at': 0, 'dur': 0.8}, {'glint': 'heroI', 'at': 0.3}], setOpts={'board': TB})
shot('classroom', ['*BAWK.*', 'One chicken.'],
     {'heroI': {'spot': 'desk2', 'expr': 'smirk'}, 's1': {'spot': 'desk1', 'expr': 'shock'}, 's3': {'spot': 'desk3', 'expr': 'laugh'}},
     {'on': 'heroI', 'shot': 'full', 'from': 'front-right', 'move': 'push'},
     pop('BAWK.') + [{'stamp': '+1 CHICKEN', 'at': 'One chicken.'}],
     setOpts={'board': TB}, props=[chick(-0.2, 3.9, 'BAWK.', 1.1, -20)])
MP = [1.5, 0, 1.5]
shot('living_room', ['Tuesday.', '"Did you clean', 'your *room?*"'],
     {'heroI': {'spot': 'sofa', 'expr': 'blank', 'hold': 'phone'},
      'mom': {'at': MP, 'face': 'heroI', 'expr': 'angry', 'do': [{'do': 'point', 'dir': 'left', 'at': 'Did you clean', 'dur': 1}]}},
     {'on': ['heroI', 'mom'], 'shot': 'full', 'from': 'front-right', 'move': 'push'},
     [{'icon': 'anger', 'on': 'mom', 'at': 'your room?', 'dur': 1.0}])
shot('living_room', ['"Spotless."', '*BAWK.*', '*BAWK.*'],
     {'heroI': {'spot': 'sofa', 'expr': 'cool', 'hold': 'phone'}},
     {'on': 'heroI', 'shot': 'full', 'from': 'front-right', 'move': 'push'},
     [{'say': 'Spotless.', 'on': 'heroI', 'at': 0, 'dur': 0.8}] + pop('#1') + pop('#2'),
     props=[chick(-3.4, 0.9, '#1', 1.1, 60), chick(-3.2, -1.8, '#2', 1.1, 80)])
shot('clinic', ['Wednesday.', '"Do you', '*floss?*"'],
     {'heroI': {'spot': 'chair', 'expr': 'nervous'},
      'dent': {'spot': 'doctor', 'face': 'heroI', 'expr': 'sus', 'do': [{'do': 'talk', 'at': 'Do you', 'dur': 1}]}},
     {'on': ['heroI', 'dent'], 'shot': 'full', 'move': 'push'},
     [{'icon': 'sweat', 'on': 'heroI', 'at': 'floss?', 'dur': 1.0}])
shot('clinic', ['"Twice a day."', '*BAWK. BAWK. BAWK.*'],
     {'heroI': {'spot': 'chair', 'expr': 'grin'}},
     {'on': 'heroI', 'shot': 'full', 'move': 'push'},
     [{'say': 'Twice a day.', 'on': 'heroI', 'at': 0, 'dur': 0.9}] + pop('#1') + pop('#1+0.2') + pop('#1+0.4'),
     props=[chick(0.8, 0.0, '#1', 1.0, -30), chick(-1.4, 0.4, '#1+0.2', 1.0, 20), chick(0.0, 1.0, '#1+0.4', 1.0, -10)])
shot('plaza', ['Friday.', "\"Why weren't you", 'at *work?*"'],
     {'heroI': {'at': [-1.6, 0, 9], 'face': 'boss', 'expr': 'nervous'},
      'boss': {'preset': 'boss', 'at': [1.6, 0, 9], 'face': 'heroI', 'expr': 'angry', 'do': [{'do': 'talk', 'at': 0, 'dur': 1.2}]}},
     {'on': ['heroI', 'boss'], 'shot': 'full', 'move': 'push'},
     [{'icon': 'anger', 'on': 'boss', 'at': 'at work?', 'dur': 1.0}])
shot('plaza', ['"I was', '*very* sick."', '*BAWK.*'],
     {'heroI': {'at': [-1.6, 0, 9], 'face': 'boss', 'expr': 'sad', 'do': [{'expr': 'smirk', 'at': 'BAWK.'}]},
      'boss': {'preset': 'boss', 'at': [1.6, 0, 9], 'face': 'heroI', 'expr': 'sus', 'do': [{'expr': 'angry', 'at': 'BAWK.+0.1'}]}},
     {'on': ['heroI', 'boss'], 'shot': 'full', 'from': 'front-left', 'move': 'push'},
     [{'say': 'Very sick...', 'on': 'heroI', 'at': 0, 'dur': 1.0}] + pop('BAWK.'), props=[chick(0, 9.6, 'BAWK.', 1.1, 0)])
shot('street', ['Saturday,', 'he opened', 'a *shop.*'],
     {'hero': {'at': [-1.0, .3, 6.2], 'face': 'front', 'expr': 'proud', 'do': [{'do': 'show', 'at': 'a shop.', 'dur': 1}]}},
     {'on': [0, 2.1, 6.2], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]},
     [{'sign': {'text': 'FRESH\nCHICKENS', 'icon': 'dollar'}, 'at': 'a shop.', 'until': 'end'}],
     props=[chick(0.6, 6.5, s=0.45, yaw=-20), chick(1.1, 6.9, s=0.45, yaw=30), chick(0.3, 7.1, s=0.45)])
shot('street', ['Every lie', 'was *profit.*'],
     {'hero': {'at': [-1.0, .3, 6.2], 'face': 'cust', 'expr': 'smirk', 'do': [{'do': 'talk', 'at': 0, 'dur': 0.8}]},
      'cust': {'at': [1.0, .3, 6.2], 'face': 'hero', 'expr': 'happy', 'hold': 'money'}},
     {'on': [0, 2.1, 6.2], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]},
     [{'say': "I'm a\nmillionaire!", 'on': 'hero', 'at': 0, 'dur': 1.0}] + pop('profit.') + [{'icon': 'dollar', 'on': 'cust', 'at': 'profit.+0.2', 'dur': 1.0}],
     props=[chick(0.0, 6.7, 'profit.', 0.45)])
shot('street', ['He was', '*rich.*'],
     {'hero': {'at': [0, .3, 6.2], 'face': 'front', 'expr': 'cool', 'hold': 'money', 'do': [{'do': 'flex', 'at': 'rich.', 'dur': 1.2}]}},
     {'on': 'hero', 'shot': 'full', 'angle': 'low', 'move': 'orbit-right'},
     [{'sparkle': 'hero', 'at': 'rich.'}, {'glint': 'hero', 'at': 'rich.+0.3'}])

# ---------------- ACT 3: chickens everywhere
shot('street', ['But he', 'forgot', '*one thing.*'],
     {'hero': {'at': [0, .3, 6.2], 'face': 'front', 'expr': 'cool', 'do': [{'expr': 'surprised', 'at': 'one thing.'}]}},
     {'on': 'hero', 'shot': 'close', 'move': 'push', 'crash': {'at': 'one thing.', 'dur': 0.3, 'shot': 'extreme'}},
     [{'punch': 0.2, 'at': 'one thing.'}])
shot('street', ['Chickens', 'lay *eggs.*'],
     {'hero': {'at': [-1.0, .3, 6.2], 'face': 'front', 'expr': 'shock'}},
     {'on': [0, 2.1, 6.2], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]},
     [{'icon': 'exclaim', 'on': 'hero', 'at': 'lay eggs.', 'dur': 1.0}],
     props=flock(9, -0.4, 1.8, 6.0, 7.6, 0.45, 5))
shot('street', ['Eggs', 'become', '*chickens.*'], {},
     {'on': [0, 2.1, 6.2], 'shot': 'wide', 'angle': 'high', 'move': 'pull'},
     pop('chickens.'), props=flock(30, -4, 4, 4.5, 8.5, 0.45, 9))
shot('plaza', ['Soon', 'the town had', '*more chickens*', 'than people.'],
     {'a': {'preset': 'dad', 'at': [-2.5, 0, 9], 'expr': 'scared', 'do': [{'do': 'panic', 'at': 0, 'dur': 3}]},
      'b': {'preset': 'girl', 'at': [2.5, 0, 9], 'expr': 'shock', 'do': [{'do': 'panic', 'at': 0, 'dur': 3}]}},
     {'on': 'a', 'shot': 'wide', 'angle': 'high', 'move': 'push'},
     [{'shake': 0.08, 'at': 'more chickens'}], props=flock(40, -9, 9, 4, 12, 1.0, 11))
shot('plaza', ['People', '*panicked.*'],
     {'a': {'preset': 'dad', 'at': [-3, 0, 8.4], 'expr': 'scared', 'do': [{'do': 'panic', 'at': 0, 'dur': 2}]},
      'b': {'preset': 'girl', 'at': [0, 0, 9], 'expr': 'shock', 'do': [{'do': 'panic', 'at': 0, 'dur': 2}]},
      'c': {'preset': 'chef', 'at': [3, 0, 8.4], 'expr': 'scared', 'do': [{'do': 'panic', 'at': 0, 'dur': 2}]}},
     {'on': 'a', 'shot': 'full', 'move': 'push', 'whip': {'to': ['b', 'c'], 'at': 'panicked.-0.1', 'shot': 'medium'}},
     [{'shake': 0.08, 'at': 'panicked.'}], props=flock(14, -6, 6, 9.5, 11.5, 1.0, 13))
shot('street', ['Cars', 'stopped.', 'For *chickens.*'],
     {'hero': {'at': [-1.5, .3, 6.2], 'face': 'front', 'expr': 'nervous'}},
     {'on': [0, 2.1, 3.0], 'shot': 'wide', 'angle': 'high', 'move': 'track-right'},
     [{'icon': 'exclaim', 'pos': [0.5, 0.3], 'at': 'For chickens.', 'dur': 1.0}], props=flock(24, -6, 6, -1, 3, 0.45, 41))
shot('classroom', ['Schools', 'filled with', '*feathers.*'],
     {'s1': {'spot': 'desk1', 'expr': 'disgust'}, 's2': {'spot': 'desk2', 'expr': 'shock'}, 's3': {'spot': 'desk3', 'expr': 'scared'}},
     {'on': 's2', 'shot': 'wide', 'angle': 'high', 'move': 'push'},
     [{'icon': 'sweat', 'on': 's2', 'at': 'feathers.', 'dur': 1.0}], setOpts={'board': 'BAWK'}, props=flock(10, -4, 4, 3.6, 6.5, 1.0, 17))

# ---------------- ACT 4: the mayor
shot('plaza', ['So the mayor', 'made', 'a *new law.*'],
     {'mayor': {'spot': 'podium', 'hold': 'gavel', 'do': [{'do': 'slam', 'at': 'a new law.', 'times': 1}]}},
     {'on': 'mayor', 'shot': 'medium', 'angle': 'eye', 'from': 'front-right', 'move': 'push'},
     [{'shake': 0.12, 'at': 'a new law.+0.1'}], setOpts={'stage': True}, extras={'crowd': {'n': 20, 'rows': 3}})
shot('plaza', ['No.', 'More.', '*Lying.*'],
     {'mayor': {'spot': 'podium', 'hold': 'gavel', 'expr': 'angry', 'do': [{'do': 'slam', 'at': 0, 'times': 3}]}},
     {'on': 'mayor', 'shot': 'medium', 'from': 'front-left', 'move': 'push'},
     [{'punch': 0.12, 'at': '#0'}, {'punch': 0.12, 'at': '#1'}, {'punch': 0.2, 'at': '#2'},
      {'sign': {'text': 'NO\nLYING', 'icon': 'stop', 'slash': True}, 'at': 'Lying.', 'until': 'end'}], setOpts={'stage': True})
shot('plaza', ['Everyone', 'told the *truth.*'], {},
     {'on': 'crowd', 'shot': 'medium', 'move': 'track-right', 'amount': 0.6, 'angle': 'high'},
     [{'icon': 'check', 'pos': [0.5, 0.3], 'at': 'told the truth.', 'dur': 1.2}],
     extras={'crowd': {'n': 28, 'rows': 4, 'expr': 'strain', 'do': [{'do': 'tremble', 'at': 0}]}})
shot('street', ['"Nice haircut?"', '"*No.*"'],
     {'p1': {'at': [-1.0, .3, 6.2], 'face': 'p2', 'expr': 'happy', 'do': [{'do': 'talk', 'at': 0, 'dur': 0.7}, {'expr': 'cry', 'at': 'No.+0.2'}]},
      'p2': {'at': [1.0, .3, 6.2], 'face': 'p1', 'expr': 'blank', 'do': [{'do': 'headshake', 'at': 'No.', 'dur': 0.6}]}},
     {'on': [0, 2.1, 6.2], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]},
     [{'say': 'Nice haircut?', 'on': 'p1', 'at': 0, 'dur': 0.9}, {'say': 'No.', 'on': 'p2', 'at': 'No.', 'dur': 0.8}])
shot('living_room', ['"Is dinner good?"', '"*Terrible.*"'],
     {'chef': {'at': [1.5, 0, 1.5], 'face': 'gpa', 'expr': 'happy', 'do': [{'expr': 'cry', 'at': 'Terrible.+0.2'}, {'do': 'cry', 'at': 'Terrible.+0.2', 'dur': 1.5}]},
      'gpa': {'spot': 'sofa', 'expr': 'blank'}},
     {'on': ['chef', 'gpa'], 'shot': 'full', 'from': 'front-right', 'move': 'push'},
     [{'say': 'Terrible.', 'on': 'gpa', 'at': 'Terrible.', 'dur': 0.9}], props=[{'type': 'pizza', 'at': [-3.6, 1.2, 0.4]}])
shot('plaza', ['The town', 'was *brutal.*'], {},
     {'on': 'crowd', 'shot': 'wide', 'angle': 'high', 'move': 'push'},
     [{'icon': 'cross', 'pos': [0.5, 0.3], 'at': 'was brutal.', 'dur': 1.2}],
     extras={'crowd': {'n': 24, 'rows': 3, 'expr': 'sad'}})
shot('street', ['But Captain', 'smiled.', 'He had *chickens.*'],
     {'hero': {'at': [-1.0, .3, 6.2], 'face': 'front', 'expr': 'smirk', 'hold': 'money'}},
     {'on': [0, 2.1, 6.2], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]},
     [{'glint': 'hero', 'at': 'smiled.+0.1'}], props=flock(6, 0.2, 1.8, 6.0, 7.4, 0.45, 21))

# ---------------- ACT 5: grandma's sweater
shot('living_room', ['Then one day,', '*grandma*', 'visited.'],
     {'gma': {'at': [6, 0, 4], 'face': 'heroI', 'expr': 'happy', 'do': [{'do': 'walk', 'at': 0, 'to': [2.0, 0, 1.8], 'dur': 1.6}]},
      },
     {'on': [2.0, 4.6, 1.8], 'shot': 'wide', 'move': 'push'},
     [{'icon': 'heart', 'on': 'gma', 'at': 'grandma', 'dur': 1.0}], mood='sunset')
shot('living_room', ['She knitted him', 'a *sweater.*'],
     {'gma': {'at': [2.0, 0, 1.8], 'face': 'front', 'expr': 'proud', 'do': [{'do': 'show', 'at': 'a sweater.', 'dur': 1.2}]}},
     {'on': 'gma', 'shot': 'medium', 'move': 'push'},
     [{'sparkle': 'gma', 'at': 'a sweater.'}], mood='sunset')
shot('living_room', ['It was', '*itchy.*', 'And ugly.'],
     {'heroX': {'at': [0, 0, 1.6], 'face': 'front', 'expr': 'disgust', 'do': [{'do': 'shake', 'at': 'itchy.', 'dur': 1.0}]}},
     {'on': 'heroX', 'shot': 'medium', 'move': 'push'},
     [{'icon': 'sweat', 'on': 'heroX', 'at': 'itchy.', 'dur': 1.0}, {'punch': 0.12, 'at': 'And ugly.'}], mood='sunset')
shot('living_room', ['"Do you', '*like it,* dear?"'],
     {'gma': {'at': [2.0, 0, 1.8], 'face': 'front', 'expr': 'love', 'do': [{'do': 'talk', 'at': 0, 'dur': 1.2}]}},
     {'on': 'gma', 'shot': 'medium', 'move': 'push'},
     [{'icon': 'heart', 'on': 'gma', 'at': 'like it, dear?', 'dur': 1.0}], mood='sunset')
shot('living_room', ['Captain', 'looked at', 'her *face.*'],
     {'heroX': {'at': [0, 0, 1.6], 'face': 'front', 'expr': 'strain', 'do': [{'do': 'tremble', 'at': 0, 'dur': 2.5}]}},
     {'on': 'heroX', 'shot': 'close', 'move': 'push'},
     [{'icon': 'dots', 'on': 'heroX', 'at': 'her face.', 'dur': 1.0}], mood='sunset')
shot('living_room', ['"I...', '*love it.*"'],
     {'heroX': {'at': [0, 0, 1.6], 'face': 'front', 'expr': 'grin'}},
     {'on': 'heroX', 'shot': 'medium', 'move': 'push'},
     [{'say': 'I love it!', 'on': 'heroX', 'at': 'love it.', 'dur': 0.9}], mood='sunset')
shot('living_room', ['*BAWK.*'],
     {'heroX': {'at': [0, 0, 1.6], 'face': 'front', 'expr': 'shock'}, 'gma': {'at': [2.0, 0, 1.8], 'face': 'heroX', 'expr': 'happy'}},
     {'on': [1.0, 4.6, 1.8], 'shot': 'full', 'move': 'push', 'crash': {'at': 'BAWK.', 'dur': 0.3, 'shot': 'medium'}},
     pop('BAWK.') + [{'shake': 0.12, 'at': 'BAWK.'}], mood='sunset', props=[chick(1.0, 2.8, 'BAWK.', 1.2)])
shot('living_room', ['Grandma', 'was so happy,', 'she knitted', '*ten more.*'],
     {'gma': {'at': [2.0, 0, 1.8], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'cheer', 'at': 'was so happy,', 'dur': 1.2}]}},
     {'on': 'gma', 'shot': 'full', 'move': 'push'},
     [{'stamp': 'x10', 'at': 'ten more.'}], mood='sunset')
shot('living_room', [{'text': '', 'dur': 1.6}],
     {'heroX': {'at': [0, 0, 1.6], 'face': 'front', 'expr': 'blank'}},
     {'on': 'heroX', 'shot': 'full', 'move': 'static'},
     [{'title': '3 YEARS LATER', 'at': 0, 'dur': 1.6}], mood='sunset')
shot('living_room', ["He's still", 'wearing', '*the sweater.*'],
     {'heroX': {'at': [0, 0, 1.6], 'face': 'front', 'expr': 'blank'}},
     {'on': 'heroX', 'shot': 'full', 'move': 'push', 'crash': {'at': 'the sweater.', 'dur': 0.3, 'shot': 'close'}},
     [{'glint': 'heroX', 'at': 'the sweater.+0.35'}], mood='sunset', props=flock(4, 1.0, 3.0, 1.6, 3.4, 1.1, 31))
shot('living_room', ['And the', 'chicken?', 'Still *judging* him.'],
     {'heroX': {'at': [-1.2, 0, 1.6], 'face': 'front', 'expr': 'blank'}},
     {'on': [0, 4.6, 2.0], 'shot': 'full', 'move': 'pull'},
     [{'icon': 'question', 'pos': [0.62, 0.42], 'at': 'chicken?', 'dur': 1.0}, {'fade': 'out', 'at': 'end-0.6', 'dur': 0.6}],
     mood='sunset', hold=1.6, props=[chick(0.9, 2.6, s=1.4, yaw=-35)])

story = {'title': 'Chicken Lies',
         'logline': 'In a town where every lie makes a chicken pop out of the ground, Captain sells lie-chickens until grandma knits him a sweater.',
         'fps': 30, 'speed': 0.7,
         'style': {'caption': {'size': 50, 'y': 0.725}, 'maleBody': 'mix', 'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4,
                   'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0},
         'cast': cast, 'shots': shots}
json.dump(story, open(OUT, 'w'), indent=1)
print(len(shots), 'shots')
