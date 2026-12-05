import json, base64, sys
# Swap Day: once a year, whoever you bump into, you swap jobs with.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()
VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
def V(**kw):
    d = dict(VY); d.update(kw); return d
HOOD = dict(shirt='#7b3fc4', shirtDesign='hoodname:CAPTAIN|STORY', accent='#ffffff', hat='beanie', hatColor='#141418', headphones='#f4f4f4')
cast = {
    'cap': V(), 'capChef': V(hat='chef', hatColor='#ffffff', shirt='#ffffff', shirtDesign='chef', accent='#e8352e'),
    'capDent': V(hat=None, shirt='#ffffff', shirtDesign='coat', accent='#3aa0d8'),
    'capFarm': V(hat='cowboy', hatColor='#d9b25a', shirt='#c0392b', shirtDesign='overalls', accent='#2b6cb0'),
    'capRoo': V(hat='party', hatColor='#e8352e', shirt='#c0392b', shirtDesign='star', accent='#ffd400'),
    'p1': {'preset': 'girl'}, 'p1Cop': {'preset': 'girl', 'hat': 'police', 'hatColor': '#1f3a8a', 'shirt': '#1f3a8a', 'shirtDesign': 'police'},
    'cop': {'preset': 'cop'}, 'copKid': {'preset': 'cop', 'hat': 'cap_back', 'hatColor': '#2b9bd8', 'shirt': '#ff4fa3', 'shirtDesign': 'heart'},
    'chef': {'preset': 'chef'}, 'chefG': dict({'preset': 'chef'}, **HOOD),
    'mayor': {'preset': 'mayor'}, 'dad': {'preset': 'dad', 'scale': 0.4}, 'dent': {'preset': 'dentist'}, 'farmer': {'preset': 'farmer'},
}
cast['capDent'].pop('hat')
cast['sp1Cop'] = dict(cast['p1Cop'], scale=0.4)
shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)
def magic(at, *who):
    return [{'sfx': 'poof', 'at': at}, {'flash': True, 'at': at}] + [{'sparkle': w, 'at': at} for w in who]
Z = 8.6
def bump(a, b, a2, b2, at, ea='happy', eb='happy', ea2='shock', eb2='shock'):
    """a walks in from the left, b from the right; they bump at `at` and swap outfits"""
    A = {'at': [-1.8, 0, Z], 'face': 'right', 'expr': ea, 'do': [{'do': 'walk', 'to': [-0.45, 0, Z], 'at': 0, 'dur': 1.4}, {'do': 'vanish', 'at': at}]}
    B = {'at': [1.8, 0, Z], 'face': 'left', 'expr': eb, 'do': [{'do': 'walk', 'to': [0.45, 0, Z], 'at': 0, 'dur': 1.4}, {'do': 'vanish', 'at': at}]}
    A2 = {'at': [-0.45, 0, Z], 'face': 'front', 'expr': ea2, 'hidden': True, 'do': [{'do': 'appear', 'at': at}]}
    B2 = {'at': [0.45, 0, Z], 'face': 'front', 'expr': eb2, 'hidden': True, 'do': [{'do': 'appear', 'at': at}]}
    return {a: A, b: B, a2: A2, b2: B2}, [{'sfx': 'impact', 'at': at}, {'shake': 0.15, 'at': at}] + magic(at + '+0.05', a2, b2)
BC = {'on': [0, 1.2, Z], 'shot': 'full', 'move': 'push'}
ONE = lambda who, shot_='medium', mv='push': {'on': who, 'shot': shot_, 'move': mv}
# ---- ACT 1
shot('plaza', ['In this town,', 'once a year,', "it's *Swap Day.*"],
     {'p1': {'at': [-0.9, 0, Z], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'cheer', 'at': 'Swap Day.', 'dur': 1.0}]},
      'cop': {'at': [0.9, 0, Z], 'face': 'front', 'expr': 'nervous'}}, BC,
     [{'title': 'SWAP DAY', 'style': 'banner', 'at': 'Swap Day.', 'dur': 1.4}, {'sfx': 'applause', 'at': 'Swap Day.'}])
