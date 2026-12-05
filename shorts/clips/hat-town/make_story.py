import json, base64, sys
# Hat Town: in this town, whatever hat you put on, you instantly become that job.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()

VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
def V(**kw):
    d = dict(VY); d.update(kw); return d
COP = V(hat='police', hatColor='#1f3a8a', shirt='#1f3a8a', shirtDesign='police', accent='#ffd400')
CHEF = V(hat='chef', hatColor='#ffffff', shirt='#ffffff', shirtDesign='chef', accent='#e8352e')
KING = V(hat='crown', hatColor='#ffd400', cape='#c0182b')
COWBOY = V(hat='cowboy', hatColor='#8a5a2b', shirt='#c0392b', shirtDesign='stripe', accent='#f4e1c1')
BUNNY = V(hat='bunny', hatColor='#ffffff')
GRANNYCAP = {'preset': 'grandma', 'skin': '#f5cd30', 'extras': ['shades'], 'expr': 'blank'}
GMA = {'preset': 'grandma', 'expr': 'happy'}
GMA_CAP = dict(GMA, shirt='#7b3fc4', shirtDesign='hoodname:CAPTAIN|STORY', accent='#ffffff', hat='beanie',
               hatColor='#141418', headphones='#f4f4f4', extras=['shades'])
S = 0.4
cast = {
    'hero': V(scale=S), 'heroI': V(), 'heroCop': dict(COP, scale=S), 'heroChef': CHEF, 'heroKing': KING,
    'heroCow': COWBOY, 'heroBun': dict(BUNNY, scale=S), 'heroBunI': BUNNY, 'heroGran': GRANNYCAP,
    'sp1': {'preset': 'girl', 'scale': S}, 'sp2': {'preset': 'dad', 'scale': S},
    'p1': {'preset': 'girl'}, 'p2': {'preset': 'boy'}, 'p3': {'preset': 'dad'},
    'p3Chef': {'preset': 'dad', 'hat': 'chef', 'hatColor': '#ffffff', 'shirt': '#ffffff', 'shirtDesign': 'chef'},
    'tch': {'preset': 'teacher'}, 'tchBun': {'preset': 'teacher', 'hat': 'bunny', 'hatColor': '#ffffff'},
    'cop': {'preset': 'cop'}, 'copParty': {'preset': 'cop', 'hat': 'party', 'hatColor': '#ff4fa3'},
    'mayor': {'preset': 'mayor'}, 'mayorCow': {'preset': 'mayor', 'hat': 'cowboy', 'hatColor': '#8a5a2b'},
    'gma': dict(GMA), 'gmaCap': GMA_CAP,
}

shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)

def change(a, b, pos, at, face='front', ea='smirk', eb='proud', **kw):
    A = {'at': pos, 'face': face, 'expr': ea, 'do': [{'do': 'vanish', 'at': at}]}
    B = {'at': pos, 'face': face, 'expr': eb, 'hidden': True, 'do': [{'do': 'appear', 'at': at}]}
    B.update(kw); return {a: A, b: B}
def poof(at, who):
    return [{'sfx': 'poof', 'at': at}, {'sparkle': who, 'at': at}, {'flash': True, 'at': at}]

