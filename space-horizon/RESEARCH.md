# Space Horizon: research notes

Accessed 2026-12-16. Facts about other games are kept separate from our own design choices.

## Games in the genre

| Game | Gameplay loop | Building | Flight / realism | Navigation | Source |
|---|---|---|---|---|---|
| Spaceflight Simulator (Štefo Mai Morojna) | Build a rocket from parts, launch, reach orbit, explore the planets | Parts editor with engines, tanks, capsules, separators, landing legs; adaptive parts, part skins | Rocket and orbital physics are promoted as realistic; supports Hohmann and bi-elliptic transfers; planets at about 1:20 scale | Map view with orbits | [Steam](https://store.steampowered.com/app/1718870), [Fandom wiki](https://spaceflight-simulator.fandom.com/wiki/Spaceflight_Simulator) |
| Rocket Foundry (rocketfoundry.net) | Build and fly rockets in a 2D sandbox, with multiplayer | Rocket builder | Uses its own custom physics engine | Not verified (site could not be reached from the dev environment) | [rocketfoundry.net](https://rocketfoundry.net/) |
| Kerbal Space Program | Space-program sandbox and career mode | Modular 3D parts and staging | Orbital mechanics with patched conics | Map view, maneuver nodes | [Official site](https://www.kerbalspaceprogram.com/) |
| Juno: New Origins | Build vehicles and explore | Procedural parts | Flight simulation | Map view | [simplerockets.com](https://www.simplerockets.com/) |

Ideas taken from the genre and reimplemented in our own way: staging events built automatically from separators, a map view showing Ap/Pe, time warp that only works without thrust, and a parachute and landing legs that control how fast you can safely touch down.

## Physics reference (SI units)

Sources: [NASA Glenn Beginner's Guide](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/) (rocket thrust, specific impulse, drag equation) and [NASA Basics of Space Flight](https://science.nasa.gov/learn/basics-of-space-flight/) (orbits, Kepler's laws).

- Gravity: `a = -mu * r / |r|^3`, with `mu = g0 * R^2`
- Thrust and propellant flow: `mdot = F / (Isp * g0)`, with `g0 = 9.80665 m/s^2`
- Tsiolkovsky equation: `dv = Isp * g0 * ln(m0 / m1)`
- Drag: `D = 0.5 * rho * v^2 * Cd * A`, using an exponential atmosphere `rho = rho0 * exp(-h / H)`
- Orbital elements: `eps = v^2/2 - mu/r`, `a = -mu/(2 eps)`, `e_vec = (v x h)/mu - r_hat`, `Pe = a(1-e) - R`, `Ap = a(1+e) - R`
- Sphere of influence: `r_SOI = a * (m / M)^(2/5)`

## Uncertainties to check by testing

- Whether a fixed time step of 0.02 s holds orbits stable, and how large a step time warp can safely use.
- Whether the starter rockets carry enough Δv to reach orbit once drag and gravity losses are included.