c, f = bump('p1', 'cop', 'p1Cop', 'copKid', 'swap jobs.', eb='blank', ea2='proud', eb2='shock')
shot('plaza', ['Bump into someone,', 'and you', '*swap jobs.*'], c, BC, f, hold=0.6)
shot('classroom', ['The cop', 'got', '*homework.*'],
     {'copKid': {'at': [0, 0, 2.6], 'face': 'front', 'expr': 'cry', 'hold': 'book', 'do': [{'do': 'cry', 'at': 'homework.', 'dur': 1.6}]}},
     ONE('copKid', 'full'), [{'stamp': 'F-', 'at': 'homework.'}], setOpts={'board': 'HOMEWORK\n99 + 1 = ?'})
shot('street', ['And the girl', 'gave her own dad', 'a *speeding ticket.*'],
     {'sp1Cop': {'at': [-0.7, .3, 6.0], 'face': 'right', 'expr': 'evil', 'hold': 'paper', 'do': [{'do': 'point', 'at': 'speeding ticket.', 'dur': 1.2}]},
      'dad': {'at': [0.7, .3, 6.0], 'face': 'left', 'expr': 'shock'}},
     {'on': ['sp1Cop', 'dad'], 'shot': 'full', 'move': 'push'}, [{'stamp': '$500', 'at': 'speeding ticket.'}])
shot('street', ['For walking', '*too fast.*'],
     {'dad': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'cry', 'do': [{'do': 'facepalm', 'at': 'too fast.', 'dur': 1.4}]}},
     {'on': 'dad', 'shot': 'medium', 'move': 'zoom-in'}, [{'icon': 'sweat', 'on': 'dad', 'at': 'too fast.', 'dur': 1.0}])
# ---- ACT 2: chef
c, f = bump('cap', 'chef', 'capChef', 'chefG', 'the chef.', ea='cool', eb='happy', ea2='shock', eb2='laugh')
shot('plaza', ['Captain Story', 'bumped into...', '*the chef.*'], c, BC, f, hold=0.6)
shot('living_room', ['The chef', 'played video games', '*all day.*'],
     {'chefG': {'spot': 'sofa', 'expr': 'laugh', 'hold': 'phone'}}, ONE('chefG', 'full'), [{'sfx': 'blip', 'at': 'all day.'}, {'icon': 'star', 'on': 'chefG', 'at': 'all day.', 'dur': 1.0}])
shot('living_room', ['Captain', 'had to cook', '*for the whole town.*'],
     {'capChef': {'at': [0, 0, 1.6], 'face': 'front', 'expr': 'scared', 'do': [{'do': 'panic', 'at': 'for the whole town.', 'dur': 1.6}]}},
     ONE('capChef', 'full'), [{'stamp': '500 ORDERS', 'at': 'for the whole town.'}])
shot('living_room', ['He made', 'one pizza.', 'It was *on fire.*'],
     {'capChef': {'at': [-0.4, 0, 1.6], 'face': 'front', 'expr': 'shock', 'hold': {'type': 'pizza', 'arm': 'R'}, 'do': [{'do': 'tremble', 'at': 'on fire.', 'dur': 1.4}]}},
     ONE('capChef', 'medium', 'zoom-in'), [{'icon': 'fire', 'on': 'capChef', 'at': 'on fire.', 'dur': 1.4}, {'sfx': 'alert', 'at': 'on fire.'}])
