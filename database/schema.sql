-- Select an empty database first. No DROP or implicit database switch.
CREATE TABLE IF NOT EXISTS roles (id INT PRIMARY KEY, name VARCHAR(32) UNIQUE NOT NULL);
CREATE TABLE IF NOT EXISTS users (
 id INT PRIMARY KEY, email VARCHAR(120) UNIQUE NOT NULL, password_hash VARCHAR(255) NOT NULL,
 full_name VARCHAR(120) NOT NULL, role_id INT NOT NULL, FOREIGN KEY(role_id) REFERENCES roles(id)
);
CREATE TABLE IF NOT EXISTS players (id BIGINT PRIMARY KEY, name VARCHAR(120) NOT NULL, country VARCHAR(64));
CREATE TABLE IF NOT EXISTS matches (
 id INT PRIMARY KEY, match_date DATE NOT NULL, season_year INT NOT NULL, match_type VARCHAR(30) NOT NULL,
 team1 VARCHAR(160) NOT NULL, team2 VARCHAR(160) NOT NULL, venue VARCHAR(255)
);
CREATE TABLE IF NOT EXISTS player_match_map (
 match_id INT, player_id BIGINT, team_name VARCHAR(160) NOT NULL,
 PRIMARY KEY(match_id,player_id), FOREIGN KEY(match_id) REFERENCES matches(id), FOREIGN KEY(player_id) REFERENCES players(id)
);
CREATE TABLE IF NOT EXISTS deliveries (
 match_id INT, seq INT, inning INT, over_num INT, batter BIGINT, bowler BIGINT,
 runs_batsman INT, runs_extras INT, runs_total INT, wickets INT, PRIMARY KEY(match_id,seq),
 FOREIGN KEY(match_id) REFERENCES matches(id)
);
CREATE TABLE IF NOT EXISTS batting_stats (
 match_id INT, player_id BIGINT, runs INT NOT NULL, balls INT NOT NULL, fours INT, sixes INT,
 dismissal VARCHAR(64), batting_position INT, outs INT NOT NULL, PRIMARY KEY(match_id,player_id),
 FOREIGN KEY(match_id,player_id) REFERENCES player_match_map(match_id,player_id)
);
CREATE TABLE IF NOT EXISTS bowling_stats (
 match_id INT, player_id BIGINT, wickets INT NOT NULL, balls INT NOT NULL, runs_conceded INT NOT NULL,
 PRIMARY KEY(match_id,player_id), FOREIGN KEY(match_id,player_id) REFERENCES player_match_map(match_id,player_id)
);
