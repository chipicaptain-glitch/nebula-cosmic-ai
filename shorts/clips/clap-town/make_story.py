import json, base64, sys
# Clap Town: in this town, when you clap, everyone who hears it has to dance.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()

VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
S = 0.4
cast = {
    'hero': dict(VY, scale=S), 'heroI': dict(VY),
    'p1': {'preset': 'girl'}, 'p2': {'preset': 'boy'}, 'p3': {'preset': 'dad'}, 'p4': {'preset': 'worker'},
    'sp1': {'preset': 'girl', 'scale': S}, 'sp2': {'preset': 'boy', 'scale': S}, 'sp3': {'preset': 'dad', 'scale': S},
    'tch': {'preset': 'teacher'}, 'cop': {'preset': 'cop'}, 'mom': {'preset': 'mom'},
    's1': {'preset': 'kid'}, 's2': {'preset': 'girl'}, 's3': {'preset': 'boy'},
    'w1': {'preset': 'worker'}, 'w2': {'preset': 'boss'}, 'dent': {'preset': 'dentist'},
    'mayor': {'preset': 'mayor'}, 'gma': {'preset': 'grandma', 'expr': 'happy'},
    'gpa': {'preset': 'grandpa'}, 'baby': {'preset': 'kid', 'scale': 0.7, 'shirt': '#7fd3ff'},
    'doc': {'preset': 'doctor'},
}

shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)

def dance(at, dur=4.0, expr='happy'):
    return [{'do': 'dance', 'at': at, 'dur': dur}, {'expr': expr, 'at': at}]

def clap(at):
    return [{'do': 'clap', 'at': at, 'dur': 0.5, 'sfx': 'clap'}]

NOCLAP = {'sign': {'text': 'NO\nCLAPPING', 'icon': 'clap', 'slash': True}, 'until': 'end'}
# ---------------- ACT 1: the rule
shot('street', ['In this town,', 'when you', '*clap...*'],
     {'hero': {'at': [0, .3, 4.4], 'do': [{'do': 'walk', 'at': 0, 'to': [0, .3, 6.2], 'dur': 1.0}] + clap('clap...')}},
     {'on': 'hero', 'shot': 'full', 'move': 'push'}, [{'punch': 0.16, 'at': 'clap...'}])
shot('plaza', ['everyone', 'who hears it...', 'has to *dance.*'],
     {'p1': {'at': [-1.6, 0, 8], 'face': 'front', 'expr': 'blank', 'do': dance('dance.')},
      'p2': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'blank', 'do': dance('dance.')},
      'p3': {'at': [1.6, 0, 8], 'face': 'front', 'expr': 'blank', 'do': dance('dance.', expr='shock')}},
     {'on': ['p1', 'p3'], 'shot': 'full', 'move': 'push'}, [{'sfx': 'riser', 'at': 0}, {'punch': 0.14, 'at': 'dance.'}])
shot('plaza', ['No matter', '*who*', 'you are.'],
     {'cop': {'at': [-1.2, 0, 8], 'face': 'front', 'do': dance(0.1, 5, 'cringe')},
      'mayor': {'at': [1.2, 0, 8], 'face': 'front', 'do': dance(0.1, 5, 'shock')}},
     {'on': ['cop', 'mayor'], 'shot': 'full', 'move': 'push'})
shot('street', ['So nobody', 'claps.', '*Ever.*'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'nervous'},
      'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'sus'},
      'hero': {'at': [0, .3, 5.6], 'face': 'front', 'expr': 'smirk'}},
     {'on': [0, 2.1, 5.8], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}, [dict(NOCLAP, at='Ever.')])
shot('street', ['But Captain Story', 'found a', '*loophole.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'evil', 'do': [{'do': 'flex', 'at': 'loophole.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'bulb': 'hero', 'at': 'loophole.'}])
# ---------------- ACT 2: rule of three
shot('classroom', ['Monday.', '*Pop quiz.*'],
     {'tch': {'spot': 'teacher', 'expr': 'evil', 'do': [{'do': 'point', 'at': 'Pop quiz.', 'dur': 0.8}]}},
     {'on': 'tch', 'shot': 'full', 'move': 'push'}, [{'punch': 0.14, 'at': 'Pop quiz.'}], setOpts={'board': 'POP QUIZ'})
shot('classroom', ['*Clap.*', 'The teacher', 'danced.'],
     {'tch': {'spot': 'teacher', 'expr': 'blank', 'do': dance('danced.', 5, 'shock')},
      },
     {'on': 'tch', 'shot': 'full', 'move': 'push'}, [{'sfx': 'clap', 'at': 'Clap.'}, {'punch': 0.15, 'at': 'Clap.'}], setOpts={'board': 'POP QUIZ'})
