import json, base64, sys
# Noob Town: in this town, whoever loses a game turns into a noob.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()
VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
def V(**kw):
    d = dict(VY); d.update(kw); return d
NOOB = {'preset': 'noob'}
cast = {'cap': V(), 'capN': dict(NOOB, extras=['shades'], hat='beanie', hatColor='#141418'),
        'n1': dict(NOOB), 'n2': dict(NOOB, shirt='#2b9bd8'),
        'dad': {'preset': 'dad'}, 'dadN': dict(NOOB, extras=['stache']),
        'boss': {'preset': 'boss'}, 'bossN': dict(NOOB, extras=['glasses']),
        'mayor': {'preset': 'mayor'}, 'mayorN': dict(NOOB, hat='top', hatColor='#151515'),
        'chef': {'preset': 'chef'}, 'chefN': dict(NOOB, hat='chef', hatColor='#ffffff'),
        'farmer': {'preset': 'farmer'}}
shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)
def turn(a, b, pos, at, face='front', ea='shock', eb='cry', base=None):
    A = {'at': pos, 'face': face, 'expr': ea, 'do': [{'do': 'vanish', 'at': at}]}
    B = {'at': pos, 'face': face, 'expr': eb, 'hidden': True, 'do': [{'do': 'appear', 'at': at}]}
    if base: A['base'] = B['base'] = base
    return {a: A, b: B}
def turnspot(a, b, spot, at):
    return {a: {'spot': spot, 'expr': 'shock', 'hold': 'phone', 'do': [{'do': 'vanish', 'at': at}]},
            b: {'spot': spot, 'expr': 'cry', 'hidden': True, 'do': [{'do': 'appear', 'at': at}]}}
def noobfx(at, who):
    return [{'sfx': 'glitch', 'at': at}, {'flash': True, 'at': at}, {'burst': who, 'at': at}, {'stamp': 'NOOB', 'at': at}]
def win(at, who):
    return [{'sfx': 'applause', 'at': at}, {'sparkle': who, 'at': at}]
PL2 = {'on': [0, 1.2, 8.4], 'shot': 'full', 'move': 'push'}
L, R = [-0.9, 0, 8.4], [0.9, 0, 8.4]
# ---- ACT 1: the rule
shot('plaza', ['In this town,', 'if you lose', '*any game...*'],
     {'n1': {'at': L, 'face': 'front', 'expr': 'happy', 'do': [{'do': 'clap', 'at': 'any game...', 'dur': 0.6}]},
      'n2': {'at': R, 'face': 'front', 'expr': 'smirk'}}, {'on': ['n1', 'n2'], 'shot': 'full', 'move': 'push'}, [{'icon': 'question', 'on': 'n1', 'at': 'if you lose', 'dur': 0.8}],
     props=[{'type': 'ball', 'at': [0, 0, 8.6]}])
shot('plaza', ['you turn into', 'a', '*NOOB.*'],
     {'n1': {'at': L, 'face': 'front', 'expr': 'cry', 'do': [{'do': 'cry', 'at': 'NOOB.', 'dur': 1.4}]},
      'n2': {'at': R, 'face': 'front', 'expr': 'laugh', 'do': [{'do': 'laugh', 'at': 'NOOB.', 'dur': 1.4}]}}, {'on': ['n1', 'n2'], 'shot': 'full', 'move': 'push'},
     [{'sfx': 'glitch', 'at': 'NOOB.'}, {'stamp': 'NOOB', 'at': 'NOOB.'}], props=[{'type': 'ball', 'at': [0, 0, 8.6]}])
shot('plaza', ['Captain Story', 'has never', '*lost. Ever.*'],
     {'cap': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'cool', 'hold': {'type': 'trophy', 'arm': 'R'}, 'do': [{'do': 'flex', 'at': 'lost. Ever.', 'dur': 1.0}]}},
     {'on': 'cap', 'shot': 'medium', 'move': 'push'}, [{'glint': 'cap', 'at': 'lost. Ever.'}, {'stamp': '999-0', 'at': 'lost. Ever.'}])
