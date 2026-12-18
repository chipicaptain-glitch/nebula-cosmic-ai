import json, base64, sys
# Sneeze Town: in this town, when you sneeze, you shrink.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()

VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
S = 0.4
cast = {
    'hero': dict(VY, scale=S), 'heroI': dict(VY), 'heroT': dict(VY, scale=0.45), 'heroTT': dict(VY, scale=0.22),
    'heroST': dict(VY, scale=0.16),
    'sp1': {'preset': 'girl', 'scale': S}, 'sp2': {'preset': 'dad', 'scale': S},
    'p1': {'preset': 'girl'}, 'p2': {'preset': 'boy'}, 'p3': {'preset': 'dad'}, 'p3T': {'preset': 'dad', 'scale': 0.45},
    'tch': {'preset': 'teacher'}, 'cop': {'preset': 'cop'}, 'mom': {'preset': 'mom'}, 'chef': {'preset': 'chef'},
    'mayor': {'preset': 'mayor'}, 'mayorT': {'preset': 'mayor', 'scale': 0.3},
    'gma': {'preset': 'grandma', 'expr': 'happy'}, 'gmaT': {'preset': 'grandma', 'scale': 0.3, 'expr': 'happy'},
    'doc': {'preset': 'doctor'},
}

shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)

def sneeze(who, at):
    return [{'icon': 'sneeze', 'on': who, 'at': at, 'dur': 0.8}, {'sfx': 'pop', 'at': at}, {'punch': 0.18, 'at': at}]

NOSNEEZE = {'sign': {'text': 'NO\nPEPPER', 'icon': 'sneeze', 'slash': True}, 'until': 'end'}
# ---------------- ACT 1
shot('street', ['In this town,', 'when you', '*sneeze...*'],
     {'hero': {'at': [0, .3, 5.8], 'face': 'front', 'expr': 'strain', 'do': [{'expr': 'blank', 'at': 'sneeze...'}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, sneeze('hero', 'sneeze...'))
shot('plaza', ['you *shrink.*'],
     {'p3': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'shock', 'hidden': False, 'do': [{'do': 'vanish', 'at': 'shrink.'}]},
      'p3T': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'shock', 'hidden': True, 'do': [{'do': 'appear', 'at': 'shrink.+0.05'}]}},
     {'on': [0, 1.4, 8.4], 'shot': 'full', 'move': 'push'}, sneeze('p3', 'shrink.') + [{'sfx': 'boop', 'at': 'shrink.+0.1'}])
shot('plaza', ['Every sneeze,', 'a little', '*smaller.*'],
     {'p3T': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'cry', 'do': [{'do': 'shrug', 'at': 'smaller.', 'dur': 0.8}]}},
     {'on': 'p3T', 'shot': 'medium', 'move': 'push'}, [{'icon': 'sweat', 'on': 'p3T', 'at': 'smaller.', 'dur': 0.8}])
shot('street', ['So nobody', 'eats', '*pepper.*'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'scared'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'sus'},
      'hero': {'at': [0, .3, 5.6], 'face': 'front', 'expr': 'smirk'}},
     {'on': [0, 2.1, 5.8], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}, [dict(NOSNEEZE, at='pepper.')])
shot('street', ['But Captain Story', 'had a', '*plan.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'evil', 'do': [{'do': 'think', 'at': 0, 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'bulb': 'hero', 'at': 'plan.'}])
# ---------------- ACT 2
shot('classroom', ['Monday.', '*Detention.*'],
     {'tch': {'spot': 'teacher', 'expr': 'evil', 'do': [{'do': 'point', 'at': 'Detention.', 'dur': 0.8}]}},
     {'on': 'tch', 'shot': 'full', 'move': 'push'}, [{'punch': 0.14, 'at': 'Detention.'}], setOpts={'board': 'DETENTION'})
shot('classroom', ['*Achoo.*', 'He walked out', 'under the *door.*'],
     {'heroT': {'at': [0, 0, 1.8], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'walk', 'at': 'He walked out', 'to': [1.6, 0, 2.6], 'dur': 1.4}]}},
     {'on': 'heroT', 'shot': 'full', 'move': 'push'}, sneeze('heroT', 'Achoo.'), setOpts={'board': 'DETENTION'})
shot('plaza', ['Tuesday.', 'A long line', 'for *ice cream.*'],
     {'p1': {'at': [-1.4, 0, 8.4], 'face': 'right', 'expr': 'blank'}, 'p2': {'at': [0, 0, 8.4], 'face': 'right', 'expr': 'sleepy'},
      'p3': {'at': [1.4, 0, 8.4], 'face': 'right', 'expr': 'blank'}},
     {'on': ['p1', 'p3'], 'shot': 'full', 'move': 'push'}, [{'icon': 'clock', 'on': 'p2', 'at': 'ice cream.', 'dur': 1.0}])
