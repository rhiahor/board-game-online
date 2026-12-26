/** ช่วงอายุที่ผู้เล่นเลือกได้ value คือค่าที่เก็บในฐานข้อมูล */
export const AGE_RANGES = [
  { label: 'ต่ำกว่า 18 ปี', value: '0-17' },
  { label: '18-24 ปี', value: '18-24' },
  { label: '25-34 ปี', value: '25-34' },
  { label: '35-44 ปี', value: '35-44' },
  { label: '45-54 ปี', value: '45-54' },
  { label: '55 ปีขึ้นไป', value: '55+' },
];

export const ageLabel = (value: string) => AGE_RANGES.find(range => range.value === value)?.label ?? value;
