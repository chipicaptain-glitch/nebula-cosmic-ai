import json, base64, sys
# Wish Town: in this town, birthday-candle wishes come true... literally.
SK = sys.argv[1]; OUT = sys.argv[2]
sky = 'data:image/jpeg;base64,' + base64.b64encode(open(SK + '/assets/vyrse-skybox.jpg', 'rb').read()).decode()

VY = {'preset': 'gamer', 'shirt': '#7b3fc4', 'shirtDesign': 'hoodname:CAPTAIN|STORY', 'accent': '#ffffff',
      'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']}
def V(**kw):
    d = dict(VY); d.update(kw); return d
S = 0.4
cast = {
    'hero': V(scale=S), 'heroI': V(),
    'heroCape': V(scale=S, cape='#e8352e'), 'heroBot': {'preset': 'robot', 'hat': 'beanie', 'hatColor': '#141418', 'headphones': '#f4f4f4', 'extras': ['shades']},
    'heroSpace': V(), 'heroTall': V(hat='top', hatColor='#151515'),
    'heroBaby': V(scale=0.6, hat='party', hatColor='#ff4fa3', headphones=None, shirtDesign='star', shirt='#9ad0ff'),
    'heroBabyS': V(scale=0.26, hat='party', hatColor='#ff4fa3', headphones=None, shirtDesign='star', shirt='#9ad0ff'),
    'sp1': {'preset': 'girl', 'scale': S}, 'sp2': {'preset': 'dad', 'scale': S},
    'p1': {'preset': 'girl', 'hat': 'party', 'hatColor': '#ffd400'}, 'p2': {'preset': 'boy', 'hat': 'party', 'hatColor': '#2b9bd8'},
    'p1P': {'preset': 'girl', 'hat': 'bunny', 'hatColor': '#ffffff'},
    'mom': {'preset': 'mom'}, 'mayor': {'preset': 'mayor'}, 'mayorB': {'preset': 'mayor', 'beard': '#e8e8e8'},
    'gma': {'preset': 'grandma', 'expr': 'happy', 'hat': 'party', 'hatColor': '#ff4fa3'},
}
for k in ('heroBaby', 'heroBabyS'):
    cast[k].pop('headphones', None)

shots = []
def shot(set_, lines, cast_, camera, fx=None, mood='day', **kw):
    d = {'set': set_, 'mood': mood, 'lines': lines, 'cast': cast_, 'camera': camera}
    if fx: d['fx'] = fx
    d.setdefault('hold', 0.3); d.update(kw); shots.append(d)

def blow(who, at):
    return [{'sfx': 'whoosh', 'at': at}, {'sparkle': who, 'at': at}]
def change(a, b, pos, at, face='front', ea='happy', eb='shock', ba=None, bb=None):
    A = {'at': pos, 'face': face, 'expr': ea, 'do': [{'do': 'vanish', 'at': at}]}
    B = {'at': pos, 'face': face, 'expr': eb, 'hidden': True, 'do': [{'do': 'appear', 'at': at}]}
    if ba: A['base'] = ba
    if bb: B['base'] = bb
    return {a: A, b: B}
def magic(at, who):
    return [{'sfx': 'poof', 'at': at}, {'flash': True, 'at': at}, {'sparkle': who, 'at': at}]
CAKE = lambda pos, **kw: dict({'type': 'cake', 'at': pos, 'scale': 0.7}, **kw)

STREET3 = {'on': [0, 2.1, 6.0], 'shot': 'medium', 'move': 'push', 'look': [0, 0.7, 0]}
H = [0, .3, 6.0]
I = [0, 0, 1.4]
TAB = [0.9, 0.9, 1.8]
# ---------------- ACT 1: rule
shot('living_room', ['In this town,', 'birthday wishes', '*come true.*'],
     {'p1': {'at': [-0.4, 0, 1.4], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'talk', 'at': 'come true.', 'dur': 0.5}]}},
     {'on': [0.2, 1.3, 1.4], 'shot': 'full', 'move': 'push'}, blow('p1', 'come true.'), props=[CAKE(TAB)])
