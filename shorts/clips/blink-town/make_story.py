import json, base64, sys
# Blink Town: in this town, when you blink, you teleport somewhere random.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()

VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
S = 0.4
cast = {
    'hero': dict(VY, scale=S), 'heroI': dict(VY),
    'sp1': {'preset': 'girl', 'scale': S}, 'sp2': {'preset': 'dad', 'scale': S},
    'p1': {'preset': 'girl'}, 'p2': {'preset': 'boy'}, 'p3': {'preset': 'dad'},
    'tch': {'preset': 'teacher'}, 'dent': {'preset': 'dentist'}, 'mom': {'preset': 'mom'},
    'farmer': {'preset': 'farmer'}, 'boss': {'preset': 'boss'}, 'mayor': {'preset': 'mayor'},
    'gma': {'preset': 'grandma', 'expr': 'happy'}, 'gpa': {'preset': 'grandpa'}, 'chef': {'preset': 'chef'},
}

shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)

def blink(at):   # blink then vanish
    return [{'expr': 'blank', 'at': at}, {'do': 'vanish', 'at': at + '+0.15' if isinstance(at, str) else at + 0.15}]
def arrive(at=0.05):
    return [{'do': 'appear', 'at': at}, {'expr': 'surprised', 'at': at}]
def poof(at):
    return [{'sfx': 'poof', 'at': at}, {'flash': True, 'at': at}]

NOBLINK = {'sign': {'text': 'NO\nBLINKING', 'icon': 'stop', 'slash': True}, 'until': 'end'}
# ---------------- ACT 1: the rule
shot('street', ['In this town,', 'when you', '*blink...*'],
     {'hero': {'at': [0, .3, 5.8], 'face': 'front', 'expr': 'smile', 'do': blink('blink...')}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, poof('blink...+0.15'))
shot('farm', ['you teleport', 'somewhere', '*random.*'],
     {'heroI': {'spot': 'center', 'face': 'front', 'hidden': True, 'do': arrive(0.1) + [{'expr': 'shock', 'at': 'random.'}]}},
     {'on': 'heroI', 'shot': 'full', 'move': 'push'}, poof(0.1) + [{'icon': 'interrobang', 'on': 'heroI', 'at': 'random.', 'dur': 1.0}])
shot('plaza', ['A farm.', 'A roof.', 'Someone\'s *bathtub.*'],
     {'p3': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'shock', 'do': [{'do': 'scared', 'at': 'bathtub.', 'dur': 0.8}]}},
     {'on': 'p3', 'shot': 'medium', 'move': 'push'}, [{'icon': 'exclaim', 'on': 'p3', 'at': 'bathtub.', 'dur': 1.0}])
shot('street', ['So everyone', 'keeps their eyes', '*wide open.*'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'shock'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'shock'},
      'hero': {'at': [0, .3, 5.6], 'face': 'front', 'expr': 'surprised'}},
     {'on': [0, 2.1, 5.8], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}, [{'icon': 'sweat', 'on': 'sp1', 'at': 'wide open.', 'dur': 1.0}])
shot('street', ['But Captain Story', 'found a', '*shortcut.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'evil', 'do': [{'do': 'point', 'at': 'shortcut.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'bulb': 'hero', 'at': 'shortcut.'}])
# ---------------- ACT 2: rule of three
shot('classroom', ['Monday.', '*Math test.*'],
     {'tch': {'spot': 'teacher', 'expr': 'evil', 'do': [{'do': 'point', 'at': 'Math test.', 'dur': 0.8}]}},
     {'on': 'tch', 'shot': 'full', 'move': 'push'}, [{'punch': 0.14, 'at': 'Math test.'}], setOpts={'board': 'TEST\n2+2=?'})
