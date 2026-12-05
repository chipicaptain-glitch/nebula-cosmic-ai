import json, base64, sys
# Laugh Town: in this town, when you laugh, you float.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()

VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
S = 0.4
cast = {
    'hero': dict(VY, scale=S), 'heroI': dict(VY),
    'sp1': {'preset': 'girl', 'scale': S}, 'sp2': {'preset': 'dad', 'scale': S},
    'p1': {'preset': 'girl'}, 'p2': {'preset': 'boy'}, 'p3': {'preset': 'dad'},
    'tch': {'preset': 'teacher'}, 'mom': {'preset': 'mom'}, 'mayor': {'preset': 'mayor'},
    'gma': {'preset': 'grandma', 'expr': 'happy'},
}

shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)

def laugh(at, dur=2.4):
    return [{'do': 'laugh', 'at': at, 'dur': dur}, {'expr': 'laugh', 'at': at}]
def rise(pos, at, up, dur=1.0, to=None):
    x, y, z = pos
    tgt = to or [x, y + up, z]
    return [{'do': 'float', 'at': at}, {'do': 'slide', 'at': at, 'to': tgt, 'dur': dur, 'sfx': 'whoosh_long'}]
def lol(who, at):
    return [{'icon': 'laugh', 'on': who, 'at': at, 'dur': 1.0}]