shot('living_room', ['*Exactly*', 'the way', 'you say them.'],
     change('p1', 'p1P', [-0.4, 0, 1.4], 'Exactly', eb='shock'),
     {'on': [0.2, 1.3, 1.4], 'shot': 'full', 'move': 'push'}, magic('Exactly', 'p1P') + [{'say': 'I wished for a bunny!', 'on': 'p1P', 'at': 'you say them.', 'dur': 1.4}],
     props=[CAKE(TAB)])
shot('street', ['But you only get', '*one* birthday', 'a year.'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'sad', 'do': [{'do': 'shrug', 'at': 'one', 'dur': 0.8}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'icon': 'clock', 'on': 'hero', 'at': 'a year.', 'dur': 1.0}])
shot('street', ['Captain Story', 'bought', '*a hundred* candles.'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'evil', 'hold': 'box', 'do': [{'do': 'think', 'at': 0, 'dur': 1.0}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'bulb': 'hero', 'at': 'bought'}, {'stamp': 'x 100', 'at': 'a hundred'}])
shot('living_room', ['"Happy birthday', 'to *me.*"', 'Every day.'],
     {'heroI': {'at': I, 'face': 'front', 'expr': 'happy', 'do': [{'do': 'cheer', 'at': 'me.', 'dur': 1.0}]}},
     {'on': [0.3, 1.4, 1.4], 'shot': 'full', 'move': 'push'}, [{'sfx': 'applause', 'at': 'me.'}, {'title': 'EVERY DAY', 'style': 'banner', 'at': 'Every day.', 'dur': 1.2}],
     props=[CAKE(TAB)])
# ---------------- ACT 2: literal wishes
shot('living_room', ['Monday.', '"I wish', 'I could *fly!*"'],
     {'heroI': {'at': I, 'face': 'front', 'expr': 'evil', 'do': [{'do': 'talk', 'at': 'fly!', 'dur': 0.6}]}},
     {'on': [0.3, 1.4, 1.4], 'shot': 'full', 'move': 'push'}, blow('heroI', 'fly!'), props=[CAKE(TAB)])
shot('street', ['He got', 'a cape.', 'And flew...'],
     change('hero', 'heroCape', H, 'a cape.', eb='proud'),
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, magic('a cape.', 'heroCape'))
shot('street', ['*one centimeter*', 'off the ground.'],
     {'heroCape': {'at': [0, .32, 6.0], 'face': 'front', 'expr': 'blank', 'base': 'float'}},
     {'on': 'heroCape', 'shot': 'full', 'angle': 'low', 'move': 'zoom-in'},
     [{'icon': 'question', 'on': 'heroCape', 'at': 'off the ground.', 'dur': 1.0}, {'sfx': 'boop', 'at': 'one centimeter'}])
shot('living_room', ['Tuesday.', '"I wish', 'I was a *robot!*"'],
     {'heroI': {'at': I, 'face': 'front', 'expr': 'happy', 'do': [{'do': 'talk', 'at': 'robot!', 'dur': 0.6}]}},
     {'on': [0.3, 1.4, 1.4], 'shot': 'full', 'move': 'push'}, blow('heroI', 'robot!'), props=[CAKE(TAB)])
shot('living_room', ['*Beep.*', 'Cool!', 'But robots...'],
     change('heroI', 'heroBot', I, 'Beep.', eb='happy'),
     {'on': [0.3, 1.4, 1.4], 'shot': 'full', 'move': 'push'}, magic('Beep.', 'heroBot') + [{'sfx': 'blip', 'at': 'Cool!'}], props=[CAKE(TAB)])
shot('living_room', ["can't", '*eat cake.*'],
     {'heroBot': {'at': I, 'face': 'front', 'expr': 'cry', 'do': [{'do': 'cry', 'at': 'eat cake.', 'dur': 1.4}]}},
     {'on': 'heroBot', 'shot': 'medium', 'move': 'push'}, [{'icon': 'cross', 'on': 'heroBot', 'at': 'eat cake.', 'dur': 1.0}], props=[CAKE(TAB)])
shot('living_room', ['Wednesday.', '"I wish', 'I was in *space!*"'],
     {'heroI': {'at': I, 'face': 'front', 'expr': 'happy', 'do': [{'do': 'talk', 'at': 'space!', 'dur': 0.6}]}},
     {'on': [0.3, 1.4, 1.4], 'shot': 'full', 'move': 'push'}, blow('heroI', 'space!'), props=[CAKE(TAB)])
