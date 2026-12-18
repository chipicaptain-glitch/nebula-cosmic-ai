import json, base64, sys
# Sleepwalk Town: at night, everyone sleepwalks into their dream job.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()
VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
def V(**kw):
    d = dict(VY); d.update(kw); return d
PJ = dict(shirt='#9ad0ff', pants='#9ad0ff', shirtDesign='star', accent='#ffffff')
cast = {'cap': V(**PJ), 'capK': V(hat='crown', hatColor='#ffd400', cape='#c0182b', **PJ),
        'cop': {'preset': 'cop'}, 'copB': {'preset': 'cop', 'hat': 'bunny', 'hatColor': '#ffb6d9', 'shirt': '#ffb6d9', 'shirtDesign': 'heart'},
        'mom': {'preset': 'mom'}, 'momR': {'preset': 'mom', 'hat': 'cowboy', 'hatColor': '#8a5a2b', 'shirt': '#c0392b', 'shirtDesign': 'stripe'},
        'tch': {'preset': 'teacher'}, 'tchS': {'preset': 'teacher', 'mic': True, 'shirt': '#ffd400', 'shirtDesign': 'star', 'extras': ['shades']},
        'mayor': {'preset': 'mayor'}, 'dent': {'preset': 'dentist'}, 'mayorP': {'preset': 'mayor', **PJ, 'hat': 'party', 'hatColor': '#2b9bd8'}}
cast['tchS'].pop('mic')
shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='night', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)
def sw(a, b, pos, at, face='front', ea='asleep', eb='asleep', act=None, adur=2.0):
    B = {'at': pos, 'face': face, 'expr': eb, 'hidden': True, 'do': [{'do': 'appear', 'at': at}]}
    if act: B['do'].append({'do': act, 'at': at + '+0.2', 'dur': adur})
    return {a: {'at': pos, 'face': face, 'expr': ea, 'do': [{'do': 'vanish', 'at': at}]}, b: B}
def magic(at, *who):
    return [{'sfx': 'poof', 'at': at}, {'flash': True, 'at': at}] + [{'sparkle': w, 'at': at} for w in who]
Z = 8.4
ONE = lambda who, sh='full', mv='push', **kw: dict({'on': who, 'shot': sh, 'move': mv}, **kw)
zz = lambda who, at: {'icon': 'zzz', 'on': who, 'at': at, 'dur': 1.4}
# ---- ACT 1
shot('street', ['In this town,', 'at midnight,', 'everyone *sleepwalks.*'], {}, {'on': [0, 1.2, 6.0], 'shot': 'wide', 'move': 'push'},
     [{'title': '12:00 AM', 'at': 'at midnight,', 'dur': 1.2}, {'sfx': 'snore', 'at': 'sleepwalks.'}])
shot('plaza', ['Straight to', 'their', '*dream job.*'],
     {'mom': {'at': [-0.9, 0, Z - 0.6], 'face': 'front', 'expr': 'asleep', 'do': [{'do': 'walk', 'to': [-0.9, 0, Z + 0.6], 'at': 0, 'dur': 2.4}]},
      'cop': {'at': [0.9, 0, Z - 0.6], 'face': 'front', 'expr': 'asleep', 'do': [{'do': 'walk', 'to': [0.9, 0, Z + 0.6], 'at': 0, 'dur': 2.4}]}},
     {'on': ['mom', 'cop'], 'shot': 'full', 'move': 'pull'}, [zz('mom', 'dream job.'), zz('cop', 'dream job.')])
shot('plaza', ['The cop', 'dreams of being', 'a *ballerina.*'], sw('cop', 'copB', [0, 0, Z], 'ballerina.', act='spin', adur=2.2),
     ONE('cop'), magic('ballerina.', 'copB') + [{'icon': 'note', 'on': 'copB', 'at': 'ballerina.+0.4', 'dur': 1.4}])
shot('plaza', ['Mom', 'dreams of being', 'a *cowgirl.*'], sw('mom', 'momR', [0, 0, Z], 'cowgirl.', act='dance', adur=2.2),
     ONE('mom'), magic('cowgirl.', 'momR') + [{'say': 'Yeehaw...zzz', 'on': 'momR', 'at': 'cowgirl.+0.4', 'dur': 1.4}])
