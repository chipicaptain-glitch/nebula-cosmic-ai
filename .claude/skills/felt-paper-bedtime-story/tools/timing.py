# tools/timing.py : EDIT P (one list per script line = one shot), GOLD, END, STEP, then run: python3 tools/timing.py
# Get the times from: bash tools/silences.sh vo.mp3  (each phrase = speech between two silences).
# '|' splits words for the word-by-word caption; a leading space in a word keeps a visible space before it.
import json,unicodedata,os
GOLD=['ถั่วแดง']   # words shown in gold (character names / key words)
END=61.0          # clip end = last speech end + about 4 s for the closing tilt
STEP=0.1          # seconds per pose (0.1 = 10 poses/s paper stop-motion; 0.125 = choppier; 0.0334 = smooth)
# (start,end,"w|w|w") phrases per line; '|' = word split
P=[
[(0.00,2.51,"บน|ยอดเขา|ที่|หิมะ|ตก|ทุกคืน"),(2.88,4.60,"มี|หมู่บ้าน|เล็กๆ| ซ่อนอยู่")],
[(5.28,9.35,"และ|มี|จิ้งจอก|น้อย|ชื่อ| ถั่วแดง| เป็น|บุรุษ|ไปรษณีย์|ประจำ|หมู่บ้าน")],
[(10.34,10.95,"ทุกเย็น"),(11.21,14.83,"เขา|จะ|ปั่น|จักรยาน|คันจิ๋ว| ส่ง|จดหมาย|ให้|ครบ|ทุกบ้าน")],
[(15.86,16.64,"แต่|คืนหนึ่ง"),(16.93,18.41,"พายุ|หิมะ|พัดมา"),(18.68,20.26,"สะพานไม้|ก็|ขาดลง")],
[(21.12,23.24,"ใน|กระเป๋า|ยัง|เหลือ|จดหมาย|อีก|หนึ่งฉบับ"),(23.57,25.46,"ถึง|คุณยาย|นกฮูก|บน|ยอดเขา")],
[(26.34,29.56,"ถั่วแดง|ตัวเล็ก|เกินกว่า|จะ|ข้ามเหว|ไปได้|ตามลำพัง")],
[(30.27,31.45,"แล้ว|เพื่อนๆ|ก็มา"),(31.86,32.84,"กระต่าย|เอา|เชือก"),(33.09,34.11,"บีเวอร์|เอา|ไม้"),(34.38,35.75,"หมีน้อย|เอา|โคมไฟ")],
[(36.42,38.09,"ทุกคน|ช่วยกัน|ต่อ|สะพาน"),(38.36,40.00,"ทีละแผ่น| ทีละแผ่น")],
[(40.61,43.30,"จน|จดหมาย|ฉบับ|สุดท้าย| ไป|ถึง|มือ|คุณยาย")],
[(44.03,45.50,"คุณยาย|เปิดอ่าน|แล้ว|ยิ้ม"),(45.93,47.14,"ใน|นั้น|เขียน|ไว้ว่า")],
[(47.87,49.24,"“ขอบคุณ|นะ|ถั่วแดง"),(49.50,51.53,"ที่|ไม่เคย|ลืม|บ้าน|หลัง|สุดท้าย”")],
[(52.43,54.95,"คืนนั้น| ทั้ง|หมู่บ้าน|หลับ|ฝันดี"),(55.21,56.67,"ใต้|แสงโคม|ดวง|เล็กๆ")],
]
wt=lambda s:max(1,sum(1 for c in s if not unicodedata.combining(c) and c not in ' “”' and unicodedata.category(c)!='Mn'))
lines=[]
for ln in P:
    ws=[]
    for pi,(a,b,txt) in enumerate(ln):
        parts=txt.split('|'); tot=sum(wt(p) for p in parts); acc=0
        for k,p in enumerate(parts):
            sp=(k==0 and pi>0) or p.startswith(' ')
            w=p.strip(); ws.append(dict(w=w,t=round(a+(b-a)*acc/tot,3),sp=bool(sp),gold=any(g in w for g in GOLD))); acc+=wt(p)
    lines.append(dict(t0=ln[0][0],t1=ln[-1][1],words=ws))
lines[10]['ph']=[.07,.42,.62]  # example only: when the 3 letter lines appear inside shot 11 (0..1)
json.dump(dict(end=END,step=STEP,lines=lines),open(os.path.join(os.path.dirname(__file__),'..','src','timing.json'),'w'),ensure_ascii=False,indent=0)
print(len(lines))
