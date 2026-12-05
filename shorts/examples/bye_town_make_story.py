import json, base64, sys
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()

VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
S = 0.4  # street people scale (door height)
cast = {
    'hero': dict(VY, scale=S), 'heroI': dict(VY),
    'nb': {'preset': 'dad', 'scale': S}, 'p1': {'preset': 'girl', 'scale': S}, 'p2': {'preset': 'boy', 'scale': S},
    'cashier': {'preset': 'chef', 'scale': S}, 'sales': {'preset': 'boss', 'scale': S, 'expr': 'grin'},
    'tch': {'preset': 'teacher'}, 'mom': {'preset': 'mom'}, 'dent': {'preset': 'dentist'},
    'dad': {'preset': 'dad'}, 'kid': {'preset': 'kid'},
    'mayor': {'preset': 'mayor', 'expr': 'smirk'}, 'gma': {'preset': 'grandma', 'expr': 'talk'},
}

def fly(at, dur=0.7, up=26):
    """launch an actor straight up out of frame"""
    return [{'do': 'float', 'at': at}, {'do': 'slide', 'at': at, 'by': None, 'dur': dur, 'up': up}]

shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)

def launch(pos, at, dur=0.7, up=26):
    x, y, z = pos
    return [{'expr': 'happy', 'at': at}, {'do': 'float', 'at': at},
            {'do': 'slide', 'at': at, 'to': [x, y + up, z], 'dur': dur, 'sfx': 'whoosh_long'}]

# ---------------- ACT 1: the rule
shot('street', ['In this town,', 'if you say', '*bye...*'],
     {'hero': {'at': [0, .3, 4.4], 'do': [{'do': 'walk', 'at': 0, 'to': [0, .3, 6.4], 'dur': 1.2},
                                          {'do': 'wave', 'at': 'bye...', 'dur': 0.6}, {'expr': 'smirk', 'at': 'bye...'}]}},
     {'on': 'hero', 'shot': 'full', 'move': 'push'},
     [{'punch': 0.18, 'at': 'bye...'}, {'say': 'Bye!', 'on': 'hero', 'at': 'bye...', 'dur': 1.0}])
NB = [1.0, .3, 6.2]
shot('street', ['you *fly.*', 'Straight up.'],
     {'hero': {'at': [-1.0, .3, 6.2], 'face': 'nb', 'expr': 'surprised'},
      'nb': {'at': NB, 'face': 'front', 'do': [{'do': 'wave', 'at': 0, 'dur': 0.4}] + launch(NB, 'fly.+0.05')}},
     {'on': [0, 2.1, 6.2], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]},
     [{'shake': 0.1, 'at': 'fly.+0.05'}, {'say': 'Bye!', 'on': 'nb', 'at': 0, 'dur': 0.6}])
shot('street', ['And you never', 'come *back.*'],
     {'hero': {'at': [-4.0, .3, 6.2], 'face': 'front', 'expr': 'blank', 'do': [{'do': 'look', 'dir': 'up', 'at': 0, 'dur': 2}]}},
     {'on': 'hero', 'shot': 'medium', 'angle': 'worm', 'move': 'push'},
     [{'icon': 'dots', 'on': 'hero', 'at': 'come back.', 'dur': 1.2}])
shot('street', ['So nobody', 'says it.', '*Ever.*'],
     {'p1': {'at': [-1.5, .3, 6.0], 'face': 'front'}, 'p2': {'at': [1.5, .3, 6.0], 'face': 'front'},
      'hero': {'at': [0, .3, 5.4], 'face': 'front', 'expr': 'smirk'}},
     {'on': 'hero', 'shot': 'wide', 'angle': 'high', 'move': 'push'},
     [{'sign': {'text': 'BYE', 'icon': 'stop', 'slash': True}, 'at': 'Ever.', 'until': 'end'}])
