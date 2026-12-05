# Quick reference (read this instead of library.md for normal stories)

Exact names only. Unknown names give a warning in `render.mjs check`. Open `library.md` only for a section you actually need (look options, action params, fine camera control, extending the engine).

## Sets → spots (seat/bed spots sit or lay the actor down)
- `plaza` (fountain at origin, actors at z 6–10; `setOpts:{"stage":true}` adds stage + lectern): center, front, left, right, fountain, bench, podium, far
- `street`: sidewalk, center, road, left, right, door, crosswalk
- `living_room`: sofa, sofa2, center, tv, window, door
- `bedroom`: bed, bedside, center, window, door
- `classroom` (`setOpts:{"board":"TEXT"}`): desk1…desk6, teacher, board, center
- `office`: desk1…desk6, center, cooler, window
- `farm`: barn, field, center, post (rooster on a post), fence
- `clinic`: chair (reclined), doctor, center, door
- `studio` (`setOpts:{"color":"#3a7bd5"}`): center, left, right

## Cast
- presets: kid girl boy dad mom grandma grandpa teacher mayor boss worker chef doctor dentist cop farmer gamer noob king robot villain
- common overrides: `shirt` `pants` `skin` `hat` (cap cap_back beanie top fedora hard crown chef police cowboy party bunny) `hair` (short spiky bob pony long buns bun afro mohawk bald) `shirtDesign` (stripe star heart suit hoodie overalls coat police number:7 letter:A) `extras` (["glasses","shades","stache","blush","freckles"])
- entry keys: `spot` or `at:[x,y,z]`, `face` (front/back/left/right/actor), `base` (idle/sit/lie/float), `expr`, `hold` ("phone" or {"type":"gavel","arm":"R"}), `hidden`, `tint`, `do:[...]`
- the same cast name keeps the same look in every shot

## Expressions
smile grin happy laugh smirk surprised shock scared sad cry angry furious sleepy asleep yawn strain sus love dead wink nervous blank evil cool disgust proud dizzy cringe talk

## Actions (`{"do":"clap","at":"clap...","dur":0.6}`; `"hold":true` freezes the end pose)
- move: walk run sneak slide (`"to"`: spot / [x,y,z] / actor), turn (`"to"`)
- base: sit stand lie float · visibility: appear vanish show hide
- body: clap (`high`, `burst`) wave point (`dir`) cheer jump dance bow slam (`times`) facepalm shrug think yawn stretch tremble shake scared cry laugh nod headshake look talk hold show fall faint spin panic salute flex type eat kneel hug sleepstand
- expression change: `{"expr":"shock","at":"..."}`

## Props (`"props":[{"type":"chicken","at":[x,y,z],"yaw":-30}]`, move: `"move":{"to":[..],"at":"..","dur":1.5}`)
bulb phone book paper cup pizza trophy money gavel mic balloon cake alarm laptop sign box ball car chicken rooster dog cat tv table chair podium bed tree rock sword

## Camera (`"camera":{"on":"hero","shot":"medium","angle":"eye","from":"front-right","move":"push"}`)
- shot: extreme close medium cowboy full wide establishing
- angle: eye low high top worm · from: front front-left front-right left right behind (+ -left/-right)
- move: push (default) pull static zoom-in zoom-out crane-up crane-down track-left track-right orbit-left orbit-right handheld; `amount` scales it
- `"whip":{"to":"b","at":"..","dur":0.26,"shot":"medium"}` · `"crash":{"at":"..","dur":0.35,"shot":"close"}`
- nudge: `"look":[0,0.5,0]`, `"offset":[x,y,z]`, `"fov":50`
- 2–3 people side by side in 9:16 need `full`

## Moods and transitions
- shot `"mood"`: day / sunset / night; instant flip FX `{"mood":"night","at":".."}`; flicker `{"flicker":["day","night"],"at":0,"every":0.22,"until":"end"}`
- shot `"in"`: cut flash fade zoom whip glitch · `"out":"fade"`

## FX (`"fx":[...]`, each with `"at"`)
`{"punch":0.2}` · `{"shake":0.12}` · `{"bulb":"hero"}` · `{"sparkle":"hero"}` · `{"glint":"hero"}` · `{"burst":"hero"}` · `{"sign":{"text":"NO\nSODA","icon":"stop","slash":true},"until":"end"}` · `{"stamp":"DENIED!"}` · `{"icon":"zzz","on":"hero","dur":1.2}` · `{"say":"Hic!","on":"hero","dur":1.2}` · `{"title":"3 YEARS LATER","dur":1.0}` · `{"flash":true}` · `{"fade":"out","dur":0.4}` · `{"sfx":"boing"}`
- icons: exclaim question interrobang zzz anger heart sweat dots note dollar star skull check cross fire bulb clap sleep yawn sneeze laugh face phone clock stop

## Time refs (`at`, `until`)
`0.4` · `"line text"` · `"line text+0.1"` · `"#2"` (3rd line of the shot) · `"start"` `"mid"` `"end"` `"end-0.3"`

## Lines
`"lines":["In this town,","when you","*hiccup...*"]` · `*word*` = yellow highlight · object form `{"text":"..","dur":0.8,"pause":0.2,"nocap":true}` · silent beat `{"text":"","dur":0.6}`

## Framing traps (avoid them before the test pictures)
- **Walking shots:** walk toward the camera side (+z in the plaza, about 2 m: `at:[-1,0,6.4]` → `to:[-1,0,8.6]`) and frame `full`. Walking away, or `medium` on a walker, shows the back of the head or crops the face.
- **Podium / lectern:** `shot:"medium"`, `angle:"eye"`, `from:"front-right"`. A `low` angle hides the face behind the lectern.
- **Signs sit in the top quarter:** on a `close`/`medium` shot the sign can cover the face; frame a bit wider or nudge `look:[0,0.4,0]`.
- **Groups:** 2–3 people side by side need `full`; for more, frame one and `whip` to the next.
- **Copy the camera lines from `examples/clap-town/story.json`** for plaza, podium, crowd and classroom shots; they are known to frame well.
