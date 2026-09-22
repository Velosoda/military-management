# Formation naming specification

PERS-02-T07 defines naming behavior; implementation follows in PERS-02-T13/T14.
These are agreed game conventions based on the supported Army hierarchy, not a
claim that every real US Army organization follows one universal numbering rule.

## Initial official names

| Echelon   | Local designation                                     | Example                |
| --------- | ----------------------------------------------------- | ---------------------- |
| Battalion | Ordinal + configured formation-type label + Battalion | 1st Infantry Battalion |
| Company   | Letter + Company                                      | A Company              |
| Platoon   | Ordinal + Platoon                                     | 1st Platoon            |
| Squad     | Ordinal + Squad                                       | 1st Squad              |
| Team      | Team + letter                                         | Team A                 |

Top-level designation allocation is scoped by campaign, country and service
branch. Subordinate allocation is scoped by persistent parent identity. A company
in another battalion can also be A Company. Display the ancestor path when local
names need context. Standalone formations use the top-level scope; their echelon's
label format still applies. Branch and formation-type labels come from validated
configuration, never inferred by parsing a display name. Unsupported naming
templates must be explicitly authored before use; no new echelon is implied.

## Deterministic allocation

Persist allocation reservations and the rendered official name alongside stable
formation IDs. Allocate the next unused positive ordinal in a stable creation
order; ordinal formatting handles 1st, 2nd, 3rd, 11th, 12th and 13th. Letter
sequences use A through Z, then AA, AB and so forth as an explicit game fallback.
Do not compute numbers from the active formation count or consume simulation RNG.
Repeated generation with the same initial allocation state and creation order
produces the same names. Transaction rollback also rolls back reservations.

Retain historical reservations, including retired designations. Newly created
formations cannot take a disbanded formation's identity or number. Reactivation
is deferred. Existing IDs remain database identity; names are not primary keys.

## Transfer example

Before:

```text
1st Infantry Battalion             2nd Infantry Battalion
  A Company [id: company-17]         A Company [id: company-41]
    1st Platoon                     B Company [id: company-42]
```

After moving company-17 into the second battalion:

```text
2nd Infantry Battalion
  A Company [id: company-41]
  B Company [id: company-42]
  C Company [id: company-17]
    1st Platoon
```

Keep a non-conflicting designation; otherwise allocate the next unused destination
label. Preserve historical reservations in the old scope. Record campaign time,
old/new parent, old/new designation and reason in the same transaction. Descendant
IDs and local names, personnel assignments, nickname and locations remain intact.
Revalidate hierarchy and undeployed eligibility; failure changes nothing. A name
change is not movement, absorption or creation of a replacement formation.

## Migration and history

Legacy display names are retained. They are not reliable sources of ordinal,
branch or type metadata. Migration must create an explicit legacy designation
state, reserve collisions against existing names and require validated scope data
before generating new names. Do not silently assign every country an Army branch
or bulk-rename saved formations. Implementation must settle the concrete migration
and branch-storage design before writing data.

Nicknames are optional separate values; null is valid. No player nickname editing,
earned-name generator or patch generator is implemented here. Future names/patches
can reference major causal events and persist their approved results. Disbandment
conditions, absorption and reactivation remain separate future features. Historical
identity must remain queryable when those lifecycle features are introduced.

## Acceptance examples for implementation

- Two battalions in one country/branch receive distinct top-level numbers; another
  country can independently have a 1st Infantry Battalion.
- A Company in each battalion is valid; full paths distinguish them.
- Transferring into an occupied local designation renames only the incoming unit.
- A failed transfer leaves allocation, parentage, name and history unchanged.
- Renaming a company preserves its soldiers, children, ID and physical location.
- Retiring a number never reduces the allocation sequence or frees that identity.
- Save/load preserves allocations; a legacy save retains its existing names.
- A formation with no nickname remains fully usable.
