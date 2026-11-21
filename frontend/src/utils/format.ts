import dayjs from 'dayjs';

export const formatCurrency = (value: number): string =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
    Number.isFinite(value) ? value : 0,
  );

export const formatDate = (iso: string): string => {
  const date = dayjs(iso);
  return date.isValid() ? date.format('DD/MM/YYYY HH:mm') : '-';
};

export const formatDateShort = (iso: string): string => {
  const date = dayjs(iso);
  return date.isValid() ? date.format('DD/MM/YYYY') : '-';
};
