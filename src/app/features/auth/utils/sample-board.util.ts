import type { Person } from '@core/http/api.model';
import type { Card, Category, Priority } from '@shared/models/card.model';

interface Lane {
  name: string;
  category: Category;
  count: number;
  limit: number | null;
  cards: Card[];
  moved?: string;
}

const PEOPLE = {
  en: ['Omar Nasser', 'Youssef Fahmy', 'Mariam Said', 'Sara Adel', 'Layla Hassan', 'Daniel Reyes'],
  ar: ['عمر ناصر', 'يوسف فهمي', 'مريم سعيد', 'سارة عادل', 'ليلى حسن', 'دانيال رييس'],
};

const COLUMNS = {
  en: ['In progress', 'Review', 'Done'],
  ar: ['قيد التنفيذ', 'قيد المراجعة', 'مكتملة'],
};

const TITLES = {
  en: {
    142: 'Checkout fails with more than 50 books in the cart',
    139: 'Send one refund email, not two',
    137: 'Rebuild the book page for small phones',
    144: 'Show stock from the nearest warehouse',
    135: 'Speed up the home page',
    133: 'Keep the cart after signing in',
    140: 'Fix prices with three decimals',
    131: 'Add author pages',
    128: 'Print labels for two parcels',
    126: 'Warn before a book sells out',
  },
  ar: {
    142: 'يفشل الدفع عند وجود أكثر من 50 كتابًا في السلة',
    139: 'إرسال رسالة استرداد واحدة بدلًا من اثنتين',
    137: 'إعادة تصميم صفحة الكتاب للهواتف الصغيرة',
    144: 'عرض المخزون من أقرب مستودع',
    135: 'تسريع الصفحة الرئيسية',
    133: 'الاحتفاظ بالسلة بعد تسجيل الدخول',
    140: 'تصحيح الأسعار ذات الخانات العشرية الثلاث',
    131: 'إضافة صفحات المؤلفين',
    128: 'طباعة ملصقات لطردين',
    126: 'تنبيه قبل نفاد أي كتاب',
  },
};

export function sampleBoard(code: 'en' | 'ar', day: (days: number) => string): Lane[] {
  const people: Person[] = PEOPLE[code].map((fullName, index) => ({
    id: String(index),
    fullName,
    avatarUrl: null,
  }));

  const card = (
    number: keyof typeof TITLES.en,
    priority: Priority,
    due: number | null,
    who: number[],
    done = false,
  ): Card => ({
    id: String(number),
    projectId: '',
    columnId: '',
    number,
    key: `SHOP-${number}`,
    title: TITLES[code][number],
    priority,
    position: 0,
    dueDate: due === null ? null : day(due),
    version: 1,
    completedAt: done && due !== null ? `${day(due)}T12:00:00` : null,
    assignees: who.map((index) => people[index]),
  });

  const [doing, review, finished] = COLUMNS[code];
  return [
    {
      name: doing,
      category: 'in_progress',
      count: 3,
      limit: 4,
      cards: [
        card(142, 'urgent', -2, [0, 1]),
        card(139, 'high', 0, [2]),
        card(137, 'medium', 4, [3, 4]),
      ],
    },
    {
      name: review,
      category: 'in_progress',
      count: 3,
      limit: 2,
      moved: '144',
      cards: [card(144, 'medium', 3, [1]), card(135, 'low', null, [5]), card(133, 'high', 1, [0])],
    },
    {
      name: finished,
      category: 'done',
      count: 12,
      limit: null,
      cards: [
        card(140, 'high', -1, [2], true),
        card(131, 'medium', -3, [3], true),
        card(128, 'low', -5, [1], true),
        card(126, 'high', -6, [0], true),
      ],
    },
  ];
}
