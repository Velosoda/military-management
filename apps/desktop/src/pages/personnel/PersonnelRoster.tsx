import { personAge, personStatus, type Person } from '../../../../../packages/domain/src/index';
import { DataTable } from '../../components/game/shared/data-table';
import { Button } from '../../components/ui/button';
import { personnelColumns } from './personnel-columns';
import { rosterHash, type PersonnelPageData, type RosterQuery } from './personnel-service';

export function PersonnelRoster({
  data,
  pending,
  query,
  navigate
}: {
  data: PersonnelPageData;
  pending: boolean;
  query: RosterQuery;
  navigate: (query: RosterQuery) => void;
}) {
  const columns = personnelColumns<Person>(
    (person) => ({
      id: person.id,
      name: person.name,
      rank: person.militaryService?.rankId ?? '',
      career: person.militaryService?.careerTrack ?? '',
      age: personAge(person, data.gameTimeMinutes),
      status: personStatus(person),
      leadership: person.attributes.leadership
    }),
    (id) => rosterHash(query, id)
  );
  return (
    <div className="grid gap-5" aria-busy={pending} aria-label="Personnel results">
      <DataTable
        caption={`Personnel - page ${query.page + 1}`}
        rows={data.people}
        columns={columns}
        remoteSort={{
          column: query.sort,
          descending: query.descending,
          onChange: (sort, descending) => navigate({ ...query, sort, descending, page: 0 })
        }}
        getRowId={(p) => p.id}
        emptyMessage="No personnel match these filters. This campaign may not have personnel yet."
        onRowClick={(p) => {
          window.location.hash = rosterHash(query, p.id);
        }}
      />
      <nav aria-label="Personnel pages" className="flex items-center gap-3">
        <Button
          variant="outline"
          disabled={pending || query.page === 0}
          onClick={() => navigate({ ...query, page: query.page - 1 })}
        >
          Previous page
        </Button>
        <span>Page {query.page + 1}</span>
        <Button
          variant="outline"
          disabled={pending || !data.hasMore || query.page >= 40000}
          onClick={() => navigate({ ...query, page: query.page + 1 })}
        >
          Next page
        </Button>
      </nav>
    </div>
  );
}