# ---- ACT 2: victims
shot('living_room', ['Dad', 'challenged him', 'to a *video game.*'],
     {'dad': {'at': [-0.8, 0, 1.6], 'face': 'front', 'expr': 'evil', 'hold': 'phone'}, 'cap': {'at': [0.8, 0, 1.6], 'face': 'front', 'expr': 'cool', 'hold': 'phone'}},
     {'on': ['dad', 'cap'], 'shot': 'full', 'move': 'push'}, [{'sfx': 'blip', 'at': 'video game.'}])
shot('living_room', ['Ten seconds.', '*Game over.*'],
     dict(turn('dad', 'dadN', [-0.8, 0, 1.6], 'Game over.'), cap={'at': [0.8, 0, 1.6], 'face': 'front', 'expr': 'smirk', 'hold': 'phone'}),
     {'on': ['dad', 'cap'], 'shot': 'full', 'move': 'push'}, noobfx('Game over.', 'dadN'), hold=0.6)
shot('living_room', ['Dad still', "can't find", 'the *jump button.*'],
     {'dadN': {'at': [0, 0, 1.6], 'face': 'front', 'expr': 'nervous', 'hold': 'phone', 'do': [{'do': 'tremble', 'at': 'jump button.', 'dur': 1.2}]}},
     {'on': 'dadN', 'shot': 'medium', 'move': 'push'}, [{'icon': 'question', 'on': 'dadN', 'at': 'jump button.', 'dur': 1.2}, {'sfx': 'blip', 'at': "can't find"}])
shot('office', ['The boss', 'tried', 'a *typing race.*'],
     {'boss': {'at': [-0.9, 0, 3.6], 'face': 'front', 'expr': 'angry', 'do': [{'do': 'type', 'at': 0, 'dur': 2.5}]},
      'cap': {'at': [0.9, 0, 3.6], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'type', 'at': 0, 'dur': 2.5}]}},
     {'on': ['boss', 'cap'], 'shot': 'full', 'move': 'push'}, [{'sfx': 'tick', 'at': 'tried'}, {'sfx': 'tick', 'at': 'typing race.'}])
shot('office', ['Captain typed', 'a whole book.', 'Boss typed...'],
     {'boss': {'at': [-0.9, 0, 3.6], 'face': 'front', 'expr': 'strain', 'do': [{'do': 'type', 'at': 0, 'dur': 3.0}]},
      'cap': {'at': [0.9, 0, 3.6], 'face': 'front', 'expr': 'grin', 'hold': 'book', 'do': [{'do': 'cheer', 'at': 'a whole book.', 'dur': 0.8}]}},
     {'on': ['boss', 'cap'], 'shot': 'full', 'move': 'push'}, [{'stamp': '9000 WPM', 'at': 'a whole book.'}])
shot('office', ['"*asdfgh.*"'], dict(turn('boss', 'bossN', [-0.9, 0, 3.6], 'asdfgh.'), cap={'at': [0.9, 0, 3.6], 'face': 'front', 'expr': 'laugh'}),
     {'on': ['boss', 'cap'], 'shot': 'full', 'move': 'push'}, noobfx('asdfgh.', 'bossN'), hold=0.6)
shot('plaza', ['The mayor:', 'a', '*dance battle!*'],
     {'mayor': {'at': L, 'face': 'front', 'expr': 'proud', 'do': [{'do': 'dance', 'at': 'dance battle!', 'dur': 1.6}]},
      'cap': {'at': R, 'face': 'front', 'expr': 'smirk'}}, PL2, [{'icon': 'note', 'on': 'mayor', 'at': 'dance battle!', 'dur': 1.2}])
shot('plaza', ['Captain', 'did *the spin.*'],
     {'mayor': {'at': L, 'face': 'front', 'expr': 'shock'},
      'cap': {'at': R, 'face': 'front', 'expr': 'cool', 'do': [{'do': 'spin', 'at': 'the spin.', 'dur': 1.4}]}}, PL2,
     [{'sfx': 'whoosh_long', 'at': 'the spin.'}, {'sparkle': 'cap', 'at': 'the spin.'}])