shot('classroom', ['*Blink.*', 'Beach day.'],
     {'heroI': {'at': [0, 0, 1.6], 'face': 'front', 'expr': 'cool', 'do': blink('Blink.')}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, poof('Blink.+0.15'), setOpts={'board': 'TEST\n2+2=?'})
shot('plaza', ['Tuesday.', 'The dentist.'],
     {'dent': {'at': [0.9, 0, 8.6], 'face': 'heroI', 'expr': 'evil', 'do': [{'do': 'show', 'at': 0, 'dur': 1.0}]},
      'heroI': {'at': [-0.9, 0, 8.6], 'face': 'dent', 'expr': 'scared'}},
     {'on': ['heroI', 'dent'], 'shot': 'full', 'move': 'push'})
shot('plaza', ['*Blink.*', 'Gone.'],
     {'dent': {'at': [0.9, 0, 8.6], 'face': 'heroI', 'expr': 'shock'},
      'heroI': {'at': [-0.9, 0, 8.6], 'face': 'front', 'expr': 'smirk', 'do': blink('Blink.')}},
     {'on': ['heroI', 'dent'], 'shot': 'full', 'move': 'push'}, poof('Blink.+0.15') + [{'icon': 'question', 'on': 'dent', 'at': 'Gone.', 'dur': 0.8}])
shot('living_room', ['Wednesday.', '"Do the', '*dishes!*"'],
     {'mom': {'spot': 'center', 'face': 'front', 'expr': 'furious', 'do': [{'do': 'talk', 'at': 0, 'dur': 1.2}]}},
     {'on': 'mom', 'shot': 'full', 'move': 'push'}, [{'icon': 'anger', 'on': 'mom', 'at': 'dishes!', 'dur': 0.8}])
shot('living_room', ['*Blink.*', 'Dishes?', 'What dishes?'],
     {'mom': {'spot': 'center', 'face': 'front', 'expr': 'angry', 'do': [{'do': 'facepalm', 'at': 'Dishes?', 'dur': 1.0}]}},
     {'on': 'mom', 'shot': 'full', 'move': 'push'}, poof('Blink.'))
# ---------------- ACT 3: business
shot('street', ['Thursday,', 'he started', 'a *delivery business.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'proud', 'do': [{'do': 'salute', 'at': 'business.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, props=[{'type': 'box', 'at': [0.5, 0.3, 6.4], 'scale': 0.5}])
shot('office', ['Pizza?', '*Blink.*', 'Delivered.'],
     {'boss': {'spot': 'center', 'face': 'front', 'expr': 'shock', 'do': [{'expr': 'happy', 'at': 'Delivered.'}]},
      'heroI': {'at': [1.5, 0, 2.6], 'face': 'front', 'hidden': True, 'do': arrive('Blink.') + [{'expr': 'cool', 'at': 'Delivered.'}]}},
     {'on': ['boss', 'heroI'], 'shot': 'full', 'move': 'push'}, poof('Blink.'), props=[{'type': 'pizza', 'at': [0.6, 1.0, 1.8]}])
shot('street', ['Every order', 'in', '*one second.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'cheer', 'at': 'one second.', 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'angle': 'low', 'move': 'push'},
     [{'icon': 'dollar', 'on': 'hero', 'at': 'one second.', 'dur': 1.2}, {'sparkle': 'hero', 'at': 'one second.'}],
     props=[{'type': 'money', 'at': [0.5, 0.3, 6.4], 'scale': 0.5}])
shot('street', ['He was', 'the *richest kid*', 'in town.'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'proud', 'do': [{'do': 'flex', 'at': 'richest kid', 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'icon': 'star', 'on': 'hero', 'at': 'richest kid', 'dur': 1.0}])
# ---------------- ACT 4: turn
shot('street', ['But then', 'the wind', '*blew.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'happy', 'do': [{'expr': 'cringe', 'at': 'blew.'}]}},
     {'on': 'hero', 'shot': 'close', 'move': 'push'}, [{'sfx': 'whoosh_long', 'at': 'blew.'}, {'shake': 0.1, 'at': 'blew.'}])
shot('street', ['Dust.', 'In both', '*eyes.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'cry', 'do': [{'do': 'tremble', 'at': 0, 'dur': 1.5}]}},
     {'on': 'hero', 'shot': 'close', 'move': 'zoom-in'}, [{'icon': 'sweat', 'on': 'hero', 'at': 'eyes.', 'dur': 1.0}])
shot('street', ['*Blink.*', '*Blink.*', '*Blink.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'blank', 'do': [{'do': 'vanish', 'at': '#0'}]}},
     {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'handheld', 'look': [0, 0.7, 0]}, poof('#0') + poof('#1') + poof('#2'))
shot('farm', ['A farm.'],
     {'heroI': {'spot': 'center', 'face': 'front', 'hidden': True, 'do': arrive(0.05)}},
     {'on': 'heroI', 'shot': 'full', 'move': 'push'}, poof(0.05), hold=0.1)
shot('clinic', ['The dentist.'],
     {'heroI': {'spot': 'chair', 'hidden': True, 'do': arrive(0.05) + [{'expr': 'scared', 'at': 0.3}]},
      'dent': {'spot': 'doctor', 'expr': 'evil'}},
     {'on': 'dent', 'shot': 'full', 'move': 'push'}, poof(0.05), hold=0.1)
shot('classroom', ['The math test.'],
     {'heroI': {'at': [0, 0, 1.6], 'face': 'front', 'hidden': True, 'do': arrive(0.05) + [{'expr': 'cry', 'at': 0.4}]}},
     {'on': 'heroI', 'shot': 'medium', 'move': 'push'}, poof(0.05), setOpts={'board': 'TEST\n2+2=?'}, hold=0.1)
shot('plaza', ["The mayor's", '*stage.*'],
     {'mayor': {'spot': 'podium', 'expr': 'shock'}, 'heroI': {'at': [-2.0, 0, 4.4], 'face': 'front', 'hidden': True, 'do': arrive(0.05)}},
     {'on': ['mayor', 'heroI'], 'shot': 'full', 'move': 'push'}, poof(0.05), setOpts={'stage': True})
shot('bedroom', ["Grandma's", '*bedroom.*'],
     {'gma': {'spot': 'bed', 'expr': 'surprised'}, 'heroI': {'spot': 'center', 'face': 'front', 'hidden': True, 'do': arrive(0.05) + [{'expr': 'cringe', 'at': 0.5}]}},
     {'on': ['gma', 'heroI'], 'shot': 'full', 'move': 'push'}, poof(0.05) + [{'icon': 'heart', 'on': 'gma', 'at': 'bedroom.', 'dur': 0.8}])
shot('street', ['He blinked', 'so much,', 'he was *everywhere.*'],
     {'hero': {'at': [-1.0, .3, 6.0], 'face': 'front', 'expr': 'dizzy'}, 'sp1': {'at': [1.0, .3, 6.0], 'face': 'hero', 'expr': 'shock'}},
     {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]},
     [{'flicker': ['day', 'sunset'], 'at': 0, 'every': 0.25, 'until': 'end'}, {'sfx': 'glitch', 'at': 'everywhere.'}])
shot('plaza', ['People', 'started to', '*panic.*'],
     {'p1': {'at': [-1.4, 0, 8], 'face': 'front', 'do': [{'do': 'panic', 'at': 0, 'dur': 2.0}], 'expr': 'scared'},
      'p3': {'at': [1.4, 0, 8], 'face': 'front', 'do': [{'do': 'panic', 'at': 0.2, 'dur': 2.0}], 'expr': 'shock'}},
     {'on': ['p1', 'p3'], 'shot': 'full', 'move': 'handheld'}, [{'icon': 'exclaim', 'on': 'p1', 'at': 'panic.', 'dur': 0.8}])
shot('plaza', ['And panicking', 'makes you', '*blink.*'],
     {'p1': {'at': [-1.4, 0, 8], 'face': 'front', 'expr': 'blank', 'do': [{'do': 'vanish', 'at': 'blink.'}]},
      'p3': {'at': [1.4, 0, 8], 'face': 'front', 'expr': 'blank', 'do': [{'do': 'vanish', 'at': 'blink.+0.2'}]}},
     {'on': ['p1', 'p3'], 'shot': 'full', 'move': 'push'}, poof('blink.') + [{'sfx': 'poof', 'at': 'blink.+0.2'}])
shot('farm', ['Bosses', 'in *farms.*'],
     {'boss': {'spot': 'center', 'face': 'front', 'expr': 'shock'}},
     {'on': 'boss', 'shot': 'full', 'move': 'push'})
shot('office', ['Farmers', 'in *offices.*'],
     {'farmer': {'spot': 'center', 'face': 'front', 'expr': 'blank'}},
     {'on': 'farmer', 'shot': 'full', 'move': 'push'})
shot('clinic', ['A chef', 'doing', '*surgery.*'],
     {'chef': {'spot': 'doctor', 'face': 'front', 'expr': 'nervous'}},
     {'on': 'chef', 'shot': 'full', 'move': 'push'}, [{'icon': 'sweat', 'on': 'chef', 'at': 'surgery.', 'dur': 1.0}])
# ---------------- ACT 5: the law
shot('plaza', ['So the mayor', 'made a', '*new law.*'],
     {'mayor': {'spot': 'podium', 'expr': 'furious', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'new law.', 'times': 2}]}},
     {'on': 'mayor', 'shot': 'close', 'move': 'push'}, setOpts={'stage': True})
shot('plaza', ['No.', 'More.', '*Blinking.*'],
     {'mayor': {'spot': 'podium', 'expr': 'angry', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': '#0'}, {'do': 'slam', 'at': '#1'}, {'do': 'slam', 'at': '#2'}]}},
     {'on': 'mayor', 'shot': 'close', 'move': 'push'}, [dict(NOBLINK, at='Blinking.')], setOpts={'stage': True})
shot('street', ['Everyone', 'walked around', 'like *this.*'],
     {'sp1': {'at': [-1.2, .3, 6.0], 'face': 'front', 'expr': 'shock'}, 'sp2': {'at': [1.2, .3, 6.0], 'face': 'front', 'expr': 'shock'},
      'hero': {'at': [0, .3, 6.4], 'face': 'front', 'expr': 'shock'}},
     {'on': [0, 2.1, 6.2], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}, [dict(NOBLINK, at=0, instant=True)])
shot('street', ['Eyes', 'so dry,', 'they *squeaked.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'shock', 'do': [{'do': 'tremble', 'at': 0, 'dur': 1.5}]}},
     {'on': 'hero', 'shot': 'close', 'move': 'zoom-in'}, [{'sfx': 'blip', 'at': 'squeaked.'}, {'icon': 'sweat', 'on': 'hero', 'at': 'squeaked.', 'dur': 0.8}])
shot('street', ["Captain's", 'business', 'was *over.*'],
     {'hero': {'at': [0, .3, 6.0], 'face': 'front', 'expr': 'sad', 'do': [{'do': 'shrug', 'at': 'over.', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'pull'}, [{'sfx': 'boop', 'at': 'over.'}], mood='sunset')
# ---------------- ACT 6: grandma photo
shot('living_room', ['Then grandma', 'wanted a', '*family photo.*'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'happy', 'do': [{'do': 'wave', 'at': 0, 'dur': 0.8}]}},
     {'on': 'gma', 'shot': 'full', 'move': 'push'}, [{'icon': 'heart', 'on': 'gma', 'at': 'family photo.', 'dur': 1.0}])
shot('living_room', ['Everyone', 'stood together.'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'happy'}, 'heroI': {'at': [-1.4, 0, 1.0], 'face': 'front', 'expr': 'shock'},
      'gpa': {'at': [1.4, 0, 1.0], 'face': 'front', 'expr': 'shock'}},
     {'on': ['heroI', 'gpa'], 'shot': 'full', 'move': 'push'}, [dict(NOBLINK, at=0, instant=True)])
shot('living_room', ['Eyes open.', '"Say', '*cheese!*"'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'grin'}, 'heroI': {'at': [-1.4, 0, 1.0], 'face': 'front', 'expr': 'strain'},
      'gpa': {'at': [1.4, 0, 1.0], 'face': 'front', 'expr': 'strain'}},
     {'on': ['heroI', 'gpa'], 'shot': 'full', 'move': 'push'})
shot('living_room', ['But grandma', 'forgot one thing.'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'happy'}},
     {'on': 'gma', 'shot': 'medium', 'move': 'push'}, [{'icon': 'dots', 'on': 'gma', 'at': 'forgot one thing.', 'dur': 1.0}])
shot('living_room', ['The *flash.*'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'happy'}, 'heroI': {'at': [-1.4, 0, 1.0], 'face': 'front', 'expr': 'shock'},
      'gpa': {'at': [1.4, 0, 1.0], 'face': 'front', 'expr': 'shock'}},
     {'on': ['heroI', 'gpa'], 'shot': 'full', 'move': 'static'}, [{'flash': True, 'at': 'flash.'}, {'sfx': 'flash', 'at': 'flash.'}, {'punch': 0.25, 'at': 'flash.'}], hold=0.5)
shot('living_room', ['Everyone', '*blinked.*'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'blank', 'do': [{'do': 'vanish', 'at': 'blinked.'}]},
      'heroI': {'at': [-1.4, 0, 1.0], 'face': 'front', 'expr': 'blank', 'do': [{'do': 'vanish', 'at': 'blinked.+0.1'}]},
      'gpa': {'at': [1.4, 0, 1.0], 'face': 'front', 'expr': 'blank', 'do': [{'do': 'vanish', 'at': 'blinked.+0.2'}]}},
     {'on': ['heroI', 'gpa'], 'shot': 'full', 'move': 'push'}, poof('blinked.') + [{'sfx': 'poof', 'at': 'blinked.+0.2'}])
shot('plaza', ['The *whole town*', 'blinked.'],
     {}, {'on': [0, 1.6, 8], 'shot': 'wide', 'angle': 'high', 'move': 'crane-up'},
     [{'flicker': ['day', 'night'], 'at': 0, 'every': 0.2, 'until': 'end'}, {'sfx': 'glitch', 'at': 0}], mood='sunset')
# ---------------- ACT 7: button
shot('plaza', ['That was', 'three', 'years ago.'], {}, {'on': [0, 1.6, 8], 'shot': 'wide', 'move': 'static'},
     [{'title': '3 YEARS LATER', 'at': 0, 'dur': 2.2}], mood='sunset')
shot('farm', ['Grandma', 'lives on', 'a *farm* now.'],
     {'gma': {'spot': 'center', 'face': 'front', 'expr': 'happy', 'do': [{'do': 'wave', 'at': 'farm', 'dur': 0.8}]}},
     {'on': 'gma', 'shot': 'full', 'move': 'push'}, props=[{'type': 'chicken', 'at': [1.2, 0, 1.4]}])
shot('clinic', ['Grandpa', 'is a', '*dentist.*'],
     {'gpa': {'spot': 'doctor', 'face': 'front', 'expr': 'nervous', 'do': [{'do': 'show', 'at': 'dentist.', 'dur': 0.8}]}},
     {'on': 'gpa', 'shot': 'full', 'move': 'push'}, [{'icon': 'sweat', 'on': 'gpa', 'at': 'dentist.', 'dur': 0.8}])
shot('classroom', ['And Captain?', 'Still taking', 'that *math test.*'],
     {'heroI': {'spot': 'desk2', 'expr': 'cry'}, 'tch': {'at': [1.6, 0, 1.2], 'face': 'heroI', 'expr': 'evil'}},
     {'on': ['heroI', 'tch'], 'shot': 'full', 'from': 'front-right', 'move': 'push'},
     [{'icon': 'sweat', 'on': 'heroI', 'at': 'math test.', 'dur': 1.0}], setOpts={'board': 'TEST\n2+2=?'}, hold=0.8, out='fade')

story = {'title': 'Blink Town',
         'logline': 'In a town where blinking teleports you somewhere random, Captain runs a one-second delivery business until grandma takes a family photo.',
         'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
json.dump(story, open(OUT, 'w'))
print(len(shots), 'shots')