STREET3 = {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}
H = [0, .3, 6.0]
P = [0, 0, 8.4]
# ---------------- ACT 1: rule
shot('street', ['In this town,', 'whatever hat', 'you *put on...*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'smirk', 'do': [{'do': 'point', 'at': 'put on...', 'dur': 0.8, 'dir': 'up'}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'icon': 'question', 'on': 'hero', 'at': 'put on...', 'dur': 0.8}])
shot('plaza', ['you *become*', 'that job.'],
     change('p3', 'p3Chef', P, 'become', ea='blank', eb='shock'),
     {'on': [0, 1.5, 8.4], 'shot': 'full', 'move': 'push'}, poof('become', 'p3Chef'))
shot('plaza', ['Instantly.', 'He can', '*cook* now.'],
     {'p3Chef': {'at': P, 'face': 'front', 'expr': 'proud', 'do': [{'do': 'flex', 'at': 'cook', 'dur': 1.0}]}},
     {'on': 'p3Chef', 'shot': 'medium', 'move': 'push'}, [{'icon': 'star', 'on': 'p3Chef', 'at': 'cook', 'dur': 1.0}],
     props=[{'type': 'pizza', 'at': [0.8, 1.1, 8.8], 'scale': 1.0}])
shot('street', ['Captain Story', 'had', '*five hats.*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'evil', 'do': [{'do': 'think', 'at': 0, 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'bulb': 'hero', 'at': 'five hats.'}])
# ---------------- ACT 2: costume montage
shot('street', ['Monday.', 'Police hat.'],
     change('hero', 'heroCop', H, 'Police hat.'),
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, poof('Police hat.', 'heroCop'))
shot('street', ['He pulled over', 'the *ice cream truck.*'],
     {'heroCop': {'at': [-0.5, .3, 6.0], 'face': 'right', 'expr': 'cool', 'do': [{'do': 'point', 'at': 'ice cream truck.', 'dur': 1.0, 'dir': 'right'}]}},
     STREET3, [{'stamp': 'STOP!', 'at': 'ice cream truck.'}],
     props=[{'type': 'car', 'at': [2.5, .3, 5.4], 'scale': 0.45, 'yaw': 90, 'color': '#ff9ecf', 'move': {'to': [0.7, .3, 5.4], 'at': 0, 'dur': 1.4}}])
shot('street', ['Fine:', '*free ice cream.*', 'For him.'],
     {'heroCop': {'at': H, 'face': 'front', 'expr': 'happy', 'hold': 'cup', 'do': [{'do': 'eat', 'at': 'free ice cream.', 'dur': 1.4}]}},
     {'on': 'heroCop', 'shot': 'medium', 'move': 'push'}, [{'icon': 'heart', 'on': 'heroCop', 'at': 'For him.', 'dur': 1.0}])
shot('living_room', ['Tuesday.', '*Chef hat.*'],
     change('heroI', 'heroChef', [0, 0, 1.0], 'Chef hat.'),
     {'on': [0, 1.5, 1.0], 'shot': 'full', 'move': 'push'}, poof('Chef hat.', 'heroChef'))
shot('living_room', ['He cooked', '*a hundred* pizzas.', 'Then ate them.'],
     {'heroChef': {'at': [0, 0, 1.0], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'eat', 'at': 'Then ate them.', 'dur': 1.4}]}},
     {'on': 'heroChef', 'shot': 'full', 'move': 'push'}, [{'stamp': 'x 100', 'at': 'a hundred'}],
     props=[{'type': 'pizza', 'at': [-0.9, 0.9, 1.4]}, {'type': 'pizza', 'at': [0.9, 0.9, 1.4]}, {'type': 'pizza', 'at': [0.9, 1.15, 1.4]},
            {'type': 'pizza', 'at': [-0.9, 1.15, 1.4]}])
shot('plaza', ['Wednesday.', '*Crown.*'],
     change('heroI', 'heroKing', P, 'Crown.', eb='cool'),
     {'on': [0, 1.5, 8.4], 'shot': 'full', 'move': 'push'}, poof('Crown.', 'heroKing') + [{'sfx': 'applause', 'at': 'Crown.+0.3'}])
shot('plaza', ['King Captain', 'cancelled school.', '*Forever.*'],
     {'heroKing': {'spot': 'podium', 'expr': 'evil', 'hold': {'type': 'gavel', 'arm': 'R'}, 'do': [{'do': 'slam', 'at': 'Forever.', 'times': 2}]}},
     {'on': 'heroKing', 'shot': 'medium', 'angle': 'low', 'move': 'push'}, [{'stamp': 'NO SCHOOL', 'at': 'Forever.'}], setOpts={'stage': True})
shot('farm', ['Thursday.', '*Cowboy hat.*'],
     change('heroI', 'heroCow', [0, 0, 1.6], 'Cowboy hat.', eb='cool'),
     {'on': [0, 1.5, 1.6], 'shot': 'full', 'move': 'push'}, poof('Cowboy hat.', 'heroCow'))
shot('farm', ['Every chicken', 'on the farm', 'now *obeyed him.*'],
     {'heroCow': {'at': [0, 0, 1.0], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'point', 'at': 'obeyed him.', 'dur': 1.0}]}},
     {'on': [0, 1.3, 1.6], 'shot': 'wide', 'move': 'push'}, [{'sfx': 'boing', 'at': 'obeyed him.'}],
     props=[{'type': 'chicken', 'at': [-1.4, 0, 2.6], 'scale': 1.3, 'yaw': 20, 'move': {'to': [-0.8, 0, 2.0], 'at': 'obeyed him.', 'dur': 0.6}},
            {'type': 'chicken', 'at': [1.4, 0, 2.6], 'scale': 1.3, 'yaw': -20, 'move': {'to': [0.8, 0, 2.0], 'at': 'obeyed him.', 'dur': 0.6}},
            {'type': 'rooster', 'at': [0, 0, 3.2], 'scale': 1.3, 'move': {'to': [0, 0, 2.4], 'at': 'obeyed him.', 'dur': 0.6}}])
