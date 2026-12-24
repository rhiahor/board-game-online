## Git และ Netlify deploy
- ทำงานและ push ที่ branch `dev` เท่านั้น
- ก่อนแก้โค้ด เช็กว่าอยู่ `dev` และ pull ล่าสุดแล้ว
- ห้าม commit, push หรือ merge เข้า `main` เว้นแต่ผู้ใช้สั่งชัดเจนในครั้งนั้น เช่น "ขึ้น production"
- ห้ามรัน `netlify deploy --prod` หรือสั่ง production deploy ทางอื่น เว้นแต่ผู้ใช้สั่ง
- รวมงานที่เกี่ยวกันแล้ว push ทีเดียว ไม่ push ทุกจุดที่แก้
- รัน build และเทสต์ในเครื่องให้ผ่านก่อน push
- เมื่อผู้ใช้สั่งขึ้น production ให้ merge `dev` เข้า `main` แล้ว push ครั้งเดียว จากนั้นกลับมา `dev`
- ห้ามใส่ `[skip netlify]` ใน commit ที่จะขึ้น production