shot('plaza', ['*Achoo.*', 'He walked', 'between their *legs.*'],
     {'p1': {'at': [-1.4, 0, 8.4], 'face': 'right', 'expr': 'blank'}, 'p2': {'at': [0, 0, 8.4], 'face': 'right', 'expr': 'blank'},
      'heroTT': {'at': [-2.2, 0, 8.9], 'face': 'right', 'expr': 'smirk', 'do': [{'do': 'run', 'at': 'He walked', 'to': [2.2, 0, 8.9], 'dur': 1.6}]}},
     {'on': [0, 1.3, 8.6], 'shot': 'full', 'angle': 'low', 'move': 'push'}, sneeze('heroTT', 'Achoo.'))
shot('living_room', ['Wednesday.', '"Who ate', 'the *cookies?*"'],
     {'mom': {'spot': 'center', 'face': 'front', 'expr': 'furious', 'do': [{'do': 'talk', 'at': 0, 'dur': 1.2}]}},
     {'on': 'mom', 'shot': 'full', 'move': 'push'}, [{'icon': 'anger', 'on': 'mom', 'at': 'cookies?', 'dur': 0.8}])
shot('living_room', ['Nobody', 'could *find* him.'],
     {'mom': {'spot': 'center', 'face': 'front', 'expr': 'sus', 'do': [{'do': 'look', 'at': 0, 'dur': 1.5}]},
      'heroTT': {'at': [1.2, 0, 2.2], 'face': 'front', 'expr': 'smirk'}},
     {'on': 'mom', 'shot': 'full', 'move': 'push'}, [{'icon': 'question', 'on': 'mom', 'at': 'find', 'dur': 1.0}])
# ---------------- ACT 3: business
shot('street', ['Thursday,', 'he started', 'a *business.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'proud', 'do': [{'do': 'salute', 'at': 'business.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'sign': {'text': 'TINY\nSPY', 'icon': 'star', 'slash': False}, 'at': 'business.', 'until': 'end'}])
shot('office', ['Lost', 'your *keys?*'],
     {'p3': {'spot': 'center', 'face': 'front', 'expr': 'sad', 'do': [{'do': 'shrug', 'at': 'keys?', 'dur': 0.8}]}},
     {'on': 'p3', 'shot': 'full', 'move': 'push'})
shot('office', ['Tiny Captain', 'finds them', 'under the *sofa.*'],
     {'heroTT': {'at': [0.6, 0, 2.4], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'cheer', 'at': 'sofa.', 'dur': 0.8}]},
      'p3': {'at': [-0.6, 0, 1.6], 'face': 'front', 'expr': 'surprised', 'do': [{'expr': 'happy', 'at': 'sofa.'}]}},
     {'on': [0, 1.3, 2.0], 'shot': 'full', 'move': 'push'}, [{'sparkle': 'heroTT', 'at': 'sofa.'}])
shot('street', ['He was', 'the *richest*', 'tiny man in town.'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'flex', 'at': 'richest', 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'angle': 'low', 'move': 'push'}, [{'icon': 'dollar', 'on': 'hero', 'at': 'richest', 'dur': 1.2}],
     props=[{'type': 'money', 'at': [0.5, 0.3, 6.4], 'scale': 0.5}])
# ---------------- ACT 4: turn
shot('plaza', ['Then came', 'the *spring.*'],
     {'p1': {'at': [-1.2, 0, 8.4], 'face': 'front', 'expr': 'happy'}, 'p2': {'at': [1.2, 0, 8.4], 'face': 'front', 'expr': 'happy'}},
     {'on': ['p1', 'p2'], 'shot': 'full', 'move': 'push'}, [{'sparkle': 'p1', 'at': 'spring.'}],
     props=[{'type': 'tree', 'at': [-2.6, 0, 6.6]}, {'type': 'tree', 'at': [2.6, 0, 6.6]}])
shot('plaza', ['And spring', 'means', '*pollen.*'],
     {'p1': {'at': [-1.2, 0, 8.4], 'face': 'front', 'expr': 'strain'}, 'p2': {'at': [1.2, 0, 8.4], 'face': 'front', 'expr': 'strain'}},
     {'on': ['p1', 'p2'], 'shot': 'full', 'move': 'push'}, [{'shake': 0.08, 'at': 'pollen.'}, {'icon': 'sneeze', 'on': 'p1', 'at': 'pollen.', 'dur': 1.0}])