shot('classroom', ['For the', '*whole*', 'test.'],
     {'tch': {'spot': 'teacher', 'expr': 'dizzy', 'do': dance(0, 6, 'dizzy')},
      },
     {'on': 'tch', 'shot': 'full', 'move': 'push'}, [{'icon': 'note', 'on': 'tch', 'at': 0, 'dur': 1.4}], setOpts={'board': 'POP QUIZ'})
shot('plaza', ['Tuesday.', 'A speeding', '*ticket.*'],
     {'cop': {'at': [1.4, 0, 8.6], 'face': 'heroI', 'expr': 'angry', 'do': [{'do': 'point', 'at': 'ticket.', 'dur': 0.8}]},
      'heroI': {'at': [-1.4, 0, 8.6], 'face': 'cop', 'expr': 'nervous'}},
     {'on': ['heroI', 'cop'], 'shot': 'full', 'from': 'front-left', 'move': 'push'})
shot('plaza', ['*Clap.*', 'No ticket.', 'Just *moves.*'],
     {'cop': {'at': [1.4, 0, 8.6], 'face': 'front', 'expr': 'shock', 'do': dance('Clap.', 6, 'cringe')},
      'heroI': {'at': [-1.4, 0, 8.6], 'face': 'cop', 'expr': 'smirk', 'do': clap('Clap.')}},
     {'on': ['heroI', 'cop'], 'shot': 'full', 'move': 'push'}, [{'sfx': 'swish', 'at': 'moves.'}])
shot('living_room', ['Wednesday.', '"Clean your', '*room!*"'],
     {'mom': {'spot': 'center', 'face': 'heroI', 'expr': 'furious', 'do': [{'do': 'talk', 'at': 0, 'dur': 1.2}]},
      },
     {'on': 'mom', 'shot': 'full', 'move': 'push'}, [{'icon': 'anger', 'on': 'mom', 'at': 'room!', 'dur': 0.8}])
shot('living_room', ['*Clap.*', 'Mom danced', 'till *dinner.*'],
     {'mom': {'spot': 'center', 'face': 'front', 'expr': 'shock', 'do': dance('Clap.', 6, 'dizzy')}},
     {'on': 'mom', 'shot': 'full', 'move': 'push'}, [{'sfx': 'clap', 'at': 'Clap.'}, {'title': 'TILL DINNER', 'at': 'dinner.', 'dur': 0.6}])