shot('street', ['Friday,', 'he grabbed', 'the *wrong hat.*'],
     change('hero', 'heroBun', H, 'wrong hat.', eb='shock'),
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, poof('wrong hat.', 'heroBun'))
shot('street', ['Bunny ears.', 'He hopped', 'for *three days.*'],
     {'heroBun': {'at': H, 'face': 'front', 'expr': 'cry', 'do': [{'do': 'jump', 'at': 0, 'dur': 0.5}, {'do': 'jump', 'at': 'He hopped', 'dur': 0.5}, {'do': 'jump', 'at': 'three days.', 'dur': 0.5}]}},
     {'on': 'heroBun', 'shot': 'medium', 'move': 'push'}, [{'sfx': 'boing', 'at': 0}, {'sfx': 'boing', 'at': 'He hopped'}, {'sfx': 'boing', 'at': 'three days.'}])
shot('classroom', ['And ate', 'only', '*carrots.*'],
     {'heroBunI': {'at': [0, 0, 1.8], 'face': 'front', 'expr': 'sad', 'do': [{'do': 'eat', 'at': 0, 'dur': 2.0}]}},
     {'on': 'heroBunI', 'shot': 'medium', 'move': 'push'}, [{'icon': 'sweat', 'on': 'heroBunI', 'at': 'carrots.', 'dur': 0.8}], setOpts={'board': 'NO SCHOOL\n(KING SAID)'})
# ---------------- ACT 3: the wind
shot('plaza', ['Then', 'came the', '*windy day.*'],
     {'p1': {'at': [-1.2, 0, 8.4], 'face': 'front', 'expr': 'scared', 'do': [{'do': 'tremble', 'at': 0, 'dur': 2.0}]},
      'p2': {'at': [1.2, 0, 8.4], 'face': 'front', 'expr': 'scared', 'do': [{'do': 'tremble', 'at': 0, 'dur': 2.0}]}},
     {'on': ['p1', 'p2'], 'shot': 'full', 'move': 'handheld'}, [{'sfx': 'whoosh_long', 'at': 0}, {'shake': 0.08, 'at': 'windy day.'}],
     props=[{'type': 'paper', 'at': [-3, 1.5, 8.8], 'move': {'to': [3, 2.5, 8.8], 'at': 0, 'dur': 1.5}}])
shot('plaza', ['Every hat in town', 'flew off...', 'and landed on the *wrong head.*'],
     {}, {'on': [0, 1.6, 8], 'shot': 'wide', 'angle': 'high', 'move': 'crane-up'}, [{'sfx': 'whoosh_long', 'at': 'flew off...'}, {'shake': 0.12, 'at': 'wrong head.'}])
shot('classroom', ['The teacher', 'became', 'a *bunny.*'],
     change('tch', 'tchBun', [0, 0, 2.0], 'bunny.', ea='blank', eb='shock', do=[{'do': 'appear', 'at': 'bunny.'}, {'do': 'jump', 'at': 'bunny.+0.3', 'dur': 0.5}]),
     {'on': [0, 1.5, 2.0], 'shot': 'full', 'move': 'push'}, poof('bunny.', 'tchBun'))
shot('street', ['The cop', 'became', 'a *party.*'],
     change('cop', 'copParty', [0, 0, 5.0], 'party.', ea='angry', eb='laugh', do=[{'do': 'appear', 'at': 'party.'}, {'do': 'dance', 'at': 'party.+0.2', 'dur': 2.0}]),
     {'on': [0, 1.5, 5.0], 'shot': 'full', 'move': 'push'}, poof('party.', 'copParty') + [{'icon': 'note', 'pos': [0.5, 0.25], 'at': 'party.+0.3', 'dur': 1.0}])
