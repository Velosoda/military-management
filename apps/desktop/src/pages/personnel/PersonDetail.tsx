import { ATTRIBUTE_NAMES, personAge, type Person } from '../../../../../packages/domain/src/index';
import { campaignDate } from '../campaign/campaign-date';
export function PersonDetail({
  person,
  gameTime,
  countries
}: {
  person: Person;
  gameTime: number;
  countries: Record<string, string>;
}) {
  const date = new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC'
  });
  return (
    <article className="grid gap-5" aria-label={person.name}>
      <h2 className="text-2xl">{person.name}</h2>
      <section className="rounded-lg border border-border p-4" aria-labelledby="identity-heading">
        <h3 id="identity-heading" className="mb-3 text-lg">
          Identity
        </h3>
        <dl className="grid grid-cols-2 gap-2">
          <dt>Person ID</dt>
          <dd>{person.id}</dd>
          <dt>Birth date</dt>
          <dd>{date.format(new Date(person.birthDay * 86400000))}</dd>
          <dt>Age</dt>
          <dd>{personAge(person, gameTime)}</dd>
          {person.status === 'killed' && (
            <>
              <dt>Date of death</dt>
              <dd>
                {person.deathAt === null
                  ? 'Not recorded'
                  : date.format(new Date(person.deathAt * 60000))}
              </dd>
            </>
          )}
          <dt>Citizenship</dt>
          <dd>{countries[person.citizenshipCountryId] ?? person.citizenshipCountryId}</dd>
        </dl>
      </section>
      <section className="rounded-lg border border-border p-4" aria-labelledby="attributes-heading">
        <h3 id="attributes-heading" className="mb-3 text-lg">
          Attributes
        </h3>
        <dl className="grid grid-cols-2 gap-2">
          {ATTRIBUTE_NAMES.map((name) => (
            <div key={name} className="contents">
              <dt className="capitalize">{name}</dt>
              <dd>{person.attributes[name]} / 100</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="rounded-lg border border-border p-4" aria-labelledby="career-heading">
        <h3 id="career-heading" className="mb-3 text-lg">
          Career
        </h3>
        <dl className="grid grid-cols-2 gap-2">
          <dt>Serving country</dt>
          <dd>{countries[person.countryId] ?? person.countryId}</dd>
          <dt>Career track</dt>
          <dd className="capitalize">{person.careerTrack}</dd>
          <dt>Rank</dt>
          <dd>{person.rankId}</dd>
          <dt>Training stage</dt>
          <dd className="capitalize">{person.trainingStage}</dd>
          <dt>Experience</dt>
          <dd>{person.experience}</dd>
          <dt>Joined service</dt>
          <dd>{campaignDate(person.joinedAt)}</dd>
          <dt>Status</dt>
          <dd className="capitalize">{person.status}</dd>
        </dl>
        <p className="mt-3 text-muted">
          Assignments, certificates and career history are not available yet.
        </p>
      </section>
      <section className="rounded-lg border border-border p-4" aria-labelledby="health-heading">
        <h3 id="health-heading" className="mb-3 text-lg">
          Health Report
        </h3>
        <p className="capitalize">Current status: {person.status}</p>
        <p>Active wound: {person.woundSeverity ?? 'None recorded'}</p>
        <p className="mt-3 text-muted">Past wounds and recovery history are not available yet.</p>
      </section>
    </article>
  );
}
