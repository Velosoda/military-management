import type { GameColumnDef } from '../../components/game/shared/data-table';

export type PersonnelRowSummary = {
  id: string;
  name: string;
  rank: string;
  career: string;
  age: number;
  status: string;
  leadership: number;
};

export function personnelColumns<T extends object>(
  summary: (person: T) => PersonnelRowSummary,
  href: (id: string) => string
): GameColumnDef<T>[] {
  return [
    {
      id: 'name',
      accessorFn: (person) => summary(person).name,
      header: 'Name',
      cell: ({ row }) => {
        const person = summary(row.original);
        return (
          <a className="text-primary-highlight underline" href={href(person.id)}>
            {person.name}
          </a>
        );
      }
    },
    { id: 'rank_id', accessorFn: (person) => summary(person).rank, header: 'Rank' },
    { id: 'career_track', accessorFn: (person) => summary(person).career, header: 'Career' },
    { id: 'age', accessorFn: (person) => summary(person).age, header: 'Age' },
    { id: 'status', accessorFn: (person) => summary(person).status, header: 'Status' },
    { id: 'leadership', accessorFn: (person) => summary(person).leadership, header: 'Leadership' }
  ];
}