shot('farm', ['And the mayor', 'now', '*milks cows.*'],
     {'mayorCow': {'spot': 'center', 'face': 'front', 'expr': 'cry'}},
     {'on': 'mayorCow', 'shot': 'full', 'move': 'push'}, [{'icon': 'sweat', 'on': 'mayorCow', 'at': 'milks cows.', 'dur': 0.8}])
# ---------------- ACT 4: grandma
shot('street', ['Captain', 'lost his', '*beanie.*'],
     {'heroGran': {'at': [0, 0, 5.0], 'face': 'front', 'expr': 'shock'}},
     {'on': 'heroGran', 'shot': 'medium', 'move': 'push'}, [{'icon': 'exclaim', 'on': 'heroGran', 'at': 'beanie.', 'dur': 0.8}])
shot('street', ['He got', "*grandma's*", 'hairdo.'],
     {'heroGran': {'at': [0, 0, 5.0], 'face': 'front', 'expr': 'cry'}},
     {'on': 'heroGran', 'shot': 'close', 'move': 'zoom-in'}, [{'punch': 0.15, 'at': "grandma's"}])
shot('living_room', ['And grandma?', 'She got', '*the beanie.*'],
     change('gma', 'gmaCap', [0, 0, 1.0], 'the beanie.', ea='happy', eb='cool'),
     {'on': [0, 1.5, 1.0], 'shot': 'full', 'move': 'push'}, poof('the beanie.', 'gmaCap') + [{'sfx': 'riser', 'at': 0}])
shot('living_room', ['She became', '*Captain Story.*'],
     {'gmaCap': {'at': [0, 0, 1.0], 'face': 'front', 'expr': 'cool', 'do': [{'do': 'flex', 'at': 'Captain Story.', 'dur': 1.0}]}},
     {'on': 'gmaCap', 'shot': 'medium', 'angle': 'low', 'move': 'push'}, [{'glint': 'gmaCap', 'at': 'Captain Story.'}])
shot('living_room', ['She streams', 'games', '*all night.*'],
     {'gmaCap': {'spot': 'sofa', 'expr': 'laugh', 'hold': 'phone', 'do': [{'do': 'type', 'at': 0, 'dur': 2.4}]}},
     {'on': 'gmaCap', 'shot': 'medium', 'move': 'push'}, [{'icon': 'star', 'on': 'gmaCap', 'at': 'all night.', 'dur': 1.0}], mood='night')
shot('studio', ['*Ten million*', 'followers.'],
     {'gmaCap': {'spot': 'center', 'face': 'front', 'expr': 'cool', 'do': [{'do': 'cheer', 'at': 'followers.', 'dur': 1.0}]}},
     {'on': 'gmaCap', 'shot': 'medium', 'move': 'push'}, [{'stamp': '10,000,000', 'at': 'Ten million'}, {'sfx': 'applause', 'at': 'followers.'}],
     setOpts={'color': '#7b3fc4'})
# ---------------- ACT 5: button
shot('plaza', ['That was', 'three', 'years ago.'], {}, {'on': [0, 1.6, 8], 'shot': 'wide', 'move': 'static'},
     [{'title': '3 YEARS LATER', 'at': 0, 'dur': 2.2}], mood='sunset')
shot('living_room', ['Grandma', 'is still', '*the gamer.*'],
     {'gmaCap': {'spot': 'sofa', 'expr': 'cool', 'hold': 'phone'}},
     {'on': 'gmaCap', 'shot': 'medium', 'move': 'push'}, [{'icon': 'phone', 'on': 'gmaCap', 'at': 'the gamer.', 'dur': 1.0}])
shot('living_room', ['And Captain?', 'Knits', '*her sweaters.*'],
     {'heroGran': {'spot': 'center', 'face': 'front', 'expr': 'blank', 'do': [{'do': 'type', 'at': 0, 'dur': 3.0}]}},
     {'on': 'heroGran', 'shot': 'medium', 'move': 'push'}, [{'icon': 'heart', 'on': 'heroGran', 'at': 'her sweaters.', 'dur': 1.0}, {'glint': 'heroGran', 'at': 'Knits'}],
     hold=0.8, out='fade')

story = {'title': 'Hat Town',
         'logline': 'In a town where any hat turns you into that job, Captain becomes a cop, chef, king and cowboy until the wind gives grandma his beanie.',
         'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
json.dump(story, open(OUT, 'w'))
print(len(shots), 'shots')