shot('plaza', ['*Achoo.*', '*Achoo.*', '*ACHOO.*'],
     {'p1': {'at': [-1.2, 0, 8.4], 'face': 'front', 'expr': 'blank', 'do': [{'do': 'vanish', 'at': '#1'}]},
      'p2': {'at': [1.2, 0, 8.4], 'face': 'front', 'expr': 'blank', 'do': [{'do': 'vanish', 'at': '#2'}]}},
     {'on': ['p1', 'p2'], 'shot': 'full', 'move': 'handheld'}, sneeze('p1', '#0') + sneeze('p1', '#1') + sneeze('p2', '#2'))
shot('plaza', ['The whole town', 'got *tiny.*'],
     {'p3T': {'at': [-0.5, 0, 8.6], 'face': 'front', 'expr': 'shock'}, 'heroTT': {'at': [0.5, 0, 8.8], 'face': 'front', 'expr': 'shock'}},
     {'on': [0, 1.3, 8.6], 'shot': 'full', 'move': 'pull'}, [{'icon': 'exclaim', 'on': 'p3T', 'at': 'tiny.', 'dur': 0.8}])
shot('office', ['Bosses', 'got lost', 'in their *coffee.*'],
     {'heroTT': {'at': [-0.5, 0, 2.2], 'face': 'front', 'expr': 'sus', 'do': [{'do': 'look', 'at': 0, 'dur': 1.2}]}},
     {'on': [0, 1.0, 2.0], 'shot': 'full', 'move': 'push'}, props=[{'type': 'cup', 'at': [0.5, 0, 1.8], 'scale': 2.5}])
shot('farm', ['Chickens', 'chased', '*kids.*'],
     {'heroST': {'at': [0.5, 0, 2.2], 'face': 'front', 'expr': 'scared', 'do': [{'do': 'panic', 'at': 0, 'dur': 2.0}]}},
     {'on': [0, 1.0, 2.0], 'shot': 'full', 'move': 'push'}, [{'icon': 'exclaim', 'on': 'heroST', 'at': 'kids.', 'dur': 0.8}],
     props=[{'type': 'chicken', 'at': [-0.4, 0, 1.8], 'scale': 1.6, 'yaw': 40}])
shot('plaza', ['A cat', 'became', '*the mayor.*'],
     {'mayorT': {'at': [-0.8, 0, 8.8], 'face': 'front', 'expr': 'scared'}},
     {'on': [0, 1.0, 8.6], 'shot': 'full', 'move': 'push'}, [{'icon': 'star', 'pos': [0.6, 0.3], 'at': 'the mayor.', 'dur': 1.0}],
     props=[{'type': 'cat', 'at': [0.6, 0, 8.8], 'scale': 2.0}])
shot('plaza', ['The real mayor', 'was', '*furious.*'],
     {'mayorT': {'at': [0, 0, 8.6], 'face': 'front', 'expr': 'furious', 'do': [{'do': 'slam', 'at': 'furious.', 'times': 2}]}},
     {'on': 'mayorT', 'shot': 'medium', 'move': 'push'}, [{'icon': 'anger', 'on': 'mayorT', 'at': 'furious.', 'dur': 0.8}])
# ---------------- ACT 5: law
shot('plaza', ['So he', 'made a', '*new law.*'],
     {'mayor': {'spot': 'podium', 'expr': 'furious', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'new law.', 'times': 2}]}},
     {'on': 'mayor', 'shot': 'close', 'move': 'push'}, setOpts={'stage': True})
shot('plaza', ['No.', 'More.', '*Sneezing.*'],
     {'mayor': {'spot': 'podium', 'expr': 'angry', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': '#0'}, {'do': 'slam', 'at': '#1'}, {'do': 'slam', 'at': '#2'}]}},
     {'on': 'mayor', 'shot': 'close', 'move': 'push'}, [dict(NOSNEEZE, at='Sneezing.')], setOpts={'stage': True})
shot('street', ['Everyone', 'held it', '*in.*'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'strain'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'strain'},
      'hero': {'at': [0, .3, 6.4], 'face': 'front', 'expr': 'strain'}},
     {'on': [0, 2.1, 6.2], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}, [dict(NOSNEEZE, at=0, instant=True), {'shake': 0.06, 'at': 'in.'}])
shot('street', ['Faces', 'turned', '*purple.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'strain', 'do': [{'do': 'tremble', 'at': 0, 'dur': 1.6}]}},
     {'on': 'hero', 'shot': 'close', 'move': 'zoom-in'}, [{'icon': 'sweat', 'on': 'hero', 'at': 'purple.', 'dur': 0.8}])
shot('street', ["Captain's", 'business', 'was *over.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'sad', 'do': [{'do': 'shrug', 'at': 'over.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'pull'}, [{'sfx': 'boop', 'at': 'over.'}], mood='sunset')
# ---------------- ACT 6: grandma
shot('living_room', ['Then grandma', 'made', '*soup.*'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'happy', 'do': [{'do': 'point', 'at': 'soup.', 'dur': 0.8}]}},
     {'on': 'gma', 'shot': 'full', 'move': 'push'}, [{'icon': 'heart', 'on': 'gma', 'at': 'soup.', 'dur': 1.0}],
     props=[{'type': 'cup', 'at': [0.9, 0.9, 1.8], 'scale': 1.6}])
shot('living_room', ['With', '*extra pepper.*'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'evil'}},
     {'on': 'gma', 'shot': 'close', 'move': 'zoom-in'}, [{'punch': 0.2, 'at': 'extra pepper.'}, {'sfx': 'riser', 'at': 0}])