shot('studio', ['Space!', 'Quiet.', 'Dark...'],
     {'heroSpace': {'spot': 'center', 'face': 'front', 'expr': 'happy', 'base': 'float', 'do': [{'do': 'spin', 'at': 'Space!', 'dur': 1.6}]}},
     {'on': 'heroSpace', 'shot': 'full', 'move': 'push'}, [{'sparkle': 'heroSpace', 'at': 'Space!'}, {'glint': 'heroSpace', 'at': 'Dark...'}],
     setOpts={'color': '#0b0f2a'}, mood='night')
shot('studio', ['And *no wifi.*', 'For', 'three days.'],
     {'heroSpace': {'spot': 'center', 'face': 'front', 'expr': 'cry', 'base': 'float', 'hold': 'phone', 'do': [{'do': 'cry', 'at': 'no wifi.', 'dur': 1.6}]}},
     {'on': 'heroSpace', 'shot': 'medium', 'move': 'zoom-in'}, [{'icon': 'phone', 'on': 'heroSpace', 'at': 'no wifi.', 'dur': 0.6}, {'icon': 'cross', 'on': 'heroSpace', 'at': 'For', 'dur': 1.0}],
     setOpts={'color': '#0b0f2a'}, mood='night')
# ---------------- ACT 3: chaos
shot('street', ['Then', 'he got', '*smart.*'],
     {'hero': {'at': H, 'face': 'front', 'expr': 'evil', 'do': [{'do': 'think', 'at': 0, 'dur': 1.2}]}},
     {'on': 'hero', 'shot': 'medium', 'move': 'push'}, [{'bulb': 'hero', 'at': 'smart.'}])
shot('living_room', ['"I wish', 'for a million', '*wishes!*"'],
     {'heroI': {'at': I, 'face': 'front', 'expr': 'evil', 'do': [{'do': 'talk', 'at': 'wishes!', 'dur': 0.6}]}},
     {'on': [0.3, 1.4, 1.4], 'shot': 'full', 'move': 'zoom-in'}, blow('heroI', 'wishes!') + [{'shake': 0.15, 'at': 'wishes!'}], props=[CAKE(TAB)])
shot('living_room', ['He got', 'a million', '*cakes.*'],
     {'heroI': {'at': [0, 0, 1.8], 'face': 'front', 'expr': 'shock'}},
     {'on': [0, 1.4, 1.8], 'shot': 'wide', 'move': 'pull'}, magic('cakes.', 'heroI') + [{'stamp': 'x 1,000,000', 'at': 'cakes.'}],
     props=[CAKE([-1.4, 0, 1.4]), CAKE([1.4, 0, 1.4]), CAKE([-0.8, 0, 2.6]), CAKE([0.8, 0, 2.6]), CAKE([-1.6, 0.6, 0.4]),
            CAKE([1.6, 0.6, 0.4]), CAKE([0, 1.8, 0.6]), CAKE([-1.0, 1.2, 0.2]), CAKE([1.0, 1.2, 0.2])])
shot('plaza', ['The whole town', 'had birthdays.', '*Nonstop.*'],
     {'p1': {'at': [-1.2, 0, 8.4], 'face': 'front', 'expr': 'laugh', 'do': [{'do': 'dance', 'at': 0, 'dur': 2.6}]},
      'p2': {'at': [1.2, 0, 8.4], 'face': 'front', 'expr': 'laugh', 'do': [{'do': 'dance', 'at': 0, 'dur': 2.6}]}},
     {'on': ['p1', 'p2'], 'shot': 'full', 'move': 'push'}, [{'icon': 'note', 'pos': [0.5, 0.25], 'at': 'birthdays.', 'dur': 1.0}],
     props=[{'type': 'balloon', 'at': [-2.4, 0, 7.4]}, {'type': 'balloon', 'at': [2.4, 0, 7.4], 'color': '#2b9bd8'}])
shot('plaza', ['The mayor', 'wished for', '*more hair.*'],
     {'mayor': {'at': [0, 0, 8.4], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'talk', 'at': 'more hair.', 'dur': 0.6}]}},
     {'on': 'mayor', 'shot': 'full', 'move': 'push'}, blow('mayor', 'more hair.'))