# ---- dentist
c, f = bump('capChef', 'dent', 'capDent', 'mayor', 'the dentist.', ea='scared', eb='smile', ea2='shock', eb2='blank')
c.pop('mayor'); c['dentX'] = c.pop('dent')
cast['dentX'] = cast['dent']
c['dentChef'] = {'at': [0.45, 0, Z], 'face': 'front', 'expr': 'happy', 'hidden': True, 'do': [{'do': 'appear', 'at': 'the dentist.'}]}
cast['dentChef'] = {'preset': 'dentist', 'hat': 'chef', 'hatColor': '#ffffff', 'shirt': '#ffffff', 'shirtDesign': 'chef'}
f = [x for x in f if x.get('sparkle') != 'mayor'] + [{'sparkle': 'dentChef', 'at': 'the dentist.'}]
shot('plaza', ['He ran,', 'and bumped into...', '*the dentist.*'], c, BC, f, hold=0.6)
shot('clinic', ['First patient:', '*the mayor.*'],
     {'mayor': {'spot': 'chair', 'expr': 'nervous'}, 'capDent': {'spot': 'doctor', 'expr': 'nervous'}},
     {'on': ['capDent', 'mayor'], 'shot': 'full', 'move': 'push'}, [{'icon': 'sweat', 'on': 'capDent', 'at': 'the mayor.', 'dur': 1.0}])
shot('clinic', ['"Open wide."', 'Captain pulled', '*the wrong tooth.*'],
     {'mayor': {'spot': 'chair', 'expr': 'shock'}, 'capDent': {'spot': 'doctor', 'expr': 'strain', 'do': [{'do': 'stretch', 'at': 'the wrong tooth.', 'dur': 1.0}]}},
     {'on': ['capDent', 'mayor'], 'shot': 'full', 'move': 'push'}, [{'sfx': 'pop', 'at': 'the wrong tooth.'}, {'stamp': 'OOPS', 'at': 'the wrong tooth.+0.3'}])
shot('plaza', ['Now the mayor', 'whistles', '*when he talks.*'],
     {'mayor': {'at': [0, 0, Z], 'face': 'front', 'expr': 'angry', 'do': [{'do': 'talk', 'at': 'whistles', 'dur': 2.4}]}},
     ONE('mayor'), [{'icon': 'note', 'on': 'mayor', 'at': 'whistles', 'dur': 0.8}, {'icon': 'note', 'on': 'mayor', 'at': 'when he talks.', 'dur': 1.0}, {'sfx': 'ding', 'at': 'when he talks.'}])
shot('plaza', ['His speeches', 'now sound like', '*a teapot.*'],
     {'mayor': {'at': [0, 0, Z], 'face': 'front', 'expr': 'furious', 'do': [{'do': 'slam', 'at': 'a teapot.', 'dur': 1.0}]}},
     ONE('mayor', 'full'), [{'sfx': 'riser', 'at': 'now sound like'}, {'sfx': 'ding', 'at': 'a teapot.'}, {'icon': 'anger', 'on': 'mayor', 'at': 'a teapot.', 'dur': 1.0}],
     setOpts={'stage': True})
# ---- farm
c, f = bump('capDent', 'farmer', 'capFarm', 'farmDent', 'the farmer.', ea='scared', eb='happy', ea2='happy', eb2='shock')
cast['farmDent'] = {'preset': 'farmer', 'hat': None, 'shirt': '#ffffff', 'shirtDesign': 'coat'}
cast['farmDent'].pop('hat')
shot('plaza', ['He ran again', 'and bumped into...', '*the farmer.*'], c, BC, f, hold=0.6)
shot('farm', ['Farm life', 'was', '*peaceful.*'],
     {'capFarm': {'at': [-0.6, 0, 1.4], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'stretch', 'at': 'peaceful.', 'dur': 1.6}]}},
     {'on': 'capFarm', 'shot': 'full', 'move': 'push'}, [{'sparkle': 'capFarm', 'at': 'peaceful.'}],
     props=[{'type': 'chicken', 'at': [0.8, 0, 1.6]}, {'type': 'chicken', 'at': [1.4, 0, 0.8], 'yaw': 40}])
