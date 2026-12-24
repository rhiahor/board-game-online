import { notify } from "@/components/ui/Notices";
import { useState } from 'react';
import { deleteGameLogs, updateGameLogAnswer } from '@/lib/firebase/ito';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase/config';

export function useLogActions(refresh: () => void) {
  // Delete single log
  const [deleteConfirm, setDeleteConfirm] = useState<{
    logId: string;
    answer: string;
  } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Edit answer
  const [editingLog, setEditingLog] = useState<{
    logId: string;
    currentAnswer: string;
  } | null>(null);
  const [editedAnswer, setEditedAnswer] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);

  // Delete all test logs
  const [showDeleteTestConfirm, setShowDeleteTestConfirm] = useState(false);
  const [isDeletingTest, setIsDeletingTest] = useState(false);

  const handleDeleteLogs = async (logIds: string[]) => {
    setIsDeleting(true);
    try {
      const success = await deleteGameLogs(logIds);
      if (success) {
        refresh();
        setDeleteConfirm(null);
      } else {
        notify('เกิดข้อผิดพลาดในการลบ log');
      }
    } catch {
      notify('เกิดข้อผิดพลาดในการลบ log');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleEditAnswer = async () => {
    if (!editingLog || !editedAnswer.trim()) return;

    setIsUpdating(true);
    try {
      const success = await updateGameLogAnswer(editingLog.logId, editedAnswer.trim());
      if (success) {
        refresh();
        setEditingLog(null);
        setEditedAnswer("");
      } else {
        notify('แก้ไขคำใบ้ไม่ได้ ลองอีกครั้งก่อนเริ่มโหวต');
      }
    } catch {
      notify('เกิดข้อผิดพลาดในการแก้ไขคำตอบ');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleDeleteAllTestLogs = async (expected: number) => {
    setIsDeletingTest(true);
    try {
      const tests = await getDocs(query(collection(db, 'ito_game_logs'), where('isTest', '==', true)));
      const testLogIds = tests.docs.map(row => row.id);
      if (!testLogIds.length || testLogIds.length !== expected) {
        refresh();
        notify("จำนวน Log ทดสอบเปลี่ยนไป กรุณาตรวจสอบอีกครั้ง");
        setShowDeleteTestConfirm(false);
        return;
      }
      const success = await deleteGameLogs(testLogIds);
      if (success) {
        refresh();
        setShowDeleteTestConfirm(false);
        notify(`ลบ log ทดสอบสำเร็จ ${testLogIds.length} รายการ`, true);
      } else {
        notify('เกิดข้อผิดพลาดในการลบ log ทดสอบ');
      }
    } catch {
      notify('เกิดข้อผิดพลาดในการลบ log ทดสอบ');
    } finally {
      setIsDeletingTest(false);
    }
  };

  const openEditModal = (logId: string, currentAnswer: string) => {
    setEditingLog({ logId, currentAnswer });
    setEditedAnswer(currentAnswer);
  };

  const closeEditModal = () => {
    setEditingLog(null);
    setEditedAnswer("");
  };

  return {
    // Delete single
    deleteConfirm,
    setDeleteConfirm,
    isDeleting,
    handleDeleteLogs,

    // Edit
    editingLog,
    editedAnswer,
    setEditedAnswer,
    isUpdating,
    handleEditAnswer,
    openEditModal,
    closeEditModal,

    // Delete test logs
    showDeleteTestConfirm,
    setShowDeleteTestConfirm,
    isDeletingTest,
    handleDeleteAllTestLogs,
  };
}
