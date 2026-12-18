import json, base64, sys
# Grown-up Day: once a year, kids do the adults' jobs and adults go to school.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()
VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
def V(**kw):
    d = dict(VY); d.update(kw); return d
BOSS = V(shirt='#1b1f2e', pants='#1b1f2e', shirtDesign='suit', accent='#d8232a', extras=['shades', 'stache'])
cast = {'cap': V(), 'capB': BOSS,
        'p1': {'preset': 'girl'}, 'p1Doc': {'preset': 'girl', 'shirt': '#ffffff', 'shirtDesign': 'coat', 'extras': ['glasses']},
        'p2': {'preset': 'boy'}, 'p2Cop': {'preset': 'boy', 'hat': 'police', 'hatColor': '#1f3a8a', 'shirt': '#1f3a8a', 'shirtDesign': 'police'},
        'dad': {'preset': 'dad'}, 'dadK': {'preset': 'dad', 'hat': 'cap_back', 'hatColor': '#e8352e', 'shirt': '#ffd400', 'shirtDesign': 'star'},
        'tch': {'preset': 'teacher'}, 'tchK': {'preset': 'teacher', 'hat': 'party', 'hatColor': '#2b9bd8', 'shirt': '#ff8c1a', 'shirtDesign': 'number:7'},
        'mayK': {'preset': 'mayor', 'hat': 'cap', 'hatColor': '#2ecc71', 'shirt': '#9ad0ff', 'shirtDesign': 'stripe'},
        'gma': {'preset': 'grandma', 'expr': 'happy'}, 'gmaK': {'preset': 'grandma', 'hat': 'party', 'hatColor': '#ff4fa3'}}
shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)
def swap(a, b, pos, at, face='front', ea='happy', eb='proud'):
    return {a: {'at': pos, 'face': face, 'expr': ea, 'do': [{'do': 'vanish', 'at': at}]},
            b: {'at': pos, 'face': face, 'expr': eb, 'hidden': True, 'do': [{'do': 'appear', 'at': at}]}}
def magic(at, *who):
    return [{'sfx': 'poof', 'at': at}, {'flash': True, 'at': at}] + [{'sparkle': w, 'at': at} for w in who]
Z = 8.4
ONE = lambda who, sh='medium', mv='push', **kw: dict({'on': who, 'shot': sh, 'move': mv}, **kw)
TWO = lambda a, b, mv='push': {'on': [a, b], 'shot': 'full', 'move': mv}
# ---- ACT 1
c = swap('p1', 'p1Doc', [-0.9, 0, Z], 'Grown-up Day.'); c.update(swap('dad', 'dadK', [0.9, 0, Z], 'Grown-up Day.', ea='blank', eb='laugh'))
shot('plaza', ['In this town,', 'once a year,', "it's *Grown-up Day.*"], c, TWO('p1', 'dad'),
     magic('Grown-up Day.', 'p1Doc', 'dadK') + [{'title': 'GROWN-UP DAY', 'style': 'banner', 'at': 'once a year,', 'dur': 1.4}])
shot('plaza', ['Kids', 'do the jobs.', 'Adults *go to school.*'],
     {'p1Doc': {'at': [-0.9, 0, Z], 'face': 'front', 'expr': 'proud', 'do': [{'do': 'salute', 'at': 'do the jobs.', 'dur': 1.0}]},
      'dadK': {'at': [0.9, 0, Z], 'face': 'front', 'expr': 'happy', 'hold': 'book', 'do': [{'do': 'jump', 'at': 'go to school.', 'dur': 0.8}]}},
     TWO('p1Doc', 'dadK'), [{'sfx': 'boing', 'at': 'go to school.'}])
c = swap('cap', 'capB', [0, 0, Z], 'the boss.', ea='evil', eb='cool')
shot('plaza', ['This year,', 'Captain Story', 'became *the boss.*'], c, ONE('cap', 'full'), magic('the boss.', 'capB') + [{'stamp': 'CEO', 'at': 'the boss.+0.4'}])
# ---- ACT 2: kids at work, adults at school
shot('office', ['Day one:', '*"Everyone gets', 'a pizza party!"*'],
     {'capB': {'at': [0, 0, 3.6], 'face': 'front', 'expr': 'laugh', 'do': [{'do': 'cheer', 'at': 'a pizza party!', 'dur': 1.0}]}},
     ONE('capB', 'full'), [{'sfx': 'applause', 'at': 'a pizza party!'}], props=[{'type': 'pizza', 'at': [-0.8, 0, 4.0]}, {'type': 'pizza', 'at': [0.8, 0, 4.0]}])