shot('farm', ['Until', 'he tripped over...', '*the rooster.*'],
     {'capFarm': {'at': [-0.6, 0, 1.4], 'face': 'right', 'expr': 'shock', 'do': [{'do': 'walk', 'to': [0.2, 0, 1.4], 'at': 0, 'dur': 1.4}]}},
     {'on': [0.1, 0.9, 1.4], 'shot': 'full', 'move': 'push'}, [{'sfx': 'impact', 'at': 'the rooster.'}, {'shake': 0.15, 'at': 'the rooster.'}],
     props=[{'type': 'rooster', 'at': [0.7, 0, 1.5], 'yaw': -90}])
shot('farm', ['*Swap.*'],
     {'capFarm': {'at': [0.2, 0, 1.4], 'face': 'front', 'expr': 'shock', 'do': [{'do': 'vanish', 'at': 'Swap.'}]},
      'capRoo': {'at': [0.2, 0, 1.4], 'face': 'front', 'expr': 'shock', 'hidden': True, 'do': [{'do': 'appear', 'at': 'Swap.'}]}},
     {'on': [0.1, 0.9, 1.4], 'shot': 'full', 'move': 'zoom-in'}, magic('Swap.', 'capRoo') + [{'sfx': 'glitch', 'at': 'Swap.'}],
     props=[{'type': 'rooster', 'at': [0.7, 0, 1.5], 'yaw': -90}], hold=0.7)
# ---- ACT 3
shot('farm', ['Now Captain', 'wakes the town', '*at 5 AM.*'],
     {'capRoo': {'spot': 'post', 'face': 'front', 'expr': 'strain', 'do': [{'do': 'talk', 'at': 'at 5 AM.', 'dur': 1.2}]}},
     {'on': 'capRoo', 'shot': 'full', 'move': 'push'},
     [{'say': 'COCK-A-DOODLE-DOO!', 'on': 'capRoo', 'at': 'at 5 AM.', 'dur': 1.6}, {'sfx': 'alert', 'at': 'at 5 AM.'}, {'mood': 'day', 'at': 'at 5 AM.'}],
     mood='night')
shot('farm', ['Every', 'single', '*morning.*'],
     {'capRoo': {'spot': 'post', 'face': 'front', 'expr': 'sleepy', 'do': [{'do': 'yawn', 'at': 'morning.', 'dur': 1.4}]}},
     ONE('capRoo'), [{'icon': 'zzz', 'on': 'capRoo', 'at': 'morning.', 'dur': 1.2}, {'icon': 'clock', 'on': 'capRoo', 'at': 'Every', 'dur': 1.0}], mood='sunset')
shot('living_room', ['And the rooster?', 'He plays', "*Captain's video games.*"], {}, {'on': [0, 0.9, 1.6], 'shot': 'full', 'move': 'push'},
     [{'stamp': 'NEW HIGH SCORE', 'at': "Captain's video games."}, {'sfx': 'blip', 'at': 'He plays'}, {'sfx': 'ding', 'at': "Captain's video games."}],
     props=[{'type': 'rooster', 'at': [0, 0, 1.6], 'scale': 1.4}, {'type': 'phone', 'at': [0.35, 0, 1.9]}])
shot('plaza', ['Swap Day', 'comes back', '*next year.*'],
     {'capRoo': {'at': [0, 0, Z], 'face': 'front', 'expr': 'cry', 'do': [{'do': 'cry', 'at': 'next year.', 'dur': 1.6}]}},
     ONE('capRoo', 'full'), [{'title': '364 DAYS LEFT', 'at': 'next year.', 'dur': 1.6}], mood='sunset', hold=1.0, out='fade')
story = {'title': 'Swap Day', 'logline': 'Once a year, whoever you bump into, you swap jobs with. Captain Story keeps bumping into people.', 'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
json.dump(story, open(OUT, 'w')); print(len(shots), 'shots')