# ---------------- ACT 3: business
shot('plaza', ['Thursday,', 'he started', 'a *business.*'],
     {'heroI': {'spot': 'podium', 'expr': 'proud', 'hold': {'type': 'mic', 'arm': 'R'}}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, setOpts={'stage': True})
shot('plaza', ['Boring party?', '*Clap.*', 'Instant *party.*'],
     {'p1': {'at': [-1.8, 0, 8], 'face': 'front', 'expr': 'blank', 'do': dance('Clap.', 6)},
      'p2': {'at': [0, 0, 8.6], 'face': 'front', 'expr': 'blank', 'do': dance('Clap.', 6)},
      'p3': {'at': [1.8, 0, 8], 'face': 'front', 'expr': 'sleepy', 'do': dance('Clap.', 6, 'laugh')}},
     {'on': ['p1', 'p3'], 'shot': 'full', 'move': 'push'}, [{'sfx': 'clap', 'at': 'Clap.'}, {'flash': True, 'at': 'party.'}])
shot('plaza', ['He became', 'the most *famous*', 'DJ in town.'],
     {'heroI': {'spot': 'podium', 'expr': 'cool', 'do': [{'do': 'cheer', 'at': 'famous', 'dur': 1.0}]}},
     {'on': 'heroI', 'shot': 'medium', 'angle': 'low', 'move': 'push'},
     [{'icon': 'dollar', 'on': 'heroI', 'at': 'famous', 'dur': 1.2}, {'sparkle': 'heroI', 'at': 'DJ in town.'}],
     setOpts={'stage': True}, props=[{'type': 'money', 'at': [0.8, 1.4, 2.2]}, {'type': 'trophy', 'at': [-0.8, 1.4, 2.2]}])
# ---------------- ACT 4: it spreads
shot('plaza', ["Then came", "the mayor's", '*big speech.*'],
     {'mayor': {'spot': 'podium', 'expr': 'proud', 'do': [{'do': 'talk', 'at': 0, 'dur': 1.5}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, setOpts={'stage': True})
shot('plaza', ['"Thank you', 'all for', '*coming."*'],
     {'mayor': {'spot': 'podium', 'expr': 'happy', 'do': [{'do': 'bow', 'at': 'coming."', 'dur': 0.8}]}},
     {'on': 'mayor', 'shot': 'close', 'move': 'push'}, setOpts={'stage': True})
shot('plaza', ['And someone', 'in the crowd...', '*clapped.*'],
     {'p2': {'at': [0, 0, 9.4], 'face': 'front', 'expr': 'happy', 'do': clap('clapped.')},
      'p1': {'at': [-1.6, 0, 9.0], 'face': 'front', 'expr': 'blank', 'do': [{'expr': 'shock', 'at': 'clapped.'}]},
      'p3': {'at': [1.6, 0, 9.0], 'face': 'front', 'expr': 'blank', 'do': [{'expr': 'shock', 'at': 'clapped.'}]}},
     {'on': ['p1', 'p3'], 'shot': 'full', 'move': 'push'}, [{'punch': 0.2, 'at': 'clapped.'}, {'icon': 'clap', 'on': 'p2', 'at': 'clapped.', 'dur': 0.8}])
shot('plaza', ['The whole', 'crowd', '*danced.*'],
     {'p1': {'at': [-1.8, 0, 7.6], 'face': 'front', 'do': dance(0.2, 6)}, 'p2': {'at': [0, 0, 8.4], 'face': 'front', 'do': dance(0.1, 6, 'laugh')},
      'p3': {'at': [1.8, 0, 7.6], 'face': 'front', 'do': dance(0.3, 6, 'shock')}, 'p4': {'at': [-0.9, 0, 9.6], 'face': 'front', 'do': dance(0.2, 6)},
      'cop': {'at': [0.9, 0, 9.6], 'face': 'front', 'do': dance(0.4, 6, 'cringe')}},
     {'on': [0, 1.6, 8.4], 'shot': 'wide', 'angle': 'high', 'move': 'push'}, [{'sfx': 'applause', 'at': 0}])
shot('plaza', ['So they', '*clapped*', 'for the dancing.'],
     {'p1': {'at': [-1.4, 0, 8], 'face': 'front', 'expr': 'happy', 'do': clap('clapped') + dance('dancing.', 4)},
      'p3': {'at': [1.4, 0, 8], 'face': 'front', 'expr': 'happy', 'do': clap('clapped') + dance('dancing.', 4, 'dizzy')}},
     {'on': ['p1', 'p3'], 'shot': 'full', 'move': 'push'}, [{'icon': 'clap', 'on': 'p1', 'at': 'clapped', 'dur': 0.8}])
shot('plaza', ['More dancing.', '*More* clapping.'],
     {'mayor': {'at': [0, 0, 8], 'face': 'front', 'expr': 'dizzy', 'do': dance(0, 6, 'dizzy')}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'handheld'}, [{'shake': 0.1, 'at': 'More'}])
shot('street', ['It spread', 'through the', '*whole town.*'],
     {'sp1': {'at': [-1.4, .3, 5.8], 'face': 'front', 'do': dance(0, 6)}, 'sp2': {'at': [0, .3, 6.4], 'face': 'front', 'do': dance(0.2, 6, 'laugh')},
      'sp3': {'at': [1.4, .3, 5.8], 'face': 'front', 'do': dance(0.1, 6, 'shock')}},
     {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'pull', 'look': [0, 0.7, 0]})
shot('office', ['Offices', '*danced.*'],
     {'w1': {'spot': 'center', 'face': 'front', 'do': dance(0, 5, 'cringe')}, 'w2': {'spot': 'cooler', 'face': 'front', 'do': dance(0.1, 5, 'angry')}},
     {'on': 'w1', 'shot': 'full', 'move': 'push'})
shot('clinic', ['Dentists', '*danced.*'],
     {'dent': {'at': [0, 0, 1.6], 'face': 'front', 'do': dance(0, 5, 'laugh')}},
     {'on': 'dent', 'shot': 'full', 'move': 'push'}, [{'icon': 'note', 'on': 'dent', 'at': 'danced.', 'dur': 0.8}])
shot('classroom', ['Schools', '*danced.*'],
     {'s1': {'spot': 'center', 'face': 'front', 'do': dance(0, 5)}, 's2': {'at': [-1.6, 0, 1.2], 'face': 'front', 'do': dance(0.1, 5, 'laugh')},
      's3': {'at': [1.6, 0, 1.2], 'face': 'front', 'do': dance(0.2, 5)}},
     {'on': 's1', 'shot': 'wide', 'move': 'push'}, setOpts={'board': 'DANCE'})
shot('plaza', ['Nobody', 'could', '*stop.*'],
     {'p4': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'cry', 'do': dance(0, 6, 'cry')}},
     {'on': 'p4', 'shot': 'medium', 'move': 'push'}, [{'icon': 'sweat', 'on': 'p4', 'at': 'stop.', 'dur': 1.0}])
shot('plaza', ['For', 'three', '*days.*'],
     {'p1': {'at': [-1.4, 0, 8], 'face': 'front', 'do': dance(0, 6, 'sleepy')}, 'p3': {'at': [1.4, 0, 8], 'face': 'front', 'do': dance(0, 6, 'sleepy')}},
     {'on': ['p1', 'p3'], 'shot': 'full', 'move': 'push'},
     [{'flicker': ['day', 'night'], 'at': 0, 'every': 0.22, 'until': 'end'}, {'icon': 'zzz', 'on': 'p1', 'at': 'days.', 'dur': 1.0}], mood='night')
# ---------------- ACT 5: the law
shot('plaza', ['So the mayor', 'made a', '*new law.*'],
     {'mayor': {'spot': 'podium', 'expr': 'furious', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'new law.', 'times': 2}]}},
     {'on': 'mayor', 'shot': 'close', 'move': 'push'}, setOpts={'stage': True})
shot('plaza', ['No.', 'More.', '*Clapping.*'],
     {'mayor': {'spot': 'podium', 'expr': 'angry', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': '#0'}, {'do': 'slam', 'at': '#1'}, {'do': 'slam', 'at': '#2'}]}},
     {'on': 'mayor', 'shot': 'close', 'move': 'push'}, [dict(NOCLAP, at='Clapping.')], setOpts={'stage': True})
shot('street', ['Hands', 'in', '*pockets.*'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'nervous'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'blank'},
      'sp3': {'at': [0, .3, 6.6], 'face': 'front', 'expr': 'sus'}},
     {'on': [0, 2.1, 6.2], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}, [dict(NOCLAP, at=0, instant=True)])
shot('plaza', ['Concerts?', '*Silent.*'],
     {'p1': {'at': [-1.4, 0, 8.4], 'face': 'front', 'expr': 'blank'}, 'p2': {'at': [0, 0, 8.8], 'face': 'front', 'expr': 'blank'},
      'p3': {'at': [1.4, 0, 8.4], 'face': 'front', 'expr': 'blank'}},
     {'on': ['p1', 'p3'], 'shot': 'full', 'move': 'static'}, [{'icon': 'dots', 'on': 'p2', 'at': 'Silent.', 'dur': 1.0}])
shot('living_room', ['Birthdays?', '*Awkward.*'],
     {'p3': {'spot': 'sofa', 'expr': 'blank'}, 'p1': {'spot': 'center', 'face': 'front', 'expr': 'cringe'}},
     {'on': 'p1', 'shot': 'full', 'move': 'push'}, [{'icon': 'dots', 'on': 'p1', 'at': 'Awkward.', 'dur': 1.0}],
     props=[{'type': 'cake', 'at': [1.7, 0, 0.8]}])
shot('street', ["Captain's", 'business', 'was *over.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'sad', 'do': [{'do': 'shrug', 'at': 'over.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'pull'}, [{'sfx': 'boop', 'at': 'over.'}], mood='sunset')
# ---------------- ACT 6: grandma
shot('living_room', ['Then came', "grandma's", '*90th birthday.*'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'happy', 'do': [{'do': 'wave', 'at': 0, 'dur': 0.8}]}},
     {'on': 'gma', 'shot': 'full', 'move': 'push'}, [{'icon': 'heart', 'on': 'gma', 'at': '90th birthday.', 'dur': 1.0}],
     props=[{'type': 'cake', 'at': [1.7, 0, 0.8]}, {'type': 'balloon', 'at': [-1.4, 0, 1.0]}])
shot('living_room', ['She blew out', 'the', '*candles.*'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'happy'}},
     {'on': ['gma'], 'shot': 'full', 'from': 'front-right', 'move': 'push'}, [{'sfx': 'whoosh', 'at': 'candles.'}, {'sparkle': 'gma', 'at': 'candles.'}],
     props=[{'type': 'cake', 'at': [1.7, 0, 0.8]}])
