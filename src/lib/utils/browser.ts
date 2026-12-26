// แอปที่เปิดลิงก์ในตัวเอง ต้องเช็กก่อน เพราะ userAgent มักมีคำว่า Chrome หรือ Safari ปนอยู่
const APPS: [RegExp, string][] = [
  [/\bLine\//i, 'LINE'],
  [/Messenger|MESSENGER|FB_IAB\/Orca/, 'Messenger'],
  [/Instagram/, 'Instagram'],
  [/FBAN|FBAV|FB_IAB/, 'Facebook'],
  [/musical_ly|BytedanceWebview|TikTok/i, 'TikTok'],
  [/Twitter/, 'X (Twitter)'],
  [/Discord/, 'Discord'],
];

/** ชื่อเบราว์เซอร์ หรือชื่อแอปถ้าเปิดลิงก์จากในแอป */
export function getBrowser(ua: string): string {
  const app = APPS.find(([pattern]) => pattern.test(ua));
  if (app) return app[1];

  if (ua.includes('Edg/')) return 'Edge';
  if (ua.includes('Chrome/')) return 'Chrome';
  if (ua.includes('Safari/')) return 'Safari';
  if (ua.includes('Firefox/')) return 'Firefox';
  if (ua.includes('Opera/')) return 'Opera';
  // iPhone/iPad ที่ไม่มีคำว่า Safari/ = เปิดในแอปที่ไม่บอกชื่อ หรือเปิดจากไอคอนหน้าจอโฮม
  if (/iPhone|iPad|iPod/.test(ua) && ua.includes('AppleWebKit/')) return 'iOS App';

  return 'Unknown';
}
