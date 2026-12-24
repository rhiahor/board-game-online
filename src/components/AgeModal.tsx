'use client';

import { useState } from 'react';
import { saveAge } from '@/lib/utils/ageStorage';
import { Alert, Button, Heading, Modal, Text } from '@/components/ui';
import { getErrorMessage } from '@/lib/utils/error';

const AGE_RANGES = [
  { label: 'ต่ำกว่า 18 ปี', value: '0-17' },
  { label: '18-24 ปี', value: '18-24' },
  { label: '25-34 ปี', value: '25-34' },
  { label: '35-44 ปี', value: '35-44' },
  { label: '45-54 ปี', value: '45-54' },
  { label: '55 ปีขึ้นไป', value: '55+' },
];

export default function AgeModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedRange, setSelectedRange] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const handleSelectRange = async (range: string) => {
    setSelectedRange(range);
    setError('');
    setIsSubmitting(true);

    try {
      // บันทึกลง localStorage (ใช้ช่วงอายุแทนตัวเลข)
      saveAge(range);

      // บันทึกลง Firebase (ไม่รอผลลัพธ์ เพื่อให้ UX ไหลลื่น)
      import('@/lib/firebase/age').then(({ saveAgeToFirebase }) => saveAgeToFirebase(range)).catch((error) => {
        console.error('Failed to save age to Firebase:', error);
        // ไม่แสดง error ให้ user เพราะข้อมูลถูกเก็บใน localStorage แล้ว
      });

      // รอนิดหนึ่งเพื่อให้เห็น animation
      await new Promise(resolve => setTimeout(resolve, 300));
      setIsOpen(false);
      setIsSubmitting(false);
    } catch (err) {
      setError(getErrorMessage(err, 'เกิดข้อผิดพลาด'));
      setIsSubmitting(false);
    }
  };

  return <>
    <Button variant="ghost" size="sm" onClick={() => setIsOpen(true)}>แชร์ช่วงอายุ (ไม่บังคับ)</Button>
    <Modal
      open={isOpen}
      onClose={() => setIsOpen(false)}
      dismissible={!isSubmitting}
      ariaLabel="เลือกช่วงอายุ"
      size="md"
      footer={<Button variant="outline" disabled={isSubmitting} onClick={() => setIsOpen(false)}>ข้าม</Button>}
    >
      {/* Header */}
      <div className="mb-6 text-center">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full border-2 border-ink bg-primary text-primary-on">
          <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
        </div>
        <Heading level="h2" className="mb-1 text-center">ช่วยเราปรับปรุงเกม</Heading>
        <Text variant="small" tone="muted" className="text-center">
          เล่นได้ทุกเกมโดยไม่ต้องตอบ
        </Text>
      </div>

      <Text className="mb-4 text-center font-semibold">เลือกช่วงอายุของคุณ</Text>

      {/* Age Range Buttons */}
      <div className="grid grid-cols-2 gap-3">
        {AGE_RANGES.map((range) => (
          <Button
            key={range.value}
            variant={selectedRange === range.value ? 'primary' : 'outline'}
            fullWidth
            disabled={isSubmitting}
            onClick={() => handleSelectRange(range.value)}
            className="justify-center"
          >
            {range.label}
          </Button>
        ))}
      </div>

      {/* Error Message */}
      {error && (
        <Alert tone="danger" className="mt-4">
          {error}
        </Alert>
      )}

      {/* Info */}
      <div className="mt-4 space-y-2">
        <Text variant="caption" tone="muted" className="text-center">
          เมื่อเลือก เราจะส่งช่วงอายุและข้อมูลอุปกรณ์ เช่น เบราว์เซอร์ ขนาดจอ และเขตเวลา ไปยัง Firebase เพื่อวิเคราะห์การใช้งาน
        </Text>
        <Text variant="caption" tone="subtle" className="text-center">
          ช่วงอายุจะถูกจำในเครื่องและบันทึกพร้อมคำใบ้ในเกม Ito
        </Text>
      </div>
    </Modal>
  </>;
}
