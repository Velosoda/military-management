use rusqlite::{
    types::{FromSql, FromSqlError, FromSqlResult, ToSqlOutput, ValueRef},
    ToSql,
};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum FormationKind {
    Team,
    Squad,
    Platoon,
    Company,
    Battalion,
}

impl FormationKind {
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::Team => "team",
            Self::Squad => "squad",
            Self::Platoon => "platoon",
            Self::Company => "company",
            Self::Battalion => "battalion",
        }
    }
}

impl TryFrom<&str> for FormationKind {
    type Error = &'static str;

    fn try_from(value: &str) -> Result<Self, Self::Error> {
        match value {
            "team" => Ok(Self::Team),
            "squad" => Ok(Self::Squad),
            "platoon" => Ok(Self::Platoon),
            "company" => Ok(Self::Company),
            "battalion" => Ok(Self::Battalion),
            _ => Err("Unknown formation kind"),
        }
    }
}

impl ToSql for FormationKind {
    fn to_sql(&self) -> rusqlite::Result<ToSqlOutput<'_>> {
        Ok(ToSqlOutput::Borrowed(ValueRef::Text(
            self.as_str().as_bytes(),
        )))
    }
}

impl FromSql for FormationKind {
    fn column_result(value: ValueRef<'_>) -> FromSqlResult<Self> {
        Self::try_from(value.as_str()?).map_err(|message| {
            FromSqlError::Other(
                std::io::Error::new(std::io::ErrorKind::InvalidData, message).into(),
            )
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn known_kinds_round_trip_as_existing_sql_text() {
        let connection = rusqlite::Connection::open_in_memory().unwrap();
        for kind in [
            FormationKind::Team,
            FormationKind::Squad,
            FormationKind::Platoon,
            FormationKind::Company,
            FormationKind::Battalion,
        ] {
            let (text, decoded): (String, FormationKind) = connection
                .query_row("SELECT ?1, ?1", [kind], |row| {
                    Ok((row.get(0)?, row.get(1)?))
                })
                .unwrap();
            assert_eq!(text, kind.as_str());
            assert_eq!(decoded, kind);
        }
    }

    #[test]
    fn unknown_or_non_text_database_values_are_rejected() {
        for value in [
            ValueRef::Text(b"brigade"),
            ValueRef::Text(b"Squad"),
            ValueRef::Null,
            ValueRef::Integer(1),
        ] {
            assert!(FormationKind::column_result(value).is_err());
        }
    }
}