shot('street', ['The new cop', 'gave tickets', 'for *eating broccoli.*'],
     {'p2Cop': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'evil', 'hold': 'paper', 'scale': 0.4, 'do': [{'do': 'point', 'at': 'eating broccoli.', 'dur': 1.2}]}},
     {'on': 'p2Cop', 'shot': 'full', 'move': 'push'}, [{'stamp': 'ILLEGAL', 'at': 'eating broccoli.'}])
shot('clinic', ['The new doctor', 'prescribed', '*candy.*'],
     {'p1Doc': {'spot': 'doctor', 'expr': 'happy', 'do': [{'do': 'nod', 'at': 'candy.', 'dur': 1.0}]}},
     ONE('p1Doc', 'full'), [{'say': 'Three times a day!', 'on': 'p1Doc', 'at': 'candy.', 'dur': 1.4}])
shot('classroom', ['Meanwhile,', 'dad', '*failed math.*'],
     {'dadK': {'at': [0, 0, 2.6], 'face': 'front', 'expr': 'cry', 'do': [{'do': 'cry', 'at': 'failed math.', 'dur': 1.6}]}},
     ONE('dadK', 'full'), [{'stamp': 'F', 'at': 'failed math.'}], setOpts={'board': '7 x 8 = ?'})
shot('classroom', ['The teacher', 'got', '*detention.*'],
     {'tchK': {'at': [0, 0, 2.6], 'face': 'front', 'expr': 'angry', 'do': [{'do': 'slam', 'at': 'detention.', 'dur': 0.8}]}},
     ONE('tchK', 'full'), [{'stamp': 'DETENTION', 'at': 'detention.'}], setOpts={'board': 'NO TALKING'})
shot('plaza', ['And the mayor', 'had to', '*take a nap.*'],
     {'mayK': {'at': [0, 0, Z], 'face': 'front', 'expr': 'furious', 'do': [{'expr': 'asleep', 'at': 'take a nap.'}, {'do': 'sleepstand', 'at': 'take a nap.', 'dur': 2.0}]}},
     ONE('mayK', 'full'), [{'icon': 'zzz', 'on': 'mayK', 'at': 'take a nap.', 'dur': 1.4}, {'sfx': 'snore', 'at': 'take a nap.+0.4'}])
shot('classroom', ['Grandma', 'went back', 'to *kindergarten.*'],
     {'gmaK': {'at': [0, 0, 2.6], 'face': 'front', 'expr': 'laugh', 'do': [{'do': 'clap', 'at': 'kindergarten.', 'dur': 1.0}]}},
     ONE('gmaK', 'full'), [{'icon': 'heart', 'on': 'gmaK', 'at': 'kindergarten.', 'dur': 1.0}], setOpts={'board': 'A B C'})
shot('classroom', ['She stole', "everyone's", '*crayons.*'],
     {'gmaK': {'at': [0, 0, 2.6], 'face': 'front', 'expr': 'evil', 'hold': 'box', 'do': [{'do': 'sneak', 'to': [1.2, 0, 2.6], 'at': 'crayons.', 'dur': 1.4}]}},
     ONE('gmaK', 'full'), [{'sfx': 'swish', 'at': 'crayons.'}], setOpts={'board': 'A B C'})
# ---- ACT 3: being the boss is hard
shot('office', ['Day two.', 'The money', '*ran out.*'],
     {'capB': {'at': [0, 0, 3.6], 'face': 'front', 'expr': 'shock', 'do': [{'do': 'tremble', 'at': 'ran out.', 'dur': 1.4}]}},
     ONE('capB', 'medium', 'zoom-in'), [{'stamp': '$0', 'at': 'ran out.'}, {'sfx': 'alert', 'at': 'ran out.'}])
shot('office', ['Too many', '*pizza parties.*'],
     {'capB': {'at': [0, 0, 3.6], 'face': 'front', 'expr': 'cringe', 'do': [{'do': 'facepalm', 'at': 'pizza parties.', 'dur': 1.4}]}},
     ONE('capB', 'full'), [{'icon': 'sweat', 'on': 'capB', 'at': 'pizza parties.', 'dur': 1.0}],
     props=[{'type': 'pizza', 'at': [x, 0, 4.0 + (abs(x) % 0.6)]} for x in (-1.4, -0.7, 0.7, 1.4)])
