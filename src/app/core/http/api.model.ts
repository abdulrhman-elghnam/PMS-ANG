export interface Named {
  id: string;
  name: string;
}

export interface Person {
  id: string;
  fullName: string;
  avatarUrl: string | null;
}

export interface Page<T> {
  items: T[];
  nextCursor: string | null;
}
