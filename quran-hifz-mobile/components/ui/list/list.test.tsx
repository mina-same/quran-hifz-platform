import { ActionSheetIOS } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import SearchBar from './SearchBar';
import FilterChips from './FilterChips';
import ListRow from './ListRow';
import Fab from './Fab';
import { showRowMenu } from './rowMenu';
import { renderHook } from '@testing-library/react-native';
import { useDebouncedValue } from '@/lib/hooks/useDebouncedValue';

test('useDebouncedValue waits 300ms before passing the new value on', async () => {
  jest.useFakeTimers();
  const { result, rerender } = await renderHook(({ v }: { v: string }) => useDebouncedValue(v, 300), { initialProps: { v: 'a' } });
  await rerender({ v: 'ab' });
  expect(result.current).toBe('a');
  await act(async () => { jest.advanceTimersByTime(300); });
  expect(result.current).toBe('ab');
  jest.useRealTimers();
});

test('SearchBar: typed text goes out; the clear button (labelled, 44pt) empties it', async () => {
  const onChange = jest.fn();
  await render(<SearchBar value="خالد" onChangeText={onChange} placeholder="ابحث" />);
  await fireEvent.changeText(screen.getByPlaceholderText('ابحث'), 'سعد');
  expect(onChange).toHaveBeenCalledWith('سعد');
  await fireEvent.press(screen.getByLabelText('مسح البحث'));
  expect(onChange).toHaveBeenLastCalledWith('');
});

test('FilterChips: shows counts, marks the selected chip, reports selection', async () => {
  const onChange = jest.fn();
  await render(<FilterChips value="all" onChange={onChange} options={[{ id: 'all', label: 'الكل', count: 90 }, { id: 'new', label: 'جديد', count: 88 }]} />);
  expect(screen.getByText('الكل · ٩٠')).toBeTruthy();
  expect(screen.getByRole('button', { name: 'الكل · ٩٠', selected: true })).toBeTruthy();
  await fireEvent.press(screen.getByText('جديد · ٨٨'));
  expect(onChange).toHaveBeenCalledWith('new');
});

test('ListRow: one tappable row with avatar, title, subtitle; long-press for more', async () => {
  const onPress = jest.fn(); const onLongPress = jest.fn();
  await render(<ListRow title="أحمد" subtitle="الإتقان أ · جامع النور" onPress={onPress} onLongPress={onLongPress} />);
  await fireEvent.press(screen.getByRole('button', { name: /أحمد/ }));
  await fireEvent(screen.getByRole('button', { name: /أحمد/ }), 'longPress');
  expect(onPress).toHaveBeenCalled();
  expect(onLongPress).toHaveBeenCalled();
});

test('Fab: a labelled floating add button', async () => {
  const onPress = jest.fn();
  await render(<Fab label="تسجيل طالب" onPress={onPress} />);
  await fireEvent.press(screen.getByLabelText('تسجيل طالب'));
  expect(onPress).toHaveBeenCalled();
});

test('showRowMenu: native action sheet with a red destructive delete', () => {
  const spy = jest.spyOn(ActionSheetIOS, 'showActionSheetWithOptions').mockImplementation((_o, cb) => cb(1));
  const onDelete = jest.fn();
  showRowMenu('أحمد', [{ label: 'تعديل', onPress: jest.fn() }, { label: 'حذف', destructive: true, onPress: onDelete }]);
  expect(spy.mock.calls[0][0]).toMatchObject({ title: 'أحمد', options: ['تعديل', 'حذف', 'إلغاء'], destructiveButtonIndex: 1, cancelButtonIndex: 2 });
  expect(onDelete).toHaveBeenCalled();
});
