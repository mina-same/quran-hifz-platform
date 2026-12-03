import { StyleSheet, Text as RNText } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import Button from './Button';
import Badge from './Badge';
import Card from './Card';
import Tile from './Tile';
import StatsRow from './StatsRow';
import Segmented from './Segmented';
import Avatar from './Avatar';
import Empty from './Empty';
import InfoRow from './InfoRow';
import ProgressBar from './ProgressBar';
import { buildTheme } from '@/lib/theme';

const t = buildTheme('light');
const bgOf = (id: string) => StyleSheet.flatten(screen.getByTestId(id).props.style).backgroundColor;

test('Button gold variant is gold-400 with burgundy-950 text', async () => {
  await render(<Button label="حفظ" variant="gold" />);
  expect(bgOf('button-box')).toBe('#c9b183');
  expect(StyleSheet.flatten(screen.getByText('حفظ').props.style).color).toBe(t.burgundy[950]);
});

test('Button primary is the brand fill with a 12px radius and 44 height', async () => {
  await render(<Button label="x" />);
  const s = StyleSheet.flatten(screen.getByTestId('button-box').props.style);
  expect(s.backgroundColor).toBe(t.primary);
  expect(s.borderRadius).toBe(12);
  expect(s.height).toBe(44);
});

test('Button danger is the soft danger fill (web NdButton danger)', async () => {
  await render(<Button label="حذف" variant="danger" />);
  expect(bgOf('button-box')).toBe(t.dangerSoft);
});

test('Badge green reads as success ink on success-soft', async () => {
  await render(<Badge label="حاضر" variant="green" />);
  expect(StyleSheet.flatten(screen.getByText('حاضر').props.style).color).toBe(t.success);
});

test('Badge accepts the web tones', async () => {
  await render(<Badge label="b" variant="brand" />);
  expect(StyleSheet.flatten(screen.getByText('b').props.style).color).toBe(t.brand);
});

test('Card is flat: card bg, 1px border, radius 16', async () => {
  await render(<Card testID="c"><RNText>x</RNText></Card>);
  const s = StyleSheet.flatten(screen.getByTestId('c').props.style);
  expect(s.backgroundColor).toBe(t.card);
  expect(s.borderWidth).toBe(1);
  expect(s.borderColor).toBe(t.border);
  expect(s.borderRadius).toBe(16);
  expect(s.shadowOpacity).toBeUndefined();
});

test('Tile feature is the deep burgundy hero tile', async () => {
  await render(<Tile label="اليوم" value="١٢" feature />);
  expect(bgOf('tile')).toBe(t.deep);
});

test('StatsRow renders every number', async () => {
  await render(
    <StatsRow stats={[{ label: 'أ', value: '١' }, { label: 'ب', value: '٢' }, { label: 'ج', value: '٣', color: t.red }]} />,
  );
  for (const n of ['١', '٢', '٣']) expect(screen.getByText(n)).toBeTruthy();
});

test('StatsRow tone gives the icon chip the soft tone background', async () => {
  await render(<StatsRow stats={[{ label: 'غياب', value: '٤', tone: 'danger', icon: <RNText>i</RNText> }]} />);
  expect(bgOf('stat-icon')).toBe(t.dangerSoft);
});

test('Segmented press calls onChange with the option value', async () => {
  const onChange = jest.fn();
  await render(<Segmented options={[{ value: 'a', label: 'الكل' }, { value: 'b', label: 'مسار' }]} value="a" onChange={onChange} />);
  await fireEvent.press(screen.getByText('مسار'));
  expect(onChange).toHaveBeenCalledWith('b');
});

test('Avatar shows two initials on the gold secondary fill (web NdAvatar)', async () => {
  await render(<Avatar name="عبدالله الحميداني" />);
  expect(screen.getByText('عا')).toBeTruthy();
  expect(bgOf('avatar')).toBe(t.secondary);
});

test('Empty shows title and hint', async () => {
  await render(<Empty title="لا توجد واجبات" hint="ستظهر هنا" />);
  expect(screen.getByText('لا توجد واجبات')).toBeTruthy();
  expect(screen.getByText('ستظهر هنا')).toBeTruthy();
});

test('InfoRow shows label and value', async () => {
  await render(<InfoRow label="المسجد" value="جامع العماير" />);
  expect(screen.getByText('جامع العماير')).toBeTruthy();
});

test('ProgressBar fill defaults to the brand colour on a surface-2 track (web NdProgress)', async () => {
  await render(<ProgressBar value={50} />);
  expect(bgOf('progress-track')).toBe(t.surface2);
  expect(bgOf('progress-fill')).toBe(t.brand);
});

import AyahBar from './AyahBar';
import Alert from './Alert';
import CardHeader from './CardHeader';
import SparkStat from './SparkStat';

test('AyahBar is a deep band with gold-100 Amiri text', async () => {
  await render(<AyahBar />);
  expect(bgOf('ayah-bar')).toBe(t.deep);
  const s = StyleSheet.flatten(screen.getByText(/يَسَّرْنَا/).props.style);
  expect(s.color).toBe(t.goldScale[100]);
  expect(s.fontFamily).toBe('Amiri_400Regular');
});

test('Alert error uses danger-soft with the danger ink', async () => {
  await render(<Alert variant="error">خطأ</Alert>);
  expect(bgOf('alert')).toBe(t.dangerSoft);
  expect(StyleSheet.flatten(screen.getByText('خطأ').props.style).color).toBe(t.text);
});

test('CardHeader title is 16 extrabold', async () => {
  await render(<CardHeader title="الحضور" />);
  const s = StyleSheet.flatten(screen.getByText('الحضور').props.style);
  expect(s.fontSize).toBe(16);
  expect(s.fontFamily).toBe('Almarai_800ExtraBold');
});

test('SparkStat shows its value and draws a line', async () => {
  await render(<SparkStat label="الحضور" value="٩٢٪" data={[1, 3, 2, 5]} />);
  expect(screen.getByText('٩٢٪')).toBeTruthy();
  expect(screen.getByTestId('spark-line')).toBeTruthy();
});