shot('plaza', ['The mayor', 'did *the splits.*', 'Wrong idea.'],
     dict(turn('mayor', 'mayorN', L, 'Wrong idea.', ea='strain'), cap={'at': R, 'face': 'front', 'expr': 'cringe'}),
     PL2, [{'sfx': 'impact', 'at': 'the splits.'}, {'shake': 0.15, 'at': 'the splits.'}] + noobfx('Wrong idea.', 'mayorN'))
shot('living_room', ['The chef:', 'a', '*hot dog eating contest.*'],
     {'chef': {'at': [-0.8, 0, 1.6], 'face': 'front', 'expr': 'evil', 'do': [{'do': 'eat', 'at': 0, 'dur': 3.0}]},
      'cap': {'at': [0.8, 0, 1.6], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'eat', 'at': 0, 'dur': 3.0}]}},
     {'on': ['chef', 'cap'], 'shot': 'full', 'move': 'push'}, [{'stamp': '50 vs 50', 'at': 'hot dog eating contest.'}],
     props=[{'type': 'pizza', 'at': [-0.3, 0, 2.4]}, {'type': 'pizza', 'at': [0.3, 0, 2.6]}])
shot('living_room', ['Captain', 'ate one more.', 'Chef *burped.*'],
     dict(turn('chef', 'chefN', [-0.8, 0, 1.6], 'burped.', ea='dizzy'), cap={'at': [0.8, 0, 1.6], 'face': 'front', 'expr': 'proud', 'do': [{'do': 'cheer', 'at': 'ate one more.', 'dur': 1.0}]}),
     {'on': ['chef', 'cap'], 'shot': 'full', 'move': 'push'}, noobfx('burped.', 'chefN'),
     props=[{'type': 'pizza', 'at': [-0.3, 0, 2.4]}, {'type': 'pizza', 'at': [0.3, 0, 2.6]}])
NO4 = {'dadN': {'at': [-2.1, 0, 8.0], 'face': 'front', 'expr': 'sad'}, 'bossN': {'at': [-0.7, 0, 8.6], 'face': 'front', 'expr': 'sad'},
       'mayorN': {'at': [0.7, 0, 8.6], 'face': 'front', 'expr': 'cry'}, 'chefN': {'at': [2.1, 0, 8.0], 'face': 'front', 'expr': 'sad'}}
shot('plaza', ['Soon,', 'the whole town', 'was *noobs.*'], NO4, {'on': [0, 1.2, 8.4], 'shot': 'wide', 'move': 'pull'},
     [{'stamp': 'NOOB TOWN', 'at': 'noobs.'}])
# ---- ACT 3: the rooster
shot('plaza', ['Captain', 'got', '*bored.*'],
     {'cap': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'sleepy', 'do': [{'do': 'yawn', 'at': 'bored.', 'dur': 1.4}]}},
     {'on': 'cap', 'shot': 'medium', 'move': 'push'}, [{'icon': 'dots', 'on': 'cap', 'at': 'got', 'dur': 1.2}])
shot('plaza', ['"Is there anyone', 'who can', '*beat me?*"'],
     {'cap': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'smirk', 'do': [{'do': 'shrug', 'at': 'beat me?', 'dur': 1.0}]}},
     {'on': 'cap', 'shot': 'medium', 'move': 'push'}, [{'sfx': 'boop', 'at': 'beat me?'}])
shot('farm', ['The farmer', 'pointed', 'at *the rooster.*'],
     {'farmer': {'at': [-1.0, 0, 1.4], 'face': 'right', 'expr': 'sus', 'do': [{'do': 'point', 'at': 'the rooster.', 'dur': 1.4, 'hold': True}]}},
     {'on': [0, 1.0, 1.4], 'shot': 'full', 'move': 'push'}, [{'sfx': 'alert', 'at': 'the rooster.'}],
     props=[{'type': 'rooster', 'at': [1.0, 0, 1.6], 'yaw': -60}])
shot('farm', ['A', '*staring contest.*', 'No blinking.'],
     {'cap': {'at': [-0.8, 0, 1.4], 'face': 'right', 'expr': 'strain'}},
     {'on': 'cap', 'shot': 'full', 'from': 'front-right', 'move': 'zoom-in'}, [{'sfx': 'riser', 'at': 0}, {'icon': 'sweat', 'on': 'cap', 'at': 'No blinking.', 'dur': 1.2}],
     props=[{'type': 'rooster', 'at': [0.6, 0, 1.5], 'yaw': -90}])
