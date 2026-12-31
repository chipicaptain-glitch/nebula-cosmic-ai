// The game as an icon on the home screen: opens full screen, nothing to install, no file to download.
import { ib, soft } from './ui.js';

const ua = navigator.userAgent, ios = /iPad|iPhone|iPod/.test(ua) || /Macintosh/.test(ua) && navigator.maxTouchPoints > 0, app = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone;
/** Which steps to show. Chat and video apps open links in a window of their own, which has no home-screen button. */
export const how = (ua, ios) => /FBAN|FBAV|Instagram|Line\/|musical_ly|BytedanceWebview|TikTok/i.test(ua) ? `ลิงก์นี้เปิดอยู่ในแอปอื่น กด ··· หรือปุ่มแชร์ แล้วเลือกเปิดใน ${ios ? 'Safari' : 'Chrome'} ก่อน` : ios ? 'กดปุ่มแชร์ของ Safari (ถ้าไม่เห็น กด ··· ก่อน) เลือก "เพิ่มไปยังหน้าจอโฮม" แล้วกดเพิ่ม' : /Android/.test(ua) ? 'กดเมนู ⋮ ของ Chrome แล้วเลือก "เพิ่มลงในหน้าจอหลัก"' : '';
export function homeIcon(box, net) {
  let ask = null; const text = how(ua, ios); if (app || window.top !== window || !text && !('onbeforeinstallprompt' in window)) return;
  const note = soft(''), b = ib('plus', 'เพิ่มไอคอนเกมไว้หน้าจอ', async () => { if (ask) { const a = ask; ask = null; return a.prompt(); } note.hidden = !note.hidden; note.textContent = text + (/^ลิงก์/.test(text) ? '' : net.user ? ' เปิดจากไอคอนแล้วเข้าบัญชีเดิมได้เลย' : ' แนะนำให้สมัครชื่อและรหัสผ่านก่อน เหรียญกับของจะได้ตามไปด้วย'); note.scrollIntoView({ block: 'end' }); }, 'acc'); note.hidden = true; note.setAttribute('role', 'status'); b.hidden = !text; box.append(b, note);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; b.hidden = false; }); addEventListener('appinstalled', () => { b.hidden = note.hidden = true; });
}
