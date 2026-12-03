import { useState } from 'react';
import { View, Share, Linking } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { IconCopy, IconBrandWhatsapp, IconFileTypePdf } from '@tabler/icons-react-native';
import Button from '@/components/ui/Button';
import { toast } from '@/components/ui/Toast';
import { success, error as hapticError } from '@/lib/haptics';
import { useAppTheme } from '@/lib/hooks/useAppTheme';
import type { DailyReport } from '@/lib/queries/dailyReports';
import { combinedReportText, reportText } from './text';
import { DailyReportCombinedSheet, DailyReportSheet } from './sheets';
import { combinedSheetHtml, reportSheetHtml, shareReportPdf } from './pdf';

/* ─── actions ──────────────────────────────────────────────────────────── */

/** Web's DailyReportActions: «نسخ النص» / «واتساب» / «تحميل PDF». */
export function DailyReportActions({ text, title, html }: { text: string; title: string; html: () => string }) {
  const theme = useAppTheme();
  const [busy, setBusy] = useState(false);

  async function copy() {
    try {
      await Clipboard.setStringAsync(text);
      success();
      toast.success('تم نسخ نص التقرير — الصقه في واتساب');
    } catch {
      hapticError();
      toast.error('تعذّر النسخ');
    }
  }

  async function whatsapp() {
    // Same link as web: universal https link opens WhatsApp when installed
    // without needing LSApplicationQueriesSchemes / Android <queries>.
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    try {
      return void (await Linking.openURL(url));
    } catch { /* fall through to the share sheet */ }
    Share.share({ message: text }).catch(() => {});
  }

  async function pdf() {
    setBusy(true);
    try {
      await shareReportPdf(title, html());
    } catch {
      hapticError();
      toast.error('تعذّر إنشاء ملف PDF');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: 8 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Button label="نسخ النص" variant="outline" icon={<IconCopy size={16} color={theme.greenAccent} />} onPress={copy} haptic="none" />
        <Button label="واتساب" variant="outline" icon={<IconBrandWhatsapp size={16} color={theme.greenAccent} />} onPress={whatsapp} />
        <Button label="تحميل PDF" variant="outline" icon={<IconFileTypePdf size={16} color={theme.greenAccent} />} onPress={pdf} loading={busy} />
      </View>
    </View>
  );
}

/** A report with its actions — used in the supervisor/admin list. */
export function DailyReportCard({ report }: { report: DailyReport }) {
  return (
    <View style={{ gap: 10 }}>
      <DailyReportSheet report={report} />
      <DailyReportActions text={reportText(report)} title={reportFileName(report)} html={() => reportSheetHtml(report)} />
    </View>
  );
}

export function reportFileName(r: DailyReport): string {
  return `تقرير-${r.trackTitle}-${r.date}`;
}

/** One teacher's day merged into a single sheet, with its actions. */
export function DailyReportCombinedCard({ teacher, date, reports, pending }: { teacher: string; date: string; reports: DailyReport[]; pending?: string[] }) {
  return (
    <View style={{ gap: 10 }}>
      <DailyReportCombinedSheet teacher={teacher} date={date} reports={reports} pending={pending} />
      <DailyReportActions
        text={combinedReportText(teacher, date, reports, pending)}
        title={`تقرير-مجمع-${teacher}-${date}`}
        html={() => combinedSheetHtml(teacher, date, reports, pending)}
      />
    </View>
  );
}
