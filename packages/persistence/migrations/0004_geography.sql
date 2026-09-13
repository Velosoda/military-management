CREATE TABLE country_layout (
    campaign_id TEXT NOT NULL,
    country_id TEXT NOT NULL,
    region_columns INTEGER NOT NULL CHECK (region_columns BETWEEN 1 AND 4294967295),
    region_rows INTEGER NOT NULL CHECK (region_rows BETWEEN 1 AND 4294967295),
    sector_columns INTEGER NOT NULL CHECK (sector_columns BETWEEN 1 AND 4294967295),
    sector_rows INTEGER NOT NULL CHECK (sector_rows BETWEEN 1 AND 4294967295),
    PRIMARY KEY (campaign_id, country_id),
    FOREIGN KEY (campaign_id, country_id) REFERENCES country(campaign_id, id) ON DELETE RESTRICT
) STRICT;

CREATE TABLE region (
    id TEXT NOT NULL PRIMARY KEY CHECK (length(trim(id)) > 0 AND instr(id, char(0)) = 0),
    campaign_id TEXT NOT NULL,
    country_id TEXT NOT NULL,
    name TEXT NOT NULL CHECK (length(trim(name)) > 0 AND instr(name, char(0)) = 0),
    grid_column INTEGER NOT NULL CHECK (grid_column >= 0),
    grid_row INTEGER NOT NULL CHECK (grid_row >= 0),
    UNIQUE (campaign_id, id),
    UNIQUE (campaign_id, country_id, grid_column, grid_row),
    FOREIGN KEY (campaign_id, country_id) REFERENCES country_layout(campaign_id, country_id) ON DELETE RESTRICT
) STRICT;

CREATE TABLE sector (
    id TEXT NOT NULL PRIMARY KEY CHECK (length(trim(id)) > 0 AND instr(id, char(0)) = 0),
    campaign_id TEXT NOT NULL,
    region_id TEXT NOT NULL,
    name TEXT NOT NULL CHECK (length(trim(name)) > 0 AND instr(name, char(0)) = 0),
    grid_column INTEGER NOT NULL CHECK (grid_column >= 0),
    grid_row INTEGER NOT NULL CHECK (grid_row >= 0),
    UNIQUE (campaign_id, id),
    UNIQUE (campaign_id, region_id, grid_column, grid_row),
    FOREIGN KEY (campaign_id, region_id) REFERENCES region(campaign_id, id) ON DELETE RESTRICT
) STRICT;

CREATE TRIGGER region_position_bounds BEFORE INSERT ON region
WHEN NOT EXISTS (
    SELECT 1 FROM country_layout WHERE campaign_id = NEW.campaign_id AND country_id = NEW.country_id
    AND NEW.grid_column < region_columns AND NEW.grid_row < region_rows
)
BEGIN SELECT RAISE(ABORT, 'Region parent missing or position outside layout'); END;

CREATE TRIGGER sector_position_bounds BEFORE INSERT ON sector
WHEN NOT EXISTS (
    SELECT 1 FROM region r JOIN country_layout l ON l.campaign_id = r.campaign_id AND l.country_id = r.country_id
    WHERE r.campaign_id = NEW.campaign_id AND r.id = NEW.region_id
    AND NEW.grid_column < l.sector_columns AND NEW.grid_row < l.sector_rows
)
BEGIN SELECT RAISE(ABORT, 'Sector parent missing or position outside layout'); END;

CREATE TRIGGER country_layout_fixed BEFORE UPDATE ON country_layout
BEGIN SELECT RAISE(ABORT, 'Country layout is fixed after creation'); END;

CREATE TRIGGER region_geography_fixed BEFORE UPDATE OF id, campaign_id, country_id, grid_column, grid_row ON region
BEGIN SELECT RAISE(ABORT, 'Region geography is fixed after creation'); END;

CREATE TRIGGER sector_geography_fixed BEFORE UPDATE OF id, campaign_id, region_id, grid_column, grid_row ON sector
BEGIN SELECT RAISE(ABORT, 'Sector geography is fixed after creation'); END;