shot('living_room', ['Nobody', '*moved.*'],
     {'heroI': {'spot': 'sofa', 'expr': 'nervous'}, 'gpa': {'spot': 'sofa2', 'expr': 'nervous'}, 'mom': {'spot': 'center', 'face': 'front', 'expr': 'strain'}},
     {'on': ['heroI', 'mom'], 'shot': 'wide', 'move': 'static'}, [{'icon': 'sweat', 'on': 'mom', 'at': 'moved.', 'dur': 1.0}, dict(NOCLAP, at=0, instant=True)])
shot('living_room', ['Then', 'baby cousin', 'looked at', '*his hands.*'],
     {'baby': {'spot': 'center', 'face': 'front', 'expr': 'surprised', 'do': [{'do': 'look', 'at': 'his hands.', 'dur': 0.8}]}},
     {'on': 'baby', 'shot': 'medium', 'move': 'push'}, [{'icon': 'question', 'on': 'baby', 'at': 'his hands.', 'dur': 0.8}])
shot('living_room', ['*Clap.*'],
     {'baby': {'spot': 'center', 'face': 'front', 'expr': 'laugh', 'do': clap('Clap.')}},
     {'on': 'baby', 'shot': 'close', 'move': 'zoom-in'}, [{'punch': 0.25, 'at': 'Clap.'}, {'flash': True, 'at': 'Clap.'}], hold=0.5)
