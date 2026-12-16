# Space Horizon: game design

An original 3D rocket-building and spaceflight game. The interface is in Thai. It runs in the browser with three.js.

## Gameplay loop
1. **Hangar:** build a rocket by stacking parts, or pick one of the starter rockets.
2. **Launch:** steer the rocket yourself. Thrust, gravity, drag and fuel all affect how it flies.
3. **Orbit:** get the periapsis (Pe) above the atmosphere. The game does not do this for you with a script.
4. **Moon:** do a transfer burn, enter the Moon's sphere of influence, then land or orbit.
5. **Return:** re-enter the atmosphere, open the parachute and land safely.
6. **Missions:** 8 missions in order, saved in the browser.

## World (scaled down, like other games in the genre)
| Body | Radius | Surface gravity | Notes |
|---|---|---|---|
| Earth | 630 km | 9.81 m/s² | exponential atmosphere, ρ0 = 1.225 kg/m³, H = 5.6 km, top at 60 km |
| Moon | 90 km | 1.62 m/s² | no atmosphere; circular orbit at 11,000 km, sphere of influence ≈ 1,130 km |

## Physics model (what is real and what is simplified)
- **Real:** Newtonian gravity, thrust along the engine axis, propellant flow from Isp, mass that drops as fuel burns, drag from air density, staging.
- **Integration:** velocity Verlet with a fixed step of 0.02 s, a constant step size on every frame. Coasting time warp uses a larger step.
- **Gravity:** patched conics, so only the body whose sphere of influence the craft is in pulls on it. The Moon moves on a fixed circular orbit (analytic).
- **Simplified:**
  - Earth does not rotate.
  - Rotation uses torque from reaction wheels, RCS and engine gimbal, with an approximate moment of inertia (a cylinder).
  - SAS is a visible assist that you can switch off.
  - Re-entry heat is only shown and alarmed; it causes no damage.

## Controls
W/S pitch · A/D yaw · Q/E roll · Shift/Ctrl throttle · Z full throttle · X throttle off · Space stage · T SAS · R RCS · I/K/J/L/H/N RCS translation · P parachute · G landing legs · M map · C camera · , . time warp · Esc pause

Touch controls are on screen.

## Backlog
Maneuver nodes, docking, other planets you can fly to, sound, planet rotation.
