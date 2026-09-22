/** Presentation labels are separate from persisted formation-kind identifiers. */
const formationKindLabels: Record<string, string> = {
  army: 'Army',
  corps: 'Corps',
  division: 'Division',
  brigade: 'Brigade',
  regiment: 'Regiment',
  battalion: 'Battalion',
  company: 'Company',
  platoon: 'Platoon',
  squad: 'Squad',
  team: 'Team'
};
export function formationKindLabel(kind: string): string {
  return (
    formationKindLabels[kind] ??
    kind
      .split('_')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ')
  );
}