shot('office', ['Emails.', 'Meetings.', '*More emails.*'],
     {'capB': {'at': [0, 0, 3.6], 'face': 'front', 'expr': 'dizzy', 'hold': 'laptop', 'do': [{'do': 'type', 'at': 0, 'dur': 3.0}]}},
     ONE('capB', 'medium', 'push'), [{'sfx': 'ding', 'at': 'Emails.'}, {'sfx': 'ding', 'at': 'Meetings.'}, {'sfx': 'ding', 'at': 'More emails.'}, {'stamp': '999+', 'at': 'More emails.'}])
shot('office', ['He missed', 'his', '*afternoon snack.*'],
     {'capB': {'at': [0, 0, 3.6], 'face': 'front', 'expr': 'sad'}}, ONE('capB', 'close', 'zoom-in'), [{'icon': 'cross', 'on': 'capB', 'at': 'afternoon snack.', 'dur': 1.0}])
shot('office', ['He missed', '*nap time.*'],
     {'capB': {'at': [0, 0, 3.6], 'face': 'front', 'expr': 'cry', 'do': [{'do': 'cry', 'at': 'nap time.', 'dur': 1.6}]}},
     ONE('capB', 'medium'), [{'icon': 'zzz', 'on': 'capB', 'at': 'nap time.', 'dur': 1.0}])
shot('office', ['So he', '*fired himself.*', "It didn't work."],
     {'capB': {'at': [0, 0, 3.6], 'face': 'front', 'expr': 'evil', 'do': [{'do': 'point', 'at': 'fired himself.', 'dur': 1.0}, {'expr': 'sad', 'at': "It didn't work."}]}},
     ONE('capB', 'medium'), [{'stamp': 'FIRED', 'at': 'fired himself.'}, {'sfx': 'boop', 'at': "It didn't work."}])
# ---- ACT 4
shot('classroom', ['Day three.', 'Captain', '*ran back to school.*'],
     {'capB': {'at': [1.8, 0, 2.6], 'face': 'left', 'expr': 'scared', 'do': [{'do': 'run', 'to': [0, 0, 2.6], 'at': 0, 'dur': 1.6}]},
      'tchK': {'at': [-1.2, 0, 2.6], 'face': 'front', 'expr': 'shock'}},
     TWO('tchK', 'capB'), [{'sfx': 'whoosh', 'at': 'ran back to school.'}], setOpts={'board': 'NO TALKING'})
shot('classroom', ['"Please!', 'Give me', '*HOMEWORK!*"'],
     {'capB': {'at': [0, 0, 2.6], 'face': 'front', 'expr': 'cry', 'do': [{'do': 'kneel', 'at': 'HOMEWORK!', 'dur': 1.4, 'hold': True}]}},
     ONE('capB', 'full', 'zoom-in'), [{'shake': 0.12, 'at': 'HOMEWORK!'}], setOpts={'board': 'NO TALKING'})
shot('classroom', ['He is', 'the first kid', '*to ever say that.*'],
     {'capB': {'at': [0, 0, 2.6], 'face': 'front', 'expr': 'cry'}}, ONE('capB', 'full'), [{'stamp': 'WORLD RECORD', 'at': 'to ever say that.'}],
     setOpts={'board': 'NO TALKING'})
shot('living_room', ['And dad?', 'He', '*never wants to leave school.*'],
     {'dadK': {'at': [0, 0, 1.6], 'face': 'front', 'expr': 'laugh', 'hold': 'phone', 'do': [{'do': 'dance', 'at': 'never wants to leave school.', 'dur': 1.8}]}},
     ONE('dadK', 'full'), [{'icon': 'note', 'on': 'dadK', 'at': 'never wants to leave school.', 'dur': 1.2}], hold=1.0, out='fade')
story = {'title': 'Grown-up Day', 'logline': 'Once a year kids do the jobs and adults go to school. Captain Story becomes the boss.', 'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
cast['sp2Cop'] = dict(cast['p2Cop'], scale=0.4)
for sh in shots:
    if 'p2Cop' in sh['cast'] and sh['set'] == 'street':
        e = sh['cast'].pop('p2Cop'); e.pop('scale', None); sh['cast']['sp2Cop'] = e; sh['camera']['on'] = 'sp2Cop'
json.dump(story, open(OUT, 'w')); print(len(shots), 'shots')