shot('living_room', ['Grandma', '*danced.*'],
     {'gma': {'spot': 'center', 'face': 'front', 'do': dance('danced.', 6, 'laugh')}},
     {'on': 'gma', 'shot': 'full', 'move': 'push'}, [{'icon': 'note', 'on': 'gma', 'at': 'danced.', 'dur': 1.2}])
shot('living_room', ['The whole', 'family', '*danced.*'],
     {'gma': {'spot': 'center', 'face': 'front', 'do': dance(0, 6, 'laugh')}, 'heroI': {'at': [-1.6, 0, 1.0], 'face': 'front', 'do': dance(0.1, 6, 'shock')},
      'gpa': {'at': [1.6, 0, 1.0], 'face': 'front', 'do': dance(0.2, 6, 'dizzy')}},
     {'on': ['heroI', 'gpa'], 'shot': 'full', 'move': 'push'})
shot('plaza', ['Then the', '*whole town*', 'danced.'],
     {'p1': {'at': [-1.8, 0, 7.6], 'face': 'front', 'do': dance(0, 6)}, 'p2': {'at': [0, 0, 8.4], 'face': 'front', 'do': dance(0.1, 6, 'laugh')},
      'p3': {'at': [1.8, 0, 7.6], 'face': 'front', 'do': dance(0.2, 6)}, 'mayor': {'at': [0, 0, 9.8], 'face': 'front', 'do': dance(0.3, 6, 'furious')}},
     {'on': [0, 1.6, 8.4], 'shot': 'wide', 'angle': 'high', 'move': 'crane-up'}, [{'sfx': 'applause', 'at': 0}], mood='sunset')
# ---------------- ACT 7: button
shot('plaza', ['That was', 'three', 'years ago.'], {}, {'on': [0, 1.6, 8], 'shot': 'wide', 'move': 'static'},
     [{'title': '3 YEARS LATER', 'at': 0, 'dur': 2.2}], mood='sunset')
shot('living_room', ['Grandma', 'is *still*', 'dancing.'],
     {'gma': {'spot': 'center', 'face': 'front', 'do': dance(0, 6, 'cool')}},
     {'on': 'gma', 'shot': 'full', 'move': 'push'}, [{'sparkle': 'gma', 'at': 'still'}])
shot('clinic', ['Her doctor', "says she's", 'never been *healthier.*'],
     {'doc': {'at': [1.3, 0, 1.4], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'nod', 'at': 0, 'dur': 0.8}]},
      'gma': {'at': [-1.3, 0, 1.4], 'face': 'front', 'do': dance(0, 6, 'happy')}},
     {'on': ['gma', 'doc'], 'shot': 'full', 'move': 'push'}, [{'icon': 'check', 'on': 'doc', 'at': 'healthier.', 'dur': 1.0}])
shot('clinic', ['Then he', '*clapped.*'],
     {'doc': {'at': [1.3, 0, 1.4], 'face': 'front', 'expr': 'happy', 'do': clap('clapped.') + dance('clapped.+0.3', 5, 'shock')},
      'gma': {'at': [-1.3, 0, 1.4], 'face': 'front', 'do': dance(0, 6, 'laugh')}},
     {'on': ['gma', 'doc'], 'shot': 'full', 'move': 'push'}, [{'punch': 0.2, 'at': 'clapped.'}], hold=0.8, out='fade')

story = {'title': 'Clap Town',
         'logline': 'In a town where every clap makes everyone who hears it dance, Captain turns it into a business until grandma\'s birthday.',
         'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
json.dump(story, open(OUT, 'w'))
print(len(shots), 'shots')