shot('classroom', ['The teacher', 'dreams of being', 'a *rock star.*'], sw('tch', 'tchS', [0, 0, 2.6], 'rock star.', act='dance', adur=2.2),
     ONE('tch'), magic('rock star.', 'tchS') + [{'sfx': 'applause', 'at': 'rock star.+0.3'}], setOpts={'board': 'ROCK ON'})
shot('plaza', ['The mayor', 'dreams of being', '*five years old.*'], sw('mayor', 'mayorP', [0, 0, Z], 'five years old.', act='jump', adur=1.0),
     ONE('mayor'), magic('five years old.', 'mayorP') + [{'sfx': 'boing', 'at': 'five years old.+0.3'}])
shot('clinic', ['The dentist', 'dreams of being', '*a dentist.*'], {'dent': {'spot': 'doctor', 'expr': 'asleep', 'do': [{'do': 'nod', 'at': 'a dentist.', 'dur': 1.0}]}},
     ONE('dent'), [zz('dent', 'dreams of being'), {'sfx': 'boop', 'at': 'a dentist.'}])
shot('clinic', ['He', 'really', '*loves his job.*'], {'dent': {'spot': 'doctor', 'expr': 'love'}},
     ONE('dent', 'medium', 'zoom-in'), [{'icon': 'heart', 'on': 'dent', 'at': 'loves his job.', 'dur': 1.2}])
# ---- ACT 2: Captain
shot('bedroom', ['And Captain Story?', 'He', '*dreams big.*'], {'cap': {'spot': 'bedside', 'face': 'front', 'expr': 'asleep', 'do': [{'do': 'sleepstand', 'at': 0, 'dur': 2.6}]}},
     ONE('cap'), [zz('cap', 'dreams big.'), {'bulb': 'cap', 'at': 'dreams big.'}])
shot('street', ['He sleepwalked', 'all the way to', '*the town hall.*'],
     {'cap': {'at': [-1.4, .3, 6.0], 'face': 'right', 'expr': 'asleep', 'do': [{'do': 'walk', 'to': [1.4, .3, 6.0], 'at': 0, 'dur': 3.0}]}},
     {'on': [0, 1.0, 6.0], 'shot': 'wide', 'move': 'track-right'}, [zz('cap', 'all the way to')])
shot('plaza', ['Climbed', 'onto the stage.', 'And dreamed he was...'], {'cap': {'spot': 'podium', 'expr': 'asleep'}},
     {'on': 'cap', 'shot': 'medium', 'angle': 'eye', 'from': 'front-right', 'move': 'push'}, [{'sfx': 'riser', 'at': 'And dreamed he was...'}], setOpts={'stage': True})
shot('plaza', ['*the KING.*'], sw('cap', 'capK', None, 'the KING.'), {'on': 'cap', 'shot': 'medium', 'angle': 'eye', 'from': 'front-right', 'move': 'zoom-in'},
     magic('the KING.', 'capK') + [{'stamp': 'KING', 'at': 'the KING.+0.3'}, {'sfx': 'applause', 'at': 'the KING.+0.2'}], setOpts={'stage': True}, hold=0.6)
shot('plaza', ['He gave', 'a speech.', '*In his sleep.*'],
     {'capK': {'spot': 'podium', 'expr': 'asleep', 'do': [{'do': 'talk', 'at': 'a speech.', 'dur': 2.4}]}},
     {'on': 'capK', 'shot': 'medium', 'angle': 'eye', 'from': 'front-right', 'move': 'push'},
     [zz('capK', 'In his sleep.'), {'say': 'Free pizza... zzz... no homework...', 'on': 'capK', 'at': 'a speech.', 'dur': 2.2}], setOpts={'stage': True})
shot('plaza', ['Everyone', 'cheered.', '*In their sleep.*'],
     {'copB': {'at': [-1.5, 0, Z + 0.4], 'face': 'front', 'expr': 'asleep', 'do': [{'do': 'clap', 'at': 'cheered.', 'dur': 1.4}]},
      'momR': {'at': [0, 0, Z + 0.9], 'face': 'front', 'expr': 'asleep', 'do': [{'do': 'cheer', 'at': 'cheered.', 'dur': 1.4}]},
      'mayorP': {'at': [1.5, 0, Z + 0.4], 'face': 'front', 'expr': 'asleep', 'do': [{'do': 'clap', 'at': 'cheered.', 'dur': 1.4}]}},
     {'on': ['copB', 'mayorP'], 'shot': 'full', 'move': 'push'}, [{'sfx': 'applause', 'at': 'cheered.'}, zz('momR', 'In their sleep.')])