shot('plaza', ['Now', 'he has a', '*beard to the floor.*'],
     change('mayor', 'mayorB', [0, 0, 8.4], 'Now', ea='happy', eb='cry'),
     {'on': 'mayor', 'shot': 'medium', 'move': 'push'}, magic('Now', 'mayorB'))
# ---------------- ACT 4: grandma
G = [-0.5, 0, 1.4]
shot('living_room', ["Then came", "grandma's", '*hundredth* birthday.'],
     {'gma': {'at': G, 'face': 'front', 'expr': 'happy'}, 'heroI': {'at': [1.3, 0, 1.6], 'face': 'left', 'expr': 'happy'}},
     {'on': [0.4, 1.3, 1.5], 'shot': 'wide', 'move': 'push'}, [{'title': '100', 'style': 'banner', 'at': 'hundredth', 'dur': 1.4}, {'sfx': 'applause', 'at': 'birthday.'}],
     props=[CAKE([0.4, 0.9, 1.9])])
shot('living_room', ['"I wish', 'my grandson', '*stays little forever.*"'],
     {'gma': {'at': G, 'face': 'front', 'expr': 'love', 'do': [{'do': 'talk', 'at': 'stays little forever.', 'dur': 0.6}]}},
     {'on': 'gma', 'shot': 'medium', 'move': 'zoom-in'}, blow('gma', 'stays little forever.') + [{'sfx': 'riser', 'at': 0}], props=[CAKE([0.4, 0.9, 1.9])])
shot('living_room', ['*Poof.*'],
     change('heroI', 'heroBaby', [1.3, 0, 1.6], 'Poof.', face='left', eb='shock'),
     {'on': [0.6, 1.0, 1.6], 'shot': 'full', 'move': 'push'}, magic('Poof.', 'heroBaby'), hold=0.6)
shot('living_room', ['Captain', 'is now', '*five years old.*'],
     {'heroBaby': {'at': [0, 0, 1.6], 'face': 'front', 'expr': 'cry', 'do': [{'do': 'cry', 'at': 'five years old.', 'dur': 1.4}]}},
     {'on': 'heroBaby', 'shot': 'full', 'move': 'push'}, [{'icon': 'sweat', 'on': 'heroBaby', 'at': 'five years old.', 'dur': 0.8}])
# ---------------- ACT 5: button
shot('plaza', ['That was', 'three', 'years ago.'], {}, {'on': [0, 1.6, 8], 'shot': 'wide', 'move': 'static'},
     [{'title': '3 YEARS LATER', 'at': 0, 'dur': 2.2}], mood='sunset')
shot('living_room', ['He is', '*still five.*'],
     {'heroBaby': {'at': [0, 0, 1.6], 'face': 'front', 'expr': 'sad'}},
     {'on': 'heroBaby', 'shot': 'full', 'move': 'push'}, [{'icon': 'clock', 'on': 'heroBaby', 'at': 'still five.', 'dur': 1.0}])
shot('living_room', ['But hey...', 'he gets cake', '*every day.*'],
     {'heroBaby': {'at': [-0.3, 0, 1.6], 'face': 'front', 'expr': 'happy', 'do': [{'do': 'eat', 'at': 'he gets cake', 'dur': 1.6}, {'do': 'cheer', 'at': 'every day.', 'dur': 1.0}]}},
     {'on': [0.1, 1.0, 1.6], 'shot': 'full', 'move': 'push'}, [{'glint': 'heroBaby', 'at': 'every day.'}],
     props=[CAKE([0.6, 0, 1.8], scale=0.8)], hold=0.8, out='fade')

story = {'title': 'Wish Town',
         'logline': 'In a town where birthday wishes come true exactly as you say them, Captain has a birthday every day until grandma turns 100.',
         'speed': 0.72,
         'style': {'skyData': sky, 'skyHorizon': 0.2, 'skySpan': 2.4, 'faceFill': 6, 'sunScale': 0.8, 'contrast': 1.0, 'maleBody': 'mix'},
         'cast': cast, 'shots': shots}
json.dump(story, open(OUT, 'w'))
print(len(shots), 'shots')
