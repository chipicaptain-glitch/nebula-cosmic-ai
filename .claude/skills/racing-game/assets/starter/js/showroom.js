// Look at every car close up, and save any of them as a GLB file for Blender, Unity, Godot, Unreal and the like.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { TEAMS, CARS, TEXT } from '../data.js';
import { CarModel } from './model.js';
import { sharp } from './device.js';

const $ = id => document.getElementById(id), q = new URLSearchParams(location.search), R = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 90), at = new OrbitControls(cam, R.domElement);
await Promise.race([Promise.all(['500', '600'].map(w => document.fonts.load(`${w} 40px Kanit`, 'กA1'))), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; scene.background = new THREE.Color('#cfd5d6'); scene.fog = q.has('still') ? null : new THREE.Fog('#cfd5d6', 12, 26); const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(new RoomEnvironment(), .03).texture; scene.environmentIntensity = .7; pm.dispose();
const sun = new THREE.DirectionalLight('#fff3dd', 2.2), floor = new THREE.Mesh(new THREE.CircleGeometry(30, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#c3cacb', roughness: .6 })); sun.position.set(4, 8, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 5; Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 }); floor.receiveShadow = true; scene.add(sun, floor);
Object.assign(at, { enableDamping: true, autoRotate: !q.has('still'), autoRotateSpeed: 1.1, enablePan: false, minDistance: 4, maxDistance: q.has('still') ? 60 : 14, maxPolarAngle: 1.53 }); at.addEventListener('start', () => { at.autoRotate = false; }); let car, model, team = 0;
const press = (id, i) => [...$(id).children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
function show(i, t = team) { model?.dispose(); car = CARS[i]; team = t; model = new CarModel(car, TEAMS[t], { size: 1024, shadow: true }); model.root.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); scene.add(model.root); $('name').textContent = car.name; $('note').textContent = car.note; press('cars', i); press('teams', t); }
/** One car as a GLB: body and four wheels as separate, named parts, one unit is a metre, front towards +z. */
async function glb(i, t) { const m = new CarModel(CARS[i], TEAMS[t], { size: 1024, shadow: false }); m.root.name = `${CARS[i].id}_${TEAMS[t].id}`; m.root.updateMatrixWorld(true); const b = await new GLTFExporter().parseAsync(m.root, { binary: true, maxTextureSize: 1024 }); m.dispose(); return b; }
$('save').textContent = TEXT.save; $('save').onclick = async () => { const b = await glb(CARS.indexOf(car), team), a = document.createElement('a'), u = URL.createObjectURL(new Blob([b], { type: 'model/gltf-binary' })); a.href = u; a.download = `${car.id}-${TEAMS[team].id}.glb`; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 9000); };
const btn = (id, html, f) => { const b = document.createElement('button'); b.type = 'button'; b.innerHTML = html; b.onclick = f; $(id).append(b); }; CARS.forEach((c, i) => btn('cars', c.name, () => show(i))); TEAMS.forEach((t, i) => btn('teams', `<i style="background: linear-gradient(115deg, ${t.a} 0 58%, ${t.c} 58% 66%, ${t.b} 66%)"></i><span class="sr">${t.name}</span>`, () => { team = i; model.repaint ? show(CARS.indexOf(car), i) : 0; }));
/** a: degrees round the car from its nose, h: height of the eye, d: how far away */
const from = (a, h, d, fov = 32) => { cam.fov = fov; cam.updateProjectionMatrix(); at.target.set(0, .55, 0); cam.position.set(Math.sin(a * Math.PI / 180) * d, h, Math.cos(a * Math.PI / 180) * d); at.update(); };
function size() { const w = innerWidth, h = innerHeight; R.setPixelRatio(sharp(w, h)); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); } addEventListener('resize', size); size(); show(0, 0); from(38, 1.9, innerWidth < innerHeight ? 13 : 8.4);
const frame = () => { at.update(); R.render(scene, cam); }; if (q.has('still')) window.api = { show, glb, from, frame, CARS, TEAMS }; else R.setAnimationLoop(frame); window.ready = true;