shot('farm', ['One minute.', 'One hour.', '*One day.*'],
     {'cap': {'at': [-0.8, 0, 1.4], 'face': 'right', 'expr': 'tremble' if False else 'strain', 'do': [{'do': 'tremble', 'at': 0, 'dur': 3.0}]}},
     {'on': 'cap', 'shot': 'full', 'from': 'front-right', 'move': 'push'},
     [{'flicker': ['day', 'night'], 'at': 'One hour.', 'every': 0.25, 'until': 'end'}, {'icon': 'clock', 'on': 'cap', 'at': 'One minute.', 'dur': 1.0}],
     props=[{'type': 'rooster', 'at': [0.6, 0, 1.5], 'yaw': -90}])
shot('farm', ['Then a fly', 'landed', 'on his *nose.*'],
     {'cap': {'at': [-0.8, 0, 1.4], 'face': 'front', 'expr': 'strain'}},
     {'on': 'cap', 'shot': 'close', 'move': 'zoom-in'}, [{'sfx': 'tick', 'at': 'landed'}, {'icon': 'exclaim', 'on': 'cap', 'at': 'nose.', 'dur': 0.8}])
shot('farm', ['*Blink.*'], {'cap': {'at': [-0.8, 0, 1.4], 'face': 'front', 'expr': 'wink'}},
     {'on': 'cap', 'shot': 'close', 'move': 'static'}, [{'sfx': 'boing', 'at': 'Blink.'}], hold=0.6)
shot('farm', ['*NOOB.*'], turn('cap', 'capN', [-0.8, 0, 1.4], 'NOOB.', face='right', eb='cry'),
     {'on': [0, 0.9, 1.4], 'shot': 'full', 'move': 'zoom-in'}, noobfx('NOOB.', 'capN') + [{'shake': 0.2, 'at': 'NOOB.'}],
     props=[{'type': 'rooster', 'at': [0.6, 0, 1.5], 'yaw': -90}], hold=0.6)
# ---- ACT 4: button
NO5 = dict(NO4); NO5['capN'] = {'at': [0, 0, 9.2], 'face': 'front', 'expr': 'cry'}
shot('plaza', ['Now', 'everyone', 'is a *noob.*'], NO5, {'on': [0, 1.2, 8.6], 'shot': 'wide', 'move': 'push'},
     [{'icon': 'sweat', 'on': 'capN', 'at': 'noob.', 'dur': 1.0}])
shot('plaza', ['And the new', 'mayor', 'is...'], NO5, {'on': [0, 1.2, 8.6], 'shot': 'wide', 'move': 'pull'}, [{'sfx': 'riser', 'at': 0}],
     setOpts={'stage': True})
shot('plaza', ['*the rooster.*', 'Undefeated.'], {}, {'on': [0, 1.3, 8.4], 'shot': 'full', 'move': 'zoom-in'},
     [{'sfx': 'applause', 'at': 'the rooster.'}, {'stamp': 'MAYOR', 'at': 'Undefeated.'}],
     props=[{'type': 'rooster', 'at': [0, 0, 8.4], 'scale': 3}], hold=0.4, mood='sunset')
shot('farm', ['Captain', 'is still training.', '*No blinking.*'],
     {'capN': {'at': [0, 0, 1.4], 'face': 'front', 'expr': 'strain', 'do': [{'do': 'tremble', 'at': 'No blinking.', 'dur': 1.6}]}},
     {'on': 'capN', 'shot': 'medium', 'move': 'zoom-in'}, [{'icon': 'sweat', 'on': 'capN', 'at': 'No blinking.', 'dur': 1.2}, {'sfx': 'tick', 'at': 'is still training.'}],
     hold=1.0, out='fade', mood='sunset')
story = {'title': 'Noob Town', 'logline': 'In a town where losers turn into noobs, unbeatable Captain Story meets a rooster.', 'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
json.dump(story, open(OUT, 'w')); print(len(shots), 'shots')