shot('living_room', ['Captain', 'took a', '*sip.*'],
     {'heroI': {'spot': 'center', 'face': 'front', 'expr': 'happy', 'do': [{'do': 'eat', 'at': 0, 'dur': 1.0}, {'expr': 'strain', 'at': 'sip.'}]}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'})
shot('living_room', ['*ACHOO!*'],
     {'heroI': {'spot': 'center', 'face': 'front', 'expr': 'blank', 'do': [{'do': 'vanish', 'at': 'ACHOO!+0.1'}]}},
     {'on': 'heroI', 'shot': 'close', 'move': 'zoom-out'}, sneeze('heroI', 'ACHOO!') + [{'flash': True, 'at': 'ACHOO!'}], hold=0.5)
shot('living_room', ['So tiny,', 'he fell', 'into the *soup.*'],
     {'heroST': {'at': [0.6, 0, 2.6], 'face': 'front', 'expr': 'scared', 'do': [{'do': 'panic', 'at': 0, 'dur': 1.6}]}},
     {'on': [0.2, 0.8, 2.2], 'shot': 'full', 'move': 'push'}, [{'sfx': 'boing', 'at': 'soup.'}],
     props=[{'type': 'cup', 'at': [-0.3, 0, 1.8], 'scale': 3.0}])
shot('living_room', ['Grandma', 'smelled the pepper...', '*ACHOO!*'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'strain', 'do': [{'expr': 'blank', 'at': 'ACHOO!'}]}},
     {'on': 'gma', 'shot': 'full', 'move': 'push'}, sneeze('gma', 'ACHOO!') + [{'shake': 0.2, 'at': 'ACHOO!'}])
shot('plaza', ['Her sneeze', 'was so big,', 'the *whole town* sneezed.'],
     {'p1': {'at': [-1.2, 0, 8.4], 'face': 'front', 'expr': 'strain'}, 'p2': {'at': [1.2, 0, 8.4], 'face': 'front', 'expr': 'strain'}},
     {'on': [0, 1.6, 8], 'shot': 'wide', 'angle': 'high', 'move': 'crane-up'},
     sneeze('p1', 'whole town') + sneeze('p2', 'sneezed.') + [{'shake': 0.2, 'at': 'whole town'}], mood='sunset')
# ---------------- ACT 7: button
shot('plaza', ['That was', 'three', 'years ago.'], {}, {'on': [0, 1.6, 8], 'shot': 'wide', 'move': 'static'},
     [{'title': '3 YEARS LATER', 'at': 0, 'dur': 2.2}], mood='sunset')
shot('living_room', ['The town', 'lives in', "grandma's *teacup.*"],
     {'gmaT': {'at': [0, 0, 2.0], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'wave', 'at': 0, 'dur': 1.0}]},
      'heroST': {'at': [0.5, 0, 2.2], 'face': 'front', 'expr': 'happy'}},
     {'on': [0.2, 0.6, 2.0], 'shot': 'medium', 'move': 'push'}, props=[{'type': 'cup', 'at': [0.2, 0, 1.4], 'scale': 4.0}])
shot('living_room', ['The cat', 'is still', '*mayor.*'],
     {}, {'on': [0, 1.2, 2.0], 'shot': 'full', 'move': 'push'},
     [{'icon': 'star', 'pos': [0.5, 0.3], 'at': 'mayor.', 'dur': 1.0}], props=[{'type': 'cat', 'at': [0, 0, 2.0], 'scale': 2.0}])
shot('living_room', ['And Captain?', 'Still', '*in the soup.*'],
     {'heroST': {'at': [0.6, 0, 2.6], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'wave', 'at': 'in the soup.', 'dur': 0.8}]}},
     {'on': [0.2, 0.8, 2.2], 'shot': 'full', 'move': 'push'}, [{'sparkle': 'heroST', 'at': 'in the soup.'}],
     props=[{'type': 'cup', 'at': [-0.3, 0, 1.8], 'scale': 3.0}], hold=0.8, out='fade')

story = {'title': 'Sneeze Town',
         'logline': 'In a town where every sneeze makes you smaller, tiny Captain runs a spy business until grandma makes pepper soup.',
         'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
json.dump(story, open(OUT, 'w'))
print(len(shots), 'shots')