NOJOKE = {'sign': {'text': 'NO\nJOKES', 'icon': 'laugh', 'slash': True}, 'until': 'end'}
STREET3 = {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}
# ---------------- ACT 1: rule
H = [0, .3, 5.8]
shot('street', ['In this town,', 'when you', '*laugh...*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'smile', 'do': laugh('laugh...') + rise(H, 'laugh...', 0.5, 1.2)}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, lol('hero', 'laugh...'))
P = [0, 0, 8.4]
shot('plaza', ['you *float.*'],
     {'p3': {'at': P, 'face': 'front', 'expr': 'smile', 'do': laugh(0) + rise(P, 'float.', 1.2)}},
     {'on': [0, 2.4, 8.4], 'shot': 'full', 'move': 'pull'}, [{'shake': 0.08, 'at': 'float.'}])
shot('plaza', ['The funnier', 'the joke,', 'the *higher.*'],
     {'p1': {'at': [-1.2, 0, 8.4], 'face': 'front', 'expr': 'smile', 'do': laugh('the joke,') + rise([-1.2, 0, 8.4], 'the joke,', 0.6)},
      'p2': {'at': [1.2, 0, 8.4], 'face': 'front', 'expr': 'smile', 'do': laugh('higher.') + rise([1.2, 0, 8.4], 'higher.', 2.2)}},
     {'on': [0, 2.6, 8.4], 'shot': 'wide', 'move': 'push'}, lol('p2', 'higher.'))
shot('street', ['So nobody', 'tells', '*jokes.*'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'scared'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'sus'},
      'hero': {'at': [0, .3, 5.6], 'face': 'front', 'expr': 'smirk'}},
     STREET3, [dict(NOJOKE, at='jokes.')])
shot('street', ['But Captain Story', 'had a', '*plan.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'evil', 'do': [{'do': 'think', 'at': 0, 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'bulb': 'hero', 'at': 'plan.'}])
# ---------------- ACT 2: abuse
shot('classroom', ['Monday.', 'Captain told', 'a *joke.*'],
     {'heroI': {'at': [0, 0, 1.8], 'face': 'front', 'expr': 'smirk', 'do': [{'do': 'talk', 'at': 'Captain told', 'dur': 1.2}]}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, [{'say': 'Knock knock!', 'on': 'heroI', 'at': 'Captain told', 'dur': 1.4}],
     setOpts={'board': 'HISTORY\nTEST TODAY'})
T = [0, 0, -2.2]
shot('classroom', ['The teacher', 'hit', 'the *ceiling.*'],
     {'tch': {'at': [0, 0, 1.8], 'face': 'front', 'expr': 'smile', 'do': laugh(0, 3.0) + [{'do': 'float', 'at': 'hit'}, {'do': 'slide', 'at': 'hit', 'by': [0, 1.6, 0], 'dur': 0.6, 'sfx': 'whoosh_long'}]}},
     {'on': [0, 2.0, 1.8], 'shot': 'full', 'angle': 'low', 'move': 'static'},
     lol('tch', 'hit') + [{'shake': 0.15, 'at': 'ceiling.'}, {'sfx': 'thud', 'at': 'ceiling.'}], setOpts={'board': 'HISTORY\nTEST TODAY'})
shot('classroom', ['Test', '*cancelled.*'],
     {'heroI': {'at': [0, 0, 1.8], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'cheer', 'at': 'cancelled.', 'dur': 0.8}]}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, [{'stamp': 'CANCELLED!', 'at': 'cancelled.'}], setOpts={'board': 'HISTORY\nTEST TODAY'})
shot('living_room', ['Tuesday.', 'Mom', 'was *angry.*'],
     {'mom': {'spot': 'center', 'face': 'front', 'expr': 'furious', 'do': [{'do': 'point', 'at': 'angry.', 'dur': 0.8}]}},
     {'on': 'mom', 'shot': 'full', 'move': 'push'}, [{'icon': 'anger', 'on': 'mom', 'at': 'angry.', 'dur': 0.8}])
M = [0, 0, 1.0]
shot('living_room', ['One joke,', 'and she', 'was on the *ceiling.*'],
     {'mom': {'at': M, 'face': 'front', 'expr': 'angry', 'do': laugh('and she', 3.0) + rise(M, 'and she', 1.6, 0.8)}},
     {'on': [0, 2.0, 1.0], 'shot': 'full', 'move': 'pull'}, lol('mom', 'ceiling.'))
shot('living_room', ['He ate', 'the whole', '*cake.*'],
     {'heroI': {'spot': 'center', 'face': 'front', 'expr': 'happy', 'do': [{'do': 'eat', 'at': 0, 'dur': 2.0}]}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, [{'icon': 'heart', 'on': 'heroI', 'at': 'cake.', 'dur': 1.0}],
     props=[{'type': 'cake', 'at': [0.7, 0.9, 1.6], 'scale': 1.2}])
# ---------------- ACT 3: business
shot('street', ['Wednesday,', 'he opened', 'a *business.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'proud', 'do': [{'do': 'salute', 'at': 'business.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'sign': {'text': 'JOKE\nTAXI', 'icon': 'laugh', 'slash': False}, 'at': 'business.', 'until': 'end'}])
shot('plaza', ['Stuck', 'in *traffic?*'],
     {'p1': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'sad', 'do': [{'do': 'shrug', 'at': 'traffic?', 'dur': 0.8}]}},
     {'on': 'p1', 'shot': 'full', 'move': 'push'}, [{'icon': 'clock', 'on': 'p1', 'at': 'traffic?', 'dur': 1.0}])
shot('plaza', ['One joke,', 'and you', '*fly there.*'],
     {'p1': {'at': [-1.0, 0, 8.4], 'face': 'right', 'expr': 'smile', 'do': laugh('and you', 3.0) + rise([-1.0, 0, 8.4], 'fly there.', 0, 1.4, to=[3.5, 3.0, 8.4])}},
     {'on': [0.6, 2.2, 8.4], 'shot': 'wide', 'move': 'push'}, lol('p1', 'and you'))
shot('street', ['Cheaper', 'than a', '*bus.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'point', 'at': 'bus.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'icon': 'dollar', 'on': 'hero', 'at': 'bus.', 'dur': 1.0}])
shot('street', ['He was', 'the *funniest*', 'kid in town.'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'flex', 'at': 'funniest', 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'angle': 'low', 'move': 'push'}, [{'icon': 'star', 'on': 'hero', 'at': 'funniest', 'dur': 1.2}],
     props=[{'type': 'money', 'at': [0.5, 0.3, 6.4], 'scale': 0.5}])
# ---------------- ACT 4: mayor
shot('plaza', ['Then', 'the mayor', 'gave a *speech.*'],
     {'mayor': {'spot': 'podium', 'expr': 'talk', 'do': [{'do': 'talk', 'at': 0, 'dur': 2.4}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, setOpts={'stage': True})
shot('street', ['Captain', 'told his', '*best joke.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'evil', 'do': [{'do': 'talk', 'at': 'told his', 'dur': 1.2}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'say': 'Why did the cow...', 'on': 'hero', 'at': 'told his', 'dur': 1.6}])
shot('plaza', ['The mayor', '*laughed.*'],
     {'mayor': {'spot': 'podium', 'expr': 'sus', 'do': laugh('laughed.', 3.0) + [{'do': 'float', 'at': 'laughed.'}, {'do': 'slide', 'at': 'laughed.', 'by': [0, 1.2, 0], 'dur': 0.9, 'sfx': 'whoosh_long'}]}},
     {'on': 'mayor', 'shot': 'full', 'move': 'pull'}, lol('mayor', 'laughed.'), setOpts={'stage': True})
shot('plaza', ['And laughed.', 'And *laughed.*'],
     {'mayor': {'at': [0, 3.0, 6.0], 'face': 'front', 'expr': 'laugh', 'do': laugh(0, 4.0) + rise([0, 3.0, 6.0], 0, 4.0, 2.4)}},
     {'on': [0, 3.4, 6.0], 'shot': 'wide', 'angle': 'low', 'move': 'crane-up'}, lol('mayor', 'And laughed.'))
shot('plaza', ['He floated', 'over the', '*ocean.*'],
     {}, {'on': [0, 1.6, 8], 'shot': 'establishing', 'move': 'push'},
     [{'icon': 'laugh', 'pos': [0.7, 0.2], 'at': 'ocean.', 'dur': 1.2}, {'icon': 'exclaim', 'pos': [0.3, 0.25], 'at': 'ocean.', 'dur': 1.0}])
# ---------------- ACT 5: law
shot('plaza', ['When he', 'came down,', 'he was *furious.*'],
     {'mayor': {'spot': 'podium', 'expr': 'furious', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'furious.', 'times': 2}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, [{'icon': 'anger', 'on': 'mayor', 'at': 'furious.', 'dur': 0.8}], setOpts={'stage': True})
shot('plaza', ['No.', 'More.', '*Jokes.*'],
     {'mayor': {'spot': 'podium', 'expr': 'angry', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'No.'}, {'do': 'slam', 'at': 'More.'}, {'do': 'slam', 'at': 'Jokes.'}]}},
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, [dict(NOJOKE, at='Jokes.')], setOpts={'stage': True})
shot('street', ['Nobody', 'smiled', '*again.*'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'blank'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'blank'},
      'hero': {'at': [0, .3, 6.4], 'face': 'front', 'expr': 'sad'}},
     {'on': [0, 2.1, 6.2], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}, [dict(NOJOKE, at=0, instant=True)])
shot('street', ["Captain's", 'business', 'was *over.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'sad', 'do': [{'do': 'shrug', 'at': 'over.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'pull'}, [{'sfx': 'boop', 'at': 'over.'}], mood='sunset')
# ---------------- ACT 6: grandma
shot('living_room', ['Then grandma', 'told', '*her* joke.'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'happy', 'do': [{'do': 'talk', 'at': 'told', 'dur': 1.4}]}},
     {'on': 'gma', 'shot': 'full', 'move': 'push'}, [{'say': 'Knock knock...', 'on': 'gma', 'at': 'told', 'dur': 1.4}])
shot('living_room', ['The *worst* joke', 'in', 'history.'],
     {'heroI': {'spot': 'center', 'face': 'front', 'expr': 'cringe'}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, [{'icon': 'dots', 'on': 'heroI', 'at': 'worst', 'dur': 1.4}])
shot('living_room', ['Nobody', '*laughed.*'],
     {'heroI': {'spot': 'center', 'face': 'front', 'expr': 'blank'}},
     {'on': 'heroI', 'shot': 'close', 'move': 'zoom-in'}, [{'sfx': 'boop', 'at': 'laughed.'}])
G = [0, 0, 1.0]
shot('living_room', ['Except...', '*grandma.*'],
     {'gma': {'at': G, 'face': 'front', 'expr': 'smile', 'do': laugh('grandma.', 3.0)}},
     {'on': 'gma', 'shot': 'medium', 'move': 'push'}, lol('gma', 'grandma.') + [{'punch': 0.18, 'at': 'grandma.'}])
shot('living_room', ['She laughed', 'so hard,', 'she went through the *roof.*'],
     {'gma': {'at': G, 'face': 'front', 'expr': 'laugh', 'do': laugh(0, 5.0) + rise(G, 'so hard,', 8.0, 1.2)}},
     {'on': [0, 1.6, 1.0], 'shot': 'full', 'move': 'static'},
     [{'shake': 0.2, 'at': 'roof.'}, {'sfx': 'thud', 'at': 'roof.'}, {'flash': True, 'at': 'roof.'}])
# ---------------- ACT 7: button
shot('plaza', ['That was', 'three', 'years ago.'], {}, {'on': [0, 1.6, 8], 'shot': 'wide', 'move': 'static'},
     [{'title': '3 YEARS LATER', 'at': 0, 'dur': 2.2}], mood='sunset')
shot('plaza', ['Grandma', 'is still', '*up there.*'],
     {'gma': {'at': [0, 5.0, 8.0], 'face': 'front', 'expr': 'laugh', 'base': 'float', 'do': laugh(0, 5.0)}},
     {'on': [0, 5.0, 8.0], 'shot': 'full', 'angle': 'low', 'move': 'push'}, lol('gma', 'up there.'), mood='sunset')
shot('street', ['Captain sends her', 'cookies', 'by *balloon.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'wave', 'at': 'balloon.', 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'glint': 'hero', 'at': 'balloon.'}],
     props=[{'type': 'balloon', 'at': [0.55, 0.3, 6.3], 'scale': 0.3}], mood='sunset', hold=0.8, out='fade')

story = {'title': 'Laugh Town',
         'logline': 'In a town where laughing makes you float, Captain runs a joke taxi until grandma laughs at her own joke.',
         'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
json.dump(story, open(OUT, 'w'))
print(len(shots), 'shots')