shot('plaza', ['And they', '*voted.*'], {}, {'on': [0, 1.2, 7.0], 'shot': 'wide', 'move': 'push'},
     [{'stamp': '100% YES', 'at': 'voted.'}, {'sfx': 'stamp', 'at': 'voted.'}], setOpts={'stage': True})
# ---- ACT 3: morning
shot('plaza', ['Then', 'the sun', '*came up.*'], {}, {'on': [0, 1.6, 7.0], 'shot': 'wide', 'move': 'crane-up'},
     [{'mood': 'day', 'at': 'came up.'}, {'sfx': 'alert', 'at': 'came up.'}])
shot('plaza', ['Everyone', 'woke up', '*in costumes.*'],
     {'copB': {'at': [-1.2, 0, Z + 0.6], 'face': 'front', 'expr': 'asleep', 'do': [{'expr': 'shock', 'at': 'woke up'}]},
      'momR': {'at': [0, 0, Z + 0.9], 'face': 'front', 'expr': 'asleep', 'do': [{'expr': 'cringe', 'at': 'woke up'}]},
      'mayorP': {'at': [1.2, 0, Z + 0.6], 'face': 'front', 'expr': 'asleep', 'do': [{'expr': 'shock', 'at': 'woke up'}]}},
     {'on': ['copB', 'mayorP'], 'shot': 'full', 'move': 'push'}, [{'shake': 0.12, 'at': 'woke up'}, {'icon': 'interrobang', 'on': 'momR', 'at': 'in costumes.', 'dur': 1.2}], mood='day')
shot('plaza', ['The cop', '*in a tutu.*'], {'copB': {'at': [0, 0, Z], 'face': 'front', 'expr': 'cringe', 'do': [{'do': 'facepalm', 'at': 'in a tutu.', 'dur': 1.4}]}},
     ONE('copB', 'medium', 'zoom-in'), [{'sfx': 'boing', 'at': 'in a tutu.'}], mood='day')
shot('plaza', ['The mayor', 'woke up', '*sucking his thumb.*'], {'mayorP': {'at': [0, 0, Z], 'face': 'front', 'expr': 'cringe', 'do': [{'do': 'shrug', 'at': 'sucking his thumb.', 'dur': 1.2}]}},
     ONE('mayorP', 'medium', 'zoom-in'), [{'icon': 'sweat', 'on': 'mayorP', 'at': 'sucking his thumb.', 'dur': 1.0}], mood='day')
shot('plaza', ['And Captain', 'woke up', 'as *the new mayor.*'],
     {'capK': {'spot': 'podium', 'expr': 'asleep', 'do': [{'expr': 'shock', 'at': 'woke up'}]}},
     {'on': 'capK', 'shot': 'medium', 'angle': 'eye', 'from': 'front-right', 'move': 'zoom-in'},
     [{'stamp': 'MAYOR', 'at': 'the new mayor.'}, {'sfx': 'applause', 'at': 'the new mayor.'}], setOpts={'stage': True}, mood='day')
shot('plaza', ['His first law:', '*bedtime*', 'is now at noon.'],
     {'capK': {'spot': 'podium', 'expr': 'evil', 'do': [{'do': 'slam', 'at': 'bedtime', 'dur': 0.8}]}},
     {'on': 'capK', 'shot': 'medium', 'angle': 'eye', 'from': 'front-right', 'move': 'push'},
     [{'sign': {'text': 'NAP\nTIME', 'icon': 'sleep'}, 'at': 'is now at noon.', 'until': 'end'}], setOpts={'stage': True}, mood='day', hold=1.0, out='fade')
story = {'title': 'Sleepwalk Town', 'logline': 'In a town where everyone sleepwalks into their dream job at midnight, Captain Story dreams he is king.', 'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
# podium swap: both on podium spot
sh = [x for x in shots if x['lines'] == ['*the KING.*']][0]
for k in sh['cast']:
    sh['cast'][k].pop('at'); sh['cast'][k]['spot'] = 'podium'; sh['cast'][k].pop('face')
# street: small Captain
cast['scap'] = dict(cast['cap'], scale=0.4)
for x in shots:
    if x['set'] == 'street' and 'cap' in x['cast']:
        x['cast']['scap'] = x['cast'].pop('cap')
        for f in x.get('fx', []):
            if f.get('on') == 'cap': f['on'] = 'scap'
json.dump(story, open(OUT, 'w')); print(len(shots), 'shots')