shot('street', ['People just', '*nod...*', 'and walk away.'],
     {'p1': {'at': [-1.2, .3, 6.0], 'face': 'p2', 'do': [{'do': 'nod', 'at': 'nod...', 'dur': 0.6},
                                                        {'do': 'walk', 'at': 'and walk away.', 'to': [-6, .3, 6.4]}]},
      'p2': {'at': [1.2, .3, 6.0], 'face': 'p1', 'do': [{'do': 'nod', 'at': 'nod...', 'dur': 0.6},
                                                       {'do': 'walk', 'at': 'and walk away.', 'to': [6, .3, 6.4]}]}},
     {'on': [0, 2.1, 6.0], 'shot': 'wide', 'move': 'push'})
shot('street', ['Cashiers say', '"have a *day.*"'],
     {'cashier': {'at': [-6.5, .3, -4.6], 'face': 'front', 'expr': 'smile', 'do': [{'do': 'talk', 'at': 'have a day.', 'dur': 0.8}]}},
     {'on': 'cashier', 'shot': 'medium', 'move': 'push'},
     [{'say': 'Have a day.', 'on': 'cashier', 'at': 'have a day.', 'dur': 1.0}])
shot('street', ['But Captain Story', 'found a', '*cheat code.*'],
     {'hero': {'at': [0, .3, 6.2], 'face': 15, 'expr': 'surprised',
               'do': [{'expr': 'smirk', 'at': 'found a'}, {'do': 'point', 'dir': 'up', 'at': 'found a', 'dur': 0.9}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push', 'look': [0, 0.2, 0]},
     [{'bulb': 'hero', 'at': 'found a'}, {'sparkle': 'hero', 'at': 'cheat code.'}, {'punch': 0.15, 'at': 'cheat code.'}])

# ---------------- ACT 2: the exploit
TP = [2.8, 0, 2.6]
shot('classroom', ['Monday.', '*Pop quiz.*'],
     {'heroI': {'spot': 'desk2', 'expr': 'blank'}, 's1': {'spot': 'desk1'}, 's3': {'spot': 'desk3', 'expr': 'scared'},
      'tch': {'at': TP, 'face': 'heroI', 'hold': 'paper', 'expr': 'evil', 'do': [{'do': 'talk', 'at': 'Pop quiz.', 'dur': 0.6}]}},
     {'on': ['heroI', 'tch'], 'shot': 'full', 'from': 'front-left', 'move': 'push'},
     [{'punch': 0.15, 'at': 'Pop quiz.'}], setOpts={'board': 'POP QUIZ\n17 x 23 = ?'})
shot('classroom', ['He smiled.', 'He waved.'],
     {'heroI': {'spot': 'desk2', 'expr': 'smirk', 'do': [{'do': 'wave', 'at': 'He waved.', 'dur': 0.8}]}},
     {'on': 'heroI', 'shot': 'medium', 'from': 'front-right', 'move': 'push'},
     [{'glint': 'heroI', 'at': 'He smiled.+0.2'}], setOpts={'board': 'POP QUIZ\n17 x 23 = ?'})
shot('classroom', ['The teacher', 'waved back.', '"*Bye!*"'],
     {'tch': {'at': TP, 'face': 'front', 'hold': 'paper', 'expr': 'smile',
              'do': [{'do': 'wave', 'at': 'waved back.', 'dur': 0.8}, {'expr': 'shock', 'at': 'Bye!+0.1'}]}},
     {'on': 'tch', 'shot': 'medium', 'move': 'push'},
     [{'say': 'Bye!', 'on': 'tch', 'at': 'Bye!', 'dur': 0.8}, {'punch': 0.2, 'at': 'Bye!'}], setOpts={'board': 'POP QUIZ\n17 x 23 = ?'})
shot('classroom', ['*Whoosh.*', 'Quiz', 'cancelled.'],
     {'heroI': {'spot': 'desk2', 'expr': 'smirk'}, 's1': {'spot': 'desk1', 'expr': 'shock'}, 's3': {'spot': 'desk3', 'expr': 'happy'},
      'tch': {'at': TP, 'face': 'heroI', 'expr': 'shock', 'do': launch(TP, 0.0, 0.6, 20)}},
     {'on': [2.8, 4.6, 2.6], 'shot': 'full', 'from': 'front-right', 'move': 'push'},
     [{'shake': 0.12, 'at': 0.05}, {'stamp': 'QUIZ\nCANCELLED', 'at': 'Quiz'}], setOpts={'board': 'POP QUIZ\n17 x 23 = ?'})

MP = [1.5, 0, 1.5]
shot('living_room', ['Tuesday.', '*Chores.*'],
     {'heroI': {'spot': 'sofa', 'expr': 'blank'},
      'mom': {'at': MP, 'face': 'heroI', 'expr': 'angry', 'do': [{'do': 'point', 'dir': 'right', 'at': 'Chores.', 'dur': 1}]}},
     {'on': ['heroI', 'mom'], 'shot': 'full', 'from': 'front-right', 'move': 'push'},
     [{'icon': 'anger', 'on': 'mom', 'at': 'Chores.', 'dur': 1.0}, {'punch': 0.15, 'at': 'Chores.'}],
     props=[{'type': 'box', 'at': [4.5, 0, -1.5], 'color': '#d0d6dc'}])
shot('living_room', ['He waved.', 'Mom said', '"*Bye,* honey."'],
     {'heroI': {'spot': 'sofa', 'expr': 'smirk', 'do': [{'do': 'wave', 'at': 0, 'dur': 0.8}]},
      'mom': {'at': MP, 'face': 'front', 'expr': 'smile', 'do': [{'do': 'wave', 'at': 'Mom said', 'dur': 0.6}] + launch(MP, 'Bye, honey.+0.35', 0.6, 20)}},
     {'on': [1.5, 4.6, 1.5], 'shot': 'full', 'move': 'push'},
     [{'say': 'Bye, honey!', 'on': 'mom', 'at': 'Bye, honey.', 'dur': 0.8}, {'shake': 0.1, 'at': 'Bye, honey.+0.35'}])
shot('living_room', ['Dishes?', 'Still there.', 'But *quiet.*'],
     {'heroI': {'spot': 'sofa', 'expr': 'cool', 'hold': 'phone'}},
     {'on': 'heroI', 'shot': 'medium', 'from': 'front-right', 'move': 'push'},
     [{'icon': 'note', 'on': 'heroI', 'at': 'But quiet.', 'dur': 1.2}])

shot('clinic', ['Wednesday.', '*Dentist.*'],
     {'heroI': {'spot': 'chair', 'expr': 'scared'},
      'dent': {'spot': 'doctor', 'face': 'heroI', 'expr': 'evil', 'do': [{'do': 'show', 'at': 'Dentist.', 'dur': 1}]}},
     {'on': ['heroI', 'dent'], 'shot': 'full', 'move': 'push'},
     [{'punch': 0.15, 'at': 'Dentist.'}, {'icon': 'sweat', 'on': 'heroI', 'at': 'Dentist.', 'dur': 1.0}])
DP = [2.6, 0, -2.4]
shot('clinic', ['"Open wide—', '*bye!*"', 'Gone.'],
     {'heroI': {'spot': 'chair', 'expr': 'smirk', 'do': [{'do': 'wave', 'at': 'Open wide—+0.3', 'dur': 0.5}]},
      'dent': {'at': DP, 'face': 'front', 'do': [{'do': 'talk', 'at': 0, 'dur': 0.6}, {'do': 'wave', 'at': 'bye!', 'dur': 0.3}] + launch(DP, 'bye!+0.2', 0.6, 20)}},
     {'on': [2.6, 4.6, -2.4], 'shot': 'full', 'move': 'push'},
     [{'say': 'Bye!', 'on': 'dent', 'at': 'bye!', 'dur': 0.6}, {'shake': 0.1, 'at': 'bye!+0.2'}])

SP = [1.4, .3, 6.0]
shot('street', ['Thursday.', 'A *salesman.*'],
     {'hero': {'at': [-1.4, .3, 6.0], 'face': 'sales', 'expr': 'blank'},
      'sales': {'at': SP, 'face': 'hero', 'hold': 'paper', 'do': [{'do': 'talk', 'at': 0, 'dur': 1.6}]}},
     {'on': ['hero', 'sales'], 'shot': 'full', 'move': 'push'},
     [{'icon': 'dollar', 'on': 'sales', 'at': 'A salesman.', 'dur': 1.0}])
shot('street', ['Wave.', '*Bye-bye.*'],
     {'hero': {'at': [-1.4, .3, 6.0], 'face': 'sales', 'expr': 'smirk', 'do': [{'do': 'wave', 'at': 0, 'dur': 0.6}]},
      'sales': {'at': SP, 'face': 'hero', 'do': [{'do': 'wave', 'at': 'Bye-bye.', 'dur': 0.3}] + launch(SP, 'Bye-bye.+0.2')}},
     {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]},
     [{'say': 'Bye-bye!', 'on': 'sales', 'at': 'Bye-bye.', 'dur': 0.6}, {'punch': 0.15, 'at': 'Bye-bye.+0.2'}])
shot('bedroom', ['Friday.', '*Bedtime.*'],
     {'heroI': {'at': [-1.0, 0, 0], 'face': 'dad', 'hold': 'phone', 'expr': 'sus'},
      'dad': {'at': [1.6, 0, 0.6], 'face': 'heroI', 'expr': 'angry', 'do': [{'do': 'point', 'dir': 'left', 'at': 'Bedtime.', 'dur': 1}]}},
     {'on': ['heroI', 'dad'], 'shot': 'full', 'move': 'push'},
     [{'say': 'Lights out!', 'on': 'dad', 'at': 'Bedtime.', 'dur': 1.0}], mood='sunset')
DD = [1.6, 0, 0.6]
shot('bedroom', ['He waved.', '"Night...', '*bye!*"'],
     {'heroI': {'at': [-1.0, 0, 0], 'face': 'dad', 'expr': 'smirk', 'do': [{'do': 'wave', 'at': 0, 'dur': 0.8}]},
      'dad': {'at': DD, 'face': 'heroI', 'expr': 'smile', 'do': [{'do': 'wave', 'at': 'Night...', 'dur': 0.5}] + launch(DD, 'bye!+0.2', 0.6, 20)}},
     {'on': [0.3, 4.6, 0.3], 'shot': 'wide', 'move': 'push'},
     [{'say': 'Bye!', 'on': 'dad', 'at': 'bye!', 'dur': 0.6}, {'shake': 0.1, 'at': 'bye!+0.2'}], mood='sunset')
shot('bedroom', ['Gaming', 'till *sunrise.*'],
     {'heroI': {'at': [-1.0, 0, 0], 'face': 'front', 'expr': 'evil', 'hold': 'phone'}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'},
     [{'mood': 'day', 'at': 'till sunrise.'}, {'glint': 'heroI', 'at': 'till sunrise.+0.2'}], mood='sunset')
shot('street', ['He was', '*unstoppable.*'],
     {'hero': {'at': [0, .3, 6.2], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'flex', 'at': 'unstoppable.', 'dur': 1.2}]}},
     {'on': 'hero', 'shot': 'full', 'angle': 'low', 'move': 'orbit-right'},
     [{'sparkle': 'hero', 'at': 'unstoppable.'}, {'glint': 'hero', 'at': 'unstoppable.+0.3'}])

# ---------------- ACT 3: consequences
shot('street', ['But he', 'forgot', '*one thing.*'],
     {'hero': {'at': [0, .3, 6.2], 'face': 'front', 'expr': 'cool', 'do': [{'expr': 'surprised', 'at': 'one thing.'}]}},
     {'on': 'hero', 'shot': 'close', 'move': 'push', 'crash': {'at': 'one thing.', 'dur': 0.3, 'shot': 'extreme'}},
     [{'punch': 0.2, 'at': 'one thing.'}])
shot('classroom', ['Every time', 'someone flew,', 'the town got', '*emptier.*'],
     {'heroI': {'spot': 'desk2', 'expr': 'blank'}},
     {'on': 'heroI', 'shot': 'wide', 'angle': 'high', 'move': 'pull'},
     [{'sign': {'text': 'NO\nTEACHER', 'icon': 'cross'}, 'at': 'emptier.', 'until': 'end'}], setOpts={'board': 'NO CLASS'})
shot('street', ['No teachers.', 'No dentists.', 'No *moms.*'],
     {'hero': {'at': [0, .3, 6.2], 'face': 'front', 'expr': 'nervous', 'do': [{'do': 'look', 'at': 0, 'dur': 2.5}]}},
     {'on': 'hero', 'shot': 'wide', 'angle': 'high', 'move': 'push'},
     [{'icon': 'question', 'on': 'hero', 'at': 'No moms.', 'dur': 1.0}])
shot('plaza', ['People', '*panicked.*'],
     {'a': {'preset': 'dad', 'at': [-3, 0, 8.4], 'expr': 'scared', 'do': [{'do': 'panic', 'at': 0, 'dur': 2}]},
      'b': {'preset': 'girl', 'at': [0, 0, 9], 'expr': 'shock', 'do': [{'do': 'panic', 'at': 0, 'dur': 2}]},
      'c': {'preset': 'chef', 'at': [3, 0, 8.4], 'expr': 'scared', 'do': [{'do': 'panic', 'at': 0, 'dur': 2}]}},
     {'on': 'a', 'shot': 'full', 'move': 'push', 'whip': {'to': ['b', 'c'], 'at': 'panicked.-0.1', 'shot': 'medium'}},
     [{'shake': 0.08, 'at': 'panicked.'}], extras={'walkers': 8})
shot('living_room', ['Kids stopped', 'leaving', 'for school.'],
     {'kid': {'spot': 'door', 'face': 'front', 'expr': 'cry', 'do': [{'do': 'cry', 'at': 0, 'dur': 3}]},
      'dad': {'at': [3.6, 0, 3.2], 'face': 'kid', 'expr': 'nervous', 'do': [{'do': 'shrug', 'at': 'for school.', 'dur': 0.8}]}},
     {'on': ['kid', 'dad'], 'shot': 'full', 'from': 'front-left', 'move': 'push'},
     [{'say': "I'm not\nsaying it!", 'on': 'kid', 'at': 'leaving', 'dur': 1.2}])
shot('plaza', ['Parties', 'never ended.', 'Nobody could', '*leave.*'], {},
     {'on': 'crowd', 'shot': 'medium', 'angle': 'high', 'move': 'track-right', 'amount': 0.6},
     [{'icon': 'zzz', 'pos': [0.5, 0.3], 'at': 'leave.', 'dur': 1.2}],
     mood='sunset', extras={'crowd': {'n': 24, 'rows': 3, 'expr': 'sleepy', 'do': [{'do': 'dance', 'at': 0}]}})

# ---------------- ACT 4: the mayor
shot('plaza', ['So the mayor', 'made', 'a *new law.*'],
     {'mayor': {'spot': 'podium', 'hold': 'gavel', 'do': [{'do': 'slam', 'at': 'a new law.', 'times': 1}]}},
     {'on': 'mayor', 'shot': 'medium', 'angle': 'eye', 'from': 'front-right', 'move': 'push'},
     [{'shake': 0.12, 'at': 'a new law.+0.1'}], setOpts={'stage': True}, extras={'crowd': {'n': 20, 'rows': 3}})
shot('plaza', ['No.', 'More.', '*Bye.*'],
     {'mayor': {'spot': 'podium', 'hold': 'gavel', 'expr': 'angry', 'do': [{'do': 'slam', 'at': 0, 'times': 3}]}},
     {'on': 'mayor', 'shot': 'medium', 'from': 'front-left', 'move': 'push'},
     [{'punch': 0.12, 'at': '#0'}, {'punch': 0.12, 'at': '#1'}, {'punch': 0.2, 'at': '#2'},
      {'sign': {'text': 'BYE', 'icon': 'stop', 'slash': True}, 'at': 'Bye.', 'until': 'end'}], setOpts={'stage': True})
shot('plaza', ['From now on', 'you say', '"*see ya.*"'],
     {'mayor': {'spot': 'podium', 'expr': 'proud', 'do': [{'do': 'point', 'dir': 'front', 'at': 'you say', 'dur': 1}]}},
     {'on': 'mayor', 'shot': 'medium', 'from': 'front-right', 'move': 'push'},
     [{'sign': {'text': 'SAY:\nSEE YA', 'icon': 'check'}, 'at': 'see ya.', 'until': 'end'}], setOpts={'stage': True})
shot('plaza', ['Everyone', '*practiced.*', 'Lips sealed.'], {},
     {'on': 'crowd', 'shot': 'medium', 'move': 'track-right', 'amount': 0.6, 'angle': 'high'},
     [{'icon': 'sweat', 'pos': [0.5, 0.3], 'at': 'practiced.', 'dur': 1.2}],
     extras={'crowd': {'n': 28, 'rows': 4, 'expr': 'strain', 'do': [{'do': 'tremble', 'at': 0}]}})
shot('plaza', ['Then the mayor', 'ended', 'his speech.'],
     {'mayor': {'spot': 'podium', 'expr': 'happy', 'do': [{'do': 'bow', 'at': 'his speech.', 'dur': 0.6}]}},
     {'on': 'mayor', 'shot': 'medium', 'from': 'front', 'move': 'push'},
     [], setOpts={'stage': True})
MY = [0, .6, 7.2]
shot('plaza', ['"Thank you,', 'and good—', '*bye!*"'],
     {'mayor': {'spot': 'podium', 'expr': 'happy', 'do': [{'do': 'wave', 'at': 0, 'dur': 1.2}, {'expr': 'shock', 'at': 'bye!+0.05'}] + launch(MY, 'bye!+0.25', 0.7, 28)}},
     {'on': [0, 5.2, 7.2], 'shot': 'full', 'from': 'front', 'move': 'push'},
     [{'say': 'Goodbye!', 'on': 'mayor', 'at': 'bye!', 'dur': 0.6}, {'shake': 0.14, 'at': 'bye!+0.25'}],
     setOpts={'stage': True}, extras={'crowd': {'n': 24, 'rows': 3}})
shot('plaza', ['The crowd', 'watched him', '*fly.*'], {},
     {'on': 'crowd', 'shot': 'wide', 'angle': 'worm', 'move': 'crane-up'},
     [{'icon': 'exclaim', 'pos': [0.5, 0.3], 'at': 'fly.', 'dur': 1.0}],
     setOpts={'stage': True}, extras={'crowd': {'n': 24, 'rows': 3, 'expr': 'shock', 'do': [{'do': 'look', 'dir': 'up', 'at': 0}]}})
shot('street', ['Captain', "didn't say", 'a *word.*'],
     {'hero': {'at': [0, .3, 6.2], 'face': 'front', 'expr': 'blank'}},
     {'on': 'hero', 'shot': 'close', 'move': 'push'},
     [{'icon': 'dots', 'on': 'hero', 'at': 'a word.', 'dur': 1.2}])

# ---------------- ACT 5: grandma
shot('living_room', ['Then one night,', 'his phone', '*rang.*'],
     {'heroI': {'spot': 'sofa', 'expr': 'cool', 'do': [{'expr': 'shock', 'at': 'rang.'}]}},
     {'on': 'heroI', 'shot': 'medium', 'from': 'front-right', 'move': 'push'},
     [{'icon': 'phone', 'on': 'heroI', 'at': 'rang.', 'dur': 1.2}, {'shake': 0.08, 'at': 'rang.'}, {'sfx': 'alert', 'at': 'rang.'}],
     mood='sunset')
shot('living_room', ['It was', '*grandma.*'],
     {'gma': {'at': [1.5, 0, 1.5], 'face': 'front', 'hold': 'phone', 'expr': 'happy', 'do': [{'do': 'talk', 'at': 0, 'dur': 2}]}},
     {'on': 'gma', 'shot': 'medium', 'move': 'push'},
     [{'icon': 'heart', 'on': 'gma', 'at': 'grandma.', 'dur': 1.0}],
     props=[{'type': 'cat', 'at': [3.0, 0, 2.2], 'yaw': -30}])
shot('living_room', ['She talked', 'about her *cat.*'],
     {'heroI': {'spot': 'sofa', 'hold': 'phone', 'expr': 'blank'}},
     {'on': 'heroI', 'shot': 'medium', 'from': 'front-right', 'move': 'push'},
     [{'say': 'Mittens ate\na sock...', 'pos': [0.5, 0.3], 'at': 0.1, 'dur': 1.6}], mood='sunset')
shot('living_room', ['For one *hour.*', 'Then *three.*'],
     {'heroI': {'spot': 'sofa', 'hold': 'phone', 'expr': 'sleepy'}},
     {'on': 'heroI', 'shot': 'full', 'from': 'front-right', 'move': 'zoom-in'},
     [{'sign': {'text': '1 HOUR', 'icon': 'clock'}, 'at': 'For one hour.', 'until': 'Then three.'},
      {'sign': {'text': '3 HOURS', 'icon': 'clock'}, 'at': 'Then three.', 'until': 'end'}], mood='sunset')
shot('living_room', ["He couldn't", 'say', '*bye.*'],
     {'heroI': {'spot': 'sofa', 'hold': 'phone', 'expr': 'strain', 'do': [{'do': 'tremble', 'at': 0, 'dur': 2}]}},
     {'on': 'heroI', 'shot': 'close', 'from': 'front-right', 'move': 'push'},
     [{'icon': 'sweat', 'on': 'heroI', 'at': 'bye.', 'dur': 1.0}, {'shake': 0.08, 'at': 'bye.'}], mood='sunset')
shot('living_room', ['He tried', '"*see ya.*"'],
     {'heroI': {'spot': 'sofa', 'hold': 'phone', 'expr': 'nervous', 'do': [{'expr': 'grin', 'at': 'see ya.'}]}},
     {'on': 'heroI', 'shot': 'medium', 'from': 'front-right', 'move': 'push'},
     [{'say': 'See ya!', 'on': 'heroI', 'at': 'see ya.', 'dur': 0.9}], mood='sunset')
shot('living_room', ['"Say it', '*properly,* dear."'],
     {'gma': {'at': [1.5, 0, 1.5], 'face': 'front', 'hold': 'phone', 'expr': 'sus', 'do': [{'do': 'talk', 'at': 0, 'dur': 1.6}]}},
     {'on': 'gma', 'shot': 'medium', 'move': 'push'},
     [{'punch': 0.15, 'at': 'properly, dear.'}],
     props=[{'type': 'cat', 'at': [3.0, 0, 2.2], 'yaw': -30}])
shot('living_room', [{'text': '', 'dur': 2.0}],
     {'heroI': {'spot': 'sofa', 'hold': 'phone', 'expr': 'blank'}},
     {'on': 'heroI', 'shot': 'full', 'move': 'static'},
     [{'title': '3 YEARS LATER', 'at': 0, 'dur': 2.0}], mood='sunset')
shot('living_room', ["He's still", 'on the', '*phone.*'],
     {'heroI': {'spot': 'sofa', 'hold': 'phone', 'expr': 'blank'}},
     {'on': 'heroI', 'shot': 'full', 'from': 'front-right', 'move': 'push', 'crash': {'at': 'phone.', 'dur': 0.3, 'shot': 'close'}},
     [{'glint': 'heroI', 'at': 'phone.+0.35'}], mood='sunset',
     props=[{'type': 'cup', 'at': [-4.0, 0.9, 0.6]}])
shot('living_room', ['Grandma?', 'Still on', 'the *cat.*'],
     {'gma': {'at': [1.5, 0, 1.5], 'face': 'front', 'hold': 'phone', 'expr': 'happy', 'do': [{'do': 'talk', 'at': 0, 'dur': 3}]}},
     {'on': 'gma', 'shot': 'medium', 'move': 'pull'},
     [{'say': '...and then\nMittens...', 'on': 'gma', 'at': 0.2, 'dur': 1.8}, {'fade': 'out', 'at': 'end-0.6', 'dur': 0.6}], hold=1.6,
     props=[{'type': 'cat', 'at': [3.0, 0, 2.2], 'yaw': -30}])

story = {'title': 'Bye Town', 'logline': "In a town where saying bye makes you fly away forever, Captain abuses it until grandma calls.",
         'fps': 30, 'speed': 0.76,
         'style': {'caption': {'size': 50, 'y': 0.725}, 'maleBody': 'mix', 'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4,
                   'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0},
         'cast': cast, 'shots': shots}
json.dump(story, open(OUT, 'w'), indent=1)
print(len(shots), 'shots')
